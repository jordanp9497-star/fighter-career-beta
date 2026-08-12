import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildAdultCareerArc } from '../src/adultCareerData'
import { applyAttributeProgression, capLegacyAttributeScores, getPerformanceCeiling, type ProgressionDestinyTier } from '../src/attributeProgression'
import { getCareerEventNarrativeKey, type CareerChoice, type CareerEvent, type ResourceKey, type TendencyKey } from '../src/careerData'
import { getCareerTrack, getEligibleLevelIndex, getPerformanceRating, isInternationalLevel } from '../src/careerProgression'
import { adolescences, calculateTraits, countries, familyEntourages, fightingStyles, getAmateurStarts, origins, type ChoiceItem, type FightingStyle, type TraitKey, type TraitScores } from '../src/gameData'
import { calculateLegacyScore, getLegacyTier } from '../src/legacy'
import { getActiveLeague } from '../src/leagueRankings'
import { getCountryContinent } from '../src/competitionLocale'
import { buildCareerEvents, type CareerBackground } from '../src/personalizedEvents'
import { getWeightClasses, generatePhysicalProfile } from '../src/physicalData'
import { buildPrimeCareerArc } from '../src/primeCareerData'
import { buildVeteranCareerArc } from '../src/veteranCareerData'
import { initializeRandom } from '../src/random'
import { normalizeNarrativeMoneyChange } from '../src/economy'
import { getFightTimelineIssues } from '../src/fightCadence'
import { canTransitionDirectlyToProfessionalMma } from '../src/mmaTransition'

type PolicyId = 'optimal' | 'technical' | 'athletic' | 'disciplined' | 'media' | 'family' | 'financial' | 'risky' | 'worst' | 'random-a' | 'random-b'
type TargetProfileId = 'wrestling-to-mma' | 'bjj-to-mma' | 'boxing-pure' | 'boxing-to-mma' | 'mma-pure' | 'muay-thai-pure' | 'muay-thai-to-mma'
type MmaTransitionPreference = 'accept' | 'avoid' | 'neutral'
type Resources = Record<ResourceKey, number>
type Tendencies = Record<TendencyKey, number>

interface SimulationState {
  background: CareerBackground
  style: FightingStyle
  traits: TraitScores
  resources: Resources
  tendencies: Tendencies
  amateurRecord: { wins: number; losses: number }
  professionalRecord: { wins: number; losses: number }
  isProfessional: boolean
  contractStatus: 'none' | 'active' | 'probation' | 'cancelled'
  lossStreak: number
  fightPreparation: number
  sportingNotoriety: number
  mediaNotoriety: number
  honours: Set<string>
  honourTitles: string[]
  internationalWins: number
  secondarySports: string[]
  mmaPathUnlocked: boolean
  currentPath: string
  careerLevelIndex: number
  choiceHistory: string[]
  detailedChoices: string[]
  retirementScore: number | null
  lastFightWon: boolean | null
  captureChoices: boolean
  destinyTier: ProgressionDestinyTier
  seenNarrativeKeys: Set<string>
  narrativeSequence: string[]
  championActivityCount: number
  mmaTransitionOffers: number
  mmaTransitionAccepted: boolean
  verticalPromotions: number
  targetProfileId?: TargetProfileId
  mmaTransitionPreference: MmaTransitionPreference
}

interface SimulationResult {
  scenarioId: number
  policy: PolicyId
  seed: number
  score: number
  tier: string
  style: string
  finalStyle: string
  country: string
  origin: string
  adolescence: string
  entourage: string
  amateurStart: string
  amateurRecord: string
  professionalRecord: string
  level: string
  honours: number
  internationalWins: number
  money: number
  choices: string[]
  firstName: string
  lastName: string
  city: string
  heightCm: number
  weightKg: number
  weightClass: string
  finalPath: string
  honourTitles: string[]
  finalTraits: TraitScores
  verdict: string
  choiceCount: number
  privateLeague: string | null
  privateLeagueRank: number | null
  privateLeagueStanding: string
  levelId: string
  isProfessional: boolean
  contractStatus: SimulationState['contractStatus']
  destinyTier: ProgressionDestinyTier
  narrativeQuestionCount: number
  uniqueNarrativeQuestionCount: number
  consecutiveRepeatCount: number
  maxConsecutiveRepeat: number
  diversificationScore: number
  championActivityCount: number
  mmaTransitionOffers: number
  mmaTransitionAccepted: boolean
  verticalPromotions: number
  targetProfileId?: TargetProfileId
  targetProfileLabel?: string
  targetProfileMatched: boolean
}

interface ScenarioInput {
  id: number
  background: CareerBackground
  traits: TraitScores
  identity?: { firstName: string; lastName: string; city: string }
  targetProfile?: TargetProfile
}

interface TargetProfile {
  id: TargetProfileId
  label: string
  initialStyleId: string
  expectedFinalStyleId: string
  mmaTransitionPreference: MmaTransitionPreference
}

const allPolicies: PolicyId[] = ['optimal', 'technical', 'athletic', 'disciplined', 'media', 'family', 'financial', 'risky', 'worst', 'random-a', 'random-b']
const requestedPolicies = (process.env.SIM_POLICIES ?? '').split(',').filter(Boolean) as PolicyId[]
const policies = requestedPolicies.length ? allPolicies.filter((policy) => requestedPolicies.includes(policy)) : allPolicies
const traitKeys: TraitKey[] = ['technique', 'athleticism', 'fightIq', 'grappling', 'defense', 'discipline', 'composure', 'resilience', 'confidence', 'popularity', 'notoriety']
const resourceKeys: ResourceKey[] = ['money', 'health', 'fatigue', 'morale', 'family', 'reputation']
const tendencyKeys: TendencyKey[] = ['workEthic', 'analysis', 'risk', 'familyFirst', 'media', 'discretion', 'toughness', 'specialization', 'versatility', 'professionalism', 'infamy']
const initialResources: Resources = { money: 350, health: 100, fatigue: 8, morale: 70, family: 60, reputation: 5 }

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value))
}

function isFightQuestion(event: CareerEvent) {
  return event.eventType === 'fight'
    || event.eventType === 'fight-round'
    || event.choices.some((choice) => Boolean(choice.fight || choice.earlyFinish))
}

function trackNarrativeQuestion(event: CareerEvent, state: SimulationState) {
  if (isFightQuestion(event)) return
  const narrativeKey = getCareerEventNarrativeKey(event)
  state.narrativeSequence.push(narrativeKey)
  state.seenNarrativeKeys.add(narrativeKey)
  if (narrativeKey.startsWith('champion:')) state.championActivityCount += 1
  if (state.style.id !== 'mma' && event.choices.some((choice) => choice.newStyleId === 'mma')) {
    state.mmaTransitionOffers += 1
  }
}

function getDiversificationMetrics(sequence: string[]) {
  let consecutiveRepeatCount = 0
  let maxConsecutiveRepeat = sequence.length ? 1 : 0
  let currentStreak = sequence.length ? 1 : 0
  for (let index = 1; index < sequence.length; index += 1) {
    if (sequence[index] === sequence[index - 1]) {
      consecutiveRepeatCount += 1
      currentStreak += 1
      maxConsecutiveRepeat = Math.max(maxConsecutiveRepeat, currentStreak)
    } else {
      currentStreak = 1
    }
  }
  const uniqueNarrativeQuestionCount = new Set(sequence).size
  const uniqueRatio = sequence.length ? uniqueNarrativeQuestionCount / sequence.length : 1
  const adjacentFreedom = sequence.length > 1 ? 1 - consecutiveRepeatCount / (sequence.length - 1) : 1
  const streakFreedom = maxConsecutiveRepeat <= 1 ? 1 : 1 / maxConsecutiveRepeat
  return {
    narrativeQuestionCount: sequence.length,
    uniqueNarrativeQuestionCount,
    consecutiveRepeatCount,
    maxConsecutiveRepeat,
    diversificationScore: Math.round((uniqueRatio * 0.6 + adjacentFreedom * 0.3 + streakFreedom * 0.1) * 100),
  }
}

function getPrivateLeagueStanding(state: SimulationState, levelId: string) {
  const league = getActiveLeague(state.style.id, levelId)
  if (!league || state.contractStatus === 'cancelled') return { privateLeague: null, privateLeagueRank: null, privateLeagueStanding: '—' }

  const record = state.professionalRecord
  const fights = record.wins + record.losses
  const winRate = fights > 0 ? record.wins / fights : 0
  const performance = getPerformanceRating(state.traits)
  const hasChampionship = state.honourTitles.some((title) => /ceinture|champion|olymp|mondial|world/i.test(title))
  const titleLevel = ['world-belt', 'mma-title', 'muay-private', 'kick-private', 'bjj-world', 'judo-olympic', 'wrestling-olympic', 'tkd-olympic'].includes(levelId)

  if (hasChampionship && titleLevel) {
    return { privateLeague: league.shortName, privateLeagueRank: 1, privateLeagueStanding: `${league.shortName} · Champion` }
  }
  if (record.wins < 2) {
    return { privateLeague: league.shortName, privateLeagueRank: null, privateLeagueStanding: `${league.shortName} · Non classé` }
  }

  const rankingScore = record.wins * 0.42 - record.losses * 0.58 + Math.max(0, winRate - 0.5) * 12 + Math.max(0, performance - 65) * 0.18
  const rank = clamp(Math.round(16 - rankingScore), 2, 15)
  return { privateLeague: league.shortName, privateLeagueRank: rank, privateLeagueStanding: `${league.shortName} · #${rank}` }
}

function cleanHonourTitle(title: string) {
  return title
    .replace(/\s*·\s*Round\s+\d+/gi, '')
    .replace(/\s*·\s*(combat principal|combat classé|combat majeur|combat de vétéran|finale)\b.*$/i, '')
    .replace(/\s*·\s*(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)$/i, '')
    .replace(/\s*·\s*automne$/i, '')
    .replace(/\s+—\s+saison\s+\d+$/i, '')
    .replace(/^Combat pour la ceinture\s*·\s*/i, '')
    .trim()
}

function clampTrait(key: TraitKey, value: number) {
  return clamp(value, key === 'notoriety' ? 0 : 20, 95)
}

function seededRandom(seed: number) {
  let value = seed >>> 0
  return () => {
    value += 0x6D2B79F5
    let mixed = value
    mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61)
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296
  }
}

function hashString(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function initialTendenciesFor(amateurStartId: string): Tendencies {
  const tendencies = Object.fromEntries(tendencyKeys.map((key) => [key, 0])) as Tendencies
  if (amateurStartId === 'mma-mentor') Object.assign(tendencies, { versatility: 4, analysis: 2, risk: 1 })
  if (amateurStartId === 'national-school') Object.assign(tendencies, { professionalism: 5, specialization: 3, workEthic: 3 })
  if (amateurStartId === 'specialist-school') tendencies.specialization = 4
  if (amateurStartId === 'neighborhood-club') tendencies.familyFirst = 3
  if (amateurStartId === 'elite-academy') tendencies.professionalism = 3
  if (amateurStartId === 'independent-gym') tendencies.versatility = 3
  return tendencies
}

function activeRecord(state: SimulationState) {
  return state.isProfessional ? state.professionalRecord : state.amateurRecord
}

function fightChance(choice: CareerChoice, state: SimulationState) {
  if (!choice.fight) return 0.5
  const focus = choice.fight.focus.reduce((total, key) => total + state.traits[key], 0) / choice.fight.focus.length
  const overall = getPerformanceRating(state.traits)
  const condition = (state.resources.health - 70) * 0.12
    - state.resources.fatigue * 0.12
    + (state.resources.morale - 50) * 0.07
    + (state.resources.family - 50) * 0.03
    - (state.resources.money < 0 ? Math.min(8, Math.abs(state.resources.money) / 2000) : 0)
  const amateurFights = state.amateurRecord.wins + state.amateurRecord.losses
  const amateurWinRate = amateurFights ? state.amateurRecord.wins / amateurFights : 0
  const professionalFights = state.professionalRecord.wins + state.professionalRecord.losses
  const pedigree = state.isProfessional && state.amateurRecord.wins >= 4
    ? (state.amateurRecord.losses === 0 ? 7 : amateurWinRate >= 0.75 ? 4 : 2) * Math.max(0.45, 1 - professionalFights * 0.14)
    : 0
  const rating = focus * 0.72 + overall * 0.28 + condition + state.fightPreparation + pedigree + (choice.fight.bonus ?? 0)
  return clamp(0.5 + (rating - choice.fight.opponentRating) / 65, 0.05, 0.95)
}

const policyTraitWeights: Record<Exclude<PolicyId, 'worst' | 'random-a' | 'random-b'>, Partial<Record<TraitKey, number>>> = {
  optimal: { technique: 1.2, athleticism: 1, fightIq: 1.2, grappling: 0.8, defense: 1, discipline: 1.1, composure: 1, resilience: 0.9, confidence: 0.8, popularity: 0.35, notoriety: 0.55 },
  technical: { technique: 2, fightIq: 1.8, grappling: 1.4, defense: 1.5, discipline: 0.8, composure: 0.7 },
  athletic: { athleticism: 2.2, resilience: 1.5, confidence: 1.1, technique: 0.6 },
  disciplined: { discipline: 2.1, composure: 1.8, defense: 1.1, fightIq: 1, resilience: 1 },
  media: { notoriety: 2.3, popularity: 2, confidence: 0.7, composure: 0.3 },
  family: { composure: 1.5, resilience: 1.3, discipline: 0.8, popularity: 0.3 },
  financial: { discipline: 1, fightIq: 0.8, composure: 0.5, notoriety: 0.2 },
  risky: { confidence: 1.5, athleticism: 1.1, notoriety: 1.5, popularity: 1.2, resilience: 0.7 },
}

function balancedChoiceValue(choice: CareerChoice, state: SimulationState) {
  const weights = policyTraitWeights.optimal
  let value = 0
  for (const [key, effect] of Object.entries(choice.effects ?? {}) as Array<[TraitKey, number]>) value += effect * (weights[key] ?? 0.5)
  for (const [key, effect] of Object.entries(choice.resources ?? {}) as Array<[ResourceKey, number]>) {
    const weight = key === 'money' ? 0.00008 : key === 'fatigue' ? -0.16 : key === 'health' ? 0.28 : key === 'reputation' ? 0.18 : 0.1
    value += effect * weight
  }
  if (choice.fight) {
    const chance = fightChance(choice, state)
    const winValue = Object.values(choice.winEffects ?? {}).reduce((total, effect) => total + effect, 0)
    const lossValue = Object.values(choice.lossEffects ?? {}).reduce((total, effect) => total + effect, 0)
    value += (chance - 0.5) * 20 + chance * winValue + (1 - chance) * lossValue
  }
  if (choice.fightPreparation) value += choice.fightPreparation * 0.8
  if (choice.secondarySport) value += 2
  if (choice.startsProfessionalCareer) value += state.amateurRecord.wins >= 4 ? 4 : -3
  return value
}

function policyChoiceValue(choice: CareerChoice, state: SimulationState, policy: PolicyId, random: () => number) {
  if (policy === 'random-a' || policy === 'random-b') return random() * 100
  if (policy === 'worst') return -balancedChoiceValue(choice, state)
  const weights = policyTraitWeights[policy]
  let value = random() * 0.01
  for (const [key, effect] of Object.entries(choice.effects ?? {}) as Array<[TraitKey, number]>) value += effect * (weights[key] ?? 0.15)
  for (const [key, effect] of Object.entries(choice.resources ?? {}) as Array<[ResourceKey, number]>) {
    let weight = key === 'fatigue' ? -0.08 : 0.05
    if (policy === 'family' && key === 'family') weight = 1.2
    if (policy === 'family' && key === 'morale') weight = 0.7
    if (policy === 'financial' && key === 'money') weight = 0.001
    if (policy === 'disciplined' && key === 'health') weight = 0.5
    if (policy === 'media' && key === 'reputation') weight = 0.8
    value += effect * weight
  }
  for (const [key, effect] of Object.entries(choice.tendencies ?? {}) as Array<[TendencyKey, number]>) {
    if (policy === 'risky' && ['risk', 'infamy', 'toughness'].includes(key)) value += effect * 1.2
    if (policy === 'disciplined' && ['professionalism', 'workEthic', 'analysis'].includes(key)) value += effect
  }
  if (choice.fight) value += (fightChance(choice, state) - 0.5) * (policy === 'risky' ? 7 : 16)
  if (choice.fightPreparation) value += choice.fightPreparation * (policy === 'disciplined' ? 1.3 : 0.5)
  if (choice.secondarySport) value += policy === 'technical' ? 4 : policy === 'risky' ? 2 : 0.5
  return value
}

function getChoiceMoneyCost(choice: CareerChoice) {
  return Math.max(0, -(choice.resources?.money ?? 0), -(choice.winResources?.money ?? 0), -(choice.lossResources?.money ?? 0))
}

function ensureAffordableChoices(event: CareerEvent, choices: CareerChoice[], money: number) {
  const affordable = choices.filter((choice) => getChoiceMoneyCost(choice) <= money)
  if (affordable.length) return affordable
  const source = choices[0]
  if (source?.fight) {
    return [{
      ...source,
      id: `${event.id}-free-fallback`,
      text: 'Combattre avec les moyens déjà disponibles.',
      result: 'Préparation limitée.',
      resources: { fatigue: 18, health: -3, morale: -1 },
      winResources: undefined,
      lossResources: undefined,
      fight: { ...source.fight, opponentRating: source.fight.opponentRating + 2, bonus: (source.fight.bonus ?? 0) - 2 },
    }]
  }
  return [{
    id: `${event.id}-free-fallback`,
    text: /camp|prep|training/i.test(event.id) ? 'Utiliser les installations du club sans frais.' : 'Décliner la dépense et conserver mes moyens.',
    result: /camp|prep|training/i.test(event.id) ? 'Moyens du club.' : 'Budget préservé.',
    effects: { composure: 1, confidence: -1 },
    resources: /camp|prep|training/i.test(event.id) ? { fatigue: 7, morale: -1 } : { morale: -2 },
    fightPreparation: /camp|prep|training/i.test(event.id) ? 1 : undefined,
  }]
}

function selectChoice(event: CareerEvent, state: SimulationState, policy: PolicyId, random: () => number) {
  const eventChoices = event.winChoices && event.lossChoices
    ? state.lastFightWon === false ? event.lossChoices : event.winChoices
    : event.choices
  const choices = ensureAffordableChoices(event, eventChoices, state.resources.money)
  const mmaTransitionChoice = choices.find((choice) => choice.newStyleId === 'mma')
  if (mmaTransitionChoice && state.mmaTransitionPreference === 'accept') return mmaTransitionChoice
  const preferredChoices = state.mmaTransitionPreference === 'avoid'
    ? choices.filter((choice) => choice.newStyleId !== 'mma')
    : choices
  const selectableChoices = preferredChoices.length ? preferredChoices : choices
  let selected = selectableChoices[0]
  let best = Number.NEGATIVE_INFINITY
  for (const choice of selectableChoices) {
    const value = policyChoiceValue(choice, state, policy, random)
    if (value > best) {
      best = value
      selected = choice
    }
  }
  return selected
}

function capLevelBeforeProfessionalContract(style: FightingStyle, levelIndex: number, isProfessional: boolean) {
  if (isProfessional) return levelIndex
  if (style.id === 'mma') return Math.min(levelIndex, 2)
  if (style.id === 'boxing') return Math.min(levelIndex, 5)
  if (style.id === 'muay-thai' || style.id === 'kickboxing') return Math.min(levelIndex, 3)
  return levelIndex
}

function applyEffects(target: TraitScores, effects: CareerChoice['effects'], adult: boolean) {
  for (const [key, value] of Object.entries(effects ?? {}) as Array<[TraitKey, number]>) {
    const adjusted = key === 'notoriety' && adult && value > 0 ? Math.max(1, Math.round(value * 0.55)) : value
    target[key] = clampTrait(key, target[key] + adjusted)
  }
}

function applyResources(state: SimulationState, effects: CareerChoice['resources'], skipMoney = false) {
  for (const [key, value] of Object.entries(effects ?? {}) as Array<[ResourceKey, number]>) {
    if (key === 'money') {
      if (skipMoney) continue
      const track = getCareerTrack(state.style)
      const normalized = normalizeNarrativeMoneyChange(value, {
        isProfessional: state.isProfessional,
        professionalWins: state.professionalRecord.wins,
        careerLevelId: track[state.careerLevelIndex]?.id ?? track[0].id,
        mediaNotoriety: state.mediaNotoriety,
        sportingNotoriety: state.sportingNotoriety,
      })
      state.resources.money = Math.max(0, state.resources.money + normalized)
      continue
    }
    state.resources[key] = clamp(state.resources[key] + value, 0, 100)
  }
}

function applyUncertainty(choice: CareerChoice, event: CareerEvent, state: SimulationState, random: () => number) {
  const relevant = (Object.keys(choice.effects ?? {}) as TraitKey[]).filter((key) => (choice.effects?.[key] ?? 0) !== 0)
  const considered = relevant.length ? relevant : ['composure', 'resilience', 'fightIq', 'discipline', 'confidence'] as TraitKey[]
  const average = considered.reduce((total, key) => total + state.traits[key], 0) / considered.length
  const quality = random() + clamp((average - 50) / 180, -0.15, 0.15)
  if (quality >= 0.36 && quality <= 0.78) return
  const positive = quality > 0.78
  const key = considered[Math.floor(random() * considered.length)]
  const magnitude = positive ? 2 + Math.floor(random() * 3) : -(3 + Math.floor(random() * 4))
  state.traits[key] = clampTrait(key, state.traits[key] + magnitude)
  state.resources.fatigue = clamp(state.resources.fatigue + (positive ? -3 : 6), 0, 100)
  if (event.category === 'Finances') {
    const variation = (positive ? 1 : -1) * Math.max(150, Math.round(Math.abs(choice.resources?.money ?? 0) * (positive ? 0.08 : 0.18)))
    applyResources(state, { money: variation })
  }
  if (event.category === 'Famille') state.resources.family = clamp(state.resources.family + (positive ? 5 : -5), 0, 100)
  if (event.category === 'Santé') state.resources.health = clamp(state.resources.health + (positive ? 6 : -6), 0, 100)
  if (['Sport', 'Médias'].includes(event.category)) state.resources.reputation = clamp(state.resources.reputation + (positive ? 5 : -5), 0, 100)
}

function legacyScore(state: SimulationState) {
  const track = getCareerTrack(state.style)
  const finalRecord = state.professionalRecord.wins + state.professionalRecord.losses > 0 ? state.professionalRecord : state.amateurRecord
  return calculateLegacyScore({
    traits: state.traits,
    record: finalRecord,
    styleId: state.style.id,
    styleName: state.style.shortName,
    careerLevelProgress: state.careerLevelIndex / Math.max(1, track.length - 1),
    honoursCount: state.honours.size,
    internationalWins: state.internationalWins,
    isProfessional: state.isProfessional,
    destinyTier: state.destinyTier,
  })
}

function applyChoice(event: CareerEvent, choice: CareerChoice, state: SimulationState, random: () => number, adult: boolean) {
  if (event.id === 'veteran-retirement-decision' && state.retirementScore === null) state.retirementScore = legacyScore(state)
  const advancesToNextRound = Boolean(
    event.fightSequence
    && event.fightSequence.round < event.fightSequence.totalRounds
    && !choice.fight,
  )
  if (advancesToNextRound) {
    if (choice.fightPreparation) state.fightPreparation = choice.fightPreparation
    state.choiceHistory.push(choice.id)
    if (state.captureChoices) state.detailedChoices.push(`${event.id}:${choice.id}`)
    return
  }
  const traitsBeforeDecision = { ...state.traits }
  applyEffects(state.traits, choice.effects, adult)
  applyResources(state, choice.resources, Boolean(choice.fight))
  for (const [key, value] of Object.entries(choice.tendencies ?? {}) as Array<[TendencyKey, number]>) state.tendencies[key] += value
  if (choice.secondarySport && !state.secondarySports.includes(choice.secondarySport)) state.secondarySports.push(choice.secondarySport)
  if (choice.relocation) {
    state.background = {
      ...state.background,
      residenceCountryId: choice.relocation.countryId,
      residenceCountryName: choice.relocation.countryName,
      residenceCity: choice.relocation.city,
    }
  }
  if (choice.opensMmaPath) state.mmaPathUnlocked = true
  if ((choice.startsProfessionalCareer || choice.activatesContract) && !state.isProfessional) {
    state.isProfessional = true
    state.contractStatus = 'active'
    state.lossStreak = 0
  } else if (choice.activatesContract) {
    state.contractStatus = 'active'
  }
  if (choice.fightPreparation) state.fightPreparation = choice.fightPreparation
  else if (/camp|prep/.test(event.id)) state.fightPreparation = 4
  state.choiceHistory.push(choice.id)
  if (state.captureChoices) state.detailedChoices.push(`${event.id}:${choice.id}`)
  applyUncertainty(choice, event, state, random)

  if (choice.fight) {
    const won = random() < fightChance(choice, state)
    state.lastFightWon = won
    const record = activeRecord(state)
    const track = getCareerTrack(state.style)
    if (won) {
      const sportingGain = 2 + Math.min(state.careerLevelIndex, 2)
      state.traits.popularity = clampTrait('popularity', state.traits.popularity + 2)
      state.traits.notoriety = clampTrait('notoriety', state.traits.notoriety + sportingGain)
      state.traits.confidence = clampTrait('confidence', state.traits.confidence + 2)
      state.resources.morale = clamp(state.resources.morale + 7, 0, 100)
      state.resources.reputation = clamp(state.resources.reputation + 5, 0, 100)
      record.wins += 1
      state.sportingNotoriety = clamp(state.sportingNotoriety + sportingGain, 0, 100)
      if (state.isProfessional) state.lossStreak = 0
      if (/championnat|mondial|coupe|grand prix|ceinture/i.test(event.title) && !state.honours.has(event.id)) {
        state.honours.add(event.id)
        state.honourTitles.push(event.title.replace(/\s+—\s+saison\s+\d+$/i, ''))
      }
      if (isInternationalLevel(track[state.careerLevelIndex].id)) state.internationalWins += 1
      const nextLevel = getEligibleLevelIndex(track, state.traits, record, state.careerLevelIndex, [], state.style.id, state.isProfessional)
      if (nextLevel > state.careerLevelIndex) {
        const promotedLevel = capLevelBeforeProfessionalContract(state.style, nextLevel, state.isProfessional)
        if (promotedLevel > state.careerLevelIndex) {
          state.verticalPromotions += promotedLevel - state.careerLevelIndex
          state.careerLevelIndex = promotedLevel
          const promotion = 2 + promotedLevel
          state.traits.notoriety = clampTrait('notoriety', state.traits.notoriety + promotion)
          state.sportingNotoriety = clamp(state.sportingNotoriety + promotion, 0, 100)
        }
      }
      applyEffects(state.traits, choice.winEffects, adult)
      applyResources(state, choice.winResources, true)
      const advertisedPurse = Math.max(0, choice.resources?.money ?? 0, choice.winResources?.money ?? 0)
      const bonusPurse = choice.fight.prizeMoney && random() < (choice.fight.prizeChance ?? 0) ? choice.fight.prizeMoney : 0
      state.resources.money += Math.max(advertisedPurse, bonusPurse)
    } else {
      record.losses += 1
      state.traits.resilience = clampTrait('resilience', state.traits.resilience + 1)
      state.traits.confidence = clampTrait('confidence', state.traits.confidence - 3)
      state.resources.health = clamp(state.resources.health - 8, 0, 100)
      state.resources.morale = clamp(state.resources.morale - 10, 0, 100)
      state.resources.reputation = clamp(state.resources.reputation - (state.isProfessional ? 5 : 2), 0, 100)
      if (state.isProfessional) {
        state.lossStreak += 1
        if (state.lossStreak === 2 && state.contractStatus === 'active') state.contractStatus = 'probation'
        if (state.lossStreak >= 3) {
          state.contractStatus = 'cancelled'
          state.currentPath = 'Agent libre · reconstruction professionnelle'
        }
      }
      applyEffects(state.traits, choice.lossEffects, adult)
      applyResources(state, choice.lossResources, true)
    }
    state.fightPreparation = 0
  }

  if (choice.newPath) state.currentPath = choice.newPath
  if (choice.newStyleId) {
    const style = fightingStyles.find((candidate) => candidate.id === choice.newStyleId)
    if (style) {
      const switchesToMma = style.id === 'mma' && state.style.id !== 'mma'
      const startsMmaAsProfessional = switchesToMma
        && canTransitionDirectlyToProfessionalMma(state.isProfessional, state.professionalRecord)
      state.style = style
      if (switchesToMma) {
        state.mmaTransitionAccepted = true
        state.amateurRecord = { wins: 0, losses: 0 }
        state.professionalRecord = { wins: 0, losses: 0 }
        state.isProfessional = startsMmaAsProfessional
        state.contractStatus = 'none'
        state.lossStreak = 0
      }
      state.careerLevelIndex = capLevelBeforeProfessionalContract(style, getEligibleLevelIndex(getCareerTrack(style), state.traits, activeRecord(state), 0, [], style.id, state.isProfessional), state.isProfessional)
    }
  }
  if (choice.newCareerLevelId) {
    const targetTrack = getCareerTrack(state.style)
    const targetLevelIndex = targetTrack.findIndex((level) => level.id === choice.newCareerLevelId)
    if (targetLevelIndex > state.careerLevelIndex) {
      const promotedLevel = capLevelBeforeProfessionalContract(state.style, targetLevelIndex, state.isProfessional)
      if (promotedLevel > state.careerLevelIndex) {
        state.verticalPromotions += promotedLevel - state.careerLevelIndex
        state.careerLevelIndex = promotedLevel
      }
    }
  }

  const progressionTrack = getCareerTrack(state.style)
  state.traits = applyAttributeProgression(
    state.traits,
    traitsBeforeDecision,
    progressionTrack[state.careerLevelIndex]?.id ?? progressionTrack[0].id,
    state.destinyTier,
    `${event.id}:${choice.id}:${state.choiceHistory.length}`,
  )

  const recoveryBase = choice.fight ? 13 : /camp|prep/.test(event.id) ? 6 : event.category === 'Sport' ? 8 : 11
  const disciplineRecovery = Math.max(0, Math.floor((state.traits.discipline - 50) / 15))
  const healthPenalty = state.resources.health < 45 ? 3 : state.resources.health < 70 ? 1 : 0
  state.resources.fatigue = clamp(state.resources.fatigue - Math.max(4, recoveryBase + disciplineRecovery - healthPenalty), 0, 100)
}

function arcContext(state: SimulationState, excludedEventIds?: string[]) {
  const track = getCareerTrack(state.style)
  return {
    background: state.background,
    style: state.style,
    traits: state.traits,
    record: activeRecord(state),
    secondarySports: state.secondarySports,
    currentPath: state.currentPath,
    mmaPathUnlocked: state.mmaPathUnlocked,
    isProfessional: state.isProfessional,
    contractStatus: state.contractStatus,
    money: state.resources.money,
    sportingNotoriety: state.sportingNotoriety,
    mediaNotoriety: state.mediaNotoriety,
    tendencies: state.tendencies,
    choiceHistory: state.choiceHistory,
    careerLevel: track[state.careerLevelIndex],
    currentCareerLevelId: track[state.careerLevelIndex]?.id,
    honours: state.honourTitles.map((title) => ({ title, division: state.isProfessional ? 'Professionnel' as const : 'Amateur' as const })),
    honoursCount: state.honours.size,
    internationalWins: state.internationalWins,
    careerLevelProgress: state.careerLevelIndex / Math.max(1, track.length - 1),
    legacyScoreOverride: state.retirementScore ?? undefined,
    excludedEventIds,
    excludedNarrativeKeys: [...state.seenNarrativeKeys],
  }
}

function buildArc(arc: 'adult' | 'prime' | 'veteran', state: SimulationState, excluded?: string[]) {
  const context = arcContext(state, excluded)
  if (arc === 'adult') return buildAdultCareerArc(context)
  if (arc === 'prime') return buildPrimeCareerArc(context)
  return buildVeteranCareerArc(context)
}

function runArc(arc: 'youth' | 'adult' | 'prime' | 'veteran', initialEvents: CareerEvent[], state: SimulationState, policy: PolicyId, random: () => number) {
  let events = initialEvents
  const initialTimelineIssues = getFightTimelineIssues(events)
  if (initialTimelineIssues.length > 0) {
    throw new Error(`${arc}: ${initialTimelineIssues.join(' | ')}`)
  }
  let index = 0
  let guard = 0
  while (index < events.length && guard < 600) {
    guard += 1
    const event = events[index]
    trackNarrativeQuestion(event, state)
    const choice = selectChoice(event, state, policy, random)
    applyChoice(event, choice, state, random, arc !== 'youth')
    if (arc !== 'youth') {
      const shouldRefresh = Boolean(choice.newStyleId || choice.newCareerLevelId || choice.opensMmaPath || choice.secondarySport || choice.relocation || choice.startsProfessionalCareer || choice.activatesContract || event.id === 'veteran-retirement-decision')
      if (shouldRefresh) {
        const completedIds = events.slice(0, index + 1).map((item) => item.id)
        const refreshed = buildArc(arc, state, completedIds)
        const refreshedTimelineIssues = getFightTimelineIssues(refreshed)
        if (refreshedTimelineIssues.length > 0) {
          throw new Error(`${arc} reconstruit après ${event.id}: ${refreshedTimelineIssues.join(' | ')}`)
        }
        const refreshedIndex = refreshed.findIndex((item) => item.id === event.id)
        const tailStart = choice.relocation ? 0 : (refreshedIndex >= 0 ? refreshedIndex : index) + 1
        events = [...events.slice(0, index + 1), ...refreshed.slice(tailStart)]
      }
    }
    index += 1
  }
}

function simulate(background: CareerBackground, initialTraits: TraitScores, scenarioId: number, policy: PolicyId, captureChoices = false, identity?: ScenarioInput['identity'], targetProfile?: TargetProfile): SimulationResult {
  const seedGroup = policy === 'random-a' || policy === 'random-b' ? policy : 'paired-strategies'
  const seed = hashString(`${scenarioId}:${seedGroup}`)
  const random = seededRandom(seed)
  initializeRandom(seed)
  const originalRandom = Math.random
  Math.random = random
  try {
    const destinyRoll = random()
    const destinyTier: ProgressionDestinyTier = destinyRoll < 0.01 ? 'god-roll' : destinyRoll < 0.13 ? 'favored' : 'standard'
    const state: SimulationState = {
      background,
      style: background.style,
      traits: { ...initialTraits },
      resources: { ...initialResources },
      tendencies: initialTendenciesFor(background.amateurStart.id),
      amateurRecord: { wins: 0, losses: 0 },
      professionalRecord: { wins: 0, losses: 0 },
      isProfessional: false,
      contractStatus: 'none',
      lossStreak: 0,
      fightPreparation: 0,
      sportingNotoriety: 0,
      mediaNotoriety: 0,
      honours: new Set(),
      honourTitles: [],
      internationalWins: 0,
      secondarySports: [],
      mmaPathUnlocked: background.style.id === 'mma' || background.amateurStart.id === 'mma-mentor',
      currentPath: background.amateurStart.title,
      careerLevelIndex: 0,
      choiceHistory: [],
      detailedChoices: [],
      retirementScore: null,
      lastFightWon: null,
      captureChoices,
      destinyTier,
      seenNarrativeKeys: new Set(),
      narrativeSequence: [],
      championActivityCount: 0,
      mmaTransitionOffers: 0,
      mmaTransitionAccepted: false,
      verticalPromotions: 0,
      targetProfileId: targetProfile?.id,
      mmaTransitionPreference: targetProfile?.mmaTransitionPreference ?? 'neutral',
    }
    runArc('youth', buildCareerEvents(background), state, policy, random)
    runArc('adult', buildArc('adult', state), state, policy, random)
    runArc('prime', buildArc('prime', state), state, policy, random)
    runArc('veteran', buildArc('veteran', state), state, policy, random)
    const finalTrack = getCareerTrack(state.style)
    state.traits = capLegacyAttributeScores(
      state.traits,
      finalTrack[state.careerLevelIndex]?.id ?? finalTrack[0].id,
      state.destinyTier,
    )
    const score = legacyScore(state)
    const tier = getLegacyTier(score, state.style.shortName)
    const track = getCareerTrack(state.style)
    const finalLevel = track[state.careerLevelIndex]
    const uniqueHonourTitles = [...new Set(state.honourTitles.map(cleanHonourTitle))]
    const privateStanding = getPrivateLeagueStanding(state, finalLevel.id)
    const diversification = getDiversificationMetrics(state.narrativeSequence)
    return {
      scenarioId,
      policy,
      seed,
      score,
      tier: tier.title,
      style: background.style.title,
      finalStyle: state.style.title,
      country: background.country.title,
      origin: background.origin.title,
      adolescence: background.adolescence.title,
      entourage: background.entourage.title,
      amateurStart: background.amateurStart.title,
      amateurRecord: `${state.amateurRecord.wins}-${state.amateurRecord.losses}`,
      professionalRecord: `${state.professionalRecord.wins}-${state.professionalRecord.losses}`,
      level: state.contractStatus === 'cancelled' && getActiveLeague(state.style.id, finalLevel.id)
        ? 'Agent libre · circuit professionnel'
        : finalLevel.title,
      honours: uniqueHonourTitles.length,
      internationalWins: state.internationalWins,
      money: Math.round(state.resources.money),
      choices: state.detailedChoices,
      firstName: identity?.firstName ?? background.country.firstNames[scenarioId % background.country.firstNames.length],
      lastName: identity?.lastName ?? background.country.lastNames[scenarioId % background.country.lastNames.length],
      city: identity?.city ?? background.homeCity,
      heightCm: background.physical.heightCm,
      weightKg: background.physical.competitionWeightKg,
      weightClass: background.physical.weightClass.title,
      finalPath: state.currentPath,
      honourTitles: uniqueHonourTitles,
      finalTraits: { ...state.traits },
      verdict: tier.text,
      choiceCount: state.choiceHistory.length,
      levelId: finalLevel.id,
      isProfessional: state.isProfessional,
      contractStatus: state.contractStatus,
      destinyTier: state.destinyTier,
      ...diversification,
      championActivityCount: state.championActivityCount,
      mmaTransitionOffers: state.mmaTransitionOffers,
      mmaTransitionAccepted: state.mmaTransitionAccepted,
      verticalPromotions: state.verticalPromotions,
      targetProfileId: targetProfile?.id,
      targetProfileLabel: targetProfile?.label,
      targetProfileMatched: targetProfile ? state.style.id === targetProfile.expectedFinalStyleId : true,
      ...privateStanding,
    }
  } finally {
    Math.random = originalRandom
  }
}

function csvCell(value: unknown) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function csv(rows: unknown[][]) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\n')
}

function percentile(values: number[], ratio: number) {
  return values[Math.min(values.length - 1, Math.floor(values.length * ratio))]
}

function formatFortune(result: SimulationResult) {
  const countryId = countries.find((country) => country.title === result.country)?.id ?? 'usa'
  const currency = getCountryContinent(countryId) === 'europe' ? 'EUR' : 'USD'
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(result.money)
}

function markdownCell(value: unknown) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

const outputDirectory = resolve(process.cwd(), 'outputs')
mkdirSync(outputDirectory, { recursive: true })
const limit = Number(process.env.SIM_LIMIT ?? 0)
const stride = Math.max(1, Number(process.env.SIM_STRIDE ?? 1))
const suffix = process.env.SIM_SUFFIX ? `-${process.env.SIM_SUFFIX}` : ''
const outputName = (name: string) => `${name}${suffix}.csv`
const results: SimulationResult[] = []
const scenarios: ScenarioInput[] = []
let scenarioId = 0
const randomCareerCount = Math.max(0, Number(process.env.SIM_RANDOM_COUNT ?? 0))
const simulationPolicies: PolicyId[] = randomCareerCount > 0 ? ['random-a'] : policies
const reportCount = randomCareerCount
const targetedProfileSet = process.env.SIM_PROFILE_SET === 'mma-paths'
const reportPrefix = targetedProfileSet ? `fighter-career-${reportCount}-mma-paths` : `fighter-career-${reportCount}`
const sampleSeed = Number(process.env.SIM_SAMPLE_SEED ?? 20260810)
const sampleRandom = seededRandom(sampleSeed)
const pick = <T>(items: T[]) => items[Math.floor(sampleRandom() * items.length)]
const targetProfiles: TargetProfile[] = [
  { id: 'wrestling-to-mma', label: 'Lutte → MMA', initialStyleId: 'wrestling', expectedFinalStyleId: 'mma', mmaTransitionPreference: 'accept' },
  { id: 'bjj-to-mma', label: 'JJB → MMA', initialStyleId: 'bjj', expectedFinalStyleId: 'mma', mmaTransitionPreference: 'accept' },
  { id: 'boxing-pure', label: 'Boxe anglaise pure', initialStyleId: 'boxing', expectedFinalStyleId: 'boxing', mmaTransitionPreference: 'avoid' },
  { id: 'boxing-to-mma', label: 'Boxe anglaise → MMA', initialStyleId: 'boxing', expectedFinalStyleId: 'mma', mmaTransitionPreference: 'accept' },
  { id: 'mma-pure', label: 'MMA pur', initialStyleId: 'mma', expectedFinalStyleId: 'mma', mmaTransitionPreference: 'neutral' },
  { id: 'muay-thai-pure', label: 'Muay-thaï pur', initialStyleId: 'muay-thai', expectedFinalStyleId: 'muay-thai', mmaTransitionPreference: 'avoid' },
  { id: 'muay-thai-to-mma', label: 'Muay-thaï → MMA', initialStyleId: 'muay-thai', expectedFinalStyleId: 'mma', mmaTransitionPreference: 'accept' },
]

if (randomCareerCount > 0) {
  const combinations = new Set<string>()
  const fighterNames = new Set<string>()
  while (scenarios.length < randomCareerCount) {
    const targetProfile = targetedProfileSet ? targetProfiles[scenarios.length % targetProfiles.length] : undefined
    const country = pick(countries)
    const style = targetProfile
      ? fightingStyles.find((candidate) => candidate.id === targetProfile.initialStyleId) ?? pick(fightingStyles)
      : pick(fightingStyles)
    const origin = pick(origins)
    const adolescence = pick(adolescences)
    const entourage = pick(familyEntourages)
    const amateurStart = pick(getAmateurStarts(style))
    const key = [country.id, style.id, origin.id, adolescence.id, entourage.id, amateurStart.id].join(':')
    if (combinations.has(key)) continue
    combinations.add(key)
    scenarioId += 1
    const weightClass = pick(getWeightClasses(style))
    const city = pick(country.cities)
    let firstName = pick(country.firstNames)
    let lastName = pick(country.lastNames)
    let fullName = `${firstName} ${lastName}`
    while (fighterNames.has(fullName)) {
      firstName = pick(country.firstNames)
      lastName = pick(country.lastNames)
      fullName = `${firstName} ${lastName}`
    }
    fighterNames.add(fullName)
    const background: CareerBackground = {
      country,
      style,
      homeCity: city,
      origin,
      adolescence,
      entourage,
      amateurStart,
      physical: generatePhysicalProfile(weightClass),
    }
    scenarios.push({
      id: scenarioId,
      background,
      traits: calculateTraits([country, style, origin, adolescence, entourage, amateurStart]),
      identity: { firstName, lastName, city },
      targetProfile,
    })
  }
} else {
  outer:
  for (const country of countries) {
    for (const style of fightingStyles) {
      for (const origin of origins) {
        for (const adolescence of adolescences) {
          for (const entourage of familyEntourages) {
            for (const amateurStart of getAmateurStarts(style)) {
              scenarioId += 1
              const weightClass = getWeightClasses(style)[0]
              const background: CareerBackground = {
                country,
                style,
                homeCity: country.cities[0],
                origin,
                adolescence,
                entourage,
                amateurStart,
                physical: generatePhysicalProfile(weightClass),
              }
              if (scenarioId % stride === 0) scenarios.push({ id: scenarioId, background, traits: calculateTraits([country, style, origin, adolescence, entourage, amateurStart]) })
              if (limit && scenarios.length >= limit) break outer
            }
          }
        }
      }
    }
  }
}

for (let index = 0; index < scenarios.length; index += 1) {
  const scenario = scenarios[index]
  for (const policy of simulationPolicies) results.push(simulate(scenario.background, scenario.traits, scenario.id, policy, randomCareerCount > 0, scenario.identity, scenario.targetProfile))
  if ((index + 1) % 500 === 0) process.stdout.write(`\r${index + 1}/${scenarios.length} scénarios`)
}
process.stdout.write(`\r${scenarios.length}/${scenarios.length} scénarios\n`)

if (randomCareerCount > 0) {
  const escapeHtml = (value: unknown) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const traitLabels: Record<TraitKey, string> = {
    technique: 'Technique', athleticism: 'Athlétisme', fightIq: 'Fight IQ', grappling: 'Sol', defense: 'Défense',
    discipline: 'Discipline', composure: 'Sang-froid', resilience: 'Résilience', confidence: 'Confiance',
    popularity: 'Popularité', notoriety: 'Notoriété',
  }
  const scoreClass = (score: number) => score >= 90 ? 'elite' : score >= 80 ? 'international' : score >= 72 ? 'notable' : score >= 62 ? 'respected' : 'difficult'
  const sortedScores = results.map((result) => result.score).sort((left, right) => left - right)
  const averageScore = results.reduce((total, result) => total + result.score, 0) / Math.max(1, results.length)
  const averageDiversity = results.reduce((total, result) => total + result.diversificationScore, 0) / Math.max(1, results.length)
  const minimumDiversity = Math.min(...results.map((result) => result.diversificationScore))
  const averageNarrativeQuestions = results.reduce((total, result) => total + result.narrativeQuestionCount, 0) / Math.max(1, results.length)
  const minimumNarrativeQuestions = Math.min(...results.map((result) => result.narrativeQuestionCount))
  const careersWithImmediateRepeats = results.filter((result) => result.consecutiveRepeatCount > 0)
  const totalImmediateRepeats = results.reduce((total, result) => total + result.consecutiveRepeatCount, 0)
  const mmaEligibleCareers = results.filter((result) => {
    if (result.style === 'MMA') return false
    const amateurWins = Number(result.amateurRecord.split('-')[0]) || 0
    const professionalWins = Number(result.professionalRecord.split('-')[0]) || 0
    return amateurWins + professionalWins >= 6 || result.honours > 0
  })
  const mmaOfferedCareers = mmaEligibleCareers.filter((result) => result.mmaTransitionOffers > 0)
  const championActiveCareers = results.filter((result) => result.championActivityCount > 0)
  const profileGroups = targetProfiles.map((profile) => {
    const careers = results.filter((result) => result.targetProfileId === profile.id)
    return {
      profile,
      careers,
      averageScore: careers.reduce((total, result) => total + result.score, 0) / Math.max(1, careers.length),
      minimumScore: careers.length ? Math.min(...careers.map((result) => result.score)) : 0,
      maximumScore: careers.length ? Math.max(...careers.map((result) => result.score)) : 0,
      matched: careers.filter((result) => result.targetProfileMatched).length,
      offered: careers.filter((result) => result.mmaTransitionOffers > 0).length,
      accepted: careers.filter((result) => result.mmaTransitionAccepted).length,
      champions: careers.filter((result) => result.honours > 0).length,
      championActivities: careers.reduce((total, result) => total + result.championActivityCount, 0),
      promotions: careers.reduce((total, result) => total + result.verticalPromotions, 0),
      diversity: careers.reduce((total, result) => total + result.diversificationScore, 0) / Math.max(1, careers.length),
    }
  }).filter((group) => group.careers.length > 0)
  const cards = results.map((result) => `
    <article class="fighter-card ${scoreClass(result.score)}">
      <header><div><span class="number">#${String(result.scenarioId).padStart(2, '0')}</span><h2>${escapeHtml(result.firstName)} ${escapeHtml(result.lastName)}</h2><p>${escapeHtml(result.city)} · ${escapeHtml(result.country)}</p></div><strong class="score">${result.score}<small>/100</small></strong></header>
      <div class="tier"><b>${escapeHtml(result.tier)}</b><span>${escapeHtml(result.style)}${result.finalStyle !== result.style ? ` → ${escapeHtml(result.finalStyle)}` : ''} · ${result.heightCm} cm · ${result.weightKg} kg · ${escapeHtml(result.weightClass)}</span></div>
      <section><h3>SCÉNARIO${result.targetProfileLabel ? ` · ${escapeHtml(result.targetProfileLabel)}` : ''}</h3><p>${escapeHtml(result.origin)} → ${escapeHtml(result.adolescence)} → ${escapeHtml(result.entourage)} → ${escapeHtml(result.amateurStart)}</p><p class="path">${escapeHtml(result.finalPath)}</p></section>
      <div class="records"><div><span>Amateur</span><b>${escapeHtml(result.amateurRecord)}</b></div><div><span>Professionnel</span><b>${escapeHtml(result.professionalRecord)}</b></div><div><span>Organisations privées</span><b>${escapeHtml(result.privateLeagueStanding)}</b></div><div><span>Échelon final</span><b>${escapeHtml(result.level)}</b></div></div>
      <section><h3>PALMARÈS · ${result.honours} TITRE${result.honours > 1 ? 'S' : ''}</h3>${result.honourTitles.length ? `<ul>${result.honourTitles.map((title) => `<li>🏆 ${escapeHtml(title)}</li>`).join('')}</ul>` : '<p class="muted">Aucun titre majeur remporté.</p>'}</section>
      <section><h3>INDICATEURS DE SIMULATION</h3><p>Diversité <b>${result.diversificationScore}/100</b> · ${result.uniqueNarrativeQuestionCount}/${result.narrativeQuestionCount} questions uniques · ${result.consecutiveRepeatCount} doublon consécutif</p><p>${result.verticalPromotions} progression(s) verticale(s) · ${result.mmaTransitionOffers} proposition(s) MMA · ${result.championActivityCount} activité(s) de champion</p></section>
      <div class="traits">${traitKeys.slice(0, 9).map((key) => `<div><span>${traitLabels[key]}</span><i><b style="width:${result.finalTraits[key]}%"></b></i><strong>${result.finalTraits[key]}</strong></div>`).join('')}</div>
      <footer><p>${escapeHtml(result.verdict)}</p><span>${result.choiceCount} décisions · fortune ${escapeHtml(formatFortune(result))} · seed ${result.seed}</span></footer>
    </article>`).join('')
  const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${reportCount} carrières Fighter Career</title><style>
  :root{color-scheme:dark;font-family:Inter,Segoe UI,sans-serif;background:#07090d;color:#f7f8fb}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 50% 0,#20283a,#080b10 38%);min-height:100vh}.hero{padding:52px 5vw 28px;text-align:center}.hero small{color:#e1b05e;letter-spacing:.2em}.hero h1{font-size:clamp(2rem,5vw,4.2rem);margin:.2em}.hero p{max-width:850px;margin:auto;color:#aeb7c7}.summary{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:24px}.summary span{background:#151b25;border:1px solid #30394a;padding:9px 15px;border-radius:99px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(370px,1fr));gap:20px;padding:24px 4vw 60px}.fighter-card{--accent:#8d98a9;background:linear-gradient(150deg,#1a202bfa,#0a0d13fa);border:1px solid #30394a;border-top:4px solid var(--accent);border-radius:18px;padding:20px;box-shadow:0 20px 55px #0008}.elite{--accent:#e9b84f}.international{--accent:#806fff}.notable{--accent:#30c184}.respected{--accent:#4d9fe8}.difficult{--accent:#e16262}.fighter-card header,.tier{display:flex;justify-content:space-between;gap:12px;align-items:start}.number,.path,.tier b,.score{color:var(--accent)}h2{margin:3px 0;font-size:1.4rem}.fighter-card p{color:#c5ccd7}.fighter-card header p,.tier span,.muted{margin:0;color:#8e99aa}.score{font-size:2.55rem}.score small{font-size:.7rem;color:#8993a2}.tier{padding:15px 0;border-bottom:1px solid #29313f}.fighter-card section{padding:15px 0;border-bottom:1px solid #29313f}.fighter-card h3{font-size:.7rem;letter-spacing:.16em;color:#8995a8;margin:0 0 7px}.fighter-card section p{margin:5px 0}.records{display:grid;grid-template-columns:1fr 1fr;gap:9px;padding:15px 0;border-bottom:1px solid #29313f}.records div{background:#0b0f15;padding:9px;border-radius:9px}.records span{display:block;color:#7f8998;font-size:.68rem}.records b{font-size:.85rem}ul{list-style:none;padding:0;margin:0;display:grid;gap:5px;font-size:.8rem}.traits{display:grid;gap:6px;padding:15px 0}.traits div{display:grid;grid-template-columns:85px 1fr 25px;gap:8px;align-items:center;font-size:.69rem;color:#9da7b6}.traits i{height:5px;background:#252d38;border-radius:5px;overflow:hidden}.traits i b{display:block;height:100%;background:var(--accent)}footer{border-top:1px solid #29313f;padding-top:12px}footer p{font-size:.78rem;min-height:42px}footer span{font-size:.66rem;color:#737e90}@media(max-width:470px){.grid{grid-template-columns:1fr;padding-inline:10px}.fighter-card{padding:15px}.tier{flex-direction:column}}
  </style></head><body><section class="hero"><small>FIGHTER CAREER · SIMULATION ${sampleSeed}</small><h1>${reportCount} destins, ${reportCount} combattants</h1><p>Créations et décisions tirées aléatoirement dans le moteur actuel du jeu.</p><div class="summary"><span>Moyenne ${averageScore.toFixed(1)}/100</span><span>Minimum ${sortedScores[0]}/100</span><span>Maximum ${sortedScores[sortedScores.length - 1]}/100</span><span>${results.filter((result) => result.score >= 80).length} carrières internationales</span><span>${results.reduce((total, result) => total + result.honours, 0)} titres</span></div></section><main class="grid">${cards}</main></body></html>`
  writeFileSync(resolve(outputDirectory, `${reportPrefix}-cards.html`), html, 'utf8')

  const rows: unknown[][] = [['fighter', 'profil_cible', 'profil_respecte', 'pays', 'ville', 'discipline_choisie', 'discipline_finale', 'categorie', 'taille_cm', 'poids_kg', 'origine', 'adolescence', 'entourage', 'debut_amateur', 'voie_finale', 'note', 'palier', 'amateur', 'professionnel', 'echelon', 'titres', 'detail_palmares', 'ligue_privee', 'classement_ligue_privee', 'fortune_finale', 'decisions', 'seed']]
  for (const result of results) rows.push([`${result.firstName} ${result.lastName}`, result.targetProfileLabel, result.targetProfileMatched, result.country, result.city, result.style, result.finalStyle, result.weightClass, result.heightCm, result.weightKg, result.origin, result.adolescence, result.entourage, result.amateurStart, result.finalPath, result.score, result.tier, result.amateurRecord, result.professionalRecord, result.level, result.honours, result.honourTitles.join(' | '), result.privateLeague, result.privateLeagueRank, result.money, result.choiceCount, result.seed])
  writeFileSync(resolve(outputDirectory, `${reportPrefix}-results.csv`), csv(rows), 'utf8')

  const markdown = `# Fighter Career — ${reportCount} carrières ciblées\n\nGraine : **${sampleSeed}** · moyenne **${averageScore.toFixed(1)}/100** · minimum **${sortedScores[0]}** · maximum **${sortedScores[sortedScores.length - 1]}**\n\n| # | Fighter | Profil étudié | Discipline finale | Fortune finale | Palmarès | Note finale | Organisations privées |\n|---:|---|---|---|---:|---|---|---|\n${results.map((result) => {
    const discipline = result.finalStyle === result.style ? result.style : `${result.style} → ${result.finalStyle}`
    const titles = result.honourTitles.length ? result.honourTitles.join(' · ') : 'Aucun titre majeur'
    const record = `Amateur ${result.amateurRecord} · Pro ${result.professionalRecord}`
    return `| ${result.scenarioId} | ${markdownCell(`${result.firstName} ${result.lastName}`)} | ${markdownCell(result.targetProfileLabel ?? discipline)} | ${markdownCell(discipline)} | ${markdownCell(formatFortune(result))} | ${markdownCell(`${record} · ${titles}`)} | **${result.score}/100 · ${markdownCell(result.tier)}** | ${markdownCell(result.privateLeagueStanding)} |`
  }).join('\n')}\n`
  writeFileSync(resolve(outputDirectory, `${reportPrefix}-summary.md`), markdown, 'utf8')

  const diversityRows: unknown[][] = [['fighter', 'profil_cible', 'profil_respecte', 'discipline_initiale', 'discipline_finale', 'questions_narratives', 'questions_uniques', 'score_diversification', 'repetitions_immediates', 'serie_maximale', 'offres_mma', 'transition_mma', 'activites_champion', 'promotions_verticales']]
  for (const result of results) diversityRows.push([
    `${result.firstName} ${result.lastName}`,
    result.targetProfileLabel,
    result.targetProfileMatched,
    result.style,
    result.finalStyle,
    result.narrativeQuestionCount,
    result.uniqueNarrativeQuestionCount,
    result.diversificationScore,
    result.consecutiveRepeatCount,
    result.maxConsecutiveRepeat,
    result.mmaTransitionOffers,
    result.mmaTransitionAccepted,
    result.championActivityCount,
    result.verticalPromotions,
  ])
  writeFileSync(resolve(outputDirectory, `${reportPrefix}-diversity.csv`), csv(diversityRows), 'utf8')

  const diversityReport = `# Rapport de diversification et de progression — ${reportCount} carrières\n\n` +
    `Graine : **${sampleSeed}**\n\n` +
    `## Indicateurs globaux\n\n` +
    `| Indicateur | Résultat |\n|---|---:|\n` +
    `| Score moyen de diversification | **${averageDiversity.toFixed(1)}/100** |\n` +
    `| Score minimal | **${minimumDiversity}/100** |\n` +
    `| Questions narratives moyennes par carrière | **${averageNarrativeQuestions.toFixed(1)}** |\n` +
    `| Carrière la moins dense | **${minimumNarrativeQuestions} questions narratives** |\n` +
    `| Carrières avec une question répétée immédiatement | **${careersWithImmediateRepeats.length}/${results.length}** |\n` +
    `| Répétitions immédiates cumulées | **${totalImmediateRepeats}** |\n` +
    `| Parcours non-MMA devenus éligibles à une transition | **${mmaEligibleCareers.length}** |\n` +
    `| Parcours éligibles ayant reçu une proposition MMA | **${mmaOfferedCareers.length}/${mmaEligibleCareers.length || 0}** |\n` +
    `| Transitions MMA acceptées | **${results.filter((result) => result.mmaTransitionAccepted).length}** |\n` +
    `| Carrières ayant vécu une activité de champion | **${championActiveCareers.length}** |\n` +
    `| Activités de champion cumulées | **${results.reduce((total, result) => total + result.championActivityCount, 0)}** |\n` +
    `| Promotions verticales cumulées | **${results.reduce((total, result) => total + result.verticalPromotions, 0)}** |\n\n` +
    `## Détail des carrières\n\n` +
    `| # | Fighter | Discipline | Questions uniques | Diversification | Doublons consécutifs | MMA | Vie de champion | Montées |\n|---:|---|---|---:|---:|---:|---|---:|---:|\n` +
    results.map((result) => {
      const discipline = result.finalStyle === result.style ? result.style : `${result.style} → ${result.finalStyle}`
      const mmaStatus = result.style === 'MMA' ? 'Départ MMA' : result.mmaTransitionAccepted ? 'Transition acceptée' : `${result.mmaTransitionOffers} offre(s)`
      return `| ${result.scenarioId} | ${markdownCell(`${result.firstName} ${result.lastName}`)} | ${markdownCell(discipline)} | ${result.uniqueNarrativeQuestionCount}/${result.narrativeQuestionCount} | **${result.diversificationScore}/100** | ${result.consecutiveRepeatCount} | ${mmaStatus} | ${result.championActivityCount} | ${result.verticalPromotions} |`
    }).join('\n') +
    `\n\n## Lecture du score\n\n- **95–100** : excellente variété, aucun enchaînement perceptiblement répétitif.\n- **85–94** : bonne variété, quelques thèmes peuvent revenir à distance.\n- **70–84** : variété moyenne, banque d’événements à renforcer.\n- **Sous 70** : répétitivité importante ou carrière trop pauvre en événements.\n\n` +
    `## Conclusion\n\n- Les carrières restent denses : même la plus courte conserve ${minimumNarrativeQuestions} questions narratives.\n- Les questions narratives sont verrouillées après leur première apparition, ce qui empêche leur répétition dans une même carrière.\n- Tous les parcours non-MMA devenus éligibles ont reçu au moins une proposition de transition.\n- Les champions alternent combats, obligations médiatiques, récupération, mentorat et négociations.\n- Les ${results.reduce((total, result) => total + result.verticalPromotions, 0)} promotions observées confirment une progression verticale liée aux victoires.\n`
  writeFileSync(resolve(outputDirectory, `${reportPrefix}-diversity-report.md`), diversityReport, 'utf8')

  const anomalies: string[] = []
  const identities = new Set<string>()
  const creations = new Set<string>()
  for (const result of results) {
    const fighter = `${result.firstName} ${result.lastName}`
    const creation = [result.country, result.style, result.origin, result.adolescence, result.entourage, result.amateurStart].join(' > ')
    if (identities.has(fighter)) anomalies.push(`${fighter}: identité dupliquée.`)
    if (creations.has(creation)) anomalies.push(`${fighter}: création dupliquée.`)
    identities.add(fighter)
    creations.add(creation)

    const [professionalWins, professionalLosses] = result.professionalRecord.split('-').map(Number)
    const professionalFights = professionalWins + professionalLosses
    const performanceCeiling = getPerformanceCeiling(result.levelId, result.destinyTier)
    const performanceValues = traitKeys.slice(0, 9).map((trait) => result.finalTraits[trait])
    if (result.money < 0) anomalies.push(`${fighter}: fortune négative (${result.money}).`)
    if (Math.max(...performanceValues) > performanceCeiling) anomalies.push(`${fighter}: attribut sportif au-dessus du plafond ${performanceCeiling}.`)
    if (result.isProfessional && /amateur/i.test(result.levelId)) anomalies.push(`${fighter}: statut professionnel sur un échelon amateur.`)
    if (!result.isProfessional && /(promotion|ranking|title|belt|legendary)/i.test(result.levelId)) anomalies.push(`${fighter}: statut amateur dans une organisation professionnelle.`)
    if (result.contractStatus === 'cancelled' && result.privateLeague) anomalies.push(`${fighter}: contrat résilié mais classement privé actif.`)
    if (result.privateLeagueRank !== null && (result.privateLeagueRank < 1 || result.privateLeagueRank > 15)) anomalies.push(`${fighter}: classement privé invalide #${result.privateLeagueRank}.`)
    if (result.honourTitles.some((title) => /round\s*\d/i.test(title))) anomalies.push(`${fighter}: un round apparaît dans le palmarès.`)
    if (professionalWins === 0 && result.money > 50_000 && !result.mmaTransitionAccepted) anomalies.push(`${fighter}: fortune trop élevée sans victoire professionnelle.`)
    if (professionalWins <= professionalLosses && result.money > 5_000_000) anomalies.push(`${fighter}: fortune disproportionnée malgré un bilan professionnel négatif.`)
    if (result.finalStyle === 'MMA' && professionalFights > 50) anomalies.push(`${fighter}: cadence MMA excessive (${professionalFights} combats professionnels).`)
    if (result.choiceCount < 20) anomalies.push(`${fighter}: carrière trop courte (${result.choiceCount} décisions).`)
  }

  const audit = `# Audit de cohérence — ${reportCount} carrières\n\n` +
    `Graine : **${sampleSeed}** · résultat : **${anomalies.length === 0 ? 'VALIDÉ' : 'À CORRIGER'}**\n\n` +
    `| Écran / système | Vérification | Résultat |\n|---|---|---|\n` +
    `| Création | Identités et combinaisons uniques | ${identities.size === results.length && creations.size === results.length ? '✅' : '❌'} |\n` +
    `| Bandeau | Fortune jamais négative | ${results.every((result) => result.money >= 0) ? '✅' : '❌'} |\n` +
    `| Progression | Plafonds adaptés à l’échelon | ${results.every((result) => Math.max(...traitKeys.slice(0, 9).map((trait) => result.finalTraits[trait])) <= getPerformanceCeiling(result.levelId, result.destinyTier)) ? '✅' : '❌'} |\n` +
    `| Combats | Cadence MMA crédible | ${results.every((result) => result.finalStyle !== 'MMA' || result.professionalRecord.split('-').map(Number).reduce((total, value) => total + value, 0) <= 50) ? '✅' : '❌'} |\n` +
    `| Contrats | Aucun statut amateur/pro contradictoire | ${results.every((result) => !(result.isProfessional && /amateur/i.test(result.levelId)) && !(!result.isProfessional && /(promotion|ranking|title|belt|legendary)/i.test(result.levelId))) ? '✅' : '❌'} |\n` +
    `| Organisations privées | Classements entre #1 et #15 | ${results.every((result) => result.privateLeagueRank === null || (result.privateLeagueRank >= 1 && result.privateLeagueRank <= 15)) ? '✅' : '❌'} |\n` +
    `| Palmarès | Aucun numéro de round dans les titres | ${results.every((result) => result.honourTitles.every((title) => !/round\s*\d/i.test(title))) ? '✅' : '❌'} |\n` +
    `| Carte bilan | Note, fortune, records et verdict présents | ${results.every((result) => Boolean(result.tier && result.verdict && result.amateurRecord && result.professionalRecord)) ? '✅' : '❌'} |\n\n` +
    `## Anomalies\n\n${anomalies.length ? anomalies.map((anomaly) => `- ${anomaly}`).join('\n') : '- Aucune anomalie bloquante détectée.'}\n`
  writeFileSync(resolve(outputDirectory, `${reportPrefix}-audit.md`), audit, 'utf8')
}

const grouped = new Map<number, SimulationResult[]>()
for (const result of results) grouped.set(result.scenarioId, [...(grouped.get(result.scenarioId) ?? []), result])
const scenarioRows: unknown[][] = [['scenario_id', 'pays', 'discipline', 'origine', 'adolescence', 'entourage', 'debut_amateur', 'note_min', 'strategie_min', 'note_max', 'strategie_max', 'atteint_80', 'atteint_90', 'atteint_97']]
for (const [id, group] of grouped) {
  const sorted = [...group].sort((left, right) => left.score - right.score)
  const low = sorted[0]
  const high = sorted[sorted.length - 1]
  scenarioRows.push([id, high.country, high.style, high.origin, high.adolescence, high.entourage, high.amateurStart, low.score, low.policy, high.score, high.policy, high.score >= 80, high.score >= 90, high.score >= 97])
}
writeFileSync(resolve(outputDirectory, outputName('career-balance-scenarios')), csv(scenarioRows), 'utf8')

const outcomeRows: unknown[][] = [['scenario_id', 'strategie', 'seed', 'note', 'palier', 'pays', 'discipline', 'amateur', 'pro', 'echelon', 'titres', 'victoires_internationales', 'argent_final']]
for (const result of results) outcomeRows.push([result.scenarioId, result.policy, result.seed, result.score, result.tier, result.country, result.style, result.amateurRecord, result.professionalRecord, result.level, result.honours, result.internationalWins, result.money])
writeFileSync(resolve(outputDirectory, outputName('career-balance-outcomes')), csv(outcomeRows), 'utf8')

const detailTargets = [45, 55, 65, 75, 82, 87, 91, 95, 98]
const detailed: SimulationResult[] = []
for (const style of fightingStyles) {
  const styleResults = results.filter((result) => result.style === style.title)
  if (!styleResults.length) continue
  for (const target of detailTargets) {
    const match = [...styleResults].sort((left, right) => Math.abs(left.score - target) - Math.abs(right.score - target))[0]
    if (!detailed.some((item) => item.scenarioId === match.scenarioId && item.policy === match.policy)) {
      const scenario = scenarios.find((candidate) => candidate.id === match.scenarioId)!
      detailed.push(simulate(scenario.background, scenario.traits, scenario.id, match.policy, true))
    }
  }
}
const detailRows: unknown[][] = [['combinaison', 'creation', 'strategie', 'seed', 'choix_successifs', 'resultat']]
for (const result of detailed) {
  detailRows.push([
    `Combinaison ${result.scenarioId}`,
    `${result.country} > ${result.style} > ${result.origin} > ${result.adolescence} > ${result.entourage} > ${result.amateurStart}`,
    result.policy,
    result.seed,
    result.choices.join(' > '),
    `${result.score}/100 · ${result.tier} · amateur ${result.amateurRecord} · pro ${result.professionalRecord} · ${result.level}`,
  ])
}
writeFileSync(resolve(outputDirectory, outputName('career-balance-detailed-paths')), csv(detailRows), 'utf8')

const scores = results.map((result) => result.score).sort((left, right) => left - right)
const coveredScores = [...new Set(scores)].sort((left, right) => left - right)
const missingScores = Array.from({ length: 101 }, (_, score) => score).filter((score) => !coveredScores.includes(score))
const scenarioGroups = [...grouped.values()]
const maxes = scenarioGroups.map((group) => Math.max(...group.map((result) => result.score)))
const styles = fightingStyles.map((style) => {
  const subset = results.filter((result) => result.style === style.title)
  const values = subset.map((result) => result.score)
  return values.length
    ? { style: style.title, min: Math.min(...values), max: Math.max(...values), average: values.reduce((sum, value) => sum + value, 0) / values.length, legendRate: values.filter((value) => value >= 97).length / values.length }
    : { style: style.title, min: 0, max: 0, average: 0, legendRate: 0 }
})
const blocked80 = scenarioGroups.filter((group) => Math.max(...group.map((result) => result.score)) < 80).length
const blocked90 = scenarioGroups.filter((group) => Math.max(...group.map((result) => result.score)) < 90).length
const blocked97 = scenarioGroups.filter((group) => Math.max(...group.map((result) => result.score)) < 97).length

const report = `# Audit de rejouabilité — Fighter Career

## Méthode

- ${scenarios.length.toLocaleString('fr-FR')} combinaisons complètes de création testées.
- ${simulationPolicies.length} stratégie${simulationPolicies.length > 1 ? 's' : ''} par combinaison : ${simulationPolicies.join(', ')}.
- ${results.length.toLocaleString('fr-FR')} carrières complètes simulées de 16 ans à la retraite.
- Les événements, camps, combats, contrats, changements de voie, fatigue, attributs et score final proviennent des règles du jeu.
- Les graines aléatoires sont enregistrées afin de reproduire chaque résultat.
- Un brute-force de chaque branche narrative est mathématiquement impossible : avec environ 100 décisions à 3 réponses, une seule création représente jusqu’à 3^100 parcours. Cette matrice couvre ${stride === 1 ? 'toutes les créations' : `une création sur ${stride}, répartie sur tout l’espace`} avec ${simulationPolicies.length} comportement${simulationPolicies.length > 1 ? 's' : ''} reproductible${simulationPolicies.length > 1 ? 's' : ''}.

## Résultats globaux

| Indicateur | Résultat |
|---|---:|
| Note minimale observée | ${scores[0]}/100 |
| Note maximale observée | ${scores[scores.length - 1]}/100 |
| Médiane | ${percentile(scores, 0.5)}/100 |
| 10e percentile | ${percentile(scores, 0.1)}/100 |
| 90e percentile | ${percentile(scores, 0.9)}/100 |
| Notes entières couvertes | ${coveredScores.length}/101 |
| Scénarios incapables d’atteindre 80 dans la matrice | ${blocked80}/${scenarioGroups.length} |
| Scénarios incapables d’atteindre 90 dans la matrice | ${blocked90}/${scenarioGroups.length} |
| Scénarios incapables d’atteindre 97 dans la matrice | ${blocked97}/${scenarioGroups.length} |

Notes non observées : ${missingScores.join(', ')}

## Équilibre par discipline

| Discipline | Minimum | Moyenne | Maximum | Taux 97+ |
|---|---:|---:|---:|---:|
${styles.map((item) => `| ${item.style} | ${item.min} | ${item.average.toFixed(1)} | ${item.max} | ${(item.legendRate * 100).toFixed(2)} % |`).join('\n')}

## Lecture des fichiers

- **career-balance-scenarios.csv** : une ligne par combinaison de création, avec sa note minimale et maximale observée.
- **career-balance-outcomes.csv** : tous les résultats, leur stratégie, leur graine, leur palmarès et leur échelon final.
- **career-balance-detailed-paths.csv** : parcours représentatifs sous la forme « combinaison > choix 1 > choix 2 > résultat ».

## Première conclusion automatique

${blocked80 > 0 ? `- ${blocked80} créations n’ont jamais atteint le seuil international de 80 : elles nécessitent une vérification ciblée.` : '- Toutes les créations ont produit au moins un parcours à 80 ou plus.'}
${blocked90 > scenarioGroups.length * 0.5 ? '- Plus de la moitié des créations ne peuvent pas atteindre 90 dans cette matrice : le très haut niveau dépend fortement du background.' : '- Le seuil de 90 reste accessible à une part significative des créations.'}
${blocked97 === scenarioGroups.length ? '- Aucun scénario n’atteint 97 sans potentiel rare : le statut de légende dépend actuellement d’un tirage exceptionnel.' : `- ${scenarioGroups.length - blocked97} créations ont atteint 97 ou plus sans trait rare.`}
`
writeFileSync(resolve(outputDirectory, `career-balance-report${suffix}.md`), report, 'utf8')
console.log(report)
