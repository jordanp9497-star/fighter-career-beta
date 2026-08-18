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

/** Un adversaire ne peut jamais occuper la ligne déjà réservée au joueur. */
export function getAvailableOpponentRank(preferredRank: number, displayedPlayerRank: number | null, maximumRank = 15) {
  const rank = Math.max(1, Math.min(maximumRank, Math.round(preferredRank)))
  if (rank !== displayedPlayerRank) return rank
  return rank < maximumRank ? rank + 1 : rank - 1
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
  hasEliteSpecialty = false,
): boolean {
  const titleRun = recentResults.slice(-4)
  return rank !== null && rank <= 2
    && titleRun.length === 4
    && titleRun.every((result) => result === 'W')
    && professionalWinRate >= .75
    && overall >= (hasEliteSpecialty ? 79 : 84)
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
  hasEliteSpecialty = false,
): boolean {
  const requiredFights = hasPromisingProspectBadge ? 2 : 3
  const titleRun = recentResults.slice(-requiredFights)
  const requiredWins = 2
  return rank !== null && rank <= 2
    && titleRun.length === requiredFights
    && titleRun.filter((result) => result === 'W').length >= requiredWins
    && professionalWinRate >= (hasPromisingProspectBadge ? .7 : .72)
    && overall >= (hasPromisingProspectBadge && hasEliteSpecialty ? 82 : hasEliteSpecialty ? 83 : hasPromisingProspectBadge ? 84 : 85)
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
  hasEliteSpecialty?: boolean
  age: number
  currentMonth: number
  utcReentryBlockedUntil?: number
  utcApproachCooldownUntil?: number
  recruitmentAttempts?: number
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
 * Un prospect performant peut être étudié après trois combats GFL ; un parcours
 * simplement solide doit en confirmer quatre. Les cooldowns restent les seuls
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
  const lastThreeWon = recentResults.slice(-3).length === 3 && recentResults.slice(-3).every((result) => result === 'W')
  const isRankedAt = (maximum: number) => input.gflRank !== null && input.gflRank <= maximum
  const minimumOverall = input.hasPromisingProspectBadge || input.hasEliteSpecialty ? -2 : 0
  const passedRoutes: UtcRecruitmentRoute[] = []

  if (gflFights >= 3 && lastFightWon && input.isGflChampion) passedRoutes.push('gfl-champion')
  if (
    gflFights >= 3
    && gflWins === gflFights
    && lastThreeWon
    && professionalWinRate >= .8
    && input.overall >= 72 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('dominant-run')
  if (
    gflFights >= 3
    && lastFightWon
    && input.professionalLosses === 0
    && input.professionalWins >= 8
    && input.overall >= 72 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('undefeated-prospect')
  if (
    gflFights >= 3
    && lastThreeWon
    && gflFinishes >= 2
    && input.overall >= 72 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('finisher')
  if (
    gflFights >= 3
    && lastTwoWon
    && input.notoriety >= 80
    && input.overall >= 70 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('media-star')
  if (
    gflFights >= 4
    && lastFightWon
    && gflWins >= 3
    && gflWinRate >= .75
    && professionalWinRate >= .7
    && input.overall >= 72 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('sporting-merit')
  if (
    gflFights >= input.gflContractTotal
    && lastFightWon
    && gflWins >= 4
    && professionalWinRate >= .65
    && input.overall >= 73 + minimumOverall
    && isRankedAt(15)
  ) passedRoutes.push('contract-merit')

  const attempts = Math.max(0, input.recruitmentAttempts ?? 0)
  const qualifiedRoutes = attempts === 0
    ? passedRoutes.filter((route) => route === 'gfl-champion' || (
      gflFights >= input.gflContractTotal
      && gflWins >= 4
      && input.overall >= 75 + minimumOverall
      && isRankedAt(8)
    ))
    : attempts === 1
      ? passedRoutes.filter((route) => route === 'gfl-champion' || (
        ['dominant-run', 'sporting-merit', 'finisher'].includes(route)
        && gflFights >= 5
        && gflWins >= 4
        && lastThreeWon
        && input.overall >= 76 + minimumOverall
        && isRankedAt(5)
      ) || (route === 'media-star' && input.notoriety >= 92 && gflWins >= 4 && input.overall >= 74 + minimumOverall))
      : passedRoutes.filter((route) => route === 'gfl-champion' || (
        route === 'dominant-run'
        && gflFights >= 5
        && gflWins === gflFights
        && lastThreeWon
        && input.overall >= 79 + minimumOverall
        && isRankedAt(3)
      ) || (route === 'media-star' && input.notoriety >= 95 && gflWins >= 4 && input.overall >= 77 + minimumOverall))

  const blockers: string[] = []
  if (gflFights < 3) blockers.push('minimum-three-gfl-fights')
  if (passedRoutes.length > 0 && qualifiedRoutes.length === 0) blockers.push(attempts === 0 ? 'first-contract-incomplete' : attempts === 1 ? 'second-dossier-standard' : 'veteran-dossier-standard')
  if (input.currentMonth < (input.utcReentryBlockedUntil ?? 0)) blockers.push('utc-reentry-cooldown')
  if (input.currentMonth < (input.utcApproachCooldownUntil ?? 0)) blockers.push('utc-approach-cooldown')
  if (input.age > 40 && !input.isGflChampion && input.notoriety < 90) blockers.push('late-career-window')

  return {
    eligible: qualifiedRoutes.length > 0 && blockers.length === 0,
    route: qualifiedRoutes[0] ?? null,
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
  bmfHeat?: number
  notoriety?: number
  hasUtcTitleFailure: boolean
  isUtcChampion: boolean
  isEstablishedUtcFighter?: boolean
  isUnderUtcContract: boolean
  hasPendingDecision: boolean
  alreadyHandled: boolean
}

/** La BMF récompense une vraie chaleur médiatique ; Bad Boy aide, sans devenir obligatoire. */
export function canOfferBmfChampionship(state: BmfOfferState) {
  const heat = state.bmfHeat ?? 0
  return heat >= 8
    && (state.notoriety ?? 0) >= 75
    && state.isUnderUtcContract
    && !state.hasPendingDecision
    && !state.alreadyHandled
    && (state.hasUtcTitleFailure || state.isUtcChampion || state.isEstablishedUtcFighter)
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
