export interface LegendLeaderboardEntry {
  id: string
  accountId: string | null
  fighterName: string
  nickname: string | null
  countryName: string
  score: number
  wins: number
  losses: number
  proWins: number
  proLosses: number
  belts: string[]
  titleDefenses: number
  peakLeague: string
  fortune: number
  completedAt: string
}

const legendLeaderboardKey = 'fighter-career-legends-v1'

function rankLegends(entries: LegendLeaderboardEntry[]) {
  return [...entries]
    .sort((a, b) => b.score - a.score
      || b.titleDefenses - a.titleDefenses
      || b.belts.length - a.belts.length
      || (b.wins / Math.max(1, b.wins + b.losses)) - (a.wins / Math.max(1, a.wins + a.losses))
      || b.fortune - a.fortune)
    .slice(0, 10)
}

export function loadLegendLeaderboard(): LegendLeaderboardEntry[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(legendLeaderboardKey)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LegendLeaderboardEntry[]
    return Array.isArray(parsed) ? rankLegends(parsed.filter((entry) => entry && typeof entry.id === 'string' && Number.isFinite(entry.score))) : []
  } catch {
    return []
  }
}

export function saveLegendLeaderboardEntry(entry: LegendLeaderboardEntry) {
  if (typeof localStorage === 'undefined') return
  const previous = loadLegendLeaderboard()
  const next = rankLegends([...previous.filter((item) => item.id !== entry.id), entry])
  localStorage.setItem(legendLeaderboardKey, JSON.stringify(next))
}
