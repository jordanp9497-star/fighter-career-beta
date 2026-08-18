export type RankedMmaLeague = 'private' | 'gfl' | 'utc'

export const UTC_DISMISSAL_LOSS_STREAK = 7

export function shouldDismissFromUtc(recentUtcResults: Array<'W' | 'L'>) {
  const dismissalRun = recentUtcResults.slice(-UTC_DISMISSAL_LOSS_STREAK)
  return dismissalRun.length === UTC_DISMISSAL_LOSS_STREAK
    && dismissalRun.every((result) => result === 'L')
}

export function getRankFromPoints(rankingPoints = 0): number | null {
  if (rankingPoints < 4) return null
  return Math.max(1, 17 - Math.floor(rankingPoints / 2))
}

/** La place #1 affichée appartient au champion ; le meilleur prétendant reste #2. */
export function getLeagueStandingRank(rawRank: number | null, isChampion = false): number | null {
  if (isChampion) return 1
  return rawRank === 1 ? 2 : rawRank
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
  return rank !== null && rank <= 2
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
  return rank !== null && rank <= 2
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

export type UtcRecruitmentRoute =
  | 'gfl-champion'
  | 'dominant-run'
  | 'undefeated-prospect'
  | 'finisher'
  | 'media-star'
  | 'sporting-merit'
  | 'contract-merit'

export interface UtcRecruitmentInput {
  professionalWins: number
  professionalLosses: number
  overall: number
  notoriety: number
  gflRank: number | null
  isGflChampion: boolean
  gflContractCompleted: number
  gflContractWins: number
  gflContractTotal: number
  gflFinishes?: number
  gflRecentResults?: Array<'W' | 'L'>
  hasPromisingProspectBadge?: boolean
  age: number
  currentMonth: number
  utcReentryBlockedUntil?: number
  utcApproachCooldownUntil?: number
}

export interface UtcRecruitmentDecision {
  eligible: boolean
  route: UtcRecruitmentRoute | null
  passedRoutes: UtcRecruitmentRoute[]
  blockers: string[]
  diagnostics: {
    professionalWinRate: number
    gflWinRate: number
    gflFights: number
    gflWins: number
    gflFinishes: number
    rank: number | null
    overall: number
    notoriety: number
    age: number
  }
}

/**
 * Évalue plusieurs portes d'entrée indépendantes vers l'UTC.
 *
 * Un prospect performant peut être étudié après deux combats GFL ; un parcours
 * simplement solide doit en confirmer trois. Les cooldowns restent les seuls
 * flags capables de bloquer temporairement toutes les routes.
 */
export function evaluateUtcRecruitment(input: UtcRecruitmentInput): UtcRecruitmentDecision {
  const professionalFights = input.professionalWins + input.professionalLosses
  const professionalWinRate = professionalFights > 0 ? input.professionalWins / professionalFights : 0
  const gflFights = Math.max(0, input.gflContractCompleted)
  const gflWins = Math.max(0, Math.min(gflFights, input.gflContractWins))
  const gflWinRate = gflFights > 0 ? gflWins / gflFights : 0
  const gflFinishes = Math.max(0, Math.min(gflWins, input.gflFinishes ?? 0))
  const recentResults = input.gflRecentResults ?? []
  const lastFightWon = recentResults.at(-1) === 'W'
  const lastTwoWon = recentResults.slice(-2).length === 2 && recentResults.slice(-2).every((result) => result === 'W')
  const isRankedAt = (maximum: number) => input.gflRank !== null && input.gflRank <= maximum
  const minimumOverall = input.hasPromisingProspectBadge ? -2 : 0
  const passedRoutes: UtcRecruitmentRoute[] = []

  if (gflFights >= 2 && lastFightWon && input.isGflChampion) passedRoutes.push('gfl-champion')
  if (
    gflFights >= 2
    && gflWins === gflFights
    && lastTwoWon
    && professionalWinRate >= .8
    && input.overall >= 68 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('dominant-run')
  if (
    gflFights >= 2
    && lastFightWon
    && input.professionalLosses === 0
    && input.professionalWins >= 8
    && input.overall >= 68 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('undefeated-prospect')
  if (
    gflFights >= 2
    && lastTwoWon
    && gflFinishes >= 2
    && input.overall >= 68 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('finisher')
  if (
    gflFights >= 2
    && lastTwoWon
    && input.notoriety >= 80
    && input.overall >= 66 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('media-star')
  if (
    gflFights >= 3
    && lastFightWon
    && gflWins >= 2
    && gflWinRate >= 2 / 3
    && professionalWinRate >= .68
    && input.overall >= 68 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('sporting-merit')
  if (
    gflFights >= input.gflContractTotal
    && lastFightWon
    && gflWins >= 3
    && professionalWinRate >= .62
    && input.overall >= 66 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('contract-merit')

  const blockers: string[] = []
  if (gflFights < 2) blockers.push('minimum-two-gfl-fights')
  if (input.currentMonth < (input.utcReentryBlockedUntil ?? 0)) blockers.push('utc-reentry-cooldown')
  if (input.currentMonth < (input.utcApproachCooldownUntil ?? 0)) blockers.push('utc-approach-cooldown')
  if (input.age > 40 && !input.isGflChampion && input.notoriety < 90) blockers.push('late-career-window')

  return {
    eligible: passedRoutes.length > 0 && blockers.length === 0,
    route: passedRoutes[0] ?? null,
    passedRoutes,
    blockers,
    diagnostics: {
      professionalWinRate,
      gflWinRate,
      gflFights,
      gflWins,
      gflFinishes,
      rank: input.gflRank,
      overall: input.overall,
      notoriety: input.notoriety,
      age: input.age,
    },
  }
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
  return professionalWins >= 4
    && professionalFights >= 5
    && winRate >= .7
    && overall >= 68
    && privateRank !== null
    && privateRank <= 15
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
