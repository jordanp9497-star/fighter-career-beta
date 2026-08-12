import { countries } from './gameData'
import { getCombatArchetypesForStyle } from './combatStyles'

export interface LeagueDefinition {
  id: string
  name: string
  shortName: string
  styleId: string
  levelIds: string[]
  prestige: 'standard' | 'majeure' | 'élite'
}

export interface LeagueFighter {
  id: string
  firstName: string
  lastName: string
  countryId: string
  age: number
  wins: number
  losses: number
  rating: number
  momentum: number
  rank: number | null
  archetypeId?: string
}

export interface LeagueState {
  leagueId: string
  season: number
  lastSimulatedMonth?: number
  rosterGeneration?: number
  fighters: LeagueFighter[]
  playerRank: number | null
  playerMomentum: number
  playerWins: number
  playerLosses: number
  playerIsChampion?: boolean
  lastTitleFightSeason?: number | null
  titleDefenses?: number
  titleShotLosses?: number
  rebuildWinsSinceTitleLoss?: number
}

export type LeagueTitleFightKind = 'none' | 'title-shot' | 'title-defense'

export interface RankedFighter extends LeagueFighter {
  displayRank: number | null
}

export interface LeaguePlayer {
  name: string
  countryId: string
  age: number
  wins: number
  losses: number
  rating: number
}

export interface LeagueHierarchyEntry {
  name: string
  shortName: string
  prestige: LeagueDefinition['prestige']
}

export const TOP_15_MINIMUM_FIGHTS = 15
export const TOP_15_UNDEFEATED_MINIMUM_FIGHTS = 10

export function canEnterLeagueTop15(record: Pick<LeaguePlayer, 'wins' | 'losses'>): boolean {
  const totalFights = record.wins + record.losses
  return totalFights >= TOP_15_MINIMUM_FIGHTS
    || (record.losses === 0 && totalFights >= TOP_15_UNDEFEATED_MINIMUM_FIGHTS)
}

export function normalizeLeagueRankingEligibility(
  state: LeagueState,
  record: Pick<LeaguePlayer, 'wins' | 'losses'>,
): LeagueState {
  if (canEnterLeagueTop15(record) || (state.playerRank === null && !state.playerIsChampion)) return state
  return { ...state, playerRank: null, playerIsChampion: false }
}

const leagueHierarchyByStyle: Record<string, LeagueHierarchyEntry[]> = {
  boxing: [
    { name: 'Crown Boxing Group', shortName: 'CBG', prestige: 'standard' },
    { name: 'International Ring Alliance', shortName: 'IRA', prestige: 'majeure' },
    { name: 'World Crown Boxing Council', shortName: 'WCBC', prestige: 'élite' },
  ],
  mma: [
    { name: 'Forge Fighting Series', shortName: 'FFS', prestige: 'standard' },
    { name: 'Global Fight League', shortName: 'GFL', prestige: 'majeure' },
    { name: 'Apex Fighting Championship', shortName: 'AFC', prestige: 'élite' },
    { name: 'Ultimate Titan Championship', shortName: 'UTC', prestige: 'élite' },
  ],
  'muay-thai': [
    { name: 'Siam Rising Series', shortName: 'SRS', prestige: 'standard' },
    { name: 'World Muay League', shortName: 'WML', prestige: 'majeure' },
    { name: 'Siam Elite Championship', shortName: 'SEC', prestige: 'élite' },
  ],
  kickboxing: [
    { name: 'Zenith Kick Series', shortName: 'ZKS', prestige: 'standard' },
    { name: 'Continental Kick Alliance', shortName: 'CKA', prestige: 'majeure' },
    { name: 'Zenith World Circuit', shortName: 'ZWC', prestige: 'élite' },
  ],
  wrestling: [
    { name: 'National Wrestling Circuit', shortName: 'NWC', prestige: 'standard' },
    { name: 'Continental Nations League', shortName: 'CNL', prestige: 'majeure' },
    { name: 'Global Wrestling Series', shortName: 'GWS', prestige: 'élite' },
  ],
  bjj: [
    { name: 'International Open Series', shortName: 'IOS', prestige: 'standard' },
    { name: 'Continental Grappling Tour', shortName: 'CGT', prestige: 'majeure' },
    { name: 'Pan-Global Grappling League', shortName: 'PGGL', prestige: 'élite' },
  ],
  judo: [
    { name: 'Junior World Tour', shortName: 'JWT', prestige: 'standard' },
    { name: 'Grand Slam Series', shortName: 'GSS', prestige: 'majeure' },
    { name: 'World Judo Masters', shortName: 'WJM', prestige: 'élite' },
  ],
  taekwondo: [
    { name: 'Grand Prix Challenge', shortName: 'GPC', prestige: 'standard' },
    { name: 'Continental Grand Prix', shortName: 'CGP', prestige: 'majeure' },
    { name: 'World Taekwondo Grand Circuit', shortName: 'WTGC', prestige: 'élite' },
  ],
}

export function getLeagueHierarchy(styleId: string): LeagueHierarchyEntry[] {
  return leagueHierarchyByStyle[styleId] ?? []
}

function getPlayerRankPurseMultiplier(playerRank: number | null): number {
  if (playerRank === null) return 1
  if (playerRank <= 1) return 2.35
  if (playerRank <= 3) return 2
  if (playerRank <= 5) return 1.7
  if (playerRank <= 10) return 1.4
  return 1.15
}

function getOpponentRankPurseMultiplier(opponentRank: number | null): number {
  if (opponentRank === null) return 1
  if (opponentRank <= 1) return 1.3
  if (opponentRank <= 3) return 1.2
  if (opponentRank <= 5) return 1.14
  if (opponentRank <= 10) return 1.08
  return 1.03
}

export function calculateRankedFightPurse(
  basePurse: number,
  playerRank: number | null,
  opponentRank: number | null,
  titleFight: boolean,
  prestige: LeagueDefinition['prestige'],
  context?: {
    leagueId?: string
    notoriety?: number
  },
): number {
  if (basePurse <= 0) return 0
  const rankingMultiplier = getPlayerRankPurseMultiplier(playerRank) * getOpponentRankPurseMultiplier(opponentRank)
  const titleShotMultiplier = prestige === 'élite' ? 4.5 : 3.75
  const multiplier = titleFight ? Math.max(rankingMultiplier, titleShotMultiplier) : rankingMultiplier
  if (titleFight && context?.leagueId === 'world-crown-boxing') {
    const notoriety = Math.max(0, Math.min(100, context.notoriety ?? 0))
    const titlePurseFloor = notoriety <= 80
      ? 20_000_000 + notoriety * notoriety * 7_500
      : 68_000_000 + Math.pow((notoriety - 80) / 20, 2) * 252_000_000
    const negotiatedPurse = basePurse * Math.min(1.35, rankingMultiplier)
    const worldTitlePurse = Math.min(450_000_000, Math.max(titlePurseFloor, negotiatedPurse))
    return Math.round(worldTitlePurse / 100_000) * 100_000
  }
  const roundingStep = basePurse >= 1_000_000 ? 10_000 : basePurse >= 100_000 ? 1_000 : basePurse >= 10_000 ? 500 : 100
  return Math.round((basePurse * multiplier) / roundingStep) * roundingStep
}

export const leagueDefinitions: LeagueDefinition[] = [
  {
    id: 'crown-boxing-group',
    name: 'Crown Boxing Group',
    shortName: 'CBG',
    styleId: 'boxing',
    levelIds: ['private-ranking'],
    prestige: 'standard',
  },
  {
    id: 'international-ring-alliance',
    name: 'International Ring Alliance',
    shortName: 'IRA',
    styleId: 'boxing',
    levelIds: ['private-belt'],
    prestige: 'majeure',
  },
  {
    id: 'world-crown-boxing',
    name: 'World Crown Boxing Council',
    shortName: 'WCBC',
    styleId: 'boxing',
    levelIds: ['world-belt'],
    prestige: 'élite',
  },
  {
    id: 'global-fight-league',
    name: 'Global Fight League',
    shortName: 'GFL',
    styleId: 'mma',
    levelIds: ['mma-rising-promotion'],
    prestige: 'majeure',
  },
  {
    id: 'apex-fighting-championship',
    name: 'Apex Fighting Championship',
    shortName: 'AFC',
    styleId: 'mma',
    levelIds: ['mma-elite', 'mma-title'],
    prestige: 'élite',
  },
  {
    id: 'ultimate-titan-championship',
    name: 'Ultimate Titan Championship',
    shortName: 'UTC',
    styleId: 'mma',
    levelIds: ['mma-legendary', 'mma-legendary-title'],
    prestige: 'élite',
  },
  {
    id: 'siam-elite-championship',
    name: 'Siam Elite Championship',
    shortName: 'SEC',
    styleId: 'muay-thai',
    levelIds: ['muay-world', 'muay-private'],
    prestige: 'élite',
  },
  {
    id: 'zenith-world-circuit',
    name: 'Zenith World Circuit',
    shortName: 'ZWC',
    styleId: 'kickboxing',
    levelIds: ['kick-world-cup', 'kick-private'],
    prestige: 'élite',
  },
  {
    id: 'pan-global-grappling',
    name: 'Pan-Global Grappling League',
    shortName: 'PGGL',
    styleId: 'bjj',
    levelIds: ['bjj-pan-global', 'bjj-world'],
    prestige: 'élite',
  },
  {
    id: 'world-judo-masters',
    name: 'World Judo Masters',
    shortName: 'WJM',
    styleId: 'judo',
    levelIds: ['judo-grand-slam', 'judo-world', 'judo-olympic'],
    prestige: 'élite',
  },
  {
    id: 'global-wrestling-series',
    name: 'Global Wrestling Series',
    shortName: 'GWS',
    styleId: 'wrestling',
    levelIds: ['wrestling-ranking', 'wrestling-world', 'wrestling-olympic'],
    prestige: 'élite',
  },
  {
    id: 'world-taekwondo-grand-circuit',
    name: 'World Taekwondo Grand Circuit',
    shortName: 'WTGC',
    styleId: 'taekwondo',
    levelIds: ['tkd-grand-prix', 'tkd-world', 'tkd-olympic'],
    prestige: 'élite',
  },
]

function hash(value: string): number {
  let result = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index)
    result = Math.imul(result, 16777619)
  }
  return result >>> 0
}

function seededNumber(seed: string, minimum: number, maximum: number): number {
  return minimum + (hash(seed) % (maximum - minimum + 1))
}

function fighterScore(fighter: LeagueFighter): number {
  const winRate = fighter.wins / Math.max(1, fighter.wins + fighter.losses)
  return fighter.rating * 1.7 + winRate * 20 + fighter.momentum * 1.8
}

export function getActiveLeague(styleId: string, levelId: string): LeagueDefinition | null {
  return leagueDefinitions.find((league) => league.styleId === styleId && league.levelIds.includes(levelId)) ?? null
}

export function createLeagueState(league: LeagueDefinition, season = 2026): LeagueState {
  const rosterSeed = `${league.id}:${season}`
  const usedNames = new Set<string>()
  const archetypes = getCombatArchetypesForStyle(league.styleId)
  const fighters = Array.from({ length: 24 }, (_, index) => {
    const position = index + 1
    const country = countries[hash(`${rosterSeed}:country:${index}`) % countries.length]
    let firstName = country.firstNames[hash(`${rosterSeed}:first:${index}`) % country.firstNames.length]
    let lastName = country.lastNames[hash(`${rosterSeed}:last:${index}`) % country.lastNames.length]
    let fullName = `${firstName} ${lastName}`
    let attempt = 1
    while (usedNames.has(fullName)) {
      firstName = country.firstNames[hash(`${rosterSeed}:first:${index}:${attempt}`) % country.firstNames.length]
      lastName = country.lastNames[hash(`${rosterSeed}:last:${index}:${attempt}`) % country.lastNames.length]
      fullName = `${firstName} ${lastName}`
      attempt += 1
    }
    usedNames.add(fullName)

    const ranked = position <= 15
    const rating = ranked
      ? Math.max(70, 94 - position + seededNumber(`${rosterSeed}:rating:${index}`, -2, 2))
      : seededNumber(`${rosterSeed}:prospect-rating:${index}`, 65, 76)
    const totalFights = ranked
      ? seededNumber(`${rosterSeed}:fights:${index}`, 15, 34)
      : seededNumber(`${rosterSeed}:fights:${index}`, 7, 22)
    const winRate = ranked
      ? Math.max(0.57, 0.88 - position * 0.012 + seededNumber(`${rosterSeed}:rate:${index}`, -4, 4) / 100)
      : seededNumber(`${rosterSeed}:rate:${index}`, 58, 82) / 100
    const wins = Math.max(1, Math.round(totalFights * winRate))

    return {
      id: `${league.id}-${season}-fighter-${index + 1}`,
      firstName,
      lastName,
      countryId: country.id,
      age: seededNumber(`${rosterSeed}:age:${index}`, ranked ? 24 : 20, ranked ? 35 : 29),
      wins,
      losses: Math.max(0, totalFights - wins),
      rating,
      momentum: seededNumber(`${rosterSeed}:momentum:${index}`, -2, 3),
      rank: ranked ? position : null,
      archetypeId: archetypes[hash(`${rosterSeed}:archetype:${index}`) % archetypes.length]?.id,
    }
  })

  return {
    leagueId: league.id,
    season,
    lastSimulatedMonth: season * 12,
    rosterGeneration: 0,
    fighters,
    playerRank: null,
    playerMomentum: 0,
    playerWins: 0,
    playerLosses: 0,
    playerIsChampion: false,
    lastTitleFightSeason: null,
    titleDefenses: 0,
    titleShotLosses: 0,
    rebuildWinsSinceTitleLoss: 0,
  }
}

export function getLeagueTitleFightKind(state: LeagueState, requested: boolean): LeagueTitleFightKind {
  if (!requested) return 'none'

  const lastTitleFightSeason = state.lastTitleFightSeason ?? null
  const seasonsSinceTitleFight = lastTitleFightSeason === null
    ? Number.POSITIVE_INFINITY
    : state.season - lastTitleFightSeason

  if (state.playerIsChampion && state.playerRank === 1) {
    return seasonsSinceTitleFight >= 1 ? 'title-defense' : 'none'
  }

  if (state.playerRank !== 2) return 'none'
  if ((state.titleShotLosses ?? 0) > 0) {
    return (state.rebuildWinsSinceTitleLoss ?? 0) >= 2 ? 'title-shot' : 'none'
  }
  if (seasonsSinceTitleFight < 1) return 'none'
  return 'title-shot'
}

function mustRebuildAgainstLowerRanks(state: LeagueState): boolean {
  return !state.playerIsChampion
    && state.playerRank !== null
    && (state.titleShotLosses ?? 0) > 0
    && (state.rebuildWinsSinceTitleLoss ?? 0) < 2
}

export function getDisplayRank(state: LeagueState, fighter: LeagueFighter): number | null {
  if (fighter.rank === null) return null
  if (state.playerRank === null || fighter.rank < state.playerRank) return fighter.rank
  const shiftedRank = fighter.rank + 1
  return shiftedRank <= 15 ? shiftedRank : null
}

export function getRankedFighters(state: LeagueState): RankedFighter[] {
  return state.fighters
    .map((fighter) => ({ ...fighter, displayRank: getDisplayRank(state, fighter) }))
    .filter((fighter) => fighter.displayRank !== null)
    .sort((first, second) => first.displayRank! - second.displayRank!)
}

export function getProspects(state: LeagueState): LeagueFighter[] {
  return state.fighters.filter((fighter) => getDisplayRank(state, fighter) === null)
}

export function canCallOutFighter(
  state: LeagueState,
  fighter: LeagueFighter,
  player?: Pick<LeaguePlayer, 'wins' | 'losses'>,
): boolean {
  const targetRank = getDisplayRank(state, fighter)
  if (targetRank === null) return false
  if (state.playerRank === null) {
    const eligibilityRecord = player ?? {
      wins: state.playerWins ?? 0,
      losses: state.playerLosses ?? 0,
    }
    return canEnterLeagueTop15(eligibilityRecord)
      && targetRank === 15
      && (state.playerWins ?? 0) >= 3
  }
  return targetRank < state.playerRank && targetRank >= Math.max(1, state.playerRank - 3)
}

export function selectLeagueOpponent(
  state: LeagueState,
  seed: string,
  titleFight: boolean,
  calledOutFighterId: string | null,
  player?: LeaguePlayer,
  excludedFighterIds: string[] = [],
): RankedFighter {
  const excludedIds = new Set(excludedFighterIds)
  const availableFighters = state.fighters.filter((fighter) => !excludedIds.has(fighter.id))
  const sourceFighters = availableFighters.length > 0 ? availableFighters : state.fighters
  const roster = sourceFighters.map((fighter) => ({ ...fighter, displayRank: getDisplayRank(state, fighter) }))
  const calledOut = calledOutFighterId
    ? roster.find((fighter) => fighter.id === calledOutFighterId)
    : null
  if (calledOut && !titleFight) return calledOut

  const ranked = roster.filter((fighter) => fighter.displayRank !== null)
  if (titleFight) {
    const targetRank = state.playerIsChampion ? 2 : 1
    if (calledOut?.displayRank === targetRank) return calledOut
    return ranked.find((fighter) => fighter.displayRank === targetRank) ?? ranked[0]
  }

  if (state.playerRank !== null) {
    if (mustRebuildAgainstLowerRanks(state)) {
      const lowerRanked = ranked.filter((fighter) => {
        const distance = fighter.displayRank! - state.playerRank!
        return distance >= 1 && distance <= 4
      })
      if (lowerRanked.length > 0) {
        return lowerRanked[hash(`${seed}:rebuild`) % lowerRanked.length]
      }
    }
    const nearby = ranked.filter((fighter) => {
      const distance = Math.abs(fighter.displayRank! - state.playerRank!)
      return distance >= 1 && distance <= 4
    })
    return nearby.length > 0
      ? nearby[hash(`${seed}:nearby`) % nearby.length]
      : ranked[ranked.length - 1]
  }

  const prospects = roster.filter((fighter) => fighter.displayRank === null)
  if (!player || player.wins + player.losses < 6) {
    const prospectPool = prospects.length > 0 ? prospects : roster
    return prospectPool[hash(`${seed}:prospect`) % prospectPool.length]
  }

  const playerFights = player.wins + player.losses
  const playerWinRate = player.wins / Math.max(1, playerFights)
  const minimumOpponentFights = Math.max(7, playerFights - 7)
  const credibleProspects = prospects.filter((fighter) => {
    const opponentFights = fighter.wins + fighter.losses
    const opponentWinRate = fighter.wins / Math.max(1, opponentFights)
    return opponentFights >= minimumOpponentFights && opponentWinRate >= Math.max(0.52, playerWinRate - 0.28)
  })
  const pool = credibleProspects.length > 0 ? credibleProspects : prospects.length > 0 ? prospects : roster
  const closest = [...pool]
    .sort((first, second) => {
      const firstFights = first.wins + first.losses
      const secondFights = second.wins + second.losses
      const firstRate = first.wins / Math.max(1, firstFights)
      const secondRate = second.wins / Math.max(1, secondFights)
      const firstDistance = Math.abs(firstFights - playerFights) * 1.5
        + Math.abs(firstRate - playerWinRate) * 30
        + Math.abs(first.rating - player.rating)
      const secondDistance = Math.abs(secondFights - playerFights) * 1.5
        + Math.abs(secondRate - playerWinRate) * 30
        + Math.abs(second.rating - player.rating)
      return firstDistance - secondDistance
    })
    .slice(0, Math.min(3, pool.length))
  return closest[hash(`${seed}:credible-prospect`) % closest.length]
}

function rankLeagueFighters(fighters: LeagueFighter[]): LeagueFighter[] {
  const ordered = [...fighters].sort((first, second) => fighterScore(second) - fighterScore(first))
  const ranks = new Map(ordered.slice(0, 15).map((fighter, index) => [fighter.id, index + 1]))
  return fighters.map((fighter) => ({
    ...fighter,
    rank: ranks.get(fighter.id) ?? null,
  }))
}

function simulateRosterBouts(
  fighters: LeagueFighter[],
  seed: string,
  minimumBouts = 2,
  maximumBouts = 4,
): LeagueFighter[] {
  const updated = fighters.map((fighter) => ({ ...fighter }))
  const boutCount = seededNumber(`${seed}:count`, minimumBouts, maximumBouts)
  for (let bout = 0; bout < boutCount; bout += 1) {
    const firstIndex = hash(`${seed}:a:${bout}`) % updated.length
    let secondIndex = hash(`${seed}:b:${bout}`) % updated.length
    if (secondIndex === firstIndex) secondIndex = (secondIndex + 1) % updated.length
    const first = updated[firstIndex]
    const second = updated[secondIndex]
    const firstChance = 0.5 + (first.rating - second.rating) / 50 + (first.momentum - second.momentum) / 30
    const firstWon = (hash(`${seed}:result:${bout}`) % 1000) / 1000 < Math.max(0.18, Math.min(0.82, firstChance))
    const winner = firstWon ? first : second
    const loser = firstWon ? second : first
    winner.wins += 1
    winner.momentum = Math.min(5, winner.momentum + 1)
    winner.rating = Math.min(99, winner.rating + (winner.rating < loser.rating ? 2 : 1))
    loser.losses += 1
    loser.momentum = Math.max(-5, loser.momentum - 1)
    loser.rating = Math.max(55, loser.rating - 1)
  }
  return updated
}

function createLeagueProspect(
  league: LeagueDefinition,
  seed: string,
  generation: number,
  usedNames: Set<string>,
): LeagueFighter {
  const archetypes = getCombatArchetypesForStyle(league.styleId)
  let attempt = 0
  let country = countries[0]
  let firstName = country.firstNames[0]
  let lastName = country.lastNames[0]
  let fullName = `${firstName} ${lastName}`

  do {
    country = countries[hash(`${seed}:country:${attempt}`) % countries.length]
    firstName = country.firstNames[hash(`${seed}:first:${attempt}`) % country.firstNames.length]
    lastName = country.lastNames[hash(`${seed}:last:${attempt}`) % country.lastNames.length]
    fullName = `${firstName} ${lastName}`
    attempt += 1
  } while (usedNames.has(fullName) && attempt < 100)

  usedNames.add(fullName)
  const totalFights = seededNumber(`${seed}:fights`, 5, 12)
  const wins = Math.max(3, Math.round(totalFights * seededNumber(`${seed}:rate`, 58, 82) / 100))

  return {
    id: `${league.id}-prospect-${generation}-${hash(seed)}`,
    firstName,
    lastName,
    countryId: country.id,
    age: seededNumber(`${seed}:age`, 19, 24),
    wins,
    losses: Math.max(0, totalFights - wins),
    rating: seededNumber(`${seed}:rating`, 62, 74),
    momentum: seededNumber(`${seed}:momentum`, -1, 3),
    rank: null,
    archetypeId: archetypes[hash(`${seed}:archetype`) % archetypes.length]?.id,
  }
}

export function advanceLeagueState(
  state: LeagueState,
  league: LeagueDefinition,
  targetMonth: number,
  seed = league.id,
): LeagueState {
  let simulatedMonth = state.lastSimulatedMonth ?? state.season * 12
  const finalMonth = Math.max(simulatedMonth, Math.floor(targetMonth))
  const quarterCount = Math.min(160, Math.floor((finalMonth - simulatedMonth) / 3))
  if (quarterCount <= 0) return state

  let fighters = state.fighters.map((fighter) => ({ ...fighter }))
  let rosterGeneration = state.rosterGeneration ?? 0

  for (let quarter = 0; quarter < quarterCount; quarter += 1) {
    simulatedMonth += 3
    const quarterSeed = `${seed}:month:${simulatedMonth}`
    fighters = rankLeagueFighters(simulateRosterBouts(fighters, quarterSeed, 4, 7))

    if (simulatedMonth % 12 !== 0) continue

    fighters = fighters.map((fighter) => ({
      ...fighter,
      age: fighter.age + 1,
      rating: fighter.age >= 36
        ? Math.max(55, fighter.rating - seededNumber(`${quarterSeed}:decline:${fighter.id}`, 1, 2))
        : fighter.rating,
    }))

    const departingIds = new Set(fighters
      .filter((fighter) => {
        const departureRoll = seededNumber(`${quarterSeed}:departure:${fighter.id}`, 0, 99)
        const totalFights = fighter.wins + fighter.losses
        const winRate = fighter.wins / Math.max(1, totalFights)
        return fighter.age >= 41
          || (fighter.age >= 37 && departureRoll < 32)
          || (fighter.rank === null && fighter.momentum <= -4 && winRate < 0.5 && departureRoll < 55)
      })
      .map((fighter) => fighter.id))

    if (departingIds.size === 0 && simulatedMonth % 24 === 0) {
      const rosterCut = [...fighters]
        .filter((fighter) => fighter.rank === null)
        .sort((first, second) => fighterScore(first) - fighterScore(second))[0]
      if (rosterCut) departingIds.add(rosterCut.id)
    }

    if (departingIds.size > 0) {
      fighters = fighters.filter((fighter) => !departingIds.has(fighter.id))
      const usedNames = new Set(fighters.map((fighter) => `${fighter.firstName} ${fighter.lastName}`))
      while (fighters.length < 24) {
        rosterGeneration += 1
        fighters.push(createLeagueProspect(
          league,
          `${quarterSeed}:prospect:${rosterGeneration}`,
          rosterGeneration,
          usedNames,
        ))
      }
      fighters = rankLeagueFighters(fighters)
    }
  }

  return {
    ...state,
    season: Math.floor(simulatedMonth / 12),
    lastSimulatedMonth: simulatedMonth,
    rosterGeneration,
    fighters: rankLeagueFighters(fighters),
  }
}

export function updateLeagueAfterFight(
  state: LeagueState,
  opponentId: string,
  playerWon: boolean,
  seed: string,
  titleFight = false,
  playerCareerRecord?: Pick<LeaguePlayer, 'wins' | 'losses'>,
): LeagueState {
  let fighters = state.fighters.map((fighter) => ({ ...fighter }))
  const opponent = fighters.find((fighter) => fighter.id === opponentId)
  const opponentDisplayRank = opponent ? getDisplayRank(state, opponent) : null
  if (opponent) {
    if (playerWon) {
      opponent.losses += 1
      opponent.momentum = Math.max(-5, opponent.momentum - 2)
      opponent.rating = Math.max(55, opponent.rating - (opponentDisplayRank !== null ? 2 : 1))
    } else {
      opponent.wins += 1
      opponent.momentum = Math.min(5, opponent.momentum + 2)
      opponent.rating = Math.min(99, opponent.rating + 1)
    }
  }

  fighters = simulateRosterBouts(fighters, seed)
  fighters = rankLeagueFighters(fighters)

  let playerRank = state.playerRank
  let playerMomentum = state.playerMomentum + (playerWon ? 1 : -1)
  const playerWins = (state.playerWins ?? 0) + (playerWon ? 1 : 0)
  const playerLosses = (state.playerLosses ?? 0) + (playerWon ? 0 : 1)
  const rankingEligible = playerCareerRecord
    ? canEnterLeagueTop15(playerCareerRecord)
    : state.playerRank !== null || canEnterLeagueTop15({ wins: playerWins, losses: playerLosses })
  if (!rankingEligible) playerRank = null
  if (playerWon) {
    if (opponentDisplayRank !== null && rankingEligible) {
      playerRank = playerRank === null
        ? Math.min(15, opponentDisplayRank)
        : Math.max(1, Math.min(playerRank - 1, opponentDisplayRank))
    } else if (playerRank !== null && playerMomentum >= 2) {
      playerRank = Math.max(1, playerRank - 1)
    }
  } else if (playerRank !== null) {
    playerRank += playerMomentum <= -3 ? 2 : 1
    if (playerRank > 15) playerRank = null
  }
  playerMomentum = Math.max(-5, Math.min(5, playerMomentum))

  let playerIsChampion = state.playerIsChampion ?? false
  let lastTitleFightSeason = state.lastTitleFightSeason ?? null
  let titleDefenses = state.titleDefenses ?? 0
  let titleShotLosses = state.titleShotLosses ?? 0
  let rebuildWinsSinceTitleLoss = state.rebuildWinsSinceTitleLoss ?? 0

  if (titleFight && rankingEligible) {
    lastTitleFightSeason = state.season
    if (playerWon) {
      if (playerIsChampion) titleDefenses += 1
      playerIsChampion = true
      playerRank = 1
      rebuildWinsSinceTitleLoss = 0
    } else {
      playerIsChampion = false
      titleShotLosses += 1
      rebuildWinsSinceTitleLoss = 0
      playerRank = Math.max(2, playerRank ?? 2)
    }
  } else if (playerWon && !playerIsChampion && titleShotLosses > 0) {
    rebuildWinsSinceTitleLoss = Math.min(2, rebuildWinsSinceTitleLoss + 1)
  }

  return {
    ...state,
    fighters,
    playerRank,
    playerMomentum,
    playerWins,
    playerLosses,
    playerIsChampion,
    lastTitleFightSeason,
    titleDefenses,
    titleShotLosses,
    rebuildWinsSinceTitleLoss,
  }
}

export function fighterFullName(fighter: LeagueFighter): string {
  return `${fighter.firstName} ${fighter.lastName}`
}
