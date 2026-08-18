export type MmaRankedLeague = 'private' | 'gfl' | 'utc'
export type MmaChampionshipLeague = MmaRankedLeague | 'bmf'

export interface MmaTitleReign {
  league: MmaChampionshipLeague
  beltName: string
  organization: string
  startMonth: number
  endMonth?: number
  defenses: number
}

export interface MmaChampionshipStats {
  belts: string[]
  titleDefenses: number
  titleReigns?: MmaTitleReign[]
  titleWins?: number
  firstTitleMonth?: number
  utcTitleMonth?: number
}

export interface MmaChampionshipSummary {
  titleWins: number
  beltCount: number
  utcBeltCount: number
  titleDefenses: number
  defensesByLeague: Record<MmaChampionshipLeague, number>
  unattributedDefenses: number
  isDoubleUtcChampion: boolean
}

export function getMmaBeltName(league: MmaRankedLeague, organization?: string): string {
  if (league === 'gfl') return 'Ceinture mondiale GFL'
  if (league === 'utc') return 'Ceinture mondiale UTC'
  return `Ceinture ${organization?.trim() || 'de la ligue privée'}`
}

export function isClassicUtcBelt(beltName: string): boolean {
  return /\bUTC\b/i.test(beltName) && !/\bBMF\b|Baddest Motherfucker/i.test(beltName)
}

export function isGenericUtcBelt(beltName: string): boolean {
  return /^(?:Ceinture\s+)?(?:mondiale\s+)?UTC$/i.test(beltName.trim())
}

function uniqueBelts(belts: string[]): string[] {
  return belts.reduce<string[]>((unique, belt) => {
    const normalized = isGenericUtcBelt(belt) ? 'Ceinture mondiale UTC' : belt.trim()
    if (normalized && !unique.includes(normalized)) unique.push(normalized)
    return unique
  }, [])
}

export function addUtcDivisionBelts(belts: string[], fromDivisionTitle: string, targetDivisionTitle: string): string[] {
  const updated = uniqueBelts(belts).filter((belt) => !isGenericUtcBelt(belt))
  const originalBelt = `Ceinture UTC · ${fromDivisionTitle}`
  const secondBelt = `Ceinture UTC · ${targetDivisionTitle}`
  if (!updated.includes(originalBelt)) updated.push(originalBelt)
  if (!updated.includes(secondBelt)) updated.push(secondBelt)
  return updated
}

export function reconcileMmaChampionshipStats<T extends MmaChampionshipStats>(
  stats: T,
  context: {
    activeLeagueTitle?: MmaRankedLeague | null
    stageIndex: number
    currentMonth: number
    activeOrganization?: string
  },
): T {
  const activeLeague = context.activeLeagueTitle ?? (context.stageIndex === 8 ? 'utc' : null)
  const belts = uniqueBelts(stats.belts ?? [])
  const titleReigns = (stats.titleReigns ?? []).map((reign) => ({ ...reign, defenses: Math.max(0, reign.defenses ?? 0) }))

  if (activeLeague) {
    const activeBelt = activeLeague === 'private'
      ? belts.find((belt) => !/\bGFL\b|\bUTC\b|\bBMF\b/i.test(belt)) ?? getMmaBeltName(activeLeague, context.activeOrganization)
      : belts.find((belt) => activeLeague === 'gfl' ? /\bGFL\b/i.test(belt) : isClassicUtcBelt(belt)) ?? getMmaBeltName(activeLeague)
    if (!belts.includes(activeBelt)) belts.push(activeBelt)

    const hasActiveReign = titleReigns.some((reign) => reign.league === activeLeague && reign.endMonth === undefined)
    if (!hasActiveReign) {
      const reconstructedDefenses = titleReigns.length === 0 ? Math.max(0, stats.titleDefenses ?? 0) : 0
      titleReigns.push({
        league: activeLeague,
        beltName: activeBelt,
        organization: context.activeOrganization?.trim()
          || (activeLeague === 'utc' ? 'UTC · United Titan Championship' : activeLeague === 'gfl' ? 'GFL · Global Fighters League' : 'Ligue privée'),
        startMonth: activeLeague === 'utc'
          ? stats.utcTitleMonth ?? stats.firstTitleMonth ?? context.currentMonth
          : stats.firstTitleMonth ?? context.currentMonth,
        defenses: reconstructedDefenses,
      })
    }
  }

  return {
    ...stats,
    belts,
    titleReigns,
    titleWins: Math.max(stats.titleWins ?? 0, titleReigns.length, belts.length),
  }
}

export function getMmaChampionshipSummary(stats: MmaChampionshipStats): MmaChampionshipSummary {
  const belts = uniqueBelts(stats.belts ?? [])
  const titleReigns = stats.titleReigns ?? []
  const defensesByLeague: Record<MmaChampionshipLeague, number> = { private: 0, gfl: 0, utc: 0, bmf: 0 }
  for (const reign of titleReigns) defensesByLeague[reign.league] += Math.max(0, reign.defenses ?? 0)
  const attributedDefenses = Object.values(defensesByLeague).reduce((total, defenses) => total + defenses, 0)
  const utcBeltCount = belts.filter(isClassicUtcBelt).length
  return {
    titleWins: Math.max(stats.titleWins ?? 0, titleReigns.length, belts.length),
    beltCount: belts.length,
    utcBeltCount,
    titleDefenses: Math.max(0, stats.titleDefenses ?? 0),
    defensesByLeague,
    unattributedDefenses: Math.max(0, (stats.titleDefenses ?? 0) - attributedDefenses),
    isDoubleUtcChampion: utcBeltCount >= 2,
  }
}
