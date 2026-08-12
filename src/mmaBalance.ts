export type RankedMmaLeague = 'private' | 'gfl' | 'utc'

export function getRankFromPoints(rankingPoints = 0): number | null {
  if (rankingPoints < 4) return null
  return Math.max(1, 17 - Math.floor(rankingPoints / 2))
}

/**
 * Un classement appartient à son organisation et n'est jamais transféré.
 * Le parcours précédent détermine seulement le calibre du premier adversaire.
 */
export function getPromotionEntryOpponentRank(
  destination: Extract<RankedMmaLeague, 'gfl' | 'utc'>,
  sourceRank: number | null,
  sourceChampion = false,
): number | null {
  if (destination === 'gfl') {
    if (sourceChampion) return 6
    if (sourceRank !== null && sourceRank <= 3) return 10
    if (sourceRank !== null && sourceRank <= 5) return 12
    if (sourceRank !== null && sourceRank <= 10) return 14
    return null
  }

  if (sourceChampion) return 5
  if (sourceRank !== null && sourceRank <= 5) return 8
  if (sourceRank !== null && sourceRank <= 10) return 12
  return 15
}

export function getRankedWinPointGain(
  league: Extract<RankedMmaLeague, 'gfl' | 'utc'>,
  finished: boolean,
  opponentRank: number | null,
  playerRank: number | null,
): number {
  // Une victoire UTC doit faire avancer plus vite un véritable prospect d'élite :
  // l'accès est plus rare, mais un bon parcours ne doit pas consommer toute sa trentaine.
  const base = league === 'utc' ? (finished ? 7 : 6) : (finished ? 5 : 4)
  if (opponentRank !== null && playerRank === null) {
    const earnedRank = Math.min(15, opponentRank + (league === 'utc' ? 2 : 3))
    return Math.max(base, (17 - earnedRank) * 2)
  }
  const upsetBonus = opponentRank !== null && playerRank !== null && opponentRank < playerRank
    ? Math.min(2, Math.max(0, Math.floor((playerRank - opponentRank) / 3)))
    : 0
  return base + upsetBonus
}

export function isGflTitleShotEligible(
  rank: number | null,
  recentResults: Array<'W' | 'L'>,
  professionalWinRate: number,
  overall: number,
  currentMonth: number,
  blockedUntil: number,
): boolean {
  const titleRun = recentResults.slice(-4)
  return rank === 1
    && titleRun.length === 4
    && titleRun.every((result) => result === 'W')
    && professionalWinRate >= .8
    && overall >= 86
    && currentMonth >= blockedUntil
}

export function isUtcTitleShotEligible(
  rank: number | null,
  recentResults: Array<'W' | 'L'>,
  professionalWinRate: number,
  overall: number,
  currentMonth: number,
  blockedUntil: number,
  hasPromisingProspectBadge = false,
): boolean {
  const requiredWins = hasPromisingProspectBadge ? 2 : 3
  const titleRun = recentResults.slice(-requiredWins)
  return rank === 1
    && titleRun.length === requiredWins
    && titleRun.every((result) => result === 'W')
    && professionalWinRate >= (hasPromisingProspectBadge ? .78 : .8)
    && overall >= (hasPromisingProspectBadge ? 87 : 88)
    && currentMonth >= blockedUntil
}

export function getEliteCareerAcceleration(isGflChampion: boolean, hasPromisingProspectBadge: boolean) {
  if (isGflChampion && hasPromisingProspectBadge) return { entryDelayReduction: 3, rankingPointBonus: 4 }
  if (isGflChampion) return { entryDelayReduction: 1, rankingPointBonus: 2 }
  if (hasPromisingProspectBadge) return { entryDelayReduction: 2, rankingPointBonus: 3 }
  return { entryDelayReduction: 0, rankingPointBonus: 0 }
}

export function getBmfNotorietyDelta(won: boolean, spectacular: boolean) {
  if (!won) return -3
  return 12 + 2 + (spectacular ? 4 : 0)
}

export function countsTowardLeagueContract(specialChampionship?: 'bmf') {
  return specialChampionship !== 'bmf'
}

export interface BmfOfferState {
  hasBadBoyBadge: boolean
  hasUtcTitleFailure: boolean
  isUtcChampion: boolean
  isUnderUtcContract: boolean
  hasPendingDecision: boolean
  alreadyHandled: boolean
}

/** La BMF reste un arc rare : Bad Boy confirmé, parcours UTC, et aucun autre choix bloquant. */
export function canOfferBmfChampionship(state: BmfOfferState) {
  return state.hasBadBoyBadge
    && state.isUnderUtcContract
    && !state.hasPendingDecision
    && !state.alreadyHandled
    && (state.hasUtcTitleFailure || state.isUtcChampion)
}

export function isGflBuyoutEligible(
  professionalWins: number,
  professionalLosses: number,
  overall: number,
  privateRank: number | null,
  contractCompleted: number,
  contractWins: number,
  contractTotal: number,
  currentMonth: number,
  blockedUntil: number,
): boolean {
  const professionalFights = professionalWins + professionalLosses
  const winRate = professionalFights > 0 ? professionalWins / professionalFights : 0
  return professionalWins >= 12
    && professionalFights >= 15
    && winRate >= .7
    && overall >= 72
    && privateRank !== null
    && privateRank <= 10
    && contractCompleted >= 2
    && contractCompleted < contractTotal
    && contractWins >= 2
    && currentMonth >= blockedUntil
}

export function getMajorLeagueBasePurse(
  league: Extract<RankedMmaLeague, 'gfl' | 'utc'>,
  rank: number | null,
  isChampion = false,
  isTitleFight = false,
): number {
  if (league === 'gfl') {
    if (isChampion) return 250_000
    if (isTitleFight) return 200_000
    if (rank !== null && rank <= 2) return 160_000
    if (rank !== null && rank <= 5) return 105_000
    if (rank !== null && rank <= 10) return 70_000
    if (rank !== null && rank <= 15) return 45_000
    return 30_000
  }

  if (isChampion) return 1_250_000
  if (isTitleFight) return 650_000
  if (rank !== null && rank <= 2) return 500_000
  if (rank !== null && rank <= 5) return 250_000
  if (rank !== null && rank <= 10) return 120_000
  if (rank !== null && rank <= 15) return 30_000
  return 15_000
}

export function getMajorLeagueCelebrityTier(
  league: Extract<RankedMmaLeague, 'gfl' | 'utc'>,
  rank: number | null,
  isChampion: boolean,
  notoriety: number,
  wealth: number,
): number {
  if (league === 'gfl') return notoriety >= 50 || wealth >= 250_000 || isChampion ? 2 : 1
  if ((isChampion || rank !== null && rank <= 5) && notoriety >= 95 && wealth >= 25_000_000) return 4
  if (isChampion || rank !== null) return 3
  return notoriety >= 50 || wealth >= 250_000 ? 2 : 1
}
