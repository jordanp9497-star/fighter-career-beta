import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import CountryFlag from './CountryFlag'
import bmfVictoryMiami from './assets/scenes/bmf-victory-miami.png'
import boxingGalaVictory from './assets/scenes/boxing-gala-victory.png'
import utcDoubleChampionVictory from './assets/scenes/utc-double-champion-victory.png'
import contractAsia from './assets/scenes/contract-asia.webp'
import contractBrazil from './assets/scenes/contract-brazil.webp'
import contractRussia from './assets/scenes/contract-russia.webp'
import contractUsa from './assets/scenes/contract-usa.webp'
import galaRedCarpet from './assets/scenes/gala-red-carpet.webp'
import gymMma from './assets/scenes/gym-mma.webp'
import internationalBelt from './assets/scenes/international-belt.webp'
import luxuryCarAsia from './assets/scenes/luxury-car-asia.webp'
import luxuryCarEurope from './assets/scenes/luxury-car-europe.webp'
import luxuryCarUsa from './assets/scenes/luxury-car-usa.webp'
import luxuryDinner from './assets/scenes/luxury-dinner.webp'
import luxuryVilla from './assets/scenes/luxury-villa.webp'
import travelPrivateJet from './assets/scenes/travel-private-jet.webp'
import utcVictory from './assets/scenes/utc-victory.png'
import type { PhysicalProfile } from './physicalData'
import { countries, type ChoiceItem, type Country, type FighterIdentity, type FightingStyle, type TraitKey, type TraitScores } from './gameData'
import { getMmaLeagueRoute, getTravelPlan } from './mmaLeagueRoutes'
import type { CareerArchiveDetails } from './careerSaveSlots'
import { canOfferBmfChampionship, countsTowardLeagueContract, earnsTitleShotAfterContenderWin, evaluateUtcRecruitment, getAvailableOpponentRank, getBmfNotorietyDelta, getEliteCareerAcceleration, getLeagueStandingRank, getMajorLeagueBasePurse, getMajorLeagueCelebrityTier, getPromotionEntryOpponentRank, getRankedWinPointGain, getRankFromPoints, isGflBuyoutEligible, shouldDismissFromUtc, UTC_DISMISSAL_LOSS_STREAK, type UtcRecruitmentDecision, type UtcRecruitmentRoute } from './mmaBalance'
import { addUtcDivisionBelts, getMmaBeltName, getMmaChampionshipSummary, isGenericUtcBelt, reconcileMmaChampionshipStats, type MmaChampionshipStats, type MmaTitleReign } from './mmaChampionships'
import { getAlternativeContractOrganization, getAvailableContractMarketLeague, getContractMarketQuestionsBeforeOffer, getContractMarketWaitMonths, getMajorLeagueRefusalCooldown, shouldPrioritizeUtcAfterGflRenewal, type ContractLeagueCooldowns } from './mmaContractMarket'
import { canAffordCareerRelocation, getCareerRelocationCostMultiplier, getCareerRelocationReserve, getInvestmentVentureTemplate, MAX_RELOCATIONS_PER_CAREER, resolveInvestmentVenture, shouldOfferCareerRelocation, type InvestmentOutcome, type InvestmentVenture, type InvestmentVentureTemplate } from './mmaCareerInvestments'
import { getLuxuryExpenseAmount, getPassiveInvestmentAnnualReturn, getSpendingProfile } from './mmaFinancialBalance'
import { getMmaMediaEventQuestion, type MmaMediaFormat } from './mmaMediaEvents'
import { derivePersonalityBadges, evolvePersonality, getCareerIdentityModifiers, getPersonalityArchetype, getPersonalityBadgeGameplayEffects, getPersonalityBadgeImpact, getReactionFit, MAX_ACTIVE_PERSONALITY_BADGES, personalityLabels, resolvePersonalityBadgeState, type NarrativeReaction, type PersonalityKey, type PersonalityScores } from './fighterPersonality'
import { formatFighterName, pickFighterNickname } from './fighterNicknames'
import { saveLegendLeaderboardEntry } from './legendLeaderboard'
import { formatFollowerCount, getDecisionFollowerDelta, getFightFollowerDelta, getFollowerCount } from './followers'
import { getMmaCombatProfile, getMmaDomains, getMmaOverall, getMmaPopularitySponsorFactor, getMmaProfileFightModifiers, getMmaPublicVisibility, getMmaStandardFinishChance, hasEliteMmaSpecialty, migrateMmaTraitScores } from './mmaAttributes'
import { getMmaBadgeDefinition, getMmaStyleBadge, getMmaStyleBadgeEffect, MMA_STYLE_BADGE_UNLOCK_PROGRESS } from './mmaBadges'
import { applyMmaCountryTrainingBonus, getMmaCountrySpecialization, getMmaDestinationEffects, getMmaTeamFocusTrainingGains } from './mmaCountryTraining'
import { applyMmaCoachTrainingBonus, canOfferMmaCoachTier, getMmaCoachBonuses, getMmaCoachBonusSummary, shouldStarCoachLeave } from './mmaCoaches'
import { BOXING_GALA_LEGACY_THRESHOLD, getBoxingGalaAttributeGate, getDoubleUtcAttributeGate, getMmaLegacyAttributePoints, isPerfectLegacyRecord } from './mmaEndgame'
import { canCareerQuestionChoiceCauseInjury, getCategoryAwareTraitEffects } from './mmaQuestionRules'
import { getConsecutiveNemesisLosses, getNemesisCounterProfile, getNemesisPlanBonus, getWeakestSportingTrait, getWeaknessCampProfile, type NemesisPreparation } from './mmaNemesis'

const defaultProgressSaveKey = 'fighter-career-progress-v2'

function createCareerId() {
  return `career-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

type Phase = 'training' | 'fight' | 'result' | 'nightclub-fight' | 'nightclub-result' | 'boxing-offer' | 'boxing-camp' | 'boxing-fight' | 'boxing-result' | 'weight-offer' | 'weight-camp' | 'weight-fight' | 'weight-result' | 'retired'
type FightPlan = 'striking' | 'takedown' | 'ground' | 'counter'
type RoundChoice = 'identity' | 'adverse' | 'chaos'
type BoxingRoundChoice = 'jab' | 'pressure' | 'counter'
type WeightArcChoice = 'speed' | 'power' | 'grapple'
type UltimateRematchCost = 'time' | 'injury' | 'fortune'
type OpponentArchetype = 'Striker' | 'Lutteur' | 'Grappler' | 'Complet'
type FightFormat = 'condensed' | 'major' | 'title'
type RankedLeague = 'private' | 'gfl' | 'utc'
type InjurySeverity = 'minor' | 'moderate' | 'severe'
type InjuryTreatment = 'full-care' | 'managed' | 'ignore'

interface FightCampPreparation {
  takedownDefense: number
  lowKickGameplan: number
  opponentPlanChosen: boolean
  nemesis?: NemesisPreparation
}

interface FighterInjury {
  id: string
  name: string
  bodyPart: string
  severity: InjurySeverity
  diagnosedMonth: number
  recoveryUntil: number
  trainingPenalty: number
  fightPenalty: number
  status: 'pending' | 'rehab' | 'managed' | 'untreated'
}

interface CoachingArc {
  status: 'not-started' | 'mentoring' | 'academy' | 'completed' | 'declined'
  step: number
  protegeName?: string
  philosophy?: 'technique' | 'mental' | 'complete'
}

interface RecordBook {
  amateurWins: number
  amateurLosses: number
  proWins: number
  proLosses: number
  kos: number
  submissions: number
}

interface RoundResult {
  round: number
  won: boolean
  plan?: FightPlan
  text: string
  event?: string
  badgeNote?: string
}

interface ActiveFight {
  opponent: string
  opponentRecord?: string
  opponentRating: number
  archetype: OpponentArchetype
  round: number
  totalRounds: number
  playerEnergy: number
  opponentEnergy: number
  rounds: RoundResult[]
  purse: number
  format?: FightFormat
  matchmakingTier?: 'standard' | 'delayed' | 'easier'
  championshipLeague?: RankedLeague
  championshipName?: string
  titleDefense?: boolean
  specialChampionship?: 'bmf'
  specialCashPrizeUsd?: number
  variationSeed?: number
  spectacularRound?: number
  spectacularTechniqueId?: string
  spectacularUsed?: boolean
  opponentLegDamage?: number
  opponentBodyDamage?: number
  opponentCut?: boolean
  cutProne?: boolean
  techniqueHistory?: string[]
  tacticalPreparation?: FightCampPreparation
  eliteCompleteness?: number
  specialCareerFight?: 'street-origin' | 'street-audition' | 'street-return'
  streetCashPrize?: number
  contractKickRisk?: number
}

interface OpponentProfile {
  name: string
  record: string
  archetype: OpponentArchetype
  countryId: string
  countryName: string
  ranking?: number | null
}

interface FightResult {
  won: boolean
  method: string
  opponent: string
  promotion?: string
  purseEarned: number
  guaranteedPurse?: number
  winBonus?: number
  titleBonus?: number
  performanceBonus?: number
  sponsorEarned?: number
  championshipWon?: string
  championshipLegacyEvents?: string[]
  specialChampionshipWon?: 'bmf'
  specialCashPrizeUsd?: number
  followersGained?: number
  contractConsequence?: string
  specialCareerFight?: ActiveFight['specialCareerFight']
}

interface FightHistoryEntry {
  id: string
  dateMonth: number
  dateLabel: string
  opponent: string
  opponentRecord?: string
  opponentRating: number
  won: boolean
  method: string
  league: string
  stageIndex: number
  combatType: 'MMA' | 'Boxe' | 'Rue'
  format: FightFormat | 'boxing'
  titleFight: boolean
  titleDefense?: boolean
  championshipWon?: string
}

interface BoxingRoundResult {
  round: number
  won: boolean
  choice: BoxingRoundChoice
  text: string
}

interface BoxingCrossover {
  status: 'offered' | 'camp' | 'fight' | 'won' | 'lost' | 'declined'
  opponent: string
  division: string
  opponentRecord: string
  purseUsd: number
  purseEur: number
  campStep: number
  focus: BoxingRoundChoice | null
  technique: number
  defense: number
  cardio: number
  power: number
  ringIq: number
  round: number
  playerEnergy: number
  opponentEnergy: number
  rounds: BoxingRoundResult[]
  rematchesUsed?: number
  rematchCost?: UltimateRematchCost
}

interface WeightArcRoundResult {
  round: number
  won: boolean
  choice: WeightArcChoice
  text: string
}

interface WeightClassChallenge {
  status: 'offered' | 'camp' | 'fighting' | 'between' | 'won' | 'lost' | 'declined'
  fromDivisionId: string
  fromDivisionTitle: string
  targetDivisionId: string
  targetDivisionTitle: string
  targetLimitKg: number
  direction: 'up' | 'down'
  campStep: number
  adaptation: number
  power: number
  speed: number
  cardio: number
  fightIndex: number
  round: number
  playerEnergy: number
  opponentEnergy: number
  rounds: WeightArcRoundResult[]
  currentRank: number | null
  lastFightWon?: boolean
  rematchesUsed?: number
  rematchCost?: UltimateRematchCost
}

interface CareerFinances {
  cash: number
  careerEarnings: number
  careerExpenses: number
  investments: number
  investmentContributions?: number
  investmentReturns?: number
  luxurySpending?: number
  luxuryChoices?: number
}

interface CareerStats extends MmaChampionshipStats {
  peakStageIndex: number
  bestPrivateRank: number | null
  bestUtcRank?: number | null
  sponsorshipIncome: number
  biggestPurse: number
  lifestyleLevel?: number
  assets?: string[]
  utcTitleFailures?: number
  lastUtcTitleFailureMonth?: number
  bmfTitleMonth?: number
}

type TitleReign = MmaTitleReign

function findActiveTitleReignIndex(reigns: TitleReign[], league: RankedLeague) {
  for (let index = reigns.length - 1; index >= 0; index--) {
    if (reigns[index].league === league && reigns[index].endMonth === undefined) return index
  }
  return -1
}

function closeTitleReign(stats: CareerStats | undefined, league: RankedLeague | null | undefined, endMonth: number): CareerStats | undefined {
  if (!stats || !league) return stats
  const titleReigns = [...(stats.titleReigns ?? [])]
  const reignIndex = findActiveTitleReignIndex(titleReigns, league)
  if (reignIndex >= 0) titleReigns[reignIndex] = { ...titleReigns[reignIndex], endMonth }
  return { ...stats, titleReigns }
}

type ContractOfferKind = 'national-entry' | 'national-renewal' | 'private-entry' | 'private-renewal' | 'gfl-entry' | 'gfl-buyout' | 'gfl-renewal' | 'gfl-relegation' | 'utc-entry' | 'utc-buyout' | 'utc-renewal'

interface LeagueContract {
  league: 'national' | 'private' | 'gfl' | 'utc'
  organization?: string
  cycle: number
  totalFights: 3 | 5 | 10
  completed: number
  wins: number
  losses: number
  purseMultiplier: number
  entryPath?: 'street-probation'
}

type MmaLeaguePrestige = 'minor' | 'gfl' | 'utc'

function getMmaLeaguePrestige(stageIndex: number, contractLeague?: LeagueContract['league'] | null): MmaLeaguePrestige {
  if (contractLeague === 'utc' || !contractLeague && stageIndex >= 6) return 'utc'
  if (contractLeague === 'gfl' || !contractLeague && stageIndex === 5) return 'gfl'
  return 'minor'
}

function getContractOfferPrestige(kind: ContractOfferKind): MmaLeaguePrestige {
  if (kind.startsWith('utc')) return 'utc'
  if (kind.startsWith('gfl')) return 'gfl'
  return 'minor'
}

interface ContractOffer {
  kind: ContractOfferKind
  source?: 'career' | 'free-agent'
  title: string
  detail: string
  organization?: string
  proposedFights?: 3 | 5 | 10
  proposedPurseMultiplier?: number
  proposedPursePerFight?: number
  alternativeOrganization?: string
  alternativeDetail?: string
  alternativeFights?: 5
  alternativePurseMultiplier?: number
  alternativePursePerFight?: number
  entryPath?: 'street-probation'
}

interface ContractExitNotice {
  league: 'gfl' | 'utc'
  organization: string
  contractRecord: string
  message: string
  nextStep: string
}

type NightclubChoice = 'control' | 'pressure' | 'finish'

interface NightclubRoundResult {
  round: number
  choice: NightclubChoice
  text: string
}

interface NightclubFight {
  round: number
  rounds: NightclubRoundResult[]
  badgeUnlocked?: boolean
}

interface UnderworldDeal {
  signedMonth: number
  revealMonth: number
  advance: number
  resolved: boolean
}

interface DownfallArc {
  startedMonth: number
  collapseMonth: number
  resolved: boolean
}

interface BmfArc {
  status: 'offered' | 'scheduled' | 'won' | 'lost' | 'declined'
  offeredMonth: number
  opponent: OpponentProfile
  cashPrizeUsd: number
  purseEur: number
  eligibility: 'utc-title-failure' | 'utc-double-belt'
}

interface ContractMarket {
  targetLeague: 'national' | 'private' | 'gfl' | 'utc'
  nextOfferMonth: number
  declinedOffers: number
  questionsBeforeNextOffer: number
  declinedOrganizations: string[]
  leagueCooldowns: ContractLeagueCooldowns
}

interface CareerProgress {
  version: 2
  careerId?: string
  phase: Phase
  week: number
  weeksSinceFight: number
  fightMonths?: number[]
  fightHistory?: FightHistoryEntry[]
  opponentHistory?: string[]
  opponentAnnouncementDelay?: number
  opponentSeed?: number
  scheduledFightMonth?: number
  scheduledOpponent?: OpponentProfile | null
  scheduledOpponentRating?: number | null
  scheduledFightType?: 'standard' | 'delayed' | 'easier' | null
  entryMatchmakingRank?: number | null
  fightOfferDeclines?: number
  lastDefeatOpponent?: OpponentProfile | null
  pendingRematchOpponent?: OpponentProfile | null
  defeatReactionPending?: boolean
  privateRankingPoints?: number
  gflRankingPoints?: number
  gflRecentResults?: Array<'W' | 'L'>
  gflFinishes?: number
  gflTitleShotBlockedUntil?: number
  gflTitleShotEarned?: boolean
  utcRankingPoints?: number
  utcRecentResults?: Array<'W' | 'L'>
  titleShotBlockedUntil?: number
  utcTitleShotEarned?: boolean
  activeLeagueTitle?: RankedLeague | null
  gflReentryBlockedUntil?: number
  utcReentryBlockedUntil?: number
  fighterPotential?: number
  developmentRate?: number
  legendaryMomentum?: number
  recentResults?: Array<'W' | 'L'>
  activeContract?: LeagueContract | null
  pendingContractOffer?: ContractOffer | null
  pendingContractExit?: ContractExitNotice | null
  contractMarket?: ContractMarket | null
  utcApproachDeclinedCycle?: number | null
  utcApproachCooldownUntil?: number
  utcRecruitmentAttempts?: number
  lastUtcDossierRejectionMonth?: number
  utcWins?: number
  majorLeagueWins?: number
  fighterNickname?: string | null
  lastMegaSponsorMonth?: number
  lastMajorFightMonth?: number
  decisionCount?: number
  countryEventSeen?: boolean
  relocationOffersSeen?: number
  relocationCount?: number
  relocationCooldownUntil?: number
  investmentVentures?: InvestmentVenture[]
  investmentOutcomes?: InvestmentOutcome[]
  regionalRebuildFailures?: number
  forcedRetirementReason?: string | null
  voluntaryRetirement?: boolean
  coachTier?: number
  coachName?: string
  teamName?: string
  teamFocus?: 'striking' | 'wrestling' | 'ground' | 'complete'
  trainingBaseCity?: string | null
  eventHistory?: string[]
  questionCategoryHistory?: CampQuestion['category'][]
  questionTitleHistory?: string[]
  personalMilestones?: string[]
  activeInjury?: FighterInjury | null
  injuryHistory?: FighterInjury[]
  lastInjuryMonth?: number
  mediaBuzz?: number
  followers?: number
  coachingArc?: CoachingArc
  stageIndex: number
  hostCountryId?: string | null
  badges?: string[]
  badgeProgress?: Record<string, number>
  personality?: PersonalityScores
  personalityBadges?: string[]
  personalityBadgeHistory?: string[]
  reactionCounts?: Record<string, number>
  controversy?: number
  teamTrust?: number
  finances?: CareerFinances
  retirementAge?: number
  careerStats?: CareerStats
  boxingCrossover?: BoxingCrossover | null
  weightClassChallenge?: WeightClassChallenge | null
  nightclubFight?: NightclubFight | null
  underworldDeal?: UnderworldDeal | null
  downfallArc?: DownfallArc | null
  bmfArc?: BmfArc | null
  championCompanionSeen?: boolean
  underworldOfferSeen?: boolean
  utcYachtSeen?: boolean
  utcYachtAttended?: boolean
  utcPowderSeen?: boolean
  traits: TraitScores
  fatigue: number
  readiness: number
  campLoad?: number
  fightCampPreparation?: FightCampPreparation
  record: RecordBook
  streetRecord?: { wins: number; losses: number }
  activeFight: ActiveFight | null
  lastResult: FightResult | null
  journal: string[]
}

interface CareerStage {
  name: string
  shortName: string
  tier: 'amateur' | 'pro' | 'elite' | 'champion'
  baseRating: number
  objective: string
}

interface FightCadence {
  label: string
  minMonthsBetweenFights: number
  maxFightsPer12Months: number
  readinessMultiplier: number
  postFightReadiness: number
  postFightFatigue: number
  description: string
}

interface RoundScenario {
  id: RoundChoice
  plan: FightPlan
  techniqueId: string
  title: string
  detail: string
  cue: string
  modifier: number
  volatility: number
  energyCost?: number
  legDamage?: number
  bodyDamage?: number
  cutChance?: number
  injuryAttack?: boolean
  spectacular?: boolean
  finishKind?: 'ko' | 'submission'
  finishLabel?: string
}

interface CampQuestionChoice {
  id: string
  title: string
  detail: string
  effects?: Partial<TraitScores>
  fatigue: number
  readiness: number
  money?: number
  minimumCash?: number
  investment?: number
  investmentVenture?: InvestmentVentureTemplate
  pureLuxuryExpense?: boolean
  sponsorship?: number
  asset?: string
  lifestyle?: number
  coachTier?: number
  coachName?: string
  teamName?: string
  teamFocus?: 'striking' | 'wrestling' | 'ground' | 'complete'
  relocateCountryId?: string
  relocateCity?: string
  personalMilestone?: string
  reaction?: NarrativeReaction
  buzz?: number
  injuryTreatment?: InjuryTreatment
  coachingAction?: 'start' | 'decline' | 'technical' | 'mental' | 'complete' | 'corner' | 'academy' | 'finish'
  protegeName?: string
  rankedCallout?: boolean
  tacticalPreparation?: Partial<FightCampPreparation>
  nemesisPreparation?: NemesisPreparation
  nemesisRematch?: { opponent: OpponentProfile; opponentRating: number }
  forcePersonalityBadge?: string
  forceCareerBadge?: string
  narrativeAction?: 'nightclub-fight' | 'underworld-deal' | 'yacht-party' | 'downfall' | 'street-origin-fight' | 'street-audition' | 'street-return-fight'
  streetCashPrize?: number
  contractKickRisk?: number
}

interface CampQuestion {
  eventId?: string
  category: 'Entraînement' | 'Récupération' | 'Finance' | 'Média' | 'Lifestyle' | 'Événement spécial'
  mediaFormat?: MmaMediaFormat
  title: string
  prompt: string
  choices: CampQuestionChoice[]
}

interface DecisionTradeoff {
  label: string
  effects?: Partial<TraitScores>
  controversy?: number
  teamTrust?: number
}

type ChoiceTone = 'financial' | 'wise' | 'balanced' | 'hard' | 'expressive'

interface DecisionReveal {
  questionCategory: CampQuestion['category']
  questionTitle: string
  answerTitle: string
  answerDetail: string
  tone: ChoiceTone
  toneLabel: string
  before: {
    traits: TraitScores
    readiness: number
    fatigue: number
    cash: number
    investments: number
    teamTrust: number
    controversy: number
    badges: string[]
    followers: number
    injuryName: string | null
  }
}

interface Background {
  country: Country
  style: FightingStyle
  homeCity: string
  origin: ChoiceItem
  adolescence: ChoiceItem
  entourage: ChoiceItem
  amateurStart: ChoiceItem
}

interface Props {
  identity: FighterIdentity
  style: FightingStyle
  physical: PhysicalProfile
  background: Background
  initialTraits: TraitScores
  initialPersonality: PersonalityScores
  onReturnToMenu: () => void
  onArchiveCareer?: (details: CareerArchiveDetails) => void | Promise<void>
  progressSaveKey?: string
  onProgressSaved?: () => void
}

function buildCareerStages(countryId: string, waitingForTravel: boolean): CareerStage[] {
  const route = getMmaLeagueRoute(countryId)
  return [
    { name: waitingForTravel ? `Salle locale · ${route.countryName}` : route.amateurLocal, shortName: 'Amateur local', tier: 'amateur', baseRating: 49, objective: waitingForTravel ? 'Décrocher une opportunité dans un pays formateur' : 'Gagner 2 combats avec au moins 50 % de victoires' },
    { name: route.amateurRegional, shortName: 'Amateur régional', tier: 'amateur', baseRating: 54, objective: 'Atteindre 4 victoires et 60 % de réussite' },
    { name: route.amateurNational, shortName: 'Amateur national', tier: 'amateur', baseRating: 59, objective: 'Atteindre 7 victoires et 65 % de réussite' },
    { name: route.proNational, shortName: 'Pro national', tier: 'pro', baseRating: 63, objective: 'Obtenir 4 victoires sur au moins 5 combats professionnels' },
    { name: route.proPrivate, shortName: 'Ligue privée', tier: 'pro', baseRating: 68, objective: 'Entrer dans le Top 15 puis atteindre le Top 8 sans perdre ses points' },
    { name: 'GFL · Global Fighters League', shortName: 'GFL', tier: 'elite', baseRating: 77, objective: 'Remporter quatre combats GFL pour attirer l’UTC' },
    { name: 'UTC · United Titan Championship', shortName: 'UTC', tier: 'elite', baseRating: 84, objective: 'Entrer dans le Top 15, atteindre la place #1 et gagner deux des trois derniers combats' },
    { name: 'UTC · Combat pour le titre', shortName: 'Title shot UTC', tier: 'elite', baseRating: 86, objective: 'Saisir une opportunité rare et devenir champion de la catégorie' },
    { name: 'Champion UTC', shortName: 'Champion UTC', tier: 'champion', baseRating: 88, objective: 'Défendre la ceinture UTC' },
  ]
}

const privateRankingNames = [
  'Marek Vostrik', 'Elias North', 'Caio Ventura', 'Ryo Kanzaki', 'Malik Sissoko',
  'Jonas Falk', 'Tomasz Krol', 'Dante Moreno', 'Niko Petrovic', 'Amir Haddad',
  'Liam Mercer', 'Bruno Tavares', 'Kenji Arata', 'Yuri Belov', 'Samir Bensaïd',
]

const utcRankingNames = [
  'Azamat Gireyev', 'Marcus Vale', 'Renato Sombra', 'Darius Cole', 'Levan Makharadze',
  'Idris Kane', 'Pavel Orlov', 'Rafael Montoya', 'Shin Okada', 'Noé Kessler',
  'Arman Dervishi', 'Caleb Stroud', 'Moussa Keita', 'Tobias Lind', 'Eren Demir',
]

const gflRankingNames = [
  'Kellan Ward', 'Boris Mamedov', 'Joao Teles', 'Milan Dravic', 'Carter Rhodes',
  'Abdel Rahmani', 'Tariq Saban', 'Gustav Nilsson', 'Diego Ferran', 'Ivo Markovic',
  'Shamil Kerov', 'Lucas Azevedo', 'Aaron Webb', 'Mehdi Ziani', 'Kota Ishida',
]

function clamp(value: number, minimum = 0, maximum = 100) {
  return Math.max(minimum, Math.min(maximum, value))
}

const notorietySoftCeilings = [18, 24, 32, 42, 54, 68, 84, 92, 100]

function scaleNotorietyProgress(previous: number, proposed: number, stageIndex: number) {
  if (proposed <= previous) return clamp(proposed, 0, 100)
  const ceiling = notorietySoftCeilings[clamp(Math.round(stageIndex), 0, 8)] ?? 100
  const rawGain = proposed - previous
  const multiplier = previous >= ceiling + 8 ? .2 : previous >= ceiling ? .4 : previous >= ceiling - 6 ? .7 : 1
  return clamp(previous + rawGain * multiplier, 0, 100)
}

function getFightCadence(stageIndex: number, privateRank: number | null, utcRank: number | null = null, gflRank: number | null = null, age = 30): FightCadence {
  if (stageIndex === 0) return { label: 'Amateur affamé', minMonthsBetweenFights: 3, maxFightsPer12Months: 4, readinessMultiplier: 2.3, postFightReadiness: 48, postFightFatigue: 16, description: 'Un jeune amateur accumule de l’expérience avec un combat environ tous les trois mois.' }
  if (stageIndex === 1) return { label: 'Amateur actif', minMonthsBetweenFights: 3, maxFightsPer12Months: 4, readinessMultiplier: 2, postFightReadiness: 43, postFightFatigue: 18, description: 'Le niveau monte, mais le combattant reste très actif sur les circuits régionaux.' }
  if (stageIndex === 2) return { label: 'Amateur national', minMonthsBetweenFights: 4, maxFightsPer12Months: 3, readinessMultiplier: 1.65, postFightReadiness: 36, postFightFatigue: 20, description: 'Les oppositions nationales exigent environ quatre mois entre deux combats.' }
  const veteranDelay = age >= 39 ? 3 : age >= 36 ? 2 : age >= 33 ? 1 : 0
  if (stageIndex === 3) return { label: 'Professionnel en construction', minMonthsBetweenFights: 5 + veteranDelay, maxFightsPer12Months: age >= 36 ? 2 : 3, readinessMultiplier: 1.25, postFightReadiness: 32, postFightFatigue: 22, description: age >= 36 ? 'Le corps impose désormais deux camps complets par an.' : 'Deux à trois combats professionnels par an, avec un camp complet pour chacun.' }
  if (stageIndex === 4 && privateRank && privateRank <= 5) return { label: `Prétendant classé #${privateRank}`, minMonthsBetweenFights: (privateRank === 1 ? 7 : 6) + (age >= 39 ? 3 : age >= 36 ? 2 : age >= 33 ? 1 : 0), maxFightsPer12Months: age >= 38 ? 1 : 2, readinessMultiplier: 1.2, postFightReadiness: 30, postFightFatigue: 26, description: 'Dans le Top 5, chaque opposition engage la carrière : une à deux sorties annuelles.' }
  if (stageIndex === 4) return { label: privateRank ? `Classé #${privateRank}` : 'Professionnel non classé', minMonthsBetweenFights: 5 + veteranDelay, maxFightsPer12Months: age >= 36 ? 2 : 3, readinessMultiplier: 1.35, postFightReadiness: 32, postFightFatigue: 24, description: age >= 36 ? 'Le vétéran sélectionne deux oppositions utiles par an.' : 'La ligue peut proposer deux à trois combats par an avant l’entrée dans le Top 5.' }
  if (stageIndex === 5) return { label: gflRank ? `Combattant GFL classé nº ${gflRank}` : 'Combattant GFL non classé', minMonthsBetweenFights: (gflRank && gflRank <= 5 ? 6 : 5) + veteranDelay, maxFightsPer12Months: gflRank && gflRank <= 5 || age >= 36 ? 2 : 3, readinessMultiplier: 1, postFightReadiness: 28, postFightFatigue: 27, description: 'En GFL, le rythme diminue avec l’âge et le classement : chaque combat doit rapprocher le combattant d’un meilleur contrat ou de la ceinture.' }
  if (stageIndex === 6) return { label: utcRank ? `Combattant UTC classé nº ${utcRank}` : 'Combattant UTC non classé', minMonthsBetweenFights: (utcRank && utcRank <= 5 ? 7 : 6) + veteranDelay, maxFightsPer12Months: 2, readinessMultiplier: .9, postFightReadiness: 28, postFightFatigue: 30, description: 'À l’UTC, deux grandes oppositions par an constituent déjà une saison complète. Le classement et l’âge peuvent encore espacer les combats.' }
  if (stageIndex === 7) return { label: 'Prétendant au titre', minMonthsBetweenFights: age < 34 ? 6 : age < 38 ? 8 : 10, maxFightsPer12Months: age < 38 ? 2 : 1, readinessMultiplier: .85, postFightReadiness: 26, postFightFatigue: 33, description: 'Une chance mondiale exige une préparation longue ; après 38 ans, un seul rendez-vous majeur peut occuper l’année.' }
  const championDelay = age < 34 ? 6 : age < 38 ? 8 : 10
  return { label: 'Champion UTC', minMonthsBetweenFights: championDelay, maxFightsPer12Months: age < 38 ? 2 : 1, readinessMultiplier: .95, postFightReadiness: 25, postFightFatigue: 35, description: age < 38 ? 'Le champion peut défendre deux fois par an dans son prime, avec de vrais camps entre les dates.' : 'Après 38 ans, le règne ralentit à une grande défense annuelle.' }
}

const coreTrainingTraits: TraitKey[] = ['technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense', 'discipline', 'composure', 'resilience', 'confidence']

function getTrainingCeiling(stageIndex: number) {
  return [68, 71, 74, 78, 83, 88, 93, 95, 95][stageIndex] ?? 68
}

function getCareerBeatMonths(stageIndex: number) {
  if (stageIndex <= 2) return 6
  if (stageIndex <= 4) return 8
  if (stageIndex <= 6) return 10
  return 12
}

function getCampReadinessGain(choice: CampQuestionChoice, cadence: FightCadence, months: number, category: CampQuestion['category']) {
  const calendarProgress = category === 'Entraînement' ? months * 4 : months
  return Math.round(choice.readiness * cadence.readinessMultiplier + calendarProgress)
}

function getCombatConditionLabel(readiness: number, fatigue: number) {
  if (fatigue >= 85) return 'Surentraînement critique'
  if (fatigue >= 70) return 'Surchargé'
  if (readiness < 40) return 'Très mal préparé'
  if (readiness < 60) return 'Camp incomplet'
  if (readiness >= 85 && fatigue <= 45) return 'Pic de forme'
  if (readiness >= 75 && fatigue <= 55) return 'Affûté'
  if (fatigue >= 60) return 'Forme fragile'
  return 'Condition correcte'
}

function getCampInjuryRisk(category: CampQuestion['category'], fatigue: number, campLoad: number, age: number) {
  const activityRisk = category === 'Entraînement' ? .018 : category === 'Récupération' ? .003 : .006
  const fatigueRisk = fatigue >= 90
    ? .25 + (fatigue - 90) * .02
    : fatigue >= 80
      ? .10 + (fatigue - 80) * .015
      : fatigue >= 70
        ? .025 + (fatigue - 70) * .0075
        : 0
  const accumulatedLoadRisk = Math.max(0, campLoad - 2) * .018
  const ageRisk = age >= 38 ? .018 : age >= 34 ? .008 : 0
  return Math.min(.65, activityRisk + fatigueRisk + accumulatedLoadRisk + ageRisk)
}

function getInjuryRiskLabel(risk: number) {
  if (risk >= .3) return 'critique'
  if (risk >= .16) return 'très élevé'
  if (risk >= .08) return 'élevé'
  if (risk >= .035) return 'modéré'
  return 'faible'
}

function projectCampChoice(
  choice: CampQuestionChoice,
  cadence: FightCadence,
  months: number,
  category: CampQuestion['category'],
  readiness: number,
  fatigue: number,
  campLoad: number,
  careerIdentity: ReturnType<typeof getCareerIdentityModifiers>,
  coachTier: number,
  reactionModifier: number,
  age: number,
  canCauseInjury: boolean,
) {
  const readinessDelta = getCampReadinessGain(choice, cadence, months, category) * careerIdentity.readinessGrowth + Math.max(0, coachTier) * 2 + reactionModifier * 2
  const nextReadiness = clamp(readiness + readinessDelta)
  const intensePreparation = canCauseInjury && readinessDelta >= 15
  const nextCampLoad = category === 'Récupération'
    ? Math.max(0, campLoad - (choice.fatigue <= -20 ? 2 : 1))
    : intensePreparation
      ? Math.min(5, campLoad + 1)
      : Math.max(0, campLoad - 1)
  const baseFatigue = choice.fatigue > 0 ? Math.round(choice.fatigue * careerIdentity.fatigueLoad * 1.2) : choice.fatigue
  const preparationFatigue = category === 'Récupération' ? 0 : Math.max(0, Math.round((readinessDelta - 16) * .18))
  const accumulatedLoadFatigue = intensePreparation ? Math.max(0, nextCampLoad - 1) * 3 : 0
  const nextFatigue = clamp(fatigue + baseFatigue + preparationFatigue + accumulatedLoadFatigue - reactionModifier * 2)
  return {
    readiness: nextReadiness,
    fatigue: nextFatigue,
    campLoad: nextCampLoad,
    intensePreparation,
    extraFatigue: preparationFatigue + accumulatedLoadFatigue,
    injuryRisk: canCauseInjury ? getCampInjuryRisk('Entraînement', nextFatigue, nextCampLoad, age) : 0,
  }
}

function getQuestionCategorySlug(category: CampQuestion['category']) {
  return category.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')
}

function getFinancialNarrativeVisual(question: CampQuestion, countryId: string, wealth: number) {
  const hasMeaningfulMoneyChoice = question.choices.some((choice) => Math.abs(choice.money ?? 0) >= 5_000 || (choice.investment ?? 0) > 0 || (choice.sponsorship ?? 0) > 0)
  if (question.category !== 'Finance' && question.category !== 'Lifestyle' && !hasMeaningfulMoneyChoice) return null
  const text = `${question.eventId ?? ''} ${question.title} ${question.prompt} ${question.choices.map((choice) => `${choice.title} ${choice.detail} ${choice.asset ?? ''}`).join(' ')}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (/jet|avion prive|premiere classe|voyage prive|yacht/.test(text)) return travelPrivateJet
  if (/villa|maison|logement|immobilier|propriete|patrimoine/.test(text)) return luxuryVilla
  if (/voiture|bolide|supercar/.test(text)) {
    if (countryId === 'usa') return luxuryCarUsa
    if (['china', 'japan', 'thailand'].includes(countryId)) return luxuryCarAsia
    return luxuryCarEurope
  }
  if (wealth < 100_000) {
    if (countryId === 'russia') return contractRussia
    if (countryId === 'brazil') return contractBrazil
    if (['china', 'japan', 'thailand'].includes(countryId)) return contractAsia
    return contractUsa
  }
  if (/sponsor|marque|publicit|campagne|gala|media|partenariat|business|entreprise/.test(text)) return galaRedCarpet
  if (/restaurant|diner|entourage|famille|proches|club prive|boite de nuit|montre|cadeau/.test(text)) return luxuryDinner
  if (wealth >= 5_000_000) return luxuryVilla
  return galaRedCarpet
}

function getFightFormat(
  stageIndex: number,
  week: number,
  lastMajorFightMonth: number | undefined,
  privateRank: number | null,
  gflRank: number | null,
  utcRank: number | null,
  record: RecordBook,
  contract: LeagueContract | null,
): FightFormat {
  if (stageIndex >= 7) return 'title'

  const majorCooldown = stageIndex <= 4 ? 36 : stageIndex === 5 ? 34 : 32
  const majorCooldownPassed = lastMajorFightMonth === undefined || week - lastMajorFightMonth >= majorCooldown
  const professionalDebut = stageIndex === 3 && record.proWins + record.proLosses === 0
  const rankedPrivateFight = stageIndex === 4 && privateRank !== null && privateRank <= 10
  const rankedGflFight = stageIndex === 5 && gflRank !== null && gflRank <= 10
  const contractDecider = Boolean(contract && contract.completed === contract.totalFights - 1)
  const rankedUtcFight = stageIndex === 6 && utcRank !== null && utcRank <= 10

  return majorCooldownPassed && (professionalDebut || rankedPrivateFight || rankedGflFight || contractDecider || rankedUtcFight) ? 'major' : 'condensed'
}

function seededIndex(seed: number, salt: number, length: number) {
  if (length <= 1) return 0
  let value = (seed + salt * 0x9e3779b9) >>> 0
  value ^= value >>> 16
  value = Math.imul(value, 0x21f0aaad)
  value ^= value >>> 15
  value = Math.imul(value, 0x735a2d97)
  value ^= value >>> 15
  return Math.abs(value) % length
}

interface RankedOpponentSelection {
  name: string
  rank: number
}

function getRankedLeague(stageIndex: number): RankedLeague | null {
  if (stageIndex === 4) return 'private'
  if (stageIndex === 5) return 'gfl'
  if (stageIndex >= 6) return 'utc'
  return null
}

function isRankedLeagueTitleFight(
  stageIndex: number,
  playerRank: number | null,
  activeLeagueTitle: RankedLeague | null | undefined,
  earnedTitleShot = false,
) {
  const league = getRankedLeague(stageIndex)
  if (!league) return false
  if (league === 'utc') return stageIndex >= 7 || activeLeagueTitle === 'utc' || earnedTitleShot
  if (league === 'gfl') return activeLeagueTitle === 'gfl' || earnedTitleShot
  return activeLeagueTitle === league || playerRank !== null && playerRank <= 2
}

function getRankedOpponentSelection(stageIndex: number, playerRank: number | null, seed: number, isChampion = false, isTitleFight = false, entryMatchmakingRank: number | null = null): RankedOpponentSelection | null {
  if (stageIndex < 4) return null
  const names = stageIndex === 4 ? privateRankingNames : stageIndex === 5 ? gflRankingNames : utcRankingNames
  const displayedPlayerRank = getLeagueStandingRank(playerRank, isChampion)
  const selectAvailableRank = (preferredRank: number) => {
    const rank = getAvailableOpponentRank(preferredRank, displayedPlayerRank, names.length)
    return { name: names[rank - 1], rank }
  }
  if (entryMatchmakingRank !== null) {
    return selectAvailableRank(entryMatchmakingRank)
  }
  if (!playerRank) return null
  const preferredRank = isTitleFight && !isChampion
    ? 1
    : isChampion
      ? 2 + seededIndex(seed, 41, 4)
      : playerRank === 1
        ? 2
    : Math.max(1, playerRank - 1 - seededIndex(seed, 37, Math.min(3, playerRank - 1)))
  return selectAvailableRank(preferredRank)
}

function getOpponentRecord(stageIndex: number, totalFights: number, opponentRank: number | null, seed: number) {
  if (stageIndex <= 2) {
    const wins = Math.max(stageIndex * 2, totalFights + stageIndex + seededIndex(seed, 7, 4) - 1)
    const losses = Math.max(0, Math.floor(wins / 3) + seededIndex(seed, 11, 3) - 1)
    return `${wins}-${losses} amateur`
  }
  if (stageIndex === 4 && opponentRank) return `Classé #${opponentRank} · ${8 + Math.max(0, 15 - opponentRank)}-${2 + Math.floor(opponentRank / 5)}`
  if (stageIndex === 5 && opponentRank) return `Classé GFL #${opponentRank} · ${12 + Math.max(0, 15 - opponentRank)}-${2 + Math.floor(opponentRank / 5)}`
  if (stageIndex >= 6 && opponentRank) return `Classé UTC #${opponentRank} · ${16 + Math.max(0, 15 - opponentRank)}-${2 + Math.floor(opponentRank / 4)}`
  const wins = 4 + stageIndex * 2 + Math.floor(totalFights / 3) + seededIndex(seed, 13, 5) - 2
  const losses = Math.max(1, Math.floor(wins / 4) + seededIndex(seed, 17, 4) - 1)
  return `${wins}-${losses} pro`
}

function markOpponentAsLeagueChampion(record: string, league: RankedLeague | null) {
  if (!league) return record
  const championLabel = league === 'gfl' ? 'Champion GFL #1' : league === 'utc' ? 'Champion UTC #1' : 'Champion #1'
  return record.replace(/^Classé(?: GFL| UTC)? #1/, championLabel)
}

function generateOpponentProfile(
  stageIndex: number,
  totalFights: number,
  history: string[],
  rankedOpponent: RankedOpponentSelection | null,
  seed: number,
  homeCountryId: string,
): OpponentProfile {
  const archetypes: OpponentArchetype[] = ['Striker', 'Lutteur', 'Grappler', 'Complet']
  const domesticCountry = countries.find((country) => country.id === homeCountryId) ?? countries[0]
  const opponentCountry = stageIndex <= 2
    ? domesticCountry
    : countries[seededIndex(seed, stageIndex + totalFights, countries.length)] ?? domesticCountry
  const recentNames = new Set(history.slice(-8))
  let name = rankedOpponent?.name ?? ''

  if (!name) {
    const combinations = Math.max(1, opponentCountry.firstNames.length * opponentCountry.lastNames.length)
    const firstStart = seededIndex(seed, 23, opponentCountry.firstNames.length)
    const lastStart = seededIndex(seed, 29, opponentCountry.lastNames.length)
    for (let offset = 0; offset < combinations; offset += 1) {
      const firstName = opponentCountry.firstNames[(firstStart + offset) % opponentCountry.firstNames.length]
      const lastName = opponentCountry.lastNames[(lastStart + Math.floor(offset / opponentCountry.firstNames.length)) % opponentCountry.lastNames.length]
      const candidate = `${firstName} ${lastName}`
      if (!recentNames.has(candidate)) {
        name = candidate
        break
      }
    }
  }

  return {
    name: name || `${opponentCountry.firstNames[0]} ${opponentCountry.lastNames[0]}`,
    record: getOpponentRecord(stageIndex, totalFights, rankedOpponent?.rank ?? null, seed),
    archetype: archetypes[seededIndex(seed, 31 + totalFights, archetypes.length)],
    countryId: opponentCountry.id,
    countryName: opponentCountry.title,
    ranking: rankedOpponent?.rank ?? null,
  }
}

function migrateSavedActiveFight(progress: CareerProgress) {
  if (!progress.activeFight) return null
  const stageIndex = progress.stageIndex ?? 0
  const privatePoints = progress.privateRankingPoints ?? 0
  const gflPoints = progress.gflRankingPoints ?? (stageIndex === 5 ? privatePoints : 0)
  const utcPoints = progress.utcRankingPoints ?? (stageIndex >= 7 ? 32 : 0)
  const rank = stageIndex === 4
    ? getPlayerPrivateRank(progress.record, privatePoints)
    : stageIndex === 5
      ? getPlayerGflRank(gflPoints)
      : stageIndex === 6
        ? getPlayerUtcRank(utcPoints)
        : stageIndex >= 7 ? 1 : null
  const league = getRankedLeague(stageIndex)
  const isChampion = Boolean(league && progress.activeLeagueTitle === league) || stageIndex === 8
  const migratedUtcTitleFight = stageIndex >= 7 && !progress.activeFight.specialChampionship
  const recalibratedPurse = getFightPurse(stageIndex, progress.traits.notoriety, progress.record, progress.careerStats, {
    rank,
    isChampion,
    isTitleFight: Boolean(progress.activeFight.championshipLeague) || stageIndex >= 7,
  }) * normalizeContractPurseMultiplier(progress.activeContract?.purseMultiplier) * (progress.activeFight.matchmakingTier === 'easier' ? .82 : 1)
  return {
    ...progress.activeFight,
    championshipLeague: progress.activeFight.championshipLeague ?? (migratedUtcTitleFight ? 'utc' : undefined),
    championshipName: progress.activeFight.championshipName ?? (migratedUtcTitleFight ? getMmaBeltName('utc') : undefined),
    titleDefense: progress.activeFight.titleDefense ?? (migratedUtcTitleFight ? stageIndex === 8 : undefined),
    purse: progress.activeFight.specialChampionship === 'bmf'
      ? roundFinancialAmount((progress.activeFight.specialCashPrizeUsd ?? bmfCashPrizeUsd) * bmfUsdToEur / 2)
      : Math.round(recalibratedPurse),
    tacticalPreparation: progress.activeFight.tacticalPreparation ?? progress.fightCampPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
    eliteCompleteness: progress.activeFight.eliteCompleteness ?? 0,
  }
}

function loadProgress(initialTraits: TraitScores, initialPersonality: PersonalityScores, saveKey: string, originCountryId: string): CareerProgress {
  try {
    const saved = localStorage.getItem(saveKey)
    if (saved) {
      const parsed = JSON.parse(saved) as CareerProgress
      if (parsed.version === 2) {
        parsed.traits = migrateMmaTraitScores(parsed.traits)
        const activeLeagueTitle = parsed.activeLeagueTitle ?? (parsed.stageIndex === 8 ? 'utc' : null)
        const legacyGflTitleShotEarned = parsed.stageIndex === 5
          && getLeagueStandingRank(getPlayerGflRank(parsed.gflRankingPoints ?? 0)) === 2
          && parsed.gflRecentResults?.at(-1) === 'W'
          && (parsed.week ?? 0) >= (parsed.gflTitleShotBlockedUntil ?? 0)
        const legacyUtcTitleShotEarned = parsed.stageIndex === 6
          && getLeagueStandingRank(getPlayerUtcRank(parsed.utcRankingPoints ?? 0)) === 2
          && parsed.utcRecentResults?.at(-1) === 'W'
          && (parsed.week ?? 0) >= (parsed.titleShotBlockedUntil ?? 0)
        const loadedCareerStats: CareerStats = parsed.careerStats
          ? reconcileMmaChampionshipStats({
              ...parsed.careerStats,
              bestUtcRank: parsed.careerStats.bestUtcRank ?? null,
              sponsorshipIncome: parsed.careerStats.sponsorshipIncome ?? 0,
              biggestPurse: parsed.careerStats.biggestPurse ?? 0,
              titleReigns: parsed.careerStats.titleReigns ?? [],
            }, {
              activeLeagueTitle,
              stageIndex: parsed.stageIndex ?? 0,
              currentMonth: parsed.week ?? 0,
              activeOrganization: parsed.activeContract?.organization,
            })
          : { peakStageIndex: parsed.stageIndex ?? 0, bestPrivateRank: null, bestUtcRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0, titleReigns: [], titleWins: 0 }
        if (localStorage.getItem('fighter-career-debug-championships') === '1') {
          console.info('[Fighter Career][championship migration]', {
            stageIndex: parsed.stageIndex,
            activeLeagueTitle,
            beltsBefore: parsed.careerStats?.belts ?? [],
            beltsAfter: loadedCareerStats.belts,
            reignsAfter: loadedCareerStats.titleReigns,
          })
        }
        return {
        ...parsed,
        careerId: parsed.careerId ?? createCareerId(),
        badges: [...new Set(parsed.badges ?? [])],
        badgeProgress: parsed.badgeProgress ?? {},
        personality: parsed.personality ?? initialPersonality,
        personalityBadges: [...new Set(parsed.personalityBadges ?? [])].slice(0, MAX_ACTIVE_PERSONALITY_BADGES),
        personalityBadgeHistory: [...new Set([...(parsed.personalityBadgeHistory ?? []), ...(parsed.personalityBadges ?? [])])],
        reactionCounts: parsed.reactionCounts ?? {},
        controversy: parsed.controversy ?? 0,
        teamTrust: parsed.teamTrust ?? 65,
        fightMonths: parsed.fightMonths ?? [],
        streetRecord: parsed.streetRecord ?? { wins: 0, losses: 0 },
        fightHistory: parsed.fightHistory ?? [],
        opponentHistory: parsed.opponentHistory ?? [],
        opponentAnnouncementDelay: parsed.opponentAnnouncementDelay ?? 0,
        opponentSeed: parsed.opponentSeed ?? Math.floor(Math.random() * 2_147_483_647),
        scheduledFightMonth: parsed.scheduledFightMonth ?? parsed.week + getFightCadence(parsed.stageIndex ?? 0, null).minMonthsBetweenFights,
        scheduledOpponent: parsed.scheduledOpponent ?? null,
        scheduledOpponentRating: parsed.scheduledOpponentRating ?? null,
        scheduledFightType: parsed.scheduledFightType ?? null,
        entryMatchmakingRank: parsed.entryMatchmakingRank ?? null,
        fightOfferDeclines: parsed.fightOfferDeclines ?? 0,
        lastDefeatOpponent: parsed.lastDefeatOpponent ?? (
          parsed.recentResults?.at(-1) === 'L' && parsed.opponentHistory?.at(-1)
            ? { name: parsed.opponentHistory.at(-1)!, record: 'Adversaire déjà rencontré', archetype: 'Complet', countryId: '', countryName: '' }
            : null
        ),
        pendingRematchOpponent: parsed.pendingRematchOpponent ?? null,
        defeatReactionPending: parsed.defeatReactionPending ?? (parsed.recentResults?.at(-1) === 'L' && (parsed.weeksSinceFight ?? 99) <= 2),
        privateRankingPoints: parsed.privateRankingPoints ?? Math.max(0, Math.min(32, Math.max(0, (parsed.record?.proWins ?? 0) - 3) * 2 - (parsed.record?.proLosses ?? 0) * 3)),
        gflRankingPoints: parsed.gflRankingPoints ?? (parsed.stageIndex === 5 ? parsed.privateRankingPoints ?? 0 : 0),
        gflRecentResults: parsed.gflRecentResults ?? [],
        gflFinishes: parsed.gflFinishes ?? 0,
        gflTitleShotBlockedUntil: parsed.gflTitleShotBlockedUntil ?? 0,
        gflTitleShotEarned: parsed.gflTitleShotEarned ?? legacyGflTitleShotEarned,
        utcRankingPoints: parsed.utcRankingPoints ?? (parsed.stageIndex >= 7 ? 32 : parsed.stageIndex === 6 ? 4 : 0),
        utcRecentResults: parsed.utcRecentResults ?? [],
        titleShotBlockedUntil: parsed.titleShotBlockedUntil ?? 0,
        utcTitleShotEarned: parsed.utcTitleShotEarned ?? legacyUtcTitleShotEarned,
        activeLeagueTitle,
        gflReentryBlockedUntil: parsed.gflReentryBlockedUntil ?? 0,
        utcReentryBlockedUntil: parsed.utcReentryBlockedUntil ?? 0,
        fighterPotential: parsed.fighterPotential ?? clamp(getOverall(initialTraits) + 12 + Math.random() * 18, 66, 95),
        developmentRate: parsed.developmentRate ?? (.55 + Math.random() * .6),
        legendaryMomentum: parsed.legendaryMomentum ?? 0,
        recentResults: parsed.recentResults ?? [],
        activeFight: migrateSavedActiveFight(parsed),
        activeContract: parsed.activeContract
          ? { ...parsed.activeContract, organization: parsed.activeContract.organization ?? (parsed.activeContract.league === 'gfl' ? 'GFL · Global Fighters League' : parsed.activeContract.league === 'utc' ? 'UTC · United Titan Championship' : undefined), purseMultiplier: normalizeContractPurseMultiplier(parsed.activeContract.purseMultiplier) }
          : parsed.contractMarket
            ? null
          : parsed.stageIndex === 3
            ? { league: 'national', cycle: 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: 1 }
            : parsed.stageIndex === 4
              ? { league: 'private', cycle: 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: 1 }
              : parsed.stageIndex === 5
            ? { league: 'gfl', cycle: 1, totalFights: 5, completed: 0, wins: 0, losses: 0, purseMultiplier: 1 }
            : parsed.stageIndex >= 6
              ? { league: 'utc', cycle: 1, totalFights: 5, completed: 0, wins: 0, losses: 0, purseMultiplier: 1 }
              : null,
        pendingContractOffer: parsed.pendingContractOffer ?? null,
        pendingContractExit: parsed.pendingContractExit ?? null,
        contractMarket: parsed.contractMarket
          ? {
              ...parsed.contractMarket,
              questionsBeforeNextOffer: parsed.contractMarket.questionsBeforeNextOffer ?? getContractMarketQuestionsBeforeOffer(parsed.contractMarket.declinedOffers ?? 0),
              declinedOrganizations: parsed.contractMarket.declinedOrganizations ?? [],
              leagueCooldowns: parsed.contractMarket.leagueCooldowns ?? {},
            }
          : null,
        utcApproachDeclinedCycle: parsed.utcApproachDeclinedCycle ?? null,
        utcApproachCooldownUntil: parsed.utcApproachCooldownUntil ?? 0,
        utcRecruitmentAttempts: parsed.utcRecruitmentAttempts ?? 0,
        lastUtcDossierRejectionMonth: parsed.lastUtcDossierRejectionMonth ?? -999,
        utcWins: parsed.utcWins ?? Math.max(0, (parsed.record?.proWins ?? 0) - 16),
        majorLeagueWins: parsed.majorLeagueWins ?? Math.max(0, parsed.utcWins ?? 0) + (parsed.activeContract?.league === 'gfl' ? parsed.activeContract.wins : 0),
        fighterNickname: parsed.fighterNickname ?? null,
        lastMegaSponsorMonth: parsed.lastMegaSponsorMonth ?? -999,
        decisionCount: parsed.decisionCount ?? 0,
        countryEventSeen: parsed.countryEventSeen ?? false,
        relocationOffersSeen: parsed.relocationOffersSeen ?? (parsed.eventHistory ?? []).filter((eventId) => eventId.startsWith('expatriation-') || eventId.startsWith('team-offer-') || eventId.startsWith('utc-base-usa-offer')).length,
        relocationCount: parsed.relocationCount ?? Math.max(
          parsed.hostCountryId && parsed.hostCountryId !== originCountryId ? 1 : 0,
          (parsed.personalMilestones ?? []).filter((milestone) => milestone.startsWith('Expatriation') || milestone.startsWith('Nouvelle vie') || milestone.startsWith('Base UTC')).length,
        ),
        relocationCooldownUntil: parsed.relocationCooldownUntil ?? 0,
        investmentVentures: parsed.investmentVentures ?? [],
        investmentOutcomes: parsed.investmentOutcomes ?? [],
        regionalRebuildFailures: parsed.regionalRebuildFailures ?? 0,
        forcedRetirementReason: parsed.forcedRetirementReason ?? null,
        voluntaryRetirement: parsed.voluntaryRetirement ?? false,
        coachTier: parsed.coachTier ?? 0,
        coachName: parsed.coachName ?? 'Coach du club formateur',
        teamName: parsed.teamName ?? 'Équipe du club formateur',
        teamFocus: parsed.teamFocus ?? 'complete',
        trainingBaseCity: parsed.trainingBaseCity ?? null,
        eventHistory: parsed.eventHistory ?? [],
        questionCategoryHistory: parsed.questionCategoryHistory ?? [],
        questionTitleHistory: parsed.questionTitleHistory ?? [],
        personalMilestones: parsed.personalMilestones ?? [],
        activeInjury: parsed.activeInjury ?? null,
        injuryHistory: parsed.injuryHistory ?? [],
        lastInjuryMonth: parsed.lastInjuryMonth ?? -999,
        mediaBuzz: parsed.mediaBuzz ?? 0,
        followers: parsed.followers ?? getFollowerCount(parsed.traits.notoriety),
        campLoad: parsed.campLoad ?? 0,
        fightCampPreparation: {
          takedownDefense: parsed.fightCampPreparation?.takedownDefense ?? 0,
          lowKickGameplan: parsed.fightCampPreparation?.lowKickGameplan ?? 0,
          opponentPlanChosen: parsed.fightCampPreparation?.opponentPlanChosen ?? false,
        },
        coachingArc: parsed.coachingArc ?? { status: 'not-started', step: 0 },
        finances: parsed.finances ? { ...parsed.finances, luxurySpending: parsed.finances.luxurySpending ?? 0, luxuryChoices: parsed.finances.luxuryChoices ?? 0 } : { cash: 600, careerEarnings: 0, careerExpenses: 0, investments: 0, luxurySpending: 0, luxuryChoices: 0 },
        retirementAge: parsed.retirementAge ?? 40 + Math.floor(Math.random() * 6),
        boxingCrossover: parsed.boxingCrossover ?? null,
        weightClassChallenge: parsed.weightClassChallenge ?? null,
        careerStats: loadedCareerStats,
        }
      }
    }
  } catch {
    // A malformed save simply starts a fresh MMA career.
  }

  return {
    version: 2,
    careerId: createCareerId(),
    phase: 'training',
    week: 1,
    weeksSinceFight: 0,
    fightMonths: [],
    fightHistory: [],
    opponentHistory: [],
    opponentAnnouncementDelay: 0,
    opponentSeed: Math.floor(Math.random() * 2_147_483_647),
    scheduledFightMonth: 1 + getFightCadence(0, null).minMonthsBetweenFights,
    scheduledOpponent: null,
    scheduledOpponentRating: null,
    scheduledFightType: null,
    entryMatchmakingRank: null,
    fightOfferDeclines: 0,
    lastDefeatOpponent: null,
    pendingRematchOpponent: null,
    defeatReactionPending: false,
    privateRankingPoints: 0,
    gflRankingPoints: 0,
    gflRecentResults: [],
    gflFinishes: 0,
    gflTitleShotBlockedUntil: 0,
    gflTitleShotEarned: false,
    utcRankingPoints: 0,
    utcRecentResults: [],
    titleShotBlockedUntil: 0,
    utcTitleShotEarned: false,
    activeLeagueTitle: null,
    gflReentryBlockedUntil: 0,
    utcReentryBlockedUntil: 0,
    fighterPotential: clamp(getOverall(initialTraits) + 12 + Math.random() * 18, 66, 95),
    developmentRate: .55 + Math.random() * .6,
    legendaryMomentum: 0,
    recentResults: [],
    activeContract: null,
    pendingContractOffer: null,
    pendingContractExit: null,
    contractMarket: null,
    utcApproachDeclinedCycle: null,
    utcApproachCooldownUntil: 0,
    utcRecruitmentAttempts: 0,
    lastUtcDossierRejectionMonth: -999,
    utcWins: 0,
    majorLeagueWins: 0,
    fighterNickname: null,
    lastMegaSponsorMonth: -999,
    decisionCount: 0,
    countryEventSeen: false,
    relocationOffersSeen: 0,
    relocationCount: 0,
    relocationCooldownUntil: 0,
    investmentVentures: [],
    investmentOutcomes: [],
    regionalRebuildFailures: 0,
    forcedRetirementReason: null,
    voluntaryRetirement: false,
    coachTier: 0,
    coachName: 'Coach du club formateur',
    teamName: 'Équipe du club formateur',
    teamFocus: 'complete',
    trainingBaseCity: null,
    eventHistory: [],
    questionCategoryHistory: [],
    questionTitleHistory: [],
    personalMilestones: [],
    activeInjury: null,
    injuryHistory: [],
    lastInjuryMonth: -999,
    mediaBuzz: 0,
    followers: getFollowerCount(initialTraits.notoriety),
    coachingArc: { status: 'not-started', step: 0 },
    stageIndex: 0,
    hostCountryId: null,
    badges: [],
    badgeProgress: {},
    personality: initialPersonality,
    personalityBadges: [],
    personalityBadgeHistory: [],
    reactionCounts: {},
    controversy: 0,
    teamTrust: 65,
    finances: { cash: 600, careerEarnings: 0, careerExpenses: 0, investments: 0, luxurySpending: 0, luxuryChoices: 0 },
    retirementAge: 40 + Math.floor(Math.random() * 6),
    boxingCrossover: null,
    careerStats: { peakStageIndex: 0, bestPrivateRank: null, bestUtcRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0, titleReigns: [] },
    traits: initialTraits,
    fatigue: 0,
    readiness: 8,
    campLoad: 0,
    fightCampPreparation: { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
    record: { amateurWins: 0, amateurLosses: 0, proWins: 0, proLosses: 0, kos: 0, submissions: 0 },
    streetRecord: { wins: 0, losses: 0 },
    activeFight: null,
    lastResult: null,
    journal: ['Arrivée au club : la route amateur commence sans raccourci.'],
  }
}

export function getDomains(traits: TraitScores) {
  return getMmaDomains(traits)
}

export function getOverall(traits: TraitScores) {
  return getMmaOverall(traits)
}

function applyFightExperience(traits: TraitScores, fight: ActiveFight, won: boolean, stageIndex: number, fighterPotential: number) {
  const evolved = { ...traits }
  const before = getDomains(traits)
  const formativeAmateurLoss = !won && stageIndex <= 1
  const gain = won ? 0.2 : formativeAmateurLoss ? 0.12 : 0.08
  const focusGain = won ? 0.45 : formativeAmateurLoss ? 0.25 : 0.18
  const gains: Partial<Record<TraitKey, number>> = {
    technique: gain,
    grappling: gain,
    wrestling: gain,
    defense: gain,
    athleticism: gain,
    resilience: gain,
    fightIq: gain,
  }
  const planCounts: Record<FightPlan, number> = { striking: 0, takedown: 0, ground: 0, counter: 0 }
  for (const round of fight.rounds) {
    if (round.plan) planCounts[round.plan] += 1
  }
  const dominantPlan = (Object.keys(planCounts) as FightPlan[]).sort((a, b) => planCounts[b] - planCounts[a])[0]
  if (dominantPlan === 'striking') {
    gains.technique = (gains.technique ?? 0) + focusGain
    gains.athleticism = (gains.athleticism ?? 0) + focusGain * 0.35
  } else if (dominantPlan === 'takedown') {
    gains.wrestling = (gains.wrestling ?? 0) + focusGain
    gains.athleticism = (gains.athleticism ?? 0) + focusGain * 0.35
  } else if (dominantPlan === 'ground') {
    gains.grappling = (gains.grappling ?? 0) + focusGain * 0.8
    gains.fightIq = (gains.fightIq ?? 0) + focusGain * 0.55
  } else {
    gains.defense = (gains.defense ?? 0) + focusGain
    gains.fightIq = (gains.fightIq ?? 0) + focusGain * 0.35
  }
  if (fight.totalRounds >= 3) {
    gains.resilience = (gains.resilience ?? 0) + (won ? 0.18 : 0.08)
    gains.athleticism = (gains.athleticism ?? 0) + (won ? 0.12 : 0.05)
  }

  const eliteCeiling = fighterPotential >= 98 ? 98 : 95
  const ceiling = Math.min(eliteCeiling, fighterPotential, getTrainingCeiling(stageIndex) + (fighterPotential >= 98 ? 5 : 2))
  for (const [key, amount] of Object.entries(gains)) {
    const trait = key as TraitKey
    evolved[trait] = Math.min(ceiling, evolved[trait] + (amount ?? 0))
  }
  const after = getDomains(evolved)
  const labels: Array<[keyof ReturnType<typeof getDomains>, string]> = [
    ['striking', 'striking'], ['wrestling', 'lutte'], ['ground', 'sol'], ['defense', 'défense'], ['cardio', 'cardio'],
  ]
  const visibleGains = labels
    .map(([key, label]) => ({ label, amount: after[key] - before[key] }))
    .filter((item) => item.amount > 0)
    .map((item) => `${item.label} +${item.amount}`)
  return {
    traits: evolved,
    journal: visibleGains.length > 0
      ? `EXPÉRIENCE DE COMBAT · ${visibleGains.join(' · ')}${won ? ' (bonus de victoire)' : ''}.`
      : `EXPÉRIENCE DE COMBAT · progression accumulée${won ? ', accentuée par la victoire' : ''}.`,
  }
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(value))
}

function formatMultiplierChange(multiplier: number) {
  const percentage = Math.round((multiplier - 1) * 100)
  return `${percentage >= 0 ? '+' : ''}${percentage} %`
}

const cashPrizeThreshold = 250_000
const bmfCashPrizeUsd = 45_000_000
const bmfUsdToEur = .92

function createBmfOpponent(seed: number, opponentHistory: string[]): OpponentProfile {
  const pool: OpponentProfile[] = [
    { name: 'Dante “Cold Blood” Mercer', record: '27-7 · UTC #4 · 19 finitions', archetype: 'Striker', countryId: 'usa', countryName: 'États-Unis', ranking: 4 },
    { name: 'Mateo “El Salvaje” Cruz', record: '30-6 · UTC #3 · 21 finitions', archetype: 'Complet', countryId: 'mexico', countryName: 'Mexique', ranking: 3 },
    { name: 'Rafael “Sem Lei” Tavares', record: '28-5 · UTC #5 · 17 finitions', archetype: 'Grappler', countryId: 'brazil', countryName: 'Brésil', ranking: 5 },
    { name: 'Callum “The Riot” Kane', record: '25-6 · UTC #6 · 18 finitions', archetype: 'Striker', countryId: 'uk', countryName: 'Royaume-Uni', ranking: 6 },
    { name: 'Ilyas “No Mercy” Kerimov', record: '29-4 · UTC #2 · 16 finitions', archetype: 'Lutteur', countryId: 'russia', countryName: 'Russie', ranking: 2 },
    { name: 'Tiago “Caos” Ferreira', record: '26-5 · UTC #7 · 20 finitions', archetype: 'Complet', countryId: 'portugal', countryName: 'Portugal', ranking: 7 },
  ]
  const available = pool.filter((fighter) => !opponentHistory.includes(fighter.name))
  const candidates = available.length > 0 ? available : pool
  return candidates[seededIndex(seed, 8_741, candidates.length)]
}

function getFightPayTerm(amount: number) {
  return amount >= cashPrizeThreshold ? 'cashprize' : 'salaire de combat'
}

function getGuaranteedFightPayLabel(amount: number) {
  return amount >= cashPrizeThreshold ? 'Cashprize garanti' : 'Salaire garanti'
}

function formatGuaranteedFightPay(amount: number) {
  return `${getGuaranteedFightPayLabel(amount)} : ${formatMoney(amount)}`
}

function getNotorietyLabel(value: number) {
  if (value >= 85) return 'Icône mondiale'
  if (value >= 70) return 'Superstar internationale'
  if (value >= 50) return 'Vedette nationale'
  if (value >= 30) return 'Nom très suivi'
  if (value >= 15) return 'Connu du public local'
  return 'Encore anonyme'
}

function getPurseMultiplier(notoriety: number) {
  return Math.min(2.75, 1 + notoriety / 55)
}

function getStarTier(stageIndex: number, notoriety: number, wealth: number, rank: number | null = null, isChampion = false, popularity = 50) {
  const publicVisibility = getMmaPublicVisibility(notoriety, popularity)
  if (stageIndex === 5) return getMajorLeagueCelebrityTier('gfl', rank, isChampion, publicVisibility, wealth)
  if (stageIndex >= 6) return getMajorLeagueCelebrityTier('utc', rank, isChampion || stageIndex >= 8, publicVisibility, wealth)
  if (publicVisibility >= 50 || wealth >= 250_000) return 2
  if (stageIndex >= 3 || publicVisibility >= 25 || wealth >= 20_000) return 1
  return 0
}

function getStarLabel(tier: number) {
  if (tier >= 4) return 'Icône sportive mondiale'
  if (tier >= 3) return 'Superstar mondiale'
  if (tier === 2) return 'Vie de star internationale'
  if (tier === 1) return 'Célébrité montante'
  return 'Vie simple de jeune combattant'
}

function getLifestyleQuestion(tier: number, stageIndex: number): CampQuestion {
  const luxuryScale = Math.max(1, [1, 1, 1, 3, 8, 20, 60, 120, 180][stageIndex] ?? 1)
  const price = (base: number) => Math.round(base * luxuryScale)
  if (tier >= 3) {
    return {
      category: 'Lifestyle',
      title: 'La superstar doit gérer un empire personnel',
      prompt: 'Jet privé, villa, sécurité et projets commerciaux deviennent accessibles. Chaque symbole de réussite peut aussi dévorer la fortune.',
      choices: [
        { id: 'life-villa', title: 'Acheter une villa spectaculaire', detail: `Dépenser ${formatMoney(price(18_000))} pour installer la famille et afficher sa réussite.`, effects: { notoriety: 4, popularity: 3, composure: 2 }, fatigue: -5, readiness: 4, money: -price(18_000), asset: 'Villa de champion', lifestyle: 1, reaction: 'luxury' },
        { id: 'life-private-travel', title: 'Voyager en jet affrété avec toute l’équipe', detail: `Investir ${formatMoney(price(5_000))} dans le confort et la récupération du prochain camp.`, effects: { notoriety: 3, confidence: 2 }, fatigue: -18, readiness: 11, money: -price(5_000), asset: 'Voyages privés', lifestyle: 1, reaction: 'luxury' },
        { id: 'life-global-brand', title: 'Développer sa marque mondiale', detail: `Placer ${formatMoney(price(12_000))} dans un projet capable de survivre à la carrière.`, effects: { popularity: 4, discipline: 2 }, fatigue: 7, readiness: 5, money: -price(12_000), investment: price(12_000), asset: 'Marque personnelle mondiale', lifestyle: 1, reaction: 'ambition' },
      ],
    }
  }
  if (tier === 2) {
    return {
      category: 'Lifestyle',
      title: 'La vie de star s’installe',
      prompt: 'Les invitations, les véhicules de luxe et un entourage grandissant commencent à concurrencer le travail du gym.',
      choices: [
        { id: 'life-supercar', title: 'S’offrir une voiture de prestige', detail: `Dépenser ${formatMoney(price(7_000))} pour afficher publiquement sa réussite.`, effects: { notoriety: 4, popularity: 2, confidence: 2 }, fatigue: 3, readiness: 4, money: -price(7_000), asset: 'Voiture de prestige', lifestyle: 1, reaction: 'luxury' },
        { id: 'life-property', title: 'Renforcer son patrimoine immobilier', detail: `Investir ${formatMoney(price(6_000))} plutôt que tout consommer.`, effects: { discipline: 2, composure: 1 }, fatigue: 0, readiness: 6, money: -price(6_000), investment: price(6_000), asset: 'Patrimoine immobilier', lifestyle: 1, reaction: 'professionalism' },
        { id: 'life-entourage', title: 'Financer une équipe personnelle complète', detail: `Dépenser ${formatMoney(price(3_500))} pour un chef, un assistant et une meilleure récupération.`, effects: { resilience: 2, composure: 1 }, fatigue: -16, readiness: 12, money: -price(3_500), asset: 'Équipe personnelle', lifestyle: 1, reaction: 'ambition' },
      ],
    }
  }
  if (tier === 1) {
    return {
      category: 'Lifestyle',
      title: 'Les privilèges de la célébrité montante',
      prompt: 'Le combattant est désormais reconnu dans la rue et gagne correctement sa vie. Comment gère-t-il ce nouveau statut ?',
      choices: [
        { id: 'life-apartment', title: 'Améliorer son cadre de vie', detail: `Dépenser ${formatMoney(price(1_200))} pour un logement plus calme et mieux récupérer.`, effects: { composure: 2, confidence: 1 }, fatigue: -10, readiness: 8, money: -price(1_200), asset: 'Appartement confortable', lifestyle: 1, reaction: 'professionalism' },
        { id: 'life-gala', title: 'Accepter les galas et les invitations VIP', detail: 'Profiter de la célébrité montante et rencontrer les sponsors.', effects: { notoriety: 4, popularity: 3, discipline: -1 }, fatigue: 10, readiness: 3, lifestyle: 1, reaction: 'showmanship' },
        { id: 'life-pro-team', title: 'Réinvestir dans une équipe professionnelle', detail: `Consacrer ${formatMoney(price(900))} aux coachs, aux analyses et aux soins.`, effects: { confidence: 1, discipline: 2 }, fatigue: -8, readiness: 12, money: -price(900), asset: 'Staff professionnel', lifestyle: 1, reaction: 'ambition' },
      ],
    }
  }
  return {
    category: 'Lifestyle',
    title: 'Le quotidien d’un jeune combattant reste fragile',
    prompt: 'Le combattant vit encore modestement. Ses revenus peuvent améliorer son quotidien, aider ses proches ou financer entièrement sa progression en MMA.',
    choices: [
      { id: 'life-family', title: 'Aider financièrement les proches', detail: `Donner ${formatMoney(price(180))} et conserver les pieds sur terre.`, effects: { resilience: 2, composure: 1, popularity: 1 }, fatigue: -3, readiness: 5, money: -price(180), reaction: 'loyalty' },
      { id: 'life-gym', title: 'Tout remettre dans le prochain camp', detail: `Dépenser ${formatMoney(price(220))} pour progresser plus vite.`, effects: { confidence: 1, discipline: 2 }, fatigue: 4, readiness: 12, money: -price(220), asset: 'Camp renforcé', reaction: 'ambition' },
      { id: 'life-save', title: 'Épargner et continuer une vie normale', detail: 'Aucun symbole de réussite, mais aucune pression financière supplémentaire.', effects: { discipline: 1, composure: 1 }, fatigue: 0, readiness: 7, reaction: 'professionalism' },
    ],
  }
}

function getSpecialEventQuestion(notoriety: number, stageIndex: number): CampQuestion {
  const exposure = notoriety >= 85
    ? { title: 'Une émission mondiale veut faire de vous sa tête d’affiche', prompt: 'Un entretien diffusé dans le monde entier peut transformer le combattant en icône, mais chacune de ses phrases sera reprise et analysée.', label: 'émission mondiale', reach: 8, pressure: 17, fee: 250_000 }
    : notoriety >= 65
      ? { title: 'Le grand plateau télévisé du samedi soir', prompt: 'La télévision nationale propose un long portrait en direct. Cette exposition dépasse désormais largement le public du MMA.', label: 'plateau télévisé national', reach: 6, pressure: 13, fee: 35_000 }
      : notoriety >= 40
        ? { title: 'Le plus grand podcast consacré aux sports de combat vous invite', prompt: 'Deux heures sans montage peuvent révéler la personnalité du combattant au public, mais aussi déclencher une polémique virale.', label: 'podcast majeur', reach: 5, pressure: 10, fee: 8_000 }
        : notoriety >= 20
          ? { title: 'La conférence de presse commence à attirer les médias', prompt: 'Les journalistes ne viennent plus seulement pour le résultat : ils attendent maintenant une personnalité et une histoire.', label: 'conférence de presse nationale', reach: 4, pressure: 8, fee: 2_000 }
          : { title: 'Un média local veut raconter vos débuts', prompt: 'L’audience reste modeste, mais cette première exposition peut poser les bases de votre image publique.', label: 'interview locale', reach: 2, pressure: 4, fee: 200 }
  const leagueMultiplier = Math.max(1, [1, 1, 1.2, 2, 4, 8, 14, 20, 28][stageIndex] ?? 1)
  const appearanceFee = Math.round(exposure.fee * leagueMultiplier)

  return {
    category: 'Événement spécial',
    title: exposure.title,
    prompt: exposure.prompt,
    choices: [
      {
        id: 'special-show',
        title: 'Transformer cette exposition en spectacle',
        detail: `Préparer des déclarations fortes, capter l’audience et encaisser ${formatMoney(appearanceFee)}.`,
        effects: { notoriety: exposure.reach, popularity: Math.max(2, exposure.reach - 2), confidence: 2, discipline: -1 },
        fatigue: exposure.pressure,
        readiness: 3,
        money: appearanceFee,
        reaction: 'showmanship',
      },
      {
        id: 'special-authentic',
        title: 'Livrer une parole honnête et maîtrisée',
        detail: `Construire une image durable et gagner ${formatMoney(Math.round(appearanceFee * .45))} sans fabriquer de rivalité.`,
        effects: { notoriety: Math.max(1, Math.round(exposure.reach * .6)), popularity: exposure.reach, composure: 2 },
        fatigue: Math.round(exposure.pressure * .55),
        readiness: 8,
        money: Math.round(appearanceFee * .45),
        reaction: 'professionalism',
      },
      {
        id: 'special-clash',
        title: 'Attaquer publiquement un rival',
        detail: `Créer le moment viral que les médias attendent et accepter que le prochain adversaire arrive surmotivé.`,
        effects: { notoriety: exposure.reach + 3, popularity: 2, confidence: 3, composure: -2 },
        fatigue: exposure.pressure + 4,
        readiness: 1,
        money: Math.round(appearanceFee * .7),
        reaction: 'trash-talk',
      },
    ],
  }
}

interface CountryNarrativeSpec {
  title: string
  prompt: string
  immersiveChoice: string
  measuredChoice: string
  focus: 'sport' | 'exposure'
}

const countryNarrativeEvents: Record<string, CountryNarrativeSpec> = {
  france: { title: 'La nuit des sports de combat à Paris', prompt: 'Un ancien champion de judo organise un entraînement fermé avec lutteurs, judokas et combattants MMA devant quelques journalistes.', immersiveChoice: 'Monter sur chaque tapis sans choisir ses partenaires', measuredChoice: 'Observer puis travailler avec deux spécialistes', focus: 'sport' },
  usa: { title: 'Le yacht d’une star du cinéma à Miami', prompt: 'Un acteur passionné de MMA invite le combattant à une soirée filmée sur son yacht. Sponsors, producteurs et athlètes célèbres seront présents.', immersiveChoice: 'Devenir le centre de la soirée', measuredChoice: 'Passer une heure à nouer des contacts utiles', focus: 'exposure' },
  brazil: { title: 'Un open mat dans une académie de Rio', prompt: 'Une légende du jiu-jitsu ouvre exceptionnellement son académie. Les rounds sont durs et tout le quartier vient regarder.', immersiveChoice: 'Accepter tous les rounds proposés', measuredChoice: 'Choisir les partenaires qui corrigent une faiblesse', focus: 'sport' },
  thailand: { title: 'Le camp à l’aube dans un temple du Nord', prompt: 'Un maître de muay thaï propose une semaine de travail spartiate entre course, clinch et bénédiction traditionnelle.', immersiveChoice: 'Suivre le rituel et le camp sans aménagement', measuredChoice: 'Participer au bloc technique seulement', focus: 'sport' },
  japan: { title: 'Le dojo ferme ses portes après minuit', prompt: 'Un pionnier du MMA japonais invite quelques combattants à une session secrète consacrée aux transitions et au sang-froid.', immersiveChoice: 'Rester jusqu’au dernier round', measuredChoice: 'Travailler uniquement les transitions prioritaires', focus: 'sport' },
  mexico: { title: 'Le camp de boxe en altitude', prompt: 'Un champion de boxe de Mexico propose dix jours de sparring en altitude. La presse locale veut suivre l’expérience.', immersiveChoice: 'Vivre le camp comme un boxeur professionnel', measuredChoice: 'Limiter les rounds et travailler les déplacements', focus: 'sport' },
  uk: { title: 'Une série documentaire suit la salle', prompt: 'Une plateforme britannique veut filmer les coulisses du camp et présenter le combattant comme le nouveau visage du MMA national.', immersiveChoice: 'Ouvrir totalement les portes du camp', measuredChoice: 'Négocier seulement deux journées de tournage', focus: 'exposure' },
  germany: { title: 'Le laboratoire de performance de Cologne', prompt: 'Un institut propose une batterie de tests biomécaniques puis un plan physique expérimental adapté au MMA.', immersiveChoice: 'Suivre le protocole complet', measuredChoice: 'Ne conserver que les données utiles au staff', focus: 'sport' },
  spain: { title: 'Le camp méditerranéen de Valence', prompt: 'Un entraîneur organise un bloc en plein air entre plage, lutte et récupération. Des sportifs espagnols connus passeront au camp.', immersiveChoice: 'Participer à toutes les sessions publiques', measuredChoice: 'Garder le camp discret et ciblé', focus: 'sport' },
  italy: { title: 'La démonstration dans l’arène de Vérone', prompt: 'Un gala caritatif veut mettre le combattant en vedette lors d’une démonstration spectaculaire devant les médias nationaux.', immersiveChoice: 'Jouer pleinement le gladiateur moderne', measuredChoice: 'Participer sans transformer l’événement en spectacle', focus: 'exposure' },
  netherlands: { title: 'Le gauntlet des kickboxeurs de Rotterdam', prompt: 'Une grande salle néerlandaise propose une soirée de sparring où les partenaires frais se relaient à chaque round.', immersiveChoice: 'Accepter le gauntlet complet', measuredChoice: 'Faire trois rounds avec des profils choisis', focus: 'sport' },
  portugal: { title: 'Les escaliers de l’Algarve', prompt: 'Un vétéran du combat organise un camp sur les falaises : cardio, lutte au sable et longues discussions tactiques.', immersiveChoice: 'Suivre toute la semaine au rythme du vétéran', measuredChoice: 'Conserver uniquement le travail tactique', focus: 'sport' },
  belgium: { title: 'La tournée des salles du Benelux', prompt: 'Trois clubs de Bruxelles, Anvers et Rotterdam proposent un mini-camp itinérant face à des styles très différents.', immersiveChoice: 'Faire les trois salles en cinq jours', measuredChoice: 'Choisir la salle la plus utile au prochain combat', focus: 'sport' },
  ireland: { title: 'L’émission en direct de Dublin', prompt: 'Une émission populaire veut raconter le parcours du combattant devant un public passionné qui attend autant de franchise que de spectacle.', immersiveChoice: 'Prendre le micro et faire lever la salle', measuredChoice: 'Raconter son parcours sans provoquer de rival', focus: 'exposure' },
  poland: { title: 'Le camp d’hiver de Zakopane', prompt: 'Une équipe de lutteurs invite le combattant dans les montagnes pour un bloc physique sous la neige et des séances sans aucun confort.', immersiveChoice: 'Accepter la semaine spartiate', measuredChoice: 'Suivre le bloc de lutte et rentrer avant l’épuisement', focus: 'sport' },
  croatia: { title: 'Le camp isolé sur une île adriatique', prompt: 'Un ancien champion propose un camp sans distractions : bateau à l’aube, lutte et analyse vidéo jusqu’au soir.', immersiveChoice: 'Couper totalement avec le monde extérieur', measuredChoice: 'Garder deux jours de récupération', focus: 'sport' },
  switzerland: { title: 'La clinique d’altitude dans les Alpes', prompt: 'Une clinique sportive haut de gamme propose un suivi complet, très coûteux, avec récupération et tests d’endurance.', immersiveChoice: 'Acheter le programme premium', measuredChoice: 'Choisir seulement le bilan et la récupération', focus: 'sport' },
  china: { title: 'La démonstration sur une section de la Grande Muraille', prompt: 'Une marque sportive prépare une campagne nationale associant arts martiaux traditionnels et MMA moderne.', immersiveChoice: 'Devenir le visage de la campagne', measuredChoice: 'Participer à la démonstration sans exclusivité', focus: 'exposure' },
  russia: { title: 'Le stage de lutte dans les montagnes du Daghestan', prompt: 'Un clan de lutteurs accueille le combattant dans un camp isolé. Au programme : ascensions en montagne, lutte quotidienne et, selon l’entraîneur, un ours beaucoup trop curieux.', immersiveChoice: 'Suivre les montagnards… et garder un œil sur l’ours', measuredChoice: 'Suivre le bloc de lutte sans les défis folkloriques', focus: 'sport' },
  morocco: { title: 'Le camp dans le Haut Atlas', prompt: 'Un entraîneur de kick-boxing rassemble plusieurs champions dans un village de montagne avant une exhibition à Marrakech.', immersiveChoice: 'Faire le camp puis l’exhibition', measuredChoice: 'Privilégier le camp loin des caméras', focus: 'sport' },
  algeria: { title: 'Le rassemblement de judo en Kabylie', prompt: 'D’anciens internationaux organisent un stage de projections en montagne, suivi d’un portrait pour la télévision nationale.', immersiveChoice: 'Faire le stage et accepter le portrait', measuredChoice: 'Se concentrer sur les projections utiles au MMA', focus: 'sport' },
}

function getCountryNarrativeQuestion(countryId: string): CampQuestion | null {
  const event = countryNarrativeEvents[countryId]
  if (!event) return null
  const exposure = event.focus === 'exposure'
  return {
    category: 'Événement spécial',
    title: event.title,
    prompt: event.prompt,
    choices: [
      { id: `country-event-${countryId}-commit`, title: event.immersiveChoice, detail: exposure ? 'Chercher une forte exposition, au prix d’une vraie distraction pendant le camp.' : 'Accepter l’expérience complète, exigeante mais potentiellement marquante.', effects: exposure ? { notoriety: 7, popularity: 5, confidence: 2 } : { grappling: 1, athleticism: 2, resilience: 1 }, fatigue: 16, readiness: exposure ? 3 : 12, reaction: exposure ? 'showmanship' : 'ambition' },
      { id: `country-event-${countryId}-measured`, title: event.measuredChoice, detail: 'Profiter de l’opportunité sans laisser l’événement prendre le contrôle de la préparation.', effects: exposure ? { notoriety: 3, popularity: 2, composure: 1 } : { fightIq: 2, composure: 1 }, fatigue: 6, readiness: 9, reaction: 'professionalism' },
      { id: `country-event-${countryId}-decline`, title: 'Décliner et respecter le plan initial', detail: 'Renoncer à une histoire unique pour conserver le rythme, le repos et les priorités du camp.', effects: { discipline: 2, composure: 1, popularity: -1 }, fatigue: -4, readiness: 12, reaction: 'professionalism' },
    ],
  }
}

const recurringQuestionAlternatives: Record<string, Array<{ title: string; prompt: string; choices: [string, string, string] }>> = {
  'camp-striking': [
    { title: 'Le staff distribue les heures techniques', prompt: 'Le volume disponible ne permettra pas de tout approfondir. Quel atelier doit devenir le fil rouge de cette partie du camp ?', choices: ['Construire l’attaque debout', 'Imposer la lutte contre la cage', 'Développer le contrôle au sol'] },
    { title: 'Une priorité doit survivre au calendrier', prompt: 'Les semaines passent plus vite que prévu. Le coach demande quelle arme doit être fiable même lors des mauvais soirs.', choices: ['Fiabiliser les enchaînements de frappe', 'Fiabiliser les entrées en projection', 'Fiabiliser les positions dominantes'] },
  ],
  'sparring-strength': [
    { title: 'Le gym accueille trois nouveaux partenaires', prompt: 'Chacun peut transformer le camp de façon différente : consolider l’identité, exposer une lacune ou multiplier les situations.', choices: ['Choisir le partenaire qui renforce le point fort', 'Choisir celui qui attaque la faiblesse', 'Alterner les trois profils'] },
    { title: 'Le vendredi des rounds ouverts', prompt: 'Le coach vous laisse composer la séance la plus importante de la semaine. Quel inconfort recherchez-vous ?', choices: ['Rendre l’arme principale irrésistible', 'Entrer volontairement dans la mauvaise zone', 'Changer de partenaire à chaque reprise'] },
  ],
  'video-correct': [
    { title: 'L’adversaire-type expose une faille', prompt: 'Une simulation montre le même problème trois fois. Le camp doit-il réparer, contourner ou assumer cette vulnérabilité ?', choices: ['Réparer la faille sans détour', 'Renforcer le chemin de victoire habituel', 'Installer une parade tactique'] },
    { title: 'La statistique que le staff ne peut plus ignorer', prompt: 'Les données du sparring confirment une tendance dangereuse. Il reste assez de temps pour une seule réponse cohérente.', choices: ['Reprendre le geste depuis la base', 'Forcer l’adversaire à jouer ailleurs', 'Masquer le signal avec un nouveau timing'] },
  ],
  'transition-strike-shot': [
    { title: 'Les transitions restent trop prévisibles', prompt: 'Le combattant progresse dans chaque domaine, mais l’adversaire anticipe encore ses changements de phase. Quel enchaînement doit devenir instinctif ?', choices: ['Frapper pour ouvrir la projection', 'Coincer puis stabiliser au sol', 'Sortir du danger en contre-attaquant'] },
    { title: 'Le coach veut supprimer les temps morts', prompt: 'Chaque hésitation donne une fenêtre à l’adversaire. Le staff choisit un enchaînement à répéter sous fatigue.', choices: ['Combinaison, niveau bas, projection', 'Clinch, amenée au sol, contrôle', 'Défense, sortie, contre'] },
  ],
  'physical-cardio': [
    { title: 'Le test physique de mi-camp', prompt: 'Les mesures montrent trois chemins possibles. Le corps ne pourra absorber qu’un dernier bloc lourd.', choices: ['Allonger l’effort spécifique MMA', 'Répéter les réactions défensives', 'Chercher un pic de puissance'] },
    { title: 'Le préparateur physique pose son ultimatum', prompt: 'Pour arriver prêt sans basculer dans le surentraînement, une seule qualité recevra encore une charge maximale.', choices: ['Lucidité dans les longues séquences', 'Solidité et replacement', 'Explosivité sur les premières actions'] },
  ],
  'recovery-full': [
    { title: 'Le corps demande une semaine différente', prompt: 'Les indicateurs de fatigue montent. Le staff propose trois manières de retrouver de la fraîcheur sans perdre tout le rythme.', choices: ['Couper totalement plusieurs jours', 'Organiser soins et mobilité', 'Conserver uniquement les gestes techniques'] },
    { title: 'Trouver l’équilibre entre fraîcheur et rythme', prompt: 'Le prochain bloc ne sera utile que si le combattant l’assimile correctement. Quelle forme doit prendre la récupération ?', choices: ['Sommeil et repos prioritaires', 'Récupération active avec le staff', 'Répétitions légères sans opposition'] },
  ],
  'defeat-rematch': [
    { title: 'Le vestiaire après la défaite', prompt: 'Le bruit extérieur monte pendant que le staff cherche des réponses. Quelle parole donnez-vous avant de reprendre le travail ?', choices: ['Réclamer de nouveau cet adversaire', 'Accepter une reconstruction silencieuse', 'Désigner des responsables'] },
    { title: 'La première interview après le revers', prompt: 'Une seule réponse peut fixer le récit des prochaines semaines et influencer l’équipe comme le public.', choices: ['Promettre une revanche immédiate', 'Reconnaître les erreurs et repartir', 'Contester publiquement le résultat'] },
  ],
  'life-family': [
    { title: 'Le premier argent change les attentes', prompt: 'Les revenus restent modestes, mais chaque proche imagine déjà ce qu’ils pourraient réparer. Comment garder un quotidien stable ?', choices: ['Soulager immédiatement la famille', 'Financer le camp suivant', 'Constituer une première épargne'] },
    { title: 'Le budget du jeune professionnel', prompt: 'Le combattant ne peut pas financer en même temps son logement, ses proches et sa progression sportive.', choices: ['Prendre en charge une dépense familiale', 'Financer un camp de meilleure qualité', 'Protéger la trésorerie'] },
  ],
  'life-apartment': [
    { title: 'La célébrité entre dans le quotidien', prompt: 'Les sollicitations augmentent. Le nouveau confort peut soutenir la carrière ou lui voler du temps.', choices: ['Choisir un logement vraiment reposant', 'Multiplier les apparitions mondaines', 'Professionnaliser encore l’équipe'] },
    { title: 'Les premiers privilèges deviennent accessibles', prompt: 'Le combattant doit décider comment utiliser son nouveau statut : améliorer son confort, développer son réseau ou renforcer ses performances.', choices: ['Investir dans un cadre de vie calme', 'Entrer dans les cercles VIP', 'Renforcer l’équipe au quotidien'] },
  ],
  'life-supercar': [
    { title: 'Le train de vie international', prompt: 'La richesse devient visible et l’entourage grandit. Quel luxe doit avoir une utilité réelle ?', choices: ['Afficher sa réussite avec une voiture', 'Acheter un actif immobilier', 'Financer une équipe personnelle'] },
    { title: 'La star doit choisir ce qu’elle montre', prompt: 'Le public veut des symboles, le conseiller veut du patrimoine et le coach veut des services.', choices: ['Offrir une image spectaculaire', 'Consolider l’après-carrière', 'Acheter du temps et de la récupération'] },
  ],
  'finance-physio': [
    { title: 'Trois usages pour le prochain salaire de combat', prompt: 'Ce prochain revenu peut protéger le corps, préparer l’avenir ou soulager immédiatement le budget.', choices: ['Réserver un suivi physique complet', 'Ouvrir un placement prudent', 'Accepter une mission rémunérée'] },
    { title: 'Le conseiller demande un choix concret', prompt: 'Une petite somme ne changera pas tout, mais elle peut installer une habitude financière durable.', choices: ['Investir dans la prévention', 'Construire une épargne longue', 'Augmenter le revenu du mois'] },
  ],
  'special-show': [
    { title: 'Les caméras attendent une phrase forte', prompt: 'La visibilité peut accélérer la carrière, mais le public retiendra surtout la manière dont vous utilisez cette tribune.', choices: ['Créer un moment viral', 'Construire une image maîtrisée', 'Provoquer un rival classé'] },
    { title: 'Le direct commence dans trente secondes', prompt: 'Le producteur veut du spectacle, le manager veut une image durable et un adversaire vient de vous attaquer publiquement.', choices: ['Jouer pleinement le show', 'Répondre avec calme et précision', 'Transformer l’interview en rivalité'] },
    { title: 'Une grande audience découvre votre personnalité', prompt: 'Cette apparition peut rapporter de l’argent, de la crédibilité ou une polémique impossible à contrôler.', choices: ['Captiver le public', 'Rester authentique et professionnel', 'Nommer votre prochaine cible'] },
    { title: 'Votre séquence doit ouvrir l’émission', prompt: 'Les médias cherchent un extrait mémorable. Chaque posture offre une opportunité différente et crée aussi un nouveau risque.', choices: ['Donner aux médias leur spectacle', 'Parler du travail accompli', 'Mettre la division sous tension'] },
  ],
  'adaptive-invest-safe-': [
    { title: 'Le patrimoine doit franchir un nouveau palier', prompt: 'Le conseiller présente trois manières d’utiliser la trésorerie sans compromettre immédiatement le prochain camp.', choices: ['Choisir un actif défensif', 'Financer un projet ambitieux', 'Rester liquide pour la carrière'] },
    { title: 'Une partie des gains peut enfin travailler seule', prompt: 'Le niveau de revenus permet de penser au-delà du prochain combat, mais immobiliser du capital réduit la marge de sécurité.', choices: ['Sécuriser une base patrimoniale', 'Chercher un rendement plus fort', 'Conserver tout en réserve'] },
    { title: 'Le conseiller chiffre le coût de l’inaction', prompt: 'L’argent disponible perd de sa valeur, tandis que chaque investissement comporte un risque et limite le budget sportif.', choices: ['Placer avec prudence', 'Entreprendre avec visibilité', 'Protéger la trésorerie'] },
  ],
  'business-cash-': [
    { title: 'Une marque veut bâtir une activité autour de votre image', prompt: 'Le partenariat peut rapporter immédiatement, constituer un patrimoine ou détourner le combattant de sa préparation au pire moment.', choices: ['Accepter le cachet publicitaire', 'Négocier des parts dans l’entreprise', 'Refuser pour protéger le camp'] },
    { title: 'Votre nom commence à avoir une valeur marchande', prompt: 'Une entreprise propose un accord dont le vrai choix porte sur le temps, le risque et la propriété future.', choices: ['Monétiser maintenant', 'Parier sur la valeur future', 'Décliner l’opération'] },
    { title: 'Le sponsor propose plus qu’un simple logo', prompt: 'L’offre mêle exposition médiatique, obligations promotionnelles et création de patrimoine. Il faut choisir la priorité.', choices: ['Encaisser le cachet garanti', 'Recevoir des parts du projet', 'Refuser pour rester concentré sur le sport'] },
  ],
  'purchase-comfort-': [
    { title: 'Le premier grand achat divise le vestiaire', prompt: 'Le confort, la performance et la prudence réclament la même trésorerie. Le choix dira si la réussite sert le quotidien, le corps ou l’avenir.', choices: ['Améliorer le cadre de vie', 'Équiper la performance', 'Attendre le prochain contrat'] },
    { title: 'Votre niveau de vie peut changer dès maintenant', prompt: 'Un achat durable devient possible, mais chaque euro engagé manque au prochain camp et à la réserve de sécurité.', choices: ['Acheter pour mieux vivre', 'Acheter pour mieux récupérer', 'Préserver la trésorerie'] },
    { title: 'Le conseiller demande si ce luxe est vraiment utile', prompt: 'La carrière monte, mais les revenus restent irréguliers. Faut-il transformer l’argent en confort, en performance ou en liberté future ?', choices: ['Choisir le confort durable', 'Choisir l’outil sportif', 'Ne rien acheter maintenant'] },
  ],
  'personal-family-': [
    { title: 'Le calendrier pèse sur les proches', prompt: 'Les camps occupent désormais presque tout le temps disponible. Le combattant doit protéger ses relations, inviter ses proches à le suivre ou assumer de privilégier entièrement sa carrière.', choices: ['Réserver du temps aux proches', 'Les intégrer ponctuellement au camp', 'Tout consacrer à la performance'] },
    { title: 'Une date importante tombe en plein camp', prompt: 'Il n’existe aucune solution parfaite : préserver la vie personnelle, payer pour concilier les deux, ou assumer une absence totale.', choices: ['Être présent malgré le camp', 'Organiser leur venue', 'Rester enfermé dans la préparation'] },
    { title: 'La réussite sportive empiète sur la vie privée', prompt: 'Plus la carrière avance, plus le temps devient rare. Quelle limite poser pour préserver un équilibre ?', choices: ['Protéger un espace familial', 'Faire voyager les proches', 'Mettre la vie privée en pause'] },
  ],
  'entourage-family-': [
    { title: 'Tout le monde veut désormais faire partie de la team', prompt: 'La victoire attire les fidèles comme les opportunistes. Il faut choisir entre confiance personnelle, organisation professionnelle et portes grandes ouvertes.', choices: ['Responsabiliser un proche fiable', 'Recruter uniquement des professionnels', 'Partager l’ascension avec tout le monde'] },
    { title: 'Le vestiaire ne sait plus qui décide autour de vous', prompt: 'L’entourage grossit et les rôles se mélangent. Une décision claire peut protéger la carrière ou nourrir l’énergie du groupe.', choices: ['Donner un rôle précis à un proche', 'Créer une structure professionnelle', 'Laisser le collectif vivre librement'] },
    { title: 'Les invitations dépassent désormais la taille du camp', prompt: 'Famille, amis et nouveaux contacts veulent tous suivre la carrière. Qui mérite une place dans le quotidien ?', choices: ['Choisir un cercle de confiance', 'Déléguer à une équipe salariée', 'Ne fermer la porte à personne'] },
  ],
  'luxury-spend-full-': [
    { title: 'La victoire donne envie de vivre comme une superstar', prompt: 'Le plaisir serait immédiat, mais la facture aussi. Le combattant peut s’offrir une folie, célébrer avec mesure ou préserver intégralement le fruit de son travail.', choices: ['Faire une dépense spectaculaire', 'Choisir une célébration mesurée', 'Protéger la fortune'] },
    { title: 'L’entourage propose une célébration impossible à oublier', prompt: 'Ce moment peut fabriquer une image de star, mais il ne produira aucun retour financier et pèsera sur le prochain camp.', choices: ['Payer l’expérience complète', 'Limiter les excès', 'Décliner la célébration'] },
    { title: 'Le luxe se présente après le dernier succès', prompt: 'La dépense promet du plaisir et de l’exposition. La vraie question est de savoir quelle part de la réussite doit être consommée maintenant.', choices: ['Afficher pleinement la réussite', 'Profiter sans déraper', 'Construire plutôt que consommer'] },
  ],
  'coach-hire-': [
    { title: 'Un grand nom veut reprendre votre coin', prompt: 'Changer de coach peut ouvrir un nouveau plafond sportif, mais bouleverse la loyauté et les automatismes de toute la team.', choices: ['Lui confier le projet sportif', 'Tester sa méthode sur un camp', 'Continuer avec le staff historique'] },
    { title: 'Une méthode premium arrive au gym', prompt: 'Le nouvel entraîneur apporte réseau et expertise. Son prix, son autorité et le risque de casser l’équilibre actuel sont réels.', choices: ['Signer avec le coach premium', 'Acheter une consultation ciblée', 'Protéger la continuité du camp'] },
    { title: 'Le staff doit décider qui dirigera la suite', prompt: 'Les victoires attirent un coach reconnu. Cette décision engage autant la progression que la confiance des personnes déjà présentes.', choices: ['Nommer le nouveau coach principal', 'Organiser une collaboration limitée', 'Rester loyal à l’équipe actuelle'] },
  ],
}

const trainingQuestionVariants: Record<string, Array<{ title: string; prompt: string }>> = {
  'camp-striking': [
    { title: 'Le laboratoire des distances', prompt: 'Le prochain adversaire change souvent de garde. Quel langage technique doit structurer les prochaines semaines ?' },
    { title: 'Le coach ne garde qu’une arme maîtresse', prompt: 'Le camp entre dans sa phase utile : quelle zone doit produire des automatismes fiables sous pression ?' },
    { title: 'Le plan A doit tenir cinq minutes', prompt: 'Face à un round qui tourne mal, quelle compétence doit rester disponible sans consigne du coin ?' },
  ],
  'sparring-strength': [
    { title: 'Le sparring à thème impose son rythme', prompt: 'Chaque partenaire commencera dans une position inconfortable. Quel défi servira réellement le prochain combat ?' },
    { title: 'Une équipe visite la salle pour des séances à huis clos', prompt: 'Le niveau monte brusquement. Quel partenaire peut le mieux révéler les limites actuelles du combattant ?' },
    { title: 'Le coach distribue les gants rouges', prompt: 'Un seul groupe fera les rounds durs. Faut-il consolider, corriger ou tout mélanger ?' },
  ],
  'video-correct': [
    { title: 'La cellule vidéo remonte trois séquences', prompt: 'La même erreur réapparaît dans des combats différents. Quelle réponse mérite le temps restant ?' },
    { title: 'Le scout adverse a probablement vu cette faille', prompt: 'Le staff anticipe une attaque précise dès le premier round. Comment empêcher ce piège de dicter le combat ?' },
    { title: 'Une statistique met le camp sous tension', prompt: 'Le point faible ne peut plus être ignoré, mais lui consacrer tout le camp ferait perdre au combattant son identité.' },
  ],
  'transition-strike-shot': [
    { title: 'Le mur de la cage devient un atelier', prompt: 'Les échanges se gagnent dans les secondes entre frappe, clinch et sortie. Quel lien faut-il automatiser ?' },
    { title: 'Le coach casse chaque action en trois temps', prompt: 'L’adversaire exploite les hésitations entre les phases. Quelle transition doit disparaître du raisonnement conscient ?' },
    { title: 'Le round commence dans une mauvaise position', prompt: 'Le staff simule un scénario défavorable pour construire une sortie immédiatement dangereuse.' },
  ],
  'physical-cardio': [
    { title: 'Les données du préparateur physique tombent', prompt: 'Le corps peut encore absorber une adaptation avant la semaine de combat. Laquelle vaut ce coût ?' },
    { title: 'Le dernier test d’effort ne ment pas', prompt: 'Le combattant reste performant, mais une qualité chute nettement lorsque la fatigue s’installe.' },
    { title: 'La charge maximale du camp est atteinte', prompt: 'Ajouter du volume serait dangereux. Il faut choisir une qualité et renoncer aux deux autres.' },
  ],
}

function diversifyQuestionCopy(question: CampQuestion, decisionIndex: number, recentTitles: string[] = []): CampQuestion {
  const firstChoiceId = question.choices[0]?.id ?? ''
  const alternativeKey = Object.keys(recurringQuestionAlternatives).find((key) => firstChoiceId === key || firstChoiceId.startsWith(key))
  const alternatives = alternativeKey ? recurringQuestionAlternatives[alternativeKey] : undefined
  const trainingVariants = question.category === 'Entraînement' ? trainingQuestionVariants[question.choices[0]?.id] : undefined
  const copyPool = [
    { title: question.title, prompt: question.prompt, choices: question.choices.map((choice) => choice.title) as [string, string, string] },
    ...(alternatives ?? []),
    ...(trainingVariants ?? []).map((variant) => ({ ...variant, choices: question.choices.map((choice) => choice.title) as [string, string, string] })),
  ]
  if (copyPool.length === 1) return question
  const recent = new Set(recentTitles.slice(-12))
  const available = copyPool.filter((variant) => !recent.has(variant.title))
  const candidates = available.length > 0 ? available : copyPool
  const alternative = candidates[decisionIndex % candidates.length]
  return {
    ...question,
    title: alternative.title,
    prompt: alternative.prompt,
    choices: question.choices.map((choice, index) => ({
      ...choice,
      title: choice.id === 'finance-side-job' ? choice.title : alternative.choices[index] ?? choice.title,
    })),
  }
}

interface FightPurseContext {
  rank?: number | null
  isChampion?: boolean
  isTitleFight?: boolean
}

interface FightPayBreakdown {
  guaranteedPurse: number
  winBonus: number
  titleBonus: number
  performanceBonus: number
  sponsorEarned: number
  organizationPay: number
  total: number
}

function normalizeContractPurseMultiplier(value: number | null | undefined) {
  return Math.min(2.25, Math.max(.65, value ?? 1))
}

function getFightPurse(stageIndex: number, notoriety: number, _record?: RecordBook, stats?: CareerStats, context: FightPurseContext = {}) {
  const rank = context.rank ?? null
  const rankedBase = (tiers: Array<[number, number]>, fallback: number) => {
    if (!rank) return fallback
    return tiers.find(([maximumRank]) => rank <= maximumRank)?.[1] ?? fallback
  }

  let basePurse = [100, 175, 300, 1_500, 5_000, 25_000, 18_000, 500_000, 750_000][stageIndex] ?? 100
  if (stageIndex === 4) basePurse = rankedBase([[2, 30_000], [5, 18_000], [10, 11_000], [15, 7_000]], 5_000)
  if (stageIndex === 5) basePurse = getMajorLeagueBasePurse('gfl', rank, context.isChampion, context.isTitleFight)
  if (stageIndex === 6) basePurse = getMajorLeagueBasePurse('utc', rank, context.isChampion, context.isTitleFight)
  if (stageIndex === 7) basePurse = getMajorLeagueBasePurse('utc', rank, false, true)
  if (stageIndex === 8 || stageIndex >= 6 && context.isChampion) {
    // Un champion UTC doit changer d'échelle financièrement : la première défense
    // revalorise fortement le contrat, puis chaque règne durable augmente la garantie.
    basePurse = 1_250_000 + Math.min(8, stats?.titleDefenses ?? 0) * 250_000
  }

  // La notoriété améliore légèrement la négociation sportive. Les très gros revenus
  // médiatiques sont volontairement calculés à part dans les sponsors/droits d'image.
  const fameMultiplier = stageIndex <= 4
    ? 1 + Math.min(100, notoriety) / 400
    : stageIndex <= 6
      ? 1 + Math.min(100, notoriety) / 500
      : 1 + Math.min(100, notoriety) / 350
  return Math.round(basePurse * fameMultiplier / 50) * 50
}

function getFightSponsorIncome(stageIndex: number, notoriety: number, popularity: number, rank: number | null, isChampion: boolean, stats: CareerStats, controversy: number, mediaBuzz = 0, commercialMultiplier = 1) {
  if (stageIndex < 3 || notoriety < 22) return 0
  const base = [0, 0, 0, 200, 600, 1_600, 3_500, 10_000, 18_000][stageIndex] ?? 0
  const fameFactor = notoriety >= 95 ? 34 : notoriety >= 90 ? 20 : notoriety >= 80 ? 10 : notoriety >= 65 ? 5 : notoriety >= 45 ? 2.2 : 1
  const sportingFactor = isChampion ? 4 : rank && rank <= 5 ? 2.2 : rank && rank <= 10 ? 1.5 : 1
  const defenseFactor = isChampion ? Math.min(1.6, 1 + (stats.titleDefenses ?? 0) * .08) : 1
  const controversyFactor = Math.max(.45, 1 - controversy * .006)
  const buzzFactor = mediaBuzz >= 0 ? 1 + Math.min(25, mediaBuzz) * .012 : Math.max(.62, 1 + mediaBuzz * .018)
  const popularityFactor = getMmaPopularitySponsorFactor(popularity)
  const raw = base * fameFactor * sportingFactor * defenseFactor * controversyFactor * buzzFactor * popularityFactor
  const cap = stageIndex <= 3
    ? 5_000
    : stageIndex === 4
      ? rank && rank <= 5 ? 40_000 : 18_000
      : stageIndex === 5
        ? isChampion ? 300_000 : rank && rank <= 5 ? 140_000 : rank ? 70_000 : 35_000
        : isChampion || stageIndex >= 8
          ? 15_000_000
          : rank && rank <= 5 ? 1_250_000 : rank ? 350_000 : 100_000
  return roundFinancialAmount(Math.min(cap, raw * commercialMultiplier))
}

function getFightPayBreakdown(
  fight: ActiveFight,
  stageIndex: number,
  notoriety: number,
  popularity: number,
  rank: number | null,
  isChampion: boolean,
  stats: CareerStats,
  controversy: number,
  won: boolean,
  method: string,
  performanceSeed: number,
  mediaBuzz = 0,
  commercialMultiplier = 1,
): FightPayBreakdown {
  const guaranteedPurse = fight.purse
  const winBonus = won ? guaranteedPurse : 0
  const spectacularFinish = won && (method.startsWith('KO') || method.startsWith('TKO') || method.startsWith('Soumission'))
  const performanceBonus = spectacularFinish && seededIndex(performanceSeed, stageIndex + 71, 4) === 0
    ? stageIndex >= 6 ? 50_000 : stageIndex === 5 ? 25_000 : stageIndex >= 3 ? 5_000 : 0
    : 0
  const baseOrganizationPay = guaranteedPurse + winBonus + performanceBonus
  const gflChampionshipTarget = fight.championshipLeague === 'gfl' && won
    ? fight.titleDefense ? 500_000 : 1_000_000
    : 0
  const privateChampionshipTarget = fight.championshipLeague === 'private' && won
    ? fight.titleDefense ? 40_000 : 60_000
    : 0
  const bmfChampionshipTarget = fight.specialChampionship === 'bmf' && won
    ? roundFinancialAmount((fight.specialCashPrizeUsd ?? bmfCashPrizeUsd) * bmfUsdToEur)
    : 0
  const titleBonus = Math.max(0, Math.max(gflChampionshipTarget, privateChampionshipTarget, bmfChampionshipTarget) - baseOrganizationPay)
  const sponsorEarned = getFightSponsorIncome(stageIndex, notoriety, popularity, rank, isChampion || Boolean(fight.championshipLeague && won), stats, controversy, mediaBuzz, commercialMultiplier)
  const organizationPay = baseOrganizationPay + titleBonus
  return {
    guaranteedPurse,
    winBonus,
    titleBonus,
    performanceBonus,
    sponsorEarned,
    organizationPay,
    total: organizationPay + sponsorEarned,
  }
}

function getWealthLabel(wealth: number) {
  if (wealth >= 250_000_000) return 'Empire financier mondial'
  if (wealth >= 100_000_000) return 'Fortune supérieure à cent millions'
  if (wealth >= 25_000_000) return 'Très grande fortune internationale'
  if (wealth >= 5_000_000) return 'Combattant multimillionnaire'
  if (wealth >= 1_000_000) return 'Patrimoine millionnaire'
  if (wealth >= 100_000) return 'Patrimoine solide'
  return 'Patrimoine encore limité'
}

function getInvestmentGrowth(finances: CareerFinances, months: number, stageIndex: number, notoriety: number, assetCount: number) {
  if (finances.investments <= 0 || months <= 0) return 0
  // Le portefeuille classique reste un placement relativement prudent. Les
  // multiplicateurs spectaculaires appartiennent aux entreprises et à la crypto,
  // avec une vraie possibilité de perte à leur échéance.
  const annualReturn = getPassiveInvestmentAnnualReturn(stageIndex, notoriety, assetCount)
  return Math.max(0, Math.round(finances.investments * (Math.pow(1 + annualReturn, months / 12) - 1)))
}

function getDecisionTradeoff(choice: CampQuestionChoice): DecisionTradeoff {
  const special: Record<string, DecisionTradeoff> = {
    'media-trashtalk': { label: 'Controverse +12 · staff -5 · adversaire motivé · futurs sponsors moins généreux', controversy: 12, teamTrust: -5 },
    'media-highlight': { label: 'Fatigue accrue · controverse +3 si la séquence est jugée irresponsable', controversy: 3, teamTrust: -1 },
    'media-humble': { label: 'Popularité -2 · progression médiatique volontairement ralentie', effects: { popularity: -2 }, teamTrust: 2 },
    'sponsor-global': { label: 'Pression publique +4 · confiance du staff -2', controversy: 4, teamTrust: -2 },
    'sponsor-megadeal': { label: 'Discipline -2 · sang-froid -1 · controverse +10 · confiance du staff -6', effects: { discipline: -2, composure: -1 }, controversy: 10, teamTrust: -6 },
    'sponsor-refuse': { label: 'Popularité -2 · revenus publicitaires abandonnés', effects: { popularity: -2 }, teamTrust: 2 },
    'recovery-full': { label: 'Confiance -1 · perte temporaire de rythme', effects: { confidence: -1 } },
    'recovery-drill': { label: 'Résilience -1 · récupération physique incomplète', effects: { resilience: -1 }, teamTrust: -1 },
    'life-save': { label: 'Popularité -1 · aucune accélération sportive ou médiatique', effects: { popularity: -1 } },
    'special-show': { label: 'Discipline -2 · staff -3 · obligations médiatiques importantes', effects: { discipline: -2 }, controversy: 4, teamTrust: -3 },
    'special-authentic': { label: 'Exposition moins virale · temps de préparation médiatique', teamTrust: 1 },
    'special-clash': { label: 'Controverse +15 · staff -7 · rival surmotivé · risque sponsor', effects: { discipline: -1 }, controversy: 15, teamTrust: -7 },
    'defeat-rematch': { label: 'Fatigue +14 · staff -4 · prochain adversaire imposé malgré le plan initial', controversy: 4, teamTrust: -4 },
    'defeat-blame': { label: 'Controverse +10 · staff -9 · discipline -2', controversy: 10, teamTrust: -9 },
  }
  if (special[choice.id]) return special[choice.id]

  const negativeTraits = Object.entries(choice.effects ?? {}).filter(([, amount]) => (amount ?? 0) < 0)
  if ((choice.money ?? 0) < 0) return { label: `Coût immédiat de ${formatMoney(Math.abs(choice.money ?? 0))}` }
  if (choice.fatigue > 0) return { label: `Charge physique : fatigue +${choice.fatigue}` }
  if (negativeTraits.length > 0) return { label: negativeTraits.map(([key, amount]) => `${traitLabelsForTradeoff[key as TraitKey]} ${amount}`).join(' · ') }
  return { label: 'Coût d’opportunité : une autre facette de la carrière est volontairement délaissée', teamTrust: -1 }
}

function getChoiceRiskScore(choice: CampQuestionChoice) {
  const negativeTraitCost = Object.values(choice.effects ?? {}).reduce((total, amount) => total + Math.max(0, -(amount ?? 0)) * 5, 0)
  const reactionRisk = choice.reaction === 'trash-talk' ? 20
    : choice.reaction === 'risk' ? 15
      : choice.reaction === 'showmanship' ? 7
        : choice.reaction === 'luxury' ? 4
          : choice.reaction === 'professionalism' || choice.reaction === 'loyalty' ? -3
            : 0
  return Math.max(0, choice.fatigue) * 1.1
    + Math.max(0, 9 - choice.readiness) * .6
    + negativeTraitCost
    + reactionRisk
    + ((choice.money ?? 0) < 0 ? 2 : 0)
    + Math.min(0, choice.fatigue) * .18
}

function getChoiceTone(choice: CampQuestionChoice, siblingChoices: CampQuestionChoice[]): { tone: ChoiceTone; label: string } {
  if ((choice.money ?? 0) > 0 || (choice.sponsorship ?? 0) > 0) {
    return { tone: 'financial', label: 'GAIN FINANCIER' }
  }

  if (choice.reaction === 'showmanship' || choice.reaction === 'luxury') {
    return { tone: 'expressive', label: choice.reaction === 'luxury' ? 'LIFESTYLE' : 'EXPOSITION' }
  }

  const comparableChoices = siblingChoices.filter((candidate) => (candidate.money ?? 0) <= 0 && (candidate.sponsorship ?? 0) <= 0 && candidate.reaction !== 'showmanship' && candidate.reaction !== 'luxury')
  const scores = comparableChoices.map(getChoiceRiskScore)
  const score = getChoiceRiskScore(choice)
  const lowestRisk = Math.min(...scores)
  const highestRisk = Math.max(...scores)
  const hasMeaningfulRange = highestRisk - lowestRisk >= .25

  if (choice.reaction === 'trash-talk') return { tone: 'hard', label: 'PROVOCATION' }
  if (choice.reaction === 'risk' || (hasMeaningfulRange && score === highestRisk)) {
    return { tone: 'hard', label: choice.reaction === 'risk' ? 'RISQUE ÉLEVÉ' : choice.fatigue < 0 ? 'RYTHME MAINTENU' : 'CHARGE ÉLEVÉE' }
  }
  if (hasMeaningfulRange && score === lowestRisk) {
    if (choice.fatigue < 0) return { tone: 'wise', label: 'RÉCUPÉRATION' }
    if (choice.reaction === 'professionalism') return { tone: 'wise', label: 'OPTION STRUCTURÉE' }
    if (choice.reaction === 'loyalty') return { tone: 'wise', label: 'STABILITÉ' }
    return { tone: 'wise', label: 'OPTION PRUDENTE' }
  }
  return { tone: 'balanced', label: 'COMPROMIS' }
}

const traitLabelsForTradeoff: Record<TraitKey, string> = {
  technique: 'Technique', athleticism: 'Athlétisme', fightIq: 'Fight IQ', grappling: 'Sol', wrestling: 'Lutte', defense: 'Défense', discipline: 'Discipline', composure: 'Sang-froid', resilience: 'Résilience', confidence: 'Confiance', popularity: 'Popularité', notoriety: 'Notoriété',
}

const mmaDomainLabels: Record<keyof ReturnType<typeof getDomains>, string> = {
  striking: 'Striking',
  wrestling: 'Lutte',
  ground: 'Sol',
  defense: 'Défense',
  cardio: 'Cardio',
}

const fightPlanLabels: Record<FightPlan, string> = {
  striking: 'striking',
  takedown: 'lutte',
  ground: 'sol',
  counter: 'contre',
}

function getPrivateWins(record: RecordBook) {
  return Math.max(0, record.proWins - 3)
}

function getPlayerPrivateRank(record: RecordBook, rankingPoints?: number): number | null {
  const points = rankingPoints ?? Math.max(0, getPrivateWins(record) * 2 - record.proLosses * 3)
  return getRankFromPoints(points)
}

function getPlayerGflRank(rankingPoints = 0): number | null {
  return getRankFromPoints(rankingPoints)
}

function getPlayerUtcRank(rankingPoints = 0): number | null {
  return getRankFromPoints(rankingPoints)
}

function getTrailingLosses(results: Array<'W' | 'L'>) {
  let losses = 0
  for (let index = results.length - 1; index >= 0 && results[index] === 'L'; index--) losses++
  return losses
}

function getProfessionalWinRate(record: RecordBook) {
  const total = record.proWins + record.proLosses
  return total > 0 ? record.proWins / total : 0
}

function getMeritProgression(record: RecordBook, currentPotential: number, currentDevelopmentRate: number) {
  const proFights = record.proWins + record.proLosses
  const winRate = getProfessionalWinRate(record)
  let potentialFloor = 0
  let developmentFloor = 0

  // A long run of results can reveal a fighter whose initial potential was underestimated.
  // The thresholds require both volume and consistency, so a short hot streak is not enough.
  if (proFights >= 8 && winRate >= .75) {
    potentialFloor = 77
    developmentFloor = .85
  }
  if (proFights >= 12 && winRate >= .78) {
    potentialFloor = 80
    developmentFloor = .92
  }
  if (proFights >= 18 && winRate >= .8) {
    potentialFloor = 84
    developmentFloor = 1
  }
  if (proFights >= 25 && winRate >= .84) {
    potentialFloor = 88
    developmentFloor = 1.05
  }

  return {
    potential: Math.max(currentPotential, potentialFloor),
    developmentRate: Math.max(currentDevelopmentRate, developmentFloor),
  }
}

function isGflEntryEligible(record: RecordBook, overall: number, privateRank: number | null) {
  const proFights = record.proWins + record.proLosses
  const winRate = getProfessionalWinRate(record)
  const rankedHighEnough = privateRank !== null && privateRank <= 15
  const standardRoute = record.proWins >= 5 && proFights >= 6 && winRate >= .6 && overall >= 68
  const dominantRoute = record.proWins >= 4 && proFights >= 5 && winRate >= .75 && overall >= 66
  return rankedHighEnough && (standardRoute || dominantRoute)
}

function isGflMediaWildcardEligible(record: RecordBook, notoriety: number, overall: number, privateRank: number | null, contract: LeagueContract) {
  const proFights = record.proWins + record.proLosses
  return contract.wins >= 2
    && record.proWins >= 4
    && proFights >= 5
    && getProfessionalWinRate(record) >= .55
    && notoriety >= 65
    && overall >= 65
    && privateRank !== null
    && privateRank <= 15
}

function isNationalProEligible(record: RecordBook, overall: number) {
  const amateurFights = record.amateurWins + record.amateurLosses
  return record.amateurWins >= 7
    && amateurFights >= 8
    && record.amateurWins / amateurFights >= .65
    && overall >= 60
}

function isPrivateLeagueEligible(record: RecordBook, overall: number) {
  const proFights = record.proWins + record.proLosses
  const winRate = proFights > 0 ? record.proWins / proFights : 0
  const standardRoute = record.proWins >= 2 && proFights >= 3 && winRate >= .6 && overall >= 64
  const dominantRoute = record.proWins >= 3 && proFights >= 3 && winRate >= .8 && overall >= 62
  return standardRoute || dominantRoute
}

const utcRecruitmentRouteLabels: Record<UtcRecruitmentRoute, string> = {
  'gfl-champion': 'titre de champion GFL',
  'dominant-run': 'domination sportive',
  'undefeated-prospect': 'parcours professionnel invaincu',
  finisher: 'série de finitions',
  'media-star': 'profil de superstar',
  'sporting-merit': 'mérite sportif confirmé',
  'contract-merit': 'bilan de contrat solide',
}

function logUtcRecruitmentDecision(decision: UtcRecruitmentDecision) {
  if (typeof window === 'undefined' || window.localStorage.getItem('fighter-career-debug-recruitment') !== '1') return
  console.debug('[Fighter Career][UTC recruitment]', decision)
}

interface FinancialContext {
  cash: number
  wealth: number
  notoriety: number
  currentPurse: number
  careerEarnings: number
  currentRank?: number | null
  isChampion?: boolean
}

interface FinancialBenchmarks {
  routineCost: number
  standardCost: number
  premiumCost: number
  safeInvestment: number
  ambitiousInvestment: number
  supplementalIncome: number
  commercialIncome: number
}

function roundFinancialAmount(value: number) {
  const step = value < 1_000 ? 10 : value < 10_000 ? 50 : value < 100_000 ? 250 : value < 1_000_000 ? 1_000 : 10_000
  return Math.max(step, Math.round(value / step) * step)
}

function getFinancialBenchmarks(stageIndex: number, context: FinancialContext): FinancialBenchmarks {
  const purse = Math.max(150, context.currentPurse)
  const cash = Math.max(0, context.cash)
  const fameFactor = 1 + clamp(context.notoriety, 0, 100) / 160
  const affordableCost = (target: number, cashShare: number, minimum: number) => roundFinancialAmount(
    Math.max(minimum, Math.min(target, Math.max(minimum, cash * cashShare))),
  )
  const routineCost = affordableCost(purse * (.055 + stageIndex * .004), .12, 60)
  const standardCost = affordableCost(purse * (.11 + stageIndex * .006), .24, 120)
  const premiumCost = affordableCost(purse * (.22 + stageIndex * .008), .42, 220)
  const wealthInvestmentScale = stageIndex >= 8 ? 15 : stageIndex >= 6 ? 10 : stageIndex >= 5 ? 6 : stageIndex >= 4 ? 3 : 1.5
  const safeInvestment = roundFinancialAmount(Math.max(100, Math.min(cash * .35, purse * 1.5 * wealthInvestmentScale)))
  const ambitiousInvestment = roundFinancialAmount(Math.max(180, Math.min(cash * .62, purse * 4 * wealthInvestmentScale)))
  const supplementalRate = stageIndex <= 2 ? .5 : stageIndex <= 4 ? .24 : .14
  const supplementalIncome = roundFinancialAmount(Math.max(180, purse * supplementalRate * fameFactor))
  const earningsTrackRecord = 1 + Math.min(.15, context.careerEarnings / Math.max(purse * 150, 1))
  const rawCommercialIncome = purse * (.14 + context.notoriety / 125) * (1 + stageIndex * .03) * earningsTrackRecord
  const commercialCap = stageIndex <= 3
    ? 5_000
    : stageIndex === 4
      ? context.currentRank && context.currentRank <= 5 ? 30_000 : 15_000
      : stageIndex === 5
        ? context.isChampion ? 250_000 : context.currentRank && context.currentRank <= 5 ? 100_000 : context.currentRank ? 55_000 : 25_000
        : stageIndex === 6
          ? context.currentRank && context.currentRank <= 5 ? 600_000 : context.currentRank ? 220_000 : 75_000
          : stageIndex === 7 ? 1_500_000 : 12_000_000
  const commercialIncome = roundFinancialAmount(Math.max(200, Math.min(commercialCap, rawCommercialIncome)))
  return { routineCost, standardCost, premiumCost, safeInvestment, ambitiousInvestment, supplementalIncome, commercialIncome }
}

function getSupplementalIncomeLabel(stageIndex: number, notoriety: number) {
  if (stageIndex <= 2) return 'Accepter une mission rémunérée'
  if (stageIndex <= 4 && notoriety < 35) return 'Animer un stage dans un club local'
  if (stageIndex <= 5) return 'Donner un séminaire rémunéré'
  return 'Accepter une activation commerciale privée'
}

function getVariedInterFightQuestion(week: number, stageIndex: number, notoriety: number, wealth: number, careerStats: CareerStats, recentResults: Array<'W' | 'L'>, weeksSinceFight: number, decisionIndex: number, allowDefeatReaction = false, financialContext?: FinancialContext): CampQuestion {
  const fallbackContext: FinancialContext = financialContext ?? {
    cash: wealth,
    wealth,
    notoriety,
    currentPurse: getFightPurse(stageIndex, notoriety, undefined, careerStats),
    careerEarnings: 0,
  }
  const financial = getFinancialBenchmarks(stageIndex, fallbackContext)
  const lostLastFight = recentResults.at(-1) === 'L'

  if (allowDefeatReaction && lostLastFight && weeksSinceFight <= 2) {
    const defeatVariant = Math.abs(decisionIndex + recentResults.length * 3 + stageIndex * 5) % 4
    if (defeatVariant === 1) {
      return {
        category: 'Lifestyle',
        title: 'Réunion de crise avec le staff',
        prompt: 'Le plan de combat a échoué et les adjoints ne partagent pas le même diagnostic. Quelle direction imposez-vous avant de repartir au travail ?',
        choices: [
          { id: 'defeat-staff-review', title: 'Tout analyser avec le staff', detail: 'Accepter les critiques, préserver la cohésion et reconstruire sur des faits.', effects: { resilience: 2, composure: 2, confidence: -1 }, fatigue: 1, readiness: 11, reaction: 'professionalism' },
          { id: 'defeat-staff-shakeup', title: 'Changer un membre du coin', detail: `Investir ${formatMoney(financial.standardCost)} dans un nouveau regard, avec une période d’adaptation.`, effects: { discipline: 1, confidence: 1, popularity: -2 }, fatigue: 7, readiness: 6, money: -financial.standardCost, reaction: 'ambition' },
          { id: 'defeat-staff-alone', title: 'Préparer la suite seul', detail: 'Reprendre le contrôle, mais se couper des signaux que le staff essaie de transmettre.', effects: { confidence: 2, discipline: -1, fightIq: -1 }, fatigue: 9, readiness: 5, reaction: 'risk' },
        ],
      }
    }
    if (defeatVariant === 2) {
      return {
        category: 'Finance',
        title: 'Un partenaire revoit son engagement',
        prompt: 'Après la défaite, un partenaire veut réduire son soutien. Vous pouvez protéger le revenu, l’image ou votre indépendance, mais pas les trois.',
        choices: [
          { id: 'defeat-sponsor-concede', title: 'Accepter une campagne plus sobre', detail: `Sécuriser ${formatMoney(financial.supplementalIncome)} sans provoquer le partenaire, au prix d’une exposition moindre.`, effects: { discipline: 1, popularity: -1 }, fatigue: 2, readiness: 6, money: financial.supplementalIncome, reaction: 'professionalism' },
          { id: 'defeat-sponsor-prove', title: 'Conditionner le prochain paiement à une victoire', detail: 'Miser sur votre rebond : aucune avance, mais un bonus et une exposition supérieurs en cas de succès.', effects: { confidence: 2, notoriety: 1, composure: -1 }, fatigue: 5, readiness: 8, reaction: 'ambition' },
          { id: 'defeat-sponsor-walk', title: 'Rompre publiquement le partenariat', detail: 'Préserver votre liberté et créer du bruit, tout en perdant un revenu stable.', effects: { notoriety: 3, confidence: 1, discipline: -1 }, fatigue: 4, readiness: 3, money: -financial.routineCost, reaction: 'trash-talk' },
        ],
      }
    }
    if (defeatVariant === 3) {
      return {
        category: 'Récupération',
        title: 'Le doute s’installe loin des caméras',
        prompt: 'Les images du combat tournent en boucle et le sommeil se dégrade. Comment votre combattant traverse-t-il cette période ?',
        choices: [
          { id: 'defeat-mind-reset', title: 'Consulter et couper une semaine', detail: `Dépenser ${formatMoney(financial.routineCost)} pour retrouver du recul, avec moins de temps d’entraînement immédiat.`, effects: { composure: 3, resilience: 1, confidence: -1 }, fatigue: -18, readiness: 3, money: -financial.routineCost, reaction: 'professionalism' },
          { id: 'defeat-mind-study', title: 'Étudier chaque erreur', detail: 'Convertir l’échec en lecture tactique, au risque de rester mentalement dans le combat passé.', effects: { fightIq: 3, composure: -1 }, fatigue: 7, readiness: 9, reaction: 'ambition' },
          { id: 'defeat-mind-deny', title: 'Faire comme si rien ne s’était passé', detail: 'Protéger la confiance à court terme, sans traiter les fragilités révélées.', effects: { confidence: 2, resilience: -1, fightIq: -1 }, fatigue: 10, readiness: 7, reaction: 'risk' },
        ],
      }
    }
    return {
      category: 'Média',
      title: 'La défaite change le regard des autres',
      prompt: 'Le classement recule, les critiques arrivent et l’équipe attend une réaction. Comment votre combattant répond-il à ce moment de doute ?',
      choices: [
        { id: 'defeat-rematch', title: 'Exiger une revanche immédiate', detail: 'Imposer le même adversaire au prochain combat, mais brusquer le staff et sacrifier une partie de la récupération.', effects: { confidence: 2, notoriety: 2, composure: -1 }, fatigue: 14, readiness: 7, reaction: 'trash-talk' },
        { id: 'defeat-rebuild', title: 'Reconstruire loin des caméras', detail: 'Accepter la chute au classement et corriger méthodiquement les erreurs.', effects: { resilience: 2, composure: 2, popularity: -2 }, fatigue: 2, readiness: 12, reaction: 'professionalism' },
        { id: 'defeat-blame', title: 'Accuser le camp et l’arbitrage', detail: 'Détourner la pression sportive, au risque de fracturer l’équipe.', effects: { notoriety: 4, confidence: 1, discipline: -2 }, fatigue: 4, readiness: 4, reaction: 'trash-talk' },
      ],
    }
  }

  const variant = Math.abs(decisionIndex * 3 + Math.floor(decisionIndex / 10) * 7 + stageIndex * 5 + recentResults.length * 3) % 10
  if (variant === 0) {
    return {
      category: 'Lifestyle',
      title: 'Le coach principal reçoit une offre ailleurs',
      prompt: 'Votre progression attire aussi l’attention sur votre équipe. Il faut choisir entre stabilité, contrôle et expertise supplémentaire.',
      choices: [
        { id: 'team-raise', title: 'Revaloriser le coach', detail: `Dépenser ${formatMoney(financial.standardCost)} pour préserver la relation et la continuité du camp.`, effects: { discipline: 2, composure: 1 }, fatigue: -4, readiness: 10, money: -financial.standardCost, reaction: 'loyalty' },
        { id: 'team-specialist', title: 'Ajouter un spécialiste pour ce camp', detail: `Investir ${formatMoney(financial.premiumCost)} dans une expertise temporaire, avec une période d’adaptation.`, effects: { confidence: 1, discipline: 2 }, fatigue: 8, readiness: 7, money: -financial.premiumCost, reaction: 'ambition' },
        { id: 'team-selfmanage', title: 'Refuser la revalorisation pour ce camp', detail: 'Économiser, gagner en autonomie et assumer quelques semaines moins structurées.', effects: { confidence: 2, discipline: -2 }, fatigue: 12, readiness: 5, reaction: 'risk' },
      ],
    }
  }
  if (variant === 1) {
    return {
      category: 'Récupération',
      title: 'Une douleur apparaît avant qu’elle ne devienne une blessure',
      prompt: 'Le médecin ne vous interdit pas de vous entraîner, mais chaque option déplace le risque entre santé, argent et qualité du camp.',
      choices: [
        { id: 'medical-scan', title: 'Faire les examens complets', detail: `Payer ${formatMoney(financial.standardCost)} et alléger immédiatement la charge.`, effects: { resilience: 1, composure: 1 }, fatigue: -22, readiness: 5, money: -financial.standardCost, reaction: 'professionalism' },
        { id: 'medical-adapt', title: 'Adapter le camp avec le kiné', detail: `Dépenser ${formatMoney(financial.routineCost)} pour continuer sans travailler exactement les axes prévus.`, effects: { fightIq: 1 }, fatigue: -10, readiness: 9, money: -financial.routineCost },
        { id: 'medical-ignore', title: 'Ignorer l’alerte', detail: 'Conserver le rythme du camp, mais exposer le corps à une fatigue durable.', effects: { confidence: 2, resilience: -2 }, fatigue: 20, readiness: 14, reaction: 'ambition' },
      ],
    }
  }
  if (variant === 2) {
    return {
      category: 'Média',
      title: 'Un rival classé vous interpelle publiquement',
      prompt: 'Répondre peut accroître la notoriété et la pression médiatique. Si vous acceptez explicitement le défi et qu’aucun combat n’est déjà signé, la ligue en fera votre prochaine opposition.',
      choices: [
        { id: 'rival-escalate', title: 'Transformer l’échange en guerre personnelle', detail: 'Créer une forte attente publique et accepter officiellement ce rival comme prochaine opposition.', effects: { notoriety: 5, confidence: 2, composure: -1 }, fatigue: 7, readiness: 4, buzz: 8, rankedCallout: true, reaction: 'trash-talk' },
        { id: 'rival-technical', title: 'Répondre par une analyse technique', detail: 'Montrer son intelligence sans promettre un spectacle incontrôlable.', effects: { notoriety: 2, composure: 2, discipline: 1 }, fatigue: 1, readiness: 8, reaction: 'professionalism' },
        { id: 'rival-silence', title: 'Ne rien répondre', detail: 'Préserver le plan du camp, mais laisser le rival contrôler le récit.', effects: { discipline: 2, popularity: -2 }, fatigue: 0, readiness: 11 },
      ],
    }
  }
  if (variant === 3) return getLifestyleQuestion(getStarTier(stageIndex, notoriety, wealth), stageIndex)
  if (variant === 4) {
    return {
      category: 'Finance',
      title: 'Votre manager veut renégocier sa commission',
      prompt: 'Les revenus progressent, mais l’équipe qui gère la carrière devient plus coûteuse et exerce davantage d’influence.',
      choices: [
        { id: 'manager-premium', title: 'Accepter un accompagnement renforcé', detail: `Payer ${formatMoney(financial.standardCost)} pour déléguer les médias et les déplacements pendant ce camp.`, effects: { composure: 1, popularity: 2 }, fatigue: -5, readiness: 8, money: -financial.standardCost, reaction: 'ambition' },
        { id: 'manager-negotiate', title: 'Négocier un compromis', detail: `Verser ${formatMoney(financial.routineCost)} sans abandonner le contrôle de la carrière.`, effects: { composure: 1, discipline: 1 }, fatigue: 2, readiness: 7, money: -financial.routineCost, reaction: 'professionalism' },
        { id: 'manager-dismiss', title: 'Gérer seul ce cycle de négociation', detail: 'Économiser immédiatement, mais assumer seul les obligations de ce camp.', effects: { confidence: 2, popularity: -2 }, fatigue: 11, readiness: 4, reaction: 'risk' },
      ],
    }
  }
  if (variant === 5) {
    return {
      category: 'Lifestyle',
      title: 'Les proches demandent davantage de votre temps',
      prompt: 'Le camp absorbe la vie quotidienne. Cette décision changera autant l’équilibre personnel que la préparation sportive.',
      choices: [
        { id: 'family-week', title: 'Couper une semaine pour les proches', detail: 'Retrouver de la stabilité émotionnelle au prix d’un bloc de travail.', effects: { composure: 2, resilience: 1 }, fatigue: -18, readiness: 3, reaction: 'loyalty' },
        { id: 'family-support', title: 'Financer leur venue au camp', detail: `Dépenser ${formatMoney(financial.routineCost)} pour concilier présence familiale et entraînement.`, effects: { confidence: 1, composure: 1 }, fatigue: -6, readiness: 8, money: -financial.routineCost, reaction: 'loyalty' },
        { id: 'family-distance', title: 'Maintenir une coupure totale', detail: 'Protéger chaque séance, mais fragiliser l’équilibre hors de la cage.', effects: { discipline: 2, composure: -2 }, fatigue: 5, readiness: 12, reaction: 'ambition' },
      ],
    }
  }
  if (variant === 6) {
    return getMmaMediaEventQuestion({ decisionIndex, stageIndex, notoriety, eventHistory: (financialContext as CareerNarrativeContext | undefined)?.eventHistory ?? [] })
  }
  if (variant === 8) {
    return {
      category: 'Entraînement',
      title: 'Un partenaire historique quitte momentanément la salle',
      prompt: 'Son absence change les repères du camp. Il faut choisir entre fidélité, nouvel apport technique et stabilité du groupe.',
      choices: [
        { id: 'partner-follow', title: 'Le rejoindre pour quelques séances', detail: `Financer ${formatMoney(financial.routineCost)} de déplacements et conserver vos automatismes.`, effects: { confidence: 1, technique: 1 }, fatigue: 6, readiness: 8, money: -financial.routineCost, reaction: 'loyalty' },
        { id: 'partner-replace', title: 'Inviter un profil totalement différent', detail: `Payer ${formatMoney(financial.standardCost)} pour élargir le camp et accepter une opposition inconfortable.`, effects: { fightIq: 2, composure: 1 }, fatigue: 11, readiness: 9, money: -financial.standardCost, reaction: 'ambition' },
        { id: 'partner-group', title: 'Faire confiance au groupe actuel', detail: 'Préserver la cohésion et économiser, avec moins de variété technique.', effects: { discipline: 1, confidence: 1 }, fatigue: 3, readiness: 7, reaction: 'professionalism' },
      ],
    }
  }
  if (variant === 9) {
    return {
      category: 'Entraînement',
      title: 'Un camp extérieur devient accessible',
      prompt: 'Une salle étrangère propose deux semaines de travail. Le bénéfice sportif est réel, mais le voyage pèse sur le budget et la récupération.',
      choices: [
        { id: 'camp-abroad-full', title: 'Partir avec tout le staff', detail: `Dépenser ${formatMoney(financial.premiumCost)} pour conserver tous les repères du camp.`, effects: { fightIq: 2, technique: 1 }, fatigue: 8, readiness: 11, money: -financial.premiumCost, reaction: 'ambition' },
        { id: 'camp-abroad-solo', title: 'Voyager seul et s’adapter', detail: `Limiter le coût à ${formatMoney(financial.standardCost)}, au prix d’une charge mentale plus forte.`, effects: { resilience: 2, composure: 1 }, fatigue: 14, readiness: 8, money: -financial.standardCost, reaction: 'risk' },
        { id: 'camp-abroad-decline', title: 'Rester dans la salle habituelle', detail: 'Protéger le budget et la routine, sans acquérir cette expérience extérieure.', effects: { discipline: 2 }, fatigue: 2, readiness: 8, reaction: 'professionalism' },
      ],
    }
  }
  return {
    category: 'Finance',
    title: careerStats.sponsorshipIncome > 0 ? 'Un sponsor réclame davantage de visibilité' : 'Une petite marque propose son premier partenariat',
    prompt: 'L’argent peut améliorer le camp, mais chaque opération commerciale prend du temps et modifie l’image publique du combattant.',
    choices: [
      { id: 'brand-full', title: 'Accepter la campagne complète', detail: `Encaisser ${formatMoney(financial.commercialIncome)} avec plusieurs journées de tournage.`, effects: { notoriety: 3, popularity: 2 }, fatigue: 12, readiness: 3, money: financial.commercialIncome, sponsorship: financial.commercialIncome, reaction: 'showmanship' },
      { id: 'brand-light', title: 'Limiter le partenariat', detail: `Gagner ${formatMoney(roundFinancialAmount(financial.commercialIncome * .45))} en protégeant la majorité du camp.`, effects: { popularity: 1, discipline: 1 }, fatigue: 4, readiness: 7, money: roundFinancialAmount(financial.commercialIncome * .45), sponsorship: roundFinancialAmount(financial.commercialIncome * .45), reaction: 'professionalism' },
      { id: 'brand-refuse', title: 'Refuser toute publicité', detail: 'Conserver une préparation purement sportive et renoncer à ce revenu.', effects: { discipline: 1, popularity: -1 }, fatigue: 0, readiness: 11, reaction: 'ambition' },
    ],
  }
}

interface CareerNarrativeContext extends FinancialContext {
  age: number
  currentMonth: number
  currentCountryId: string
  currentRank: number | null
  coachTier: number
  teamName: string
  totalWins: number
  eventHistory: string[]
  categoryHistory: CampQuestion['category'][]
  activeInjury: FighterInjury | null
  mediaBuzz: number
  coachingArc: CoachingArc
  upcomingOpponentArchetype: OpponentArchetype | null
  fightCampPreparation: FightCampPreparation
  relocationOffersSeen: number
  relocationCount: number
  relocationCooldownUntil: number
  investmentVentures: InvestmentVenture[]
  firstTitleMonth: number | null
  utcTitleMonth: number | null
  underworldDeal: UnderworldDeal | null
  downfallArc: DownfallArc | null
  championCompanionSeen: boolean
  underworldOfferSeen: boolean
  utcYachtSeen: boolean
  utcYachtAttended: boolean
  utcPowderSeen: boolean
  isUtcChampion: boolean
}

function combineTraitEffects(...gains: Array<[TraitKey, number]>): Partial<TraitScores> {
  return gains.reduce<Partial<TraitScores>>((effects, [trait, gain]) => {
    effects[trait] = (effects[trait] ?? 0) + gain
    return effects
  }, {})
}

function getAffordableNemesisCampCost(target: number, cash: number, cashShare: number) {
  const cashCap = Math.floor(Math.max(0, cash) * cashShare / 10) * 10
  return cashCap < 50 ? 0 : Math.min(target, cashCap)
}

function getNemesisCampQuestion(
  history: FightHistoryEntry[],
  lastDefeatOpponent: OpponentProfile | null | undefined,
  traits: TraitScores,
  stageIndex: number,
  context: CareerNarrativeContext,
): CampQuestion | null {
  const nemesis = getConsecutiveNemesisLosses(history)
  if (!nemesis || !lastDefeatOpponent || context.eventHistory.includes(nemesis.eventKey)) return null
  if (lastDefeatOpponent.name.localeCompare(nemesis.opponentName, 'fr', { sensitivity: 'base' }) !== 0) return null

  const counter = getNemesisCounterProfile(lastDefeatOpponent.archetype)
  const weakestTrait = getWeakestSportingTrait(traits)
  const weaknessCamp = getWeaknessCampProfile(weakestTrait)
  const financial = getFinancialBenchmarks(stageIndex, context)
  const counterCost = getAffordableNemesisCampCost(financial.premiumCost, context.cash, .34)
  const weaknessCost = getAffordableNemesisCampCost(financial.standardCost, context.cash, .2)
  const strikingAlternative = counter.plan !== 'striking'
  const alternative = strikingAlternative
    ? { plan: 'striking' as const, destination: 'Phuket, Thaïlande', label: 'Muay-thaï intensif, volume et puissance debout', primary: 'technique' as TraitKey, secondary: 'athleticism' as TraitKey }
    : { plan: 'ground' as const, destination: 'Makhatchkala, Daghestan', label: 'Lutte en chaîne, pression et contrôle au sol', primary: 'wrestling' as TraitKey, secondary: 'grappling' as TraitKey }
  const alternativeCost = getAffordableNemesisCampCost(Math.round(financial.premiumCost * .85), context.cash, .3)
  const rematch = { opponent: lastDefeatOpponent, opponentRating: nemesis.opponentRating }
  const makePreparation = (plan: FightPlan, scoreBonus: number, finishChanceBonus: number, label: string, destination: string): NemesisPreparation => ({
    opponentName: nemesis.opponentName,
    plan,
    scoreBonus,
    finishChanceBonus,
    label,
    destination,
  })
  const priceLabel = (cost: number) => cost > 0 ? `${formatMoney(cost)} · ` : 'pris en charge par le club · '

  return {
    eventId: nemesis.eventKey,
    category: 'Entraînement',
    title: `Deux défaites contre ${nemesis.opponentName} : le camp de la dernière chance`,
    prompt: `${nemesis.opponentName}, profil ${lastDefeatOpponent.archetype.toLowerCase()}, vient de vous battre deux fois de suite. Le staff a isolé votre faiblesse principale et la zone où cet adversaire peut être cassé. Choisissez une préparation ciblée : la revanche sera votre prochain combat et le bonus tactique ne fonctionnera pleinement que contre lui, avec le plan annoncé.`,
    choices: [
      {
        id: 'nemesis-counter-camp',
        title: `${counter.destination} · exploiter sa faille`,
        detail: `${priceLabel(counterCost)}${counter.label}. Travaille aussi votre faiblesse actuelle. Prochaine revanche : +4 au plan ${fightPlanLabels[counter.plan]} et +6 points de chance de finition.`,
        effects: combineTraitEffects([counter.primary, 4], [counter.secondary, 3], [weakestTrait, 2], ['fightIq', 1]),
        fatigue: 20,
        readiness: 22,
        money: -counterCost,
        reaction: 'ambition',
        nemesisPreparation: makePreparation(counter.plan, 4, .06, counter.label, counter.destination),
        nemesisRematch: rematch,
      },
      {
        id: 'nemesis-weakness-camp',
        title: `${weaknessCamp.destination} · réparer votre point faible`,
        detail: `${priceLabel(weaknessCost)}${weaknessCamp.label}. Votre secteur le plus faible reçoit le gros du travail, avec un relais sur la faille adverse. Prochaine revanche : +3 au plan ${fightPlanLabels[weaknessCamp.plan]} et +5 points de chance de finition.`,
        effects: combineTraitEffects([weakestTrait, 5], [weaknessCamp.secondary, 3], [counter.primary, 2]),
        fatigue: 17,
        readiness: 20,
        money: -weaknessCost,
        reaction: 'professionalism',
        nemesisPreparation: makePreparation(weaknessCamp.plan, 3, .05, weaknessCamp.label, weaknessCamp.destination),
        nemesisRematch: rematch,
      },
      {
        id: 'nemesis-power-camp',
        title: `${alternative.destination} · construire une nouvelle arme`,
        detail: `${priceLabel(alternativeCost)}${alternative.label}. Le camp renforce également votre point faible pour éviter un profil à une seule dimension. Prochaine revanche : +4 au plan ${fightPlanLabels[alternative.plan]} et +6 points de chance de finition.`,
        effects: combineTraitEffects([alternative.primary, 4], [alternative.secondary, 3], [weakestTrait, 2]),
        fatigue: 22,
        readiness: 23,
        money: -alternativeCost,
        reaction: 'risk',
        nemesisPreparation: makePreparation(alternative.plan, 4, .06, alternative.label, alternative.destination),
        nemesisRematch: rematch,
      },
    ],
  }
}

function getChampionCompanionQuestion(): CampQuestion {
  return {
    eventId: 'champion-companion-night',
    category: 'Lifestyle',
    title: 'Un homme regarde votre compagne avec insistance en soirée…',
    prompt: 'Depuis votre premier titre, chaque sortie attire les regards. Un homme ne quitte pas votre compagne des yeux. Elle n’a rien demandé et reste parfaitement libre : la décision concerne seulement votre propre réaction.',
    choices: [
      { id: 'companion-keep-calm', title: 'Prendre sur vous', detail: 'Elle est belle, les regards existent et cela ne justifie aucune confrontation. Vous gardez votre calme et profitez de la soirée.', effects: { discipline: 2, composure: 2, notoriety: -1, popularity: -1 }, fatigue: -3, readiness: 8, reaction: 'professionalism' },
      { id: 'companion-confront', title: 'Aller le voir et le provoquer', detail: 'Vous cherchez l’explication devant toute la soirée. La tension va déboucher immédiatement sur une altercation jouée en trois rounds fictifs.', effects: { confidence: 2, notoriety: 4, discipline: -3 }, fatigue: 10, readiness: 2, reaction: 'trash-talk', narrativeAction: 'nightclub-fight' },
      { id: 'companion-show', title: 'Continuer à attirer toute l’attention', detail: 'Vous êtes trop occupé à faire le spectacle pour accorder la moindre attention à la situation.', effects: { notoriety: 3, popularity: 2, fightIq: -2, composure: -1 }, fatigue: 7, readiness: 4, reaction: 'showmanship', forcePersonalityBadge: 'Showman' },
    ],
  }
}

function getUnderworldFinanceQuestion(context: CareerNarrativeContext): CampQuestion {
  const advance = roundFinancialAmount(Math.max(25_000, Math.min(context.cash * .22, context.currentPurse * 1.5)))
  return {
    eventId: 'underworld-finance-offer',
    category: 'Finance',
    title: 'Un cercle d’affaires local veut « faciliter » votre expansion',
    prompt: 'Un intermédiaire très courtois propose du capital, des services de sécurité et des introductions sans jamais préciser l’origine des fonds. Le contrat contient des sociétés écrans et des clauses étonnamment vagues.',
    choices: [
      { id: 'underworld-refuse', title: 'Transmettre le dossier à votre avocat et refuser', detail: 'Vous renoncez à l’argent facile, protégez votre réputation et gardez une comptabilité irréprochable.', effects: { composure: 2, discipline: 2, notoriety: 1 }, fatigue: 1, readiness: 8, reaction: 'professionalism' },
      { id: 'underworld-sign', title: `Accepter leur avance de ${formatMoney(advance)}`, detail: 'La trésorerie augmente immédiatement, mais les conditions réelles apparaîtront plus tard et pourraient coûter bien davantage.', effects: { confidence: 2, discipline: -3 }, fatigue: 4, readiness: 5, money: advance, reaction: 'risk', narrativeAction: 'underworld-deal' },
      { id: 'underworld-distance', title: 'Décliner sans faire de bruit', detail: 'Vous ne signez rien, mais refusez aussi d’alerter qui que ce soit afin de préserver vos relations locales.', effects: { composure: 1, popularity: -1 }, fatigue: 0, readiness: 7, reaction: 'loyalty' },
    ],
  }
}

function getUtcChampionYachtQuestion(): CampQuestion {
  return {
    eventId: 'utc-champion-yacht-party',
    category: 'Lifestyle',
    title: 'Une soirée privée sur un yacht célèbre votre règne UTC',
    prompt: 'Un producteur influent réunit acteurs, artistes et sponsors au large de Miami. La soirée peut renforcer votre aura, mais elle tombe au milieu d’une période où votre entourage attend de vous une discipline de champion.',
    choices: [
      { id: 'utc-yacht-network', title: 'Y aller pour développer votre réseau', detail: 'Vous acceptez l’invitation, restez sociable et cherchez des partenaires sans promettre de rester raisonnable toute la nuit.', effects: { notoriety: 4, popularity: 3, discipline: -2 }, fatigue: 11, readiness: -5, reaction: 'showmanship', buzz: 7, narrativeAction: 'yacht-party' },
      { id: 'utc-yacht-controlled', title: 'Faire une apparition sobre et repartir tôt', detail: 'Vous profitez de l’exposition, saluez les invités importants puis quittez le yacht avec votre équipe.', effects: { notoriety: 2, discipline: 2, composure: 2 }, fatigue: 4, readiness: 4, reaction: 'professionalism', buzz: 3, narrativeAction: 'yacht-party' },
      { id: 'utc-yacht-decline', title: 'Refuser pour protéger le prochain camp', detail: 'Vous renoncez à une soirée très visible et conservez une routine irréprochable.', effects: { discipline: 3, popularity: -2 }, fatigue: -4, readiness: 10, reaction: 'ambition' },
    ],
  }
}

function getUtcYachtPowderQuestion(): CampQuestion {
  return {
    eventId: 'utc-yacht-powder',
    category: 'Événement spécial',
    title: 'Après la fête sur le yacht, un invité sort un sachet de poudre',
    prompt: 'Vous êtes champion UTC, au centre de la soirée. À l’écart des caméras, quelqu’un vous tend le sachet en affirmant que « tout le monde ici le fait ». Ce choix peut redéfinir la fin de votre carrière.',
    choices: [
      { id: 'powder-refuse', title: 'Refuser et quitter immédiatement la soirée', detail: 'Vous appelez votre chauffeur, prévenez votre équipe et protégez votre carrière comme votre santé.', effects: { discipline: 3, composure: 3, fightIq: 2, notoriety: -1 }, fatigue: -6, readiness: 12, reaction: 'professionalism' },
      { id: 'powder-accept', title: 'En prendre pour suivre le rythme de la soirée', detail: 'L’euphorie est immédiate. Les conséquences seront différées : dépenses, dépendance, sponsors perdus et scandale médiatique.', effects: { confidence: 3, discipline: -8, composure: -7, resilience: -4 }, fatigue: 24, readiness: -18, reaction: 'risk', forcePersonalityBadge: 'Descente aux enfers', narrativeAction: 'downfall' },
      { id: 'powder-cover', title: 'Refuser, mais couvrir discrètement l’invité', detail: 'Vous ne consommez rien, mais acceptez que votre image puisse être associée à la scène si une vidéo apparaît.', effects: { notoriety: 2, discipline: -2, composure: -1 }, fatigue: 5, readiness: 4, reaction: 'loyalty', buzz: -5 },
    ],
  }
}

function getLongTermInvestmentQuestion(stageIndex: number, decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const previousOffers = context.eventHistory.filter((eventId) => eventId.startsWith('venture-offer-')).length
  const venturePoolSize = stageIndex >= 6 && context.notoriety >= 72 ? 7 : stageIndex >= 5 && context.notoriety >= 60 ? 6 : 5
  const activeVentureKeys = new Set((context.investmentVentures ?? []).map((activeVenture) => activeVenture.key))
  let venture = getInvestmentVentureTemplate(previousOffers, stageIndex, context.notoriety)
  for (let offset = 1; offset < venturePoolSize && activeVentureKeys.has(venture.key); offset += 1) {
    venture = getInvestmentVentureTemplate(previousOffers + offset, stageIndex, context.notoriety)
  }
  const financial = getFinancialBenchmarks(stageIndex, context)
  const budget = roundFinancialAmount(Math.max(100, Math.min(context.cash * .62, financial.ambitiousInvestment)))
  const minorityBudget = roundFinancialAmount(Math.max(50, Math.min(context.cash * .26, budget * .45)))
  const saferVenture: InvestmentVentureTemplate = {
    ...venture,
    title: `Participation minoritaire · ${venture.title}`,
    successChance: Math.min(.9, venture.successChance + .12),
    successMultiplier: 1 + (venture.successMultiplier - 1) * .55,
    failureMultiplier: Math.min(.9, venture.failureMultiplier + .2),
  }
  return {
    eventId: `venture-offer-${venture.key}-${Math.floor(decisionIndex / 4)}`,
    category: 'Finance',
    title: venture.title,
    prompt: `Une opportunité à risque ${venture.risk} se présente. Le capital restera immobilisé ${venture.durationMonths} mois, puis le résultat économique sera révélé : bénéfice réel ou perte réelle.`,
    choices: [
      { id: `venture-full-${venture.key}-${decisionIndex}`, title: `Investir ${formatMoney(budget)}`, detail: `${Math.round(venture.successChance * 100)} % de réussite estimée · valeur en cas de succès : environ ${formatMoney(budget * venture.successMultiplier)} · en cas d’échec : environ ${formatMoney(budget * venture.failureMultiplier)}.`, effects: { confidence: 2, composure: 1 }, fatigue: 3, readiness: 5, money: -budget, investment: budget, investmentVenture: venture, asset: venture.title, reaction: 'risk' },
      { id: `venture-minority-${venture.key}-${decisionIndex}`, title: `Prendre une part minoritaire à ${formatMoney(minorityBudget)}`, detail: `${Math.round(saferVenture.successChance * 100)} % de réussite estimée, avec gains et pertes amortis.`, effects: { discipline: 2, composure: 1 }, fatigue: 1, readiness: 6, money: -minorityBudget, investment: minorityBudget, investmentVenture: saferVenture, asset: saferVenture.title, reaction: 'professionalism' },
      { id: `venture-decline-${venture.key}-${decisionIndex}`, title: 'Garder le capital disponible', detail: 'Aucun rendement possible, mais aucune perte et toute la trésorerie reste disponible pour le prochain camp.', effects: { composure: 2, discipline: 1 }, fatigue: -2, readiness: 8, reaction: 'professionalism' },
    ],
  }
}

function getAdaptiveFinanceQuestion(stageIndex: number, decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const tier = context.wealth >= 5_000_000 ? 4 : context.wealth >= 500_000 ? 3 : context.wealth >= 50_000 ? 2 : context.wealth >= 5_000 ? 1 : 0
  const financial = getFinancialBenchmarks(stageIndex, context)
  const safeBudget = financial.safeInvestment
  const ambitiousBudget = financial.ambitiousInvestment
  const variant = context.eventHistory.filter((eventId) => eventId.startsWith('finance-')).length % 3

  if (variant === 0 && context.investmentVentures.length >= 2) {
    const protectionCost = roundFinancialAmount(Math.max(250, Math.min(context.cash * .035, financial.standardCost)))
    const auditIncome = roundFinancialAmount(Math.max(200, Math.min(financial.commercialIncome * .45, context.currentPurse * .2)))
    return {
      eventId: `finance-protection-${Math.floor(decisionIndex / 8)}`,
      category: 'Finance',
      title: 'Le patrimoine grandit plus vite que sa protection',
      prompt: 'Deux projets immobilisent déjà du capital. Le conseiller déconseille un troisième pari et demande de choisir entre sécurisation, liquidité et revenu commercial ponctuel.',
      choices: [
        { id: `finance-protect-${decisionIndex}`, title: 'Sécuriser les contrats et les actifs', detail: `Consacrer ${formatMoney(protectionCost)} à un avocat fiscaliste, des assurances et un audit des clauses.`, effects: { composure: 1, discipline: 2 }, fatigue: 1, readiness: 6, money: -protectionCost, reaction: 'professionalism' },
        { id: `finance-liquid-${decisionIndex}`, title: 'Conserver une réserve totalement liquide', detail: 'Ne rien immobiliser de plus afin de pouvoir financer une blessure, un camp premium ou une négociation difficile.', effects: { composure: 2, discipline: 1 }, fatigue: -2, readiness: 8, reaction: 'professionalism' },
        { id: `finance-audit-sponsor-${decisionIndex}`, title: 'Accepter une opération commerciale courte', detail: `Encaisser ${formatMoney(auditIncome)} pour une journée de promotion, au prix d’une récupération écourtée.`, effects: { notoriety: 1, popularity: 2 }, fatigue: 8, readiness: 3, money: auditIncome, sponsorship: auditIncome, reaction: 'showmanship' },
      ],
    }
  }

  if (variant === 0) {
    const safeAsset = tier >= 3 ? 'Portefeuille immobilier diversifié' : tier >= 2 ? 'Premier appartement locatif' : tier >= 1 ? 'Épargne indicielle' : 'Fonds de sécurité'
    const ambitiousAsset = tier >= 4 ? 'Fonds d’investissement sportif' : tier >= 3 ? 'Centre de récupération haut de gamme' : tier >= 2 ? 'Salle MMA partenaire' : tier >= 1 ? 'Part dans un commerce local' : 'Micro-investissement local'
    return {
      eventId: `finance-investment-${tier}-${Math.floor(decisionIndex / 8)}`,
      category: 'Finance',
      title: 'Le conseiller propose d’investir une partie des revenus de combat',
      prompt: `La trésorerie disponible atteint ${formatMoney(context.cash)}. Le montant investi doit rester cohérent avec les revenus déjà encaissés et les besoins du prochain camp.`,
      choices: [
        { id: `adaptive-invest-safe-${decisionIndex}`, title: `Construire : ${safeAsset}`, detail: `Placer ${formatMoney(safeBudget)} dans un actif prudent et liquide.`, effects: { discipline: 2, composure: 1 }, fatigue: 0, readiness: 5, money: -safeBudget, investment: safeBudget, asset: safeAsset, reaction: 'professionalism' },
        { id: `adaptive-invest-bold-${decisionIndex}`, title: `Entreprendre : ${ambitiousAsset}`, detail: `Engager ${formatMoney(ambitiousBudget)} dans un projet plus visible, mais plus exigeant.`, effects: { notoriety: tier + 1, popularity: 2, confidence: 1 }, fatigue: 9, readiness: 3, money: -ambitiousBudget, investment: ambitiousBudget, asset: ambitiousAsset, reaction: 'risk' },
        { id: `adaptive-invest-cash-${decisionIndex}`, title: 'Conserver une réserve de combat', detail: 'Garder la trésorerie disponible pour les soins, les voyages et une future négociation.', effects: { composure: 2, discipline: 1, popularity: -1 }, fatigue: -2, readiness: 7, reaction: 'professionalism' },
      ],
    }
  }

  if (variant === 1) {
    const comfortAsset = tier >= 4 ? 'Résidence internationale' : tier >= 3 ? 'Maison familiale' : tier >= 2 ? 'Appartement principal' : tier >= 1 ? 'Voiture fiable' : 'Scooter pour rejoindre le gym'
    const performanceAsset = tier >= 3 ? 'Salle privée à domicile' : tier >= 2 ? 'Espace personnel de récupération' : tier >= 1 ? 'Matériel complet de récupération' : 'Équipement de camp neuf'
    return {
      eventId: `finance-purchase-${tier}-${Math.floor(decisionIndex / 8)}`,
      category: 'Finance',
      title: 'Un achat important devient enfin envisageable',
      prompt: 'Le combattant peut améliorer son quotidien, investir directement dans ses performances ou attendre une rémunération plus importante lors d’un prochain combat.',
      choices: [
        { id: `purchase-comfort-${decisionIndex}`, title: `Acheter : ${comfortAsset}`, detail: `Consacrer ${formatMoney(ambitiousBudget)} à un confort personnel visible et durable${tier >= 2 ? ', dont une partie restera dans le patrimoine' : ''}.`, effects: { confidence: 2, composure: 2, notoriety: tier >= 2 ? 2 : 0 }, fatigue: -7, readiness: 5, money: -ambitiousBudget, investment: tier >= 2 ? Math.round(ambitiousBudget * .75) : undefined, asset: comfortAsset, lifestyle: 1, reaction: 'luxury' },
        { id: `purchase-performance-${decisionIndex}`, title: `Acheter : ${performanceAsset}`, detail: `Dépenser ${formatMoney(safeBudget)} pour améliorer le quotidien sportif.`, effects: { resilience: 1, discipline: 1 }, fatigue: -12, readiness: 11, money: -safeBudget, asset: performanceAsset, reaction: 'ambition' },
        { id: `purchase-wait-${decisionIndex}`, title: 'Reporter tout achat important', detail: 'Préserver la trésorerie et éviter qu’un train de vie trop rapide ne fragilise la carrière.', effects: { discipline: 2, composure: 1, popularity: -1 }, fatigue: 0, readiness: 7, reaction: 'professionalism' },
      ],
    }
  }

  const partnershipIncome = financial.commercialIncome
  return {
    eventId: `finance-business-${tier}-${Math.floor(decisionIndex / 8)}`,
    category: 'Finance',
    title: 'Une entreprise veut associer son développement à votre image',
    prompt: 'Le partenariat peut apporter un revenu immédiat ou des parts dans le projet. Vous pouvez aussi le refuser pour protéger le camp.',
    choices: [
      { id: `business-cash-${decisionIndex}`, title: 'Prendre le cachet garanti', detail: `Encaisser ${formatMoney(partnershipIncome)} immédiatement contre plusieurs apparitions.`, effects: { notoriety: 2, popularity: 2 }, fatigue: 10, readiness: 3, money: partnershipIncome, sponsorship: partnershipIncome, reaction: 'showmanship' },
      { id: `business-equity-${decisionIndex}`, title: 'Négocier des parts plutôt qu’un gros cachet', detail: `Recevoir ${formatMoney(Math.round(partnershipIncome * .35))} et placer la même valeur dans le projet.`, effects: { composure: 1, discipline: 2 }, fatigue: 6, readiness: 5, money: Math.round(partnershipIncome * .35), investment: Math.round(partnershipIncome * .35), asset: 'Participation dans une entreprise partenaire', reaction: 'ambition' },
      { id: `business-refuse-${decisionIndex}`, title: 'Refuser et rester concentré sur le sport', detail: 'Renoncer à cette accélération financière pour préserver chaque semaine du camp.', effects: { discipline: 2, popularity: -1 }, fatigue: -2, readiness: 11, reaction: 'professionalism' },
    ],
  }
}

function getAdaptiveLifestyleQuestion(stageIndex: number, decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const financial = getFinancialBenchmarks(stageIndex, context)
  const personalCost = financial.routineCost
  const variant = context.eventHistory.filter((eventId) => eventId.startsWith('personal-')).length % 3
  if (variant === 1) return {
    ...getLifestyleQuestion(getStarTier(stageIndex, 0, context.wealth), stageIndex),
    eventId: `personal-star-${Math.floor(decisionIndex / 8)}`,
  }
  if (variant === 2) {
    return {
      eventId: `personal-entourage-${Math.floor(decisionIndex / 8)}`,
      category: 'Lifestyle',
      title: 'L’entourage grandit avec les victoires',
      prompt: 'De nouvelles personnes veulent profiter de l’ascension. Le combattant doit choisir celles qui peuvent réellement entrer dans son quotidien.',
      choices: [
        { id: `entourage-family-${decisionIndex}`, title: 'Donner une place officielle à un proche fiable', detail: `Prévoir ${formatMoney(personalCost)} pour l’intégrer aux déplacements sans perdre le contrôle du camp.`, effects: { composure: 2, resilience: 1 }, fatigue: -6, readiness: 7, money: -personalCost, personalMilestone: 'Un proche rejoint officiellement le projet', reaction: 'loyalty' },
        { id: `entourage-professional-${decisionIndex}`, title: 'Professionnaliser totalement l’entourage', detail: `Dépenser ${formatMoney(personalCost * 2)} pour séparer famille, amis et responsabilités professionnelles.`, effects: { discipline: 2, composure: 1 }, fatigue: -9, readiness: 10, money: -personalCost * 2, personalMilestone: 'Entourage professionnalisé', reaction: 'professionalism' },
        { id: `entourage-open-${decisionIndex}`, title: 'Laisser tout le monde profiter de l’ascension', detail: 'Créer une ambiance forte, mais accepter les distractions, les dépenses et les tensions futures.', effects: { popularity: 3, confidence: 2, discipline: -2 }, fatigue: 13, readiness: 3, reaction: 'showmanship' },
      ],
    }
  }
  return {
    eventId: `personal-balance-${Math.floor(decisionIndex / 8)}`,
    category: 'Lifestyle',
    title: 'La carrière commence à transformer la vie personnelle',
    prompt: 'Les proches demandent du temps et le combattant doit décider quelle place préserver en dehors du MMA.',
    choices: [
      { id: `personal-family-${decisionIndex}`, title: 'Bloquer du temps pour les proches', detail: 'Accepter un léger retard de préparation pour protéger un équilibre émotionnel durable.', effects: { composure: 3, resilience: 1 }, fatigue: -18, readiness: 3, personalMilestone: 'Équilibre familial protégé', reaction: 'loyalty' },
      { id: `personal-bring-${decisionIndex}`, title: 'Faire venir les proches pendant le camp', detail: `Dépenser ${formatMoney(personalCost)} pour concilier le camp et la vie personnelle.`, effects: { confidence: 2, composure: 1 }, fatigue: -7, readiness: 8, money: -personalCost, personalMilestone: 'Les proches suivent certains camps', reaction: 'loyalty' },
      { id: `personal-sacrifice-${decisionIndex}`, title: 'Mettre la vie personnelle en pause', detail: 'Maximiser la préparation en assumant une solitude et une pression plus importantes.', effects: { discipline: 2, confidence: 1, composure: -2 }, fatigue: 8, readiness: 13, reaction: 'ambition' },
    ],
  }
}

function getPureLuxurySpendingQuestion(stageIndex: number, decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const offerIndex = context.eventHistory.filter((eventId) => eventId.startsWith('luxury-spend-')).length
  const variant = offerIndex % 6
  const specs = [
    { key: 'villa', title: 'Une villa de prestige est disponible pour tout l’été', spend: 'Louer la villa et y installer l’entourage', detail: 'Loyer, sécurité, personnel et réceptions : cette dépense ne crée aucun patrimoine.', share: .22, purse: 2.4, minimum: 45_000, notoriety: 5, popularity: 3, fatigue: 5, readiness: 4 },
    { key: 'yacht', title: 'Un courtier propose un yacht pour célébrer la série de victoires', spend: 'Privatiser le yacht pendant une semaine', detail: 'Une fête très visible et totalement consommée, sans valeur récupérable après le séjour.', share: .17, purse: 1.8, minimum: 30_000, notoriety: 6, popularity: 4, fatigue: 12, readiness: 1 },
    { key: 'supercar', title: 'Une supercar en série limitée arrive chez le concessionnaire', spend: 'Prendre la supercar en leasing prestige', detail: 'Premier loyer, assurance et personnalisation : un symbole public, pas un investissement.', share: .14, purse: 1.35, minimum: 25_000, notoriety: 5, popularity: 3, fatigue: 2, readiness: 5 },
    { key: 'watch', title: 'Une maison horlogère ouvre son salon privé', spend: 'Commander une montre de haute horlogerie', detail: 'Le modèle est personnalisé et difficile à revendre : la somme est considérée comme consommée.', share: .09, purse: .8, minimum: 12_000, notoriety: 3, popularity: 2, fatigue: 0, readiness: 6 },
    { key: 'partner-gift', title: 'Votre femme ou partenaire a supporté chaque camp difficile', spend: 'Offrir un cadeau exceptionnel', detail: 'Un geste personnel très coûteux qui renforce le couple, sans retour financier.', share: .12, purse: 1.1, minimum: 18_000, notoriety: 1, popularity: 2, fatigue: -9, readiness: 7 },
    { key: 'nightclub', title: 'Une victoire appelle une nuit entière en club privé', spend: 'Prendre la table la plus chère et inviter tout le vestiaire', detail: 'Une addition à cinq chiffres, un souvenir spectaculaire et un prochain entraînement sacrifié.', share: .08, purse: .65, minimum: 10_000, notoriety: 5, popularity: 4, fatigue: 20, readiness: -5 },
  ][variant]
  const cost = Math.max(1_000, getLuxuryExpenseAmount(context.cash, context.currentPurse, specs.share, specs.purse, specs.minimum))
  const measuredCost = Math.max(500, Math.round(cost * .28))
  return {
    eventId: `luxury-spend-${specs.key}-${Math.floor(decisionIndex / 4)}`,
    category: 'Lifestyle',
    title: specs.title,
    prompt: `La trésorerie atteint ${formatMoney(context.cash)}. Le combattant doit choisir entre profiter pleinement de sa réussite, célébrer avec mesure ou préserver le patrimoine accumulé grâce aux combats.`,
    choices: [
      { id: `luxury-spend-full-${specs.key}-${decisionIndex}`, title: specs.spend, detail: `${specs.detail} Coût définitif : ${formatMoney(cost)}.`, effects: { notoriety: specs.notoriety, popularity: specs.popularity, confidence: 2, discipline: -2 }, fatigue: specs.fatigue, readiness: specs.readiness, money: -cost, pureLuxuryExpense: true, lifestyle: 1, reaction: 'luxury' },
      { id: `luxury-spend-measured-${specs.key}-${decisionIndex}`, title: 'Célébrer sans perdre le contrôle', detail: `Prévoir ${formatMoney(measuredCost)} pour une version plus mesurée : moins d’exposition, mais une trésorerie protégée.`, effects: { popularity: 1, composure: 1 }, fatigue: Math.max(-3, Math.round(specs.fatigue * .3)), readiness: Math.max(3, specs.readiness + 2), money: -measuredCost, pureLuxuryExpense: true, reaction: 'showmanship' },
      { id: `luxury-spend-refuse-${specs.key}-${decisionIndex}`, title: 'Refuser et protéger la fortune', detail: 'Aucune dépense et aucune retombée médiatique immédiate. Le combattant conserve ses moyens pour le sport et l’après-carrière.', effects: { discipline: 2, composure: 2, popularity: -1 }, fatigue: -3, readiness: 9, reaction: 'professionalism' },
    ],
  }
}

const eliteTrainingDestinations = [
  { countryId: 'usa', city: 'Miami', team: 'Apex Forge MMA', focus: 'complete' as const },
  { countryId: 'thailand', city: 'Phuket', team: 'Siam Elite Combat', focus: 'striking' as const },
  { countryId: 'russia', city: 'Makhatchkala', team: 'Mountain Chain Wrestling', focus: 'wrestling' as const },
  { countryId: 'brazil', city: 'Rio de Janeiro', team: 'Carioca Ground Lab', focus: 'ground' as const },
  { countryId: 'netherlands', city: 'Rotterdam', team: 'North Sea Strike Team', focus: 'striking' as const },
  { countryId: 'france', city: 'Paris', team: 'Institut Atlas MMA', focus: 'complete' as const },
]

function hasRecentEventFamily(eventHistory: string[], family: string, eventWindow: number) {
  return eventHistory.slice(-eventWindow).some((eventId) => eventId.startsWith(family))
}

function getUtcCareerBaseQuestion(decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const financial = getFinancialBenchmarks(6, context)

  if (context.currentCountryId !== 'usa' && shouldOfferCareerRelocation(context.relocationCount, context.currentMonth, context.relocationCooldownUntil)) {
    const remainingRelocations = MAX_RELOCATIONS_PER_CAREER - context.relocationCount
    const relocationCost = roundFinancialAmount(Math.max(1_500, financial.premiumCost, context.currentPurse * .65) * getCareerRelocationCostMultiplier(context.relocationCount))
    const relocationReserve = getCareerRelocationReserve(context.currentPurse, financial.standardCost)
    const relocationMinimumCash = relocationCost + relocationReserve
    const relocationAffordable = canAffordCareerRelocation(context.cash, relocationCost, relocationReserve)
    return {
      eventId: `utc-base-usa-offer-${Math.floor(decisionIndex / 8)}`,
      category: 'Événement spécial',
      title: 'Une structure américaine propose de devenir votre base UTC',
      prompt: `Une expatriation reste disponible dans votre parcours (${remainingRelocations} changement${remainingRelocations > 1 ? 's' : ''} de pays possible${remainingRelocations > 1 ? 's' : ''}). Il faut financer le départ et conserver une réserve équivalente à deux camps (${formatMoney(relocationReserve)}).${relocationAffordable ? '' : ' Votre trésorerie ne couvre pas encore cette sécurité.'}`,
      choices: [
        { id: `utc-base-miami-${decisionIndex}`, title: 'Installer définitivement le camp à Miami', detail: `Rejoindre Apex Forge MMA pour ${formatMoney(relocationCost)}, en gardant ${formatMoney(relocationReserve)} de sécurité.`, effects: { fightIq: 2, notoriety: 3, confidence: 1 }, fatigue: 9, readiness: 8, money: -relocationCost, minimumCash: relocationMinimumCash, teamName: 'Apex Forge MMA', teamFocus: 'complete', relocateCountryId: 'usa', relocateCity: 'Miami', personalMilestone: 'Base UTC installée à Miami', reaction: 'ambition' },
        { id: `utc-base-camp-${decisionIndex}`, title: 'Faire seulement un camp aux États-Unis', detail: `Dépenser ${formatMoney(Math.round(relocationCost * .45))} pour profiter du réseau américain sans abandonner la base actuelle.`, effects: { fightIq: 2, notoriety: 1 }, fatigue: 7, readiness: 10, money: -Math.round(relocationCost * .45), reaction: 'professionalism' },
        { id: `utc-base-stay-${decisionIndex}`, title: `Conserver ${context.teamName} comme base`, detail: 'Refuser ce déménagement et faire venir ponctuellement les spécialistes nécessaires. Une nouvelle expatriation pourra être proposée plus tard.', effects: { composure: 2, discipline: 1 }, fatigue: -2, readiness: 9, reaction: 'loyalty' },
      ],
    }
  }

  const cycle = Math.floor(decisionIndex / 8)
  const specialistCost = roundFinancialAmount(Math.max(financial.standardCost, Math.min(context.cash * .08, context.currentPurse * .22)))
  if (cycle % 2 === 0) return {
    eventId: `utc-base-stability-${cycle}`,
    category: 'Entraînement',
    title: 'Votre base d’entraînement doit maintenant résister au calendrier UTC',
    prompt: `Le combattant évolue désormais au plus haut niveau. Il ne s’agit plus de changer de pays, mais de rendre ${context.teamName} assez stable pour enchaîner les camps internationaux.`,
    choices: [
      { id: `utc-base-staff-${decisionIndex}`, title: 'Faire venir les spécialistes dans votre salle', detail: `Investir ${formatMoney(specialistCost)} dans des intervenants temporaires sans imposer un nouveau déménagement au combattant.`, effects: { fightIq: 2, defense: 1 }, fatigue: 4, readiness: 10, money: -specialistCost, reaction: 'professionalism' },
      { id: `utc-base-core-${decisionIndex}`, title: 'Resserrer le groupe autour du coach principal', detail: 'Privilégier les automatismes et la confiance plutôt que les nouveaux noms.', effects: { composure: 2, discipline: 1 }, fatigue: -4, readiness: 9, reaction: 'loyalty' },
      { id: `utc-base-stars-${decisionIndex}`, title: 'Inviter des partenaires classés pour un camp fermé', detail: 'Augmenter fortement l’intensité sans bouleverser le lieu de vie.', effects: { technique: 1, grappling: 1, confidence: 1 }, fatigue: 12, readiness: 8, reaction: 'risk' },
    ],
  }

  return {
    eventId: `utc-base-leadership-${cycle}`,
    category: 'Événement spécial',
    title: 'L’équipe veut bâtir son programme d’élite autour de vous',
    prompt: 'Votre présence attire désormais les prospects et les partenaires de haut niveau. La décision porte sur votre rôle dans la salle, pas sur un nouveau déménagement.',
    choices: [
      { id: `utc-base-captain-${decisionIndex}`, title: 'Devenir le capitaine sportif de l’équipe', detail: 'Partager davantage la préparation avec les autres combattants, au prix d’une charge mentale supérieure.', effects: { fightIq: 2, popularity: 2, composure: 1 }, fatigue: 7, readiness: 5, reaction: 'loyalty' },
      { id: `utc-base-private-${decisionIndex}`, title: 'Garder un camp totalement privé', detail: 'Protéger chaque détail tactique et maximiser la concentration individuelle.', effects: { discipline: 2, confidence: 1, popularity: -1 }, fatigue: 1, readiness: 11, reaction: 'professionalism' },
      { id: `utc-base-open-${decisionIndex}`, title: 'Ouvrir quelques séances aux médias', detail: 'Faire connaître l’équipe et accepter une préparation moins confidentielle.', effects: { notoriety: 3, popularity: 2, fightIq: -1 }, fatigue: 5, readiness: 4, buzz: 5, reaction: 'showmanship' },
    ],
  }
}

const injuryProfiles: Array<Omit<FighterInjury, 'id' | 'diagnosedMonth' | 'recoveryUntil' | 'status'>> = [
  { name: 'Entorse de la cheville', bodyPart: 'cheville', severity: 'minor', trainingPenalty: 7, fightPenalty: 3 },
  { name: 'Contusion aux côtes', bodyPart: 'côtes', severity: 'minor', trainingPenalty: 8, fightPenalty: 4 },
  { name: 'Arcade profondément ouverte', bodyPart: 'arcade', severity: 'moderate', trainingPenalty: 11, fightPenalty: 6 },
  { name: 'Fracture de la main', bodyPart: 'main', severity: 'moderate', trainingPenalty: 14, fightPenalty: 8 },
  { name: 'Lésion de l’épaule', bodyPart: 'épaule', severity: 'severe', trainingPenalty: 18, fightPenalty: 11 },
  { name: 'Déchirure ligamentaire du genou', bodyPart: 'genou', severity: 'severe', trainingPenalty: 22, fightPenalty: 14 },
]

function createCareerInjury(month: number, seed: number, source: 'camp' | 'fight'): FighterInjury {
  const severityRoll = seededIndex(seed, month + 311, 100)
  const minorLimit = source === 'fight' ? 45 : 55
  const moderateLimit = source === 'fight' ? 85 : 90
  const severityOffset = severityRoll < minorLimit ? 0 : severityRoll < moderateLimit ? 2 : 4
  const profile = injuryProfiles[severityOffset + seededIndex(seed, month + 313, 2)]
  const baseRecovery = profile.severity === 'severe' ? 8 : profile.severity === 'moderate' ? 4 : 2
  return {
    ...profile,
    id: `injury-${profile.bodyPart}-${month}-${seededIndex(seed, month + 317, 9999)}`,
    diagnosedMonth: month,
    recoveryUntil: month + baseRecovery,
    status: 'pending',
  }
}

function getInjuryQuestion(context: CareerNarrativeContext): CampQuestion {
  const injury = context.activeInjury!
  const financial = getFinancialBenchmarks(Math.max(0, Math.min(8, Math.floor(context.currentPurse / 25_000) + 2)), context)
  const specialistCost = roundFinancialAmount(Math.max(financial.standardCost, Math.min(context.cash * .22, context.currentPurse * .18)))
  const severityLabel = injury.severity === 'severe' ? 'sérieuse' : injury.severity === 'moderate' ? 'significative' : 'légère'
  return {
    eventId: `${injury.id}-diagnosis`,
    category: 'Récupération',
    title: `${injury.name} : le diagnostic tombe`,
    prompt: `La blessure est ${severityLabel}. Elle réduit la qualité du camp et peut peser sur le combat si elle est mal soignée. Le calendrier n’attendra que si vous assumez le report.`,
    choices: [
      { id: `${injury.id}-full-care`, title: 'Suivre le protocole médical complet', detail: `Payer ${formatMoney(specialistCost)}, reporter le combat si nécessaire et revenir sans pénalité durable.`, effects: { resilience: 1, composure: 1 }, fatigue: -24, readiness: -8, money: -specialistCost, injuryTreatment: 'full-care', reaction: 'professionalism' },
      { id: `${injury.id}-managed`, title: 'Adapter le camp avec le kiné', detail: `Payer ${formatMoney(Math.round(specialistCost * .45))}. La récupération est plus courte, mais une pénalité modérée subsiste jusque-là.`, effects: { fightIq: 1 }, fatigue: -12, readiness: -3, money: -Math.round(specialistCost * .45), injuryTreatment: 'managed' },
      { id: `${injury.id}-ignore`, title: 'Cacher la blessure et continuer', detail: 'Aucun report immédiat. La préparation avance, mais la pénalité de combat et le risque de rechute augmentent fortement.', effects: { confidence: 2, resilience: -2 }, fatigue: 17, readiness: 8, injuryTreatment: 'ignore', reaction: 'risk' },
    ],
  }
}

function getCoachingArcQuestion(decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const arc = context.coachingArc
  const protegeNames = ['Ilyes Moreno', 'Marek Silva', 'Noah Bekov', 'Lina Duarte']
  const protege = arc.protegeName ?? protegeNames[seededIndex(decisionIndex, context.totalWins + 401, protegeNames.length)]
  const financial = getFinancialBenchmarks(5, context)

  if (arc.status === 'not-started') return {
    eventId: 'coach-legacy-offer',
    category: 'Lifestyle',
    title: 'Un jeune talent demande à apprendre à vos côtés',
    prompt: `À ${context.age} ans, votre expérience vaut autant que certains entraînements. ${protege} veut être accompagné pendant sa première saison amateur. Accepter prendra du temps sur votre propre carrière.`,
    choices: [
      { id: 'coach-legacy-start', title: `Prendre ${protege} sous son aile`, detail: 'Commencer un véritable parcours de transmission, avec une charge mentale et du temps de salle supplémentaires.', effects: { discipline: 1, popularity: 2, composure: 1 }, fatigue: 8, readiness: 3, coachingAction: 'start', protegeName: protege, personalMilestone: `Mentor de ${protege}`, reaction: 'loyalty' },
      { id: 'coach-legacy-advice', title: 'Donner quelques conseils sans devenir coach', detail: 'Aider ponctuellement sans ouvrir un nouvel arc de carrière.', effects: { composure: 1, popularity: 1 }, fatigue: 2, readiness: 6, coachingAction: 'decline', reaction: 'professionalism' },
      { id: 'coach-legacy-decline', title: 'Rester entièrement centré sur sa carrière', detail: 'Protéger les derniers camps et assumer de ne pas transmettre maintenant.', effects: { discipline: 2, popularity: -1 }, fatigue: -2, readiness: 10, coachingAction: 'decline', reaction: 'ambition' },
    ],
  }

  if (arc.step <= 1) return {
    eventId: 'coach-legacy-philosophy',
    category: 'Événement spécial',
    title: 'Quelle école laisserez-vous derrière vous ?',
    prompt: `${protege} progresse, mais reproduit déjà vos habitudes. Il faut choisir la philosophie que vous voulez réellement transmettre.`,
    choices: [
      { id: 'coach-philosophy-technique', title: 'L’exigence technique avant tout', detail: 'Décomposer chaque geste, au prix de séances longues et parfois froides.', effects: { technique: 1, fightIq: 2 }, fatigue: 9, readiness: 4, coachingAction: 'technical', reaction: 'ambition' },
      { id: 'coach-philosophy-mental', title: 'Former d’abord la personne', detail: 'Travailler le sang-froid, le respect et la capacité à encaisser les revers.', effects: { composure: 2, resilience: 1, popularity: 1 }, fatigue: 5, readiness: 5, coachingAction: 'mental', reaction: 'loyalty' },
      { id: 'coach-philosophy-complete', title: 'Bâtir un combattant complet', detail: 'Partager votre lecture globale du MMA, avec un peu moins de temps pour votre propre spécialité.', effects: { fightIq: 2, defense: 1 }, fatigue: 7, readiness: 3, coachingAction: 'complete', reaction: 'professionalism' },
    ],
  }

  if (arc.step === 2) return {
    eventId: 'coach-legacy-corner',
    category: 'Lifestyle',
    title: `${protege} vous veut dans son coin pour son premier combat`,
    prompt: 'La date tombe au milieu de votre propre camp. Être présent peut créer un lien fondateur, mais retire une journée clé à votre préparation.',
    choices: [
      { id: 'coach-corner-go', title: 'Être dans son coin', detail: 'Assumer pleinement le rôle de coach et vivre le combat depuis l’autre côté de la cage.', effects: { composure: 3, popularity: 2 }, fatigue: 7, readiness: -2, coachingAction: 'corner', personalMilestone: `Premier combat dans le coin de ${protege}`, reaction: 'loyalty' },
      { id: 'coach-corner-video', title: 'Préparer le plan puis déléguer le coin', detail: 'Rester impliqué sans sacrifier totalement votre camp.', effects: { composure: 1, discipline: 1 }, fatigue: 3, readiness: 6, coachingAction: 'corner', reaction: 'professionalism' },
      { id: 'coach-corner-self', title: 'Prioriser votre propre combat', detail: 'Préserver votre performance, mais décevoir le jeune combattant au moment le plus important.', effects: { confidence: 1, popularity: -2 }, fatigue: -2, readiness: 11, coachingAction: 'finish', reaction: 'ambition' },
    ],
  }

  return {
    eventId: 'coach-legacy-academy',
    category: 'Événement spécial',
    title: 'Votre équipe propose d’ouvrir une académie à votre nom',
    prompt: 'Ce projet peut prolonger votre héritage après la cage. Il demande du capital, du temps et une identité sportive claire.',
    choices: [
      { id: 'coach-academy-open', title: 'Ouvrir une véritable académie', detail: `Investir ${formatMoney(financial.ambitiousInvestment)} et préparer activement l’après-carrière.`, effects: { notoriety: 3, popularity: 3, fightIq: 1 }, fatigue: 9, readiness: 2, money: -financial.ambitiousInvestment, investment: financial.ambitiousInvestment, asset: 'Académie MMA du combattant', coachingAction: 'academy', personalMilestone: 'Fondateur d’une académie MMA', reaction: 'ambition' },
      { id: 'coach-academy-program', title: 'Créer seulement une filière pour les jeunes', detail: `Investir ${formatMoney(financial.safeInvestment)} dans un programme au sein de l’équipe actuelle.`, effects: { popularity: 2, composure: 2 }, fatigue: 5, readiness: 5, money: -financial.safeInvestment, investment: financial.safeInvestment, coachingAction: 'finish', personalMilestone: 'Programme de formation pour jeunes combattants', reaction: 'loyalty' },
      { id: 'coach-academy-later', title: 'Reporter le projet après la retraite', detail: 'Conserver les moyens financiers et sportifs pour les derniers combats.', effects: { discipline: 2 }, fatigue: 0, readiness: 10, coachingAction: 'finish', reaction: 'professionalism' },
    ],
  }
}

function getLateCareerNarrativeQuestion(decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const used = context.eventHistory.filter((eventId) => eventId.startsWith('veteran-'))
  let variant = seededIndex(decisionIndex + context.age * 17, context.totalWins + 509, 10)
  for (let attempts = 0; attempts < 10; attempts += 1) {
    if (!used.slice(-7).some((eventId) => eventId.startsWith(`veteran-${variant}-`))) break
    variant = (variant + 1) % 10
  }
  const eventId = `veteran-${variant}-${Math.floor(decisionIndex / 6)}`
  const rivalRank = context.currentRank ? Math.max(1, context.currentRank - 2) : 12

  const events: CampQuestion[] = [
    {
      eventId, category: 'Média', title: 'Une grande chaîne prépare un portrait sans filtre',
      prompt: 'Le journaliste veut parler de vos défaites, de l’argent et des tensions passées. Le montage peut humaniser votre parcours ou créer un bad buzz durable.',
      choices: [
        { id: `${eventId}-open`, title: 'Tout raconter avec franchise', detail: 'Créer un lien puissant avec le public, mais laisser sortir des confidences difficiles à contrôler.', effects: { popularity: 4, notoriety: 3, composure: -1 }, fatigue: 5, readiness: 3, buzz: 8, reaction: 'showmanship' },
        { id: `${eventId}-control`, title: 'Imposer un entretien très cadré', detail: 'Protéger l’équipe et l’image, avec un contenu moins viral.', effects: { composure: 2, notoriety: 1 }, fatigue: 2, readiness: 7, buzz: 2, reaction: 'professionalism' },
        { id: `${eventId}-attack`, title: 'Régler publiquement de vieux comptes', detail: 'Déclencher un énorme pic d’attention, au risque de perdre sponsors et confiance du staff.', effects: { notoriety: 6, confidence: 2, popularity: -2 }, fatigue: 8, readiness: 1, buzz: -12, reaction: 'trash-talk' },
      ],
    },
    {
      eventId, category: 'Média', title: 'La conférence de presse bascule dans la provocation',
      prompt: `Un combattant classé nº ${rivalRank} affirme que vous choisissez vos adversaires et réclame votre place. Accepter son défi peut réellement en faire votre prochaine opposition.`,
      choices: [
        { id: `${eventId}-accept`, title: 'Accepter le défi face aux caméras', detail: 'Créer une rivalité forte et demander officiellement ce combat, avec toute la pression que cela implique.', effects: { notoriety: 5, confidence: 2 }, fatigue: 6, readiness: 4, buzz: 9, rankedCallout: true, reaction: 'trash-talk' },
        { id: `${eventId}-technical`, title: 'Démonter son style sans l’insulter', detail: 'Répondre avec précision et laisser le promoteur décider.', effects: { discipline: 1, composure: 2, notoriety: 2 }, fatigue: 2, readiness: 7, buzz: 3, reaction: 'professionalism' },
        { id: `${eventId}-walk`, title: 'Quitter la scène sans répondre', detail: 'Préserver le camp, mais alimenter les accusations de fuite.', effects: { discipline: 2, popularity: -2 }, fatigue: -1, readiness: 10, buzz: -5 },
      ],
    },
    {
      eventId, category: 'Événement spécial', title: 'Une séquence d’entraînement devient virale',
      prompt: 'Une combinaison spectaculaire filmée au téléphone circule partout. Le public adore, mais l’adversaire obtient aussi des informations sur votre camp.',
      choices: [
        { id: `${eventId}-amplify`, title: 'Publier la séquence complète', detail: 'Maximiser le buzz et accepter de révéler une arme tactique.', effects: { notoriety: 5, popularity: 4, fightIq: -1 }, fatigue: 2, readiness: -3, buzz: 11, reaction: 'showmanship' },
        { id: `${eventId}-tease`, title: 'Diffuser seulement un extrait trompeur', detail: 'Entretenir la curiosité tout en brouillant le gameplan.', effects: { notoriety: 2, fightIq: 2 }, fatigue: 3, readiness: 6, buzz: 5, reaction: 'risk' },
        { id: `${eventId}-remove`, title: 'Faire supprimer la vidéo', detail: 'Protéger le secret sportif, mais frustrer les fans.', effects: { discipline: 2, popularity: -2 }, fatigue: 0, readiness: 10, buzz: -2, reaction: 'professionalism' },
      ],
    },
    {
      eventId, category: 'Lifestyle', title: 'La vie de famille supporte de moins en moins les camps',
      prompt: 'Les absences, les blessures et les voyages pèsent davantage. La réponse changera la qualité de vos dernières saisons.',
      choices: [
        { id: `${eventId}-pause`, title: 'Réduire les apparitions et protéger les proches', detail: 'Perdre un peu de visibilité pour retrouver un équilibre durable.', effects: { composure: 3, popularity: -2, resilience: 1 }, fatigue: -16, readiness: 4, buzz: -2, reaction: 'loyalty' },
        { id: `${eventId}-integrate`, title: 'Faire voyager les proches avec la team', detail: 'Concilier les deux mondes au prix d’une logistique plus lourde.', effects: { confidence: 2, composure: 1 }, fatigue: -6, readiness: 6, reaction: 'loyalty' },
        { id: `${eventId}-sacrifice`, title: 'Demander encore une dernière saison totale', detail: 'Maximiser le sport et assumer une tension personnelle réelle.', effects: { discipline: 2, composure: -2 }, fatigue: 8, readiness: 12, reaction: 'ambition' },
      ],
    },
    {
      eventId, category: 'Média', title: 'Un podcast mondial vous propose trois heures en direct',
      prompt: 'Le format long peut transformer votre image, mais aucune phrase maladroite ne pourra être coupée au montage.',
      choices: [
        { id: `${eventId}-story`, title: 'Raconter les coulisses de la carrière', detail: 'Construire une image authentique avec un risque modéré de polémique.', effects: { popularity: 4, notoriety: 3 }, fatigue: 4, readiness: 4, buzz: 7, reaction: 'showmanship' },
        { id: `${eventId}-expert`, title: 'Parler uniquement de technique', detail: 'Renforcer la crédibilité et préparer une possible reconversion médiatique.', effects: { discipline: 2, notoriety: 2, composure: 1 }, fatigue: 3, readiness: 6, buzz: 3, reaction: 'professionalism' },
        { id: `${eventId}-hot`, title: 'Donner des avis tranchés sur toute la division', detail: 'Faire exploser les extraits viraux, avec un fort risque de bad buzz et de nouveaux ennemis.', effects: { notoriety: 6, popularity: -1 }, fatigue: 6, readiness: 2, buzz: -9, reaction: 'trash-talk' },
      ],
    },
    {
      eventId, category: 'Événement spécial', title: 'La commission renforce les contrôles médicaux',
      prompt: 'Votre longévité attire l’attention. Vous pouvez publier vos résultats, protéger votre vie privée ou attaquer la commission.',
      choices: [
        { id: `${eventId}-transparent`, title: 'Rendre le dossier médical transparent', detail: 'Gagner en crédibilité, au risque de révéler des fragilités aux adversaires.', effects: { popularity: 3, composure: 1 }, fatigue: 1, readiness: 5, buzz: 5, reaction: 'professionalism' },
        { id: `${eventId}-private`, title: 'Coopérer sans communiquer', detail: 'Respecter le processus et protéger les informations sportives.', effects: { discipline: 2 }, fatigue: 2, readiness: 7, reaction: 'professionalism' },
        { id: `${eventId}-war`, title: 'Dénoncer publiquement un traitement injuste', detail: 'Mobiliser une partie du public, avec un risque réglementaire et commercial.', effects: { notoriety: 4, confidence: 1 }, fatigue: 7, readiness: 2, buzz: -7, reaction: 'trash-talk' },
      ],
    },
    {
      eventId, category: 'Lifestyle', title: 'Votre ancien quartier veut organiser un gala à votre nom',
      prompt: 'L’événement ne rapporte presque rien, mais il peut ancrer votre héritage local et inspirer une nouvelle génération.',
      choices: [
        { id: `${eventId}-lead`, title: 'Porter personnellement le gala', detail: 'Consacrer du temps à la communauté et renforcer une popularité profonde.', effects: { popularity: 4, composure: 2 }, fatigue: 7, readiness: 2, buzz: 5, reaction: 'loyalty' },
        { id: `${eventId}-appear`, title: 'Faire une apparition courte', detail: 'Soutenir le projet tout en protégeant le camp.', effects: { popularity: 2 }, fatigue: 3, readiness: 6, buzz: 2, reaction: 'professionalism' },
        { id: `${eventId}-decline`, title: 'Refuser à cause du calendrier', detail: 'Préserver la performance, mais donner l’image d’un champion devenu distant.', effects: { discipline: 2, popularity: -3 }, fatigue: -1, readiness: 10, buzz: -4, reaction: 'ambition' },
      ],
    },
    {
      eventId, category: 'Média', title: 'Une rumeur de retraite enflamme les réseaux',
      prompt: 'Un proche aurait affirmé que votre prochain combat sera le dernier. Clarifier la situation influence le promoteur, les fans et vos adversaires.',
      choices: [
        { id: `${eventId}-deny`, title: 'Démentir fermement', detail: 'Rassurer le promoteur, mais vous enfermer publiquement dans la poursuite de carrière.', effects: { confidence: 2, notoriety: 2 }, fatigue: 3, readiness: 7, buzz: 4, reaction: 'ambition' },
        { id: `${eventId}-mystery`, title: 'Entretenir volontairement le mystère', detail: 'Créer de l’attention et de la pression autour de chaque apparition.', effects: { notoriety: 4, popularity: 2 }, fatigue: 4, readiness: 4, buzz: 8, reaction: 'showmanship' },
        { id: `${eventId}-truth`, title: 'Admettre que la réflexion existe', detail: 'Rester honnête et apaisé, au risque d’être perçu comme moins dangereux.', effects: { composure: 3, confidence: -1 }, fatigue: -5, readiness: 6, buzz: 1, reaction: 'professionalism' },
      ],
    },
    {
      eventId, category: 'Événement spécial', title: 'La ligue propose un rôle de consultant TV',
      prompt: 'Analyser les combats renforce votre image d’expert, mais vous oblige à commenter publiquement des combattants que vous pourriez encore affronter.',
      choices: [
        { id: `${eventId}-accept`, title: 'Devenir consultant régulier', detail: 'Construire l’après-carrière et exposer vos analyses à toute la division.', effects: { fightIq: 2, notoriety: 3, popularity: 2 }, fatigue: 6, readiness: 3, buzz: 5, reaction: 'professionalism' },
        { id: `${eventId}-guest`, title: 'Accepter seulement les grandes soirées', detail: 'Gagner en crédibilité sans transformer votre emploi du temps.', effects: { fightIq: 1, notoriety: 1 }, fatigue: 2, readiness: 7, buzz: 2, reaction: 'professionalism' },
        { id: `${eventId}-refuse`, title: 'Refuser tant que la carrière continue', detail: 'Rester adversaire avant de devenir commentateur.', effects: { discipline: 2, confidence: 1 }, fatigue: 0, readiness: 10, reaction: 'ambition' },
      ],
    },
    {
      eventId, category: 'Lifestyle', title: 'Le vestiaire vous considère désormais comme un leader',
      prompt: 'Une dispute entre deux jeunes combattants menace la cohésion de l’équipe. Votre intervention aura du poids, mais vous demandera du temps et de l’énergie.',
      choices: [
        { id: `${eventId}-mediate`, title: 'Réunir les deux combattants et trancher', detail: 'Assumer l’autorité du vétéran et apaiser directement le conflit.', effects: { composure: 3, popularity: 2 }, fatigue: 5, readiness: 4, reaction: 'loyalty' },
        { id: `${eventId}-coach`, title: 'Laisser le coach gérer', detail: 'Respecter les rôles et conserver votre énergie.', effects: { discipline: 2 }, fatigue: 0, readiness: 8, reaction: 'professionalism' },
        { id: `${eventId}-side`, title: 'Prendre publiquement parti', detail: 'Renforcer une alliance, mais fracturer durablement le vestiaire.', effects: { confidence: 2, popularity: -2 }, fatigue: 7, readiness: 3, buzz: -5, reaction: 'risk' },
      ],
    },
  ]
  return events[variant]
}

function getCareerOpportunityQuestion(stageIndex: number, styleId: string, decisionIndex: number, context: CareerNarrativeContext): CampQuestion {
  const cycle = Math.floor(decisionIndex / 8)
  const financial = getFinancialBenchmarks(stageIndex, context)
  const coachCost = roundFinancialAmount(Math.max(financial.premiumCost, Math.min(context.cash * .24, context.currentPurse * .75)))
  const relocationCost = roundFinancialAmount(Math.max(1_500, financial.premiumCost, context.currentPurse * .75) * getCareerRelocationCostMultiplier(context.relocationCount))
  const cheaperRelocationCost = roundFinancialAmount(relocationCost * .8)
  const relocationReserve = getCareerRelocationReserve(context.currentPurse, financial.standardCost)
  const relocationAvailable = shouldOfferCareerRelocation(context.relocationCount, context.currentMonth, context.relocationCooldownUntil)
  const opportunityType = cycle % 3
  const nextCoachTier = Math.min(3, context.coachTier + 1)
  const coachEventId = `coach-premium-tier-${nextCoachTier}`
  const coachCooldownActive = hasRecentEventFamily(context.eventHistory, 'coach-premium-', 10)
  if (context.coachTier < 0) {
    return {
      eventId: `coach-recovery-${Math.floor(decisionIndex / 4)}`,
      category: 'Événement spécial',
      title: 'Le camp doit retrouver un coach principal',
      prompt: 'Depuis le départ du coach de star, aucun bonus de coaching ne soutient la progression. Un entraîneur du circuit accepte de reconstruire le projet.',
      choices: [
        { id: `coach-recovery-hire-${decisionIndex}`, title: 'Engager le coach du circuit', detail: 'Retrouver le socle +10 sur toutes les disciplines et une direction claire pour les prochains camps.', effects: { discipline: 1, composure: 1 }, fatigue: 2, readiness: 8, coachTier: 0, coachName: 'Coach du circuit', reaction: 'professionalism' },
        { id: `coach-recovery-alone-${decisionIndex}`, title: 'Continuer sans coach', detail: 'Conserver son autonomie, mais rester sans aucun bonus de progression lié au coaching.', effects: { confidence: 1, discipline: -1 }, fatigue: 7, readiness: 4, reaction: 'risk' },
      ],
    }
  }
  if (canOfferMmaCoachTier(context.coachTier, stageIndex) && context.totalWins >= 3 + context.coachTier * 4 && !context.eventHistory.includes(coachEventId) && !coachCooldownActive) {
    const coachNames = styleId === 'striking-school'
      ? ['Elena Varga', 'Ramon Kehl', 'Sato Kwon']
      : styleId === 'ground-school'
        ? ['Dario Mendes', 'Aslan Bekov', 'Caio Nascimento']
        : ['Malik Brenner', 'Nora Petrovic', 'Elias Grant']
    const coach = coachNames[nextCoachTier - 1]
    const nextTier = nextCoachTier
    return {
      eventId: coachEventId,
      category: 'Événement spécial',
      title: `${coach}, coach premium, veut diriger la prochaine étape`,
      prompt: 'Les dernières victoires ont attiré un entraîneur reconnu. Son réseau et sa méthode peuvent accélérer la progression, mais son arrivée bouleversera la hiérarchie du camp.',
      choices: [
        { id: `coach-hire-${nextTier}`, title: `Engager ${coach} comme coach principal`, detail: `Payer ${formatMoney(coachCost)} et lui confier la direction sportive. ${getMmaCoachBonusSummary(nextTier)}${nextTier === 3 ? ' ; ce coach de star partira après trois défaites consécutives.' : '.'}`, effects: { fightIq: 2, discipline: 1, composure: 1 }, fatigue: 4, readiness: 10, money: -coachCost, coachTier: nextTier, coachName: coach, teamName: context.teamName, reaction: 'ambition' },
        { id: `coach-loyal-${nextTier}`, title: 'Rester fidèle au coach historique', detail: 'Préserver la confiance et la continuité, au prix d’une progression moins accélérée.', effects: { composure: 2, discipline: 1 }, fatigue: -2, readiness: 8, reaction: 'loyalty' },
      ],
    }
  }

  if (stageIndex >= 6 && context.currentRank !== null && (context.currentCountryId !== 'usa' || !relocationAvailable)) {
    return getUtcCareerBaseQuestion(decisionIndex, context)
  }

  if (!relocationAvailable) {
    return getLongTermInvestmentQuestion(stageIndex, decisionIndex, context)
  }

  const availableDestinations = eliteTrainingDestinations.filter((destination) => destination.countryId !== context.currentCountryId)
  const first = availableDestinations[cycle % availableDestinations.length]
  const second = availableDestinations[(cycle + 2) % availableDestinations.length]
  const teamOffersSeen = context.eventHistory.filter((eventId) => eventId.startsWith('team-offer-')).length
  if (opportunityType === 1 && teamOffersSeen < 3) {
    return {
      eventId: `team-offer-${first.team}-${cycle}`,
      category: 'Événement spécial',
      title: `${first.team} propose de rejoindre sa team`,
      prompt: `La structure de ${first.city} a suivi les derniers combats. Elle offre un environnement ${first.focus === 'complete' ? 'MMA complet' : first.focus}, mais exige de quitter les repères actuels.`,
      choices: [
        { id: `team-join-${cycle}`, title: `Rejoindre définitivement ${first.team}`, detail: `S’installer à ${first.city} pour ${formatMoney(relocationCost)} tout en conservant ${formatMoney(relocationReserve)} pour deux camps.`, effects: getMmaDestinationEffects(first.focus), fatigue: 9, readiness: 9, money: -relocationCost, minimumCash: relocationCost + relocationReserve, teamName: first.team, teamFocus: first.focus, relocateCountryId: first.countryId, relocateCity: first.city, personalMilestone: `Nouvelle vie à ${first.city}`, reaction: 'ambition' },
        { id: `team-camp-${cycle}`, title: 'Faire seulement un camp d’essai', detail: `Dépenser ${formatMoney(Math.round(relocationCost * .5))} pour six semaines sans quitter définitivement la team actuelle.`, effects: { fightIq: 2, resilience: 1 }, fatigue: 11, readiness: 10, money: -Math.round(relocationCost * .5), reaction: 'risk' },
        { id: `team-stay-${cycle}`, title: `Rester avec ${context.teamName}`, detail: 'Préserver les automatismes, la loyauté et la stabilité financière.', effects: { composure: 2, discipline: 1 }, fatigue: -3, readiness: 8, reaction: 'loyalty' },
      ],
    }
  }

  return {
    eventId: `expatriation-${first.countryId}-${second.countryId}-${cycle}`,
    category: 'Lifestyle',
    title: 'Deux pays proposent une nouvelle base pour faire décoller la carrière',
    prompt: 'S’expatrier modifie le réseau d’entraîneurs, les futures organisations accessibles, le coût de la vie et l’identité publique du combattant.',
    choices: [
      { id: `expatriate-first-${cycle}`, title: `S’installer à ${first.city}`, detail: `Rejoindre ${first.team} pour ${formatMoney(relocationCost)} et garder ${formatMoney(relocationReserve)} pour deux camps.`, effects: { ...getMmaDestinationEffects(first.focus), notoriety: 2 }, fatigue: 12, readiness: 8, money: -relocationCost, minimumCash: relocationCost + relocationReserve, teamName: first.team, teamFocus: first.focus, relocateCountryId: first.countryId, relocateCity: first.city, personalMilestone: `Expatriation à ${first.city}`, reaction: 'risk' },
      { id: `expatriate-second-${cycle}`, title: `Choisir ${second.city}`, detail: `S’engager avec ${second.team} pour ${formatMoney(cheaperRelocationCost)} et garder ${formatMoney(relocationReserve)} de réserve.`, effects: { ...getMmaDestinationEffects(second.focus), confidence: 1 }, fatigue: 10, readiness: 9, money: -cheaperRelocationCost, minimumCash: cheaperRelocationCost + relocationReserve, teamName: second.team, teamFocus: second.focus, relocateCountryId: second.countryId, relocateCity: second.city, personalMilestone: `Expatriation à ${second.city}`, reaction: 'ambition' },
      { id: `expatriate-refuse-${cycle}`, title: 'Refuser l’expatriation', detail: 'Conserver sa base, son entourage et ses repères, même si le réseau international progressera plus lentement.', effects: { composure: 2, popularity: -1 }, fatigue: -4, readiness: 8, reaction: 'loyalty' },
    ],
  }
}

function getAntiWrestlerCampQuestion(decisionIndex: number): CampQuestion {
  return {
    eventId: `anti-wrestler-gameplan-${decisionIndex}`,
    category: 'Entraînement',
    title: 'Le prochain adversaire impose un plan anti-lutte',
    prompt: 'Le lutteur cherchera vos hanches dès que vos appuis se figeront. Le staff ne peut approfondir qu’une réponse avant le combat.',
    choices: [
      {
        id: `anti-wrestler-tdd-${decisionIndex}`,
        title: 'Maîtriser la défense de lutte',
        detail: 'Sprawl, underhooks, sortie de cage et relevé technique : réduire fortement le danger de chaque entrée adverse.',
        effects: { defense: 2, grappling: 1, fightIq: 1 },
        fatigue: 19,
        readiness: 15,
        tacticalPreparation: { takedownDefense: 5, opponentPlanChosen: true },
        reaction: 'professionalism',
      },
      {
        id: `anti-wrestler-lowkick-${decisionIndex}`,
        title: 'Construire un piège aux low kicks',
        detail: 'Masquer les kicks derrière les poings, sortir de l’axe et détruire progressivement l’appui de sa jambe avant.',
        effects: { technique: 2, fightIq: 1 },
        fatigue: 17,
        readiness: 14,
        tacticalPreparation: { lowKickGameplan: 5, opponentPlanChosen: true },
        reaction: 'professionalism',
      },
      {
        id: `anti-wrestler-identity-${decisionIndex}`,
        title: 'Imposer votre identité habituelle',
        detail: 'Renforcer votre arme principale, mais accepter de conserver une vraie vulnérabilité aux changements de niveau.',
        effects: { confidence: 2, technique: 1, grappling: 1 },
        fatigue: 15,
        readiness: 13,
        tacticalPreparation: { takedownDefense: 1, lowKickGameplan: 1, opponentPlanChosen: true },
        reaction: 'ambition',
      },
    ],
  }
}

export function isStreetCareerBackground(background: Background): boolean {
  return background.adolescence.id === 'rebel'
    && background.entourage.id === 'neighborhood-circle'
    && background.amateurStart.id === 'neighborhood-club'
}

export type StreetAuditionApproach = 'instinct' | 'prepare' | 'entourage'

export function getStreetAuditionOpponentRating(overall: number, approach: StreetAuditionApproach): number {
  const adjustment = approach === 'prepare' ? 4 : approach === 'entourage' ? 5 : 6
  const minimum = approach === 'prepare' ? 58 : approach === 'entourage' ? 59 : 60
  return clamp(Math.round(overall + adjustment), minimum, 62)
}

export function getStreetProbationOpponentRating(overall: number, completedFights: number): number {
  const progression = completedFights <= 0 ? 3 : 5
  return clamp(Math.round(overall + progression), completedFights <= 0 ? 58 : 60, completedFights <= 0 ? 61 : 63)
}

export function getEarlyCareerMatchmakingRating(
  rawRating: number,
  stageIndex: number,
  overall: number,
  amateurFights: number,
  styleId = 'mma-school',
) {
  if (stageIndex < 0 || stageIndex > 2) return rawRating
  const expectedOverall = [55, 60, 65][stageIndex]
  const levelAdjustment = clamp(Math.round(overall - expectedOverall), -3, 3)
  const debutProtection = amateurFights === 0 && overall <= expectedOverall ? 1 : 0
  const styleAdjustment = styleId === 'striking-school' ? 2 : styleId === 'ground-school' ? -1 : 0
  return clamp(rawRating + 2 + levelAdjustment + styleAdjustment - debutProtection, 46, 69)
}

export function getStreetOriginQuestion(progress: CareerProgress, city: string): CampQuestion {
  const streetFights = (progress.streetRecord?.wins ?? 0) + (progress.streetRecord?.losses ?? 0)
  if (streetFights >= 3 && !(progress.eventHistory ?? []).includes('street-mandatory-recovery')) {
    return {
      eventId: 'street-mandatory-recovery',
      category: 'Récupération',
      title: 'Le corps présente la facture',
      prompt: 'Trois combats sans arbitre ont laissé des traces. Avant toute audition dans une vraie cage, le club impose une remise à niveau physique et médicale. Cette étape ne peut pas être évitée.',
      choices: [
        { id: 'street-recovery-medical', title: 'Passer un bilan médical complet', detail: 'Soigner les traumatismes, retrouver du souffle et repartir sur une base saine.', effects: { resilience: 1, composure: 1 }, fatigue: -38, readiness: 22, reaction: 'professionalism' },
        { id: 'street-recovery-technical', title: 'Transformer la pause en apprentissage technique', detail: 'Supprimer les échanges violents et travailler uniquement les règles, la défense et les déplacements de cage.', effects: { fightIq: 2, defense: 2 }, fatigue: -30, readiness: 25, reaction: 'ambition' },
        { id: 'street-recovery-team', title: 'Récupérer avec le petit club', detail: 'Rester entouré par les proches tout en laissant le corps absorber les derniers combats.', effects: { composure: 2, confidence: 1 }, fatigue: -34, readiness: 20, reaction: 'loyalty' },
      ],
    }
  }
  if (streetFights >= 3) {
    return {
      eventId: 'street-agent-scout',
      category: 'Événement spécial',
      title: 'L’homme au fond de la foule',
      prompt: 'Un agent curieux des combats de rue vous a repéré lors de votre dernier combat. Il aimerait vous voir à l’œuvre dans une vraie cage. Une audition privée est organisée face à un jeune combattant formé sur le circuit amateur.',
      choices: [
        { id: 'street-agent-instinct', title: 'Accepter immédiatement', detail: 'Compter sur l’instinct et la dureté acquis dans la rue.', effects: { confidence: 2, notoriety: 2 }, fatigue: 5, readiness: 5, reaction: 'risk', narrativeAction: 'street-audition' },
        { id: 'street-agent-prepare', title: 'Demander six semaines de préparation', detail: 'Apprendre les règles, la défense de lutte et le contrôle de la cage avant l’audition.', effects: { fightIq: 2, grappling: 2, defense: 1 }, fatigue: 12, readiness: 18, reaction: 'professionalism', narrativeAction: 'street-audition' },
        { id: 'street-agent-entourage', title: 'Associer le petit club à l’opportunité', detail: 'Accepter, mais exiger que le coach du quartier soit dans votre coin.', effects: { popularity: 2, composure: 1 }, fatigue: 7, readiness: 10, reaction: 'loyalty', narrativeAction: 'street-audition' },
      ],
    }
  }

  const locations = [`un parking souterrain de ${city}`, `un terrain grillagé de ${city}`, `l’arrière-cour d’un entrepôt de ${city}`]
  return {
    eventId: `street-origin-fight-${streetFights + 1}`,
    category: 'Événement spécial',
    title: streetFights === 0 ? 'Le premier cercle' : streetFights === 1 ? 'La vidéo traverse le quartier' : 'Le combat qui attire les regards',
    prompt: `Pas de licence, pas d’arbitre et aucun palmarès officiel. Dans ${locations[streetFights]}, les téléphones forment un cercle. Ce combat sanglant peut faire exploser votre notoriété, mais votre corps paiera chaque erreur.`,
    choices: [
      { id: `street-origin-pressure-${streetFights + 1}`, title: 'Imposer une pression brutale', detail: 'Ne jamais reculer et gagner le respect de la foule au prix de nombreux échanges.', effects: { resilience: 2, confidence: 1 }, fatigue: 15, readiness: 5, reaction: 'trash-talk', narrativeAction: 'street-origin-fight' },
      { id: `street-origin-smart-${streetFights + 1}`, title: 'Combattre avec lucidité', detail: 'Le faire rater, protéger votre visage et frapper au moment juste.', effects: { fightIq: 2, defense: 2 }, fatigue: 9, readiness: 10, reaction: 'professionalism', narrativeAction: 'street-origin-fight' },
      { id: `street-origin-viral-${streetFights + 1}`, title: 'Chercher le KO viral', detail: 'Miser sur un geste spectaculaire qui peut propulser ou ridiculiser votre nom.', effects: { confidence: 2, notoriety: 1 }, fatigue: 18, readiness: 3, reaction: 'risk', buzz: 6, narrativeAction: 'street-origin-fight' },
    ],
  }
}

export function getStreetReturnCashPrize(stageIndex: number, currentPurse: number): number {
  const minimums = [12_000, 15_000, 20_000, 40_000, 120_000, 400_000, 1_500_000, 4_000_000, 7_500_000]
  return roundFinancialAmount(Math.max(minimums[Math.min(stageIndex, minimums.length - 1)], currentPurse * 5))
}

function getStreetReturnQuestion(stageIndex: number, currentPurse: number): CampQuestion {
  const cashPrize = getStreetReturnCashPrize(stageIndex, currentPurse)
  return {
    eventId: 'street-midcareer-return',
    category: 'Finance',
    title: 'La rue veut récupérer son champion',
    prompt: `Un organisateur de vos anciens combats revient avec ${formatMoney(cashPrize)} en espèces. Il veut vous voir combattre une dernière fois, sans diffusion officielle ni accord de votre organisation. À votre niveau actuel, ce cashprize est exceptionnel ; si la ligue l’apprend, elle peut rompre votre contrat.`,
    choices: [
      { id: 'street-return-discreet', title: `Accepter les ${formatMoney(cashPrize)} à huis clos`, detail: 'Combattre proprement et limiter les témoins. Le risque de fuite existe malgré tout.', effects: { notoriety: 4, composure: 1 }, fatigue: 12, readiness: 3, reaction: 'risk', narrativeAction: 'street-return-fight', streetCashPrize: cashPrize, contractKickRisk: .32, personalMilestone: 'A accepté de revenir combattre clandestinement malgré son contrat professionnel' },
      { id: 'street-return-viral', title: 'Autoriser une diffusion pirate', detail: 'Viser un énorme buzz et assumer un risque très élevé d’exclusion de la ligue.', effects: { notoriety: 8, popularity: 4, discipline: -3 }, fatigue: 18, readiness: 1, reaction: 'trash-talk', buzz: 12, narrativeAction: 'street-return-fight', streetCashPrize: cashPrize, contractKickRisk: .62, personalMilestone: 'A transformé son retour clandestin dans la rue en phénomène viral' },
      { id: 'street-return-refuse', title: 'Refuser et prévenir votre agent', detail: 'Protéger le contrat officiel, l’équipe et la suite sportive en abandonnant la mallette.', effects: { discipline: 3, composure: 2, notoriety: -1 }, fatigue: -3, readiness: 10, reaction: 'professionalism', personalMilestone: 'A refusé une fortune clandestine pour protéger sa carrière officielle' },
    ],
  }
}

const signatureArchetypeIds = ['model-student', 'obsessive', 'observer', 'natural-leader', 'balanced-life'] as const
type SignatureArchetypeId = typeof signatureArchetypeIds[number]

export function getArchetypeSignatureQuestion(adolescenceId: string, stageIndex: number, currentPurse: number): CampQuestion | null {
  if (!signatureArchetypeIds.includes(adolescenceId as SignatureArchetypeId)) return null
  const appearanceFee = roundFinancialAmount(Math.max(1_500, Math.min(currentPurse * .45, 120_000)))

  if (adolescenceId === 'model-student') {
    return {
      eventId: 'archetype-signature-model-student',
      category: 'Événement spécial',
      title: 'La fédération veut faire de vous un exemple',
      prompt: 'Votre parcours discipliné attire un programme national destiné aux jeunes. Devenir son ambassadeur ouvrirait les portes des écoles et des médias, mais ajouterait des obligations au prochain camp.',
      choices: [
        { id: 'signature-student-accept', title: `Accepter la campagne à ${formatMoney(appearanceFee)}`, detail: 'Tourner les contenus, visiter les clubs et assumer le rôle de modèle public.', effects: { notoriety: 3, popularity: 2, discipline: -1 }, fatigue: 7, readiness: 5, money: appearanceFee, sponsorship: appearanceFee, reaction: 'professionalism', personalMilestone: 'Est devenu ambassadeur national auprès des jeunes pratiquants' },
        { id: 'signature-student-negotiate', title: 'Limiter l’accord à trois interventions', detail: 'Préserver l’essentiel du camp tout en transmettant une partie de votre expérience.', effects: { fightIq: 1, discipline: 2, popularity: 1 }, fatigue: 4, readiness: 9, money: Math.round(appearanceFee * .35), sponsorship: Math.round(appearanceFee * .35), reaction: 'professionalism', personalMilestone: 'A transmis son expérience sans sacrifier son exigence sportive' },
        { id: 'signature-student-refuse', title: 'Refuser pour se consacrer uniquement au combat', detail: 'Renoncer au cachet et à l’exposition pour garder un calendrier parfaitement maîtrisé.', effects: { discipline: 2, composure: 1, popularity: -1 }, fatigue: -4, readiness: 11, reaction: 'ambition', personalMilestone: 'A refusé de devenir une image publique pour rester concentré sur la cage' },
      ],
    }
  }

  if (adolescenceId === 'obsessive') {
    return {
      eventId: 'archetype-signature-obsessive',
      category: 'Entraînement',
      title: 'Le champion ferme les portes du gym',
      prompt: 'Un champion reconnu vous convie à une nuit de sparring secrète. Personne ne comptera les rounds. Votre obsession peut vous faire franchir un cap, ou vous laisser trop entamé pour le prochain combat.',
      choices: [
        { id: 'signature-obsessive-war', title: 'Faire tous les rounds, sans jamais demander de pause', detail: 'Chercher une progression brutale au prix d’une charge physique dangereuse.', effects: { technique: 2, athleticism: 2, confidence: 2, defense: -1 }, fatigue: 24, readiness: 14, reaction: 'risk', personalMilestone: 'A survécu à une nuit de sparring secrète avec un champion' },
        { id: 'signature-obsessive-study', title: 'Fixer six rounds et analyser chaque reprise', detail: 'Transformer l’affrontement en laboratoire technique plutôt qu’en guerre d’ego.', effects: { fightIq: 2, defense: 2, confidence: 1 }, fatigue: 11, readiness: 12, reaction: 'professionalism', personalMilestone: 'A transformé une épreuve de sparring en leçon tactique' },
        { id: 'signature-obsessive-rest', title: 'Quitter le gym avant de dépasser la limite', detail: 'Accepter de ne pas tout prouver ce soir et protéger la suite de la saison.', effects: { composure: 3, discipline: 1, confidence: -1 }, fatigue: -9, readiness: 9, reaction: 'professionalism', personalMilestone: 'A appris que renoncer à un round pouvait aussi être une victoire' },
      ],
    }
  }

  if (adolescenceId === 'observer') {
    return {
      eventId: 'archetype-signature-observer',
      category: 'Événement spécial',
      title: 'Les images que personne ne devait voir',
      prompt: 'Un analyste vous transmet par erreur des vidéos confidentielles du camp adverse. Votre instinct comprend immédiatement leur valeur, mais votre décision définira aussi la confiance que l’équipe place en vous.',
      choices: [
        { id: 'signature-observer-use', title: 'Étudier les images sans en parler', detail: 'Gagner un avantage tactique tout en acceptant le poids d’une méthode discutable.', effects: { fightIq: 3, discipline: -2, composure: -1 }, fatigue: 6, readiness: 14, reaction: 'risk', personalMilestone: 'A exploité des images confidentielles pour préparer un combat' },
        { id: 'signature-observer-return', title: 'Prévenir l’adversaire et travailler sur des images publiques', detail: 'Renoncer au raccourci, puis demander à votre staff de reconstruire le plan proprement.', effects: { fightIq: 2, defense: 1, popularity: 1 }, fatigue: 7, readiness: 11, reaction: 'professionalism', personalMilestone: 'A rendu un dossier confidentiel avant de reconstruire son plan honnêtement' },
        { id: 'signature-observer-ignore', title: 'Effacer le message et ne rien changer', detail: 'Protéger votre tranquillité, mais abandonner une occasion rare de mieux comprendre le rival.', effects: { composure: 2, discipline: 1, fightIq: -1 }, fatigue: -3, readiness: 9, reaction: 'loyalty', personalMilestone: 'A refusé de laisser une fuite extérieure dicter sa préparation' },
      ],
    }
  }

  if (adolescenceId === 'natural-leader') {
    return {
      eventId: 'archetype-signature-natural-leader',
      category: 'Lifestyle',
      title: 'Le vestiaire se fracture',
      prompt: 'Plusieurs partenaires veulent quitter le club après un conflit avec l’entraîneur principal. Tous se tournent vers vous. Sauver le collectif peut renforcer votre stature, mais la crise tombe au pire moment du camp.',
      choices: [
        { id: 'signature-leader-coach', title: 'Soutenir publiquement le coach', detail: 'Rétablir une autorité claire, quitte à perdre une partie du vestiaire.', effects: { discipline: 2, composure: 1, popularity: -2 }, fatigue: 7, readiness: 7, reaction: 'loyalty', personalMilestone: 'A soutenu son entraîneur lorsque le vestiaire menaçait de se briser' },
        { id: 'signature-leader-mediate', title: 'Réunir tout le monde et imposer une médiation', detail: 'Consacrer du temps à chaque camp pour conserver le coach comme les partenaires.', effects: { composure: 3, popularity: 2 }, fatigue: 11, readiness: 8, reaction: 'professionalism', personalMilestone: 'A réuni un vestiaire divisé et sauvé l’unité de son club' },
        { id: 'signature-leader-players', title: 'Prendre le parti des combattants', detail: 'Assumer le risque de changer la hiérarchie du gym et devenir le visage du groupe.', effects: { confidence: 2, popularity: 3, discipline: -2 }, fatigue: 13, readiness: 6, reaction: 'showmanship', personalMilestone: 'A pris la tête du vestiaire au risque de rompre avec son entraîneur' },
      ],
    }
  }

  return {
    eventId: 'archetype-signature-balanced-life',
    category: 'Lifestyle',
    title: 'Deux dates qui ne peuvent pas coexister',
    prompt: 'Un moment familial irremplaçable tombe le même week-end qu’une étape centrale du camp. Pour la première fois, l’équilibre entre la vie et la cage ne peut pas être parfait.',
    choices: [
      { id: 'signature-balanced-camp', title: 'Choisir intégralement le camp', detail: 'Faire passer la trajectoire sportive avant la promesse faite aux proches.', effects: { discipline: 2, confidence: 1, composure: -2 }, fatigue: 12, readiness: 14, reaction: 'ambition', personalMilestone: 'A sacrifié un moment familial majeur pour ne pas interrompre son ascension' },
      { id: 'signature-balanced-split', title: 'Organiser le camp autour de l’événement', detail: 'Payer en fatigue ce compromis, mais rester présent dans les deux vies.', effects: { composure: 2, confidence: 1, resilience: 1 }, fatigue: 8, readiness: 10, reaction: 'professionalism', personalMilestone: 'A trouvé un compromis entre un camp décisif et sa vie familiale' },
      { id: 'signature-balanced-family', title: 'Être pleinement présent avec vos proches', detail: 'Accepter une préparation moins avancée afin de ne pas transformer la carrière en unique horizon.', effects: { popularity: 2, resilience: 2, discipline: -1 }, fatigue: -8, readiness: 5, reaction: 'loyalty', personalMilestone: 'A choisi ses proches lorsque la carrière exigeait un sacrifice de plus' },
    ],
  }
}

function getCampQuestion(week: number, stageIndex: number, styleId: string, notoriety: number, wealth: number, controversy: number, careerStats: CareerStats, lastMegaSponsorMonth: number, recentResults: Array<'W' | 'L'>, weeksSinceFight: number, defeatReactionPending = false, forceRecovery = false, decisionIndex = 0, countryId = '', countryEventSeen = false, narrativeContext?: CareerNarrativeContext): CampQuestion {
  const position = decisionIndex % 10
  const cycle = Math.floor(decisionIndex / 10)
  const financialContext = narrativeContext ?? {
    cash: wealth,
    wealth,
    notoriety,
    currentPurse: getFightPurse(stageIndex, notoriety, undefined, careerStats),
    careerEarnings: 0,
  }
  const financial = getFinancialBenchmarks(stageIndex, financialContext)
  const weakness = styleId === 'striking-school' ? 'lutte défensive' : styleId === 'ground-school' ? 'striking' : 'cardio sous pression'
  const starTier = getStarTier(stageIndex, notoriety, wealth)

  if (narrativeContext?.activeInjury?.status === 'pending') {
    return getInjuryQuestion(narrativeContext)
  }

  if (!forceRecovery && defeatReactionPending && recentResults.at(-1) === 'L' && weeksSinceFight <= 2) {
    return getVariedInterFightQuestion(week, stageIndex, notoriety, wealth, careerStats, recentResults, weeksSinceFight, decisionIndex, true, narrativeContext)
  }

  if (!forceRecovery && !countryEventSeen && decisionIndex >= 4) {
    const countryQuestion = getCountryNarrativeQuestion(countryId)
    if (countryQuestion) return countryQuestion
  }

  if (
    !forceRecovery
    && narrativeContext?.upcomingOpponentArchetype === 'Lutteur'
    && !narrativeContext.fightCampPreparation.opponentPlanChosen
  ) {
    return getAntiWrestlerCampQuestion(decisionIndex)
  }

  if (!forceRecovery && narrativeContext) {
    const firstTitleAfterPartyEligible = narrativeContext.firstTitleMonth !== null
      && week >= narrativeContext.firstTitleMonth + 1
      && !narrativeContext.championCompanionSeen
    if (firstTitleAfterPartyEligible) return getChampionCompanionQuestion()

    const underworldOfferEligible = narrativeContext.firstTitleMonth !== null
      && week >= narrativeContext.firstTitleMonth + 3
      && stageIndex >= 4
      && !narrativeContext.underworldOfferSeen
    if (underworldOfferEligible && decisionIndex % 4 === 1) return getUnderworldFinanceQuestion(narrativeContext)

    const utcYachtEligible = narrativeContext.utcTitleMonth !== null
      && narrativeContext.isUtcChampion
      && week >= narrativeContext.utcTitleMonth + 1
      && !narrativeContext.utcYachtSeen
    if (utcYachtEligible) return getUtcChampionYachtQuestion()

    const yachtPowderEligible = narrativeContext.utcTitleMonth !== null
      && narrativeContext.isUtcChampion
      && week >= narrativeContext.utcTitleMonth + 2
      && narrativeContext.utcYachtAttended
      && !narrativeContext.utcPowderSeen
      && !narrativeContext.downfallArc
    if (yachtPowderEligible) return getUtcYachtPowderQuestion()

    const narrativeSlot = decisionIndex % 8
    const narrativeCycle = Math.floor(decisionIndex / 8)
    const mediaDrought = narrativeContext.categoryHistory.length >= 5
      && !narrativeContext.categoryHistory.slice(-9).includes('Média')
    if (mediaDrought) {
      return getMmaMediaEventQuestion({ decisionIndex, stageIndex, notoriety, eventHistory: narrativeContext.eventHistory })
    }
    const relocationStillRequired = shouldOfferCareerRelocation(narrativeContext.relocationCount, narrativeContext.currentMonth, narrativeContext.relocationCooldownUntil)
    if (narrativeSlot === 5 && relocationStillRequired) return getCareerOpportunityQuestion(stageIndex, styleId, decisionIndex, narrativeContext)
    const coachingArcEligible = narrativeContext.age >= 34 && stageIndex >= 3 && narrativeContext.totalWins >= 10
      && !['declined', 'completed'].includes(narrativeContext.coachingArc.status)
      && !hasRecentEventFamily(narrativeContext.eventHistory, 'coach-legacy-', 4)
    if (coachingArcEligible && (narrativeContext.coachingArc.status !== 'not-started' || narrativeSlot === 6)) {
      return getCoachingArcQuestion(decisionIndex, narrativeContext)
    }
    if (narrativeSlot === 5) return narrativeContext.age >= 34
      ? getLateCareerNarrativeQuestion(decisionIndex + 1, narrativeContext)
      : getCareerOpportunityQuestion(stageIndex, styleId, decisionIndex, narrativeContext)
    const expectedCoachTier = Math.min(3, Math.max(0, narrativeContext.coachTier + 1))
    const expectedCoachEvent = `coach-premium-tier-${expectedCoachTier}`
    const coachCooldownActive = hasRecentEventFamily(narrativeContext.eventHistory, 'coach-premium-', 10)
    const coachOfferPending = narrativeContext.coachTier < 0 || canOfferMmaCoachTier(narrativeContext.coachTier, stageIndex)
      && narrativeContext.totalWins >= 3 + narrativeContext.coachTier * 4
      && !narrativeContext.eventHistory.includes(expectedCoachEvent)
      && !coachCooldownActive
    if (decisionIndex >= 5 && coachOfferPending && ![1, 3, 7].includes(narrativeSlot)) {
      return getCareerOpportunityQuestion(stageIndex, styleId, decisionIndex, narrativeContext)
    }
    const recentCategories = narrativeContext.categoryHistory.slice(-12)
    const twoTrainingQuestionsInARow = recentCategories.slice(-2).length === 2
      && recentCategories.slice(-2).every((category) => category === 'Entraînement')
    const financeDrought = recentCategories.length >= 6 && !recentCategories.slice(-8).includes('Finance')
    const lifestyleDrought = recentCategories.length >= 4 && !recentCategories.slice(-7).includes('Lifestyle')
    const specialDrought = recentCategories.length >= 8 && !recentCategories.slice(-10).includes('Événement spécial')
    if (financeDrought) return getAdaptiveFinanceQuestion(stageIndex, decisionIndex, narrativeContext)
    if (lifestyleDrought) return getAdaptiveLifestyleQuestion(stageIndex, decisionIndex, narrativeContext)
    if (specialDrought) return getSpecialEventQuestion(notoriety, stageIndex)
    if (twoTrainingQuestionsInARow) return decisionIndex % 2 === 0
      ? getAdaptiveLifestyleQuestion(stageIndex, decisionIndex, narrativeContext)
      : getAdaptiveFinanceQuestion(stageIndex, decisionIndex, narrativeContext)
    const lateCareer = narrativeContext.age >= 34
    if (lateCareer && [1, 3, 7].includes(narrativeSlot)) {
      const financeRecentlySeen = recentCategories.slice(-6).includes('Finance')
      if (narrativeSlot === 1 && narrativeCycle % 3 === 0 && !financeRecentlySeen) {
        return getAdaptiveFinanceQuestion(stageIndex, decisionIndex, narrativeContext)
      }
      if (narrativeSlot === 3 && stageIndex >= 3 && narrativeContext.cash >= 10_000 && narrativeCycle % 2 === 1) {
        return getPureLuxurySpendingQuestion(stageIndex, decisionIndex, narrativeContext)
      }
      return getLateCareerNarrativeQuestion(decisionIndex, narrativeContext)
    }
    if (narrativeSlot === 1) return recentCategories.slice(-4).includes('Finance')
      ? getVariedInterFightQuestion(week, stageIndex, notoriety, wealth, careerStats, recentResults, weeksSinceFight, decisionIndex, false, narrativeContext)
      : getAdaptiveFinanceQuestion(stageIndex, decisionIndex, narrativeContext)
    if (narrativeSlot === 3) return stageIndex >= 3 && narrativeContext.cash >= 10_000 && narrativeCycle % 2 === 1
      ? getPureLuxurySpendingQuestion(stageIndex, decisionIndex, narrativeContext)
      : getAdaptiveLifestyleQuestion(stageIndex, decisionIndex, narrativeContext)
    if (narrativeSlot === 7) return narrativeCycle % 3 === 0 && !recentCategories.includes('Finance')
      ? getAdaptiveFinanceQuestion(stageIndex, decisionIndex + 2, narrativeContext)
      : narrativeCycle % 2 === 0
        ? getAdaptiveLifestyleQuestion(stageIndex, decisionIndex + 2, narrativeContext)
        : getVariedInterFightQuestion(week, stageIndex, notoriety, wealth, careerStats, recentResults, weeksSinceFight, decisionIndex + 2, false, narrativeContext)
  }

  if (!forceRecovery && position === 5) {
    if (cycle % 3 === 0) {
      return getMmaMediaEventQuestion({ decisionIndex, stageIndex, notoriety, eventHistory: narrativeContext?.eventHistory ?? [] })
    }
    if (cycle % 3 === 2) return getLifestyleQuestion(starTier, stageIndex)
    const supplementalIncomeLabel = getSupplementalIncomeLabel(stageIndex, notoriety)
    return {
      category: 'Finance',
      title: 'Une décision pour votre avenir financier',
      prompt: 'Entre le prochain combat et la vie quotidienne, chaque euro peut servir le camp, votre sécurité ou un futur investissement.',
      choices: [
        { id: 'finance-physio', title: 'Payer un préparateur physique', detail: `Investir ${formatMoney(financial.standardCost)} dans le corps et la prévention des blessures.`, effects: { resilience: 2, discipline: 1 }, fatigue: -12, readiness: 10, money: -financial.standardCost, reaction: 'ambition' },
        { id: 'finance-invest', title: 'Placer une part du salaire de combat', detail: `Immobiliser ${formatMoney(financial.safeInvestment)} pour commencer à construire l’après-carrière.`, effects: { discipline: 1 }, fatigue: 0, readiness: 4, money: -financial.safeInvestment, investment: financial.safeInvestment, reaction: 'professionalism' },
        { id: 'finance-side-job', title: supplementalIncomeLabel, detail: `Gagner ${formatMoney(financial.supplementalIncome)} grâce à une opportunité cohérente avec votre niveau sportif et votre visibilité, avec un mois plus éprouvant.`, effects: { resilience: 1 }, fatigue: 12, readiness: 5, money: financial.supplementalIncome, reaction: 'loyalty' },
      ],
    }
  }

  if (!forceRecovery && position % 2 === 1 && position !== 9 && !(position === 1 && cycle % 3 === 0)) {
    return getVariedInterFightQuestion(week, stageIndex, notoriety, wealth, careerStats, recentResults, weeksSinceFight, decisionIndex, false, narrativeContext)
  }

  if (position === 1 && !forceRecovery) {
    if (stageIndex >= 5 || notoriety >= 35) {
      const eliteBrand = stageIndex === 8
        && notoriety >= 95
        && careerStats.titleDefenses >= 2
        && week - lastMegaSponsorMonth >= 36
      const basePublicity = eliteBrand
        ? 8_000_000 + Math.min(8, careerStats.titleDefenses) * 500_000
        : stageIndex === 4 && notoriety >= 90
          ? 180_000
          : stageIndex === 4 && notoriety >= 75
            ? 75_000
            : stageIndex === 3 && notoriety >= 90
              ? 45_000
        : stageIndex === 5
          ? narrativeContext?.isChampion ? 120_000 : narrativeContext?.currentRank && narrativeContext.currentRank <= 5 ? 55_000 : narrativeContext?.currentRank ? 30_000 : 12_000
          : stageIndex === 6
            ? narrativeContext?.currentRank && narrativeContext.currentRank <= 5 ? 220_000 : narrativeContext?.currentRank ? 90_000 : 30_000
            : [0, 0, 300, 1_200, 5_000, 12_000, 30_000, 450_000, 1_500_000][stageIndex] ?? 20_000
      const controversyPenalty = Math.max(.45, 1 - controversy * .006)
      const sponsorMomentum = Math.min(1.25, 1 + careerStats.titleDefenses * .03)
      const publicityValue = Math.max(500, Math.round(basePublicity * getPurseMultiplier(notoriety) * controversyPenalty * sponsorMomentum))
      return {
        category: 'Finance',
        title: eliteBrand ? 'Les multinationales se disputent votre image' : 'Les marques veulent utiliser votre image',
        prompt: eliteBrand ? 'Votre statut de champion mondial et votre notoriété ouvrent des contrats à huit chiffres. Ils peuvent bâtir une fortune historique, mais transforment chaque semaine en obligation commerciale.' : 'Votre notoriété internationale attire des contrats publicitaires. Plus le contrat est lucratif, plus il détourne du camp.',
        choices: [
          { id: eliteBrand ? 'sponsor-megadeal' : 'sponsor-global', title: eliteBrand ? 'Signer le méga-contrat mondial' : 'Signer la campagne mondiale', detail: `Encaisser ${formatMoney(publicityValue)} et multiplier les obligations médiatiques.`, effects: eliteBrand ? { popularity: 4, notoriety: 2 } : { popularity: 2, notoriety: 1 }, fatigue: eliteBrand ? 18 : 9, readiness: eliteBrand ? 1 : 4, money: publicityValue, sponsorship: publicityValue, reaction: 'showmanship' },
          { id: 'sponsor-selective', title: 'Choisir un partenariat limité', detail: `Préserver le camp tout en gagnant ${formatMoney(Math.round(publicityValue * .45))}.`, effects: { popularity: 1, discipline: 1 }, fatigue: eliteBrand ? 6 : 3, readiness: 8, money: Math.round(publicityValue * .45), sponsorship: Math.round(publicityValue * .45), reaction: 'professionalism' },
          { id: 'sponsor-refuse', title: 'Refuser pour rester entièrement concentré sur le sport', detail: 'Aucun revenu publicitaire, mais une préparation sportive maximale.', effects: { confidence: 1, discipline: 1 }, fatigue: 0, readiness: 12, reaction: 'ambition' },
        ],
      }
    }
    return {
      category: 'Finance',
      title: 'Le matériel du prochain camp',
      prompt: 'Le club peut fournir le strict minimum, mais votre coach propose plusieurs niveaux de préparation payante.',
      choices: [
        { id: 'equipment-premium', title: 'Financer du matériel et un suivi premium', detail: `Dépenser ${formatMoney(financial.standardCost)} pour travailler dans les meilleures conditions.`, effects: { confidence: 1, discipline: 2 }, fatigue: -3, readiness: 10, money: -financial.standardCost },
        { id: 'equipment-club', title: 'Utiliser la formule du club', detail: `Une solution raisonnable à ${formatMoney(financial.routineCost)}, sans avantage exceptionnel.`, effects: { discipline: 1 }, fatigue: 0, readiness: 7, money: -financial.routineCost },
        { id: 'equipment-used', title: 'Économiser et acheter d’occasion', detail: 'Préserver la trésorerie, au prix d’une préparation plus lente.', fatigue: 2, readiness: 4 },
      ],
    }
  }

  if (forceRecovery || position === 9) {
    return {
      category: 'Récupération',
      title: forceRecovery ? 'Le prochain combat exige un combattant reposé' : 'Récupérer avant la dernière ligne droite',
      prompt: 'La progression ne compte que si le combattant arrive en pleine possession de ses moyens. Comment organiser cette période sans perdre le rythme ?',
      choices: [
        { id: 'recovery-full', title: 'Repos complet et sommeil', detail: 'Faire tomber fortement la fatigue, au prix d’une légère perte de rythme.', effects: { resilience: 1 }, fatigue: -32, readiness: -8 },
        { id: 'recovery-active', title: 'Récupération active encadrée', detail: `Mobilité, soins et analyse vidéo pour ${formatMoney(financial.routineCost)} sans perdre le rythme.`, effects: { fightIq: 1, composure: 1 }, fatigue: -23, readiness: 0, money: -financial.routineCost },
        { id: 'recovery-drill', title: 'Maintenir une séance technique légère', detail: 'Conserver la préparation, mais faire tomber beaucoup moins de fatigue.', effects: { technique: 1 }, fatigue: -8, readiness: 8 },
      ],
    }
  }

  if (position === 0) {
    return {
      category: 'Entraînement',
      title: 'Choisir l’axe technique du camp',
      prompt: 'Le temps est limité. Quelle facette du MMA doit recevoir le plus gros volume ce mois-ci ?',
      choices: [
        { id: 'camp-striking', title: 'Prioriser le striking', detail: 'Distance, combinaisons et défense sur les entrées.', effects: { technique: 2, defense: 1 }, fatigue: 16, readiness: 14 },
        { id: 'camp-wrestling', title: 'Prioriser la lutte et la cage', detail: 'Projections, clinch et capacité à choisir où se déroule le combat.', effects: { grappling: 2, athleticism: 1 }, fatigue: 18, readiness: 15 },
        { id: 'camp-ground', title: 'Prioriser le sol', detail: 'Contrôle, sorties de mauvaises positions et soumissions.', effects: { grappling: 2, fightIq: 1 }, fatigue: 15, readiness: 13 },
      ],
    }
  }

  if (position === 2) {
    return {
      category: 'Entraînement',
      title: 'La séance d’opposition',
      prompt: 'Trois groupes de partenaires sont disponibles. Lequel doit pousser votre combattant hors de sa zone de confort ?',
      choices: [
        { id: 'sparring-strength', title: 'Renforcer son identité naturelle', detail: 'Rendre le point fort encore plus difficile à neutraliser.', effects: styleId === 'ground-school' ? { grappling: 2, confidence: 1 } : styleId === 'striking-school' ? { technique: 2, confidence: 1 } : { fightIq: 2, confidence: 1 }, fatigue: 19, readiness: 15 },
        { id: 'sparring-weakness', title: `Travailler la faiblesse : ${weakness}`, detail: 'Accepter une séance difficile pour devenir plus complet.', effects: styleId === 'striking-school' ? { grappling: 2, defense: 1 } : styleId === 'ground-school' ? { technique: 2, defense: 1 } : { athleticism: 2, resilience: 1 }, fatigue: 18, readiness: 14 },
        { id: 'sparring-balanced', title: 'Faire tourner tous les partenaires', detail: 'Une séance MMA équilibrée, exigeante mais polyvalente.', effects: { technique: 1, grappling: 1, fightIq: 1 }, fatigue: 21, readiness: 16 },
      ],
    }
  }

  if (position === 4) {
    return {
      category: 'Entraînement',
      title: 'Une faiblesse apparaît à la vidéo',
      prompt: `Le staff insiste sur votre ${weakness}. Faut-il modifier la priorité du camp ou assumer votre identité ?`,
      choices: [
        { id: 'video-correct', title: 'Corriger immédiatement la faiblesse', detail: 'Un mois ingrat, mais indispensable contre les futurs spécialistes.', effects: styleId === 'striking-school' ? { grappling: 2, defense: 1 } : styleId === 'ground-school' ? { technique: 2, defense: 1 } : { athleticism: 2, resilience: 1 }, fatigue: 17, readiness: 15 },
        { id: 'video-identity', title: 'Faire confiance au point fort', detail: 'Construire un chemin de victoire clair plutôt que tout savoir faire.', effects: styleId === 'ground-school' ? { grappling: 2, fightIq: 1 } : { technique: 2, fightIq: 1 }, fatigue: 15, readiness: 13 },
        { id: 'video-tactics', title: 'Chercher une réponse tactique', detail: 'Ne pas tout réparer, mais apprendre à masquer le problème.', effects: { fightIq: 2, composure: 1 }, fatigue: 12, readiness: 12 },
      ],
    }
  }

  if (position === 6) {
    return {
      category: 'Entraînement',
      title: 'Relier les phases du combat',
      prompt: 'L’équipe veut éviter un combattant performant dans une seule phase, mais vulnérable pendant les transitions. Quel enchaînement devient prioritaire ?',
      choices: [
        { id: 'transition-strike-shot', title: 'Frappes vers projection', detail: 'Utiliser le striking pour ouvrir la lutte sans télégraphier l’entrée.', effects: { technique: 1, grappling: 1, fightIq: 1 }, fatigue: 17, readiness: 15 },
        { id: 'transition-cage-ground', title: 'Cage vers contrôle au sol', detail: 'Transformer le clinch en position dominante et empêcher le relevé.', effects: { grappling: 2, defense: 1 }, fatigue: 19, readiness: 15 },
        { id: 'transition-escape-counter', title: 'Sortie défensive vers contre', detail: 'Quitter une mauvaise position en restant immédiatement dangereux.', effects: { defense: 1, technique: 1, composure: 1 }, fatigue: 15, readiness: 14 },
      ],
    }
  }

  return {
    category: 'Entraînement',
    title: 'Le dernier bloc physique',
    prompt: 'La fin du camp approche. Quelle qualité doit encore progresser avant d’atteindre 100 % ?',
    choices: [
      { id: 'physical-cardio', title: 'Cardio spécifique MMA', detail: 'Rester lucide après les échanges, les projections et le travail de cage.', effects: { athleticism: 2, resilience: 1 }, fatigue: 18, readiness: 15 },
      { id: 'physical-defense', title: 'Défense et réactions', detail: 'Réduire les dégâts et retrouver rapidement une position sûre.', effects: { defense: 2, composure: 1 }, fatigue: 14, readiness: 13 },
      { id: 'physical-explosive', title: 'Puissance et explosivité', detail: 'Augmenter le danger immédiat, au prix d’une charge physique élevée.', effects: { athleticism: 2, confidence: 1 }, fatigue: 22, readiness: 16 },
    ],
  }
}

function getCareerAge(startingAge: number, careerMonth: number) {
  return startingAge + Math.floor((careerMonth - 1) / 12)
}

const careerCalendarMonths = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

function getCareerCalendar(careerMonth: number) {
  const absoluteMonth = 8 + Math.max(0, careerMonth - 1)
  const monthIndex = absoluteMonth % 12
  const year = 2026 + Math.floor(absoluteMonth / 12)
  const month = careerCalendarMonths[monthIndex]
  return { month, year, label: `${month.charAt(0).toUpperCase()}${month.slice(1)} ${year}` }
}

function getFightDateLabel(careerMonth: number, seed: number) {
  const calendar = getCareerCalendar(careerMonth)
  const day = 5 + seededIndex(seed || careerMonth, careerMonth * 17 + 23, 24)
  return `${day} ${calendar.month} ${calendar.year}`
}

function getBestVictory(history: FightHistoryEntry[]) {
  return history
    .filter((fight) => fight.won)
    .sort((a, b) => {
      const score = (fight: FightHistoryEntry) => fight.opponentRating
        + fight.stageIndex * 12
        + (fight.titleFight ? 42 : 0)
        + (fight.titleDefense ? 28 : 0)
        + (fight.championshipWon ? 35 : 0)
        + (fight.combatType === 'Boxe' ? 30 : 0)
        + (/KO|TKO|Soumission/.test(fight.method) ? 15 : 0)
        + (/retourné|volant|wheel kick|twister|backfist|guillotine|heel hook|arrêt médical/i.test(fight.method) ? 24 : 0)
      return score(b) - score(a) || b.dateMonth - a.dateMonth
    })[0] ?? null
}

function applyVeteranDecline(traits: TraitScores, age: number, careerMonth: number) {
  if (age < 38) return traits
  const declined = { ...traits }
  if (careerMonth % 3 === 0) declined.athleticism = clamp(declined.athleticism - 1, 25, 95)
  if (careerMonth % 4 === 0) declined.resilience = clamp(declined.resilience - 1, 25, 95)
  if (careerMonth % 6 === 0) declined.defense = clamp(declined.defense - 1, 25, 95)
  if (careerMonth % 12 === 0) {
    declined.fightIq = clamp(declined.fightIq + 1, 25, 95)
    declined.composure = clamp(declined.composure + 1, 25, 95)
  }
  return declined
}

function applyVeteranDeclineAcrossPeriod(traits: TraitScores, startingAge: number, fromMonth: number, toMonth: number) {
  let agedTraits = { ...traits }
  for (let month = fromMonth + 1; month <= toMonth; month += 1) {
    agedTraits = applyVeteranDecline(agedTraits, getCareerAge(startingAge, month), month)
  }
  return agedTraits
}

function hasDefendedUtcTitle(progress: CareerProgress) {
  const stats = progress.careerStats
  if (!stats) return false
  const utcReigns = (stats.titleReigns ?? []).filter((reign) => reign.league === 'utc')
  if (utcReigns.length > 0) return utcReigns.some((reign) => reign.defenses >= 1)
  // Compatibilité avec les anciennes sauvegardes, antérieures au détail des règnes.
  return stats.belts.some((belt) => belt.includes('UTC')) && stats.titleDefenses >= 1
}

function getLegacyResult(progress: CareerProgress, retirementAge: number) {
  const stats = progress.careerStats ?? { peakStageIndex: progress.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
  const finances = progress.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
  // L'héritage sportif repose sur le palmarès professionnel. Les combats amateurs
  // restent visibles dans le résumé, mais ne condamnent plus une carrière d'élite.
  const wins = progress.record.proWins
  const losses = progress.record.proLosses
  const winRate = wins + losses > 0 ? wins / (wins + losses) : 0
  const stagePoints = [22, 30, 38, 48, 56, 64, 70, 77, 82][stats.peakStageIndex] ?? 22
  const winRatePoints = clamp(Math.round((winRate - 0.55) * 18), 0, 7)
  const beltPoints = stats.belts.length > 0 ? 3 : 0
  const bmfChampion = progress.bmfArc?.status === 'won'
  const bmfLegacyPoints = bmfChampion ? 2 : 0
  const defensePoints = Math.min(10, stats.titleDefenses * 3)
  const wealth = finances.cash + finances.investments
  const wealthPoints = wealth >= 50_000_000 ? 4 : wealth >= 5_000_000 ? 3 : wealth >= 500_000 ? 2 : wealth >= 50_000 ? 1 : 0
  const recognitionPoints = stats.peakStageIndex >= 7 ? 2 : stats.peakStageIndex >= 6 ? 1 : 0
  const mediaPoints = progress.traits.notoriety >= 90 ? 2 : progress.traits.notoriety >= 65 ? 1 : 0
  const longevityPoints = retirementAge >= 42 ? 1 : 0
  const bestUtcRank = stats.bestUtcRank ?? null
  const rankedUtcWins = progress.utcWins ?? 0
  const utcRankPoints = bestUtcRank && bestUtcRank <= 5 ? 4 : bestUtcRank && bestUtcRank <= 10 ? 2 : bestUtcRank ? 1 : 0
  const rankedWinPoints = Math.min(2, Math.max(0, progress.majorLeagueWins ?? 0) * .12)
  const defendedReignBonus = stats.titleDefenses >= 4 ? 4 : stats.titleDefenses === 3 ? 3 : stats.titleDefenses === 2 ? 2 : 0
  const attributeMasteryPoints = getMmaLegacyAttributePoints(progress.traits)
  const rawScore = clamp(Math.round(stagePoints + winRatePoints + beltPoints + bmfLegacyPoints + defensePoints + defendedReignBonus + wealthPoints + recognitionPoints + mediaPoints + longevityPoints + utcRankPoints + rankedWinPoints + attributeMasteryPoints), 0, 100)
  const utcReached = stats.peakStageIndex >= 6
  const utcChampion = stats.peakStageIndex >= 8
  let score = utcReached ? rawScore : Math.min(rawScore, 89)
  if (stats.peakStageIndex === 5) score = Math.min(score, 86)
  if (stats.peakStageIndex === 6 && (!bestUtcRank || bestUtcRank > 5)) score = Math.min(score, 89)
  if (!utcChampion) {
    if (!bestUtcRank || bestUtcRank > 10 || rankedUtcWins < 3) score = Math.min(score, 89)
    else if (bestUtcRank > 5) score = Math.min(score, 91)
    else score = Math.min(score, rankedUtcWins >= 6 ? 94 : 93)
  }
  if (utcChampion && stats.titleDefenses === 0) score = Math.min(score, 94)
  if (utcChampion && stats.titleDefenses === 1) score = Math.min(score, 96)
  const legendaryLossLimit = wins >= 40 ? 8 : 7
  if (winRate < 0.7 || losses > legendaryLossLimit) score = Math.min(score, 89)
  if (winRate < 0.65 || losses > 10) score = Math.min(score, 84)
  if (winRate < 0.55 || losses > 15) score = Math.min(score, 74)
  if (utcChampion && stats.titleDefenses >= 1) score = Math.max(score, BOXING_GALA_LEGACY_THRESHOLD)
  const finishes = progress.record.kos + progress.record.submissions
  const legendPathPoints = (stats.titleDefenses >= 5 ? 6 : stats.titleDefenses >= 4 ? 4 : stats.titleDefenses >= 3 ? 2 : 0)
    + (winRate >= 0.9 ? 7 : winRate >= 0.86 ? 5 : winRate >= 0.82 ? 3 : 0)
    + (losses <= 3 ? 4 : losses <= 6 ? 2 : 0)
    + (progress.traits.notoriety >= 95 ? 5 : progress.traits.notoriety >= 90 ? 3 : 0)
    + (wealth >= 100_000_000 ? 6 : wealth >= 50_000_000 ? 4 : wealth >= 25_000_000 ? 2 : 0)
    + (finishes >= 18 ? 5 : finishes >= 12 ? 3 : 0)
  const legendPaths = [
    stats.titleDefenses >= 3 ? 'Domination sportive' : null,
    winRate >= 0.82 && losses <= 6 ? 'Invincibilité' : null,
    progress.traits.notoriety >= 90 ? 'Icône médiatique' : null,
    wealth >= 25_000_000 ? 'Empire financier' : null,
    finishes >= 12 ? 'Finisseur spectaculaire' : null,
    bmfChampion ? 'Baddest Motherfucker' : null,
  ].filter((path): path is string => Boolean(path))
  const prospectLegendBoost = progress.badges?.includes(promisingProspectBadge) ? 2 : 0
  const ultimateRecordEligible = winRate >= .75 && losses <= 8
  const perfectRecordEligible = isPerfectLegacyRecord(wins, losses)
  const ultimateLegendEligible = utcChampion && stats.titleDefenses >= 2 && ultimateRecordEligible
  if (ultimateLegendEligible) score = Math.max(score, 97)
  if (score >= 97 && !ultimateLegendEligible) score = 96
  if (score >= 97 && ultimateLegendEligible) {
    const adjustedLegendPathPoints = legendPathPoints + prospectLegendBoost
    const legendCeiling = stats.titleDefenses >= 8 && adjustedLegendPathPoints >= 28 && winRate >= 0.9 && losses <= 3
      ? 100
      : stats.titleDefenses >= 5 && adjustedLegendPathPoints >= 24 && winRate >= 0.86 && losses <= 5
        ? 99
        : stats.titleDefenses >= 3 && adjustedLegendPathPoints >= 18 && winRate >= 0.82 && losses <= 6
          ? 98
          : 97
    score = Math.min(score, legendCeiling)
  }

  // La note parfaite exige trois accomplissements distincts : un règne UTC
  // défendu, le gala de boxe et une seconde ceinture après changement de poids.
  const boxingGalaCompleted = progress.boxingCrossover?.status === 'won'
  const doubleUtcChampion = progress.weightClassChallenge?.status === 'won'
    && hasDefendedUtcTitle(progress)
    && boxingGalaCompleted
  if (doubleUtcChampion && perfectRecordEligible) {
    if (!legendPaths.includes('Double champion UTC')) legendPaths.push('Double champion UTC')
    if (!legendPaths.includes('Combat de boxe de gala')) legendPaths.push('Combat de boxe de gala')
    return {
      score: 100,
      legendPaths,
      title: 'Dieu vivant du combat',
      description: `Ceinture défendue en ${progress.weightClassChallenge?.fromDivisionTitle}, conquête de la ceinture ${progress.weightClassChallenge?.targetDivisionTitle} et gala mondial de boxe : aucun autre parcours ne surpasse cet héritage.`,
    }
  }

  if (doubleUtcChampion) {
    if (!legendPaths.includes('Double champion UTC')) legendPaths.push('Double champion UTC')
    if (!legendPaths.includes('Combat de boxe de gala')) legendPaths.push('Combat de boxe de gala')
    score = ultimateRecordEligible ? Math.max(99, score) : Math.min(score, 96)
  }

  score = Math.min(score, 99)

  if (progress.boxingCrossover?.status === 'won') {
    if (!legendPaths.includes('Conquête crossover en boxe')) legendPaths.push('Conquête crossover en boxe')
    return {
      score: ultimateRecordEligible ? Math.max(98, score) : Math.min(score, 96),
      legendPaths,
      title: ultimateRecordEligible ? 'Légende vivante des sports de combat' : 'Icône du crossover',
      description: ultimateRecordEligible
        ? 'Après avoir dominé le MMA, ce combattant a battu un champion de boxe sur douze rounds. Une seconde ceinture UTC reste la seule voie vers la note parfaite.'
        : 'Le gala de boxe reste un exploit mondial, mais le palmarès MMA trop irrégulier empêche de classer cette carrière parmi les ultimes légendes.',
    }
  }
  if (progress.boxingCrossover?.status === 'lost' && !legendPaths.includes('Défi crossover en boxe')) legendPaths.push('Défi crossover en boxe')

  if (score >= 97) return { score, legendPaths, title: 'Ultime légende du sport', description: 'Un règne à l’UTC et plusieurs exploits majeurs ont placé ce combattant au sommet de l’histoire.' }
  if (score >= 90) return { score, legendPaths, title: 'Combattant légendaire', description: 'Champion ou membre durable de l’élite mondiale, fortuné et reconnu sur tous les continents.' }
  if (score >= 80) return { score, legendPaths, title: 'Très bon combattant', description: 'Une présence durable parmi les dix meilleurs et un patrimoine notable acquis au cours d’une carrière internationale.' }
  if (score >= 70) return { score, legendPaths, title: 'Combattant notable', description: 'Installé durablement parmi les quinze meilleurs, il a vécu de son art et marqué l’histoire de son organisation.' }
  if (score >= 55) return { score, legendPaths, title: 'Professionnel respecté', description: 'Une carrière professionnelle solide, sans atteindre durablement les classements mondiaux.' }
  return { score, legendPaths, title: 'Combattant de circuit', description: 'Une vie de sacrifices et de combats, loin du sommet mais riche d’une expérience que peu de personnes connaissent.' }
}

export interface CareerBiography {
  eyebrow: string
  title: string
  paragraphs: string[]
}

function getBiographySeed(...values: Array<string | number | undefined>) {
  return values.join('|').split('').reduce((seed, character) => ((seed * 31) + character.charCodeAt(0)) >>> 0, 2166136261)
}

function pickBiographyLine(lines: string[], seed: number, salt: number) {
  return lines[seededIndex(seed, salt, lines.length)]
}

export function getCareerBiography(identity: FighterIdentity, background: Background, progress: CareerProgress, retirementAge: number, peakLeague: string): CareerBiography {
  const legacy = getLegacyResult(progress, retirementAge)
  const stats = progress.careerStats ?? { peakStageIndex: progress.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
  const finances = progress.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
  const fighterName = formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)
  const seed = getBiographySeed(progress.careerId, identity.firstName, identity.lastName, background.origin.id, background.adolescence.id, progress.record.proWins, legacy.score)
  const streetBorn = isStreetCareerBackground(background)
  const openingByArchetype: Record<string, string[]> = {
    'model-student': [
      `${fighterName} a grandi à ${background.homeCity}, en ${background.country.title}, avec le goût des journées ordonnées et du travail invisible. Là où d’autres cherchaient un raccourci, il construisait déjà une méthode.`,
      `À ${background.homeCity}, en ${background.country.title}, ${fighterName} fut d’abord celui qui arrivait avant les autres et repartait après eux. Sa première arme ne fut ni un poing ni une projection, mais une discipline presque inébranlable.`,
    ],
    obsessive: [
      `${fighterName} est venu de ${background.homeCity}, en ${background.country.title}, avec une obsession simple : ne jamais laisser quelqu’un travailler davantage que lui. Chaque entraînement devint une compétition, chaque revers une dette à régler.`,
      `Dans les salles de ${background.homeCity}, ${fighterName} ne comptait ni les heures ni les sacrifices. Né en ${background.country.title}, il transforma très tôt son besoin de gagner en une existence entièrement tournée vers le combat.`,
    ],
    observer: [
      `${fighterName} parlait peu dans les salles de ${background.homeCity}. Il regardait les appuis, les respirations et les habitudes, jusqu’à comprendre ce que les autres ne voyaient pas encore.`,
      `Originaire de ${background.homeCity}, en ${background.country.title}, ${fighterName} bâtit sa carrière dans le silence. Avant de savoir dominer ses adversaires, il apprit à les lire.`,
    ],
    rebel: [
      `${fighterName} a grandi à ${background.homeCity}, en ${background.country.title}, en refusant que les autres écrivent les règles à sa place. Le conflit fut longtemps son langage avant que la cage ne lui donne une direction.`,
      `À ${background.homeCity}, ${fighterName} s’est construit contre l’autorité, les pronostics et parfois contre lui-même. Le MMA transforma cette colère en une force que le public ne pouvait plus ignorer.`,
    ],
    'natural-leader': [
      `${fighterName} est né à ${background.homeCity}, en ${background.country.title}, avec cette faculté rare de faire avancer un groupe par sa seule présence. Bien avant les grandes salles, ses partenaires se tournaient déjà vers lui.`,
      `À ${background.homeCity}, les autres combattants suivaient naturellement ${fighterName}. Son ascension fut individuelle sur les affiches, mais toujours collective dans le vestiaire.`,
    ],
    'balanced-life': [
      `${fighterName} a grandi à ${background.homeCity}, en ${background.country.title}, sans vouloir sacrifier l’homme au combattant. Il avança entre les proches, les études et la salle, convaincu qu’une carrière pouvait rester une vie.`,
      `Originaire de ${background.homeCity}, ${fighterName} refusa longtemps de choisir entre le monde extérieur et la cage. Cet équilibre, parfois fragile, devint la respiration de toute sa carrière.`,
    ],
  }
  const streetOpenings = [
    `${fighterName}, issu d’un quartier de ${background.homeCity}, en ${background.country.title}, connut une jeunesse rude dont le combat devint l’échappatoire. Il se battit d’abord dans la rue, au milieu des téléphones et des cercles clandestins, avant qu’un agent ne lui ouvre enfin la porte d’une véritable cage.`,
    `Avant les lumières, il y eut les parkings de ${background.homeCity}. ${fighterName} y forgea sa réputation à mains nues, porté par son quartier et un petit club sans moyens. Un regard dans la foule transforma un soir cette violence sans avenir en première chance professionnelle.`,
  ]
  const opening = streetBorn
    ? pickBiographyLine(streetOpenings, seed, 11)
    : pickBiographyLine(openingByArchetype[background.adolescence.id] ?? openingByArchetype['balanced-life'], seed, 13)

  const formationByStart: Record<string, string[]> = {
    'specialist-school': [
      `Le ${background.amateurStart.title.toLowerCase()} polit ensuite son bagage ${background.style.title.toLowerCase()} dans un environnement où chaque place devait être gagnée.`,
      `Une structure d’élite transforma ses qualités en exigences quotidiennes et son héritage ${background.style.title.toLowerCase()} en véritable identité de combattant.`,
    ],
    'mma-mentor': [
      `Un coach mentor ralentit parfois son impatience, corrigea les détails et lui apprit qu’une carrière se construit autant entre les combats que sous les projecteurs.`,
      `Guidé personnellement par un ancien professionnel, il donna une méthode à son background ${background.style.title.toLowerCase()} et apprit à ne pas brûler les étapes.`,
    ],
    'national-school': [
      `Le pôle sport-études MMA lui imposa une vie réglée par les séances, la récupération et les compétitions. Cette rigueur devint la charpente de son ascension.`,
      `Entre études et entraînements, le cadre fédéral construisit un athlète complet avant de révéler un combattant capable de durer.`,
    ],
    'neighborhood-club': [
      `Le petit club de quartier manquait de matériel, jamais de cœur. Dans cette salle usée, chaque victoire semblait appartenir à tous ceux qui avaient tenu la porte ouverte.`,
      `Son petit club de quartier n’avait ni luxe ni raccourci. Il lui donna pourtant un coin, une famille sportive et la conviction que les grandes cages n’étaient pas réservées aux autres.`,
    ],
  }
  const formation = pickBiographyLine(formationByStart[background.amateurStart.id] ?? formationByStart['mma-mentor'], seed, 17)
  const rootsByOrigin: Record<string, string[]> = {
    'classic-training': ['Son apprentissage classique lui donna des fondations simples et durables.', 'Il ne fut annoncé comme un prodige par personne : il apprit, répéta et progressa.'],
    'pro-child': ['Le nom d’un parent sportif lui ouvrit certaines portes, mais chaque victoire dut aussi faire taire les comparaisons.', 'Héritier d’un nom déjà connu, il passa sa carrière à prouver que son talent lui appartenait.'],
    'popular-neighborhood': ['Dans son quartier, le sport fut d’abord un refuge avant de devenir une possibilité de s’élever.', 'Il emporta avec lui les espoirs d’un quartier où chaque déplacement avait longtemps représenté un sacrifice.'],
    'academic-prodigy': ['Repéré très jeune, il dut apprendre que le talent annoncé ne protège ni de la défaite ni du doute.', 'Les programmes fédéraux virent tôt son potentiel ; la cage exigea ensuite qu’il le confirme sans cesse.'],
    'late-reveal': ['Longtemps ignoré, il fit de chaque année perdue une raison supplémentaire d’avancer.', 'Personne ne l’avait désigné pour le sommet : sa révélation tardive rendit chaque étape plus précieuse.'],
  }
  const rootsByEntourage: Record<string, string[]> = {
    'supportive-family': ['Une famille encadrante protégea son équilibre lorsque la carrière commença à tout réclamer.', 'Ses proches se sacrifièrent dans l’ombre pour que les camps et les voyages restent possibles.'],
    'demanding-parent': ['À la maison, un parent exigeant transforma chaque résultat en examen et chaque erreur en leçon.', 'La pression familiale forgea son exigence, tout en laissant des combats invisibles à mener hors de la cage.'],
    'quiet-family': ['Sa famille resta discrète, présente sans jamais tenter de conduire sa carrière à sa place.', 'Ses proches choisirent le silence et la confiance, lui laissant la responsabilité entière de ses décisions.'],
    'neighborhood-circle': ['La bande du quartier suivit chaque étape, parfois comme une force, parfois comme un poids impossible à ignorer.', 'Ses amis d’enfance devinrent un entourage passionné dont la loyauté résista aux défaites comme à la célébrité.'],
  }
  const roots = pickBiographyLine(rootsByOrigin[background.origin.id] ?? rootsByOrigin['classic-training'], seed, 19)
  const entourage = pickBiographyLine(rootsByEntourage[background.entourage.id] ?? rootsByEntourage['quiet-family'], seed, 23)
  const definingMilestone = (progress.personalMilestones ?? []).filter((milestone) => !milestone.startsWith('Expatriation') && !milestone.startsWith('Nouvelle vie')).at(-1)
  const milestoneSentence = definingMilestone ? ` Un choix résume aussi la personne derrière le combattant : ${definingMilestone.charAt(0).toLowerCase()}${definingMilestone.slice(1)}.` : ''

  const bestVictory = getBestVictory(progress.fightHistory ?? [])
  const totalWins = progress.record.amateurWins + progress.record.proWins
  const totalLosses = progress.record.amateurLosses + progress.record.proLosses
  let summit = totalWins > 0
    ? `Au terme de ${totalWins + totalLosses} combats officiels, il porta son nom jusqu’à ${peakLeague}.`
    : `La carrière ne lui offrit jamais le palmarès rêvé, mais elle éprouva jusqu’au bout sa volonté de combattre.`
  if (stats.belts.length > 0) summit = `Il conquit ${stats.belts.length > 1 ? `${stats.belts.length} ceintures` : `la ceinture ${stats.belts[0]}`} et défendit son règne ${stats.titleDefenses} fois, portant son histoire jusqu’à ${peakLeague}.`
  if (progress.weightClassChallenge?.status === 'won') summit = `Après avoir défendu son trône UTC, il traversa la boxe mondiale puis changea de catégorie pour conquérir une seconde ceinture. Ce soir-là, sa carrière cessa d’être un parcours : elle devint un mythe.`
  else if (progress.boxingCrossover?.status === 'won') summit = `Déjà couronné dans la cage, il osa défier la boxe mondiale sur douze rounds et en sortit vainqueur. Peu de champions auront porté leur légende aussi loin.`
  else if (progress.bmfArc?.status === 'won') summit += ` La ceinture BMF ajouta à son palmarès le titre de « Baddest Motherfucker », reflet parfait de l’aura qu’il avait bâtie.`
  const signatureVictory = bestVictory ? ` Sa victoire contre ${bestVictory.opponent}, le ${bestVictory.dateLabel}, par ${bestVictory.method}, demeure l’image que les supporters racontent encore.` : ''

  const finalWealth = finances.cash + finances.investments
  const followers = progress.followers ?? getFollowerCount(progress.traits.notoriety)
  const injuries = (progress.injuryHistory ?? []).length
  const closingVariants = legacy.score >= 97
    ? [
        `Il quitta le sport noté ${legacy.score}/100, avec ${formatMoney(finalWealth)} de patrimoine et ${formatFollowerCount(followers)} abonnés. Les chiffres mesurent sa réussite ; ils n’expliquent pas tout ce qu’il fallut traverser pour devenir ${legacy.title.toLowerCase()}.`,
        `À la retraite, sa fortune atteignait ${formatMoney(finalWealth)} et ${formatFollowerCount(followers)} personnes suivaient encore chacun de ses pas. Sa note de ${legacy.score}/100 ne fut pas un cadeau : elle fut le résumé d’une vie devenue légende.`,
      ]
    : [
        `Il referma sa carrière avec une note de ${legacy.score}/100, ${formatMoney(finalWealth)} de patrimoine et ${formatFollowerCount(followers)} abonnés. Il ne conquit peut-être pas tous les sommets, mais laissa une histoire que son palmarès seul ne saurait raconter.`,
        `Lorsque la cage se referma une dernière fois, il restait ${formatMoney(finalWealth)} de patrimoine, ${formatFollowerCount(followers)} abonnés et une note de ${legacy.score}/100. Une carrière imparfaite parfois, mais jamais insignifiante.`,
      ]
  const medicalSentence = injuries > 0 ? ` Son corps porta la mémoire de ${injuries} blessure${injuries > 1 ? 's' : ''} significative${injuries > 1 ? 's' : ''}, chacune surmontée ou apprivoisée.` : ' Son corps fut épargné par les blessures majeures, un privilège rare dans la vie d’un combattant.'

  return {
    eyebrow: 'LE RÉCIT DERRIÈRE LE PALMARÈS',
    title: `La légende de ${fighterName}`,
    paragraphs: [opening, `${formation} ${roots} ${entourage}${milestoneSentence}`, `${summit}${signatureVictory}`, `${pickBiographyLine(closingVariants, seed, 29)}${medicalSentence}`],
  }
}

interface BoxingCampChoice {
  id: string
  title: string
  detail: string
  focus?: BoxingRoundChoice
  technique?: number
  defense?: number
  cardio?: number
  power?: number
  ringIq?: number
}

interface BoxingCampQuestion {
  title: string
  prompt: string
  choices: BoxingCampChoice[]
}

interface BoxingRoundSituation {
  prompt: string
  best: BoxingRoundChoice
  worst: BoxingRoundChoice
}

const boxingChampionByMmaDivision: Record<string, { name: string; division: string; record: string }> = {
  fly: { name: 'Bruce Carrington', division: 'Poids plume WBC', record: 'Champion WBC en titre · boxeur de mouvement' },
  bantam: { name: 'William Zepeda', division: 'Poids léger WBC', record: 'Champion WBC en titre · pression et volume' },
  feather: { name: 'Ryan Garcia', division: 'Poids welter WBC', record: 'Champion WBC en titre · vitesse et contre' },
  light: { name: 'Sebastian Fundora', division: 'Poids super-welter WBC', record: 'Champion WBC en titre · grande allonge' },
  welter: { name: 'Christian Mbilli', division: 'Poids super-moyen WBC', record: 'Champion WBC en titre · puissance et pression' },
  middle: { name: 'David Benavidez', division: 'Poids mi-lourd WBC', record: 'Champion WBC en titre · rythme de championnat' },
  'light-heavy': { name: 'Noel Mikaelian', division: 'Poids cruiser WBC', record: 'Champion WBC en titre · technicien expérimenté' },
  heavy: { name: 'Agit Kabayel', division: 'Poids lourd WBC', record: 'Champion WBC en titre · travail au corps' },
}

const boxingCampQuestions: BoxingCampQuestion[] = [
  {
    title: 'Désapprendre la cage',
    prompt: 'Le premier mois sert à reconstruire les appuis pour un ring, sans kicks ni menace de projection. Quelle identité de boxeur installez-vous ?',
    choices: [
      { id: 'boxing-camp-jab', title: 'Bâtir autour du jab et des déplacements', detail: 'Contrôler la distance et économiser les échanges contre un spécialiste.', focus: 'jab', technique: 5, defense: 2, ringIq: 2 },
      { id: 'boxing-camp-pressure', title: 'Transformer la puissance MMA en pression', detail: 'Fermer le ring et investir le corps, avec un coût cardio plus important.', focus: 'pressure', power: 5, cardio: 2, technique: 1 },
      { id: 'boxing-camp-counter', title: 'Devenir un contreur patient', detail: 'Lire le champion et punir ses entrées sans chercher à gagner chaque seconde.', focus: 'counter', defense: 5, ringIq: 3 },
    ],
  },
  {
    title: 'Six semaines avec des boxeurs purs',
    prompt: 'Les sparrings révèlent que les automatismes MMA laissent trop d’ouvertures après chaque combinaison. Quel chantier reçoit le plus de rounds ?',
    choices: [
      { id: 'boxing-camp-guard', title: 'Rebâtir garde, esquives et sorties', detail: 'Réduire les dégâts et rester lucide jusqu’aux rounds de championnat.', defense: 5, technique: 2 },
      { id: 'boxing-camp-body', title: 'Durcir le corps et travailler à courte distance', detail: 'Préparer les échanges les plus physiques et user le champion.', cardio: 3, power: 4 },
      { id: 'boxing-camp-timing', title: 'Multiplier les rounds à thème', detail: 'Améliorer la lecture des feintes, des changements de rythme et des pièges.', ringIq: 5, technique: 3 },
    ],
  },
  {
    title: 'La répétition générale en douze rounds',
    prompt: 'Le dernier test doit décider comment survivre à la longueur inhabituelle du combat et conserver une chance dans le money time.',
    choices: [
      { id: 'boxing-camp-endurance', title: 'Simuler les douze rounds complets', detail: 'Sécuriser le cardio et apprendre à voler les fins de reprise.', cardio: 6, ringIq: 2 },
      { id: 'boxing-camp-speed', title: 'Raccourcir les rounds, maximiser la vitesse', detail: 'Chercher des séquences explosives capables de surprendre le champion.', technique: 4, power: 3 },
      { id: 'boxing-camp-film', title: 'Préserver le corps et étudier chaque combat', detail: 'Arriver frais avec un plan précis, au risque de manquer de vécu sur douze rounds.', defense: 3, ringIq: 6 },
    ],
  },
]

const boxingRoundSituations: BoxingRoundSituation[] = [
  { prompt: 'Le champion commence très loin, son jab mesure chaque tentative d’entrée.', best: 'jab', worst: 'pressure' },
  { prompt: 'Il accélère soudainement et cherche à vous enfermer dans les cordes.', best: 'counter', worst: 'pressure' },
  { prompt: 'Ses coudes s’écartent après les séries et son corps devient accessible.', best: 'pressure', worst: 'jab' },
  { prompt: 'Le rythme baisse. Les juges attendent que quelqu’un prenne le centre du ring.', best: 'pressure', worst: 'counter' },
  { prompt: 'Le champion feinte l’attaque pour déclencher votre contre trop tôt.', best: 'jab', worst: 'counter' },
  { prompt: 'Son double jab précède désormais une droite lourde parfaitement réglée.', best: 'counter', worst: 'pressure' },
  { prompt: 'À mi-combat, votre souffle devient précieux et chaque échange peut coûter deux rounds.', best: 'jab', worst: 'pressure' },
  { prompt: 'Il change de garde et brouille les repères installés pendant le camp.', best: 'counter', worst: 'jab' },
  { prompt: 'Le champion protège davantage son visage mais abandonne les côtes.', best: 'pressure', worst: 'counter' },
  { prompt: 'Les scores semblent serrés. Il tente de voler la reprise dans la dernière minute.', best: 'counter', worst: 'jab' },
  { prompt: 'Son volume diminue, mais sa puissance reste intacte sur un coup isolé.', best: 'jab', worst: 'pressure' },
  { prompt: 'Dernier round : le champion avance pour marquer les juges et protéger sa ceinture.', best: 'counter', worst: 'jab' },
]

const mmaWeightDivisions = [
  { id: 'fly', title: 'Poids mouche', limitKg: 56.7 },
  { id: 'bantam', title: 'Poids coq', limitKg: 61.2 },
  { id: 'feather', title: 'Poids plume', limitKg: 65.8 },
  { id: 'light', title: 'Poids léger', limitKg: 70.3 },
  { id: 'welter', title: 'Poids welter', limitKg: 77.1 },
  { id: 'middle', title: 'Poids moyen', limitKg: 83.9 },
  { id: 'light-heavy', title: 'Poids mi-lourd', limitKg: 93 },
  { id: 'heavy', title: 'Poids lourd', limitKg: 120.2 },
]

const weightArcRosters: Record<string, Array<{ name: string; record: string; archetype: OpponentArchetype; rating: number }>> = {
  fly: [
    { name: 'Keiji Arakawa', record: '22-5 · UTC #8', archetype: 'Striker', rating: 88 },
    { name: 'Mateo Vilar', record: '25-4 · UTC #3', archetype: 'Grappler', rating: 92 },
    { name: 'Aslan Temirov', record: '29-2 · Champion UTC', archetype: 'Complet', rating: 95 },
  ],
  bantam: [
    { name: 'Nico Serrano', record: '21-6 · UTC #8', archetype: 'Complet', rating: 88 },
    { name: 'Jun Park', record: '24-3 · UTC #3', archetype: 'Striker', rating: 92 },
    { name: 'Murat Aliev', record: '28-3 · Champion UTC', archetype: 'Lutteur', rating: 95 },
  ],
  feather: [
    { name: 'Elias Ventura', record: '23-5 · UTC #8', archetype: 'Grappler', rating: 88 },
    { name: 'Toma Vuković', record: '26-4 · UTC #3', archetype: 'Complet', rating: 92 },
    { name: 'Ryo Kanzawa', record: '31-2 · Champion UTC', archetype: 'Striker', rating: 95 },
  ],
  light: [
    { name: 'Dante Morel', record: '24-6 · UTC #8', archetype: 'Striker', rating: 89 },
    { name: 'Ibrahim Nuriev', record: '27-3 · UTC #3', archetype: 'Lutteur', rating: 93 },
    { name: 'Caio Valente', record: '30-2 · Champion UTC', archetype: 'Complet', rating: 96 },
  ],
  welter: [
    { name: 'Marcus Redd', record: '22-5 · UTC #8', archetype: 'Complet', rating: 89 },
    { name: 'Levan Kobalia', record: '25-3 · UTC #3', archetype: 'Lutteur', rating: 93 },
    { name: 'Rafael Sombra', record: '32-3 · Champion UTC', archetype: 'Grappler', rating: 96 },
  ],
  middle: [
    { name: 'Darius Cole', record: '23-6 · UTC #8', archetype: 'Striker', rating: 89 },
    { name: 'Pavel Dragun', record: '28-4 · UTC #3', archetype: 'Complet', rating: 93 },
    { name: 'Azamat Gireyev', record: '31-2 · Champion UTC', archetype: 'Lutteur', rating: 96 },
  ],
  'light-heavy': [
    { name: 'Jonas Falk', record: '21-5 · UTC #8', archetype: 'Complet', rating: 90 },
    { name: 'Boris Mamedov', record: '26-3 · UTC #3', archetype: 'Lutteur', rating: 94 },
    { name: 'Milan Dravić', record: '30-3 · Champion UTC', archetype: 'Striker', rating: 97 },
  ],
  heavy: [
    { name: 'Carter Rhodes', record: '20-4 · UTC #8', archetype: 'Striker', rating: 90 },
    { name: 'Shamil Kerov', record: '24-2 · UTC #3', archetype: 'Lutteur', rating: 94 },
    { name: 'Viktor Volodin', record: '27-1 · Champion UTC', archetype: 'Complet', rating: 97 },
  ],
}

interface WeightCampChoice {
  id: string
  title: string
  detail: string
  adaptation: number
  power: number
  speed: number
  cardio: number
}

function getWeightDivisionId(weightClassId: string) {
  return weightClassId.replace(/^mma-/, '')
}

function createWeightClassChallenge(weightClassId: string, weightClassTitle: string): WeightClassChallenge {
  const currentId = getWeightDivisionId(weightClassId)
  const currentIndex = Math.max(0, mmaWeightDivisions.findIndex((division) => division.id === currentId))
  const direction: WeightClassChallenge['direction'] = currentIndex >= mmaWeightDivisions.length - 1 ? 'down' : 'up'
  const target = mmaWeightDivisions[direction === 'up' ? currentIndex + 1 : Math.max(0, currentIndex - 1)]
  return {
    status: 'offered',
    fromDivisionId: currentId,
    fromDivisionTitle: weightClassTitle,
    targetDivisionId: target.id,
    targetDivisionTitle: target.title,
    targetLimitKg: target.limitKg,
    direction,
    campStep: 0,
    adaptation: 55,
    power: 55,
    speed: 55,
    cardio: 55,
    fightIndex: 0,
    round: 1,
    playerEnergy: 100,
    opponentEnergy: 100,
    rounds: [],
    currentRank: null,
    rematchesUsed: 0,
  }
}

function getWeightCampQuestion(challenge: WeightClassChallenge): { title: string; prompt: string; choices: WeightCampChoice[] } {
  const gaining = challenge.direction === 'up'
  const questions = gaining ? [
    {
      title: 'Construire un nouveau corps',
      prompt: `Le passage en ${challenge.targetDivisionTitle} exige de gagner de la masse utile sans perdre les automatismes qui ont construit la légende.`,
      choices: [
        { id: 'bulk-strength', title: 'Privilégier la force fonctionnelle', detail: 'Développer la puissance dans les échanges et au clinch.', adaptation: 5, power: 8, speed: -2, cardio: 1 },
        { id: 'bulk-progressive', title: 'Monter progressivement et proprement', detail: 'Préserver un équilibre entre vitesse, endurance et puissance.', adaptation: 7, power: 4, speed: 2, cardio: 3 },
        { id: 'bulk-fast', title: 'Prendre rapidement beaucoup de masse', detail: 'Imposer un gabarit nouveau, au risque de perdre du rythme.', adaptation: 2, power: 10, speed: -5, cardio: -3 },
      ],
    },
    {
      title: 'Tester la puissance de la nouvelle catégorie',
      prompt: 'Les premiers sparrings montrent que les coups et les projections coûtent davantage physiquement.',
      choices: [
        { id: 'bulk-wrestle', title: 'Multiplier les rounds de lutte lourde', detail: 'Adapter le tronc, les appuis et le contrôle à des adversaires plus massifs.', adaptation: 7, power: 5, speed: -1, cardio: 3 },
        { id: 'bulk-box', title: 'Rester mobile face aux gros frappeurs', detail: 'Conserver la vitesse qui peut faire la différence dans cette division.', adaptation: 5, power: 1, speed: 7, cardio: 3 },
        { id: 'bulk-war', title: 'Accepter une guerre de puissance', detail: 'Durcir le corps par des échanges très exigeants.', adaptation: 3, power: 8, speed: -2, cardio: -1 },
      ],
    },
    {
      title: 'La pesée test avant le nouveau Top 15',
      prompt: `Le corps doit désormais performer à ${Math.round(challenge.targetLimitKg)} kg pendant plusieurs rounds UTC.`,
      choices: [
        { id: 'bulk-cardio', title: 'Valider cinq rounds au rythme de championnat', detail: 'Sacrifier un peu d’explosivité pour sécuriser le moteur.', adaptation: 7, power: 1, speed: 2, cardio: 8 },
        { id: 'bulk-balance', title: 'Répéter le plan complet', detail: 'Finaliser une transformation homogène.', adaptation: 8, power: 3, speed: 3, cardio: 4 },
        { id: 'bulk-power', title: 'Chercher le KO pendant la répétition', detail: 'Parier sur la puissance nouvelle dès les premiers combats.', adaptation: 3, power: 8, speed: 1, cardio: -2 },
      ],
    },
  ] : [
    {
      title: 'Commencer la sèche historique',
      prompt: `Aucune catégorie supérieure n’existe : la quête impose de descendre en ${challenge.targetDivisionTitle} sans vider le corps.`,
      choices: [
        { id: 'cut-science', title: 'Confier la sèche à une équipe scientifique', detail: 'Perdre lentement avec suivi médical et données quotidiennes.', adaptation: 8, power: -1, speed: 4, cardio: 4 },
        { id: 'cut-hard', title: 'Forcer une sèche agressive', detail: 'Atteindre vite la limite, avec un risque réel sur le cardio.', adaptation: 2, power: 1, speed: 5, cardio: -6 },
        { id: 'cut-natural', title: 'Modifier durablement l’alimentation', detail: 'Choisir une transformation lente, stable et disciplinée.', adaptation: 6, power: -2, speed: 3, cardio: 6 },
      ],
    },
    {
      title: 'Combattre avec un corps plus léger',
      prompt: 'La vitesse revient, mais la récupération entre les séances devient le vrai défi.',
      choices: [
        { id: 'cut-speed', title: 'Transformer la vitesse en arme principale', detail: 'Déplacements, volume et sorties deviennent prioritaires.', adaptation: 6, power: -1, speed: 8, cardio: 3 },
        { id: 'cut-strength', title: 'Préserver toute la force au clinch', detail: 'Maintenir la densité musculaire malgré le déficit.', adaptation: 5, power: 6, speed: 2, cardio: -1 },
        { id: 'cut-rest', title: 'Réduire le volume et protéger la récupération', detail: 'Arriver frais, avec moins de répétitions techniques.', adaptation: 7, power: 1, speed: 2, cardio: 5 },
      ],
    },
    {
      title: 'La pesée test de la catégorie inférieure',
      prompt: `Il faut faire ${Math.round(challenge.targetLimitKg)} kg puis retrouver assez d’énergie pour cinq rounds.`,
      choices: [
        { id: 'cut-rehydrate', title: 'Répéter précisément la réhydratation', detail: 'Sécuriser le lendemain de pesée avant toute considération tactique.', adaptation: 9, power: 2, speed: 2, cardio: 6 },
        { id: 'cut-five', title: 'Simuler directement cinq rounds', detail: 'Tester le moteur dans les conditions les plus dures.', adaptation: 6, power: 0, speed: 3, cardio: 8 },
        { id: 'cut-explosive', title: 'Préparer un départ extrêmement rapide', detail: 'Chercher à finir avant que la sèche ne se fasse sentir.', adaptation: 3, power: 5, speed: 7, cardio: -3 },
      ],
    },
  ]
  return questions[Math.min(challenge.campStep, questions.length - 1)]
}

function getWeightArcOpponent(challenge: WeightClassChallenge) {
  return (weightArcRosters[challenge.targetDivisionId] ?? weightArcRosters.heavy)[Math.min(challenge.fightIndex, 2)]
}

function formatUsd(value: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.round(value))
}

function getUltimateRoundScore(tacticalFit: 'best' | 'neutral' | 'worst', preparation: number, rng: number) {
  // Les arcs ultimes récompensent d'abord la lecture humaine : 70 % décision,
  // 20 % préparation construite avant le combat et 10 % incertitude sportive.
  const tacticalScore = tacticalFit === 'best' ? 92 : tacticalFit === 'worst' ? 18 : 48
  return tacticalScore * .7 + clamp(preparation, 0, 100) * .2 + clamp(rng, 0, 100) * .1
}

function getUltimateRematchCostLabel(cost: UltimateRematchCost, finances: CareerFinances) {
  if (cost === 'time') return 'Sacrifier dix-huit mois de carrière'
  if (cost === 'injury') return 'Combattre avec une séquelle durable'
  const price = Math.min(finances.cash, Math.max(10_000_000, Math.round(finances.cash * .2)))
  return `Racheter la revanche pour ${formatMoney(price)}`
}

function createBoxingCrossover(weightClassId: string, traits: TraitScores): BoxingCrossover {
  const champion = boxingChampionByMmaDivision[getWeightDivisionId(weightClassId)] ?? boxingChampionByMmaDivision.heavy
  return {
    status: 'offered',
    opponent: champion.name,
    division: champion.division,
    opponentRecord: champion.record,
    purseUsd: 280_000_000,
    purseEur: 252_000_000,
    campStep: 0,
    focus: null,
    technique: clamp(Math.round(traits.technique * .5 + traits.fightIq * .3 + traits.athleticism * .2), 55, 94),
    defense: clamp(Math.round(traits.defense * .55 + traits.composure * .25 + traits.athleticism * .2), 55, 94),
    cardio: clamp(Math.round(traits.resilience * .45 + traits.athleticism * .35 + traits.discipline * .2), 55, 94),
    power: clamp(Math.round(traits.athleticism * .5 + traits.technique * .3 + traits.confidence * .2), 55, 94),
    ringIq: clamp(Math.round(traits.fightIq * .55 + traits.composure * .3 + traits.discipline * .15), 55, 94),
    round: 1,
    playerEnergy: 100,
    opponentEnergy: 100,
    rounds: [],
    rematchesUsed: 0,
  }
}

function isBoxingCrossoverEligible(progress: CareerProgress, retirementAge: number) {
  if (progress.boxingCrossover) return false
  const stats = progress.careerStats
  const finishesAsUtcChampion = progress.activeLeagueTitle === 'utc' || progress.stageIndex === 8
  const wasUtcChampion = Boolean(stats && stats.belts.some((belt) => belt.includes('UTC')))
  return finishesAsUtcChampion && wasUtcChampion && getLegacyResult(progress, retirementAge).score >= BOXING_GALA_LEGACY_THRESHOLD && getBoxingGalaAttributeGate(progress.traits).eligible
}

function isWeightClassChallengeEligible(progress: CareerProgress, retirementAge: number) {
  const boxingCompleted = progress.boxingCrossover?.status === 'won'
  const stats = progress.careerStats
  return Boolean(
    boxingCompleted
    && !progress.weightClassChallenge
    && stats
    && hasDefendedUtcTitle(progress)
    && getDoubleUtcAttributeGate(progress.traits).eligible,
  )
}

function getStyleBadge(styleId: string) {
  return getMmaStyleBadge(styleId).title
}

const promisingProspectBadge = 'Pépite prometteuse'
const promisingProspectWinThreshold = 8
const promisingProspectFinishThreshold = 4

function isPromisingProspectRun(record: RecordBook, stageIndex: number) {
  return stageIndex <= 2
    && record.amateurWins >= promisingProspectWinThreshold
    && record.amateurLosses === 0
    && record.kos + record.submissions >= promisingProspectFinishThreshold
}

const lowKickTechniqueIds = new Set(['inside-lowkick', 'outside-calfkick', 'lowkick-cross', 'overhand-calf', 'attack-damaged-leg'])
const concealedLowKickTechniqueIds = new Set(['lowkick-cross', 'overhand-calf', 'attack-damaged-leg'])
const antiWrestlingTechniqueIds = new Set(['sprawl-uppercut', 'underhook-pivot', 'technical-standup', 'granby-backtake'])

function getOpponentCompleteness(stageIndex: number, playerRank: number | null, archetype: OpponentArchetype) {
  if (stageIndex >= 7) return 1
  if (stageIndex >= 5 && playerRank !== null && playerRank <= 5) return .72
  if (stageIndex >= 6) return .38
  if (archetype === 'Complet') return .28
  return 0
}

function getMatchupModifier(plan: FightPlan, archetype: OpponentArchetype) {
  const matrix: Record<OpponentArchetype, Record<FightPlan, number>> = {
    Striker: { striking: -3, takedown: 4, ground: 3, counter: 0 },
    Lutteur: { striking: 1, takedown: -6, ground: -2, counter: 2 },
    Grappler: { striking: 4, takedown: -2, ground: -7, counter: 1 },
    Complet: { striking: 0, takedown: 0, ground: 0, counter: 1 },
  }
  return matrix[archetype][plan]
}

function getScenarioMatchupModifier(scenario: RoundScenario, fight: ActiveFight, domains: ReturnType<typeof getDomains>) {
  const preparation = fight.tacticalPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false }
  let modifier = getMatchupModifier(scenario.plan, fight.archetype)

  if (fight.archetype === 'Lutteur') {
    const lowKick = lowKickTechniqueIds.has(scenario.techniqueId)
    const antiWrestlingDefense = antiWrestlingTechniqueIds.has(scenario.techniqueId)
    const defensiveWrestling = domains.defense * .55 + domains.wrestling * .3 + preparation.takedownDefense * 2.5
    const wrestlingPressure = clamp((fight.opponentRating - defensiveWrestling) * .16, 0, 8)

    if (lowKick) {
      modifier += 2 + preparation.lowKickGameplan * 1.15
      if (!concealedLowKickTechniqueIds.has(scenario.techniqueId) && preparation.lowKickGameplan < 3) {
        modifier -= wrestlingPressure
      } else {
        modifier -= wrestlingPressure * .25
      }
    } else if (antiWrestlingDefense) {
      modifier += 2 + preparation.takedownDefense * 1.25 - wrestlingPressure * .2
    } else if (scenario.plan === 'striking') {
      modifier -= wrestlingPressure * .55
    } else if (scenario.plan === 'counter') {
      modifier += preparation.takedownDefense * .7 - wrestlingPressure * .35
    }
  }

  const completeness = clamp(fight.eliteCompleteness ?? 0, 0, 1)
  return modifier * (1 - completeness * .62)
}

interface MmaTechnique {
  id: string
  plan: FightPlan
  title: string
  detail: string
  energyCost?: number
  modifier?: number
  volatility?: number
  legDamage?: number
  bodyDamage?: number
  cutChance?: number
  injuryAttack?: boolean
  spectacular?: boolean
  finishKind?: 'ko' | 'submission'
  finishLabel?: string
}

const mmaTechniqueLibrary: MmaTechnique[] = [
  { id: 'jab-cross-angle', plan: 'striking', title: 'Jab-cross puis sortie d’angle', detail: 'Marquer sans rester dans l’axe de la riposte.', energyCost: 12, modifier: 2 },
  { id: 'double-jab-body-cross', plan: 'striking', title: 'Double jab, droite au corps', detail: 'Faire monter la garde avant de viser le plexus.', energyCost: 13, bodyDamage: 1, modifier: 2 },
  { id: 'hook-liver', plan: 'striking', title: 'Crochet court au foie', detail: 'Décaler le pied avant et chercher une frappe qui ralentit immédiatement.', energyCost: 15, bodyDamage: 2, volatility: 13 },
  { id: 'uppercut-hook', plan: 'striking', title: 'Uppercut-crochet sur l’entrée', detail: 'Punir la tête qui descend avant de ressortir du pocket.', energyCost: 15, cutChance: .08, volatility: 13 },
  { id: 'overhand-calf', plan: 'striking', title: 'Overhand puis calf kick extérieur', detail: 'Cacher le kick derrière la main arrière.', energyCost: 16, legDamage: 1, volatility: 12 },
  { id: 'long-hook-cross', plan: 'striking', title: 'Crochet long, droite plein axe', detail: 'Casser la garde haute avec deux trajectoires différentes.', energyCost: 15, cutChance: .08 },
  { id: 'teep-cross', plan: 'striking', title: 'Teep au ventre puis droite', detail: 'Repousser l’adversaire avant de le cueillir sur son retour.', energyCost: 12, bodyDamage: 1, modifier: 2 },
  { id: 'inside-lowkick', plan: 'striking', title: 'Marteler le low kick intérieur', detail: 'User ses appuis dès le début pour réduire sa mobilité plus tard.', energyCost: 12, legDamage: 2, modifier: 2 },
  { id: 'outside-calfkick', plan: 'striking', title: 'Découper le mollet extérieur', detail: 'Viser le nerf fibulaire et obliger l’adversaire à changer de garde.', energyCost: 13, legDamage: 2, volatility: 11 },
  { id: 'lowkick-cross', plan: 'striking', title: 'Low kick lourd derrière le jab', detail: 'Accumuler des dégâts sans téléphoner la frappe.', energyCost: 13, legDamage: 2 },
  { id: 'switch-bodykick', plan: 'striking', title: 'Switch kick au corps', detail: 'Changer de rythme et fouetter les côtes côté ouvert.', energyCost: 16, bodyDamage: 2, volatility: 12 },
  { id: 'questionmark-kick', plan: 'striking', title: 'Question-mark kick derrière le teep', detail: 'Faire lire une frappe au corps avant de remonter vers la tempe.', energyCost: 18, volatility: 19, finishKind: 'ko', finishLabel: 'KO · question-mark kick' },
  { id: 'highkick-cross', plan: 'striking', title: 'Droite, high kick côté ouvert', detail: 'Fixer la garde avec les poings puis armer la jambe arrière.', energyCost: 18, volatility: 17, finishKind: 'ko', finishLabel: 'KO · high kick' },
  { id: 'teep-knee', plan: 'striking', title: 'Teep, saisie de nuque et genou', detail: 'Briser la distance puis attaquer le plexus dans le clinch.', energyCost: 17, bodyDamage: 2 },
  { id: 'elbow-break', plan: 'striking', title: 'Coude court à la rupture du clinch', detail: 'Profiter de la séparation pour ouvrir l’arcade.', energyCost: 14, cutChance: .34, volatility: 15 },
  { id: 'thai-knees', plan: 'striking', title: 'Double collar tie et genoux au corps', detail: 'Épuiser le buste avant de remonter un genou vers la tête.', energyCost: 19, bodyDamage: 3, volatility: 14 },
  { id: 'dirty-boxing', plan: 'striking', title: 'Dirty boxing contre la cage', detail: 'Contrôler un bras et multiplier uppercuts et coups courts.', energyCost: 17, cutChance: .14 },

  { id: 'jab-doubleleg', plan: 'takedown', title: 'Jab, changement de niveau, double-leg', detail: 'Transformer une réaction de garde en projection explosive.', energyCost: 18, modifier: 2 },
  { id: 'single-runpipe', plan: 'takedown', title: 'Single-leg puis run the pipe', detail: 'Capturer la jambe avant et désaxer la base.', energyCost: 16 },
  { id: 'bodylock-trip', plan: 'takedown', title: 'Body lock et crochetage intérieur', detail: 'Coller les hanches et projeter sans laisser d’espace.', energyCost: 16, modifier: 2 },
  { id: 'anklepick', plan: 'takedown', title: 'Snapdown puis ankle pick', detail: 'Faire réagir la posture avant de cueillir la cheville.', energyCost: 14, volatility: 13 },
  { id: 'outside-trip', plan: 'takedown', title: 'Clinch, tête sous le menton, fauchage extérieur', detail: 'Gagner la bataille de position avant de faire tomber.', energyCost: 15 },
  { id: 'cage-mat-return', plan: 'takedown', title: 'Coller à la cage et multiplier les mat returns', detail: 'Forcer l’adversaire à se relever encore et encore.', energyCost: 19, bodyDamage: 1, modifier: 2 },
  { id: 'blast-double', plan: 'takedown', title: 'Blast double en plein centre', detail: 'Traverser les hanches avant que le sprawl soit installé.', energyCost: 21, volatility: 18 },
  { id: 'knee-tap', plan: 'takedown', title: 'Underhook et knee tap', detail: 'Utiliser la cage pour retirer un appui sans forcer.', energyCost: 14, modifier: 2 },
  { id: 'judo-harait', plan: 'takedown', title: 'Harai-goshi depuis le clinch', detail: 'Tourner les hanches sous la pression et lancer la projection.', energyCost: 18, volatility: 17 },
  { id: 'chain-wrestling', plan: 'takedown', title: 'Enchaîner single, double et body lock', detail: 'Ne jamais laisser le premier échec terminer la séquence.', energyCost: 21, modifier: 3 },

  { id: 'halfguard-elbows', plan: 'ground', title: 'Demi-garde lourde et coudes courts', detail: 'Aplatir l’adversaire et marquer sans perdre la position.', energyCost: 15, cutChance: .22, modifier: 2 },
  { id: 'mount-groundpound', plan: 'ground', title: 'Passer en montée et libérer le ground-and-pound', detail: 'Forcer les bras à s’ouvrir sous les frappes.', energyCost: 18, cutChance: .18, finishKind: 'ko', finishLabel: 'TKO · ground-and-pound' },
  { id: 'back-control', plan: 'ground', title: 'Prendre le dos et verrouiller le body triangle', detail: 'Épuiser les défenses avant de chercher le cou.', energyCost: 14, modifier: 3 },
  { id: 'rear-naked', plan: 'ground', title: 'Étranglement arrière sous le menton', detail: 'Masquer la main d’étranglement et fermer l’espace.', energyCost: 16, volatility: 14, finishKind: 'submission', finishLabel: 'Soumission · étranglement arrière' },
  { id: 'armtriangle', plan: 'ground', title: 'Triangle de bras depuis la montée', detail: 'Coincer l’épaule contre la carotide et passer du bon côté.', energyCost: 17, finishKind: 'submission', finishLabel: 'Soumission · triangle de bras' },
  { id: 'darce', plan: 'ground', title: 'D’Arce sur la tentative de relevé', detail: 'Enrouler le cou quand l’adversaire expose son bras.', energyCost: 17, volatility: 15, finishKind: 'submission', finishLabel: 'Soumission · D’Arce choke' },
  { id: 'anaconda', plan: 'ground', title: 'Anaconda choke après le snapdown', detail: 'Verrouiller bras et tête avant de rouler vers la finition.', energyCost: 18, volatility: 16, finishKind: 'submission', finishLabel: 'Soumission · anaconda choke' },
  { id: 'armbar', plan: 'ground', title: 'Clé de bras depuis la garde haute', detail: 'Casser la posture puis isoler le coude.', energyCost: 17, volatility: 16, finishKind: 'submission', finishLabel: 'Soumission · clé de bras' },
  { id: 'triangle', plan: 'ground', title: 'Triangle sur le bras laissé à l’intérieur', detail: 'Fermer les jambes et couper l’angle avant le slam.', energyCost: 17, volatility: 17, finishKind: 'submission', finishLabel: 'Soumission · triangle' },
  { id: 'kimura-trap', plan: 'ground', title: 'Kimura trap pour renverser et contrôler', detail: 'Utiliser la menace de clé pour prendre le dos.', energyCost: 15, modifier: 2 },
  { id: 'heelhook', plan: 'ground', title: 'Entrée en ashi garami et heel hook', detail: 'Attaquer la rotation du genou dans un échange très risqué.', energyCost: 18, volatility: 22, finishKind: 'submission', finishLabel: 'Soumission · heel hook' },
  { id: 'crucifix', plan: 'ground', title: 'Crucifix et coudes sans réponse', detail: 'Bloquer les deux bras avant d’accumuler les frappes.', energyCost: 18, cutChance: .26, finishKind: 'ko', finishLabel: 'TKO · crucifix' },

  { id: 'sprawl-uppercut', plan: 'counter', title: 'Sprawl lourd puis uppercut à la sortie', detail: 'Écraser l’entrée de lutte et punir le relevé.', energyCost: 13, modifier: 3 },
  { id: 'underhook-pivot', plan: 'counter', title: 'Underhook, pivot et retour au centre', detail: 'Refuser la cage sans gaspiller un échange de lutte.', energyCost: 10, modifier: 3 },
  { id: 'check-hook', plan: 'counter', title: 'Check hook sur l’avancée', detail: 'Céder l’angle tout en marquant la tempe.', energyCost: 11, modifier: 2 },
  { id: 'check-lowkick-cross', plan: 'counter', title: 'Checker le low kick et rendre la droite', detail: 'Faire payer chaque attaque de jambe.', energyCost: 11, legDamage: 1 },
  { id: 'catch-kick-sweep', plan: 'counter', title: 'Saisir le body kick et balayer l’appui', detail: 'Transformer une frappe en chute sans engager une lutte longue.', energyCost: 13, volatility: 13 },
  { id: 'frame-elbow-exit', plan: 'counter', title: 'Frame, coude et sortie de cage', detail: 'Créer l’espace avec l’avant-bras puis couper sur la séparation.', energyCost: 12, cutChance: .24 },
  { id: 'technical-standup', plan: 'counter', title: 'Garde fermée, butterfly hook et relevé technique', detail: 'Neutraliser le sol puis revenir dans une zone plus favorable.', energyCost: 12, modifier: 3 },
  { id: 'granby-backtake', plan: 'counter', title: 'Granby roll et reprise du dos', detail: 'Retourner une tentative de contrôle en transition offensive.', energyCost: 16, volatility: 17 },
  { id: 'pull-counter', plan: 'counter', title: 'Retrait du buste et droite en contre', detail: 'Faire manquer de quelques centimètres avant de toucher plein axe.', energyCost: 11, volatility: 14, finishKind: 'ko', finishLabel: 'KO · droite en contre' },
  { id: 'shell-reset', plan: 'counter', title: 'Garde haute, clinch court et reset', detail: 'Casser une séquence dangereuse et retrouver de l’air.', energyCost: 8, modifier: 2 },

  { id: 'attack-damaged-leg', plan: 'striking', title: 'Revenir sans relâche sur la jambe entamée', detail: 'L’adversaire change déjà d’appui : chaque calf kick réduit encore sa mobilité.', energyCost: 13, legDamage: 3, modifier: 6, finishKind: 'ko', finishLabel: 'TKO · low kicks' },
  { id: 'attack-open-cut', plan: 'striking', title: 'Insister sur l’arcade déjà ouverte', detail: 'Jab, coude court et crochet du même côté pour forcer le médecin à regarder.', energyCost: 15, cutChance: .65, injuryAttack: true, modifier: 6, volatility: 15, finishKind: 'ko', finishLabel: 'TKO · arrêt médical' },
  { id: 'spinning-elbow', plan: 'striking', title: 'Déclencher le coude retourné', detail: 'Lire la poursuite, pivoter au dernier instant et chercher le KO le plus spectaculaire du combat.', energyCost: 21, cutChance: .5, spectacular: true, volatility: 34, finishKind: 'ko', finishLabel: 'KO · coup de coude retourné' },
  { id: 'wheel-kick', plan: 'striking', title: 'Lancer le spinning wheel kick', detail: 'Masquer la rotation derrière un changement de garde et viser la tempe avec le talon.', energyCost: 23, spectacular: true, volatility: 37, finishKind: 'ko', finishLabel: 'KO · spinning wheel kick' },
  { id: 'guillotine-snap', plan: 'ground', title: 'Sauter sur la guillotine', detail: 'Profiter du changement de niveau pour enfermer le cou et finir avant la défense.', energyCost: 20, spectacular: true, volatility: 32, finishKind: 'submission', finishLabel: 'Soumission · guillotine' },
  { id: 'flying-armbar', plan: 'ground', title: 'Bondir sur la clé de bras volante', detail: 'Accrocher le bras depuis le clinch et basculer avant que l’adversaire retire son coude.', energyCost: 23, spectacular: true, volatility: 38, finishKind: 'submission', finishLabel: 'Soumission · clé de bras volante' },
  { id: 'twister-transition', plan: 'ground', title: 'Enchaîner vers le twister', detail: 'Partir du contrôle du dos, immobiliser la hanche puis attaquer la torsion la plus rare du MMA.', energyCost: 22, spectacular: true, volatility: 36, finishKind: 'submission', finishLabel: 'Soumission · twister' },
  { id: 'flying-knee', plan: 'striking', title: 'Armer le genou volant', detail: 'Anticiper l’entrée adverse et décoller au moment exact.', energyCost: 22, spectacular: true, volatility: 36, finishKind: 'ko', finishLabel: 'KO · genou volant' },
  { id: 'spinning-backfist', plan: 'striking', title: 'Cacher le spinning backfist', detail: 'Faire croire à une sortie d’angle avant de ramener le poing dans la rotation.', energyCost: 21, spectacular: true, volatility: 35, finishKind: 'ko', finishLabel: 'KO · spinning backfist' },
]

function getTechniqueById(id: string | undefined) {
  return mmaTechniqueLibrary.find((technique) => technique.id === id)
}

function pickTechnique(pool: MmaTechnique[], fight: ActiveFight, salt: number) {
  const history = new Set(fight.techniqueHistory ?? [])
  const fresh = pool.filter((technique) => !history.has(technique.id) && !technique.spectacular && !technique.injuryAttack && technique.id !== 'attack-damaged-leg')
  const candidates = fresh.length > 0 ? fresh : pool
  return candidates[seededIndex(fight.variationSeed ?? fight.opponent.length * 97, fight.round * 31 + salt, candidates.length)]
}

function techniqueToScenario(technique: MmaTechnique, id: RoundChoice, cue: string, baseModifier: number, baseVolatility: number): RoundScenario {
  return {
    id,
    plan: technique.plan,
    techniqueId: technique.id,
    title: technique.title,
    detail: technique.detail,
    cue,
    modifier: baseModifier + (technique.modifier ?? 0),
    volatility: technique.volatility ?? baseVolatility,
    energyCost: technique.energyCost,
    legDamage: technique.legDamage,
    bodyDamage: technique.bodyDamage,
    cutChance: technique.cutChance,
    injuryAttack: technique.injuryAttack,
    spectacular: technique.spectacular,
    finishKind: technique.finishKind,
    finishLabel: technique.finishLabel,
  }
}

function getRoundScenarios(styleId: string, fight: ActiveFight, domains: ReturnType<typeof getDomains>, badgeUnlocked: boolean): RoundScenario[] {
  const regular = mmaTechniqueLibrary.filter((technique) => !technique.spectacular && !technique.injuryAttack && technique.id !== 'attack-damaged-leg')
  const identityPlans: FightPlan[] = styleId === 'striking-school'
    ? ['striking', 'counter']
    : styleId === 'ground-school' ? ['takedown', 'ground'] : ['striking', 'takedown', 'ground', 'counter']
  const matchupPlans: Record<OpponentArchetype, FightPlan[]> = {
    Striker: ['takedown', 'ground', 'counter'],
    Lutteur: ['striking', 'counter', 'ground'],
    Grappler: ['striking', 'counter', 'takedown'],
    Complet: ['counter', 'striking', 'takedown', 'ground'],
  }
  const weakPlan = ([['striking', domains.striking], ['takedown', domains.wrestling], ['ground', domains.ground], ['counter', domains.defense]] as Array<[FightPlan, number]>).sort((a, b) => a[1] - b[1])[0][0]
  let identityTechnique = pickTechnique(regular.filter((technique) => identityPlans.includes(technique.plan)), fight, 3)
  let tacticalTechnique = pickTechnique(regular.filter((technique) => matchupPlans[fight.archetype].includes(technique.plan)), fight, 11)

  const earlyLegPool = ['inside-lowkick', 'outside-calfkick', 'lowkick-cross'].map((id) => getTechniqueById(id)!).filter(Boolean)
  const antiWrestlingPool = ['sprawl-uppercut', 'underhook-pivot', 'technical-standup', 'granby-backtake'].map((id) => getTechniqueById(id)!).filter(Boolean)
  const tacticalPreparation = fight.tacticalPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false }
  const nemesisPreparation = tacticalPreparation.nemesis
  const nemesisPlan = nemesisPreparation && getNemesisPlanBonus(nemesisPreparation, fight.opponent, nemesisPreparation.plan).score > 0
    ? nemesisPreparation.plan
    : null
  if (fight.archetype === 'Lutteur' && (fight.opponentLegDamage ?? 0) >= 2) {
    tacticalTechnique = getTechniqueById('attack-damaged-leg')!
  } else if (fight.archetype === 'Lutteur' && tacticalPreparation.lowKickGameplan >= 3 && fight.round <= 2) {
    const preparedLegPool = ['lowkick-cross', 'overhand-calf', 'outside-calfkick'].map((id) => getTechniqueById(id)!).filter(Boolean)
    tacticalTechnique = pickTechnique(preparedLegPool, fight, 19)
  } else if (fight.archetype === 'Lutteur' && tacticalPreparation.takedownDefense >= 3) {
    tacticalTechnique = pickTechnique(antiWrestlingPool, fight, 21)
  } else if (fight.archetype === 'Lutteur' && fight.round === 1) {
    tacticalTechnique = earlyLegPool[seededIndex(fight.variationSeed ?? 1, 19, earlyLegPool.length)]
  }
  if (fight.opponentCut) tacticalTechnique = getTechniqueById('attack-open-cut')!
  else if (nemesisPlan) tacticalTechnique = pickTechnique(regular.filter((technique) => technique.plan === nemesisPlan), fight, 29)
  if (tacticalTechnique.id === identityTechnique.id) {
    const preparedPool = nemesisPlan
      ? regular.filter((technique) => technique.plan === nemesisPlan && technique.id !== identityTechnique.id)
      : regular.filter((technique) => matchupPlans[fight.archetype].includes(technique.plan) && technique.id !== identityTechnique.id)
    tacticalTechnique = pickTechnique(preparedPool, fight, 17)
  }

  const spectacularTechnique = getTechniqueById(fight.spectacularTechniqueId)
    ?? getTechniqueById(styleId === 'ground-school' ? 'guillotine-snap' : styleId === 'striking-school' ? 'spinning-elbow' : 'flying-knee')!
  const spectacularOffered = fight.round === (fight.spectacularRound ?? 1) && !fight.spectacularUsed
  const styleBadgeEffect = getMmaStyleBadgeEffect(styleId)
  const badgePlanPool = styleId === 'mma-school' ? matchupPlans[fight.archetype] : styleBadgeEffect.chaosPlans
  const wildcardPool = badgeUnlocked
    ? regular.filter((technique) => badgePlanPool.includes(technique.plan))
    : regular.filter((technique) => technique.plan === weakPlan || technique.volatility && technique.volatility >= 15)
  const wildcardTechnique = spectacularOffered ? spectacularTechnique : pickTechnique(wildcardPool, fight, 23)

  const chaosScenario = techniqueToScenario(
    wildcardTechnique,
    'chaos',
    spectacularOffered ? 'TENTATIVE SPECTACULAIRE' : badgeUnlocked ? `BADGE · ${getMmaStyleBadge(styleId).title.toUpperCase()}` : 'PRISE DE RISQUE',
    badgeUnlocked ? styleBadgeEffect.scenarioModifier : -1,
    spectacularOffered ? 34 : 21,
  )
  if (badgeUnlocked) {
    chaosScenario.volatility = Math.max(8, Math.round(chaosScenario.volatility * styleBadgeEffect.volatilityMultiplier))
    chaosScenario.energyCost = Math.max(6, (chaosScenario.energyCost ?? 17) - styleBadgeEffect.energyDiscount)
  }

  const scenarios: RoundScenario[] = [
    techniqueToScenario(identityTechnique, 'identity', 'ARME NATURELLE', 2, 9),
    techniqueToScenario(tacticalTechnique, 'adverse', fight.opponentCut ? 'BLESSURE OUVERTE' : nemesisPlan ? 'PLAN ANTI-NÉMÉSIS' : (fight.opponentLegDamage ?? 0) >= 2 ? 'JAMBE FRAGILISÉE' : fight.round === 1 ? 'TRAVAIL D’USURE' : 'LECTURE DU MATCHUP', 0, 13),
    chaosScenario,
  ]
  const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]]
  return orders[seededIndex(fight.variationSeed ?? fight.opponent.length, fight.round + 47, orders.length)].map((index) => scenarios[index])
}

function getOpponentScoutHint(archetype: OpponentArchetype) {
  if (archetype === 'Striker') return 'Il est dangereux debout. La lutte devient sa faiblesse si vous possédez le niveau nécessaire pour finir la projection et conserver le contrôle.'
  if (archetype === 'Lutteur') return 'Les low kicks masqués peuvent détruire ses appuis. Lancés seuls sans défense de lutte préparée, ils peuvent au contraire lui offrir votre jambe et la projection.'
  if (archetype === 'Grappler') return 'Le sol est sa zone de confort. Les frappes à distance et les sorties rapides réduisent ses opportunités de soumission.'
  return 'Il ne présente aucune faiblesse évidente. La défense, les contres et l’adaptation de round en round prennent plus de valeur.'
}

export function estimateFightWinChance(
  styleId: string,
  domains: ReturnType<typeof getDomains>,
  opponentRating: number,
  archetype: OpponentArchetype,
  readiness: number,
  fatigue: number,
  confidence: number,
  teamTrust: number,
  recentResults: Array<'W' | 'L'>,
  totalRounds: number,
  injuryPenalty = 0,
  tacticalPreparation: FightCampPreparation = { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
  eliteCompleteness = 0,
  traits?: TraitScores,
  opponentName = '',
  winChanceCap = .86,
) {
  const playerEnergy = clamp(100 - Math.round(fatigue * .45) + Math.round((domains.cardio - 60) * .2), 35, 100)
  const mentalModifier = (confidence - 50) * .04
    + clamp((teamTrust - 65) * .025, -1.25, 1.5)
    - Math.min(1.25, getTrailingLosses(recentResults) * .45)
  const readinessModifier = clamp((readiness - 70) * .08, -7, 3)
  const fatigueModifier = -Math.max(0, fatigue - 35) * .05
  const planScores: Record<FightPlan, number> = { striking: domains.striking, takedown: domains.wrestling, ground: domains.ground, counter: domains.defense }
  const rounds = Math.max(1, totalRounds)
  const roundProbabilities: number[] = []

  for (let round = 1; round <= rounds; round += 1) {
    const previewFight: ActiveFight = {
      opponent: opponentName || 'Matchup preview', opponentRating, archetype, round, totalRounds: rounds,
      playerEnergy, opponentEnergy: 100, rounds: [], purse: 0,
      tacticalPreparation,
      eliteCompleteness,
    }
    const readableScenarios = getRoundScenarios(styleId, previewFight, domains, false).filter((scenario) => scenario.id !== 'chaos')
    const bestScenarioScore = Math.max(...readableScenarios.map((scenario) => (
      planScores[scenario.plan] + scenario.modifier + getScenarioMatchupModifier(scenario, previewFight, domains)
        + (traits ? getMmaProfileFightModifiers(traits, scenario.plan, round, rounds).scoreModifier : 0)
        + (scenario.id === 'adverse' ? getNemesisPlanBonus(tacticalPreparation.nemesis, previewFight.opponent, scenario.plan).score : 0)
    )))
    const expectedPlayerScore = bestScenarioScore
      + mentalModifier
      + readinessModifier
      + fatigueModifier
      - Math.max(0, fatigue - 45) * .012 * round
      - injuryPenalty
      + (playerEnergy - 70) * .08
    const expectedOpponentScore = opponentRating + (100 - 70) * .08
    roundProbabilities.push(clamp(.5 + (expectedPlayerScore - expectedOpponentScore) * .04, .12, winChanceCap))
  }

  if (rounds === 1) return Math.round(roundProbabilities[0] * 100)
  let distribution = [1]
  for (const probability of roundProbabilities) {
    const next = new Array(distribution.length + 1).fill(0)
    distribution.forEach((value, wins) => {
      next[wins] += value * (1 - probability)
      next[wins + 1] += value * probability
    })
    distribution = next
  }
  const requiredWins = Math.floor(rounds / 2) + 1
  const fightWinProbability = distribution.slice(requiredWins).reduce((sum, probability) => sum + probability, 0)
  return Math.round(Math.min(winChanceCap, fightWinProbability) * 100)
}

function nextStageIndex(current: number, record: RecordBook, won: boolean, overall: number) {
  const amateurFights = record.amateurWins + record.amateurLosses
  const amateurWinRate = amateurFights > 0 ? record.amateurWins / amateurFights : 0
  if (!won) {
    if (current === 2 && amateurFights >= 6 && amateurWinRate < .55) return 1
    if (current === 1 && amateurFights >= 4 && amateurWinRate < .5) return 0
    return current
  }
  if (current === 0 && record.amateurWins >= 2 && amateurWinRate >= .5 && overall >= 50) return 1
  if (current === 1 && record.amateurWins >= 4 && amateurWinRate >= .6 && overall >= 55) return 2
  if (current === 7) return 8
  return current
}

function scoreColor(value: number) {
  if (value >= 80) return '#f0c75e'
  if (value >= 68) return '#55c98a'
  if (value >= 56) return '#7db4e6'
  return '#e36a70'
}

export default function MmaCareerGame({ identity, style, physical, background, initialTraits, initialPersonality, onReturnToMenu, onArchiveCareer, progressSaveKey = defaultProgressSaveKey, onProgressSaved }: Props) {
  const [progress, setProgress] = useState<CareerProgress>(() => loadProgress(initialTraits, initialPersonality, progressSaveKey, background.country.id))
  const [showCareerFile, setShowCareerFile] = useState(false)
  const [showRetirementConfirmation, setShowRetirementConfirmation] = useState(false)
  const [decisionReveal, setDecisionReveal] = useState<DecisionReveal | null>(null)
  const travelPlan = getTravelPlan(background.country.id)

  useEffect(() => {
    if (!showRetirementConfirmation) return
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowRetirementConfirmation(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [showRetirementConfirmation])
  const waitingForTravel = Boolean(travelPlan && !progress.hostCountryId)
  const activeCountryId = progress.hostCountryId ?? background.country.id
  const leagueRoute = getMmaLeagueRoute(activeCountryId)
  const campCity = progress.trainingBaseCity ?? (progress.hostCountryId && travelPlan ? travelPlan.destinationCity : background.homeCity)
  const careerStages = useMemo(() => buildCareerStages(activeCountryId, waitingForTravel), [activeCountryId, waitingForTravel])
  const stage = careerStages[progress.stageIndex]
  const domains = useMemo(() => getDomains(progress.traits), [progress.traits])
  const overall = useMemo(() => getOverall(progress.traits), [progress.traits])
  const notoriety = progress.traits.notoriety
  const displayedNotoriety = Math.round(notoriety)
  const finances = progress.finances ?? { cash: 600, careerEarnings: 0, careerExpenses: 0, investments: 0 }
  const wealth = finances.cash + finances.investments
  const controversy = progress.controversy ?? 0
  const teamTrust = progress.teamTrust ?? 65
  const personality = progress.personality ?? initialPersonality
  const personalityProfile = getPersonalityArchetype(personality)
  const spendingProfile = getSpendingProfile(finances.luxuryChoices ?? 0, finances.luxurySpending ?? 0)
  const careerIdentity = getCareerIdentityModifiers(personality, progress.personalityBadges ?? [])
  const careerBadgeDefinitions = (progress.badges ?? []).map(getMmaBadgeDefinition)
  const activeCareerBadgeDefinitions = careerBadgeDefinitions.filter((badge) => badge.gameplayStatus === 'active')
  const honorificCareerBadgeDefinitions = careerBadgeDefinitions.filter((badge) => badge.gameplayStatus === 'honorific')
  const personalityLeaders = (Object.keys(personality) as PersonalityKey[]).sort((a, b) => personality[b] - personality[a]).slice(0, 3)
  const recoveryRequiredToFight = progress.fatigue > 72
  const retirementAge = progress.retirementAge ?? 42
  const careerStats = progress.careerStats ?? { peakStageIndex: progress.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
  const activeTitleReign = (careerStats.titleReigns ?? []).find((reign) => reign.endMonth === undefined && reign.league === progress.activeLeagueTitle)
  const fighterPotential = progress.fighterPotential ?? 78
  const privateRankingPoints = progress.privateRankingPoints ?? 0
  const privateRank = getPlayerPrivateRank(progress.record, privateRankingPoints)
  const gflRankingPoints = progress.gflRankingPoints ?? (progress.stageIndex === 5 ? privateRankingPoints : 0)
  const gflRank = getPlayerGflRank(gflRankingPoints)
  const utcRankingPoints = progress.utcRankingPoints ?? 0
  const utcRank = getPlayerUtcRank(utcRankingPoints)
  const playerLeagueRank = progress.stageIndex === 4
    ? privateRank
    : progress.stageIndex === 5
      ? gflRank
      : progress.stageIndex === 6
        ? utcRank
        : progress.stageIndex >= 7 ? 1 : null
  const currentRankedLeague = getRankedLeague(progress.stageIndex)
  const isCurrentLeagueChampion = Boolean(currentRankedLeague && progress.activeLeagueTitle === currentRankedLeague)
  const displayedPlayerLeagueRank = getLeagueStandingRank(playerLeagueRank, isCurrentLeagueChampion)
  const displayedPrivateRank = getLeagueStandingRank(privateRank, progress.activeLeagueTitle === 'private')
  const displayedGflRank = getLeagueStandingRank(gflRank, progress.activeLeagueTitle === 'gfl')
  const displayedUtcRank = getLeagueStandingRank(utcRank, progress.activeLeagueTitle === 'utc' || progress.stageIndex === 8)
  const currentLeagueDisplay = `${stage.shortName}${displayedPlayerLeagueRank !== null ? ` #${displayedPlayerLeagueRank}` : ''}`
  const starTier = getStarTier(progress.stageIndex, notoriety, wealth, playerLeagueRank, isCurrentLeagueChampion, progress.traits.popularity)
  const projectedLeagueTitleFight = isRankedLeagueTitleFight(
    progress.stageIndex,
    playerLeagueRank,
    progress.activeLeagueTitle,
    progress.stageIndex === 5 ? progress.gflTitleShotEarned : progress.stageIndex === 6 ? progress.utcTitleShotEarned : false,
  )
  const projectedTitleName = progress.stageIndex === 4
    ? `Ceinture ${leagueRoute.proPrivate}`
    : progress.stageIndex === 5
      ? 'Ceinture mondiale GFL'
      : 'Ceinture mondiale UTC'
  const bmfOfferPending = progress.bmfArc?.status === 'offered'
  const currentPurse = Math.round(getFightPurse(progress.stageIndex, notoriety, progress.record, careerStats, {
    rank: playerLeagueRank,
    isChampion: isCurrentLeagueChampion,
    isTitleFight: projectedLeagueTitleFight,
  }) * normalizeContractPurseMultiplier(progress.activeContract?.purseMultiplier))
  const age = getCareerAge(identity.age, progress.week)
  const narrativeContext: CareerNarrativeContext = {
    cash: finances.cash,
    wealth,
    notoriety,
    currentPurse,
    careerEarnings: finances.careerEarnings,
    isChampion: isCurrentLeagueChampion,
    age,
    currentMonth: progress.week,
    currentCountryId: activeCountryId,
    currentRank: playerLeagueRank,
    coachTier: progress.coachTier ?? 0,
    teamName: progress.teamName ?? 'Équipe du club formateur',
    totalWins: progress.record.amateurWins + progress.record.proWins,
    eventHistory: progress.eventHistory ?? [],
    categoryHistory: progress.questionCategoryHistory ?? [],
    activeInjury: progress.activeInjury ?? null,
    mediaBuzz: progress.mediaBuzz ?? 0,
    coachingArc: progress.coachingArc ?? { status: 'not-started', step: 0 },
    upcomingOpponentArchetype: progress.scheduledOpponent?.archetype ?? progress.pendingRematchOpponent?.archetype ?? null,
    fightCampPreparation: progress.fightCampPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
    relocationOffersSeen: progress.relocationOffersSeen ?? 0,
    relocationCount: progress.relocationCount ?? 0,
    relocationCooldownUntil: progress.relocationCooldownUntil ?? 0,
    investmentVentures: progress.investmentVentures ?? [],
    firstTitleMonth: careerStats.firstTitleMonth ?? null,
    utcTitleMonth: careerStats.utcTitleMonth ?? null,
    underworldDeal: progress.underworldDeal ?? null,
    downfallArc: progress.downfallArc ?? null,
    championCompanionSeen: progress.championCompanionSeen ?? false,
    underworldOfferSeen: progress.underworldOfferSeen ?? false,
    utcYachtSeen: progress.utcYachtSeen ?? false,
    utcYachtAttended: progress.utcYachtAttended ?? false,
    utcPowderSeen: progress.utcPowderSeen ?? false,
    isUtcChampion: progress.activeLeagueTitle === 'utc',
  }
  const standardQuestion = diversifyQuestionCopy(
    getCampQuestion(progress.week, progress.stageIndex, style.id, notoriety, wealth, controversy, careerStats, progress.lastMegaSponsorMonth ?? -999, progress.recentResults ?? [], progress.weeksSinceFight, progress.defeatReactionPending ?? false, recoveryRequiredToFight, progress.decisionCount ?? 0, activeCountryId, progress.countryEventSeen ?? false, narrativeContext),
    progress.decisionCount ?? 0,
    progress.questionTitleHistory ?? [],
  )
  const streetOrigin = isStreetCareerBackground(background)
  const streetFightCount = (progress.streetRecord?.wins ?? 0) + (progress.streetRecord?.losses ?? 0)
  const streetScoutHandled = (progress.eventHistory ?? []).includes('street-agent-scout')
  const streetOpeningPending = streetOrigin
    && progress.stageIndex <= 2
    && !progress.pendingContractOffer
    && (streetFightCount < 3 || !streetScoutHandled)
  const streetReturnEligible = streetOrigin
    && progress.week >= 96
    && progress.stageIndex >= 4
    && Boolean(progress.activeContract)
    && !(progress.eventHistory ?? []).includes('street-midcareer-return')
  const nemesisCampQuestion = !progress.activeInjury
    && !progress.pendingContractOffer
    && progress.bmfArc?.status !== 'offered'
    ? getNemesisCampQuestion(progress.fightHistory ?? [], progress.lastDefeatOpponent, progress.traits, progress.stageIndex, narrativeContext)
    : null
  const archetypeSignatureQuestion = getArchetypeSignatureQuestion(background.adolescence.id, progress.stageIndex, currentPurse)
  const archetypeSignatureEligible = Boolean(archetypeSignatureQuestion)
    && progress.week >= 72
    && progress.stageIndex >= 3
    && Boolean(progress.activeContract)
    && !progress.activeInjury
    && !progress.defeatReactionPending
    && !(progress.eventHistory ?? []).includes(archetypeSignatureQuestion!.eventId!)
  const currentQuestion = streetOpeningPending
    ? getStreetOriginQuestion(progress, background.homeCity)
    : streetReturnEligible
      ? getStreetReturnQuestion(progress.stageIndex, currentPurse)
      : nemesisCampQuestion
        ? nemesisCampQuestion
      : archetypeSignatureEligible
        ? archetypeSignatureQuestion!
      : standardQuestion
  const coachOfferChoice = currentQuestion.eventId?.startsWith('coach-')
    ? currentQuestion.choices.find((choice) => choice.coachTier !== undefined)
    : undefined
  const coachRefusalChoice = coachOfferChoice
    ? currentQuestion.choices.find((choice) => choice.id !== coachOfferChoice.id)
    : undefined
  const isCoachOffer = Boolean(coachOfferChoice && coachRefusalChoice)
  const isNemesisCampQuestion = Boolean(currentQuestion.eventId?.startsWith('nemesis-camp-'))
  const questionCategorySlug = getQuestionCategorySlug(currentQuestion.category)
  const financialNarrativeVisual = getFinancialNarrativeVisual(currentQuestion, activeCountryId, wealth)
  const largestCapitalMove = Math.max(0, ...currentQuestion.choices.map((choice) => Math.max(Math.abs(choice.money ?? 0), choice.investment ?? 0, choice.sponsorship ?? 0)))
  const showFinancialNarrativeVisual = Boolean(financialNarrativeVisual)
    && (currentQuestion.category === 'Finance' || currentQuestion.choices.some((choice) => choice.pureLuxuryExpense))
    && largestCapitalMove >= Math.max(2_500, wealth * .04)
  const careerDate = getCareerCalendar(progress.week)
  const cadence = getFightCadence(progress.stageIndex, privateRank, utcRank, gflRank, age)
  const careerBeatMonths = getCareerBeatMonths(progress.stageIndex)
  const fightMonths = progress.fightMonths ?? []
  const fightsInLast12Months = fightMonths.filter((month) => progress.week - month < 12).length
  const activeContract = progress.activeContract ?? null
  const pendingContractOffer = progress.pendingContractOffer ?? null
  const contractMarket = progress.contractMarket ?? null
  const isFreeAgent = Boolean(contractMarket && !activeContract)
  const currentLeaguePrestige = isFreeAgent ? 'minor' : getMmaLeaguePrestige(progress.stageIndex, activeContract?.league)
  const pendingOfferPrestige = pendingContractOffer ? getContractOfferPrestige(pendingContractOffer.kind) : currentLeaguePrestige
  const currentLeagueName = streetOpeningPending
    ? 'Circuit clandestin · combats de rue'
    : progress.bmfArc?.status === 'won'
    ? 'Champion BMF · UTC'
    : isFreeAgent ? 'Agent libre · Marché des contrats' : activeContract?.organization || stage.name
  const cadenceFightMonth = progress.week + cadence.minMonthsBetweenFights
  const scheduledFightMonth = progress.scheduledFightMonth ?? cadenceFightMonth
  const monthsUntilFight = Math.max(1, scheduledFightMonth - progress.week)
  const monthsUntilContractOffer = contractMarket ? Math.max(1, contractMarket.nextOfferMonth - progress.week) : careerBeatMonths
  const totalWins = progress.record.amateurWins + progress.record.proWins
  const totalLosses = progress.record.amateurLosses + progress.record.proLosses
  const opponentAnnouncementDelay = progress.opponentAnnouncementDelay ?? 0
  const opponentAnnounced = Boolean(progress.scheduledOpponent) || totalWins + totalLosses === 0 || progress.weeksSinceFight >= opponentAnnouncementDelay
  const monthsUntilOpponentAnnouncement = Math.max(1, opponentAnnouncementDelay - progress.weeksSinceFight)
  const currentDecisionMonths = waitingForTravel
    ? careerBeatMonths
    : isFreeAgent
      ? Math.min(careerBeatMonths, monthsUntilContractOffer)
      : Math.min(careerBeatMonths, monthsUntilFight, opponentAnnounced ? careerBeatMonths : monthsUntilOpponentAnnouncement)
  const scheduledFightDate = getCareerCalendar(scheduledFightMonth)
  const travelOfferAvailable = waitingForTravel && progress.week >= 3
  const careerWinRate = totalWins + totalLosses > 0 ? Math.round((totalWins / (totalWins + totalLosses)) * 100) : 0
  const rankedOpponent = getRankedOpponentSelection(progress.stageIndex, playerLeagueRank, progress.opponentSeed ?? 1, isCurrentLeagueChampion, projectedLeagueTitleFight, progress.entryMatchmakingRank ?? null)
  const generatedOpponentProfile = useMemo(() => generateOpponentProfile(
    progress.stageIndex,
    totalWins + totalLosses,
    progress.opponentHistory ?? [],
    rankedOpponent,
    progress.opponentSeed ?? 1,
    activeCountryId,
  ), [activeCountryId, playerLeagueRank, progress.opponentHistory, progress.opponentSeed, progress.stageIndex, rankedOpponent?.name, rankedOpponent?.rank, totalLosses, totalWins])
  const upcomingOpponentProfile = projectedLeagueTitleFight ? generatedOpponentProfile : progress.pendingRematchOpponent ?? generatedOpponentProfile
  const displayedOpponentProfile = progress.scheduledOpponent ?? upcomingOpponentProfile
  const rankedDisplayOpponent = opponentAnnounced && displayedOpponentProfile.ranking ? displayedOpponentProfile : null
  const mediaRivalSelection = getRankedOpponentSelection(progress.stageIndex, playerLeagueRank, (progress.opponentSeed ?? 1) + 811, false, false)
  const mediaRivalProfile = progress.scheduledOpponent ?? generateOpponentProfile(
    progress.stageIndex,
    totalWins + totalLosses,
    progress.opponentHistory ?? [],
    mediaRivalSelection,
    (progress.opponentSeed ?? 1) + 811,
    activeCountryId,
  )
  const upcomingOpponent = displayedOpponentProfile.name
  const upcomingOpponentRecord = displayedOpponentProfile.record
  const upcomingArchetype = displayedOpponentProfile.archetype
  const projectedFightFormat = projectedLeagueTitleFight ? 'title' : getFightFormat(progress.stageIndex, scheduledFightMonth, progress.lastMajorFightMonth, privateRank, gflRank, utcRank, progress.record, activeContract)
  const projectedRounds = projectedFightFormat === 'title' ? 5 : projectedFightFormat === 'major' ? 3 : 1
  const entryOpponentDifficulty = progress.entryMatchmakingRank !== null && progress.entryMatchmakingRank !== undefined
    ? progress.entryMatchmakingRank <= 5 ? 5 : progress.entryMatchmakingRank <= 10 ? 3 : 1
    : 0
  const proposedOpponentRating = progress.scheduledOpponentRating ?? calculateOpponentRating(progress, entryOpponentDifficulty)
  const activeInjuryPenalty = progress.activeInjury?.fightPenalty ?? 0
  const projectedCompleteness = getOpponentCompleteness(progress.stageIndex, playerLeagueRank, upcomingArchetype)
  const liveTacticalPreparation = progress.fightCampPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false }
  const estimatedWinChance = estimateFightWinChance(style.id, domains, proposedOpponentRating, upcomingArchetype, progress.readiness, progress.fatigue, progress.traits.confidence, teamTrust, progress.recentResults ?? [], projectedRounds, activeInjuryPenalty, liveTacticalPreparation, projectedCompleteness, progress.traits, upcomingOpponent, projectedLeagueTitleFight ? .72 : .86)
  const delayedInjuryPenalty = progress.activeInjury && scheduledFightMonth + 2 < progress.activeInjury.recoveryUntil ? activeInjuryPenalty : 0
  const delayedWinChance = estimateFightWinChance(style.id, domains, proposedOpponentRating, upcomingArchetype, clamp(progress.readiness + 20), clamp(progress.fatigue - 8), progress.traits.confidence, teamTrust - 2, progress.recentResults ?? [], projectedRounds, delayedInjuryPenalty, liveTacticalPreparation, projectedCompleteness, progress.traits, upcomingOpponent)
  const easierWinChance = estimateFightWinChance(style.id, domains, Math.max(stage.baseRating - 2, proposedOpponentRating - 5), upcomingArchetype, progress.readiness, progress.fatigue, progress.traits.confidence, teamTrust - 1, progress.recentResults ?? [], projectedRounds, activeInjuryPenalty, liveTacticalPreparation, projectedCompleteness, progress.traits, upcomingOpponent, projectedLeagueTitleFight ? .72 : .86)
  const fightOfferAvailable = progress.phase === 'training' && !streetOpeningPending && !streetReturnEligible && !pendingContractOffer && !bmfOfferPending && !isFreeAgent && !waitingForTravel && opponentAnnounced && !progress.scheduledOpponent
  const canRequestEasierOpponent = progress.stageIndex <= 3 || progress.stageIndex === 4 && !privateRank || progress.stageIndex === 5 && !gflRank

  useEffect(() => {
    localStorage.setItem(progressSaveKey, JSON.stringify(progress))
    onProgressSaved?.()
  }, [progress, progressSaveKey])

  useEffect(() => {
    if (progress.phase !== 'retired') return
    const stats = progress.careerStats ?? { peakStageIndex: progress.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
    const completedAge = progress.forcedRetirementReason || progress.voluntaryRetirement ? getCareerAge(identity.age, progress.week) : retirementAge
    const legacy = getLegacyResult(progress, completedAge)
    const liveFinances = progress.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
    saveLegendLeaderboardEntry({
      id: progress.careerId ?? createCareerId(),
      accountId: null,
      fighterName: `${identity.firstName} ${identity.lastName}`,
      nickname: progress.fighterNickname ?? null,
      countryName: background.country.title,
      score: legacy.score,
      wins: progress.record.amateurWins + progress.record.proWins,
      losses: progress.record.amateurLosses + progress.record.proLosses,
      proWins: progress.record.proWins,
      proLosses: progress.record.proLosses,
      belts: stats.belts,
      titleDefenses: stats.titleDefenses,
      peakLeague: careerStages[stats.peakStageIndex]?.name ?? careerStages.at(-1)?.name ?? 'Circuit amateur',
      fortune: Math.round(liveFinances.cash + liveFinances.investments),
      completedAt: new Date().toISOString(),
    })
  }, [background.country.title, careerStages, identity.age, identity.firstName, identity.lastName, progress, retirementAge])

  useEffect(() => {
    if (progress.phase !== 'retired' || progress.voluntaryRetirement || !isBoxingCrossoverEligible(progress, retirementAge)) return
    setProgress((current) => {
      if (current.phase !== 'retired' || !isBoxingCrossoverEligible(current, retirementAge)) return current
      const boxingCrossover = createBoxingCrossover(physical.weightClass.id, current.traits)
      return {
        ...current,
        phase: 'boxing-offer',
        boxingCrossover,
        journal: [
          `CROSSOVER HISTORIQUE · ${boxingCrossover.opponent}, champion ${boxingCrossover.division}, propose un combat de boxe en douze rounds pour ${formatUsd(boxingCrossover.purseUsd)}.`,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }, [physical.weightClass.id, progress.phase, progress.voluntaryRetirement, retirementAge])

  useEffect(() => {
    const contract = progress.activeContract
    const recruitmentDecision = evaluateUtcRecruitment({
      professionalWins: progress.record.proWins,
      professionalLosses: progress.record.proLosses,
      overall: getOverall(progress.traits) - (style.id === 'mma-school' ? 1 : 0),
      notoriety: progress.traits.notoriety,
      gflRank: getPlayerGflRank(progress.gflRankingPoints ?? 0),
      isGflChampion: progress.activeLeagueTitle === 'gfl',
      gflContractCompleted: contract?.league === 'gfl' ? contract.completed : 0,
      gflContractWins: contract?.league === 'gfl' ? contract.wins : 0,
      gflContractTotal: contract?.league === 'gfl' ? contract.totalFights : 5,
      gflFinishes: progress.gflFinishes,
      gflRecentResults: progress.gflRecentResults,
      hasPromisingProspectBadge: (progress.badges ?? []).includes(promisingProspectBadge),
      hasEliteSpecialty: hasEliteMmaSpecialty(style.id, progress.traits, 'utc'),
      age: getCareerAge(identity.age, progress.week),
      currentMonth: progress.week,
      utcReentryBlockedUntil: progress.utcReentryBlockedUntil,
      utcApproachCooldownUntil: progress.utcApproachCooldownUntil,
      recruitmentAttempts: progress.utcRecruitmentAttempts,
    })
    if (
      progress.phase !== 'training'
      || progress.stageIndex !== 5
      || progress.activeLeagueTitle !== 'gfl'
      || contract?.league !== 'gfl'
      || (progress.pendingContractOffer && progress.pendingContractOffer.kind !== 'gfl-renewal')
      || progress.contractMarket
      || !recruitmentDecision.eligible
    ) return
    logUtcRecruitmentDecision(recruitmentDecision)

    setProgress((current) => {
      if ((current.pendingContractOffer && current.pendingContractOffer.kind !== 'gfl-renewal') || current.stageIndex !== 5 || current.activeLeagueTitle !== 'gfl' || current.activeContract?.league !== 'gfl') return current
      const proRecord = `${current.record.proWins}-${current.record.proLosses}`
      const winRate = Math.round(getProfessionalWinRate(current.record) * 100)
      const proposedPurseMultiplier = 1.25
      const contractCompleted = current.activeContract.completed >= current.activeContract.totalFights
      return {
        ...current,
        pendingContractOffer: {
          kind: contractCompleted ? 'utc-entry' : 'utc-buyout',
          title: 'L’UTC veut recruter le champion GFL',
          detail: `Le titre GFL et le palmarès professionnel de ${proRecord} (${winRate} %) imposent une offre immédiate. ${contractCompleted ? 'Le contrat GFL est arrivé à son terme.' : `L’UTC propose de racheter les ${current.activeContract.totalFights - current.activeContract.completed} combats GFL restants.`}`,
          organization: 'UTC · United Titan Championship',
          proposedFights: 5,
          proposedPurseMultiplier,
          proposedPursePerFight: Math.round(getFightPurse(6, current.traits.notoriety, current.record, current.careerStats) * proposedPurseMultiplier),
          alternativeOrganization: contractCompleted ? 'GFL · Global Fighters League' : undefined,
          alternativeDetail: contractCompleted ? 'Défendre la ceinture GFL avec un nouveau contrat de cinq combats.' : undefined,
          alternativeFights: contractCompleted ? 5 : undefined,
          alternativePurseMultiplier: contractCompleted ? 1.15 : undefined,
          alternativePursePerFight: contractCompleted ? Math.round(getFightPurse(5, current.traits.notoriety, current.record, current.careerStats, { rank: 1, isChampion: true, isTitleFight: true }) * 1.15) : undefined,
        },
        journal: [`APPROCHE UTC · Le champion GFL ${proRecord} reçoit une offre de rachat de contrat.`, ...current.journal].slice(0, 6),
      }
    })
  }, [identity.age, progress])

  useEffect(() => {
    const stats = progress.careerStats
    const hasBadBoyBadge = (progress.personalityBadges ?? []).includes('Bad Boy')
    const eligibleAfterTitleFailure = (stats?.utcTitleFailures ?? 0) > 0
      && progress.week >= (stats?.lastUtcTitleFailureMonth ?? 0) + 1
    const eligibleAsUtcChampion = progress.activeLeagueTitle === 'utc'
    const establishedUtcFighter = (progress.majorLeagueWins ?? 0) >= 6
    const bmfHeat = Math.min(3, Math.floor((progress.controversy ?? 0) / 12))
      + Math.min(1, Math.floor((progress.record.kos + progress.record.submissions) / 8))
      + Math.min(2, Math.floor((progress.majorLeagueWins ?? 0) / 4))
      + (eligibleAfterTitleFailure ? 2 : 0)
      + (eligibleAsUtcChampion ? 2 : 0)
      + (establishedUtcFighter ? 2 : 0)
    if (!canOfferBmfChampionship({
      hasBadBoyBadge,
      bmfHeat,
      notoriety: progress.traits.notoriety,
      hasUtcTitleFailure: eligibleAfterTitleFailure,
      isUtcChampion: eligibleAsUtcChampion,
      isEstablishedUtcFighter: establishedUtcFighter,
      isUnderUtcContract: progress.phase === 'training' && progress.activeContract?.league === 'utc',
      hasPendingDecision: Boolean(progress.pendingContractOffer || progress.contractMarket || progress.scheduledOpponent),
      alreadyHandled: Boolean(progress.bmfArc),
    })) return

    setProgress((current) => {
      if (current.bmfArc || current.phase !== 'training' || current.activeContract?.league !== 'utc') return current
      const opponent = createBmfOpponent((current.opponentSeed ?? 1) + current.week * 113, current.opponentHistory ?? [])
      return {
        ...current,
        bmfArc: {
          status: 'offered',
          offeredMonth: current.week,
          opponent,
          cashPrizeUsd: bmfCashPrizeUsd,
          purseEur: roundFinancialAmount(bmfCashPrizeUsd * bmfUsdToEur / 2),
          eligibility: current.activeLeagueTitle === 'utc' ? 'utc-double-belt' : 'utc-title-failure',
        },
        journal: [
          `OFFRE BMF · L’UTC propose ${opponent.name} sur cinq rounds pour un cashprize maximal de ${formatUsd(bmfCashPrizeUsd)}. Vos finitions, votre parcours UTC et la tension médiatique ont rendu ce combat inévitable.`,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }, [progress.activeContract, progress.activeLeagueTitle, progress.bmfArc, progress.careerStats, progress.contractMarket, progress.controversy, progress.majorLeagueWins, progress.pendingContractOffer, progress.personalityBadges, progress.phase, progress.record.kos, progress.record.submissions, progress.scheduledOpponent, progress.traits.notoriety, progress.week])

  useEffect(() => {
    if (progress.phase === 'training') window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [progress.phase, progress.decisionCount])

  function calculateOpponentRating(current: CareerProgress, adjustment = 0) {
    const trailingLosses = getTrailingLosses(current.recentResults ?? [])
    if (current.activeContract?.entryPath === 'street-probation' && current.activeContract.completed < 2) {
      return getStreetProbationOpponentRating(getOverall(current.traits), current.activeContract.completed) + adjustment
    }
    const livePrivateRank = getPlayerPrivateRank(current.record, current.privateRankingPoints)
    const liveGflRank = getPlayerGflRank(current.gflRankingPoints ?? (current.stageIndex === 5 ? current.privateRankingPoints ?? 0 : 0))
    const liveUtcRank = getPlayerUtcRank(current.utcRankingPoints ?? 0)
    const relevantWins = current.stageIndex <= 2
      ? current.record.amateurWins
      : current.stageIndex <= 4
        ? current.stageIndex === 3 ? current.record.proWins : Math.max(0, current.record.proWins - 3)
        : current.activeContract?.wins ?? 0
    const experienceBonus = Math.min(current.stageIndex <= 2 ? 4 : 3, relevantWins)
    const currentAge = getCareerAge(identity.age, current.week)
    const youngChampionMomentum = current.stageIndex === 8
      ? currentAge < 36 ? 6 : currentAge < 38 ? 4 : 2
      : 0
    const rawRating = careerStages[current.stageIndex].baseRating
      + experienceBonus
      + Math.min(6, Math.floor((current.controversy ?? 0) / 12))
      + (current.stageIndex === 4 && livePrivateRank ? Math.max(0, Math.floor((16 - livePrivateRank) / 3)) : 0)
      + (current.stageIndex === 5 && liveGflRank ? Math.max(0, Math.floor((16 - liveGflRank) / 3)) : 0)
      + (current.stageIndex === 6 && liveUtcRank ? Math.max(0, Math.floor((16 - liveUtcRank) / 3)) : 0)
      + (current.stageIndex >= 7 ? 2 : 0)
      - (current.stageIndex <= 4 ? Math.min(4, trailingLosses) : 0)
      - youngChampionMomentum
      + seededIndex(current.opponentSeed ?? 1, 43, 4) - 1
      + adjustment
    return getEarlyCareerMatchmakingRating(
      rawRating,
      current.stageIndex,
      getOverall(current.traits),
      current.record.amateurWins + current.record.amateurLosses,
      style.id,
    )
  }

  function createScheduledFight(current: CareerProgress): ActiveFight {
    const specialBmfFight = current.bmfArc?.status === 'scheduled' ? current.bmfArc : null
    const livePrivateRank = getPlayerPrivateRank(current.record, current.privateRankingPoints)
    const liveGflRank = getPlayerGflRank(current.gflRankingPoints ?? (current.stageIndex === 5 ? current.privateRankingPoints ?? 0 : 0))
    const liveUtcRank = getPlayerUtcRank(current.utcRankingPoints ?? 0)
    const liveLeague = getRankedLeague(current.stageIndex)
    const livePlayerRank = current.stageIndex === 4
      ? livePrivateRank
      : current.stageIndex === 5
        ? liveGflRank
        : current.stageIndex === 6
          ? liveUtcRank
          : current.stageIndex >= 7 ? 1 : null
    const defendingTitle = Boolean(liveLeague && current.activeLeagueTitle === liveLeague)
    const leagueTitleFight = isRankedLeagueTitleFight(
      current.stageIndex,
      livePlayerRank,
      current.activeLeagueTitle,
      current.stageIndex === 5 ? current.gflTitleShotEarned : current.stageIndex === 6 ? current.utcTitleShotEarned : false,
    )
    const fightFormat = specialBmfFight || leagueTitleFight ? 'title' : getFightFormat(current.stageIndex, current.week, current.lastMajorFightMonth, livePrivateRank, liveGflRank, liveUtcRank, current.record, current.activeContract ?? null)
    const totalRounds = fightFormat === 'title' ? 5 : fightFormat === 'major' ? 3 : 1
    const fightOpponent = specialBmfFight?.opponent
      ?? (leagueTitleFight && !defendingTitle ? upcomingOpponentProfile : current.scheduledOpponent ?? current.pendingRematchOpponent ?? upcomingOpponentProfile)
    const liveDomains = getDomains(current.traits)
    const championshipName = liveLeague ? getMmaBeltName(liveLeague, leagueRoute.proPrivate) : undefined
    const variationSeed = current.opponentSeed ?? Math.floor(Math.random() * 2_147_483_647)
    const spectacularPool = ['flying-knee', 'spinning-backfist', 'wheel-kick', 'flying-armbar']
    const spectacularTechniqueId = style.id === 'ground-school'
      ? 'guillotine-snap'
      : style.id === 'striking-school'
        ? 'spinning-elbow'
        : spectacularPool[seededIndex(variationSeed, 79, spectacularPool.length)]

    return {
      opponent: fightOpponent.name,
      opponentRecord: leagueTitleFight && !defendingTitle ? markOpponentAsLeagueChampion(fightOpponent.record, liveLeague) : fightOpponent.record,
      opponentRating: specialBmfFight
        ? Math.max(current.activeLeagueTitle === 'utc' ? 95 : 92, current.scheduledOpponentRating ?? 0)
        : (current.scheduledOpponentRating ?? calculateOpponentRating(current))
          + (leagueTitleFight && liveLeague === 'gfl' ? 9 : leagueTitleFight && liveLeague === 'utc' && !defendingTitle ? 6 : 0),
      archetype: fightOpponent.archetype,
      round: 1,
      totalRounds,
      playerEnergy: clamp(100 - Math.round(current.fatigue * 0.45) + Math.round((liveDomains.cardio - 60) * 0.2) - (current.activeInjury?.fightPenalty ?? 0), 25, 100),
      opponentEnergy: 100,
      rounds: [],
      purse: specialBmfFight
        ? specialBmfFight.purseEur
        : Math.round(getFightPurse(current.stageIndex, current.traits.notoriety, current.record, current.careerStats, {
          rank: livePlayerRank,
          isChampion: defendingTitle,
          isTitleFight: leagueTitleFight,
        }) * normalizeContractPurseMultiplier(current.activeContract?.purseMultiplier) * (current.scheduledFightType === 'easier' ? .82 : 1)),
      format: fightFormat,
      matchmakingTier: current.scheduledFightType ?? 'standard',
      championshipLeague: !specialBmfFight && leagueTitleFight && liveLeague ? liveLeague : undefined,
      championshipName: !specialBmfFight && leagueTitleFight ? championshipName : specialBmfFight ? 'Ceinture BMF · « Baddest Motherfucker »' : undefined,
      titleDefense: !specialBmfFight && leagueTitleFight && defendingTitle,
      specialChampionship: specialBmfFight ? 'bmf' : undefined,
      specialCashPrizeUsd: specialBmfFight?.cashPrizeUsd,
      variationSeed,
      spectacularRound: 1 + seededIndex(variationSeed, 83, totalRounds),
      spectacularTechniqueId,
      spectacularUsed: false,
      opponentLegDamage: 0,
      opponentBodyDamage: 0,
      opponentCut: false,
      cutProne: seededIndex(variationSeed, 89, 100) < 34,
      techniqueHistory: [],
      tacticalPreparation: current.fightCampPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
      eliteCompleteness: getOpponentCompleteness(current.stageIndex, livePlayerRank, fightOpponent.archetype),
    }
  }

  function createFreeAgentOffer(current: CareerProgress, market: ContractMarket): ContractOffer {
    const waitPenalty = Math.max(.72, 1 - market.declinedOffers * .08)
    const offeredLeague = getAvailableContractMarketLeague(market.targetLeague, current.week, market.leagueCooldowns)
    const marketRank = offeredLeague === 'private'
      ? getPlayerPrivateRank(current.record, current.privateRankingPoints)
      : offeredLeague === 'gfl'
        ? getPlayerGflRank(current.gflRankingPoints ?? 0)
        : offeredLeague === 'utc' ? getPlayerUtcRank(current.utcRankingPoints ?? 0) : null
    if (offeredLeague === 'national') {
      const organization = getAlternativeContractOrganization('national', leagueRoute.countryName, market.declinedOffers, market.declinedOrganizations)
      const purseMultiplier = Math.round(.9 * waitPenalty * 100) / 100
      return {
        kind: 'national-entry',
        source: 'free-agent',
        title: `${organization} se positionne`,
        detail: `Après plusieurs semaines de prospection, un promoteur concurrent propose trois combats. Refuser reste possible, mais prolonge l'inactivité et peut réduire la valeur de la prochaine offre.`,
        organization,
        proposedFights: 3,
        proposedPurseMultiplier: purseMultiplier,
        proposedPursePerFight: Math.round(getFightPurse(3, current.traits.notoriety, current.record, current.careerStats) * purseMultiplier),
      }
    }
    if (offeredLeague === 'private') {
      const organization = getAlternativeContractOrganization('private', leagueRoute.countryName, market.declinedOffers, market.declinedOrganizations)
      const purseMultiplier = Math.round(.96 * waitPenalty * 100) / 100
      return {
        kind: 'private-entry',
        source: 'free-agent',
        title: `${organization} ouvre les négociations`,
        detail: `${market.targetLeague === 'gfl' ? 'La GFL reste en retrait après le refus précédent. ' : ''}Cette ligue privée concurrente offre trois combats. Le classement doit être reconstruit sous une nouvelle bannière ; attendre davantage expose le combattant à l’inactivité et à une offre moins avantageuse.`,
        organization,
        proposedFights: 3,
        proposedPurseMultiplier: purseMultiplier,
        proposedPursePerFight: Math.round(getFightPurse(4, current.traits.notoriety, current.record, current.careerStats, { rank: marketRank }) * purseMultiplier),
      }
    }
    if (offeredLeague === 'gfl') {
      const purseMultiplier = Math.round(1.02 * waitPenalty * 100) / 100
      return {
        kind: 'gfl-entry',
        source: 'free-agent',
        title: 'La GFL ouvre de nouvelles négociations',
        detail: `Après la période de gel imposée par le refus précédent, la GFL présente un contrat remanié de cinq combats.`,
        organization: 'GFL · Global Fighters League',
        proposedFights: 5,
        proposedPurseMultiplier: purseMultiplier,
        proposedPursePerFight: Math.round(getFightPurse(5, current.traits.notoriety, current.record, current.careerStats, { rank: marketRank }) * purseMultiplier),
      }
    }
    const purseMultiplier = Math.round(1.08 * waitPenalty * 100) / 100
    return {
      kind: 'utc-entry',
      source: 'free-agent',
      title: 'L’UTC rouvre les négociations',
      detail: `Après une longue période de gel, l’élite mondiale rouvre le dossier avec un contrat de cinq combats. Cette proposition doit être acceptée explicitement.`,
      organization: 'UTC · United Titan Championship',
      proposedFights: 5,
      proposedPurseMultiplier: purseMultiplier,
      proposedPursePerFight: Math.round(getFightPurse(6, current.traits.notoriety, current.record, current.careerStats, { rank: marketRank }) * purseMultiplier),
    }
  }

  function enterContractMarket(current: CareerProgress, targetLeague: ContractMarket['targetLeague'], message: string, refusedOffer?: ContractOffer): CareerProgress {
    const stageIndex = targetLeague === 'national' ? 3 : targetLeague === 'private' ? 4 : targetLeague === 'gfl' ? 5 : 6
    const vacatedTitleStats = closeTitleReign(current.careerStats, current.activeLeagueTitle, current.week)
    const declinedOffers = refusedOffer ? 1 : 0
    const leagueCooldowns: ContractLeagueCooldowns = {}
    const refusedMajorLeague = refusedOffer?.kind.startsWith('gfl') ? 'gfl' : refusedOffer?.kind.startsWith('utc') ? 'utc' : null
    if (refusedMajorLeague) {
      leagueCooldowns[refusedMajorLeague] = current.week + getMajorLeagueRefusalCooldown(refusedMajorLeague, declinedOffers)
    }
    return {
      ...current,
      activeLeagueTitle: null,
      careerStats: vacatedTitleStats,
      stageIndex,
      activeContract: null,
      pendingContractOffer: null,
      contractMarket: {
        targetLeague,
        nextOfferMonth: current.week + getContractMarketWaitMonths(declinedOffers),
        declinedOffers,
        questionsBeforeNextOffer: getContractMarketQuestionsBeforeOffer(declinedOffers),
        declinedOrganizations: refusedOffer?.organization ? [refusedOffer.organization] : [],
        leagueCooldowns,
      },
      scheduledFightMonth: undefined,
      journal: [
        message,
        `AGENT LIBRE · Le marché sera sondé pendant au moins ${getContractMarketWaitMonths(declinedOffers)} mois et ${getContractMarketQuestionsBeforeOffer(declinedOffers)} décisions de carrière. Aucun combat ne peut être programmé sans signature.`,
        ...current.journal,
      ].slice(0, 6),
    }
  }

  function answerFightOffer(action: 'accept' | 'delay' | 'easier' | 'decline') {
    if (!fightOfferAvailable) return
    setProgress((current) => {
      const liveTotalFights = current.record.amateurWins + current.record.amateurLosses + current.record.proWins + current.record.proLosses
      const livePrivateRank = getPlayerPrivateRank(current.record, current.privateRankingPoints)
      const liveGflRank = getPlayerGflRank(current.gflRankingPoints ?? (current.stageIndex === 5 ? current.privateRankingPoints ?? 0 : 0))
      const liveUtcRank = getPlayerUtcRank(current.utcRankingPoints ?? 0)
      const livePlayerRank = current.stageIndex === 4
        ? livePrivateRank
        : current.stageIndex === 5
          ? liveGflRank
          : current.stageIndex === 6
            ? liveUtcRank
            : current.stageIndex >= 7 ? 1 : null
      const liveLeague = getRankedLeague(current.stageIndex)
      const liveChampion = Boolean(liveLeague && current.activeLeagueTitle === liveLeague)
      const liveTitleFight = isRankedLeagueTitleFight(
        current.stageIndex,
        livePlayerRank,
        current.activeLeagueTitle,
        current.stageIndex === 5 ? current.gflTitleShotEarned : current.stageIndex === 6 ? current.utcTitleShotEarned : false,
      )
      const liveRankedOpponent = getRankedOpponentSelection(current.stageIndex, livePlayerRank, current.opponentSeed ?? 1, liveChampion, liveTitleFight, current.entryMatchmakingRank ?? null)
      const rankedProposedProfile = generateOpponentProfile(
        current.stageIndex,
        liveTotalFights,
        current.opponentHistory ?? [],
        liveRankedOpponent,
        current.opponentSeed ?? 1,
        activeCountryId,
      )
      const proposedProfile = liveTitleFight ? rankedProposedProfile : current.pendingRematchOpponent ?? rankedProposedProfile
      const entryOpponentDifficulty = current.entryMatchmakingRank !== null && current.entryMatchmakingRank !== undefined
        ? current.entryMatchmakingRank <= 5 ? 5 : current.entryMatchmakingRank <= 10 ? 3 : 1
        : 0
      const proposedRating = current.pendingRematchOpponent && current.scheduledOpponentRating !== null && current.scheduledOpponentRating !== undefined
        ? current.scheduledOpponentRating
        : calculateOpponentRating(current, entryOpponentDifficulty)

      if (action === 'decline') {
        const nextDelay = 2 + Math.min(2, current.fightOfferDeclines ?? 0)
        return {
          ...current,
          scheduledOpponent: null,
          scheduledOpponentRating: null,
          scheduledFightType: null,
          pendingRematchOpponent: null,
          opponentSeed: Math.floor(Math.random() * 2_147_483_647),
          opponentAnnouncementDelay: current.weeksSinceFight + nextDelay,
          scheduledFightMonth: Math.max(current.scheduledFightMonth ?? current.week, current.week + nextDelay + 1),
          fightOfferDeclines: (current.fightOfferDeclines ?? 0) + 1,
          entryMatchmakingRank: null,
          traits: { ...current.traits, notoriety: clamp(current.traits.notoriety - 1, 0, 100) },
          teamTrust: clamp((current.teamTrust ?? 65) - 4),
          journal: [
            `COMBAT REFUSÉ · ${proposedProfile.name} est écarté. Le promoteur cherchera une nouvelle opposition sous ${nextDelay} mois.`,
            'CONTREPARTIE · Inactivité prolongée, notoriété -1 et confiance du staff -4.',
            ...current.journal,
          ].slice(0, 6),
        }
      }

      let selectedProfile = proposedProfile
      let selectedRating = proposedRating
      let selectedType: CareerProgress['scheduledFightType'] = action === 'delay' ? 'delayed' : 'standard'
      let scheduledMonth = Math.max(current.scheduledFightMonth ?? current.week + 1, current.week + 1)
      let journalMessage = `COMBAT ACCEPTÉ · ${proposedProfile.name} en ${getCareerCalendar(scheduledMonth).label}.`
      let traits = current.traits
      let teamTrust = current.teamTrust ?? 65

      if (action === 'delay') {
        scheduledMonth += 2
        teamTrust = clamp(teamTrust - 2)
        journalMessage = `COMBAT NÉGOCIÉ · ${proposedProfile.name} accepte un report en ${getCareerCalendar(scheduledMonth).label}. Deux mois de préparation supplémentaires sont obtenus.`
      } else if (action === 'easier') {
        const alternateSeed = ((current.opponentSeed ?? 1) + 104_729) >>> 0
        selectedProfile = generateOpponentProfile(current.stageIndex, liveTotalFights, current.opponentHistory ?? [], null, alternateSeed, activeCountryId)
        selectedRating = Math.max(careerStages[current.stageIndex].baseRating - 2, proposedRating - 5)
        selectedType = 'easier'
        scheduledMonth = Math.max(scheduledMonth, current.week + 2)
        traits = { ...current.traits, notoriety: clamp(current.traits.notoriety - 2, 0, 100) }
        teamTrust = clamp(teamTrust - 1)
        journalMessage = `ADVERSAIRE PLUS ABORDABLE · Le combat contre ${selectedProfile.name} est accepté pour ${getCareerCalendar(scheduledMonth).label}. Le ${getFightPayTerm(Math.round(currentPurse * .82))} est réduit, tout comme la progression possible au classement.`
      }

      return {
        ...current,
        scheduledOpponent: selectedProfile,
        scheduledOpponentRating: selectedRating,
        scheduledFightType: selectedType,
        scheduledFightMonth: scheduledMonth,
        opponentAnnouncementDelay: 0,
        fightOfferDeclines: 0,
        entryMatchmakingRank: null,
        fightCampPreparation: action === 'easier'
          ? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false }
          : current.fightCampPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
        traits,
        teamTrust,
        journal: [journalMessage, ...current.journal].slice(0, 6),
      }
    })
  }

  function acceptBmfOffer() {
    setProgress((current) => {
      const arc = current.bmfArc
      if (!arc || arc.status !== 'offered' || current.phase !== 'training') return current
      const fightMonth = Math.max(current.week + 4, current.scheduledFightMonth ?? current.week + 4)
      return {
        ...current,
        bmfArc: { ...arc, status: 'scheduled' },
        scheduledFightMonth: fightMonth,
        scheduledOpponent: arc.opponent,
        scheduledOpponentRating: current.activeLeagueTitle === 'utc' ? 95 : 92,
        scheduledFightType: 'standard',
        opponentAnnouncementDelay: 0,
        fightOfferDeclines: 0,
        journal: [
          `BMF SIGNÉE · ${arc.opponent.name} vous attend en ${getCareerCalendar(fightMonth).label}. Cinq rounds pour le titre « Baddest Motherfucker » et jusqu’à ${formatUsd(arc.cashPrizeUsd)}.`,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function declineBmfOffer() {
    setProgress((current) => {
      const arc = current.bmfArc
      if (!arc || arc.status !== 'offered' || current.phase !== 'training') return current
      return {
        ...current,
        bmfArc: { ...arc, status: 'declined' },
        traits: { ...current.traits, notoriety: clamp(current.traits.notoriety - 3) },
        journal: ['BMF REFUSÉE · Vous protégez votre trajectoire sportive, mais renoncez définitivement à la ceinture spéciale et perdez une partie de votre aura Bad Boy.', ...current.journal].slice(0, 6),
      }
    })
  }

  function answerCampQuestion(choice: CampQuestionChoice) {
    if (progress.phase !== 'training' || pendingContractOffer || bmfOfferPending || fightOfferAvailable || (choice.money ?? 0) < 0 && finances.cash < Math.abs(choice.money ?? 0) || finances.cash < (choice.minimumCash ?? 0)) return
    const choiceTone = getChoiceTone(choice, currentQuestion.choices)
    setDecisionReveal({
      questionCategory: currentQuestion.category,
      questionTitle: currentQuestion.title,
      answerTitle: choice.title,
      answerDetail: choice.detail,
      tone: choiceTone.tone,
      toneLabel: choiceTone.label,
      before: {
        traits: { ...progress.traits },
        readiness: progress.readiness,
        fatigue: progress.fatigue,
        cash: finances.cash,
        investments: finances.investments,
        teamTrust,
        controversy,
        badges: [...new Set([
          ...(progress.badges ?? []),
          ...(progress.personalityBadgeHistory ?? []),
          ...(progress.personalityBadges ?? []),
        ])],
        followers: progress.followers ?? getFollowerCount(progress.traits.notoriety),
        injuryName: progress.activeInjury?.name ?? null,
      },
    })
    setProgress((current) => {
      const traits = { ...current.traits }
      const currentPersonality = current.personality ?? initialPersonality
      const reactionFit = getReactionFit(currentPersonality, choice.reaction)
      const careerIdentity = getCareerIdentityModifiers(currentPersonality, current.personalityBadges ?? [])
      const tradeoff = getDecisionTradeoff(choice)
      const categoryAwareEffects = getCategoryAwareTraitEffects(currentQuestion.category, choice.effects)
      const categoryAwareTradeoffEffects = getCategoryAwareTraitEffects(currentQuestion.category, tradeoff.effects)
      const hasPromisingProspect = (current.badges ?? []).includes(promisingProspectBadge)
      const trainingCeiling = Math.min(
        hasPromisingProspect ? 98 : 95,
        getTrainingCeiling(current.stageIndex) + (hasPromisingProspect ? 4 : 0),
        current.fighterPotential ?? 78,
      )
      const developmentRate = current.developmentRate ?? .8
      const injuryTrainingFactor = current.activeInjury && current.activeInjury.status !== 'pending'
        ? Math.max(.35, 1 - current.activeInjury.trainingPenalty / 30)
        : 1
      const trainedGains: Partial<Record<TraitKey, number>> = {}
      let trainingPlateau = false
      const mediaDrivenChoice = currentQuestion.category === 'Média'
        || currentQuestion.category === 'Événement spécial'
        || ['trash-talk', 'showmanship', 'luxury', 'risk'].includes(choice.reaction ?? '')
      for (const [key, amount] of Object.entries(categoryAwareEffects)) {
        const trait = key as TraitKey
        let appliedAmount = amount ?? 0
        if (appliedAmount > 0 && coreTrainingTraits.includes(trait)) {
          if (traits[trait] >= trainingCeiling) {
            appliedAmount = 0
            trainingPlateau = true
          } else if (traits[trait] >= trainingCeiling - 4) {
            appliedAmount = Math.min(1, appliedAmount)
          }
          appliedAmount *= developmentRate * injuryTrainingFactor * careerIdentity.sportGrowth
          trainedGains[trait] = (trainedGains[trait] ?? 0) + appliedAmount
        }
        if (appliedAmount > 0 && mediaDrivenChoice && (trait === 'notoriety' || trait === 'popularity')) appliedAmount *= careerIdentity.mediaGrowth
        traits[trait] = clamp(traits[trait] + appliedAmount, trait === 'notoriety' ? 0 : 25, trait === 'notoriety' ? 100 : hasPromisingProspect ? 98 : 95)
      }
      for (const [key, amount] of Object.entries(categoryAwareTradeoffEffects)) {
        const trait = key as TraitKey
        traits[trait] = clamp(traits[trait] + (amount ?? 0), trait === 'notoriety' ? 0 : 25, trait === 'notoriety' ? 100 : 95)
      }
      if (currentQuestion.category === 'Entraînement') {
        const coachTier = current.coachTier ?? 0
        const teamFocus = current.teamFocus ?? 'complete'
        const trainingTraitMax = hasPromisingProspect ? 98 : 95
        const focusTrainingRate = developmentRate * injuryTrainingFactor * careerIdentity.sportGrowth
        for (const [key, baseGain] of Object.entries(getMmaTeamFocusTrainingGains(teamFocus))) {
          const trait = key as TraitKey
          const before = traits[trait]
          traits[trait] = clamp(before + (baseGain ?? 0) * focusTrainingRate, 25, trainingTraitMax)
          const appliedFocusGain = Math.max(0, traits[trait] - before)
          trainedGains[trait] = (trainedGains[trait] ?? 0) + appliedFocusGain
        }
        Object.assign(traits, applyMmaCoachTrainingBonus(traits, coachTier, trainedGains, trainingTraitMax))
        const countryTrainingRate = developmentRate * injuryTrainingFactor * careerIdentity.sportGrowth
        Object.assign(traits, applyMmaCountryTrainingBonus(traits, current.hostCountryId ?? background.country.id, teamFocus, trainingTraitMax, countryTrainingRate))
      }
      if (choice.reaction) {
        traits.composure = clamp(traits.composure + reactionFit.modifier, 25, 95)
        traits.confidence = clamp(traits.confidence + Math.max(0, reactionFit.modifier), 25, 95)
        if (choice.reaction === 'trash-talk' || choice.reaction === 'showmanship' || choice.reaction === 'luxury') {
          // L'effet de notoriété porté par la réponse a déjà été pondéré par le
          // profil média ci-dessus. La réaction personnalise surtout la popularité
          // et ne doit pas doubler artificiellement le même gain public.
          traits.popularity = clamp(traits.popularity + reactionFit.modifier * careerIdentity.mediaGrowth, 25, 95)
        }
      }
      const currentFinances = current.finances ?? { cash: 600, careerEarnings: 0, careerExpenses: 0, investments: 0 }
      const money = choice.money ?? 0
      const sponsorship = choice.sponsorship ?? 0
      let nextFinances: CareerFinances = {
        cash: Math.max(0, currentFinances.cash + money),
        careerEarnings: currentFinances.careerEarnings + Math.max(0, money),
        careerExpenses: currentFinances.careerExpenses + Math.max(0, -money),
        investments: currentFinances.investments + (choice.investment ?? 0),
        investmentContributions: (currentFinances.investmentContributions ?? 0) + (choice.investment ?? 0),
        investmentReturns: currentFinances.investmentReturns ?? 0,
        luxurySpending: (currentFinances.luxurySpending ?? 0) + (choice.pureLuxuryExpense ? Math.max(0, -money) : 0),
        luxuryChoices: (currentFinances.luxuryChoices ?? 0) + (choice.pureLuxuryExpense ? 1 : 0),
      }
      const liveTravelPlan = getTravelPlan(background.country.id)
      const liveWaitingForTravel = Boolean(liveTravelPlan && !current.hostCountryId)
      const currentCadence = getFightCadence(current.stageIndex, getPlayerPrivateRank(current.record, current.privateRankingPoints), getPlayerUtcRank(current.utcRankingPoints ?? 0), getPlayerGflRank(current.gflRankingPoints ?? (current.stageIndex === 5 ? current.privateRankingPoints ?? 0 : 0)), getCareerAge(identity.age, current.week))
      const cadenceFightMonth = current.week + currentCadence.minMonthsBetweenFights
      const liveScheduledFightMonth = current.scheduledFightMonth ?? cadenceFightMonth
      const liveFightCount = current.record.amateurWins + current.record.amateurLosses + current.record.proWins + current.record.proLosses
      const liveAnnouncementDelay = current.opponentAnnouncementDelay ?? 0
      const liveOpponentAnnounced = liveFightCount === 0 || current.weeksSinceFight >= liveAnnouncementDelay
      const liveMonthsUntilAnnouncement = Math.max(1, liveAnnouncementDelay - current.weeksSinceFight)
      const liveContractMarket = current.contractMarket ?? null
      const liveMonthsUntilContractOffer = liveContractMarket ? Math.max(1, liveContractMarket.nextOfferMonth - current.week) : getCareerBeatMonths(current.stageIndex)
      const monthsPassed = liveWaitingForTravel
        ? getCareerBeatMonths(current.stageIndex)
        : liveContractMarket
          ? Math.min(getCareerBeatMonths(current.stageIndex), liveMonthsUntilContractOffer)
        : Math.max(1, Math.min(
          getCareerBeatMonths(current.stageIndex),
          liveScheduledFightMonth - current.week,
          liveOpponentAnnounced ? getCareerBeatMonths(current.stageIndex) : liveMonthsUntilAnnouncement,
        ))
      const nextMonth = current.week + monthsPassed
      const nextAge = getCareerAge(identity.age, nextMonth)
      const agedTraits = applyVeteranDeclineAcrossPeriod(traits, identity.age, current.week, nextMonth)
      agedTraits.notoriety = scaleNotorietyProgress(current.traits.notoriety, agedTraits.notoriety, current.stageIndex)
      const inactiveQuarters = current.weeksSinceFight >= 2
        ? Math.max(0, Math.floor((current.weeksSinceFight + monthsPassed) / 3) - Math.floor(current.weeksSinceFight / 3))
        : 0
      const isPrivateCampDecision = currentQuestion.category === 'Entraînement' || currentQuestion.category === 'Récupération'
      if (inactiveQuarters >= 2 && !isPrivateCampDecision && current.weeksSinceFight >= 9) {
        agedTraits.notoriety = clamp(agedTraits.notoriety - (agedTraits.notoriety >= 85 ? 1 : .5), 0, 100)
      }
      const reactionCounts = { ...(current.reactionCounts ?? {}) }
      if (choice.reaction) reactionCounts[choice.reaction] = (reactionCounts[choice.reaction] ?? 0) + 1
      const nextPersonality = evolvePersonality(currentPersonality, choice.reaction)
      const eligiblePersonalityBadges = derivePersonalityBadges(nextPersonality, reactionCounts, {
        originId: background.origin.id,
        adolescenceId: background.adolescence.id,
        entourageId: background.entourage.id,
        amateurStartId: background.amateurStart.id,
      })
      const previousPersonalityBadges = [...new Set(current.personalityBadges ?? [])].slice(0, MAX_ACTIVE_PERSONALITY_BADGES)
      const eligibleBadgeTitles = eligiblePersonalityBadges.map((badge) => badge.title)
      const personalityBadgeState = resolvePersonalityBadgeState(
        previousPersonalityBadges,
        current.personalityBadgeHistory ?? [],
        eligibleBadgeTitles,
        choice.forcePersonalityBadge,
      )
      const personalityBadges = personalityBadgeState.activeBadges
      const personalityBadgeHistory = personalityBadgeState.unlockedHistory
      const unlockedPersonalityBadges = personalityBadgeState.newlyUnlockedBadges
      const currentStats = current.careerStats ?? { peakStageIndex: current.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
      const assets = [...(currentStats.assets ?? [])]
      if (choice.asset && !assets.includes(choice.asset)) assets.push(choice.asset)
      let investmentVentures = [...(current.investmentVentures ?? [])]
      if (choice.investmentVenture && (choice.investment ?? 0) > 0) {
        const principal = choice.investment ?? 0
        investmentVentures.push({
          ...choice.investmentVenture,
          id: `venture-${choice.investmentVenture.key}-${current.week}-${current.decisionCount ?? 0}`,
          principal,
          openedMonth: current.week,
          resolvesAt: current.week + choice.investmentVenture.durationMonths,
        })
      }
      const pendingVentureCapital = investmentVentures.reduce((total, venture) => total + venture.principal, 0)
      const passiveInvestmentBase = Math.max(0, nextFinances.investments - pendingVentureCapital)
      const investmentGrowth = getInvestmentGrowth({ ...nextFinances, investments: passiveInvestmentBase }, monthsPassed, current.stageIndex, traits.notoriety, assets.length)
      const resolvedVentures = investmentVentures.filter((venture) => venture.resolvesAt <= nextMonth)
      const investmentOutcomes = resolvedVentures.map((venture, index) => {
        const ventureSalt = venture.key === 'local-gym' ? 101 : venture.key === 'fast-food' ? 211 : venture.key === 'stock-market' ? 307 : 419
        const roll = seededIndex((current.opponentSeed ?? 1) + venture.openedMonth, ventureSalt + index, 10_000) / 10_000
        return resolveInvestmentVenture(venture, roll)
      })
      const resolvedPrincipal = investmentOutcomes.reduce((total, outcome) => total + outcome.principal, 0)
      const resolvedValue = investmentOutcomes.reduce((total, outcome) => total + outcome.finalValue, 0)
      const ventureDelta = investmentOutcomes.reduce((total, outcome) => total + outcome.delta, 0)
      investmentVentures = investmentVentures.filter((venture) => venture.resolvesAt > nextMonth)
      nextFinances = {
        ...nextFinances,
        investments: Math.max(0, nextFinances.investments - resolvedPrincipal + resolvedValue + investmentGrowth),
        investmentReturns: (nextFinances.investmentReturns ?? 0) + investmentGrowth + ventureDelta,
      }
      const eventHistory = [...(current.eventHistory ?? [])]
      if (currentQuestion.eventId && !eventHistory.includes(currentQuestion.eventId)) eventHistory.push(currentQuestion.eventId)
      const careerBadges = [...new Set([...(current.badges ?? []), ...(choice.forceCareerBadge ? [choice.forceCareerBadge] : [])])]
      const personalMilestones = [...(current.personalMilestones ?? [])]
      if (choice.personalMilestone && !personalMilestones.includes(choice.personalMilestone)) personalMilestones.push(choice.personalMilestone)
      const requestedRematch = choice.nemesisRematch?.opponent
        ?? (choice.id === 'defeat-rematch' ? current.lastDefeatOpponent ?? null : null)
      const handlesDefeatReaction = Boolean(current.defeatReactionPending && (choice.id.startsWith('defeat-') || choice.nemesisRematch))
      let coachingArc = current.coachingArc ?? { status: 'not-started', step: 0 } as CoachingArc
      if (choice.coachingAction === 'start') coachingArc = { status: 'mentoring', step: 1, protegeName: choice.protegeName }
      if (choice.coachingAction === 'decline') coachingArc = { ...coachingArc, status: 'declined' }
      if (['technical', 'mental', 'complete'].includes(choice.coachingAction ?? '')) {
        coachingArc = { ...coachingArc, status: 'mentoring', step: 2, philosophy: choice.coachingAction === 'technical' ? 'technique' : choice.coachingAction as CoachingArc['philosophy'] }
      }
      if (choice.coachingAction === 'corner') coachingArc = { ...coachingArc, status: 'mentoring', step: 3 }
      if (choice.coachingAction === 'academy' || choice.coachingAction === 'finish') coachingArc = { ...coachingArc, status: 'completed', step: 4 }

      let activeInjury = current.activeInjury ?? null
      const injuryHistory = [...(current.injuryHistory ?? [])]
      let scheduledFightAfterInjury: number | undefined = liveContractMarket ? undefined : liveScheduledFightMonth
      if (activeInjury && choice.injuryTreatment) {
        const baseRecovery = activeInjury.severity === 'severe' ? 8 : activeInjury.severity === 'moderate' ? 4 : 2
        if (choice.injuryTreatment === 'full-care') {
          activeInjury = { ...activeInjury, status: 'rehab', recoveryUntil: current.week + baseRecovery }
          scheduledFightAfterInjury = Math.max(liveScheduledFightMonth, activeInjury.recoveryUntil + 1)
        } else if (choice.injuryTreatment === 'managed') {
          activeInjury = {
            ...activeInjury,
            status: 'managed',
            recoveryUntil: current.week + Math.max(2, baseRecovery - 1),
            trainingPenalty: Math.ceil(activeInjury.trainingPenalty * .7),
            fightPenalty: Math.ceil(activeInjury.fightPenalty * .7),
          }
          scheduledFightAfterInjury = Math.max(liveScheduledFightMonth, activeInjury.recoveryUntil)
        } else {
          activeInjury = {
            ...activeInjury,
            status: 'untreated',
            recoveryUntil: current.week + baseRecovery * 2,
            trainingPenalty: activeInjury.trainingPenalty + 3,
            fightPenalty: activeInjury.fightPenalty + 4,
          }
        }
      }
      if (activeInjury && activeInjury.status !== 'pending' && nextMonth >= activeInjury.recoveryUntil) {
        injuryHistory.push(activeInjury)
        activeInjury = null
      }

      const choiceCanCauseInjury = canCareerQuestionChoiceCauseInjury({
        category: currentQuestion.category,
        questionTitle: currentQuestion.title,
        choiceTitle: choice.title,
        choiceDetail: choice.detail,
        fatigue: choice.fatigue,
      })
      const campProjection = projectCampChoice(
        choice,
        currentCadence,
        monthsPassed,
        currentQuestion.category,
        current.readiness,
        current.fatigue,
        current.campLoad ?? 0,
        careerIdentity,
        current.coachTier ?? 0,
        reactionFit.modifier,
        nextAge,
        choiceCanCauseInjury,
      )
      const rawTeamTrustDelta = tradeoff.teamTrust ?? 0
      const adjustedTeamTrustDelta = rawTeamTrustDelta >= 0
        ? Math.round(rawTeamTrustDelta * careerIdentity.teamTrustGrowth)
        : Math.round(rawTeamTrustDelta * careerIdentity.teamTrustPenalty)
      const monthsToScheduledFight = liveScheduledFightMonth - nextMonth
      const canSufferNewInjury = !activeInjury
        && choiceCanCauseInjury
        && !choice.injuryTreatment
        && current.week - (current.lastInjuryMonth ?? -999) >= 12
        && monthsToScheduledFight > 0
      const effectiveCampInjuryRisk = campProjection.injuryRisk
        * getPersonalityBadgeGameplayEffects(personalityBadges).injuryRiskMultiplier
      if (canSufferNewInjury && Math.random() < effectiveCampInjuryRisk) {
        activeInjury = createCareerInjury(nextMonth, (current.opponentSeed ?? 1) + (current.decisionCount ?? 0) * 37, 'camp')
      }

      let calloutOpponent: OpponentProfile | null = null
      if (choice.rankedCallout && !current.scheduledOpponent && !current.pendingRematchOpponent) {
        const livePrivateRank = getPlayerPrivateRank(current.record, current.privateRankingPoints)
        const liveGflRank = getPlayerGflRank(current.gflRankingPoints ?? 0)
        const liveUtcRank = getPlayerUtcRank(current.utcRankingPoints ?? 0)
        const liveRank = current.stageIndex === 4 ? livePrivateRank : current.stageIndex === 5 ? liveGflRank : current.stageIndex >= 6 ? liveUtcRank : null
        const selection = getRankedOpponentSelection(current.stageIndex, liveRank, (current.opponentSeed ?? 1) + 811, false, false)
        calloutOpponent = generateOpponentProfile(current.stageIndex, liveFightCount, current.opponentHistory ?? [], selection, (current.opponentSeed ?? 1) + 811, activeCountryId)
      }
      const buzzBeforeDecay = (current.mediaBuzz ?? 0) + (choice.buzz ?? 0)
      const mediaBuzz = clamp(buzzBeforeDecay > 0 ? buzzBeforeDecay - 1 : buzzBeforeDecay < 0 ? buzzBeforeDecay + 1 : 0, -30, 30)
      const currentFollowers = current.followers ?? getFollowerCount(current.traits.notoriety)
      const decisionFollowerDelta = getDecisionFollowerDelta({
        category: currentQuestion.category,
        notorietyDelta: agedTraits.notoriety - current.traits.notoriety,
        buzz: choice.buzz ?? 0,
        stageIndex: current.stageIndex,
        currentFollowers,
      })
      const currentFightCampPreparation = current.fightCampPreparation ?? { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false }
      const tacticalPreparation = choice.tacticalPreparation ?? {}
      const fightCampPreparation: FightCampPreparation = {
        takedownDefense: clamp(currentFightCampPreparation.takedownDefense + (tacticalPreparation.takedownDefense ?? 0), 0, 6),
        lowKickGameplan: clamp(currentFightCampPreparation.lowKickGameplan + (tacticalPreparation.lowKickGameplan ?? 0), 0, 6),
        opponentPlanChosen: tacticalPreparation.opponentPlanChosen ?? currentFightCampPreparation.opponentPlanChosen,
        nemesis: choice.nemesisPreparation ?? currentFightCampPreparation.nemesis,
      }
      const isRelocationOffer = currentQuestion.choices.some((questionChoice) => Boolean(questionChoice.relocateCountryId))
      const relocationAccepted = Boolean(choice.relocateCountryId && choice.relocateCountryId !== current.hostCountryId)
      let nextState: CareerProgress = {
        ...current,
        phase: nextAge >= (current.retirementAge ?? retirementAge) ? 'retired' : current.phase,
        week: nextMonth,
        weeksSinceFight: current.weeksSinceFight + monthsPassed,
        scheduledFightMonth: scheduledFightAfterInjury,
        scheduledOpponentRating: choice.nemesisRematch?.opponentRating ?? current.scheduledOpponentRating,
        pendingRematchOpponent: requestedRematch ?? calloutOpponent ?? current.pendingRematchOpponent ?? null,
        defeatReactionPending: handlesDefeatReaction ? false : current.defeatReactionPending ?? false,
        opponentAnnouncementDelay: requestedRematch || calloutOpponent ? 0 : current.opponentAnnouncementDelay,
        decisionCount: (current.decisionCount ?? 0) + (recoveryRequiredToFight ? 0 : 1),
        countryEventSeen: choice.relocateCountryId ? false : current.countryEventSeen || choice.id.startsWith('country-event-'),
        relocationOffersSeen: (current.relocationOffersSeen ?? 0) + (currentQuestion.choices.some((questionChoice) => Boolean(questionChoice.relocateCountryId)) ? 1 : 0),
        relocationCount: (current.relocationCount ?? 0) + (choice.relocateCountryId && choice.relocateCountryId !== current.hostCountryId ? 1 : 0),
        relocationCooldownUntil: isRelocationOffer ? nextMonth + (relocationAccepted ? 36 : 15) : current.relocationCooldownUntil ?? 0,
        investmentVentures,
        investmentOutcomes: [...(current.investmentOutcomes ?? []), ...investmentOutcomes].slice(-12),
        hostCountryId: choice.relocateCountryId ?? current.hostCountryId,
        trainingBaseCity: choice.relocateCity ?? current.trainingBaseCity ?? null,
        coachTier: choice.coachTier ?? current.coachTier ?? 0,
        coachName: choice.coachName ?? current.coachName ?? 'Coach du club formateur',
        teamName: choice.teamName ?? current.teamName ?? 'Équipe du club formateur',
        teamFocus: choice.teamFocus ?? current.teamFocus ?? 'complete',
        eventHistory: eventHistory.slice(-120),
        championCompanionSeen: current.championCompanionSeen || currentQuestion.eventId === 'champion-companion-night',
        underworldOfferSeen: current.underworldOfferSeen || currentQuestion.eventId === 'underworld-finance-offer',
        utcYachtSeen: current.utcYachtSeen || currentQuestion.eventId === 'utc-champion-yacht-party',
        utcYachtAttended: current.utcYachtAttended || choice.narrativeAction === 'yacht-party',
        utcPowderSeen: current.utcPowderSeen || currentQuestion.eventId === 'utc-yacht-powder',
        questionCategoryHistory: [...(current.questionCategoryHistory ?? []), currentQuestion.category].slice(-20),
        questionTitleHistory: [...(current.questionTitleHistory ?? []), currentQuestion.title].slice(-12),
        personalMilestones: personalMilestones.slice(-12),
        activeInjury,
        injuryHistory: injuryHistory.slice(-12),
        lastInjuryMonth: activeInjury?.diagnosedMonth === nextMonth ? nextMonth : current.lastInjuryMonth,
        mediaBuzz,
        followers: Math.max(0, currentFollowers + decisionFollowerDelta),
        coachingArc,
        fightCampPreparation,
        traits: agedTraits,
        finances: nextFinances,
        careerStats: {
          ...currentStats,
          sponsorshipIncome: currentStats.sponsorshipIncome + sponsorship,
          lifestyleLevel: Math.min(4, (currentStats.lifestyleLevel ?? 0) + (choice.lifestyle ?? 0)),
          assets,
        },
        lastMegaSponsorMonth: choice.id === 'sponsor-megadeal' ? current.week : current.lastMegaSponsorMonth,
        personality: nextPersonality,
        personalityBadges,
        personalityBadgeHistory,
        badges: careerBadges,
        reactionCounts,
        controversy: clamp((current.controversy ?? 0) + Math.round((tradeoff.controversy ?? 0) * careerIdentity.controversyLoad) - (choice.reaction === 'professionalism' ? 2 : 0)),
        teamTrust: clamp((current.teamTrust ?? 65) + adjustedTeamTrustDelta),
        fatigue: campProjection.fatigue,
        readiness: campProjection.readiness,
        campLoad: campProjection.campLoad,
        journal: [
          ...(requestedRematch ? [`REVANCHE CONFIRMÉE · ${requestedRematch.name} sera bien le prochain adversaire.`] : []),
          ...(choice.nemesisPreparation ? [`CAMP ANTI-NÉMÉSIS · ${choice.nemesisPreparation.destination}. Le plan ${fightPlanLabels[choice.nemesisPreparation.plan]} recevra +${choice.nemesisPreparation.scoreBonus} contre ${choice.nemesisPreparation.opponentName} et augmentera les chances de finition de ${Math.round(choice.nemesisPreparation.finishChanceBonus * 100)} points.`] : []),
          ...(calloutOpponent ? [`RIVALITÉ CONCRÈTE · ${calloutOpponent.name}, ${calloutOpponent.record}, devient la prochaine opposition visée.`] : []),
          ...(activeInjury?.diagnosedMonth === nextMonth ? [`BLESSURE · ${activeInjury.name}. Un choix médical sera obligatoire avant de poursuivre normalement le camp.`] : []),
          ...(campProjection.extraFatigue > 0 && choiceCanCauseInjury ? [`CHARGE CUMULÉE · Les gains de préparation ajoutent ${campProjection.extraFatigue} points de fatigue supplémentaires. Risque de blessure ${getInjuryRiskLabel(effectiveCampInjuryRisk)}.`] : []),
          ...(choice.injuryTreatment === 'full-care' ? [`SOINS COMPLETS · Retour estimé en ${getCareerCalendar(activeInjury?.recoveryUntil ?? nextMonth).label}. Le combat est reporté.`] : []),
          ...(choice.injuryTreatment === 'managed' ? [`CAMP ADAPTÉ · La blessure reste active avec une pénalité réduite jusqu’au retour médical.`] : []),
          ...(choice.injuryTreatment === 'ignore' ? [`RISQUE MÉDICAL · La blessure est cachée. Le combat reste au calendrier avec une forte pénalité.`] : []),
          ...(choice.buzz ? [`IMAGE PUBLIQUE · ${choice.buzz > 0 ? 'Buzz positif' : 'Bad buzz'} ${choice.buzz > 0 ? '+' : ''}${choice.buzz}.` ] : []),
          ...(investmentGrowth > 0 ? [`RENDEMENT PATRIMONIAL · Les actifs produisent ${formatMoney(investmentGrowth)} pendant ces ${monthsPassed} mois.`] : []),
          ...investmentOutcomes.map((outcome) => `${outcome.success ? 'INVESTISSEMENT RÉUSSI' : 'INVESTISSEMENT EN PERTE'} · ${outcome.title} vaut désormais ${formatMoney(outcome.finalValue)} (${outcome.delta >= 0 ? '+' : ''}${formatMoney(outcome.delta)}).`),
          ...(choice.coachingAction ? [`TRANSMISSION · ${choice.title}.` ] : []),
          ...(choice.tacticalPreparation ? [`GAMEPLAN SPÉCIFIQUE · Défense de lutte ${Math.round(fightCampPreparation.takedownDefense)}/6 · plan low kicks ${Math.round(fightCampPreparation.lowKickGameplan)}/6.`] : []),
          ...unlockedPersonalityBadges.map((badge) => `BADGE DE PERSONNALITÉ · ${badge} débloqué${badge === choice.forcePersonalityBadge ? ' automatiquement' : ''}.`),
          ...(trainingPlateau ? [`PLATEAU SPORTIF · Le potentiel personnel et le niveau de ligue limitent désormais la progression brute à ${Math.round(trainingCeiling)}.`] : []),
          ...(choice.reaction ? [`${reactionFit.label} : ${choice.title}.`] : []),
          `Contrepartie · ${tradeoff.label}.`,
          `${monthsPassed} mois passent · ${getCareerCalendar(current.week).label} → ${getCareerCalendar(nextMonth).label}.`,
          `${currentQuestion.category} · ${choice.title}.`,
          ...current.journal,
        ].slice(0, 6),
      }

      if (
        choice.narrativeAction === 'street-origin-fight'
        || choice.narrativeAction === 'street-audition'
        || choice.narrativeAction === 'street-return-fight'
      ) {
        const specialCareerFight = choice.narrativeAction === 'street-origin-fight'
          ? 'street-origin'
          : choice.narrativeAction === 'street-audition'
            ? 'street-audition'
            : 'street-return'
        const streetNumber = (current.streetRecord?.wins ?? 0) + (current.streetRecord?.losses ?? 0)
        const originOpponents = ['Nino Barros', 'Malik « Le Chien » Kader', 'Rayan « Le Mur » Sorel']
        const opponent = specialCareerFight === 'street-origin'
          ? originOpponents[Math.min(streetNumber, originOpponents.length - 1)]
          : specialCareerFight === 'street-audition'
            ? 'Elias Morel'
            : 'Rayan « Le Mur » Sorel'
        const totalRounds = specialCareerFight === 'street-audition' ? 3 : 1
        const liveDomains = getDomains(nextState.traits)
        const auditionApproach: StreetAuditionApproach = choice.id === 'street-agent-prepare'
          ? 'prepare'
          : choice.id === 'street-agent-entourage'
            ? 'entourage'
            : 'instinct'
        return {
          ...nextState,
          phase: 'fight',
          activeFight: {
            opponent,
            opponentRecord: specialCareerFight === 'street-origin' ? 'Palmarès clandestin' : specialCareerFight === 'street-audition' ? '4-1 amateur' : 'Invaincu dans la rue',
            opponentRating: specialCareerFight === 'street-origin'
              ? 48 + streetNumber * 4
              : specialCareerFight === 'street-audition'
                ? getStreetAuditionOpponentRating(getOverall(nextState.traits), auditionApproach)
                : Math.max(68, getOverall(nextState.traits) - 3),
            archetype: streetNumber % 2 === 0 ? 'Striker' : 'Lutteur',
            round: 1,
            totalRounds,
            playerEnergy: clamp(100 - nextState.fatigue * .4 + (liveDomains.cardio - 60) * .2, 30, 100),
            opponentEnergy: 100,
            rounds: [],
            purse: choice.streetCashPrize ?? 0,
            format: totalRounds === 3 ? 'major' : 'condensed',
            specialCareerFight,
            streetCashPrize: choice.streetCashPrize,
            contractKickRisk: choice.contractKickRisk,
            variationSeed: current.opponentSeed ?? 1,
            spectacularRound: 1,
            spectacularTechniqueId: style.id === 'ground-school' ? 'guillotine-snap' : style.id === 'striking-school' ? 'spinning-elbow' : 'flying-knee',
          },
          journal: [
            specialCareerFight === 'street-origin'
              ? `COMBAT DE RUE · ${opponent} vous attend. Aucun résultat n’entrera dans le palmarès amateur officiel.`
              : specialCareerFight === 'street-audition'
                ? `AUDITION EN CAGE · L’agent veut vérifier votre potentiel face à ${opponent}.`
                : `RETOUR CLANDESTIN · ${opponent} vous attend pour un cashprize de ${formatMoney(choice.streetCashPrize ?? 0)}.`,
            ...nextState.journal,
          ].slice(0, 6),
        }
      }

      if (choice.narrativeAction === 'nightclub-fight') {
        return {
          ...nextState,
          phase: 'nightclub-fight',
          nightclubFight: { round: 1, rounds: [] },
          journal: ['ALTERCATION EN SOIRÉE · La provocation dégénère. Le combat improvisé commence immédiatement.', ...nextState.journal].slice(0, 6),
        }
      }

      if (choice.narrativeAction === 'underworld-deal') {
        const advance = Math.max(0, choice.money ?? 0)
        nextState = {
          ...nextState,
          underworldDeal: { signedMonth: nextMonth, revealMonth: nextMonth + 10, advance, resolved: false },
          journal: [`ACCORD OPAQUE · ${formatMoney(advance)} arrivent sur plusieurs comptes. Les contreparties restent volontairement floues.`, ...nextState.journal].slice(0, 6),
        }
      }

      if (choice.narrativeAction === 'yacht-party') {
        nextState = {
          ...nextState,
          utcYachtAttended: true,
          journal: ['SOIRÉE SUR LE YACHT · Vous entrez dans un cercle où prestige, argent et tentations se mélangent.', ...nextState.journal].slice(0, 6),
        }
      }

      if (choice.narrativeAction === 'downfall') {
        const acceleratedRetirementAge = Math.min(current.retirementAge ?? retirementAge, nextAge + 3)
        nextState = {
          ...nextState,
          downfallArc: { startedMonth: nextMonth, collapseMonth: nextMonth + 18, resolved: false },
          retirementAge: acceleratedRetirementAge,
          mediaBuzz: -22,
          controversy: clamp((nextState.controversy ?? 0) + 35),
          teamTrust: clamp((nextState.teamTrust ?? 65) - 28),
          finances: {
            ...nextFinances,
            cash: Math.max(0, nextFinances.cash * .78),
            careerExpenses: nextFinances.careerExpenses + nextFinances.cash * .22,
          },
          journal: ['DESCENTE AUX ENFERS · Les premières absences, dépenses incontrôlées et rumeurs commencent. La carrière entre dans un arc de débâcle.', ...nextState.journal].slice(0, 6),
        }
      }

      if (nextState.underworldDeal && !nextState.underworldDeal.resolved && nextMonth >= nextState.underworldDeal.revealMonth) {
        const penalty = Math.max(nextState.underworldDeal.advance * 3.5, nextState.finances!.cash * .28)
        nextState = {
          ...nextState,
          underworldDeal: { ...nextState.underworldDeal, resolved: true },
          finances: {
            ...nextState.finances!,
            cash: Math.max(0, nextState.finances!.cash - penalty),
            careerExpenses: nextState.finances!.careerExpenses + penalty,
          },
          mediaBuzz: -12,
          controversy: clamp((nextState.controversy ?? 0) + 22),
          teamTrust: clamp((nextState.teamTrust ?? 65) - 14),
          journal: [`FACTURE CACHÉE · Le cercle d’affaires réclame ${formatMoney(penalty)} en frais, commissions et rachats imposés. L’accord devient un désastre financier.`, ...nextState.journal].slice(0, 6),
        }
      }

      if (nextState.downfallArc && !nextState.downfallArc.resolved && nextMonth >= nextState.downfallArc.collapseMonth) {
        const remainingCash = nextState.finances?.cash ?? 0
        const scandalCost = Math.max(150_000, remainingCash * .62)
        nextState = {
          ...nextState,
          downfallArc: { ...nextState.downfallArc, resolved: true },
          forcedRetirementReason: 'Débâcle médiatique et personnelle après une longue descente aux enfers.',
          phase: 'retired',
          traits: { ...nextState.traits, notoriety: clamp(nextState.traits.notoriety - 28), popularity: clamp(nextState.traits.popularity - 25), discipline: clamp(nextState.traits.discipline - 18), composure: clamp(nextState.traits.composure - 18) },
          finances: { ...nextState.finances!, cash: Math.max(0, remainingCash - scandalCost), careerExpenses: nextState.finances!.careerExpenses + scandalCost },
          mediaBuzz: -30,
          controversy: 100,
          teamTrust: 5,
          journal: [`DÉBÂCLE PUBLIQUE · Contrats rompus, entourage dispersé et ${formatMoney(scandalCost)} engloutis. La carrière s’achève sous les scandales médiatiques.`, ...nextState.journal].slice(0, 6),
        }
      }

      if (liveContractMarket) {
        const updatedMarket = {
          ...liveContractMarket,
          questionsBeforeNextOffer: Math.max(0, liveContractMarket.questionsBeforeNextOffer - 1),
        }
        nextState = { ...nextState, contractMarket: updatedMarket }
        if (nextMonth >= updatedMarket.nextOfferMonth && updatedMarket.questionsBeforeNextOffer === 0) {
          const marketOffer = createFreeAgentOffer(nextState, updatedMarket)
          nextState = {
            ...nextState,
            pendingContractOffer: marketOffer,
            journal: [
              `OFFRE DU MARCHÉ · ${marketOffer.organization ?? 'Un promoteur'} propose ${marketOffer.proposedFights ?? 5} combats. La signature reste un choix.`,
              ...nextState.journal,
            ].slice(0, 6),
          }
        }
      }

      const fightDateReached = !liveWaitingForTravel
        && !current.pendingContractOffer
        && !liveContractMarket
        && (current.stageIndex <= 2 || Boolean(current.activeContract))
        && Boolean(current.scheduledOpponent)
        && nextState.activeInjury?.status !== 'pending'
        && nextAge < (current.retirementAge ?? retirementAge)
        && nextMonth >= (nextState.scheduledFightMonth ?? liveScheduledFightMonth)
      if (!fightDateReached) return nextState

      const fightState: CareerProgress = {
        ...nextState,
        phase: 'fight',
        journal: [
          `DATE DU COMBAT · ${getCareerCalendar(nextState.scheduledFightMonth ?? liveScheduledFightMonth).label} contre ${nextState.pendingRematchOpponent?.name ?? upcomingOpponent}.`,
          ...nextState.journal,
        ].slice(0, 6),
      }
      return { ...fightState, activeFight: createScheduledFight(fightState) }
    })
  }

  function acceptTravelOffer() {
    if (!travelPlan || !travelOfferAvailable) return
    setProgress((current) => ({
      ...current,
      week: current.week + 2,
      weeksSinceFight: current.weeksSinceFight + 2,
      scheduledFightMonth: current.week + 2 + getFightCadence(
        current.stageIndex,
        getPlayerPrivateRank(current.record, current.privateRankingPoints),
        getPlayerUtcRank(current.utcRankingPoints ?? 0),
      ).minMonthsBetweenFights,
      hostCountryId: travelPlan.hostCountryId,
      trainingBaseCity: travelPlan.destinationCity,
      relocationCount: (current.relocationCount ?? 0) + (travelPlan.hostCountryId !== (current.hostCountryId ?? background.country.id) ? 1 : 0),
      personalMilestones: [`Expatriation initiale à ${travelPlan.destinationCity}`, ...(current.personalMilestones ?? [])].slice(0, 12),
      fatigue: clamp(current.fatigue - 15),
      readiness: clamp(current.readiness + 8),
      journal: [
        `Départ pour ${travelPlan.destinationCity}, ${travelPlan.hostCountryName} : une vraie filière amateur s’ouvre.`,
        ...current.journal,
      ].slice(0, 6),
    }))
  }

  function postponeTravelOffer() {
    if (!travelOfferAvailable) return
    setProgress((current) => ({
      ...current,
      week: current.week + 1,
      weeksSinceFight: current.weeksSinceFight + 1,
      fatigue: clamp(current.fatigue - 8),
      journal: ['Le départ est repoussé d’un mois pour mieux préparer le projet.', ...current.journal].slice(0, 6),
    }))
  }

  function acceptContractOffer() {
    if (!pendingContractOffer) return
    setProgress((current) => {
      const offer = current.pendingContractOffer
      if (!offer) return current
      const titleStateFor = (destination: RankedLeague | null) => {
        const titleChangesLeague = Boolean(current.activeLeagueTitle && current.activeLeagueTitle !== destination)
        return {
          activeLeagueTitle: titleChangesLeague ? null : current.activeLeagueTitle ?? null,
          careerStats: titleChangesLeague ? closeTitleReign(current.careerStats, current.activeLeagueTitle, current.week) : current.careerStats,
          gflTitleShotEarned: destination === 'gfl' ? current.gflTitleShotEarned ?? false : false,
          utcTitleShotEarned: destination === 'utc' ? current.utcTitleShotEarned ?? false : false,
        }
      }
      if (offer.kind === 'national-entry' || offer.kind === 'national-renewal') {
        const nextCycle = offer.kind === 'national-renewal' ? (current.activeContract?.cycle ?? 0) + 1 : 1
        const totalFights = offer.proposedFights ?? 5
        return {
          ...current,
          ...titleStateFor(null),
          stageIndex: 3,
          scheduledFightMonth: current.week + getFightCadence(3, null).minMonthsBetweenFights,
          activeContract: { league: 'national', organization: offer.organization ?? leagueRoute.proNational, cycle: nextCycle, totalFights, completed: 0, wins: 0, losses: 0, purseMultiplier: normalizeContractPurseMultiplier(offer.proposedPurseMultiplier), entryPath: offer.entryPath },
          pendingContractOffer: null,
          contractMarket: null,
          scheduledOpponent: null,
          scheduledOpponentRating: null,
          scheduledFightType: null,
          journal: [offer.entryPath === 'street-probation'
            ? `CONTRAT PROBATOIRE SIGNÉ · ${offer.organization ?? leagueRoute.proNational} · les deux premières oppositions seront adaptées à la transition depuis la rue avant l’accès normal au roster.`
            : `CONTRAT SIGNÉ · ${offer.organization ?? leagueRoute.proNational} · ${totalFights} combats · ${formatGuaranteedFightPay(offer.proposedPursePerFight ?? getFightPurse(3, current.traits.notoriety, current.record, current.careerStats))} par combat.`, ...current.journal].slice(0, 6),
        }
      }
      if (offer.kind === 'private-entry' || offer.kind === 'private-renewal') {
        const nextCycle = offer.kind === 'private-renewal' ? (current.activeContract?.cycle ?? 0) + 1 : 1
        const totalFights = offer.proposedFights ?? 5
        const privateEntryPoints = offer.kind === 'private-entry' ? 0 : current.privateRankingPoints
        return {
          ...current,
          ...titleStateFor('private'),
          stageIndex: 4,
          scheduledFightMonth: current.week + getFightCadence(4, null).minMonthsBetweenFights,
          activeContract: { league: 'private', organization: offer.organization ?? leagueRoute.proPrivate, cycle: nextCycle, totalFights, completed: 0, wins: 0, losses: 0, purseMultiplier: normalizeContractPurseMultiplier(offer.proposedPurseMultiplier) },
          pendingContractOffer: null,
          contractMarket: null,
          privateRankingPoints: privateEntryPoints,
          journal: [`CONTRAT SIGNÉ · ${offer.organization ?? leagueRoute.proPrivate} · ${totalFights} combats · ${formatGuaranteedFightPay(offer.proposedPursePerFight ?? getFightPurse(4, current.traits.notoriety, current.record, current.careerStats))} par combat · statut non classé.`, ...current.journal].slice(0, 6),
        }
      }
      if (offer.kind === 'gfl-entry' || offer.kind === 'gfl-buyout' || offer.kind === 'gfl-renewal' || offer.kind === 'gfl-relegation') {
        const nextCycle = offer.kind === 'gfl-renewal' ? (current.activeContract?.cycle ?? 0) + 1 : 1
        const sourcePrivateRank = getPlayerPrivateRank(current.record, current.privateRankingPoints)
        const entryOpponentRank = offer.kind === 'gfl-entry' || offer.kind === 'gfl-buyout'
          ? getPromotionEntryOpponentRank('gfl', sourcePrivateRank, current.activeLeagueTitle === 'private')
          : null
        const gflEntryPoints = offer.kind === 'gfl-entry' || offer.kind === 'gfl-buyout'
          ? 0
          : offer.kind === 'gfl-renewal' || offer.source === 'free-agent' && current.stageIndex === 5
            ? current.gflRankingPoints ?? current.privateRankingPoints ?? 0
            : 0
        return {
          ...current,
          ...titleStateFor('gfl'),
          stageIndex: 5,
          scheduledFightMonth: current.week + getFightCadence(5, null).minMonthsBetweenFights,
          activeContract: { league: 'gfl', organization: offer.organization ?? 'GFL · Global Fighters League', cycle: nextCycle, totalFights: offer.proposedFights ?? 5, completed: 0, wins: 0, losses: 0, purseMultiplier: normalizeContractPurseMultiplier(offer.proposedPurseMultiplier) },
          pendingContractOffer: null,
          contractMarket: null,
          utcApproachDeclinedCycle: null,
          gflRankingPoints: gflEntryPoints,
          gflFinishes: 0,
          entryMatchmakingRank: entryOpponentRank,
          utcRankingPoints: offer.kind === 'gfl-relegation' ? 0 : current.utcRankingPoints,
          utcRecentResults: offer.kind === 'gfl-relegation' ? [] : current.utcRecentResults,
          utcReentryBlockedUntil: offer.kind === 'gfl-relegation' ? current.week + 18 : current.utcReentryBlockedUntil,
          journal: [offer.kind === 'gfl-relegation'
            ? 'Après la sortie de l’UTC, un contrat de relance de cinq combats est signé en GFL.'
            : offer.kind === 'gfl-entry' || offer.kind === 'gfl-buyout'
              ? `${offer.kind === 'gfl-buyout' ? 'La GFL rachète le contrat local' : 'Contrat GFL signé'} : vous êtes non classé, mais votre parcours vous vaut une première opposition${entryOpponentRank ? ` contre le #${entryOpponentRank}` : ' dans le roster non classé'}.`
              : `Contrat GFL signé : cinq combats garantis pour le cycle ${nextCycle}.`, ...current.journal].slice(0, 6),
        }
      }
      if (offer.kind === 'utc-renewal') {
        const nextCycle = (current.activeContract?.cycle ?? 0) + 1
        const totalFights = offer.proposedFights ?? 5
        const purseMultiplier = normalizeContractPurseMultiplier(offer.proposedPurseMultiplier ?? current.activeContract?.purseMultiplier)
        const payDirection = purseMultiplier >= normalizeContractPurseMultiplier(current.activeContract?.purseMultiplier) ? 'revalorisée' : 'ajustée'
        return {
          ...current,
          ...titleStateFor('utc'),
          activeContract: { league: 'utc', organization: offer.organization ?? 'UTC · United Titan Championship', cycle: nextCycle, totalFights, completed: 0, wins: 0, losses: 0, purseMultiplier },
          scheduledFightMonth: current.week + getFightCadence(6, null).minMonthsBetweenFights,
          pendingContractOffer: null,
          contractMarket: null,
          utcApproachDeclinedCycle: null,
          journal: [`Nouveau contrat UTC : ${totalFights} combats, rémunération par combat ${payDirection} de ${formatMultiplierChange(purseMultiplier)}.`, ...current.journal].slice(0, 6),
        }
      }
      const currentGflRankForUtcMatchmaking = getPlayerGflRank(current.gflRankingPoints ?? 0)
      const wasGflChampion = current.activeLeagueTitle === 'gfl'
      const eliteAcceleration = getEliteCareerAcceleration(wasGflChampion, (current.badges ?? []).includes(promisingProspectBadge))
      const utcEntryOpponentRank = getPromotionEntryOpponentRank('utc', currentGflRankForUtcMatchmaking, wasGflChampion)
      return {
        ...current,
        ...titleStateFor('utc'),
        stageIndex: 6,
        scheduledFightMonth: current.week + Math.max(3, getFightCadence(6, null).minMonthsBetweenFights - eliteAcceleration.entryDelayReduction),
        activeContract: { league: 'utc', organization: offer.organization ?? 'UTC · United Titan Championship', cycle: 1, totalFights: offer.proposedFights ?? 5, completed: 0, wins: 0, losses: 0, purseMultiplier: normalizeContractPurseMultiplier(offer.proposedPurseMultiplier) },
        pendingContractOffer: null,
        contractMarket: null,
        scheduledOpponent: null,
        scheduledOpponentRating: null,
        scheduledFightType: null,
        pendingRematchOpponent: null,
        utcWins: 0,
        utcRankingPoints: 0,
        entryMatchmakingRank: utcEntryOpponentRank,
        utcRecentResults: [],
        titleShotBlockedUntil: current.week + 6,
        utcApproachDeclinedCycle: null,
        utcApproachCooldownUntil: 0,
        journal: [
          offer.kind === 'utc-buyout'
            ? `L’UTC rachète et annule le contrat GFL : vous arrivez non classé, avec une première opposition contre le #${utcEntryOpponentRank}.`
            : `Contrat UTC signé après validation sportive du parcours GFL · statut non classé, première opposition contre le #${utcEntryOpponentRank}.${eliteAcceleration.entryDelayReduction ? ' Le statut d’élite raccourcit le premier camp.' : ''}`,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function rejectContractOffer() {
    if (!pendingContractOffer) return
    setProgress((current) => {
      const offer = current.pendingContractOffer
      if (!offer) return current
      if (offer.source === 'free-agent') {
        const market = current.contractMarket
        if (!market) return { ...current, pendingContractOffer: null }
        const declinedOffers = market.declinedOffers + 1
        const offeredLeague = offer.kind.startsWith('utc') ? 'utc' : offer.kind.startsWith('gfl') ? 'gfl' : offer.kind.startsWith('private') ? 'private' : 'national'
        const nextOfferMonth = current.week + getContractMarketWaitMonths(declinedOffers)
        const leagueCooldowns = { ...market.leagueCooldowns }
        if (offeredLeague === 'gfl' || offeredLeague === 'utc') {
          leagueCooldowns[offeredLeague] = current.week + getMajorLeagueRefusalCooldown(offeredLeague, declinedOffers)
        }
        return {
          ...current,
          activeContract: null,
          pendingContractOffer: null,
          contractMarket: {
            ...market,
            nextOfferMonth,
            declinedOffers,
            questionsBeforeNextOffer: getContractMarketQuestionsBeforeOffer(declinedOffers),
            declinedOrganizations: offer.organization
              ? [...market.declinedOrganizations.filter((organization) => organization !== offer.organization), offer.organization].slice(-4)
              : market.declinedOrganizations,
            leagueCooldowns,
          },
          scheduledFightMonth: undefined,
          journal: [
            `OFFRE REFUSÉE · ${offer.organization ?? 'Le promoteur'} retire son contrat. Nouvelle prospection dans au moins ${nextOfferMonth - current.week} mois et ${getContractMarketQuestionsBeforeOffer(declinedOffers)} décisions de carrière.`,
            offeredLeague === 'gfl' || offeredLeague === 'utc'
              ? `MARCHÉ OUVERT · ${offeredLeague.toUpperCase()} est temporairement écartée ; le manager cherchera d'abord une offre d'une autre organisation.`
              : 'MARCHÉ OUVERT · Le manager contacte désormais d’autres promoteurs au lieu de rappeler immédiatement la même organisation.',
            ...current.journal,
          ].slice(0, 6),
        }
      }
      if (offer.kind === 'national-entry') {
        return {
          ...current,
          pendingContractOffer: null,
          utcApproachCooldownUntil: Math.max(current.utcApproachCooldownUntil ?? 0, current.week + 9),
          journal: [`Offre de ${offer.organization ?? leagueRoute.proNational} refusée : le combattant reste amateur. Aucun nouveau contrat professionnel ne sera présenté avant au moins neuf mois et de nouveaux résultats.`, ...current.journal].slice(0, 6),
        }
      }
      if (offer.kind === 'national-renewal') {
        return enterContractMarket(current, 'national', `RENOUVELLEMENT REFUSÉ · Le combattant quitte ${offer.organization ?? leagueRoute.proNational} sans rejoindre automatiquement une autre organisation.`, offer)
      }
      if (offer.kind === 'private-entry') {
        return enterContractMarket(current, 'national', `OFFRE REFUSÉE · ${offer.organization ?? leagueRoute.proPrivate} est écartée. Le contrat national arrivé à terme n’est pas renouvelé automatiquement.`, offer)
      }
      if (offer.kind === 'private-renewal') {
        return enterContractMarket(current, 'private', `RENOUVELLEMENT REFUSÉ · Le combattant quitte ${offer.organization ?? leagueRoute.proPrivate} et négocie avec une ligue privée concurrente.`, offer)
      }
      if (offer.kind === 'gfl-buyout') {
        return {
          ...current,
          pendingContractOffer: null,
          gflReentryBlockedUntil: current.week + 12,
          journal: ['APPROCHE GFL REFUSÉE · Le contrat local continue. La GFL attendra au moins douze mois avant une nouvelle tentative.', ...current.journal].slice(0, 6),
        }
      }
      if (offer.kind === 'utc-buyout') {
        return {
          ...current,
          pendingContractOffer: null,
          utcApproachDeclinedCycle: null,
          utcApproachCooldownUntil: current.week + 12,
          journal: ['L’offre anticipée de l’UTC est refusée : les négociations sont gelées pendant douze mois, puis une nouvelle défense GFL pourra relancer l’intérêt.', ...current.journal].slice(0, 6),
        }
      }
      if (offer.kind === 'utc-entry' && current.activeContract) {
        if (offer.alternativePursePerFight) {
          return {
            ...current,
            activeContract: {
              league: 'gfl',
              organization: offer.alternativeOrganization ?? 'GFL · Global Fighters League',
              cycle: (current.activeContract.cycle ?? 0) + 1,
              totalFights: offer.alternativeFights ?? 5,
              completed: 0,
              wins: 0,
              losses: 0,
              purseMultiplier: normalizeContractPurseMultiplier(offer.alternativePurseMultiplier),
            },
            gflFinishes: 0,
            pendingContractOffer: null,
            contractMarket: null,
            scheduledFightMonth: current.week + getFightCadence(5, null, null, getPlayerGflRank(current.gflRankingPoints ?? 0)).minMonthsBetweenFights,
            utcApproachCooldownUntil: current.week + 12,
            journal: [
              `CHOIX GFL · L’offre UTC est refusée. Nouveau contrat de cinq combats à ${formatGuaranteedFightPay(offer.alternativePursePerFight)} par sortie pour viser ou défendre la ceinture GFL.`,
              'CONTREPARTIE · Le combattant conserve de meilleurs revenus immédiats, mais renonce provisoirement à l’exposition mondiale offerte par l’UTC.',
              ...current.journal,
            ].slice(0, 6),
          }
        }
        return enterContractMarket(current, 'private', 'OFFRE UTC REFUSÉE · Le contrat GFL est terminé et son renouvellement avait déjà été écarté. Le manager cherche désormais une organisation différente.', offer)
      }
      if (offer.kind === 'utc-renewal') {
        return enterContractMarket(current, 'utc', 'RENOUVELLEMENT UTC REFUSÉ · Le combattant devient agent libre. Aucune autre organisation ne le recrute automatiquement.', offer)
      }
      if (offer.kind === 'gfl-renewal') {
        const liveGflRank = getPlayerGflRank(current.gflRankingPoints ?? 0)
        const isGflChampion = current.activeLeagueTitle === 'gfl'
        if (shouldPrioritizeUtcAfterGflRenewal(liveGflRank, isGflChampion)) {
          const proposedPurse = getFightPurse(6, current.traits.notoriety, current.record, current.careerStats, { rank: null })
          return {
            ...current,
            pendingContractOffer: {
              kind: 'utc-entry',
              title: 'L’UTC profite de votre statut d’agent libre',
              detail: `${isGflChampion ? 'Votre règne de champion GFL' : `Votre place dans le Top 5 GFL (#${getLeagueStandingRank(liveGflRank, false)})`} attire immédiatement l’élite mondiale. L’UTC propose cinq combats : vous repartirez non classé, mais votre première opposition reflétera votre parcours GFL.`,
              organization: 'UTC · United Titan Championship',
              proposedFights: 5,
              proposedPurseMultiplier: 1,
              proposedPursePerFight: proposedPurse,
            },
            utcApproachCooldownUntil: 0,
            gflReentryBlockedUntil: Math.max(current.gflReentryBlockedUntil ?? 0, current.week + 24),
            scheduledFightMonth: undefined,
            journal: [
              `RENOUVELLEMENT GFL REFUSÉ · ${isGflChampion ? 'Le champion quitte la GFL au terme de son contrat.' : `Le classé #${getLeagueStandingRank(liveGflRank, false)} choisit de tester le marché.`}`,
              'APPROCHE UTC · L’UTC ouvre immédiatement les négociations. La GFL ne pourra pas représenter la même offre pendant vingt-quatre mois.',
              ...current.journal,
            ].slice(0, 6),
          }
        }
        return enterContractMarket(current, 'private', 'RENOUVELLEMENT GFL REFUSÉ · Le combattant devient agent libre. La GFL est écartée et le manager cherche une organisation différente.', offer)
      }
      return enterContractMarket(
        current,
        'private',
        offer.kind === 'gfl-relegation'
            ? 'OFFRE DE RELANCE REFUSÉE · La GFL est écartée ; aucune ligue privée ne sera signée sans accord du joueur.'
            : 'OFFRE GFL REFUSÉE · Le contrat privé est arrivé à terme et le combattant étudie désormais les offres du marché.',
        offer,
      )
    })
  }

  function playRound(choice: RoundChoice) {
    setProgress((current) => {
      const fight = current.activeFight
      if (!fight || current.phase !== 'fight') return current

      const currentDomains = getDomains(current.traits)
      const badgeName = getStyleBadge(style.id)
      const badges = [...new Set(current.badges ?? [])]
      const badgeProgress = { ...(current.badgeProgress ?? {}) }
      const badgeAlreadyUnlocked = badges.includes(badgeName)
      const styleBadgeEffect = getMmaStyleBadgeEffect(style.id)
      const scenario = getRoundScenarios(style.id, fight, currentDomains, badgeAlreadyUnlocked).find((item) => item.id === choice)
      if (!scenario) return current
      const plan = scenario.plan
      const planScores: Record<FightPlan, number> = {
        striking: currentDomains.striking,
        takedown: currentDomains.wrestling,
        ground: currentDomains.ground,
        counter: currentDomains.defense,
      }
      const personalityGameplay = getPersonalityBadgeGameplayEffects(current.personalityBadges ?? [])
      const matchupBonus = getScenarioMatchupModifier(scenario, fight, currentDomains) + (choice === 'adverse' ? personalityGameplay.tacticalChoiceBonus : 0)
      const nemesisPlanBonus = choice === 'adverse'
        ? getNemesisPlanBonus(fight.tacticalPreparation?.nemesis, fight.opponent, plan)
        : { active: false, score: 0, finishChance: 0 }
      const profileFightModifiers = getMmaProfileFightModifiers(current.traits, plan, fight.round, fight.totalRounds)
      let unexpectedModifier = 0
      let event: string | undefined
      let badgeNote: string | undefined
      let positiveChaosEvent = false
      let badgeWasUnlocked = false

      if (choice === 'chaos') {
        const eventRoll = Math.random()
        const majorSuccessThreshold = (scenario.spectacular ? .22 : .16) + (badgeAlreadyUnlocked ? styleBadgeEffect.majorSuccessBonus : 0)
        const failureThreshold = (scenario.spectacular ? .48 : .32) - (badgeAlreadyUnlocked ? styleBadgeEffect.failureThresholdReduction : 0)
        if (eventRoll < majorSuccessThreshold) {
          unexpectedModifier = scenario.spectacular ? 17 : 14
          positiveChaosEvent = true
          event = scenario.spectacular
            ? `SÉQUENCE SPECTACULAIRE · ${scenario.title} part au moment parfait et peut terminer le combat.`
            : 'ÉVÉNEMENT INATTENDU · L’improvisation surprend totalement l’adversaire et ouvre une séquence décisive.'
        } else if (eventRoll < failureThreshold) {
          const baseFailurePenalty = scenario.spectacular ? -16 : -13
          unexpectedModifier = badgeAlreadyUnlocked ? Math.round(baseFailurePenalty * styleBadgeEffect.failurePenaltyMultiplier) : baseFailurePenalty
          event = scenario.spectacular
            ? `RISQUE SPECTACULAIRE · ${scenario.title} manque et laisse une ouverture majeure à l’adversaire.`
            : 'ÉVÉNEMENT INATTENDU · Un mauvais appui transforme l’improvisation en position dangereuse.'
        } else if (eventRoll < 0.48) {
          unexpectedModifier = 5
          positiveChaosEvent = true
          event = 'ÉVÉNEMENT INATTENDU · Le coach découvre une arme nouvelle à intégrer au futur gameplan.'
        }

        if (badgeAlreadyUnlocked) {
          badgeNote = `BADGE ACTIF · ${badgeName} réduit légèrement le risque de ce choix.`
        } else {
          const previousProgress = badgeProgress[badgeName] ?? 0
          const nextProgress = Math.min(MMA_STYLE_BADGE_UNLOCK_PROGRESS, previousProgress + 1 + (positiveChaosEvent ? 1 : 0))
          badgeProgress[badgeName] = nextProgress
          if (nextProgress >= MMA_STYLE_BADGE_UNLOCK_PROGRESS) {
            badges.push(badgeName)
            badgeWasUnlocked = true
            badgeNote = `BADGE DÉBLOQUÉ · ${badgeName}`
          } else {
            badgeNote = `PROGRESSION BADGE · ${badgeName} ${nextProgress}/${MMA_STYLE_BADGE_UNLOCK_PROGRESS}`
          }
        }
      }

      const losingStreakPenalty = Math.min(1.6, getTrailingLosses(current.recentResults ?? []) * .45 * personalityGameplay.losingStreakPenaltyMultiplier)
      const staffModifier = clamp(((current.teamTrust ?? 65) - 65) * .025, -1.25, 1.5)
      const mentalModifier = (current.traits.confidence - 50) * .04 + staffModifier - losingStreakPenalty
      const readinessModifier = clamp((current.readiness - 70) * .08, -7, 3)
      const fatigueModifier = -Math.max(0, current.fatigue - 35) * .05
      const lateRoundFatiguePenalty = Math.max(0, current.fatigue - 45) * .012 * fight.round
      const legDamageModifier = (fight.opponentLegDamage ?? 0) * (fight.archetype === 'Lutteur' ? 1 : .65)
      const accumulatedDamageModifier = legDamageModifier + (fight.opponentBodyDamage ?? 0) * .4
      const eliteCompleteness = clamp(fight.eliteCompleteness ?? 0, 0, 1)
      const playerRandomSpan = scenario.volatility * (choice === 'chaos' ? 1 : .5 + eliteCompleteness * .55)
      const opponentRandomSpan = 6 + eliteCompleteness * 10
      const underdogScoreBonus = fight.opponentRating > getOverall(current.traits) ? personalityGameplay.underdogScoreBonus : 0
      const playerScore = planScores[plan] + scenario.modifier + matchupBonus + nemesisPlanBonus.score + profileFightModifiers.scoreModifier + underdogScoreBonus + unexpectedModifier + mentalModifier + readinessModifier + fatigueModifier - lateRoundFatiguePenalty + accumulatedDamageModifier - (current.activeInjury?.fightPenalty ?? 0) + (fight.playerEnergy - 70) * 0.08 + (Math.random() - .5) * playerRandomSpan
      const opponentScore = fight.opponentRating - accumulatedDamageModifier * .7 + (fight.opponentEnergy - 70) * 0.08 + (Math.random() - .5) * opponentRandomSpan
      const margin = playerScore - opponentScore
      const wonRound = margin >= 0
      const condensedFight = (fight.format ?? (fight.totalRounds === 1 ? 'condensed' : fight.totalRounds === 5 ? 'title' : 'major')) === 'condensed'
      const text = wonRound
        ? condensedFight
          ? `${scenario.title} fonctionne sur l’ensemble du combat. Le plan de votre coin fait la différence.`
          : `${scenario.title} fonctionne. L’exécution fait la différence et le round est maîtrisé.`
        : condensedFight
          ? `${scenario.title} ne tient pas sur la durée. ${fight.opponent} trouve les réponses et prend le combat.`
          : `${scenario.title} échoue. L’exécution ne suffit pas et ${fight.opponent} prend le round.`
      const tacticalExplanation = nemesisPlanBonus.active
        ? ` Le camp anti-${fight.opponent} déclenche pleinement le plan préparé (+${nemesisPlanBonus.score}).`
        : matchupBonus >= 4
        ? ' La lecture du match-up crée un avantage net.'
        : matchupBonus <= -3
          ? ' Ce choix entre directement dans la zone forte de l’adversaire.'
          : ''
      let opponentLegDamage = fight.opponentLegDamage ?? 0
      let opponentBodyDamage = fight.opponentBodyDamage ?? 0
      let opponentCut = fight.opponentCut ?? false
      if (wonRound) {
        opponentLegDamage += scenario.legDamage ?? 0
        opponentBodyDamage += scenario.bodyDamage ?? 0
        const naturalCutChance = fight.cutProne && !opponentCut && ['striking', 'counter', 'ground'].includes(plan) ? .34 : 0
        if (!opponentCut && Math.random() < Math.max(naturalCutChance, scenario.cutChance ?? 0)) {
          opponentCut = true
          event = `COUPURE OUVERTE · ${scenario.title} ouvre l’arcade de ${fight.opponent}. Cette blessure pourra être ciblée au prochain round.`
        } else if (scenario.injuryAttack && opponentCut) {
          event = `BLESSURE CIBLÉE · Les frappes reviennent sur l’arcade ouverte. Le médecin surveille désormais ${fight.opponent}.`
        } else if ((scenario.legDamage ?? 0) > 0) {
          event = opponentLegDamage >= 3
            ? `TRAVAIL D’USURE · La jambe avant de ${fight.opponent} cède sous l’accumulation des low kicks.`
            : `TRAVAIL D’USURE · Les premiers low kicks commencent à modifier les appuis de ${fight.opponent}.`
        } else if ((scenario.bodyDamage ?? 0) > 0) {
          event = `TRAVAIL AU CORPS · ${fight.opponent} respire plus lourdement après cette séquence.`
        }
      }
      if (!wonRound && fight.archetype === 'Lutteur' && lowKickTechniqueIds.has(scenario.techniqueId)) {
        event = `LOW KICK INTERCEPTÉ · ${fight.opponent} lit l’appui, saisit la jambe et transforme le kick en entrée de lutte.`
      } else if (wonRound && fight.archetype === 'Lutteur' && antiWrestlingTechniqueIds.has(scenario.techniqueId)) {
        event = `DÉFENSE DE LUTTE · Le sprawl et les underhooks annulent l’entrée avant une sortie propre.`
      }
      const roundResult: RoundResult = { round: fight.round, won: wonRound, plan, text: `${text}${tacticalExplanation}`, event, badgeNote }
      const rounds = [...fight.rounds, roundResult]
      const cardioEconomy = clamp((currentDomains.cardio - 50) * .12, 0, 5)
      const playerEnergy = clamp(fight.playerEnergy - Math.max(6, (scenario.energyCost ?? (plan === 'counter' ? 12 : 17)) - profileFightModifiers.energyDiscount) + cardioEconomy - Math.max(0, -margin * 0.12))
      const opponentEnergy = clamp(fight.opponentEnergy - 13 - profileFightModifiers.opponentEnergyDrain - (scenario.legDamage ?? 0) * 3 - (scenario.bodyDamage ?? 0) * 2 - Math.max(0, margin * 0.14))
      const badgeFinishBonus = choice === 'chaos' && badgeAlreadyUnlocked && styleBadgeEffect.chaosPlans.includes(plan)
        ? styleBadgeEffect.finishChanceBonus
        : 0
      const standardFinishChance = Math.min(.7, Math.min(.55, getMmaStandardFinishChance(plan, margin, current.traits, physical.weightClass.limitKg) + badgeFinishBonus) + nemesisPlanBonus.finishChance)
      const spectacularFinishChance = scenario.spectacular && wonRound ? Math.min(.58, .3 + Math.max(0, margin) / 80) : 0
      const medicalFinishChance = scenario.injuryAttack && opponentCut && wonRound ? .28 + Math.min(.25, Math.max(0, margin) / 70) : 0
      const attritionFinishChance = scenario.techniqueId === 'attack-damaged-leg' && opponentLegDamage >= 5 && wonRound ? .32 : 0
      const finish = Math.abs(margin) >= 13 && Math.random() < standardFinishChance
        || spectacularFinishChance > 0 && Math.random() < spectacularFinishChance
        || medicalFinishChance > 0 && Math.random() < medicalFinishChance
        || attritionFinishChance > 0 && Math.random() < attritionFinishChance
      const isLastRound = fight.round >= fight.totalRounds
      const spectacularUsed = fight.spectacularUsed || scenario.spectacular
      const techniqueHistory = [...(fight.techniqueHistory ?? []), scenario.techniqueId].slice(-12)
      const traitsAfterRound = { ...current.traits }
      if (choice === 'adverse' && wonRound) {
        const developedTrait: TraitKey = plan === 'striking' ? 'technique' : plan === 'counter' ? 'defense' : plan === 'takedown' ? 'wrestling' : 'grappling'
        traitsAfterRound[developedTrait] = clamp(traitsAfterRound[developedTrait] + 1, 25, 95)
        roundResult.text += ' Cette prise de risque fait progresser une faiblesse.'
      }
      if (choice === 'chaos' && positiveChaosEvent) {
        traitsAfterRound.fightIq = clamp(traitsAfterRound.fightIq + 1, 25, 95)
        traitsAfterRound.notoriety = clamp(traitsAfterRound.notoriety + 2 + personalityGameplay.chaosNotorietyBonus, 0, 100)
      }

      if (!finish && !isLastRound) {
        return {
          ...current,
          traits: traitsAfterRound,
          badges,
          badgeProgress,
          activeFight: { ...fight, rounds, playerEnergy, opponentEnergy, round: fight.round + 1, opponentLegDamage, opponentBodyDamage, opponentCut, spectacularUsed, techniqueHistory },
        }
      }

      const playerRounds = rounds.filter((round) => round.won).length
      const opponentRounds = rounds.length - playerRounds
      const won = finish ? margin > 0 : playerRounds > opponentRounds
      const isBmfFight = fight.specialChampionship === 'bmf'
      const method = finish
        ? won
          ? scenario.finishLabel ? `${scenario.finishLabel} · R${fight.round}` : plan === 'ground' ? `Soumission · R${fight.round}` : `TKO · R${fight.round}`
          : `Défaite avant la limite · R${fight.round}`
        : condensedFight
          ? won ? 'Victoire aux points' : 'Défaite aux points'
          : won ? `Décision ${playerRounds}-${opponentRounds}` : `Décision ${opponentRounds}-${playerRounds}`
      if (fight.specialCareerFight) {
        const previousFollowers = current.followers ?? getFollowerCount(current.traits.notoriety)
        const notorietyGain = fight.specialCareerFight === 'street-origin'
          ? won ? 4 : 2
          : fight.specialCareerFight === 'street-audition'
            ? won ? 5 : 2
            : won ? 7 : 3
        const streetTechniqueGain = fight.specialCareerFight === 'street-return' ? 0 : won ? .8 : .45
        const traits = {
          ...traitsAfterRound,
          technique: clamp(traitsAfterRound.technique + streetTechniqueGain, 25, 95),
          fightIq: clamp(traitsAfterRound.fightIq + (won ? .75 : .5), 25, 95),
          defense: clamp(traitsAfterRound.defense + (won ? .7 : .45), 25, 95),
          notoriety: scaleNotorietyProgress(traitsAfterRound.notoriety, traitsAfterRound.notoriety + notorietyGain, current.stageIndex),
          confidence: clamp(traitsAfterRound.confidence + (won ? 2 : -1), 25, 95),
          resilience: clamp(traitsAfterRound.resilience + (won ? 1.5 : 2), 25, 95),
        }
        const streetRecord = { ...(current.streetRecord ?? { wins: 0, losses: 0 }) }
        if (fight.specialCareerFight !== 'street-audition') {
          if (won) streetRecord.wins += 1
          else streetRecord.losses += 1
        }
        const cashPrize = fight.specialCareerFight === 'street-return' ? fight.streetCashPrize ?? fight.purse : 0
        const currentFinances = current.finances ?? { cash: 600, careerEarnings: 0, careerExpenses: 0, investments: 0 }
        const finances = cashPrize > 0
          ? { ...currentFinances, cash: currentFinances.cash + cashPrize, careerEarnings: currentFinances.careerEarnings + cashPrize }
          : currentFinances
        const discretionProtection = Math.min(.16, (current.personality?.selfControl ?? 50) / 500)
        const contractKicked = fight.specialCareerFight === 'street-return'
          && Boolean(current.activeContract)
          && Math.random() < Math.max(.15, (fight.contractKickRisk ?? 0) - discretionProtection)
        const contractConsequence = contractKicked
          ? `${current.activeContract?.organization ?? 'L’organisation'} découvre les images et rompt votre contrat pour faute grave.`
          : fight.specialCareerFight === 'street-return'
            ? 'Aucune preuve exploitable ne remonte jusqu’à votre organisation.'
            : undefined
        const targetLeague = current.activeContract?.league ?? 'national'
        const contractMarket: ContractMarket | null = contractKicked ? {
          targetLeague,
          nextOfferMonth: current.week + 4,
          declinedOffers: 0,
          questionsBeforeNextOffer: 2,
          declinedOrganizations: current.activeContract?.organization ? [current.activeContract.organization] : [],
          leagueCooldowns: {},
        } : current.contractMarket ?? null
        const proposedPurseMultiplier = 1
        const pendingContractOffer: ContractOffer | null = fight.specialCareerFight === 'street-audition' && won
          ? {
              kind: 'national-entry',
              title: 'L’agent transforme l’audition en contrat professionnel probatoire',
              detail: `Votre victoire dans une vraie cage confirme le potentiel observé dans la rue. ${leagueRoute.proNational} propose trois combats professionnels ; les deux premières oppositions seront calibrées pour votre transition avant l’accès normal au roster.`,
              organization: leagueRoute.proNational,
              proposedFights: 3,
              proposedPurseMultiplier,
              proposedPursePerFight: Math.round(getFightPurse(3, traits.notoriety, current.record, current.careerStats) * proposedPurseMultiplier),
              entryPath: 'street-probation',
            }
          : fight.specialCareerFight === 'street-audition'
            ? null
            : current.pendingContractOffer ?? null
        const followersGained = getFightFollowerDelta({
          stageIndex: current.stageIndex,
          currentFollowers: previousFollowers,
          won,
          finish,
          spectacular: Boolean(finish && scenario.spectacular),
          specialFight: fight.specialCareerFight,
        })
        const strippedStageIndex = contractKicked
          ? targetLeague === 'utc' ? 6 : targetLeague === 'gfl' ? 5 : targetLeague === 'private' ? 4 : 3
          : current.stageIndex
        return {
          ...current,
          phase: 'result',
          week: current.week + 1,
          weeksSinceFight: 0,
          stageIndex: fight.specialCareerFight === 'street-audition' && !won ? 0 : strippedStageIndex,
          scheduledFightMonth: fight.specialCareerFight === 'street-audition' && !won ? current.week + 5 : current.scheduledFightMonth,
          scheduledOpponent: fight.specialCareerFight === 'street-audition' ? null : current.scheduledOpponent,
          scheduledOpponentRating: fight.specialCareerFight === 'street-audition' ? null : current.scheduledOpponentRating,
          scheduledFightType: fight.specialCareerFight === 'street-audition' ? null : current.scheduledFightType,
          opponentAnnouncementDelay: fight.specialCareerFight === 'street-audition' && !won ? 2 : current.opponentAnnouncementDelay,
          streetRecord,
          traits,
          followers: Math.max(0, previousFollowers + followersGained),
          finances,
          activeContract: contractKicked ? null : current.activeContract,
          activeLeagueTitle: contractKicked ? null : current.activeLeagueTitle,
          careerStats: contractKicked ? closeTitleReign(current.careerStats, current.activeLeagueTitle, current.week) : current.careerStats,
          contractMarket,
          pendingContractOffer,
          teamTrust: clamp((current.teamTrust ?? 65) + (fight.specialCareerFight === 'street-return' ? contractKicked ? -18 : -5 : won ? 2 : -1)),
          controversy: clamp((current.controversy ?? 0) + (fight.specialCareerFight === 'street-return' ? contractKicked ? 22 : 8 : 5)),
          fatigue: clamp(current.fatigue * (fight.specialCareerFight === 'street-audition' ? .3 : .45) + (fight.specialCareerFight === 'street-origin' ? 22 : 14) + (won ? 0 : 5)),
          readiness: fight.specialCareerFight === 'street-audition' ? Math.max(38, current.readiness - 8) : Math.max(5, current.readiness - 10),
          fightHistory: [...(current.fightHistory ?? []), {
            id: `street-${current.week}-${fight.opponent}`,
            dateMonth: current.week,
            dateLabel: getFightDateLabel(current.week, current.opponentSeed ?? fight.opponent.length),
            opponent: fight.opponent,
            opponentRecord: fight.opponentRecord,
            opponentRating: fight.opponentRating,
            won,
            method,
            league: fight.specialCareerFight === 'street-audition' ? 'Audition privée en cage' : 'Circuit clandestin',
            stageIndex: current.stageIndex,
            combatType: fight.specialCareerFight === 'street-audition' ? 'MMA' as const : 'Rue' as const,
            format: fight.format ?? 'condensed',
            titleFight: false,
          }],
          activeFight: { ...fight, rounds, playerEnergy, opponentEnergy, opponentLegDamage, opponentBodyDamage, opponentCut, spectacularUsed, techniqueHistory },
          lastResult: {
            won,
            method,
            opponent: fight.opponent,
            purseEarned: cashPrize,
            guaranteedPurse: cashPrize,
            followersGained,
            contractConsequence,
            specialCareerFight: fight.specialCareerFight,
          },
          journal: [
            `${won ? 'VICTOIRE' : 'DÉFAITE'} ${fight.specialCareerFight === 'street-audition' ? 'EN CAGE' : 'CLANDESTINE'} · ${fight.opponent} · ${method}.`,
            ...(fight.specialCareerFight === 'street-audition' && !won ? ['PASSERELLE AMATEUR · L’agent refuse de vous brûler : quatre mois de préparation précèdent une entrée accélérée sur le circuit amateur officiel.'] : []),
            ...(fight.specialCareerFight === 'street-audition' && won ? ['CONTRAT PROBATOIRE · La victoire ouvre trois combats professionnels, dont deux oppositions adaptées à la transition depuis la rue.'] : []),
            ...(fight.specialCareerFight !== 'street-return' ? ['EXPÉRIENCE BRUTE · Chaque affrontement améliore légèrement la défense, le Fight IQ et la technique réelle.'] : []),
            `ABONNÉS · +${formatFollowerCount(followersGained)} après la diffusion des images.`,
            ...(cashPrize > 0 ? [`CASHPRIZE CLANDESTIN · ${formatMoney(cashPrize)} versés hors contrat.`] : []),
            ...(contractConsequence ? [`CONSÉQUENCE CONTRACTUELLE · ${contractConsequence}`] : []),
            ...current.journal,
          ].slice(0, 6),
        }
      }
      const amateurFight = current.stageIndex <= 2
      const record = { ...current.record }
      if (amateurFight) {
        if (won) record.amateurWins += 1
        else record.amateurLosses += 1
      } else if (won) record.proWins += 1
      else record.proLosses += 1
      if (won && (method.startsWith('TKO') || method.startsWith('KO'))) record.kos += 1
      if (won && method.startsWith('Soumission')) record.submissions += 1
      const easierMatchup = fight.matchmakingTier === 'easier'
      const leaguePrestigeNotoriety = current.stageIndex >= 6 ? 2 : 1
      const finishNotoriety = won && finish ? easierMatchup ? 1 : current.stageIndex === 5 ? 2 : current.stageIndex >= 6 ? 4 : 3 : 0
      const spectacularNotoriety = won && finish && scenario.spectacular ? 2 + personalityGameplay.spectacularNotorietyBonus : 0
      const fightIdentity = getCareerIdentityModifiers(current.personality ?? initialPersonality, current.personalityBadges ?? [])
      const rawFightNotoriety = won
        ? isBmfFight
          ? getBmfNotorietyDelta(true, Boolean(scenario.spectacular && finish))
          : leaguePrestigeNotoriety + finishNotoriety + spectacularNotoriety
        : isBmfFight ? getBmfNotorietyDelta(false, false) : current.stageIndex >= 6 ? -4 : current.stageIndex >= 4 ? -3 : -1
      const fightNotoriety = rawFightNotoriety > 0 ? Math.max(1, Math.round(rawFightNotoriety * fightIdentity.mediaGrowth)) : rawFightNotoriety
      const wasAlreadyOnLosingStreak = (current.recentResults ?? []).at(-1) === 'L'
      const formativeAmateurLoss = !won && current.stageIndex <= 1
      const outcomeTraits = {
        ...traitsAfterRound,
        composure: clamp(traitsAfterRound.composure + (won ? 1 : formativeAmateurLoss ? 0 : -1) - (!formativeAmateurLoss && !won && wasAlreadyOnLosingStreak ? 1 : 0), 25, 95),
        confidence: clamp(traitsAfterRound.confidence + (won ? 1 : formativeAmateurLoss ? -1 : -2) - (!formativeAmateurLoss && !won && wasAlreadyOnLosingStreak ? 1 : 0), 25, 95),
        notoriety: scaleNotorietyProgress(traitsAfterRound.notoriety, traitsAfterRound.notoriety + fightNotoriety, current.stageIndex),
      }
      const prospectAlreadyUnlocked = badges.includes(promisingProspectBadge)
      const promisingProspectUnlocked = !prospectAlreadyUnlocked && isPromisingProspectRun(record, current.stageIndex)
      if (promisingProspectUnlocked) {
        badges.push(promisingProspectBadge)
        rounds[rounds.length - 1] = {
          ...rounds[rounds.length - 1],
          badgeNote: `BADGE RARE DÉBLOQUÉ · ${promisingProspectBadge} · Série amateur ${record.amateurWins}-0 avec ${record.kos + record.submissions} finitions.`,
        }
      }
      const previousFighterPotential = current.fighterPotential ?? 78
      const previousDevelopmentRate = current.developmentRate ?? .8
      const meritProgression = getMeritProgression(record, previousFighterPotential, previousDevelopmentRate)
      const nextFighterPotential = promisingProspectUnlocked ? 98 : meritProgression.potential
      const nextDevelopmentRate = promisingProspectUnlocked ? 1.35 : meritProgression.developmentRate
      const meritProgressionUnlocked = !promisingProspectUnlocked
        && (nextFighterPotential > previousFighterPotential || nextDevelopmentRate > previousDevelopmentRate)
      const fightExperience = applyFightExperience(outcomeTraits, { ...fight, rounds }, won, current.stageIndex, nextFighterPotential)
      const traits = fightExperience.traits
      if (promisingProspectUnlocked) {
        traits.fightIq = clamp(traits.fightIq + 2, 25, 95)
        traits.composure = clamp(traits.composure + 2, 25, 95)
        traits.confidence = clamp(traits.confidence + 3, 25, 95)
        traits.notoriety = scaleNotorietyProgress(traits.notoriety, traits.notoriety + 4, current.stageIndex)
      }
      let stageIndex = isBmfFight ? current.stageIndex : nextStageIndex(current.stageIndex, record, won, getOverall(traits))
      let utcWins = current.utcWins ?? 0
      let nextActiveContract = current.activeContract ?? null
      let pendingContractOffer = current.pendingContractOffer ?? null
      let pendingContractExit = current.pendingContractExit ?? null
      let contractMarket = current.contractMarket ?? null
      let privateRankingPoints = current.privateRankingPoints ?? 0
      let gflRankingPoints = current.gflRankingPoints ?? (current.stageIndex === 5 ? current.privateRankingPoints ?? 0 : 0)
      let gflRecentResults = [...(current.gflRecentResults ?? [])]
      let gflFinishes = current.gflFinishes ?? 0
      let gflTitleShotBlockedUntil = current.gflTitleShotBlockedUntil ?? 0
      let gflTitleShotEarned = current.gflTitleShotEarned ?? false
      let utcRankingPoints = current.utcRankingPoints ?? 0
      let utcRecentResults = [...(current.utcRecentResults ?? [])]
      let titleShotBlockedUntil = current.titleShotBlockedUntil ?? 0
      let utcTitleShotEarned = current.utcTitleShotEarned ?? false
      let gflReentryBlockedUntil = current.gflReentryBlockedUntil ?? 0
      let utcApproachCooldownUntil = current.utcApproachCooldownUntil ?? 0
      let utcRecruitmentAttempts = current.utcRecruitmentAttempts ?? 0
      let lastUtcDossierRejectionMonth = current.lastUtcDossierRejectionMonth ?? -999
      let regionalRebuildFailures = current.regionalRebuildFailures ?? 0
      let forcedRetirementReason = current.forcedRetirementReason ?? null
      const contractJournal: string[] = []
      const resultsAfterFight = [...(current.recentResults ?? []), won ? 'W' as const : 'L' as const].slice(-5)
      const trailingLossesAfterFight = getTrailingLosses(resultsAfterFight)
      let coachTier = current.coachTier ?? 0
      let coachName = current.coachName ?? 'Coach du club formateur'
      if (shouldStarCoachLeave(coachTier, trailingLossesAfterFight)) {
        coachTier = -1
        coachName = 'Sans coach'
        contractJournal.push('RUPTURE DU STAFF · Après trois défaites consécutives, le coach de star quitte le projet. Les prochains entraînements ne recevront plus aucun bonus de coaching.')
      }

      if (current.stageIndex === 2 && won && current.week >= (current.utcApproachCooldownUntil ?? 0) && isNationalProEligible(record, getOverall(traits))) {
        const proposedPursePerFight = getFightPurse(3, traits.notoriety, record, current.careerStats)
        pendingContractOffer = {
          kind: 'national-entry',
          title: `${leagueRoute.proNational} propose le passage professionnel`,
          detail: `L’organisation offre trois combats. Accepter fait passer définitivement professionnel ; refuser permet de poursuivre le parcours amateur en attendant une meilleure proposition.`,
          organization: leagueRoute.proNational,
          proposedFights: 3,
          proposedPurseMultiplier: 1,
          proposedPursePerFight,
        }
        contractJournal.push(`OFFRE PROFESSIONNELLE · ${leagueRoute.proNational} propose trois combats · ${formatGuaranteedFightPay(proposedPursePerFight)} par sortie.`)
      }

      if (current.stageIndex === 3 && current.activeContract?.league === 'national') {
        const contract = current.activeContract
        const updatedContract: LeagueContract = {
          ...contract,
          completed: Math.min(contract.totalFights, contract.completed + 1),
          wins: contract.wins + (won ? 1 : 0),
          losses: contract.losses + (won ? 0 : 1),
        }
        nextActiveContract = updatedContract
        if (trailingLossesAfterFight >= 4) {
          const regionalOrganization = `Circuit professionnel régional · ${leagueRoute.countryName}`
          nextActiveContract = { league: 'national', organization: regionalOrganization, cycle: 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: .72 }
          contractJournal.push(`EXCLUSION · Quatre défaites consécutives mettent fin au contrat ${contract.organization ?? leagueRoute.proNational}. Repli obligatoire au ${regionalOrganization}.`)
        } else if (updatedContract.completed >= updatedContract.totalFights) {
          if (updatedContract.wins >= 2 && isPrivateLeagueEligible(record, getOverall(traits))) {
            const proposedPursePerFight = getFightPurse(4, traits.notoriety, record, current.careerStats)
            pendingContractOffer = {
              kind: 'private-entry',
              title: `${leagueRoute.proPrivate} transmet une offre`,
              detail: `Le bilan de contrat ${updatedContract.wins}-${updatedContract.losses} ouvre la porte à trois combats dans la ligue privée. En cas de refus, le contrat national arrivé à terme ne sera pas renouvelé : le combattant deviendra agent libre.`,
              organization: leagueRoute.proPrivate,
              proposedFights: 3,
              proposedPurseMultiplier: 1,
              proposedPursePerFight,
            }
          } else if (updatedContract.wins >= 2) {
            const proposedPurseMultiplier = updatedContract.wins >= 4 ? 1.12 : 1
            pendingContractOffer = {
              kind: 'national-renewal',
              title: `${contract.organization ?? leagueRoute.proNational} propose un renouvellement`,
              detail: `Bilan du cycle : ${updatedContract.wins}-${updatedContract.losses}. Un nouveau contrat de trois combats est disponible.`,
              organization: contract.organization ?? leagueRoute.proNational,
              proposedFights: 3,
              proposedPurseMultiplier,
              proposedPursePerFight: Math.round(getFightPurse(3, traits.notoriety, record, current.careerStats) * proposedPurseMultiplier),
            }
          } else {
            const regionalOrganization = `Circuit professionnel régional · ${leagueRoute.countryName}`
            nextActiveContract = { league: 'national', organization: regionalOrganization, cycle: 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: .72 }
            contractJournal.push(`NON-RENOUVELLEMENT · Le bilan ${updatedContract.wins}-${updatedContract.losses} entraîne une sortie de ${contract.organization ?? leagueRoute.proNational} et un retour régional.`)
          }
        }
      }

      if (current.stageIndex === 3 && current.activeContract?.league === 'national' && current.activeContract.totalFights === 3 && current.activeContract.purseMultiplier <= .8) {
        const probationCompleted = Math.min(current.activeContract.totalFights, current.activeContract.completed + 1)
        const probationWins = current.activeContract.wins + (won ? 1 : 0)
        const failedProbation = trailingLossesAfterFight >= 4 || (probationCompleted >= current.activeContract.totalFights && probationWins < 2)
        if (failedProbation) regionalRebuildFailures += 1
        else if (probationCompleted >= current.activeContract.totalFights && probationWins >= 2) regionalRebuildFailures = Math.max(0, regionalRebuildFailures - 1)

        if (regionalRebuildFailures >= 3) {
          const semiProOrganization = `Circuit semi-professionnel · ${leagueRoute.countryName}`
          nextActiveContract = { league: 'national', organization: semiProOrganization, cycle: (current.activeContract.cycle ?? 1) + 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: .58 }
          pendingContractOffer = null
          regionalRebuildFailures = 0
          contractJournal.push(`SURVIE SEMI-PRO · Après trois tentatives de relance infructueuses, aucune grande organisation ne se manifeste. Le combattant poursuit au ${semiProOrganization}, moins rémunérateur, pour tenter de relancer sa carrière.`)
        }
      }

      if (current.stageIndex === 4) {
        const previousRank = getPlayerPrivateRank(current.record, privateRankingPoints)
        const rankingChange = won ? easierMatchup ? 1 : (finish ? 3 : 2) : previousRank && previousRank <= 5 ? -4 : -3
        privateRankingPoints = clamp(privateRankingPoints + rankingChange, 0, 32)
        if (fight.championshipLeague === 'private' && won) privateRankingPoints = 32
        if (fight.championshipLeague === 'private' && fight.titleDefense && !won) privateRankingPoints = 26
        const nextRank = getPlayerPrivateRank(record, privateRankingPoints)
        if (won) {
          contractJournal.push(nextRank
            ? `Classement privé : progression vers la place #${nextRank} (${privateRankingPoints}/32 points).`
            : `Victoire non classée : ${privateRankingPoints}/4 points nécessaires pour entrer dans le Top 15.`)
        } else {
          contractJournal.push(previousRank && nextRank
            ? `La défaite coûte ${Math.abs(rankingChange)} points : recul de #${previousRank} à #${nextRank}.`
            : previousRank
              ? `La défaite provoque la sortie du Top 15 : ${privateRankingPoints}/4 points.`
              : `La défaite efface une partie de la progression vers le Top 15 : ${privateRankingPoints}/4 points.`)
        }

        const contract = current.activeContract?.league === 'private'
          ? current.activeContract
          : { league: 'private' as const, organization: leagueRoute.proPrivate, cycle: 1, totalFights: 3 as const, completed: 0, wins: 0, losses: 0, purseMultiplier: 1 }
        const updatedContract: LeagueContract = {
          ...contract,
          completed: Math.min(contract.totalFights, contract.completed + 1),
          wins: contract.wins + (won ? 1 : 0),
          losses: contract.losses + (won ? 0 : 1),
        }
        nextActiveContract = updatedContract
        const confirmedVeteranBuyout = isGflBuyoutEligible(
          record.proWins,
          record.proLosses,
          getOverall(traits),
          nextRank,
          updatedContract.completed,
          updatedContract.wins,
          updatedContract.totalFights,
          current.week,
          gflReentryBlockedUntil,
        )
        if (trailingLossesAfterFight >= 3) {
          const regionalOrganization = `Circuit professionnel régional · ${leagueRoute.countryName}`
          stageIndex = 3
          privateRankingPoints = 0
          nextActiveContract = { league: 'national', organization: regionalOrganization, cycle: 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: .8 }
          contractJournal.push(`EXCLUSION · Trois défaites consécutives mettent fin au contrat ${contract.organization ?? leagueRoute.proPrivate}. Retour au ${regionalOrganization}.`)
        } else if (confirmedVeteranBuyout) {
          const proposedPursePerFight = getFightPurse(5, traits.notoriety, record, current.careerStats)
          pendingContractOffer = {
            kind: 'gfl-buyout',
            title: 'La GFL veut racheter votre contrat local',
            detail: `Votre bilan de ${record.proWins}-${record.proLosses}, votre place #${nextRank} et vos ${updatedContract.wins} victoires sur ce contrat prouvent que vous avez dépassé le niveau local. La GFL propose cinq combats et prend en charge la sortie de votre contrat actuel.`,
            organization: 'GFL · Global Fighters League',
            proposedFights: 5,
            proposedPurseMultiplier: 1,
            proposedPursePerFight,
          }
        } else if (updatedContract.completed >= updatedContract.totalFights) {
          const nextRank = getPlayerPrivateRank(record, privateRankingPoints)
          const sportingGflRoute = updatedContract.wins >= 2 && isGflEntryEligible(record, getOverall(traits), nextRank)
          const mediaGflWildcard = isGflMediaWildcardEligible(record, traits.notoriety, getOverall(traits), nextRank, updatedContract)
          if (current.week >= gflReentryBlockedUntil && (sportingGflRoute || mediaGflWildcard)) {
            const proposedPursePerFight = getFightPurse(5, traits.notoriety, record, current.careerStats)
            pendingContractOffer = {
              kind: 'gfl-entry',
              title: mediaGflWildcard && !sportingGflRoute ? 'La GFL mise sur votre notoriété' : 'La GFL propose cinq combats',
              detail: mediaGflWildcard && !sportingGflRoute
                ? `Votre bilan sportif reste perfectible, mais votre notoriété de ${Math.round(traits.notoriety)}/100 attire la GFL. Ce tremplin médiatique offre cinq combats : sans résultats, le contrat ne sera pas renouvelé.`
                : `Le contrat paie davantage immédiatement, mais bloque une arrivée normale à l’UTC jusqu’à son terme. Une offre UTC anticipée restera réservée aux profils sportifs ou médiatiques exceptionnels.`,
              organization: 'GFL · Global Fighters League',
              proposedFights: 5,
              proposedPurseMultiplier: 1,
              proposedPursePerFight,
            }
          } else if (updatedContract.wins >= 2) {
            const proposedPurseMultiplier = updatedContract.wins === updatedContract.totalFights ? 1.2 : 1.08
            pendingContractOffer = {
              kind: 'private-renewal',
              title: `${contract.organization ?? leagueRoute.proPrivate} propose un renouvellement`,
              detail: `Bilan du contrat : ${updatedContract.wins}-${updatedContract.losses}. La ligue propose trois nouveaux combats avec une revalorisation liée aux résultats.`,
              organization: contract.organization ?? leagueRoute.proPrivate,
              proposedFights: 3,
              proposedPurseMultiplier,
              proposedPursePerFight: Math.round(getFightPurse(4, traits.notoriety, record, current.careerStats) * proposedPurseMultiplier),
            }
          } else {
            const regionalOrganization = `Circuit professionnel régional · ${leagueRoute.countryName}`
            stageIndex = 3
            privateRankingPoints = 0
            nextActiveContract = { league: 'national', organization: regionalOrganization, cycle: 1, totalFights: 3, completed: 0, wins: 0, losses: 0, purseMultiplier: .8 }
            contractJournal.push(`NON-RENOUVELLEMENT · Le bilan ${updatedContract.wins}-${updatedContract.losses} provoque une régression vers le ${regionalOrganization}.`)
          }
        }
      }

      if (stageIndex < current.stageIndex) {
        contractJournal.push(`Recul sportif : les résultats ne permettent plus de rester au niveau ${careerStages[current.stageIndex].shortName}.`)
      }

      if (current.stageIndex >= 6 && !isBmfFight) {
        utcRecentResults = [...utcRecentResults, won ? 'W' as const : 'L' as const].slice(-UTC_DISMISSAL_LOSS_STREAK)
      }

      if (current.stageIndex === 6 && !isBmfFight && fight.championshipLeague !== 'utc') {
        const previousRank = getPlayerUtcRank(utcRankingPoints)
        const utcOpponentRank = current.scheduledOpponent?.ranking ?? null
        const eliteAcceleration = getEliteCareerAcceleration(false, badges.includes(promisingProspectBadge))
        const rankingChange = won
          ? getRankedWinPointGain('utc', finish, utcOpponentRank, previousRank) + eliteAcceleration.rankingPointBonus
          : previousRank && previousRank <= 5 ? -5 : -4
        utcRankingPoints = clamp(utcRankingPoints + rankingChange, 0, 32)
        if (won) utcWins += 1
        const nextRank = getPlayerUtcRank(utcRankingPoints)
        const contenderEliminatorWon = earnsTitleShotAfterContenderWin(
          nextRank,
          utcOpponentRank,
          won,
          easierMatchup,
          current.week,
          titleShotBlockedUntil,
        )
        if (contenderEliminatorWon) {
          stageIndex = 7
          utcTitleShotEarned = true
          contractJournal.push(`ÉLIMINATOIRE UTC VALIDÉE · La victoire sur le #${utcOpponentRank} confirme votre statut de prétendant #2. Le prochain combat sera obligatoirement contre le champion #1.`)
        } else if (won) {
          contractJournal.push(nextRank
            ? `Classement UTC : progression vers la place #${nextRank} (${utcRankingPoints}/32 points).`
            : `Première victoire UTC : ${utcRankingPoints}/4 points pour entrer dans le Top 15.`)
        } else {
          contractJournal.push(previousRank && nextRank
            ? `Classement UTC : recul de #${previousRank} à #${nextRank} après la défaite.`
            : previousRank ? 'La défaite provoque une sortie du Top 15 UTC.' : 'La défaite retarde l’entrée dans le Top 15 UTC.')
        }
      }
      if (fight.championshipLeague === 'utc' && !fight.titleDefense && !won && !isBmfFight) {
        stageIndex = 6
        utcRankingPoints = 20
        titleShotBlockedUntil = current.week + 12
        utcTitleShotEarned = false
        contractJournal.push(`Le combat pour la ceinture est perdu : retour #${getLeagueStandingRank(getPlayerUtcRank(utcRankingPoints)) ?? 7} et nouvelle éliminatoire Top 3 obligatoire après douze mois de blocage.`)
      }
      if (fight.championshipLeague === 'utc' && won && !fight.titleDefense && !isBmfFight) {
        stageIndex = 8
        utcRankingPoints = 32
        utcTitleShotEarned = false
        contractJournal.push('SOMMET UTC · Le champion #1 est battu : la ceinture est remportée et le règne commence.')
      }
      if (current.stageIndex === 8 && !won && !isBmfFight) {
        stageIndex = 6
        utcRankingPoints = 26
        titleShotBlockedUntil = current.week + 18
        utcTitleShotEarned = false
        contractJournal.push('La ceinture UTC est perdue : retour #4 et fermeture de la route au titre pendant dix-huit mois.')
      }

      if (current.stageIndex === 5) {
        const gflChampionAfterFight = (current.activeLeagueTitle === 'gfl' && !(fight.titleDefense && !won))
          || (fight.championshipLeague === 'gfl' && won)
        const previousGflRank = getPlayerGflRank(gflRankingPoints)
        const gflOpponentRank = current.scheduledOpponent?.ranking ?? null
        const gflRankingChange = won
          ? easierMatchup ? 1 : getRankedWinPointGain('gfl', finish, gflOpponentRank, previousGflRank)
          : previousGflRank && previousGflRank <= 5 ? -5 : -4
        gflRankingPoints = clamp(gflRankingPoints + gflRankingChange, 0, 32)
        if (fight.championshipLeague === 'gfl' && won) gflRankingPoints = 32
        if (fight.championshipLeague === 'gfl' && fight.titleDefense && !won) gflRankingPoints = 26
        gflRecentResults = [...gflRecentResults, won ? 'W' as const : 'L' as const].slice(-5)
        if (won && finish) gflFinishes += 1
        if (fight.championshipLeague === 'gfl' && !won) {
          gflRankingPoints = 22
          gflRecentResults = ['L']
          gflTitleShotBlockedUntil = current.week + 12
          gflTitleShotEarned = false
          contractJournal.push('TITLE SHOT GFL PERDU · Retour #6, douze mois de blocage puis une nouvelle victoire éliminatoire contre un membre du Top 3 exigée.')
        }
        const nextGflRank = getPlayerGflRank(gflRankingPoints)
        const contenderEliminatorWon = !fight.championshipLeague && earnsTitleShotAfterContenderWin(
          nextGflRank,
          gflOpponentRank,
          won,
          easierMatchup,
          current.week,
          gflTitleShotBlockedUntil,
        )
        if (fight.championshipLeague === 'gfl') gflTitleShotEarned = false
        else if (contenderEliminatorWon) gflTitleShotEarned = true
        if (won) {
          contractJournal.push(nextGflRank
            ? `Classement GFL : progression vers la place #${nextGflRank} (${gflRankingPoints}/32 points).`
            : `Victoire GFL non classée : ${gflRankingPoints}/4 points nécessaires pour entrer dans le Top 15.`)
          if (contenderEliminatorWon) {
            contractJournal.push(`ÉLIMINATOIRE GFL VALIDÉE · La victoire sur le #${gflOpponentRank} confirme votre statut de prétendant #2. Le prochain combat sera obligatoirement contre le champion #1.`)
          }
        } else {
          contractJournal.push(previousGflRank && nextGflRank
            ? `Classement GFL : recul de #${previousGflRank} à #${nextGflRank} après la défaite.`
            : previousGflRank ? 'La défaite provoque une sortie du Top 15 GFL.' : 'La défaite retarde l’entrée dans le Top 15 GFL.')
        }

        const contract = current.activeContract ?? { league: 'gfl', organization: 'GFL · Global Fighters League', cycle: 1, totalFights: 5, completed: 0, wins: 0, losses: 0, purseMultiplier: 1 }
        const updatedContract: LeagueContract = {
          ...contract,
          completed: Math.min(contract.totalFights, contract.completed + 1),
          wins: contract.wins + (won ? 1 : 0),
          losses: contract.losses + (won ? 0 : 1),
        }
        nextActiveContract = updatedContract

        const recruitmentDecision = evaluateUtcRecruitment({
          professionalWins: record.proWins,
          professionalLosses: record.proLosses,
          overall: getOverall(traits) - (style.id === 'mma-school' ? 1 : 0),
          notoriety: traits.notoriety,
          gflRank: nextGflRank,
          isGflChampion: gflChampionAfterFight,
          gflContractCompleted: updatedContract.completed,
          gflContractWins: updatedContract.wins,
          gflContractTotal: updatedContract.totalFights,
          gflFinishes,
          gflRecentResults,
          hasPromisingProspectBadge: badges.includes(promisingProspectBadge),
          hasEliteSpecialty: hasEliteMmaSpecialty(style.id, traits, 'utc'),
          age: getCareerAge(identity.age, current.week),
          currentMonth: current.week,
          utcReentryBlockedUntil: current.utcReentryBlockedUntil,
          utcApproachCooldownUntil,
          recruitmentAttempts: utcRecruitmentAttempts,
        })
        logUtcRecruitmentDecision(recruitmentDecision)

        if (won && recruitmentDecision.eligible && recruitmentDecision.route) {
          const contractCompleted = updatedContract.completed >= updatedContract.totalFights
          const routeLabel = utcRecruitmentRouteLabels[recruitmentDecision.route]
          const gflCounterPurse = contractCompleted
            ? Math.round(getFightPurse(5, traits.notoriety, record, current.careerStats, {
                rank: nextGflRank,
                isChampion: gflChampionAfterFight,
                isTitleFight: gflChampionAfterFight,
              }) * 1.15)
            : undefined
          pendingContractOffer = {
            kind: contractCompleted ? 'utc-entry' : 'utc-buyout',
            title: recruitmentDecision.route === 'gfl-champion'
              ? 'L’UTC veut recruter le champion GFL'
              : recruitmentDecision.route === 'media-star'
                ? 'L’UTC mise sur votre statut de superstar'
                : `L’UTC valide votre ${routeLabel}`,
            detail: `Après ${updatedContract.completed} combat${updatedContract.completed > 1 ? 's' : ''} GFL (${updatedContract.wins}-${updatedContract.losses}), la route « ${routeLabel} » ouvre les négociations. ${contractCompleted ? 'Le contrat GFL est terminé.' : `L’UTC propose de racheter les ${updatedContract.totalFights - updatedContract.completed} combats restants.`} Vous repartirez non classé à l’UTC, avec une première opposition adaptée à votre parcours.`,
            organization: 'UTC · United Titan Championship',
            proposedFights: 5,
            proposedPurseMultiplier: contractCompleted ? 1 : 1.15,
            proposedPursePerFight: Math.round(getFightPurse(6, traits.notoriety, record, current.careerStats) * (contractCompleted ? 1 : 1.15)),
            alternativeOrganization: contractCompleted ? 'GFL · Global Fighters League' : undefined,
            alternativeDetail: contractCompleted
              ? gflChampionAfterFight
                ? 'Défendre la ceinture GFL et conserver le meilleur salaire garanti hors UTC.'
                : 'Signer cinq combats supplémentaires pour viser la ceinture GFL avec une meilleure garantie immédiate.'
              : undefined,
            alternativeFights: contractCompleted ? 5 : undefined,
            alternativePurseMultiplier: contractCompleted ? 1.15 : undefined,
            alternativePursePerFight: gflCounterPurse,
          }
          contractJournal.push(`APPROCHE UTC · ${routeLabel.toUpperCase()} · dossier validé après ${updatedContract.completed} combats GFL.`)
        } else if (updatedContract.completed >= updatedContract.totalFights) {
          const dossierReviewed = current.week >= utcApproachCooldownUntil
          if (dossierReviewed) {
            utcRecruitmentAttempts += 1
            lastUtcDossierRejectionMonth = current.week
            utcApproachCooldownUntil = current.week + Math.min(60, 18 + Math.max(0, utcRecruitmentAttempts - 1) * 12)
          }
          if (updatedContract.wins >= 3) {
            const renewalChampion = gflChampionAfterFight
            pendingContractOffer = {
              kind: 'gfl-renewal',
              title: 'Renouvellement GFL proposé',
              detail: `Bilan du contrat : ${updatedContract.wins}-${updatedContract.losses}. La ligue propose un nouveau cycle de cinq combats.`,
              organization: 'GFL · Global Fighters League',
              proposedFights: 5,
              proposedPurseMultiplier: 1.08,
              proposedPursePerFight: Math.round(getFightPurse(5, traits.notoriety, record, current.careerStats, {
                rank: nextGflRank,
                isChampion: renewalChampion,
                isTitleFight: renewalChampion,
              }) * 1.08),
            }
            const blockingReason = recruitmentDecision.blockers.length > 0
              ? recruitmentDecision.blockers.join(', ')
              : 'aucune route sportive, spectaculaire ou médiatique validée'
            contractJournal.push(dossierReviewed
              ? `Le bilan est positif, mais l’UTC ne valide pas encore le dossier (${blockingReason}). La GFL propose un nouveau contrat.`
              : `Le bilan est positif, mais le délai imposé après le précédent refus UTC court encore. La GFL propose un nouveau contrat sans déposer un nouveau dossier.`)
          } else {
            stageIndex = 4
            gflRankingPoints = 0
            nextActiveContract = null
            pendingContractOffer = null
            contractMarket = {
              targetLeague: 'private',
              nextOfferMonth: current.week + 2,
              declinedOffers: 0,
              questionsBeforeNextOffer: 1,
              declinedOrganizations: ['GFL · Global Fighters League'],
              leagueCooldowns: { gfl: current.week + 12 },
            }
            pendingContractExit = {
              league: 'gfl',
              organization: 'GFL · Global Fighters League',
              contractRecord: `${updatedContract.wins}-${updatedContract.losses}`,
              message: 'Vos performances sur ce cycle n’ont pas convaincu les organisateurs. Le contrat arrive à son terme et ne sera pas renouvelé.',
              nextStep: `Vous devenez agent libre. Votre manager cherchera une offre en ligue privée ; aucun contrat ne sera signé automatiquement.`,
            }
            gflReentryBlockedUntil = current.week + 12
            contractJournal.push(`FIRED · La GFL ne renouvelle pas le contrat terminé à ${updatedContract.wins}-${updatedContract.losses}. Statut d’agent libre et douze mois sans nouvelle offre GFL.`)
          }
        }
      }

      if (current.stageIndex >= 6 && current.activeContract?.league === 'utc' && countsTowardLeagueContract(fight.specialChampionship)) {
        const contract = current.activeContract
        const updatedContract: LeagueContract = {
          ...contract,
          completed: Math.min(contract.totalFights, contract.completed + 1),
          wins: contract.wins + (won ? 1 : 0),
          losses: contract.losses + (won ? 0 : 1),
        }
        nextActiveContract = updatedContract

        const contractWinRate = updatedContract.wins / updatedContract.totalFights
        if (shouldDismissFromUtc(utcRecentResults)) {
          pendingContractOffer = {
            kind: 'gfl-relegation',
            title: 'Sept défaites consécutives mettent fin au contrat UTC',
            detail: `La direction active son seuil de licenciement après ${UTC_DISMISSAL_LOSS_STREAK} défaites UTC d’affilée. La GFL propose immédiatement cinq combats pour relancer la carrière.`,
            organization: 'GFL · Global Fighters League',
            proposedFights: 5,
            proposedPurseMultiplier: 1,
            proposedPursePerFight: getFightPurse(5, traits.notoriety, record, current.careerStats),
          }
          pendingContractExit = {
            league: 'utc',
            organization: 'UTC · United Titan Championship',
            contractRecord: `${updatedContract.wins}-${updatedContract.losses}`,
            message: `${UTC_DISMISSAL_LOSS_STREAK} défaites consécutives à l’UTC déclenchent le licenciement. Le contrat prend fin, quel que soit le nombre de combats restant dans le cycle.`,
            nextStep: 'La GFL propose directement une relance de cinq combats. Vous pourrez accepter cette offre ou tester librement le marché.',
          }
          contractJournal.push(`${UTC_DISMISSAL_LOSS_STREAK} DÉFAITES UTC CONSÉCUTIVES · Licenciement et proposition immédiate de relance en GFL.`)
        } else if (updatedContract.completed >= updatedContract.totalFights) {
          if (contractWinRate >= 0.6) {
            const proposedFights: 5 | 10 = contractWinRate === 1 ? 10 : 5
            const revaluation = contractWinRate === 1 ? 1.35 : contractWinRate >= 0.8 ? 1.2 : 1.08
            const proposedPurseMultiplier = normalizeContractPurseMultiplier(Math.round(updatedContract.purseMultiplier * revaluation * 100) / 100)
            const renewalRank = getPlayerUtcRank(utcRankingPoints)
            const renewalChampion = (current.activeLeagueTitle === 'utc' || current.stageIndex === 8 || fight.championshipLeague === 'utc' && won) && !(fight.titleDefense && !won)
            const renewalStage = renewalChampion ? 8 : stageIndex >= 7 ? 7 : 6
            pendingContractOffer = {
              kind: 'utc-renewal',
              title: contractWinRate === 1 ? 'L’UTC offre un contrat majeur de dix combats' : 'L’UTC propose un contrat revalorisé',
              detail: `Bilan du cycle : ${updatedContract.wins}-${updatedContract.losses} (${Math.round(contractWinRate * 100)} %). L’offre porte sur ${proposedFights} combats avec une rémunération par combat revalorisée de ${formatMultiplierChange(proposedPurseMultiplier)}.`,
              organization: 'UTC · United Titan Championship',
              proposedFights,
              proposedPurseMultiplier,
              proposedPursePerFight: Math.round(getFightPurse(renewalStage, traits.notoriety, record, current.careerStats, {
                rank: renewalRank,
                isChampion: renewalChampion,
                isTitleFight: renewalStage >= 7,
              }) * proposedPurseMultiplier),
            }
            contractJournal.push(contractWinRate === 1
              ? 'Cycle UTC parfait : la ligue propose dix combats et une forte revalorisation.'
              : 'Bilan UTC positif : un contrat successif plus fructueux est proposé.')
          } else {
            const proposedPurseMultiplier = normalizeContractPurseMultiplier(Math.round(updatedContract.purseMultiplier * .92 * 100) / 100)
            const renewalRank = getPlayerUtcRank(utcRankingPoints)
            const renewalChampion = (current.activeLeagueTitle === 'utc' || current.stageIndex === 8 || fight.championshipLeague === 'utc' && won) && !(fight.titleDefense && !won)
            const renewalStage = renewalChampion ? 8 : stageIndex >= 7 ? 7 : 6
            pendingContractOffer = {
              kind: 'utc-renewal',
              title: 'L’UTC maintient le combattant sous surveillance',
              detail: `Le cycle se termine sur un bilan de ${updatedContract.wins}-${updatedContract.losses} (${Math.round(contractWinRate * 100)} %). Le contrat est prolongé de cinq combats avec une rémunération revue à la baisse. Le licenciement ne pourra intervenir qu’après ${UTC_DISMISSAL_LOSS_STREAK} défaites UTC consécutives.`,
              organization: 'UTC · United Titan Championship',
              proposedFights: 5,
              proposedPurseMultiplier,
              proposedPursePerFight: Math.round(getFightPurse(renewalStage, traits.notoriety, record, current.careerStats, {
                rank: renewalRank,
                isChampion: renewalChampion,
                isTitleFight: renewalStage >= 7,
              }) * proposedPurseMultiplier),
            }
            contractJournal.push(`Bilan UTC insuffisant, mais seuil de licenciement non atteint : nouveau cycle probatoire de cinq combats.`)
          }
        }
      }

      const promotion = stageIndex > current.stageIndex ? careerStages[stageIndex].name : undefined
      const previousStats = current.careerStats ?? { peakStageIndex: current.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
      const payoutRank = current.stageIndex === 4
        ? getPlayerPrivateRank(record, privateRankingPoints)
        : current.stageIndex === 5
          ? getPlayerGflRank(gflRankingPoints)
          : current.stageIndex >= 6 ? getPlayerUtcRank(utcRankingPoints) : null
      const championBeforePayout = current.activeLeagueTitle === getRankedLeague(current.stageIndex) || current.stageIndex === 8
      const pay = getFightPayBreakdown(
        fight,
        current.stageIndex,
        traits.notoriety,
        traits.popularity,
        payoutRank,
        championBeforePayout,
        previousStats,
        current.controversy ?? 0,
        won,
        method,
        current.opponentSeed ?? current.week,
        current.mediaBuzz ?? 0,
        fightIdentity.commercialGrowth,
      )
      const purseEarned = pay.total
      const currentFinances = current.finances ?? { cash: 600, careerEarnings: 0, careerExpenses: 0, investments: 0 }
      const pendingVentureCapital = (current.investmentVentures ?? []).reduce((total, venture) => total + venture.principal, 0)
      const investmentGrowth = getInvestmentGrowth({ ...currentFinances, investments: Math.max(0, currentFinances.investments - pendingVentureCapital) }, 1, current.stageIndex, traits.notoriety, previousStats.assets?.length ?? 0)
      const finances: CareerFinances = {
        ...currentFinances,
        cash: currentFinances.cash + purseEarned,
        careerEarnings: currentFinances.careerEarnings + purseEarned,
        investments: currentFinances.investments + investmentGrowth,
        investmentReturns: (currentFinances.investmentReturns ?? 0) + investmentGrowth,
      }
      const belts = [...previousStats.belts]
      const titleReigns = [...(previousStats.titleReigns ?? [])]
      let activeLeagueTitle = current.activeLeagueTitle ?? (current.stageIndex === 8 ? 'utc' : null)
      let championshipWon: string | undefined
      let specialChampionshipWon: 'bmf' | undefined
      const championshipLegacyEvents: string[] = []
      const personalMilestones = [...(current.personalMilestones ?? [])]
      let titleDefenseGained = 0
      let titleWinsGained = 0
      if (isBmfFight && won) {
        const beltName = 'Ceinture BMF · « Baddest Motherfucker »'
        if (!belts.includes(beltName)) belts.push(beltName)
        championshipWon = beltName
        specialChampionshipWon = 'bmf'
        titleWinsGained = 1
        if (!badges.includes('Baddest Motherfucker')) badges.push('Baddest Motherfucker')
        traits.popularity = clamp(traits.popularity + 8)
        personalMilestones.push(`Baddest Motherfucker · ${getCareerCalendar(current.week).label}`)
        titleReigns.push({
          league: 'bmf',
          beltName,
          organization: 'UTC · United Titan Championship',
          startMonth: current.week,
          defenses: 0,
        })
        championshipLegacyEvents.push('L’UTC vous couronne officiellement « Baddest Motherfucker » devant le monde entier.')
        contractJournal.push(`BMF REMPORTÉE · Titre spécial « Baddest Motherfucker » et cashprize de ${formatUsd(fight.specialCashPrizeUsd ?? bmfCashPrizeUsd)}.`)
      } else if (isBmfFight && !won) {
        contractJournal.push('BMF PERDUE · La ceinture spéciale échappe au combattant, sans modifier son classement ni une éventuelle ceinture UTC classique.')
      } else if (fight.championshipLeague && won && !fight.titleDefense) {
        const beltName = fight.championshipName ?? getMmaBeltName(fight.championshipLeague, current.activeContract?.organization)
        if (!belts.includes(beltName)) belts.push(beltName)
        championshipWon = beltName
        titleWinsGained = 1
        activeLeagueTitle = fight.championshipLeague
        titleReigns.push({
          league: fight.championshipLeague,
          beltName,
          organization: current.activeContract?.organization ?? careerStages[current.stageIndex].name,
          startMonth: current.week,
          defenses: 0,
        })
        contractJournal.push(`NOUVEAU CHAMPION · ${beltName} remportée en ${getCareerCalendar(current.week).label}.`)
        const clubMilestonePrefix = 'Club du quartier renommé'
        if (!personalMilestones.some((milestone) => milestone.startsWith(clubMilestonePrefix))) {
          const clubMilestone = `${clubMilestonePrefix} · Le club formateur porte désormais le nom de ${identity.firstName} ${identity.lastName}.`
          personalMilestones.push(clubMilestone)
          championshipLegacyEvents.push(`Le club du quartier veut se renommer en votre nom : « ${identity.firstName} ${identity.lastName} MMA ».`)
        }
        if (fight.championshipLeague === 'utc') {
          const statueMilestonePrefix = 'Statue dans la ville natale'
          if (!personalMilestones.some((milestone) => milestone.startsWith(statueMilestonePrefix))) {
            const statueMilestone = `${statueMilestonePrefix} · Une statue de ${identity.firstName} ${identity.lastName} a été érigée à ${identity.city}.`
            personalMilestones.push(statueMilestone)
            championshipLegacyEvents.push(`Une statue de vous a été érigée dans votre ville natale : ${identity.city}.`)
          }
        }
      } else if (fight.championshipLeague && won && fight.titleDefense) {
        titleDefenseGained = 1
        const reignIndex = findActiveTitleReignIndex(titleReigns, fight.championshipLeague)
        if (reignIndex >= 0) titleReigns[reignIndex] = { ...titleReigns[reignIndex], defenses: titleReigns[reignIndex].defenses + 1 }
        contractJournal.push(`DÉFENSE DE CEINTURE · Le règne continue après une défense réussie en ${getCareerCalendar(current.week).label}.`)
      } else if (fight.championshipLeague && !won && fight.titleDefense) {
        const reignIndex = findActiveTitleReignIndex(titleReigns, fight.championshipLeague)
        if (reignIndex >= 0) titleReigns[reignIndex] = { ...titleReigns[reignIndex], endMonth: current.week }
        activeLeagueTitle = null
        contractJournal.push(`FIN DE RÈGNE · La ceinture est perdue en ${getCareerCalendar(current.week).label}.`)
      }
      if (activeLeagueTitle && getRankedLeague(stageIndex) !== activeLeagueTitle) {
        const reignIndex = findActiveTitleReignIndex(titleReigns, activeLeagueTitle)
        if (reignIndex >= 0) titleReigns[reignIndex] = { ...titleReigns[reignIndex], endMonth: current.week }
        contractJournal.push(`CEINTURE VACANTE · Le départ vers une autre organisation clôt le règne en ${getCareerCalendar(current.week).label}.`)
        activeLeagueTitle = null
      }
      const newPrivateRank = getPlayerPrivateRank(record, privateRankingPoints)
      const newGflRank = getPlayerGflRank(gflRankingPoints)
      const newUtcRank = getPlayerUtcRank(utcRankingPoints)
      const nextCadence = getFightCadence(stageIndex, newPrivateRank, newUtcRank, newGflRank, getCareerAge(identity.age, current.week))
      const careerStats: CareerStats = {
        ...previousStats,
        peakStageIndex: Math.max(previousStats.peakStageIndex, stageIndex),
        bestPrivateRank: newPrivateRank ? Math.min(previousStats.bestPrivateRank ?? 15, newPrivateRank) : previousStats.bestPrivateRank,
        bestUtcRank: newUtcRank ? Math.min(previousStats.bestUtcRank ?? 15, newUtcRank) : previousStats.bestUtcRank ?? null,
        belts,
        titleWins: (previousStats.titleWins ?? Math.max(previousStats.titleReigns?.length ?? 0, previousStats.belts.length)) + titleWinsGained,
        titleDefenses: previousStats.titleDefenses + titleDefenseGained,
        sponsorshipIncome: previousStats.sponsorshipIncome + pay.sponsorEarned,
        titleReigns,
        biggestPurse: Math.max(previousStats.biggestPurse, pay.organizationPay),
        firstTitleMonth: previousStats.firstTitleMonth ?? (championshipWon ? current.week : undefined),
        utcTitleMonth: previousStats.utcTitleMonth ?? (championshipWon && fight.championshipLeague === 'utc' ? current.week : undefined),
        utcTitleFailures: (previousStats.utcTitleFailures ?? 0) + (fight.championshipLeague === 'utc' && !fight.titleDefense && !won ? 1 : 0),
        lastUtcTitleFailureMonth: fight.championshipLeague === 'utc' && !fight.titleDefense && !won ? current.week : previousStats.lastUtcTitleFailureMonth,
        bmfTitleMonth: specialChampionshipWon === 'bmf' ? current.week : previousStats.bmfTitleMonth,
      }
      const resolvedOpponentProfile: OpponentProfile = {
        name: fight.opponent,
        record: fight.opponentRecord ?? 'Palmarès non communiqué',
        archetype: fight.archetype,
        countryId: current.pendingRematchOpponent?.countryId || activeCountryId,
        countryName: current.pendingRematchOpponent?.countryName || (countries.find((country) => country.id === activeCountryId)?.title ?? ''),
      }
      const postFightAge = getCareerAge(identity.age, current.week)
      const postFightInjuryChance = (.018
        + fight.totalRounds * .006
        + (won ? 0 : .02)
        + (fight.format === 'title' ? .015 : 0)
        + Math.max(0, current.fatigue - 70) * .008
        + (postFightAge >= 38 ? .02 : postFightAge >= 34 ? .008 : 0)) * personalityGameplay.injuryRiskMultiplier
      const newFightInjury = !current.activeInjury
        && current.week - (current.lastInjuryMonth ?? -999) >= 10
        && Math.random() < postFightInjuryChance
        ? createCareerInjury(current.week + 1, (current.opponentSeed ?? 1) + fight.round * 101, 'fight')
        : null
      const majorLeagueVictory = won && current.stageIndex >= 5
      const majorLeagueWins = (current.majorLeagueWins ?? 0) + (majorLeagueVictory ? 1 : 0)
      let fighterNickname = current.fighterNickname ?? null
      let nicknameUnlocked: string | null = null
      if (!fighterNickname && majorLeagueVictory && majorLeagueWins >= 3) {
        const baseNicknameChance = majorLeagueWins >= 6 ? 1 : majorLeagueWins === 5 ? .65 : majorLeagueWins === 4 ? .42 : .28
        const titleMomentBonus = fight.championshipLeague ? .2 : 0
        if (Math.random() < Math.min(1, baseNicknameChance + titleMomentBonus)) {
          fighterNickname = pickFighterNickname(background.country.id, getDomains(traits), (current.opponentSeed ?? 1) + current.week * 131 + majorLeagueWins * 977)
          nicknameUnlocked = fighterNickname
        }
      }
      const rawFightTeamTrustDelta = won ? 2 + personalityGameplay.victoryTeamTrustBonus : wasAlreadyOnLosingStreak ? -3 : -2
      const fightTeamTrustDelta = rawFightTeamTrustDelta >= 0
        ? Math.round(rawFightTeamTrustDelta * fightIdentity.teamTrustGrowth)
        : Math.round(rawFightTeamTrustDelta * fightIdentity.teamTrustPenalty)
      const legendaryMomentumGained = won && !isBmfFight && (fight.format === 'major' || fight.format === 'title' || Boolean(championshipWon)) ? 1 : 0
      const legendaryMomentum = Math.min(3, (current.legendaryMomentum ?? 0) + legendaryMomentumGained)
      const currentFollowers = current.followers ?? getFollowerCount(current.traits.notoriety)
      const followersGained = getFightFollowerDelta({
        stageIndex: current.stageIndex,
        currentFollowers,
        won,
        titleFight: Boolean(fight.championshipLeague) || fight.format === 'title' || isBmfFight,
        titleDefense: Boolean(fight.titleDefense),
        championshipWon: Boolean(championshipWon || specialChampionshipWon),
        finish,
        spectacular: Boolean(finish && scenario.spectacular),
        specialChampionship: isBmfFight ? 'bmf' : undefined,
      })

      return {
        ...current,
        phase: 'result',
        week: current.week + 1,
        weeksSinceFight: 0,
        scheduledFightMonth: current.week + nextCadence.minMonthsBetweenFights,
        scheduledOpponent: null,
        scheduledOpponentRating: null,
        scheduledFightType: null,
        fightOfferDeclines: 0,
        fightMonths: [...(current.fightMonths ?? []), current.week].slice(-24),
        fightHistory: [...(current.fightHistory ?? []), {
          id: `mma-${current.week}-${current.opponentSeed ?? fight.opponent}`,
          dateMonth: current.week,
          dateLabel: getFightDateLabel(current.week, current.opponentSeed ?? fight.opponent.length),
          opponent: fight.opponent,
          opponentRecord: fight.opponentRecord,
          opponentRating: fight.opponentRating,
          won,
          method,
          league: current.activeContract?.organization ?? careerStages[current.stageIndex]?.name ?? 'Circuit MMA',
          stageIndex: current.stageIndex,
          combatType: 'MMA' as const,
          format: fight.format ?? (fight.totalRounds === 5 ? 'title' : fight.totalRounds === 3 ? 'major' : 'condensed'),
          titleFight: Boolean(fight.championshipLeague || fight.specialChampionship),
          titleDefense: fight.titleDefense,
          championshipWon,
        }],
        opponentHistory: [...(current.opponentHistory ?? []), fight.opponent].slice(-20),
        lastDefeatOpponent: won ? current.lastDefeatOpponent ?? null : resolvedOpponentProfile,
        pendingRematchOpponent: null,
        defeatReactionPending: !won,
        opponentAnnouncementDelay: stageIndex <= 2 ? 1 : 1 + Math.floor(Math.random() * 2),
        opponentSeed: Math.floor(Math.random() * 2_147_483_647),
        lastMajorFightMonth: fight.format === 'major' || fight.format === 'title' ? current.week : current.lastMajorFightMonth,
        privateRankingPoints,
        gflRankingPoints,
        gflRecentResults,
        gflFinishes,
        gflTitleShotBlockedUntil,
        gflTitleShotEarned,
        utcRankingPoints,
        utcRecentResults,
        titleShotBlockedUntil,
        utcTitleShotEarned,
        activeLeagueTitle,
        gflReentryBlockedUntil,
        utcApproachCooldownUntil,
        utcRecruitmentAttempts,
        lastUtcDossierRejectionMonth,
        recentResults: [...(current.recentResults ?? []), won ? 'W' as const : 'L' as const].slice(-5),
        stageIndex,
        activeContract: nextActiveContract,
        pendingContractOffer,
        pendingContractExit,
        contractMarket,
        regionalRebuildFailures,
        forcedRetirementReason,
        utcWins,
        majorLeagueWins,
        fighterNickname,
        fighterPotential: nextFighterPotential,
        developmentRate: nextDevelopmentRate,
        coachTier,
        coachName,
        legendaryMomentum,
        traits,
        followers: Math.max(0, currentFollowers + followersGained),
        controversy: clamp((current.controversy ?? 0) - 2),
        teamTrust: clamp((current.teamTrust ?? 65) + fightTeamTrustDelta),
        fatigue: clamp(current.fatigue * .35 + nextCadence.postFightFatigue + (fight.totalRounds >= 5 ? 6 : fight.totalRounds >= 3 ? 4 : 0) + (won ? 0 : 5)),
        readiness: Math.max(5, nextCadence.postFightReadiness - (won ? 0 : 8)),
        campLoad: 0,
        fightCampPreparation: { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
        record,
        finances,
        careerStats,
        personalMilestones: personalMilestones.slice(-12),
        activeInjury: newFightInjury ?? current.activeInjury ?? null,
        lastInjuryMonth: newFightInjury ? current.week + 1 : current.lastInjuryMonth,
        badges,
        badgeProgress,
        bmfArc: isBmfFight && current.bmfArc ? { ...current.bmfArc, status: won ? 'won' : 'lost' } : current.bmfArc,
        activeFight: { ...fight, rounds, playerEnergy, opponentEnergy, opponentLegDamage, opponentBodyDamage, opponentCut, spectacularUsed, techniqueHistory },
        lastResult: {
          won,
          method,
          opponent: fight.opponent,
          promotion,
          purseEarned,
          guaranteedPurse: pay.guaranteedPurse,
          winBonus: pay.winBonus,
          titleBonus: pay.titleBonus,
          performanceBonus: pay.performanceBonus,
          sponsorEarned: pay.sponsorEarned,
          championshipWon,
          championshipLegacyEvents,
          specialChampionshipWon,
          specialCashPrizeUsd: isBmfFight ? fight.specialCashPrizeUsd ?? bmfCashPrizeUsd : undefined,
          followersGained,
        },
        journal: [
          `${won ? 'Victoire' : 'Défaite'} contre ${fight.opponent} · ${method}.`,
          ...championshipLegacyEvents.map((event) => `HÉRITAGE DU CHAMPION · ${event}`),
          ...(nicknameUnlocked ? [`SURNOM DE COMBATTANT · Après ${majorLeagueWins} victoires en ligue majeure, le public baptise désormais ${formatFighterName(identity.firstName, identity.lastName, nicknameUnlocked)}.`] : []),
          ...(newFightInjury ? [`BILAN MÉDICAL · ${newFightInjury.name}. Le prochain retour au camp commencera par une décision de soins.`] : []),
          fightExperience.journal,
          `RÉMUNÉRATION DU COMBAT · ${getGuaranteedFightPayLabel(pay.guaranteedPurse)} : ${formatMoney(pay.guaranteedPurse)}${pay.winBonus > 0 ? ` · prime de victoire ${formatMoney(pay.winBonus)}` : ''}${pay.performanceBonus > 0 ? ` · prime de performance ${formatMoney(pay.performanceBonus)}` : ''}${pay.titleBonus > 0 ? ` · prime de titre ${formatMoney(pay.titleBonus)}` : ''}.`,
          ...(pay.sponsorEarned > 0 ? [`PARTENAIRES · ${formatMoney(pay.sponsorEarned)} issus des sponsors et droits d’image autour du combat.`] : []),
          ...(investmentGrowth > 0 ? [`PATRIMOINE · Les investissements progressent de ${formatMoney(investmentGrowth)} pendant ce cycle.`] : []),
          ...(!won ? [`CONSÉQUENCES · Confiance, sang-froid, notoriété et relation avec le staff diminuent${wasAlreadyOnLosingStreak ? ' fortement à cause de la série de défaites' : ''}.`] : []),
          ...(badgeWasUnlocked ? [`Badge débloqué : ${badgeName}.`] : []),
          ...(promisingProspectUnlocked ? [`DESTINÉE RARE · ${promisingProspectBadge} : potentiel porté à 98, progression accélérée et accès anticipé aux grandes opportunités.`] : []),
          ...(legendaryMomentumGained ? [`ÉLAN LÉGENDAIRE · La grande victoire charge 1 point d’élan (${legendaryMomentum}/3), utilisable dans un moment décisif.`] : []),
          ...(meritProgressionUnlocked ? [`PROGRESSION SPORTIVE · Les résultats sur la durée font réévaluer le potentiel à ${Math.round(nextFighterPotential)}/95 et la vitesse de développement à ${Math.round(nextDevelopmentRate * 100)} %.`] : []),
          ...(promotion ? [`Nouveau contrat : ${promotion}.`] : []),
          ...contractJournal,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function playNightclubRound(choice: NightclubChoice) {
    setProgress((current) => {
      const fight = current.nightclubFight
      if (!fight || current.phase !== 'nightclub-fight') return current
      const scripts: Record<NightclubChoice, string[]> = {
        control: [
          'Vous gardez vos distances, bloquez une tentative maladroite et repoussez l’homme sans perdre votre équilibre.',
          'Votre calme contraste avec son agitation. Un simple cadrage suffit à contrôler l’échange.',
          'Vous le laissez s’épuiser puis fermez toutes les issues sans frapper inutilement.',
        ],
        pressure: [
          'Vous avancez derrière une garde compacte. La pression de champion le fait immédiatement reculer.',
          'Un crochet au corps coupe son souffle et transforme son assurance en panique.',
          'Acculé près du vestiaire, il n’a plus aucun espace pour répondre.',
        ],
        finish: [
          'Une feinte suffit à créer l’ouverture. Votre premier coup net lui rappelle la différence de niveau.',
          'Vous placez un enchaînement court et spectaculaire devant une salle désormais silencieuse.',
          'Le crochet final part proprement : KO immédiat. Le service de sécurité intervient enfin.',
        ],
      }
      const roundText = fight.round === 3
        ? 'Vous créez une dernière ouverture et placez un crochet court, net et spectaculaire : KO. Le service de sécurité intervient pendant que toute la salle filme la scène.'
        : scripts[choice][fight.round - 1]
      const roundResult: NightclubRoundResult = { round: fight.round, choice, text: roundText }
      const rounds = [...fight.rounds, roundResult]
      if (fight.round < 3) return { ...current, nightclubFight: { round: fight.round + 1, rounds } }

      const previousPersonalityBadgeHistory = [...new Set([...(current.personalityBadgeHistory ?? []), ...(current.personalityBadges ?? [])])]
      const badBoyUnlocked = !previousPersonalityBadgeHistory.includes('Bad Boy')
      const personalityBadges = ['Bad Boy', ...(current.personalityBadges ?? []).filter((badge) => badge !== 'Bad Boy')].slice(0, MAX_ACTIVE_PERSONALITY_BADGES)
      const personalityBadgeHistory = [...new Set([...previousPersonalityBadgeHistory, 'Bad Boy'])]
      const badges = [...new Set([...(current.badges ?? []), 'KO de la soirée'])]
      const currentFollowers = current.followers ?? getFollowerCount(current.traits.notoriety)
      const followersGained = getDecisionFollowerDelta({
        category: 'Événement spécial',
        notorietyDelta: 8,
        buzz: 14,
        stageIndex: current.stageIndex,
        currentFollowers,
      })
      return {
        ...current,
        phase: 'nightclub-result',
        nightclubFight: { round: 3, rounds, badgeUnlocked: badBoyUnlocked },
        personalityBadges,
        personalityBadgeHistory,
        badges,
        traits: { ...current.traits, notoriety: clamp(current.traits.notoriety + 8), confidence: clamp(current.traits.confidence + 5), discipline: clamp(current.traits.discipline - 4) },
        followers: Math.max(0, currentFollowers + followersGained),
        controversy: clamp((current.controversy ?? 0) + 24),
        teamTrust: clamp((current.teamTrust ?? 65) - 10),
        mediaBuzz: 14,
        journal: [
          ...(badBoyUnlocked ? ['BAD BOY · La vidéo du KO en soirée devient virale. Le badge Bad Boy est débloqué automatiquement.'] : []),
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function finishNightclubFight() {
    setProgress((current) => ({ ...current, phase: 'training', nightclubFight: null }))
  }

  function returnToGym() {
    setProgress((current) => ({
      ...current,
      phase: current.forcedRetirementReason || getCareerAge(identity.age, current.week) >= (current.retirementAge ?? retirementAge) ? 'retired' : 'training',
      activeFight: null,
      lastResult: null,
    }))
  }

  function dismissContractExit() {
    setProgress((current) => ({ ...current, pendingContractExit: null }))
  }

  function acceptBoxingCrossover() {
    setProgress((current) => {
      if (!current.boxingCrossover || current.phase !== 'boxing-offer') return current
      return {
        ...current,
        phase: 'boxing-camp',
        boxingCrossover: { ...current.boxingCrossover, status: 'camp', campStep: 0 },
        journal: [`CONTRAT SIGNÉ · Cashprize garanti de ${formatUsd(current.boxingCrossover.purseUsd)} pour affronter ${current.boxingCrossover.opponent} sur douze rounds.`, ...current.journal].slice(0, 6),
      }
    })
  }

  function declineBoxingCrossover() {
    setProgress((current) => {
      if (!current.boxingCrossover || current.phase !== 'boxing-offer') return current
      return {
        ...current,
        phase: 'retired',
        boxingCrossover: { ...current.boxingCrossover, status: 'declined' },
        journal: ['GALA DE BOXE REFUSÉ · Le combattant termine sa carrière au sommet du MMA et protège son héritage.', ...current.journal].slice(0, 6),
      }
    })
  }

  function answerBoxingCamp(choice: BoxingCampChoice) {
    setProgress((current) => {
      const crossover = current.boxingCrossover
      if (!crossover || current.phase !== 'boxing-camp') return current
      const nextStep = crossover.campStep + 1
      const campFinished = nextStep >= boxingCampQuestions.length
      const updated: BoxingCrossover = {
        ...crossover,
        status: campFinished ? 'fight' : 'camp',
        campStep: nextStep,
        focus: choice.focus ?? crossover.focus,
        technique: clamp(crossover.technique + (choice.technique ?? 0), 0, 99),
        defense: clamp(crossover.defense + (choice.defense ?? 0), 0, 99),
        cardio: clamp(crossover.cardio + (choice.cardio ?? 0), 0, 99),
        power: clamp(crossover.power + (choice.power ?? 0), 0, 99),
        ringIq: clamp(crossover.ringIq + (choice.ringIq ?? 0), 0, 99),
      }
      return {
        ...current,
        phase: campFinished ? 'boxing-fight' : 'boxing-camp',
        week: current.week + 2,
        boxingCrossover: updated,
        journal: [
          campFinished ? `FIGHT WEEK · Le camp de boxe est terminé. Douze rounds attendent ${identity.lastName}.` : `CAMP BOXE · ${choice.title}.`,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function boostBoxingPreparationWithMomentum() {
    setProgress((current) => {
      const crossover = current.boxingCrossover
      if (!crossover || current.phase !== 'boxing-camp' || (current.legendaryMomentum ?? 0) <= 0) return current
      return {
        ...current,
        legendaryMomentum: Math.max(0, (current.legendaryMomentum ?? 0) - 1),
        boxingCrossover: {
          ...crossover,
          technique: clamp(crossover.technique + 4, 0, 99),
          defense: clamp(crossover.defense + 4, 0, 99),
          cardio: clamp(crossover.cardio + 4, 0, 99),
          power: clamp(crossover.power + 4, 0, 99),
          ringIq: clamp(crossover.ringIq + 4, 0, 99),
        },
        journal: ['ÉLAN LÉGENDAIRE · L’expérience des grands combats transforme la préparation finale du gala.', ...current.journal].slice(0, 6),
      }
    })
  }

  function requestBoxingRematch(cost: UltimateRematchCost) {
    setProgress((current) => {
      const crossover = current.boxingCrossover
      if (!crossover || current.phase !== 'boxing-result' || crossover.status !== 'lost' || (crossover.rematchesUsed ?? 0) >= 1) return current
      const finances = current.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
      const rematchPrice = cost === 'fortune' ? Math.min(finances.cash, Math.max(10_000_000, Math.round(finances.cash * .2))) : 0
      const injury: FighterInjury | null = cost === 'injury' ? {
        id: `gala-rematch-${current.week}`,
        name: 'Séquelle à l’épaule avant la revanche mondiale',
        bodyPart: 'Épaule dominante',
        severity: 'severe',
        diagnosedMonth: current.week,
        recoveryUntil: current.week + 24,
        trainingPenalty: 8,
        fightPenalty: 5,
        status: 'managed',
      } : null
      return {
        ...current,
        phase: 'boxing-camp',
        week: current.week + (cost === 'time' ? 18 : 0),
        finances: rematchPrice > 0 ? { ...finances, cash: finances.cash - rematchPrice, careerExpenses: finances.careerExpenses + rematchPrice } : finances,
        activeInjury: injury ?? current.activeInjury ?? null,
        injuryHistory: injury ? [...(current.injuryHistory ?? []), injury] : current.injuryHistory,
        boxingCrossover: {
          ...crossover,
          status: 'camp',
          campStep: 0,
          technique: clamp(crossover.technique - (cost === 'injury' ? 6 : 0), 0, 99),
          defense: clamp(crossover.defense - (cost === 'injury' ? 6 : 0), 0, 99),
          power: clamp(crossover.power - (cost === 'injury' ? 6 : 0), 0, 99),
          round: 1,
          playerEnergy: 100,
          opponentEnergy: 100,
          rounds: [],
          rematchesUsed: 1,
          rematchCost: cost,
        },
        journal: [`REVANCHE MONDIALE · ${getUltimateRematchCostLabel(cost, finances)}. Une seule seconde chance sera accordée.`, ...current.journal].slice(0, 6),
      }
    })
  }

  function playBoxingRound(choice: BoxingRoundChoice, useLegendaryMomentum = false) {
    setProgress((current) => {
      const crossover = current.boxingCrossover
      if (!crossover || current.phase !== 'boxing-fight') return current
      const situation = boxingRoundSituations[crossover.round - 1]
      const skill = choice === 'jab'
        ? crossover.technique * .38 + crossover.defense * .24 + crossover.cardio * .2 + crossover.ringIq * .18
        : choice === 'pressure'
          ? crossover.power * .38 + crossover.cardio * .28 + crossover.technique * .2 + crossover.ringIq * .14
          : crossover.defense * .38 + crossover.ringIq * .28 + crossover.technique * .24 + crossover.power * .1
      const choiceSalt = choice === 'jab' ? 131 : choice === 'pressure' ? 173 : 211
      const rng = seededIndex((current.opponentSeed ?? 1) + crossover.round * 97, choiceSalt, 101)
      const tacticalFit = choice === situation.best ? 'best' : choice === situation.worst ? 'worst' : 'neutral'
      const preparation = clamp(skill + (crossover.focus === choice ? 4 : 0) + (crossover.playerEnergy - crossover.opponentEnergy) * .08, 0, 100)
      const canSpendMomentum = useLegendaryMomentum && (current.legendaryMomentum ?? 0) > 0 && crossover.round >= 9
      const wonRound = canSpendMomentum || getUltimateRoundScore(tacticalFit, preparation, rng) >= 84
      const remainingMomentum = Math.max(0, (current.legendaryMomentum ?? 0) - (canSpendMomentum ? 1 : 0))
      const playerCost = choice === 'pressure' ? 8 : choice === 'counter' ? 5 : 4
      const opponentCost = choice === 'pressure' ? 6 + Math.round(crossover.power / 35) : wonRound ? 6 : 4
      const firstPlayerEnergy = clamp(crossover.playerEnergy - playerCost + Math.max(0, Math.round((crossover.cardio - 82) / 10)), 18, 100)
      const firstOpponentEnergy = clamp(crossover.opponentEnergy - opponentCost, 18, 100)
      const playerEnergy = clamp(firstPlayerEnergy - playerCost + Math.max(0, Math.round((crossover.cardio - 82) / 10)), 18, 100)
      const opponentEnergy = clamp(firstOpponentEnergy - opponentCost, 18, 100)
      const roundResult: BoxingRoundResult = {
        round: crossover.round,
        won: wonRound,
        choice,
        text: wonRound
          ? choice === situation.best
            ? 'La lecture est juste : le plan neutralise le champion et vole nettement la reprise.'
            : 'Le choix fonctionne malgré le danger. Votre combattant porte les coups les plus nets.'
          : choice === situation.worst
            ? 'Le champion attendait exactement cette réponse et punit les ouvertures avec son expérience de boxeur pur.'
            : 'La reprise reste compétitive, mais le champion touche plus proprement et marque les juges.',
      }
      const secondRoundNumber = Math.min(12, crossover.round + 1)
      const secondSituation = boxingRoundSituations[secondRoundNumber - 1]
      const secondRng = seededIndex((current.opponentSeed ?? 1) + secondRoundNumber * 97, choiceSalt, 101)
      const secondTacticalFit = choice === secondSituation.best ? 'best' : choice === secondSituation.worst ? 'worst' : 'neutral'
      const secondPreparation = clamp(skill + (crossover.focus === choice ? 4 : 0) + (firstPlayerEnergy - firstOpponentEnergy) * .08, 0, 100)
      const secondWonRound = getUltimateRoundScore(secondTacticalFit, secondPreparation, secondRng) >= 84
      const secondRoundResult: BoxingRoundResult = {
        ...roundResult,
        round: secondRoundNumber,
        won: secondWonRound,
        text: secondWonRound
          ? 'Le même plan reste cohérent dans la seconde reprise de la séquence.'
          : 'Le champion s’adapte dans la seconde reprise et reprend l’initiative.',
      }
      const rounds = [...crossover.rounds, roundResult, secondRoundResult]

      if (crossover.round < 11) {
        return {
          ...current,
          legendaryMomentum: remainingMomentum,
          boxingCrossover: { ...crossover, round: crossover.round + 2, playerEnergy, opponentEnergy, rounds },
          journal: canSpendMomentum ? ['ÉLAN LÉGENDAIRE · Le round décisif est sécurisé par l’expérience des grandes soirées.', ...current.journal].slice(0, 6) : current.journal,
        }
      }

      const roundsWon = rounds.filter((round) => round.won).length
      const won = roundsWon >= 7
      const currentFinances = current.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
      const currentStats = current.careerStats ?? { peakStageIndex: current.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
      const livingLegendBadge = 'Légende vivante'
      const badges = won && !(current.badges ?? []).includes(livingLegendBadge) ? [...(current.badges ?? []), livingLegendBadge] : current.badges ?? []
      const currentFollowers = current.followers ?? getFollowerCount(current.traits.notoriety)
      const followersGained = getFightFollowerDelta({
        stageIndex: 8,
        currentFollowers,
        won,
        titleFight: true,
        championshipWon: won,
        specialFight: 'boxing-gala',
      })
      const milestone = won
        ? `Victoire crossover contre ${crossover.opponent}, champion ${crossover.division}`
        : `Combat crossover en douze rounds contre ${crossover.opponent}`
      return {
        ...current,
        phase: 'boxing-result',
        week: current.week + 1,
        fightHistory: [...(current.fightHistory ?? []), {
          id: `boxing-${current.week}-${crossover.opponent}`,
          dateMonth: current.week,
          dateLabel: getFightDateLabel(current.week, (current.opponentSeed ?? 1) + 2_803),
          opponent: crossover.opponent,
          opponentRecord: crossover.opponentRecord,
          opponentRating: 99,
          won,
          method: `${won ? 'Victoire' : 'Défaite'} aux points ${roundsWon}-${12 - roundsWon} · 12 rounds`,
          league: 'Gala mondial de boxe',
          stageIndex: 8,
          combatType: 'Boxe' as const,
          format: 'boxing' as const,
          titleFight: true,
        }],
        boxingCrossover: { ...crossover, status: won ? 'won' : 'lost', round: 12, playerEnergy, opponentEnergy, rounds },
        finances: {
          ...currentFinances,
          cash: currentFinances.cash + crossover.purseEur,
          careerEarnings: currentFinances.careerEarnings + crossover.purseEur,
        },
        followers: Math.max(0, currentFollowers + followersGained),
        careerStats: { ...currentStats, biggestPurse: Math.max(currentStats.biggestPurse, crossover.purseEur) },
        badges,
        legendaryMomentum: Math.min(3, remainingMomentum + (won ? 1 : 0)),
        personalMilestones: [...(current.personalMilestones ?? []), milestone].slice(-12),
        journal: [
          `${won ? 'EXPLOIT MONDIAL' : 'DÉFI ACHEVÉ'} · ${roundsWon}-${12 - roundsWon} rounds sur la carte interne contre ${crossover.opponent}.`,
          `CASHPRIZE DU GALA · ${formatUsd(crossover.purseUsd)} versés (${formatMoney(crossover.purseEur)} comptabilisés dans la carrière).`,
          ...(won ? ['TITRE HONORIFIQUE · Légende vivante des sports de combat.', 'ÉLAN LÉGENDAIRE · Le triomphe au gala recharge 1 point d’élan pour la quête de la seconde ceinture.'] : []),
          ...(canSpendMomentum ? ['ÉLAN CONSOMMÉ · L’expérience a verrouillé un round décisif du gala.'] : []),
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function finishBoxingCrossover() {
    setProgress((current) => {
      if (!isWeightClassChallengeEligible(current, retirementAge)) return { ...current, phase: 'retired' }
      const weightClassChallenge = createWeightClassChallenge(physical.weightClass.id, physical.weightClass.title)
      return {
        ...current,
        phase: 'weight-offer',
        weightClassChallenge,
        journal: [
          `ULTIME QUÊTE · L’UTC propose de viser la ceinture ${weightClassChallenge.targetDivisionTitle} après un camp de ${weightClassChallenge.direction === 'up' ? 'prise de masse' : 'sèche'}.`,
          ...current.journal,
        ].slice(0, 6),
      }
    })
  }

  function acceptWeightClassChallenge() {
    setProgress((current) => {
      if (!current.weightClassChallenge || current.phase !== 'weight-offer') return current
      return {
        ...current,
        phase: 'weight-camp',
        weightClassChallenge: { ...current.weightClassChallenge, status: 'camp', campStep: 0 },
      }
    })
  }

  function declineWeightClassChallenge() {
    setProgress((current) => current.weightClassChallenge && current.phase === 'weight-offer'
      ? { ...current, phase: 'retired', weightClassChallenge: { ...current.weightClassChallenge, status: 'declined' } }
      : current)
  }

  function answerWeightCamp(choice: WeightCampChoice) {
    setProgress((current) => {
      const challenge = current.weightClassChallenge
      if (!challenge || current.phase !== 'weight-camp') return current
      const campStep = challenge.campStep + 1
      const campFinished = campStep >= 3
      return {
        ...current,
        phase: campFinished ? 'weight-fight' : 'weight-camp',
        week: current.week + 2,
        weightClassChallenge: {
          ...challenge,
          status: campFinished ? 'fighting' : 'camp',
          campStep,
          adaptation: clamp(challenge.adaptation + choice.adaptation, 0, 99),
          power: clamp(challenge.power + choice.power, 0, 99),
          speed: clamp(challenge.speed + choice.speed, 0, 99),
          cardio: clamp(challenge.cardio + choice.cardio, 0, 99),
          round: 1,
          rounds: [],
          playerEnergy: 100,
          opponentEnergy: 100,
        },
        journal: [`CHANGEMENT DE CATÉGORIE · ${choice.title}.`, ...current.journal].slice(0, 6),
      }
    })
  }

  function boostWeightPreparationWithMomentum() {
    setProgress((current) => {
      const challenge = current.weightClassChallenge
      if (!challenge || current.phase !== 'weight-camp' || (current.legendaryMomentum ?? 0) <= 0) return current
      return {
        ...current,
        legendaryMomentum: Math.max(0, (current.legendaryMomentum ?? 0) - 1),
        weightClassChallenge: {
          ...challenge,
          adaptation: clamp(challenge.adaptation + 5, 0, 99),
          power: clamp(challenge.power + 3, 0, 99),
          speed: clamp(challenge.speed + 3, 0, 99),
          cardio: clamp(challenge.cardio + 4, 0, 99),
        },
        journal: ['ÉLAN LÉGENDAIRE · Le camp final assimile en quelques semaines ce que les autres apprennent en une saison.', ...current.journal].slice(0, 6),
      }
    })
  }

  function requestWeightTitleRematch(cost: UltimateRematchCost) {
    setProgress((current) => {
      const challenge = current.weightClassChallenge
      if (!challenge || current.phase !== 'weight-result' || challenge.status !== 'lost' || challenge.fightIndex !== 2 || (challenge.rematchesUsed ?? 0) >= 1) return current
      const finances = current.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
      const rematchPrice = cost === 'fortune' ? Math.min(finances.cash, Math.max(10_000_000, Math.round(finances.cash * .2))) : 0
      const injury: FighterInjury | null = cost === 'injury' ? {
        id: `second-belt-rematch-${current.week}`,
        name: 'Genou fragilisé avant la seconde chance',
        bodyPart: 'Genou',
        severity: 'severe',
        diagnosedMonth: current.week,
        recoveryUntil: current.week + 24,
        trainingPenalty: 8,
        fightPenalty: 5,
        status: 'managed',
      } : null
      return {
        ...current,
        phase: 'weight-fight',
        week: current.week + (cost === 'time' ? 18 : 0),
        finances: rematchPrice > 0 ? { ...finances, cash: finances.cash - rematchPrice, careerExpenses: finances.careerExpenses + rematchPrice } : finances,
        activeInjury: injury ?? current.activeInjury ?? null,
        injuryHistory: injury ? [...(current.injuryHistory ?? []), injury] : current.injuryHistory,
        weightClassChallenge: {
          ...challenge,
          status: 'fighting',
          adaptation: clamp(challenge.adaptation - (cost === 'injury' ? 7 : 0), 0, 99),
          speed: clamp(challenge.speed - (cost === 'injury' ? 5 : 0), 0, 99),
          round: 1,
          playerEnergy: 100,
          opponentEnergy: 100,
          rounds: [],
          lastFightWon: undefined,
          rematchesUsed: 1,
          rematchCost: cost,
        },
        journal: [`ULTIME REVANCHE · ${getUltimateRematchCostLabel(cost, finances)}. La seconde ceinture se jouera une dernière fois.`, ...current.journal].slice(0, 6),
      }
    })
  }

  function playWeightArcRound(choice: WeightArcChoice, useLegendaryMomentum = false) {
    setProgress((current) => {
      const challenge = current.weightClassChallenge
      if (!challenge || current.phase !== 'weight-fight') return current
      const opponent = getWeightArcOpponent(challenge)
      const totalRounds = challenge.fightIndex === 2 ? 5 : 3
      const bestChoice: WeightArcChoice = opponent.archetype === 'Striker'
        ? 'grapple'
        : opponent.archetype === 'Lutteur'
          ? 'speed'
          : opponent.archetype === 'Grappler'
            ? 'power'
            : challenge.round % 3 === 1 ? 'speed' : challenge.round % 3 === 2 ? 'grapple' : 'power'
      const worstChoice: WeightArcChoice = bestChoice === 'speed' ? 'power' : bestChoice === 'power' ? 'grapple' : 'speed'
      const skill = choice === 'speed'
        ? current.traits.technique * .42 + current.traits.athleticism * .33 + current.traits.fightIq * .25 + (challenge.speed - 55) * .16
        : choice === 'power'
          ? current.traits.athleticism * .4 + current.traits.resilience * .32 + current.traits.technique * .28 + (challenge.power - 55) * .16
          : current.traits.grappling * .44 + current.traits.fightIq * .32 + current.traits.defense * .24 + (challenge.adaptation - 55) * .14
      const rng = seededIndex((current.opponentSeed ?? 1) + challenge.fightIndex * 307 + challenge.round * 71, choice === 'speed' ? 17 : choice === 'power' ? 29 : 43, 101)
      const tacticalFit = choice === bestChoice ? 'best' : choice === worstChoice ? 'worst' : 'neutral'
      const preparation = clamp(skill + (challenge.adaptation - 55) * .25 + (challenge.playerEnergy - challenge.opponentEnergy) * .08 - (opponent.rating - 90), 0, 100)
      const canSpendMomentum = useLegendaryMomentum
        && (current.legendaryMomentum ?? 0) > 0
        && challenge.fightIndex === 2
        && challenge.round >= 4
      const wonRound = canSpendMomentum || getUltimateRoundScore(tacticalFit, preparation, rng) >= 84
      const remainingMomentum = Math.max(0, (current.legendaryMomentum ?? 0) - (canSpendMomentum ? 1 : 0))
      const playerCost = choice === 'power' ? 9 : choice === 'grapple' ? 8 : 6
      const opponentCost = wonRound ? 8 : 5
      const playerEnergy = clamp(challenge.playerEnergy - playerCost + Math.max(0, Math.round((challenge.cardio - 60) / 12)), 15, 100)
      const opponentEnergy = clamp(challenge.opponentEnergy - opponentCost, 15, 100)
      const roundResult: WeightArcRoundResult = {
        round: challenge.round,
        won: wonRound,
        choice,
        text: wonRound
          ? choice === bestChoice ? 'La lecture de la nouvelle division est parfaite : le plan neutralise le classé UTC.' : 'Le choix reste risqué, mais l’expérience de champion permet de voler la reprise.'
          : choice === worstChoice ? 'Le nouvel adversaire exploite exactement la faille créée par le changement de gabarit.' : 'La reprise est disputée, mais le spécialiste de la catégorie impose ses automatismes.',
      }
      const rounds = [...challenge.rounds, roundResult]
      if (challenge.round < totalRounds) {
        return {
          ...current,
          legendaryMomentum: remainingMomentum,
          weightClassChallenge: { ...challenge, round: challenge.round + 1, rounds, playerEnergy, opponentEnergy },
          journal: canSpendMomentum ? ['ÉLAN LÉGENDAIRE · Le champion sécurise ce round décisif de la seconde ceinture.', ...current.journal].slice(0, 6) : current.journal,
        }
      }

      const roundsWon = rounds.filter((round) => round.won).length
      const won = roundsWon > totalRounds / 2
      const record = { ...current.record, proWins: current.record.proWins + (won ? 1 : 0), proLosses: current.record.proLosses + (won ? 0 : 1) }
      const purse = [2_000_000, 4_000_000, 10_000_000][challenge.fightIndex] * (won ? 2 : 1)
      const finances = current.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
      const nextFinances = { ...finances, cash: finances.cash + purse, careerEarnings: finances.careerEarnings + purse }
      const currentFollowers = current.followers ?? getFollowerCount(current.traits.notoriety)
      const followersGained = getFightFollowerDelta({
        stageIndex: 8,
        currentFollowers,
        won,
        titleFight: challenge.fightIndex === 2,
        championshipWon: won && challenge.fightIndex === 2,
        specialFight: challenge.fightIndex === 2 ? 'double-title' : undefined,
      })
      const followers = Math.max(0, currentFollowers + followersGained)
      const weightFightEntry: FightHistoryEntry = {
        id: `weight-${current.week}-${challenge.fightIndex}-${opponent.name}`,
        dateMonth: current.week,
        dateLabel: getFightDateLabel(current.week, (current.opponentSeed ?? 1) + challenge.fightIndex * 719),
        opponent: opponent.name,
        opponentRecord: opponent.record,
        opponentRating: opponent.rating,
        won,
        method: `${won ? 'Décision' : 'Défaite par décision'} ${roundsWon}-${totalRounds - roundsWon}`,
        league: `UTC · ${challenge.targetDivisionTitle}`,
        stageIndex: 8,
        combatType: 'MMA',
        format: challenge.fightIndex === 2 ? 'title' : 'major',
        titleFight: challenge.fightIndex === 2,
        championshipWon: won && challenge.fightIndex === 2 ? `Ceinture UTC · ${challenge.targetDivisionTitle}` : undefined,
      }
      if (!won) {
        return {
          ...current,
          phase: 'weight-result',
          week: current.week + 1,
          record,
          finances: nextFinances,
          followers,
          fightHistory: [...(current.fightHistory ?? []), weightFightEntry],
          weightClassChallenge: { ...challenge, status: 'lost', rounds, playerEnergy, opponentEnergy, lastFightWon: false },
          legendaryMomentum: remainingMomentum,
          journal: [`QUÊTE DU DOUBLE TITRE · Défaite ${roundsWon}-${totalRounds - roundsWon} contre ${opponent.name}. La note parfaite disparaît.`, ...current.journal].slice(0, 6),
        }
      }

      if (challenge.fightIndex < 2) {
        const nextRank = challenge.fightIndex === 0 ? 8 : 3
        return {
          ...current,
          phase: 'weight-result',
          week: current.week + 1,
          record,
          finances: nextFinances,
          followers,
          fightHistory: [...(current.fightHistory ?? []), weightFightEntry],
          weightClassChallenge: { ...challenge, status: 'between', currentRank: nextRank, rounds, playerEnergy, opponentEnergy, lastFightWon: true },
          legendaryMomentum: Math.min(3, remainingMomentum + 1),
          journal: [`NOUVEAU CLASSEMENT UTC · Victoire contre ${opponent.name} : entrée #${nextRank} en ${challenge.targetDivisionTitle}.`, ...current.journal].slice(0, 6),
        }
      }

      const stats = current.careerStats ?? { peakStageIndex: 8, bestPrivateRank: null, bestUtcRank: 1, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
      const originalBelt = `Ceinture UTC · ${challenge.fromDivisionTitle}`
      const secondBelt = `Ceinture UTC · ${challenge.targetDivisionTitle}`
      const belts = addUtcDivisionBelts(stats.belts, challenge.fromDivisionTitle, challenge.targetDivisionTitle)
      const existingTitleReigns = (stats.titleReigns ?? []).map((reign) => reign.league === 'utc' && isGenericUtcBelt(reign.beltName)
        ? { ...reign, beltName: originalBelt }
        : reign)
      const doubleChampionBadge = 'Double champion UTC'
      const badges = (current.badges ?? []).includes(doubleChampionBadge) ? current.badges ?? [] : [...(current.badges ?? []), doubleChampionBadge]
      return {
        ...current,
        phase: 'weight-result',
        week: current.week + 1,
        stageIndex: 8,
        activeLeagueTitle: 'utc',
        record,
        finances: nextFinances,
        followers,
        fightHistory: [...(current.fightHistory ?? []), weightFightEntry],
        badges,
        legendaryMomentum: Math.min(3, remainingMomentum + 1),
        careerStats: {
          ...stats,
          peakStageIndex: 8,
          bestUtcRank: 1,
          belts,
          titleWins: (stats.titleWins ?? Math.max(stats.titleReigns?.length ?? 0, stats.belts.length)) + 1,
          biggestPurse: Math.max(stats.biggestPurse, purse),
          titleReigns: [...existingTitleReigns, { league: 'utc', beltName: secondBelt, organization: 'UTC · United Titan Championship', startMonth: current.week, defenses: 0 }],
        },
        weightClassChallenge: { ...challenge, status: 'won', currentRank: 1, rounds, playerEnergy, opponentEnergy, lastFightWon: true },
        personalMilestones: [...(current.personalMilestones ?? []), `Double champion UTC · ${challenge.fromDivisionTitle} et ${challenge.targetDivisionTitle}`].slice(-12),
        journal: [`DIEU VIVANT · ${secondBelt} remportée après le gala de boxe et un règne défendu dans la catégorie d’origine.`, ...current.journal].slice(0, 6),
      }
    })
  }

  function continueWeightClassChallenge() {
    setProgress((current) => {
      const challenge = current.weightClassChallenge
      if (!challenge || current.phase !== 'weight-result') return current
      if (challenge.status !== 'between') return { ...current, phase: 'retired' }
      return {
        ...current,
        phase: 'weight-fight',
        weightClassChallenge: {
          ...challenge,
          status: 'fighting',
          fightIndex: challenge.fightIndex + 1,
          round: 1,
          rounds: [],
          playerEnergy: 100,
          opponentEnergy: 100,
          lastFightWon: undefined,
        },
      }
    })
  }

  function retireVoluntarily() {
    setShowRetirementConfirmation(false)
    setShowCareerFile(false)
    setDecisionReveal(null)
    setProgress((current) => {
      if (current.phase === 'retired') return current
      return {
        ...current,
        phase: 'retired',
        voluntaryRetirement: true,
        forcedRetirementReason: null,
        activeFight: null,
        lastResult: null,
        scheduledOpponent: null,
        scheduledOpponentRating: null,
        scheduledFightType: null,
        pendingRematchOpponent: null,
        pendingContractOffer: null,
        pendingContractExit: null,
        contractMarket: null,
        journal: [`RETRAITE VOLONTAIRE · À ${getCareerAge(identity.age, current.week)} ans, le combattant décide de mettre fin à sa carrière et de préserver son héritage.`, ...current.journal].slice(0, 6),
      }
    })
  }

  const retirementActionAvailable = ['training', 'fight', 'result', 'nightclub-fight', 'nightclub-result'].includes(progress.phase)

  return (
    <main className={`mma-career mma-tier-${stage.tier} mma-phase-${progress.phase} mma-prestige-${currentLeaguePrestige}`} style={{ '--gym-scene': `url(${gymMma})` } as CSSProperties}>
      {showRetirementConfirmation ? (
        <div className="mma-retirement-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowRetirementConfirmation(false) }}>
          <section className="mma-retirement-confirmation" role="dialog" aria-modal="true" aria-labelledby="mma-retirement-title">
            <span>DÉCISION DE CARRIÈRE · {age} ANS</span>
            <h2 id="mma-retirement-title">Mettre fin à sa carrière ?</h2>
            <p>{formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)} quittera immédiatement la compétition. Son palmarès, ses titres, sa fortune et sa note d’héritage seront figés à leur niveau actuel.</p>
            <small>Cette décision ouvre la carte finale. Vous pourrez ensuite archiver définitivement la carrière depuis cet écran.</small>
            <div>
              <button type="button" className="secondary" autoFocus onClick={() => setShowRetirementConfirmation(false)}>Continuer la carrière</button>
              <button type="button" className="confirm" onClick={retireVoluntarily}>Confirmer la retraite</button>
            </div>
          </section>
        </div>
      ) : null}
      <header className="mma-topbar">
        <div className="mma-fighter-id">
          <CountryFlag countryId={background.country.id} countryName={background.country.title} className="mma-flag" />
          <div>
            <span>FIGHTER CAREER · MMA</span>
            <strong>{formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)}</strong>
            <small>{progress.weightClassChallenge && ['weight-camp', 'weight-fight', 'weight-result'].includes(progress.phase) ? progress.weightClassChallenge.targetDivisionTitle : physical.weightClass.title} · {style.shortName} · <em className="mma-current-league-label">{currentLeagueDisplay}</em> · {careerDate.label}</small>
          </div>
        </div>
        <div className="mma-top-stats">
          <span><small>ÂGE</small><b>{age} ans</b></span>
          <span><small>PALMARÈS</small><b>{totalWins}-{totalLosses}</b></span>
          <span><small>NIVEAU</small><b>{overall}</b></span>
          <span className="mma-top-stat-followers"><small>ABONNÉS</small><b>{formatFollowerCount(progress.followers ?? getFollowerCount(notoriety))}</b></span>
          <span className="mma-top-stat-resource"><small>PRÉPARATION</small><b>{Math.round(progress.readiness)}%</b></span>
          <span className="mma-top-stat-resource"><small>FATIGUE</small><b className={progress.fatigue > 60 ? 'decline' : ''}>{Math.round(progress.fatigue)}%</b></span>
          {(progress.legendaryMomentum ?? 0) > 0 ? <span className="mma-top-stat-momentum"><small>ÉLAN</small><b>{progress.legendaryMomentum}/3</b></span> : null}
          <span className="mma-top-stat-wealth"><small>TRÉSORERIE</small><b>{formatMoney(finances.cash)}</b></span>
        </div>
        <div className="mma-top-actions">
          {progress.phase === 'training' ? <button type="button" className="mma-menu-button" aria-expanded={showCareerFile} onClick={() => setShowCareerFile(true)}>Dossier</button> : null}
          {retirementActionAvailable ? <button type="button" className="mma-menu-button mma-retirement-button" aria-haspopup="dialog" onClick={() => setShowRetirementConfirmation(true)}>Mettre fin à sa carrière</button> : null}
          <button type="button" className="mma-menu-button" onClick={onReturnToMenu}>Menu</button>
        </div>
      </header>

      {progress.pendingContractExit ? (
        <ContractExitScreen notice={progress.pendingContractExit} onContinue={dismissContractExit} />
      ) : decisionReveal ? (
        <DecisionRevealScreen reveal={decisionReveal} progress={progress} onContinue={() => setDecisionReveal(null)} />
      ) : progress.phase === 'boxing-offer' && progress.boxingCrossover ? (
        <BoxingCrossoverOffer identity={identity} crossover={progress.boxingCrossover} onAccept={acceptBoxingCrossover} onDecline={declineBoxingCrossover} />
      ) : progress.phase === 'boxing-camp' && progress.boxingCrossover ? (
        <BoxingCampScreen identity={identity} crossover={progress.boxingCrossover} legendaryMomentum={progress.legendaryMomentum ?? 0} onSpendMomentum={boostBoxingPreparationWithMomentum} onChoose={answerBoxingCamp} />
      ) : progress.phase === 'boxing-fight' && progress.boxingCrossover ? (
        <BoxingFightScreen identity={identity} crossover={progress.boxingCrossover} legendaryMomentum={progress.legendaryMomentum ?? 0} onChoose={playBoxingRound} />
      ) : progress.phase === 'boxing-result' && progress.boxingCrossover ? (
        <BoxingCrossoverResult identity={identity} crossover={progress.boxingCrossover} finances={progress.finances} onRematch={requestBoxingRematch} onContinue={finishBoxingCrossover} />
      ) : progress.phase === 'weight-offer' && progress.weightClassChallenge ? (
        <WeightClassChallengeOffer identity={identity} challenge={progress.weightClassChallenge} onAccept={acceptWeightClassChallenge} onDecline={declineWeightClassChallenge} />
      ) : progress.phase === 'weight-camp' && progress.weightClassChallenge ? (
        <WeightClassCampScreen identity={identity} challenge={progress.weightClassChallenge} legendaryMomentum={progress.legendaryMomentum ?? 0} onSpendMomentum={boostWeightPreparationWithMomentum} onChoose={answerWeightCamp} />
      ) : progress.phase === 'weight-fight' && progress.weightClassChallenge ? (
        <WeightClassFightScreen identity={identity} challenge={progress.weightClassChallenge} legendaryMomentum={progress.legendaryMomentum ?? 0} onChoose={playWeightArcRound} />
      ) : progress.phase === 'weight-result' && progress.weightClassChallenge ? (
        <WeightClassResultScreen identity={identity} challenge={progress.weightClassChallenge} finances={progress.finances} onRematch={requestWeightTitleRematch} onContinue={continueWeightClassChallenge} />
      ) : progress.phase === 'retired' ? (
        <CareerLegacySummary identity={identity} background={background} progress={progress} retirementAge={retirementAge} peakLeague={careerStages[careerStats.peakStageIndex]?.name ?? stage.name} onArchive={onArchiveCareer} onReturn={onReturnToMenu} />
      ) : progress.phase === 'nightclub-fight' && progress.nightclubFight ? (
        <NightclubFightScreen identity={identity} fight={progress.nightclubFight} onChoose={playNightclubRound} />
      ) : progress.phase === 'nightclub-result' && progress.nightclubFight ? (
        <NightclubFightResult identity={identity} fight={progress.nightclubFight} onContinue={finishNightclubFight} />
      ) : progress.phase === 'fight' && progress.activeFight ? (
        <FightScreen fight={progress.activeFight} identity={identity} nickname={progress.fighterNickname} domains={domains} styleId={style.id} badges={progress.badges ?? []} onPlan={playRound} />
      ) : progress.phase === 'result' && progress.lastResult && progress.activeFight ? (
        <ResultScreen identity={identity} nickname={progress.fighterNickname} result={progress.lastResult} rounds={progress.activeFight.rounds} format={progress.activeFight.format ?? (progress.activeFight.totalRounds === 1 ? 'condensed' : progress.activeFight.totalRounds === 5 ? 'title' : 'major')} onContinue={returnToGym} />
      ) : (
        <div className="mma-dashboard">
          <section className={`mma-main-panel career-question-${questionCategorySlug}${showFinancialNarrativeVisual ? ' has-wealth-scene' : ''}`}>
            <div className="mma-panel-heading">
              <div>
                <span className="mma-kicker">CAMP · {campCity.toUpperCase()} · {careerDate.label.toUpperCase()}</span>
                <h1>Piloter la progression</h1>
                <p>{isFreeAgent ? `Cette décision couvre les ${currentDecisionMonths} prochains mois de négociation. Le combattant restera sans combat tant qu’aucun contrat ne sera signé.` : `Cette décision couvre les ${currentDecisionMonths} prochains mois et s’arrête à la date prévue du combat.`}</p>
              </div>
              <div className="mma-fight-readiness">
                <small>PRÉPARATION</small>
                <strong>{Math.round(progress.readiness)}%</strong>
          <span>{pendingContractOffer ? 'Décision contractuelle requise' : bmfOfferPending ? 'Décision requise · ceinture BMF' : fightOfferAvailable ? 'Réponse à l’offre de combat requise' : isFreeAgent ? `Marché ouvert · ${monthsUntilContractOffer} mois et ${contractMarket?.questionsBeforeNextOffer ?? 0} décisions minimum` : `Combat fixé en ${scheduledFightDate.month} ${scheduledFightDate.year}`}</span>
              </div>
            </div>

            {pendingContractOffer ? (
              <section className={`mma-contract-offer mma-prestige-${pendingOfferPrestige}`}>
                <span className="mma-kicker">DÉCISION DE CARRIÈRE · CONTRAT</span>
                <h2>{pendingContractOffer.title}</h2>
                <p>{pendingContractOffer.detail}</p>
                {pendingContractOffer.alternativePursePerFight ? <div className="mma-contract-alternative">
                  <small>CONTRE-OFFRE · RESTER EN GFL</small>
                  <strong>{pendingContractOffer.alternativeOrganization}</strong>
                  <span>{pendingContractOffer.alternativeDetail}</span>
                  <em>{getGuaranteedFightPayLabel(pendingContractOffer.alternativePursePerFight)} : {formatMoney(pendingContractOffer.alternativePursePerFight)} par combat · exposition internationale limitée.</em>
                </div> : null}
                {pendingContractOffer.proposedPursePerFight ? <div className="mma-contract-value">
                  <span><small>ORGANISATION</small><strong>{pendingContractOffer.organization ?? 'Organisation non communiquée'}</strong></span>
                  <span><small>{getGuaranteedFightPayLabel(pendingContractOffer.proposedPursePerFight).toUpperCase()} / COMBAT</small><strong>{formatMoney(pendingContractOffer.proposedPursePerFight)}</strong></span>
                  <span><small>BONUS EN CAS DE VICTOIRE</small><strong>+ {formatMoney(pendingContractOffer.proposedPursePerFight)}</strong></span>
                  <span><small>VALEUR GARANTIE DU CYCLE</small><strong>{formatMoney(pendingContractOffer.proposedPursePerFight * (pendingContractOffer.proposedFights ?? 5))}</strong></span>
                  <em>Les sponsors, droits d’image et éventuelles primes de performance sont payés séparément.</em>
                </div> : null}
                <div>
                  <button type="button" onClick={acceptContractOffer}>{pendingContractOffer.kind === 'utc-renewal'
                    ? `Signer les ${pendingContractOffer.proposedFights ?? 5} combats UTC`
                    : pendingContractOffer.kind.startsWith('utc')
                      ? 'Signer à l’UTC'
                      : pendingContractOffer.kind.startsWith('national')
                        ? `Signer à ${pendingContractOffer.organization ?? leagueRoute.proNational}`
                        : pendingContractOffer.kind.startsWith('private')
                          ? `Signer à ${pendingContractOffer.organization ?? leagueRoute.proPrivate}`
                      : pendingContractOffer.kind === 'gfl-relegation'
                        ? 'Signer la relance en GFL'
                        : 'Signer les 5 combats GFL'}</button>
                  <button type="button" className="secondary" onClick={rejectContractOffer}>{pendingContractOffer.source === 'free-agent'
                    ? 'Refuser et attendre une autre offre'
                    : pendingContractOffer.kind === 'utc-buyout'
                    ? 'Finir le contrat GFL'
                    : pendingContractOffer.kind === 'utc-entry'
                      ? pendingContractOffer.alternativePursePerFight ? 'Rester en GFL et viser la ceinture' : 'Refuser l’offre et devenir agent libre'
                      : pendingContractOffer.kind === 'utc-renewal'
                        ? 'Refuser le renouvellement'
                        : pendingContractOffer.kind === 'national-entry'
                          ? 'Rester amateur'
                          : pendingContractOffer.kind === 'national-renewal'
                            ? 'Refuser le renouvellement'
                            : pendingContractOffer.kind === 'private-entry'
                              ? 'Refuser l’offre et devenir agent libre'
                              : pendingContractOffer.kind === 'private-renewal'
                                ? 'Refuser le renouvellement'
                        : pendingContractOffer.kind === 'gfl-relegation'
                          ? 'Refuser et tester le marché'
                          : pendingContractOffer.kind === 'gfl-entry'
                            ? 'Refuser l’offre et devenir agent libre'
                            : pendingContractOffer.kind === 'gfl-renewal'
                              ? 'Refuser le renouvellement'
                          : 'Rester dans la ligue actuelle'}</button>
                </div>
                {pendingContractOffer.kind.endsWith('renewal') ? (
                  <small className="mma-contract-rule">REFUSER = AUCUN CONTRAT · Aucune ligue inférieure ne sera signée automatiquement.</small>
                ) : null}
              </section>
            ) : null}

            {bmfOfferPending && progress.bmfArc ? (
              <section className="mma-contract-offer mma-bmf-offer">
                <span className="mma-kicker">OFFRE EXCEPTIONNELLE · UTC BMF</span>
                <h2>La ceinture des combattants les plus dangereux</h2>
                <p>{progress.bmfArc.eligibility === 'utc-double-belt'
                  ? 'Vous êtes déjà champion UTC. La direction vous propose une double ceinture hors catégorie, réservée aux personnalités Bad Boy.'
                  : 'Après votre échec à la ceinture UTC classique, votre aura Bad Boy ouvre une route alternative vers un titre mondial spécial.'}</p>
                <div className="mma-contract-value">
                  <span><small>ADVERSAIRE</small><strong>{progress.bmfArc.opponent.name}</strong></span>
                  <span><small>PROFIL</small><strong>{progress.bmfArc.opponent.archetype} · {progress.bmfArc.opponent.record}</strong></span>
                  <span><small>FORMAT</small><strong>5 rounds · titre spécial</strong></span>
                  <span><small>CASHPRIZE MAXIMAL</small><strong>{formatUsd(progress.bmfArc.cashPrizeUsd)}</strong></span>
                  <em>{formatUsd(progress.bmfArc.cashPrizeUsd / 2)} garantis · même somme en prime de victoire · sponsors séparés. Le résultat ne modifie pas le classement UTC.</em>
                </div>
                <div>
                  <button type="button" onClick={acceptBmfOffer}>Accepter le combat BMF</button>
                  <button type="button" className="secondary" onClick={declineBmfOffer}>Refuser définitivement</button>
                </div>
              </section>
            ) : null}

            {fightOfferAvailable ? (
              <section className={`mma-matchmaking-offer${projectedLeagueTitleFight ? ' is-title-fight' : ''}`}>
                <span className="mma-kicker">{projectedLeagueTitleFight
                  ? `${isCurrentLeagueChampion ? 'DÉFENSE DE CEINTURE' : 'COMBAT POUR LA CEINTURE'} · 5 ROUNDS · ${scheduledFightDate.label.toUpperCase()}`
                  : `PROPOSITION DE COMBAT · ${scheduledFightDate.label.toUpperCase()}`}</span>
                {projectedLeagueTitleFight ? (
                  <div className="mma-title-fight-alert">
                    <small>{isCurrentLeagueChampion ? 'VOTRE TITRE EST EN JEU' : 'UNE CEINTURE EST EN JEU'}</small>
                    <strong>{projectedTitleName}</strong>
                    <span>{isCurrentLeagueChampion
                      ? 'Cinq rounds pour défendre votre règne face au prochain prétendant.'
                      : 'Cinq rounds pour devenir champion. Ce combat comptera parmi les moments majeurs de votre carrière.'}</span>
                  </div>
                ) : null}
                <h2>Accepter {upcomingOpponent} ?</h2>
                <p>{upcomingOpponentProfile.countryName} · {upcomingArchetype} · {projectedLeagueTitleFight && !isCurrentLeagueChampion ? markOpponentAsLeagueChampion(upcomingOpponentRecord, currentRankedLeague) : upcomingOpponentRecord} · niveau estimé {Math.round(proposedOpponentRating)}</p>
                <div className="mma-win-estimate">
                  <small>ESTIMATION DU STAFF</small>
                  <strong>{estimatedWinChance}%</strong>
                  <span>de chances de victoire avec le niveau et la préparation actuels</span>
                </div>
                <div className="mma-matchmaking-choices">
                  <button type="button" onClick={() => answerFightOffer('accept')}>
                    <strong>{projectedLeagueTitleFight
                      ? isCurrentLeagueChampion ? 'Accepter la défense de titre' : 'Accepter le combat pour la ceinture'
                      : 'Accepter le combat'}</strong>
                    <span>Conserver cette opposition et la date proposée.</span>
                    <small>Chance estimée · {estimatedWinChance}%</small>
                  </button>
                  <button type="button" onClick={() => answerFightOffer('delay')}>
                    <strong>Négocier deux mois supplémentaires</strong>
                    <span>Garder le même adversaire et consacrer le délai à un camp plus complet.</span>
                    <small>Projection avec un bon camp · environ {delayedWinChance}% · confiance du staff -2</small>
                  </button>
                  {canRequestEasierOpponent ? (
                    <button type="button" onClick={() => answerFightOffer('easier')}>
                      <strong>Demander une opposition plus abordable</strong>
                      <span>Changer d’adversaire pour protéger la progression, avec un {getFightPayTerm(Math.round(currentPurse * .82))} et des gains de classement réduits.</span>
                      <small>Projection · environ {easierWinChance}% · rémunération -18% · notoriété -2</small>
                    </button>
                  ) : null}
                  <button type="button" onClick={() => answerFightOffer('decline')}>
                    <strong>Refuser cette opposition</strong>
                    <span>Attendre une nouvelle proposition sans savoir si elle sera plus facile.</span>
                    <small>Nouvelle offre sous 2 à 4 mois · notoriété -1 · staff -4</small>
                  </button>
                </div>
                <em>Cette estimation n’est pas une garantie : le choix tactique de chaque round, le matchup et une part mesurée de RNG décideront toujours du résultat.</em>
              </section>
            ) : null}

            {showFinancialNarrativeVisual && financialNarrativeVisual ? (
              <section className="mma-wealth-scene" style={{ '--wealth-scene': `url(${financialNarrativeVisual})` } as CSSProperties}>
                <div className="mma-wealth-scene-copy">
                  <span>PATRIMOINE TOTAL DU COMBATTANT</span>
                  <strong>{formatMoney(wealth)}</strong>
                  <small>Trésorerie {formatMoney(finances.cash)} · investissements {formatMoney(finances.investments)} · revenus de carrière {formatMoney(finances.careerEarnings)}</small>
                </div>
                <div className="mma-wealth-scene-leverage">
                  <small>MONTANT LE PLUS ÉLEVÉ DE CETTE DÉCISION</small>
                  <strong>{largestCapitalMove > 0 ? formatMoney(largestCapitalMove) : 'DÉCISION STRATÉGIQUE'}</strong>
                  <span>Selon l’option choisie, ce montant correspond à un gain, une dépense ou un investissement.</span>
                </div>
              </section>
            ) : null}

            <div className={`mma-current-championship mma-prestige-${currentLeaguePrestige}`}>
              <span>CHAMPIONNAT ACTUEL</span>
              <strong>{currentLeagueName}</strong>
              <small>{isFreeAgent ? `Prospection · pas avant ${getCareerCalendar(contractMarket?.nextOfferMonth ?? progress.week).label} et après ${contractMarket?.questionsBeforeNextOffer ?? 0} décisions` : `Prochain combat · ${scheduledFightDate.label}`}</small>
              {activeTitleReign ? <small>CEINTURE DÉTENUE · depuis {getCareerCalendar(activeTitleReign.startMonth).label} · {activeTitleReign.defenses} défense{activeTitleReign.defenses > 1 ? 's' : ''}</small> : null}
            </div>

            {age >= 38 ? (
              <div className="mma-decline-warning"><span>PHASE DE DÉCLIN · {age} ANS</span><p>Le physique régresse progressivement. L’expérience, le Fight IQ, le repos et la sélection des combats deviennent déterminants pour prolonger la carrière jusqu’à {retirementAge} ans.</p></div>
            ) : null}

            {progress.activeInjury ? (
              <div className={`mma-injury-status injury-${progress.activeInjury.severity}`}>
                <div>
                  <span>ÉTAT MÉDICAL · {progress.activeInjury.severity === 'severe' ? 'BLESSURE SÉRIEUSE' : progress.activeInjury.severity === 'moderate' ? 'BLESSURE SIGNIFICATIVE' : 'BLESSURE LÉGÈRE'}</span>
                  <strong>{progress.activeInjury.name}</strong>
                </div>
                <p>{progress.activeInjury.status === 'pending'
                  ? 'Diagnostic à traiter maintenant : la prochaine décision déterminera le calendrier.'
                  : `${progress.activeInjury.status === 'untreated' ? 'Blessure cachée' : 'Récupération en cours'} · retour estimé ${getCareerCalendar(progress.activeInjury.recoveryUntil).label} · pénalité de combat ${Math.round(progress.activeInjury.fightPenalty)}.`}</p>
              </div>
            ) : null}

            {progress.stageIndex >= 4 && opponentAnnounced ? (
              <div className="mma-scouting-card">
                <div><span>ADVERSAIRE CONNU À L’AVANCE</span><strong>{upcomingOpponent}</strong><small>{displayedOpponentProfile.countryName} · {upcomingArchetype} · {upcomingOpponentRecord} · niveau {Math.round(proposedOpponentRating)} · victoire estimée {Math.round(estimatedWinChance)}%</small></div>
                <div className="mma-scouting-analysis">
                  <p>{getOpponentScoutHint(upcomingArchetype)}</p>
                  {upcomingArchetype === 'Lutteur' ? <small>PRÉPARATION DU GAMEPLAN · défense de lutte {Math.round(liveTacticalPreparation.takedownDefense)}/6 · low kicks préparés {Math.round(liveTacticalPreparation.lowKickGameplan)}/6</small> : null}
                </div>
              </div>
            ) : null}

            {isCoachOffer && coachOfferChoice && coachRefusalChoice ? (
              <CoachOfferCard
                currentCoachName={progress.coachName ?? 'Coach du club formateur'}
                currentCoachTier={progress.coachTier ?? 0}
                offer={coachOfferChoice}
                refusal={coachRefusalChoice}
                cash={finances.cash}
                onAccept={() => answerCampQuestion(coachOfferChoice)}
                onRefuse={() => answerCampQuestion(coachRefusalChoice)}
              />
            ) : (
              <>
                <div className="mma-training-header">
                  <div>
                    <span className="mma-question-timeline">{careerDate.label} → {getCareerCalendar(progress.week + currentDecisionMonths).label}</span>
                    <h2>{currentQuestion.title}</h2>
                    <small>{isFreeAgent ? `Prochaine offre possible dans ${monthsUntilContractOffer} mois` : `Combat dans ${monthsUntilFight} mois`} · cette décision couvre {currentDecisionMonths} mois.</small>
                  </div>
                  <div className="mma-resource-bars">
                    <ResourceBar label="Fatigue" value={progress.fatigue} danger />
                    <ResourceBar label="Préparation" value={progress.readiness} />
                  </div>
                </div>

                {currentQuestion.category === 'Média' ? (
                  <>
                    <MediaFormatStage
                      question={currentQuestion}
                      opponentName={mediaRivalProfile.name}
                      fighterName={formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)}
                      followerCount={progress.followers ?? getFollowerCount(notoriety)}
                    />
                    <MediaStoryInsert
                      question={currentQuestion}
                      opponentName={mediaRivalProfile.name}
                      fighterName={formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)}
                      winChance={estimatedWinChance}
                      seed={(progress.opponentSeed ?? 1) + (progress.decisionCount ?? 0) * 43}
                    />
                  </>
                ) : null}

                {currentQuestion.category === 'Média' ? (
                  <MediaReplyThread
                    question={currentQuestion}
                    fighterName={formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)}
                    cash={finances.cash}
                    disabled={Boolean(pendingContractOffer)}
                    onChoose={answerCampQuestion}
                  />
                ) : (
                  <div className={`mma-camp-question question-${questionCategorySlug}${isNemesisCampQuestion ? ' mma-nemesis-camp-question' : ''}`}>
                    <p>{currentQuestion.prompt}</p>
                    <div>
                      {currentQuestion.choices.map((choice) => {
                        const unavailable = ((choice.money ?? 0) < 0 && finances.cash < Math.abs(choice.money ?? 0)) || finances.cash < (choice.minimumCash ?? 0)
                        const choiceTone = getChoiceTone(choice, currentQuestion.choices)
                        return (
                          <button type="button" className={`choice-tone-${choiceTone.tone}`} key={choice.id} onClick={() => answerCampQuestion(choice)} disabled={unavailable || Boolean(pendingContractOffer)}>
                            <i className="mma-choice-tone">{choiceTone.label}</i>
                            <strong>{choice.title}</strong>
                            {isNemesisCampQuestion ? <span className="mma-nemesis-choice-detail">{choice.detail}</span> : null}
                            {isNemesisCampQuestion ? <small className="mma-nemesis-choice-gains">{Object.entries(choice.effects ?? {}).filter(([, gain]) => (gain ?? 0) > 0).map(([trait, gain]) => `${traitLabelsForTradeoff[trait as TraitKey]} +${gain}`).join(' · ')}</small> : null}
                            {unavailable ? <em>Indisponible</em> : null}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {waitingForTravel ? (
              <div className={`mma-travel-offer ${travelOfferAvailable ? 'available' : ''}`}>
                <div>
                  <span className="mma-kicker">OPPORTUNITÉ INTERNATIONALE</span>
                  <strong>{travelOfferAvailable ? `Rejoindre ${travelPlan?.destinationCity}, ${travelPlan?.hostCountryName}` : 'Le réseau du coach travaille sur une solution'}</strong>
                  <p>{travelOfferAvailable ? travelPlan?.reason : `Encore ${Math.max(0, 3 - progress.week)} mois avant la réponse des clubs étrangers.`}</p>
                </div>
                {travelOfferAvailable ? (
                  <div>
                    <button type="button" onClick={acceptTravelOffer}>Accepter le départ</button>
                    <button type="button" className="secondary" onClick={postponeTravelOffer}>Reporter d’un mois</button>
                  </div>
                ) : null}
              </div>
            ) : progress.hostCountryId ? (
              <div className="mma-host-country">
                <span>BASE D’ENTRAÎNEMENT</span>
                <strong>{campCity}, {countries.find((country) => country.id === activeCountryId)?.title ?? leagueRoute.countryName}</strong>
                <small>Nationalité conservée : {background.country.title}</small>
              </div>
            ) : null}

            <div key={`${opponentAnnounced ? upcomingOpponent : 'opponent-pending'}-${scheduledFightDate.month}-${scheduledFightDate.year}`} className={`mma-fight-callout ${isFreeAgent ? 'is-free-agent' : ''}`}>
              <div className="mma-opponent-preview">
                <span className="mma-opponent-avatar" aria-hidden="true">{isFreeAgent ? 'FA' : opponentAnnounced ? upcomingOpponent.split(' ').map((part) => part[0]).join('').slice(0, 2) : '?'}</span>
                <div className="mma-opponent-identity">
                  <small>{isFreeAgent ? 'STATUT CONTRACTUEL' : 'PROCHAINE OPPOSITION'}</small>
                  <strong>{isFreeAgent ? 'Agent libre · aucun combat programmé' : opponentAnnounced ? upcomingOpponent : 'Adversaire en négociation'}</strong>
                </div>
                <div className="mma-next-fight-date">
                  <small>{isFreeAgent ? 'PROCHAINE OFFRE' : 'DATE DU COMBAT'}</small>
                  <strong>{isFreeAgent ? getCareerCalendar(contractMarket?.nextOfferMonth ?? progress.week).label : scheduledFightDate.label}</strong>
                  {!isFreeAgent && progress.scheduledOpponent ? <span>Victoire estimée · {estimatedWinChance}%</span> : null}
                </div>
              </div>
            </div>
          </section>

          <FighterProfileRail
            traits={progress.traits}
            coachTier={progress.coachTier ?? 0}
            coachName={progress.coachName ?? 'Coach du club formateur'}
            countryId={activeCountryId}
            styleId={style.id}
            careerBadges={progress.badges ?? []}
            personalityBadges={progress.personalityBadges ?? []}
            badgeProgress={progress.badgeProgress ?? {}}
          />

          <aside className={`mma-journal ${showCareerFile ? 'is-open' : ''}`} aria-hidden={!showCareerFile}>
            <button type="button" className="mma-file-close" onClick={() => setShowCareerFile(false)}>Fermer ×</button>
            <span className="mma-kicker">TABLEAU DE BORD DU COMBATTANT</span>
            <section className={`mma-league-card mma-league-card-compact mma-prestige-${currentLeaguePrestige}`}>
              <span className="mma-kicker">LIGUE ACTUELLE</span>
              <strong>{currentLeagueName}</strong>
              <p>{stage.objective}</p>
              <div className="mma-stage-progress"><i style={{ width: `${(progress.stageIndex / (careerStages.length - 1)) * 100}%` }} /></div>
            </section>
            <section className="mma-team-status">
              <span className="mma-kicker">STRUCTURE SPORTIVE</span>
              <strong>{progress.teamName ?? 'Équipe du club formateur'}</strong>
              <small>{progress.coachName ?? 'Coach du club formateur'} · {progress.coachTier !== undefined && progress.coachTier < 0 ? 'sans coach' : `niveau coach ${progress.coachTier ?? 0}/3`}</small>
              <p>Bonus coach · {getMmaCoachBonusSummary(progress.coachTier ?? 0)}</p>
              <p>Base · {campCity}, {countries.find((country) => country.id === activeCountryId)?.title ?? leagueRoute.countryName} · spécialité {progress.teamFocus === 'striking' ? 'pied-poing' : progress.teamFocus === 'wrestling' ? 'lutte' : progress.teamFocus === 'ground' ? 'sol' : 'MMA complet'}{getMmaCountrySpecialization(activeCountryId) ? ` · école locale ${getMmaCountrySpecialization(activeCountryId)?.label}` : ''}</p>
            </section>
            {activeContract ? (
              <section className={`mma-contract-status mma-prestige-${currentLeaguePrestige}`}>
                <span className="mma-kicker">CONTRAT {activeContract.league.toUpperCase()} · CYCLE {activeContract.cycle}</span>
                <small>{currentLeagueName}</small>
                <strong>{activeContract.completed} / {activeContract.totalFights} combats effectués</strong>
                <p>Bilan {activeContract.wins}-{activeContract.losses} · {getGuaranteedFightPayLabel(currentPurse).toLowerCase()} : {formatMoney(currentPurse)} + prime équivalente en cas de victoire</p>
                <div><i style={{ width: `${(activeContract.completed / activeContract.totalFights) * 100}%` }} /></div>
              </section>
            ) : isFreeAgent ? (
              <section className="mma-contract-status mma-free-agent-status mma-prestige-minor">
                <span className="mma-kicker">AGENT LIBRE</span>
                <small>Aucun contrat actif · aucun combat programmé</small>
                <strong>Prospection en cours · aucune offre avant {getCareerCalendar(contractMarket?.nextOfferMonth ?? progress.week).label}</strong>
                <p>{contractMarket?.declinedOffers ?? 0} offre{(contractMarket?.declinedOffers ?? 0) > 1 ? 's' : ''} refusée{(contractMarket?.declinedOffers ?? 0) > 1 ? 's' : ''} · encore {contractMarket?.questionsBeforeNextOffer ?? 0} décision{(contractMarket?.questionsBeforeNextOffer ?? 0) > 1 ? 's' : ''} de carrière minimum · les organisations écartées ne reviennent pas immédiatement.</p>
              </section>
            ) : null}
            <div className="mma-finance-card">
              <small>FINANCES</small>
              <strong>{formatMoney(finances.cash)}</strong>
              <div><span>Revenus cumulés</span><b>{formatMoney(finances.careerEarnings)}</b></div>
              <div><span>Projets à échéance</span><b>{(progress.investmentVentures ?? []).length}</b></div>
              <div><span>Dépenses</span><b>{formatMoney(finances.careerExpenses)}</b></div>
              <div><span>Investissements</span><b>{formatMoney(finances.investments)}</b></div>
              <div><span>Résultat des placements</span><b>{formatMoney(finances.investmentReturns ?? 0)}</b></div>
              <div><span>Valeur médiatique</span><b>{getNotorietyLabel(notoriety)}</b></div>
            </div>
            <div className="mma-record-card">
              {(progress.streetRecord?.wins ?? 0) + (progress.streetRecord?.losses ?? 0) > 0 ? <><small>COMBATS DE RUE · HORS PALMARÈS</small><strong>{progress.streetRecord?.wins ?? 0}-{progress.streetRecord?.losses ?? 0}</strong></> : null}
              <small>AMATEUR</small><strong>{progress.record.amateurWins}-{progress.record.amateurLosses}</strong>
              <small>PRO</small><strong>{progress.record.proWins}-{progress.record.proLosses}</strong>
              <span>{progress.record.kos} KO · {progress.record.submissions} SUB · {careerWinRate} % de victoires</span>
            </div>
            <div className="mma-cockpit-meter">
              <span><small>NOTORIÉTÉ</small><b>{displayedNotoriety}</b></span>
              <i><b style={{ width: `${notoriety}%` }} /></i>
              <small>{getNotorietyLabel(notoriety)} · controverse {Math.round(controversy)} · {(progress.mediaBuzz ?? 0) > 0 ? `buzz +${Math.round(progress.mediaBuzz ?? 0)}` : (progress.mediaBuzz ?? 0) < 0 ? `bad buzz ${Math.round(progress.mediaBuzz ?? 0)}` : 'actualité neutre'}</small>
              <small>{formatFollowerCount(progress.followers ?? getFollowerCount(notoriety))} abonnés</small>
            </div>
            <div className={`mma-cadence-card cadence-${stage.tier}`}>
              <div><span>RYTHME DE COMBAT</span><strong>{cadence.label}</strong><small>{fightsInLast12Months}/{cadence.maxFightsPer12Months} combats sur 12 mois · intervalle minimum {cadence.minMonthsBetweenFights} mois</small></div>
            </div>
            <details className="mma-side-drawer">
              <summary><span>Profil & entourage</span><small>Personnalité, lifestyle et badges</small></summary>
              <div className="mma-side-drawer-content">
                <div className={`mma-lifestyle-card star-tier-${starTier}`}>
                  <small>VIE PERSONNELLE</small>
                  <strong>{getStarLabel(starTier)}</strong>
                  <span>Rapport à l’argent · {spendingProfile} · {formatMoney(finances.luxurySpending ?? 0)} consommés en pur lifestyle</span>
                  <span>{(careerStats.assets ?? []).length > 0 ? (careerStats.assets ?? []).slice(-3).join(' · ') : 'Aucun patrimoine personnel notable pour le moment'}</span>
                </div>
                <div className="mma-personality-card">
                  <small>PERSONNALITÉ</small>
                  <strong>{personalityProfile.title}</strong>
                  <em>VOIE DE CARRIÈRE · {careerIdentity.title}</em>
                  <span>{careerIdentity.description}</span>
                  <div>{personalityLeaders.map((key) => <span key={key}>{personalityLabels[key]} <b>{Math.round(personality[key])}</b></span>)}</div>
                  <div>
                    <span>Sport <b>{formatMultiplierChange(careerIdentity.sportGrowth)}</b></span>
                    <span>Médias <b>{formatMultiplierChange(careerIdentity.mediaGrowth)}</b></span>
                    <span>Partenaires <b>{formatMultiplierChange(careerIdentity.commercialGrowth)}</b></span>
                    <span>Préparation <b>{formatMultiplierChange(careerIdentity.readinessGrowth)}</b></span>
                    <span>Staff <b>{formatMultiplierChange(careerIdentity.teamTrustGrowth)}</b></span>
                  </div>
                  <span className="mma-team-trust">Confiance du staff <b>{Math.round(teamTrust)}/100</b></span>
                  {(progress.personalityBadges ?? []).slice(0, MAX_ACTIVE_PERSONALITY_BADGES).map((badge) => <em key={badge} title={getPersonalityBadgeImpact(badge)}>◆ {badge} · {getPersonalityBadgeImpact(badge)}</em>)}
                </div>
                {progress.coachingArc && progress.coachingArc.status !== 'not-started' ? (
                  <div className="mma-personality-card">
                    <small>TRANSMISSION</small>
                    <strong>{progress.coachingArc.status === 'declined' ? 'Transmission reportée' : progress.coachingArc.status === 'completed' ? 'Héritage de coach construit' : 'Mentor actif'}</strong>
                    <span>{progress.coachingArc.protegeName ? `Protégé · ${progress.coachingArc.protegeName}` : 'Conseils ponctuels aux jeunes de la team'}</span>
                    {progress.coachingArc.philosophy ? <em>École · {progress.coachingArc.philosophy === 'technique' ? 'exigence technique' : progress.coachingArc.philosophy === 'mental' ? 'formation mentale' : 'MMA complet'}</em> : null}
                  </div>
                ) : null}
                <div className="mma-badge-card">
                  <small>AVANTAGES ACTIFS</small>
                  {(progress.personalityBadges ?? []).slice(0, MAX_ACTIVE_PERSONALITY_BADGES).map((badge) => (
                    <div key={`personality-${badge}`}>
                      <strong>◆ {badge}</strong>
                      <span>{getPersonalityBadgeImpact(badge)}</span>
                    </div>
                  ))}
                  {activeCareerBadgeDefinitions.map((badge) => (
                    <div key={`active-${badge.title}`}>
                      <strong>◆ {badge.title}</strong>
                      <span>{badge.description}</span>
                    </div>
                  ))}
                  {(progress.personalityBadges ?? []).length === 0 && activeCareerBadgeDefinitions.length === 0 ? (
                    <>
                      <strong>Aucun avantage de badge actif</strong>
                      <span>{getStyleBadge(style.id)} · {progress.badgeProgress?.[getStyleBadge(style.id)] ?? 0}/{MMA_STYLE_BADGE_UNLOCK_PROGRESS}</span>
                    </>
                  ) : null}
                  <small>PALMARÈS HONORIFIQUE</small>
                  {honorificCareerBadgeDefinitions.length > 0 ? honorificCareerBadgeDefinitions.map((badge) => (
                    <div key={`honorific-${badge.title}`}>
                      <strong>◇ {badge.title}</strong>
                      <span>{badge.description}</span>
                    </div>
                  )) : <span>Aucun accomplissement honorifique débloqué.</span>}
                </div>
              </div>
            </details>
            {progress.stageIndex >= 4 ? <details className="mma-side-drawer mma-ranking-drawer">
              <summary><span>Classement de la ligue</span><small>{progress.stageIndex >= 6 ? 'Top 15 UTC' : progress.stageIndex === 5 ? 'Top 15 GFL' : `Top 15 · ${leagueRoute.proPrivate}`}</small></summary>
              {progress.stageIndex >= 6 ? (
                <div className="mma-ranking-card mma-prestige-utc">
                <small>TOP 15 · UNITED TITAN CHAMPIONSHIP</small>
                <div className="mma-player-ranking"><span>VOTRE STATUT</span><strong>{progress.bmfArc?.status === 'won'
                  ? `Champion BMF · ${progress.activeLeagueTitle === 'utc' || progress.stageIndex === 8 ? 'également champion UTC #1' : displayedUtcRank ? `classement UTC #${displayedUtcRank}` : 'hors classement UTC'}`
                  : progress.activeLeagueTitle === 'utc' || progress.stageIndex === 8 ? 'Champion UTC · #1' : projectedLeagueTitleFight ? 'Prétendant #2 · title shot contre le champion' : displayedUtcRank ? `#${displayedUtcRank} · ${utcRankingPoints}/32 pts` : `Non classé · ${utcRankingPoints}/4 pts`}</strong></div>
                <ol>
                  {utcRankingNames.map((name, index) => {
                    const rank = index + 1
                    const isPlayer = displayedUtcRank === rank
                    const isOpponent = !isPlayer && rankedDisplayOpponent?.ranking === rank
                    return <li className={isPlayer ? 'player' : isOpponent ? 'opponent' : ''} key={rank}><b>{rank}</b><span>{isPlayer ? formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname) : isOpponent ? rankedDisplayOpponent.name : name}</span><small>{isOpponent ? 'OFFRE' : 72 + (15 - index) * 2}</small></li>
                  })}
                </ol>
              </div>
              ) : progress.stageIndex === 5 ? (
              <div className="mma-ranking-card mma-prestige-gfl">
                <small>TOP 15 · GLOBAL FIGHTERS LEAGUE</small>
                <div className="mma-player-ranking"><span>VOTRE STATUT</span><strong>{progress.activeLeagueTitle === 'gfl' ? 'Champion GFL · #1' : projectedLeagueTitleFight ? 'Prétendant #2 · title shot contre le champion' : displayedGflRank ? `#${displayedGflRank} · ${gflRankingPoints}/32 pts` : `Non classé · ${gflRankingPoints}/4 pts`}</strong></div>
                <ol>
                  {gflRankingNames.map((name, index) => {
                    const rank = index + 1
                    const isPlayer = displayedGflRank === rank
                    const isOpponent = !isPlayer && rankedDisplayOpponent?.ranking === rank
                    return <li className={isPlayer ? 'player' : isOpponent ? 'opponent' : ''} key={rank}><b>{rank}</b><span>{isPlayer ? formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname) : isOpponent ? rankedDisplayOpponent.name : name}</span><small>{isOpponent ? 'OFFRE' : 66 + (15 - index) * 2}</small></li>
                  })}
                </ol>
              </div>
              ) : (
              <div className="mma-ranking-card mma-prestige-minor">
                <small>TOP 15 · {leagueRoute.proPrivate}</small>
                <div className="mma-player-ranking"><span>VOTRE STATUT</span><strong>{progress.activeLeagueTitle === 'private' ? `Champion ${leagueRoute.proPrivate} · #1` : displayedPrivateRank && displayedPrivateRank <= 2 ? `Prétendant #${displayedPrivateRank} · title shot` : displayedPrivateRank ? `#${displayedPrivateRank} · ${privateRankingPoints}/32 pts` : `Non classé · ${privateRankingPoints}/4 pts`}</strong></div>
                <ol>
                  {privateRankingNames.map((name, index) => {
                    const rank = index + 1
                    const isPlayer = displayedPrivateRank === rank
                    const isOpponent = !isPlayer && rankedDisplayOpponent?.ranking === rank
                    return <li className={isPlayer ? 'player' : isOpponent ? 'opponent' : ''} key={rank}><b>{rank}</b><span>{isPlayer ? formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname) : isOpponent ? rankedDisplayOpponent.name : name}</span><small>{isOpponent ? 'OFFRE' : 56 + (15 - index) * 2}</small></li>
                  })}
                </ol>
              </div>
              )}
            </details> : null}
            <details className="mma-side-drawer mma-journal-drawer">
              <summary><span>Journal de carrière</span><small>{progress.journal.length} événements récents</small></summary>
              <div className="mma-journal-entries">{progress.journal.map((entry, index) => <p key={`${entry}-${index}`}>{entry}</p>)}</div>
            </details>
          </aside>
        </div>
      )}
    </main>
  )
}

function BoxingCrossoverOffer({ identity, crossover, onAccept, onDecline }: { identity: FighterIdentity; crossover: BoxingCrossover; onAccept: () => void; onDecline: () => void }) {
  return (
    <section className="mma-boxing-special mma-boxing-offer">
      <span className="mma-kicker">ÉPILOGUE SECRET · CROSSOVER MONDIAL</span>
      <p className="mma-boxing-eyebrow">UNE OFFRE RÉSERVÉE AUX CHAMPIONS QUI ONT DÉJÀ TOUT ACCOMPLI</p>
      <h1>{identity.lastName} face au champion WBC</h1>
      <div className="mma-boxing-poster">
        <div><small>LÉGENDE MMA</small><strong>{identity.firstName} {identity.lastName}</strong><span>Champion UTC · note d’héritage 97+</span></div>
        <b>12 ROUNDS</b>
        <div><small>{crossover.division.toUpperCase()}</small><strong>{crossover.opponent}</strong><span>{crossover.opponentRecord}</span></div>
      </div>
      <div className="mma-boxing-money"><small>CASHPRIZE GARANTI</small><strong>{formatUsd(crossover.purseUsd)}</strong><span>Contrat exceptionnel · Las Vegas · règles de boxe anglaise</span></div>
      <p>Accepter ouvre un camp spécial de six mois en trois décisions, puis un combat intégral en douze rounds. La victoire débloque le titre rarissime <strong>« Légende vivante »</strong>. Une défaite ne retire aucun titre MMA, mais l’exploit restera inachevé.</p>
      <div className="mma-boxing-actions">
        <button type="button" onClick={onAccept}>Signer le crossover historique</button>
        <button type="button" className="secondary" onClick={onDecline}>Prendre sa retraite au sommet</button>
      </div>
    </section>
  )
}

function BoxingCampScreen({ identity, crossover, legendaryMomentum, onSpendMomentum, onChoose }: { identity: FighterIdentity; crossover: BoxingCrossover; legendaryMomentum: number; onSpendMomentum: () => void; onChoose: (choice: BoxingCampChoice) => void }) {
  const question = boxingCampQuestions[Math.min(crossover.campStep, boxingCampQuestions.length - 1)]
  return (
    <section className="mma-boxing-special mma-boxing-camp">
      <span className="mma-kicker">CAMP DE BOXE · ÉTAPE {crossover.campStep + 1} / {boxingCampQuestions.length}</span>
      <h1>{question.title}</h1>
      <p>{question.prompt}</p>
      <div className="mma-boxing-camp-stats">
        <span><small>TECHNIQUE</small><strong>{Math.round(crossover.technique)}</strong></span>
        <span><small>DÉFENSE</small><strong>{Math.round(crossover.defense)}</strong></span>
        <span><small>CARDIO</small><strong>{Math.round(crossover.cardio)}</strong></span>
        <span><small>PUISSANCE</small><strong>{Math.round(crossover.power)}</strong></span>
        <span><small>RING IQ</small><strong>{Math.round(crossover.ringIq)}</strong></span>
      </div>
      {legendaryMomentum > 0 ? <button type="button" className="mma-legendary-momentum" onClick={onSpendMomentum}>Dépenser 1 élan légendaire · renforcer toute la préparation ({legendaryMomentum}/3)</button> : null}
      <div className="mma-boxing-choices">
        {question.choices.map((choice) => (
          <button type="button" key={choice.id} onClick={() => onChoose(choice)}>
            <span>CHOIX DE PRÉPARATION</span><strong>{choice.title}</strong><p>{choice.detail}</p><small>Engager deux mois de camp →</small>
          </button>
        ))}
      </div>
      <small className="mma-boxing-camp-note">{identity.lastName} affrontera ensuite {crossover.opponent}. Une fois ce défi commencé, il ne sera plus possible de revenir à la préparation MMA.</small>
    </section>
  )
}

function getBoxingChoiceCopy(choice: BoxingRoundChoice, round: number) {
  const late = round >= 10
  const middle = round >= 7
  if (choice === 'jab') return {
    title: late ? 'Sécuriser la distance et marquer proprement' : middle ? 'Respirer derrière le jab et les pivots' : 'Doubler le jab, sortir par l’angle',
    detail: 'Boxer long, limiter les échanges et forcer le champion à recommencer ses attaques.',
  }
  if (choice === 'pressure') return {
    title: late ? 'Jouer le tout pour le tout au corps' : middle ? 'Fermer le ring et casser le rythme' : 'Prendre le centre et travailler au corps',
    detail: 'Imposer la puissance et le volume à courte distance, avec une dépense d’énergie élevée.',
  }
  return {
    title: late ? 'Attendre son ultime charge pour contrer' : middle ? 'Lire la première frappe et répondre' : 'Céder un pas, esquiver et contrer',
    detail: 'Laisser le champion initier puis chercher le coup le plus net de la séquence.',
  }
}

function BoxingFightScreen({ identity, crossover, legendaryMomentum, onChoose }: { identity: FighterIdentity; crossover: BoxingCrossover; legendaryMomentum: number; onChoose: (choice: BoxingRoundChoice, useLegendaryMomentum?: boolean) => void }) {
  const [useMomentum, setUseMomentum] = useState(false)
  const situation = boxingRoundSituations[crossover.round - 1]
  const roundsWon = crossover.rounds.filter((round) => round.won).length
  const lastRound = crossover.rounds.at(-1)
  const choices: BoxingRoundChoice[] = ['jab', 'pressure', 'counter']
  return (
    <section className="mma-boxing-special mma-boxing-fight">
      <div className="mma-boxing-fight-heading">
        <span className="mma-kicker">SUPER-FIGHT WBC · ROUND {crossover.round} / 12</span>
        <h1>{identity.lastName} <b>VS</b> {crossover.opponent}</h1>
        <p>Carte officieuse : {roundsWon}-{crossover.rounds.length - roundsWon} · Énergie {Math.round(crossover.playerEnergy)} % / {Math.round(crossover.opponentEnergy)} %</p>
      </div>
      <div className="mma-boxing-scorecard">
        {Array.from({ length: 12 }, (_, index) => {
          const result = crossover.rounds[index]
          return <span className={result ? result.won ? 'won' : 'lost' : index + 1 === crossover.round ? 'current' : ''} key={index}>R{index + 1}</span>
        })}
      </div>
      {lastRound ? <div key={lastRound.round} className="mma-last-round"><p>{lastRound.text}</p><strong>Round {lastRound.round} · {lastRound.won ? '10-9 pour votre combattant' : '9-10 pour le champion'}</strong></div> : null}
      <div className="mma-round-question">
        <span className="mma-kicker">LECTURE DU ROUND</span>
        <h2>{situation.prompt}</h2>
      </div>
      {crossover.round >= 9 && legendaryMomentum > 0 ? <button type="button" className={`mma-legendary-momentum ${useMomentum ? 'active' : ''}`} onClick={() => setUseMomentum((active) => !active)}>{useMomentum ? 'Élan armé · ce round sera sécurisé' : `Utiliser 1 élan légendaire sur ce round (${legendaryMomentum}/3)`}</button> : null}
      <div className="mma-boxing-choices">
        {choices.map((choice) => {
          const copy = getBoxingChoiceCopy(choice, crossover.round)
          return <button type="button" key={choice} onClick={() => { onChoose(choice, useMomentum); setUseMomentum(false) }}><span>CONSIGNE DU COIN</span><strong>{copy.title}</strong><p>{copy.detail}</p><small>Lancer le round →</small></button>
        })}
      </div>
    </section>
  )
}

function BoxingCrossoverResult({ identity, crossover, finances, onRematch, onContinue }: { identity: FighterIdentity; crossover: BoxingCrossover; finances?: CareerFinances; onRematch?: (cost: UltimateRematchCost) => void; onContinue: () => void }) {
  const roundsWon = crossover.rounds.filter((round) => round.won).length
  const won = crossover.status === 'won'
  const fighterScore = 108 + roundsWon
  const championScore = 120 - roundsWon
  return (
    <section
      className={`mma-boxing-special mma-boxing-result ${won ? 'victory mma-boxing-gala-victory' : 'defeat'}`}
      style={won ? ({ '--boxing-victory-scene': `url(${boxingGalaVictory})` } as CSSProperties) : undefined}
    >
      {won ? <div className="mma-boxing-gala-wow" aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => <i key={index} style={{ '--spark-index': index } as CSSProperties} />)}
      </div> : null}
      <span className="mma-kicker">DÉCISION OFFICIELLE · APRÈS DOUZE ROUNDS</span>
      {won ? <span className="mma-boxing-victory-crown">CHAMPION DU MONDE DE BOXE</span> : null}
      <h1>{won ? 'LÉGENDE VIVANTE' : 'LE CHAMPION CONSERVE SON TRÔNE'}</h1>
      <h2>{identity.firstName} {identity.lastName} · {won ? 'victoire historique' : 'défaite honorable'} face à {crossover.opponent}</h2>
      <div className={`mma-boxing-result-card${won ? ' mma-boxing-gala-scorecard' : ''}`}>
        <span><small>CARTE DU JEU</small><strong>{fighterScore}-{championScore}</strong></span>
        <span><small>ROUNDS GAGNÉS</small><strong>{roundsWon} / 12</strong></span>
      </div>
      {won ? <div className="mma-boxing-gala-jackpot">
        <small>LE PLUS GRAND CASHPRIZE DE FIGHTER CAREER</small>
        <strong>{formatUsd(crossover.purseUsd)}</strong>
        <span>UN COMBAT · DOUZE ROUNDS · UNE FORTUNE QUI CHANGE UNE VIE</span>
      </div> : <div className="mma-boxing-result-card mma-boxing-defeat-purse"><span><small>CASHPRIZE GARANTI</small><strong>{formatUsd(crossover.purseUsd)}</strong></span></div>}
      <p>{won ? 'Le champion de MMA a traversé douze rounds de boxe anglaise et ajoute le badge le plus rare du jeu à son héritage.' : 'Le défi face au champion de boxe était immense. Le cashprize est versé, mais le titre honorifique de « Légende vivante » reste hors de portée.'}</p>
      {!won && (crossover.rematchesUsed ?? 0) < 1 && onRematch ? <div className="mma-ultimate-rematch">
        <small>UNE SEULE REVANCHE · CHOISISSEZ LE PRIX À PAYER</small>
        {(['time', 'injury', 'fortune'] as UltimateRematchCost[]).map((cost) => <button type="button" key={cost} onClick={() => onRematch(cost)}>{getUltimateRematchCostLabel(cost, finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 })}</button>)}
      </div> : null}
      <button type="button" onClick={onContinue}>Voir la suite de l’héritage</button>
    </section>
  )
}

function WeightClassChallengeOffer({ identity, challenge, onAccept, onDecline }: { identity: FighterIdentity; challenge: WeightClassChallenge; onAccept: () => void; onDecline: () => void }) {
  return (
    <section className="mma-boxing-special mma-weight-offer">
      <span className="mma-kicker">ÉPILOGUE ULTIME · UNE SEULE ROUTE VERS 100</span>
      <p className="mma-boxing-eyebrow">L’UTC PROPOSE UNE SECONDE CONQUÊTE</p>
      <h1>{challenge.direction === 'up' ? 'Monter de catégorie' : 'Redescendre de catégorie'}</h1>
      <div className="mma-weight-switch">
        <div><small>CEINTURE D’ORIGINE</small><strong>{challenge.fromDivisionTitle}</strong><span>Règne UTC déjà défendu</span></div>
        <b>→</b>
        <div><small>NOUVELLE CIBLE</small><strong>{challenge.targetDivisionTitle}</strong><span>Limite · {Math.round(challenge.targetLimitKg)} kg</span></div>
      </div>
      <p>{identity.lastName} entrera non classé dans une division entièrement renouvelée. Trois étapes l’attendent : intégrer le Top 15, battre un membre du Top 3, puis affronter le champion sur cinq rounds.</p>
      <p><strong>La moindre défaite met fin à la quête du 100.</strong> Remporter la seconde ceinture après le gala de boxe donnera le titre unique « Dieu vivant du combat ».</p>
      <div className="mma-boxing-actions">
        <button type="button" onClick={onAccept}>{challenge.direction === 'up' ? 'Commencer le camp de prise de masse' : 'Commencer la sèche historique'}</button>
        <button type="button" className="secondary" onClick={onDecline}>Refuser et conserver l’héritage actuel</button>
      </div>
    </section>
  )
}

function WeightClassCampScreen({ identity, challenge, legendaryMomentum, onSpendMomentum, onChoose }: { identity: FighterIdentity; challenge: WeightClassChallenge; legendaryMomentum: number; onSpendMomentum: () => void; onChoose: (choice: WeightCampChoice) => void }) {
  const question = getWeightCampQuestion(challenge)
  return (
    <section className="mma-boxing-special mma-weight-camp">
      <span className="mma-kicker">TRANSFORMATION PHYSIQUE · ÉTAPE {challenge.campStep + 1} / 3</span>
      <h1>{identity.lastName} prépare les {challenge.targetDivisionTitle}</h1>
      <p className="mma-boxing-eyebrow">{question.title}</p>
      <p>{question.prompt}</p>
      <div className="mma-boxing-camp-stats">
        <span><small>ADAPTATION</small><strong>{Math.round(challenge.adaptation)}</strong></span>
        <span><small>PUISSANCE</small><strong>{Math.round(challenge.power)}</strong></span>
        <span><small>VITESSE</small><strong>{Math.round(challenge.speed)}</strong></span>
        <span><small>CARDIO</small><strong>{Math.round(challenge.cardio)}</strong></span>
      </div>
      {legendaryMomentum > 0 ? <button type="button" className="mma-legendary-momentum" onClick={onSpendMomentum}>Dépenser 1 élan légendaire · améliorer la transformation finale ({legendaryMomentum}/3)</button> : null}
      <div className="mma-boxing-camp-choices">
        {question.choices.map((choice) => <button type="button" key={choice.id} onClick={() => onChoose(choice)}><strong>{choice.title}</strong><span>{choice.detail}</span></button>)}
      </div>
    </section>
  )
}

function getWeightArcChoiceCopy(choice: WeightArcChoice) {
  if (choice === 'speed') return { title: 'Imposer vitesse et volume', detail: 'Multiplier les angles, toucher puis sortir avant la réponse.' }
  if (choice === 'power') return { title: 'Prendre le centre et frapper fort', detail: 'Assumer le nouveau gabarit et imposer les échanges physiques.' }
  return { title: 'Mélanger lutte, clinch et sol', detail: 'Briser le rythme avec les transitions MMA et contrôler les positions.' }
}

function WeightClassFightScreen({ identity, challenge, legendaryMomentum, onChoose }: { identity: FighterIdentity; challenge: WeightClassChallenge; legendaryMomentum: number; onChoose: (choice: WeightArcChoice, useLegendaryMomentum?: boolean) => void }) {
  const [useMomentum, setUseMomentum] = useState(false)
  const opponent = getWeightArcOpponent(challenge)
  const totalRounds = challenge.fightIndex === 2 ? 5 : 3
  const roundsWon = challenge.rounds.filter((round) => round.won).length
  const stageLabel = challenge.fightIndex === 0 ? 'ENTRÉE DANS LE TOP 15' : challenge.fightIndex === 1 ? 'ÉLIMINATOIRE TOP 3' : 'COMBAT POUR LA SECONDE CEINTURE'
  return (
    <section className="mma-boxing-special mma-weight-fight">
      <span className="mma-kicker">UTC · {challenge.targetDivisionTitle.toUpperCase()} · {stageLabel}</span>
      <h1>{identity.lastName} <b>VS</b> {opponent.name}</h1>
      <p>{opponent.record} · profil {opponent.archetype} · round {challenge.round}/{totalRounds}</p>
      <div className="mma-weight-ranking-line">
        <span>{challenge.currentRank ? `Classé UTC #${challenge.currentRank}` : 'Nouveau dans la division'}</span>
        <strong>Carte provisoire {roundsWon}-{challenge.rounds.length - roundsWon}</strong>
      </div>
      <div className="mma-boxing-rounds">
        {Array.from({ length: totalRounds }, (_, index) => {
          const result = challenge.rounds[index]
          return <span className={result ? result.won ? 'won' : 'lost' : index + 1 === challenge.round ? 'current' : ''} key={index}>R{index + 1}</span>
        })}
      </div>
      {challenge.rounds.at(-1) ? <p className="mma-boxing-last-round">{challenge.rounds.at(-1)?.text}</p> : null}
      {challenge.fightIndex === 2 && challenge.round >= 4 && legendaryMomentum > 0 ? <button type="button" className={`mma-legendary-momentum ${useMomentum ? 'active' : ''}`} onClick={() => setUseMomentum((active) => !active)}>{useMomentum ? 'Élan armé · ce round sera sécurisé' : `Utiliser 1 élan légendaire sur ce round (${legendaryMomentum}/3)`}</button> : null}
      <div className="mma-boxing-fight-choices">
        {(['speed', 'power', 'grapple'] as WeightArcChoice[]).map((choice) => {
          const copy = getWeightArcChoiceCopy(choice)
          return <button type="button" key={choice} onClick={() => { onChoose(choice, useMomentum); setUseMomentum(false) }}><strong>{copy.title}</strong><span>{copy.detail}</span></button>
        })}
      </div>
    </section>
  )
}

function WeightClassResultScreen({ identity, challenge, finances, onRematch, onContinue }: { identity: FighterIdentity; challenge: WeightClassChallenge; finances?: CareerFinances; onRematch?: (cost: UltimateRematchCost) => void; onContinue: () => void }) {
  const opponent = getWeightArcOpponent(challenge)
  const wonQuest = challenge.status === 'won'
  const failed = challenge.status === 'lost'
  const heading = wonQuest ? 'DIEU VIVANT' : failed ? 'LA QUÊTE S’ARRÊTE' : `NOUVEAU CLASSÉ UTC #${challenge.currentRank}`
  return (
    <section
      className={`mma-boxing-special mma-weight-result ${wonQuest ? 'victory mma-double-champion-victory' : failed ? 'defeat' : ''}`}
      style={wonQuest ? ({ '--double-champion-scene': `url(${utcDoubleChampionVictory})` } as CSSProperties) : undefined}
    >
      {wonQuest ? <div className="mma-double-champion-wow" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--energy-index': index } as CSSProperties} />)}
      </div> : null}
      <span className="mma-kicker">UTC · {challenge.targetDivisionTitle.toUpperCase()}</span>
      {wonQuest ? <span className="mma-double-champion-crown">DOUBLE CHAMPION UTC · L’ACCOMPLISSEMENT ABSOLU</span> : null}
      <h1>{heading}</h1>
      <h2>{identity.firstName} {identity.lastName} · {failed ? `défaite contre ${opponent.name}` : `victoire contre ${opponent.name}`}</h2>
      {wonQuest ? <div className="mma-perfect-score"><small>NOTE ULTIME</small><strong>100</strong><span>/100</span><em>PARCOURS PARFAIT ACCOMPLI</em></div> : null}
      {wonQuest ? <div className="mma-double-belts"><span><small>CEINTURE D’ORIGINE</small><strong>{challenge.fromDivisionTitle}</strong></span><b>×2</b><span><small>NOUVELLE CEINTURE</small><strong>{challenge.targetDivisionTitle}</strong></span></div> : null}
      {wonQuest ? <p>Ceinture défendue dans la catégorie d’origine, gala mondial de boxe, puis seconde ceinture UTC : la carrière atteint l’unique combinaison valant <strong>100/100</strong>.</p>
        : failed ? <p>Le changement de gabarit et le niveau de la nouvelle division étaient trop importants. L’héritage reste immense, mais la note parfaite ne sera pas accordée.</p>
          : <p>La hiérarchie de la nouvelle catégorie est actualisée. Le prochain adversaire est déjà mieux classé et connaît désormais toutes les forces du double champion potentiel.</p>}
      {failed && challenge.fightIndex === 2 && (challenge.rematchesUsed ?? 0) < 1 && onRematch ? <div className="mma-ultimate-rematch">
        <small>UNE ULTIME REVANCHE POUR LA SECONDE CEINTURE</small>
        {(['time', 'injury', 'fortune'] as UltimateRematchCost[]).map((cost) => <button type="button" key={cost} onClick={() => onRematch(cost)}>{getUltimateRematchCostLabel(cost, finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 })}</button>)}
      </div> : null}
      <button type="button" onClick={onContinue}>{wonQuest || failed ? 'Découvrir l’héritage final' : challenge.fightIndex === 0 ? 'Affronter le Top 3' : 'Combattre pour la seconde ceinture'}</button>
    </section>
  )
}

function ContractExitScreen({ notice, onContinue }: { notice: ContractExitNotice; onContinue: () => void }) {
  return (
    <section className={`mma-contract-exit mma-contract-exit-${notice.league}`}>
      <div className="mma-contract-exit-card">
        <span className="mma-kicker">FIN DE CONTRAT · {notice.organization.toUpperCase()}</span>
        <div className="mma-fired-stamp" aria-label="Contrat non renouvelé">FIRED!</div>
        <small>VOTRE CONTRAT N'A PAS ÉTÉ RENOUVELÉ</small>
        <h1>{notice.organization} vous libère</h1>
        <p>{notice.message}</p>
        <div className="mma-contract-exit-record">
          <span><small>BILAN DU CONTRAT</small><strong>{notice.contractRecord}</strong></span>
          <span><small>PROCHAINE ÉTAPE</small><strong>{notice.nextStep}</strong></span>
        </div>
        <button type="button" onClick={onContinue}>{notice.league === 'utc' ? 'Étudier la relance proposée' : 'Reprendre ma carrière comme agent libre'}</button>
      </div>
    </section>
  )
}

function DecisionRevealScreen({ reveal, progress, onContinue }: { reveal: DecisionReveal; progress: CareerProgress; onContinue: () => void }) {
  const nextFinances = progress.finances ?? { cash: 0, investments: 0, careerEarnings: 0, careerExpenses: 0 }
  const outcomes: Array<{ label: string; value: string; direction: 'positive' | 'negative' | 'neutral' }> = []
  const addNumberDelta = (label: string, nextValue: number, beforeValue: number, inverse = false) => {
    const delta = Math.round(nextValue - beforeValue)
    if (!delta) return
    const positive = inverse ? delta < 0 : delta > 0
    outcomes.push({ label, value: `${delta > 0 ? '+' : ''}${delta}`, direction: positive ? 'positive' : 'negative' })
  }

  for (const key of Object.keys(reveal.before.traits) as TraitKey[]) {
    addNumberDelta(traitLabelsForTradeoff[key], progress.traits[key], reveal.before.traits[key])
  }
  const followersDelta = (progress.followers ?? getFollowerCount(progress.traits.notoriety)) - reveal.before.followers
  if (followersDelta) outcomes.push({
    label: 'Abonnés',
    value: `${followersDelta > 0 ? '+' : '−'}${formatFollowerCount(Math.abs(followersDelta))}`,
    direction: followersDelta > 0 ? 'positive' : 'negative',
  })
  addNumberDelta('Préparation', progress.readiness, reveal.before.readiness)
  addNumberDelta('Fatigue', progress.fatigue, reveal.before.fatigue, true)
  addNumberDelta('Confiance du staff', progress.teamTrust ?? 65, reveal.before.teamTrust)
  addNumberDelta('Controverse', progress.controversy ?? 0, reveal.before.controversy, true)

  const cashDelta = Math.round(nextFinances.cash - reveal.before.cash)
  if (cashDelta) outcomes.push({ label: 'Trésorerie', value: `${cashDelta > 0 ? '+' : '-'}${formatMoney(Math.abs(cashDelta))}`, direction: cashDelta > 0 ? 'positive' : 'negative' })
  const investmentDelta = Math.round(nextFinances.investments - reveal.before.investments)
  if (reveal.questionCategory === 'Finance' && investmentDelta) outcomes.push({ label: 'Patrimoine investi', value: `${investmentDelta > 0 ? '+' : '-'}${formatMoney(Math.abs(investmentDelta))}`, direction: investmentDelta > 0 ? 'positive' : 'negative' })

  const nextBadges = [...new Set([
    ...(progress.badges ?? []),
    ...(progress.personalityBadgeHistory ?? []),
    ...(progress.personalityBadges ?? []),
  ])]
  nextBadges.filter((badge) => !reveal.before.badges.includes(badge)).forEach((badge) => outcomes.push({ label: 'Badge débloqué', value: badge, direction: 'positive' }))
  if (progress.activeInjury?.name && progress.activeInjury.name !== reveal.before.injuryName) outcomes.push({ label: 'Blessure', value: progress.activeInjury.name, direction: 'negative' })

  return (
    <section className={`mma-decision-reveal choice-tone-${reveal.tone}`}>
      <div className="mma-decision-reveal-card">
        <span className="mma-kicker">CONSÉQUENCES DE VOTRE CHOIX</span>
        <i>{reveal.toneLabel}</i>
        <small>{reveal.questionTitle}</small>
        <h2>{reveal.answerTitle}</h2>
        <p>{reveal.answerDetail}</p>
        {outcomes.length > 0 ? (
          <div className="mma-decision-outcomes">
            {outcomes.map((outcome, index) => (
              <span className={`outcome-${outcome.direction}`} key={`${outcome.label}-${index}`}>
                <small>{outcome.label}</small>
                <strong>{outcome.value}</strong>
              </span>
            ))}
          </div>
        ) : <div className="mma-decision-no-change">Aucun changement chiffré immédiat. Cette décision pourra produire ses effets plus tard.</div>}
        <button type="button" onClick={onContinue}>Continuer</button>
      </div>
    </section>
  )
}

function CareerLegacySummary({ identity, background, progress, retirementAge, peakLeague, onArchive, onReturn }: { identity: FighterIdentity; background: Background; progress: CareerProgress; retirementAge: number; peakLeague: string; onArchive?: (details: CareerArchiveDetails) => void | Promise<void>; onReturn: () => void }) {
  const [shareStatus, setShareStatus] = useState('')
  const effectiveRetirementAge = progress.forcedRetirementReason || progress.voluntaryRetirement ? getCareerAge(identity.age, progress.week) : retirementAge
  const legacy = getLegacyResult(progress, effectiveRetirementAge)
  const stats = progress.careerStats ?? { peakStageIndex: progress.stageIndex, bestPrivateRank: null, belts: [], titleDefenses: 0, sponsorshipIncome: 0, biggestPurse: 0 }
  const championshipSummary = getMmaChampionshipSummary(stats)
  const finances = progress.finances ?? { cash: 0, careerEarnings: 0, careerExpenses: 0, investments: 0 }
  const wins = progress.record.amateurWins + progress.record.proWins
  const losses = progress.record.amateurLosses + progress.record.proLosses
  const finalWinRate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0
  const proWinRate = progress.record.proWins + progress.record.proLosses > 0 ? Math.round((progress.record.proWins / (progress.record.proWins + progress.record.proLosses)) * 100) : 0
  const finalWealth = finances.cash + finances.investments
  const spendingProfile = getSpendingProfile(finances.luxuryChoices ?? 0, finances.luxurySpending ?? 0)
  const fighterName = formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname)
  const fightHistory = progress.fightHistory ?? []
  const bestVictory = getBestVictory(fightHistory)
  const careerBiography = getCareerBiography(identity, background, progress, effectiveRetirementAge, peakLeague)
  const combatProfile = getMmaCombatProfile(progress.traits)
  const activeLegacyBadges = [...new Set([
    ...(progress.personalityBadges ?? []).slice(0, MAX_ACTIVE_PERSONALITY_BADGES),
    ...(progress.badges ?? []).map(getMmaBadgeDefinition).filter((badge) => badge.gameplayStatus === 'active').map((badge) => badge.title),
  ])]
  const recordedMmaFights = fightHistory.filter((fight) => fight.combatType === 'MMA').length
  const archivedFightCount = Math.max(0, wins + losses - recordedMmaFights)
  const shareText = [
    `${fighterName} · ${legacy.title} · ${legacy.score}/100`,
    `Archétype final : ${combatProfile.title} · forces ${mmaDomainLabels[combatProfile.primaryDomain]} / ${mmaDomainLabels[combatProfile.secondaryDomain]} · faiblesse ${mmaDomainLabels[combatProfile.weakness]}`,
    `Palmarès ${wins}-${losses} · ${championshipSummary.titleWins} titre${championshipSummary.titleWins > 1 ? 's' : ''} remporté${championshipSummary.titleWins > 1 ? 's' : ''} · ${championshipSummary.utcBeltCount} ceinture${championshipSummary.utcBeltCount > 1 ? 's' : ''} UTC · ${championshipSummary.titleDefenses} défense${championshipSummary.titleDefenses > 1 ? 's' : ''}`,
    bestVictory ? `Plus belle victoire : ${bestVictory.opponent}, le ${bestVictory.dateLabel}, par ${bestVictory.method}` : null,
    careerBiography.paragraphs.join(' '),
    `Fortune finale : ${formatMoney(finalWealth)}`,
    `Abonnés : ${formatFollowerCount(progress.followers ?? getFollowerCount(progress.traits.notoriety))}`,
    '#FighterCareer',
  ].filter(Boolean).join('\n')

  async function shareLegacyCard() {
    try {
      if (navigator.share) {
        await navigator.share({ title: `La légende de ${fighterName}`, text: shareText })
        setShareStatus('Carte partagée')
      } else {
        await navigator.clipboard.writeText(shareText)
        setShareStatus('Résumé copié')
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareText)
        setShareStatus('Résumé copié')
      } catch {
        setShareStatus('Partage indisponible sur ce navigateur')
      }
    }
  }
  return (
    <section className="mma-legacy-summary" id="fighter-legacy-card">
      {progress.forcedRetirementReason ? <div className="mma-forced-retirement"><strong>FIN SPORTIVE ANTICIPÉE · {effectiveRetirementAge} ANS</strong><p>{progress.forcedRetirementReason}</p></div> : null}
      {progress.voluntaryRetirement ? <div className="mma-voluntary-retirement"><strong>RETRAITE VOLONTAIRE · {effectiveRetirementAge} ANS</strong><p>Le combattant a choisi lui-même le moment de quitter la compétition et de figer son héritage.</p></div> : null}
      <span className="mma-kicker">FIN DE CARRIÈRE · {effectiveRetirementAge} ANS</span>
      <div className="mma-legacy-hero">
        <div className="mma-legacy-score"><strong>{legacy.score}</strong><small>/ 100</small></div>
        <div><p>HÉRITAGE DE {formatFighterName(identity.firstName, identity.lastName, progress.fighterNickname).toUpperCase()}</p><h1>{legacy.title}</h1><span>{legacy.description}</span></div>
      </div>
      <section className="mma-legacy-story">
        <header><span>{careerBiography.eyebrow}</span><h2>{careerBiography.title}</h2></header>
        <div>{careerBiography.paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 18)}`}>{paragraph}</p>)}</div>
      </section>
      <section className={`mma-best-victory ${bestVictory ? '' : 'is-empty'}`}>
        <header><span>COMBAT SIGNATURE</span><strong>PLUS BELLE VICTOIRE</strong></header>
        {bestVictory ? (
          <>
            <div className="mma-best-matchup">
              <div><small>LA LÉGENDE</small><strong>{fighterName}</strong></div>
              <b>VS</b>
              <div><small>{bestVictory.opponentRecord ?? 'ADVERSAIRE D’ÉLITE'}</small><s>{bestVictory.opponent}</s></div>
            </div>
            <footer>
              <span><small>DATE</small><strong>{bestVictory.dateLabel}</strong></span>
              <span><small>ORGANISATION</small><strong>{bestVictory.league}</strong></span>
              <span><small>FINITION</small><strong>{bestVictory.method}</strong></span>
            </footer>
          </>
        ) : <p>La victoire signature sera révélée dès qu’un résultat détaillé aura été enregistré.</p>}
      </section>
      <div className="mma-legacy-grid">
        <div><small>ARCHÉTYPE FINAL</small><strong>{combatProfile.title}</strong><span>Force principale : {mmaDomainLabels[combatProfile.primaryDomain]} · seconde arme : {mmaDomainLabels[combatProfile.secondaryDomain]} · faiblesse : {mmaDomainLabels[combatProfile.weakness]}{activeLegacyBadges.length > 0 ? ` · badges actifs : ${activeLegacyBadges.join(' · ')}` : ''}</span></div>
        <div><small>PALMARÈS TOTAL</small><strong>{wins}-{losses}</strong><span>{finalWinRate} % de victoires au total · bilan professionnel {progress.record.proWins}-{progress.record.proLosses} ({proWinRate} %) · {progress.record.kos} KO · {progress.record.submissions} soumissions{(progress.streetRecord?.wins ?? 0) + (progress.streetRecord?.losses ?? 0) > 0 ? ` · hors palmarès officiel : ${progress.streetRecord?.wins ?? 0}-${progress.streetRecord?.losses ?? 0} dans la rue` : ''}</span></div>
        <div><small>PLUS HAUT NIVEAU</small><strong>{peakLeague}</strong><span>{stats.bestUtcRank ? `Meilleur classement UTC : #${stats.bestUtcRank}` : stats.bestPrivateRank ? `Meilleur classement privé : #${stats.bestPrivateRank}` : 'Jamais classé dans une ligue majeure'}</span></div>
        <div><small>FORTUNE FINALE</small><strong>{formatMoney(finalWealth)}</strong><span>{getWealthLabel(finalWealth)} · {formatMoney(stats.sponsorshipIncome)} issus de la publicité · {formatMoney(finances.investmentReturns ?? 0)} de résultat financier · profil {spendingProfile}, avec {formatMoney(finances.luxurySpending ?? 0)} consommés en lifestyle · Notoriété {Math.round(progress.traits.notoriety)}/100</span></div>
        <div><small>ABONNÉS</small><strong>{formatFollowerCount(progress.followers ?? getFollowerCount(progress.traits.notoriety))}</strong><span>Audience construite par les combats, les titres et les grands moments médiatiques de la carrière.</span></div>
        <div><small>PLUS GROS {getFightPayTerm(stats.biggestPurse).toUpperCase()}</small><strong>{formatMoney(stats.biggestPurse)}</strong><span>{formatMoney(finances.careerEarnings)} de revenus cumulés</span></div>
      </div>
      <div className="mma-legacy-belts">
        <div><span>TITRES REMPORTÉS</span><strong>{championshipSummary.titleWins}</strong></div>
        <div><span>CEINTURES DISTINCTES</span><strong>{championshipSummary.beltCount}</strong></div>
        <div><span>CEINTURES UTC</span><strong>{championshipSummary.utcBeltCount}</strong></div>
        <div><span>DÉFENSES DE TITRE</span><strong>{championshipSummary.titleDefenses}</strong></div>
        <div><span>DOUBLE CHAMPION UTC</span><strong>{championshipSummary.isDoubleUtcChampion ? 'OUI' : 'NON'}</strong></div>
        <p>{stats.belts.length > 0 ? stats.belts.join(' · ') : 'Aucune ceinture majeure remportée'}</p>
        {championshipSummary.titleDefenses > 0 ? <p>DÉFENSES PAR TITRE · Privé {championshipSummary.defensesByLeague.private} · GFL {championshipSummary.defensesByLeague.gfl} · UTC {championshipSummary.defensesByLeague.utc}{championshipSummary.defensesByLeague.bmf > 0 ? ` · BMF ${championshipSummary.defensesByLeague.bmf}` : ''}{championshipSummary.unattributedDefenses > 0 ? ` · archives non attribuées ${championshipSummary.unattributedDefenses}` : ''}</p> : null}
        {(stats.titleReigns ?? []).map((reign, index) => <p key={`${reign.league}-${reign.startMonth}-${index}`}>{reign.beltName} · détenteur de {getCareerCalendar(reign.startMonth).label} à {reign.endMonth !== undefined ? getCareerCalendar(reign.endMonth).label : `la retraite en ${getCareerCalendar(progress.week).label}`} · {reign.defenses} défense{reign.defenses > 1 ? 's' : ''}</p>)}
      </div>
      {progress.bmfArc ? <div className={`mma-legacy-assets mma-legacy-bmf bmf-${progress.bmfArc.status}`}>
        <span>CEINTURE SPÉCIALE UTC · BMF</span>
        <p>{progress.bmfArc.status === 'won'
            ? `BADDEST MOTHERFUCKER · Victoire en cinq rounds contre ${progress.bmfArc.opponent.name} · cashprize maximal de ${formatUsd(progress.bmfArc.cashPrizeUsd)} · immense gain de notoriété.`
          : progress.bmfArc.status === 'lost'
            ? `Défi BMF disputé contre ${progress.bmfArc.opponent.name}. Le titre spécial n’a pas été remporté et le classement UTC est resté inchangé.`
            : progress.bmfArc.status === 'declined'
              ? 'La proposition BMF réservée au badge Bad Boy a été refusée.'
              : 'L’opportunité BMF est restée inachevée.'}</p>
      </div> : null}
      <section className="mma-career-fight-card">
        <header>
          <div><span>PALMARÈS DU COMBATTANT</span><h2>La carte complète</h2></div>
          <strong>{fightHistory.length} COMBAT{fightHistory.length > 1 ? 'S' : ''} DÉTAILLÉ{fightHistory.length > 1 ? 'S' : ''}</strong>
        </header>
        {archivedFightCount > 0 ? <p className="mma-fight-archive-note">ARCHIVES ANTÉRIEURES · {archivedFightCount} combat{archivedFightCount > 1 ? 's' : ''} disputé{archivedFightCount > 1 ? 's' : ''} avant la création de l’historique détaillé.</p> : null}
        <div className="mma-career-fight-list">
          {[...fightHistory].reverse().map((fight, index) => (
            <article className={fight.won ? 'win' : 'loss'} key={fight.id}>
              <span className="mma-fight-number">#{String(fightHistory.length - index).padStart(2, '0')}</span>
              <time>{fight.dateLabel}</time>
              <div className="mma-fight-card-matchup">
                {fight.won ? <strong>{fighterName}</strong> : <s>{fighterName}</s>}
                <i>VS</i>
                {fight.won ? <s>{fight.opponent}</s> : <strong>{fight.opponent}</strong>}
              </div>
              <span className="mma-fight-result-mark">{fight.won ? 'V' : 'D'}</span>
              <div className="mma-fight-method"><strong>{fight.method}</strong><small>{fight.combatType} · {fight.league}{fight.titleFight ? ' · COMBAT POUR LE TITRE' : ''}</small></div>
            </article>
          ))}
          {fightHistory.length === 0 ? <div className="mma-empty-fight-history">Les prochains combats seront archivés ici avec leur date et leur méthode exacte.</div> : null}
        </div>
      </section>
      {(stats.assets ?? []).length > 0 ? <div className="mma-legacy-assets"><span>VIE DE STAR</span><p>{(stats.assets ?? []).join(' · ')}</p></div> : null}
      {progress.boxingCrossover ? <div className={`mma-legacy-assets mma-legacy-crossover crossover-${progress.boxingCrossover.status}`}>
        <span>CROSSOVER BOXE ANGLAISE</span>
        <p>{progress.boxingCrossover.status === 'won'
          ? `LÉGENDE VIVANTE · Victoire en douze rounds contre ${progress.boxingCrossover.opponent}, champion ${progress.boxingCrossover.division} · ${formatUsd(progress.boxingCrossover.purseUsd)}.`
          : progress.boxingCrossover.status === 'lost'
             ? `Défi mondial disputé sur douze rounds contre ${progress.boxingCrossover.opponent} · cashprize garanti de ${formatUsd(progress.boxingCrossover.purseUsd)}.`
            : progress.boxingCrossover.status === 'declined'
              ? 'Offre de crossover WBC refusée pour terminer la carrière au sommet du MMA.'
              : 'Défi de boxe interrompu par la décision de mettre fin à la carrière.'}</p>
      </div> : null}
      {progress.weightClassChallenge ? <div className={`mma-legacy-assets mma-legacy-weight weight-${progress.weightClassChallenge.status}`}>
        <span>QUÊTE DU DOUBLE TITRE UTC</span>
        <p>{progress.weightClassChallenge.status === 'won'
          ? `DIEU VIVANT · Ceinture ${progress.weightClassChallenge.fromDivisionTitle} défendue, puis ceinture ${progress.weightClassChallenge.targetDivisionTitle} conquise après le gala de boxe.`
          : progress.weightClassChallenge.status === 'lost'
            ? `Quête arrêtée en ${progress.weightClassChallenge.targetDivisionTitle} après ${progress.weightClassChallenge.fightIndex + 1} combat${progress.weightClassChallenge.fightIndex > 0 ? 's' : ''} dans la nouvelle division.`
            : progress.weightClassChallenge.status === 'declined'
              ? `Changement vers les ${progress.weightClassChallenge.targetDivisionTitle} refusé : l’héritage reste plafonné à 99.`
              : `Arc de changement vers les ${progress.weightClassChallenge.targetDivisionTitle} resté inachevé.`}</p>
      </div> : null}
      <div className="mma-legacy-assets"><span>STRUCTURE DE FIN DE CARRIÈRE</span><p>{progress.teamName ?? 'Équipe du club formateur'} · coach {progress.coachName ?? 'du club formateur'} (niveau {progress.coachTier ?? 0}/3) · base à {progress.trainingBaseCity ?? 'la ville d’origine'}</p></div>
      {progress.coachingArc && !['not-started', 'declined'].includes(progress.coachingArc.status) ? <div className="mma-legacy-assets"><span>HÉRITAGE DE COACH</span><p>{progress.coachingArc.status === 'completed' ? 'Arc de transmission accompli' : 'Mentorat commencé avant la retraite'}{progress.coachingArc.protegeName ? ` · protégé : ${progress.coachingArc.protegeName}` : ''}{progress.coachingArc.philosophy ? ` · philosophie : ${progress.coachingArc.philosophy === 'technique' ? 'exigence technique' : progress.coachingArc.philosophy === 'mental' ? 'formation mentale' : 'MMA complet'}` : ''}</p></div> : null}
      {(progress.injuryHistory ?? []).length > 0 ? <div className="mma-legacy-assets"><span>BILAN MÉDICAL</span><p>{(progress.injuryHistory ?? []).length} blessure{(progress.injuryHistory ?? []).length > 1 ? 's' : ''} significative{(progress.injuryHistory ?? []).length > 1 ? 's' : ''} gérée{(progress.injuryHistory ?? []).length > 1 ? 's' : ''} pendant la carrière · {(progress.injuryHistory ?? []).slice(-3).map((injury) => injury.name).join(' · ')}</p></div> : null}
      {(progress.personalMilestones ?? []).length > 0 ? <div className="mma-legacy-assets"><span>PARCOURS PERSONNEL</span><p>{(progress.personalMilestones ?? []).join(' · ')}</p></div> : null}
      {legacy.legendPaths.length > 0 ? <div className="mma-legacy-assets"><span>VOIES DE LÉGENDE ACCOMPLIES</span><p>{legacy.legendPaths.join(' · ')}</p></div> : null}
      <div className="mma-legacy-scale">
        <span className={legacy.score >= 70 && legacy.score < 80 ? 'active' : ''}>70+ · Combattant notable</span>
        <span className={legacy.score >= 80 && legacy.score < 90 ? 'active' : ''}>80+ · Très bon combattant</span>
        <span className={legacy.score >= 90 && legacy.score < 97 ? 'active' : ''}>90+ · Combattant légendaire</span>
        <span className={legacy.score >= 97 && legacy.score < 100 ? 'active' : ''}>97–99 · Ultime légende</span>
        <span className={legacy.score === 100 ? 'active' : ''}>100 · Dieu vivant</span>
      </div>
      <div className="mma-legacy-share-actions">
        {onArchive ? <button type="button" className="archive-primary" onClick={() => void onArchive({
          fighterName: `${identity.firstName} ${identity.lastName}`.trim(),
          nickname: progress.fighterNickname ?? null,
          countryName: background.country.title,
          retirementAge: effectiveRetirementAge,
          score: legacy.score,
          legacyTitle: legacy.title,
          record: `${wins}-${losses}`,
          professionalRecord: `${progress.record.proWins}-${progress.record.proLosses}`,
          peakLeague,
          belts: stats.belts,
          titleDefenses: stats.titleDefenses,
          fortune: finalWealth,
        })}>Terminer et archiver la carrière</button> : null}
        <button type="button" onClick={shareLegacyCard}>Partager ma carte</button>
        <button type="button" className="secondary" onClick={() => window.print()}>Imprimer · Enregistrer en PDF</button>
        <button type="button" className="secondary" onClick={onReturn}>Retour au menu sans archiver</button>
        {onArchive ? <p>Archiver clôt définitivement cette sauvegarde et libère sa place pour une nouvelle carrière.</p> : null}
        {shareStatus ? <span>{shareStatus}</span> : null}
      </div>
    </section>
  )
}

function Domain({ label, value }: { label: string; value: number }) {
  return (
    <div className="mma-domain">
      <span>{label}</span><strong style={{ color: scoreColor(value) }}>{Math.round(value)}</strong>
      <i><b style={{ width: `${value}%`, background: scoreColor(value) }} /></i>
    </div>
  )
}

const coachComparisonTraits: TraitKey[] = ['technique', 'athleticism', 'fightIq', 'wrestling', 'grappling', 'defense', 'discipline', 'composure', 'resilience', 'confidence']

function CoachOfferCard({ currentCoachName, currentCoachTier, offer, refusal, cash, onAccept, onRefuse }: {
  currentCoachName: string
  currentCoachTier: number
  offer: CampQuestionChoice
  refusal: CampQuestionChoice
  cash: number
  onAccept: () => void
  onRefuse: () => void
}) {
  const proposedTier = offer.coachTier ?? currentCoachTier
  const currentBonuses = getMmaCoachBonuses(currentCoachTier)
  const proposedBonuses = getMmaCoachBonuses(proposedTier)
  const price = Math.abs(Math.min(0, offer.money ?? 0))
  const unavailable = price > cash || cash < (offer.minimumCash ?? 0)
  const gains = coachComparisonTraits.filter((trait) => (proposedBonuses[trait] ?? 0) > (currentBonuses[trait] ?? 0))
  const losses = coachComparisonTraits.filter((trait) => (proposedBonuses[trait] ?? 0) < (currentBonuses[trait] ?? 0))

  return (
    <section className="mma-coach-offer-card">
      <header>
        <span className="mma-kicker">OFFRE DE COACH · DÉCISION SPORTIVE</span>
        <h2>{offer.coachName ?? 'Un nouveau coach'} veut prendre la direction du camp</h2>
        <p>Comparez son impact réel avec votre encadrement actuel avant de remplacer votre coach.</p>
      </header>
      <div className="mma-coach-versus">
        <article className="current">
          <small>COACH ACTUEL</small>
          <strong>{currentCoachName}</strong>
          <span>{currentCoachTier < 0 ? 'Aucun coach principal' : `Niveau ${currentCoachTier}/3`}</span>
          <p>{getMmaCoachBonusSummary(currentCoachTier)}</p>
        </article>
        <b aria-hidden="true">VS</b>
        <article className="candidate">
          <small>CANDIDAT</small>
          <strong>{offer.coachName ?? 'Coach du circuit'}</strong>
          <span>Niveau {proposedTier}/3</span>
          <p>{getMmaCoachBonusSummary(proposedTier)}</p>
        </article>
      </div>
      <div className="mma-coach-comparison" aria-label="Comparaison des bonus de progression">
        <div className="heading"><span>Attribut entraîné</span><span>Actuel</span><span>Candidat</span><span>Écart</span></div>
        {coachComparisonTraits.map((trait) => {
          const currentBonus = currentBonuses[trait] ?? 0
          const proposedBonus = proposedBonuses[trait] ?? 0
          const delta = proposedBonus - currentBonus
          return (
            <div key={trait}>
              <strong>{traitLabelsForTradeoff[trait]}</strong>
              <span>+{currentBonus}%</span>
              <span>+{proposedBonus}%</span>
              <b className={delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral'}>{delta > 0 ? `+${delta}` : delta}%</b>
            </div>
          )
        })}
      </div>
      <div className="mma-coach-balance">
        <div className="positive"><small>CE QUE VOUS GAGNEZ</small><strong>{gains.length > 0 ? gains.map((trait) => traitLabelsForTradeoff[trait]).join(' · ') : 'Aucune discipline supplémentaire'}</strong></div>
        <div className={losses.length > 0 ? 'negative' : 'neutral'}><small>CE QUE VOUS PERDEZ</small><strong>{losses.length > 0 ? losses.map((trait) => traitLabelsForTradeoff[trait]).join(' · ') : 'Aucun recul de progression'}</strong></div>
      </div>
      <div className="mma-coach-terms">
        <span><small>COÛT IMMÉDIAT</small><strong>{price > 0 ? formatMoney(price) : 'Aucun'}</strong></span>
        <span><small>PRÉPARATION</small><strong>+{offer.readiness}</strong></span>
        <span><small>FATIGUE</small><strong>+{offer.fatigue}</strong></span>
        <p>{offer.detail}</p>
      </div>
      <footer>
        <button type="button" onClick={onAccept} disabled={unavailable}>{unavailable ? `Trésorerie insuffisante · ${formatMoney(price)}` : `Accepter ${offer.coachName ?? 'le coach'}`}</button>
        <button type="button" className="secondary" onClick={onRefuse}>Refuser · {refusal.title}</button>
      </footer>
    </section>
  )
}

function BadgeTooltip({ title, description, tone = 'active' }: { title: string; description: string; tone?: 'active' | 'honorific' | 'locked' }) {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const tooltipId = useId()
  const [position, setPosition] = useState<{ left: number; top?: number; bottom?: number; width: number; placement: 'top' | 'bottom' } | null>(null)

  const updatePosition = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const viewportPadding = 12
    const width = Math.min(280, window.innerWidth - viewportPadding * 2)
    const centeredLeft = rect.left + rect.width / 2 - width / 2
    const left = Math.max(viewportPadding, Math.min(centeredLeft, window.innerWidth - width - viewportPadding))
    const placement = rect.top >= 120 ? 'top' : 'bottom'
    setPosition(placement === 'top'
      ? { left, bottom: window.innerHeight - rect.top + 8, width, placement }
      : { left, top: rect.bottom + 8, width, placement })
  }

  useEffect(() => {
    if (!position) return
    const reposition = () => updatePosition()
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => {
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', reposition, true)
    }
  }, [position !== null])

  return (
    <span
      ref={triggerRef}
      className={`mma-badge-tooltip badge-${tone}`}
      tabIndex={0}
      aria-describedby={position ? tooltipId : undefined}
      onMouseEnter={updatePosition}
      onMouseLeave={() => setPosition(null)}
      onFocus={updatePosition}
      onBlur={() => setPosition(null)}
      onKeyDown={(event) => { if (event.key === 'Escape') setPosition(null) }}
    >
      <b>{tone === 'honorific' ? '◇' : tone === 'locked' ? '◈' : '◆'} {title}</b>
      {position && typeof document !== 'undefined' ? createPortal(
        <span
          id={tooltipId}
          role="tooltip"
          className={`mma-badge-tooltip-popover placement-${position.placement}`}
          style={{ left: position.left, top: position.top, bottom: position.bottom, width: position.width }}
        >
          <strong>{title}</strong>
          <span>{description}</span>
        </span>,
        document.body,
      ) : null}
    </span>
  )
}

function FighterProfileRail({ traits, coachTier, coachName, countryId, styleId, careerBadges, personalityBadges, badgeProgress }: {
  traits: TraitScores
  coachTier: number
  coachName: string
  countryId: string
  styleId: string
  careerBadges: string[]
  personalityBadges: string[]
  badgeProgress: Record<string, number>
}) {
  const domains = getDomains(traits)
  const coachBonuses = getMmaCoachBonuses(coachTier)
  const countrySpecialization = getMmaCountrySpecialization(countryId)
  const activeCareerBadges = careerBadges.map(getMmaBadgeDefinition).filter((badge) => badge.gameplayStatus === 'active')
  const honorificCareerBadges = careerBadges.map(getMmaBadgeDefinition).filter((badge) => badge.gameplayStatus === 'honorific')
  const styleBadge = getMmaStyleBadge(styleId)
  const styleBadgeUnlocked = careerBadges.includes(styleBadge.title)
  return (
    <aside className="mma-profile-rail" aria-label="Attributs et badges du combattant">
      <header>
        <span>PROFIL DU FIGHTER</span>
        <strong>Attributs & badges</strong>
      </header>
      <div className="mma-rail-domains">
        {(Object.entries(domains) as Array<[keyof typeof domains, number]>).map(([domain, value]) => (
          <span key={domain}><small>{mmaDomainLabels[domain]}</small><strong>{value}</strong><i><b style={{ width: `${value}%` }} /></i></span>
        ))}
      </div>
      <div className="mma-attribute-list">
        {(Object.keys(traitLabelsForTradeoff) as TraitKey[]).map((trait) => (
          <div key={trait}>
            <span>{traitLabelsForTradeoff[trait]}</span>
            <strong>{Math.round(traits[trait])}</strong>
            <small>{coachBonuses[trait] ? `Progression coach +${coachBonuses[trait]}%` : 'Valeur de carrière'}</small>
          </div>
        ))}
      </div>
      <div className="mma-attribute-sources">
        <p><span>COACH</span><strong>{coachName} · {getMmaCoachBonusSummary(coachTier)}</strong></p>
        <p><span>PAYS</span><strong>{countrySpecialization ? `${countrySpecialization.label} · ${Object.entries(countrySpecialization.gains).map(([trait, gain]) => `${traitLabelsForTradeoff[trait as TraitKey]} +${gain}/entraînement`).join(' · ')}` : 'Formation généraliste · aucun bonus local spécialisé'}</strong></p>
      </div>
      <section className="mma-rail-badges">
        <small>BADGES · SURVOLEZ OU SÉLECTIONNEZ POUR LIRE</small>
        <div>
          {personalityBadges.slice(0, MAX_ACTIVE_PERSONALITY_BADGES).map((badge) => <BadgeTooltip key={`personality-${badge}`} title={badge} description={getPersonalityBadgeImpact(badge)} />)}
          {activeCareerBadges.map((badge) => <BadgeTooltip key={`career-${badge.title}`} title={badge.title} description={badge.description} />)}
          {!styleBadgeUnlocked ? <BadgeTooltip tone="locked" title={`${styleBadge.title} · ${badgeProgress[styleBadge.title] ?? 0}/${MMA_STYLE_BADGE_UNLOCK_PROGRESS}`} description={`À DÉBLOQUER · ${styleBadge.description.replace(/^ACTIF · /, '')} Encore ${Math.max(0, MMA_STYLE_BADGE_UNLOCK_PROGRESS - (badgeProgress[styleBadge.title] ?? 0))} improvisation(s) réussie(s) avant déblocage.`} /> : null}
          {personalityBadges.length === 0 && activeCareerBadges.length === 0 && styleBadgeUnlocked ? <span className="mma-no-badge">Aucun bonus actif.</span> : null}
        </div>
      </section>
      <section className="mma-rail-badges honorific">
        <small>ACCOMPLISSEMENTS</small>
        <div>{honorificCareerBadges.length > 0
          ? honorificCareerBadges.map((badge) => <BadgeTooltip key={`honorific-${badge.title}`} tone="honorific" title={badge.title} description={badge.description} />)
          : <span className="mma-no-badge">Aucun trophée honorifique.</span>}</div>
      </section>
    </aside>
  )
}

function ResourceBar({ label, value, danger = false }: { label: string; value: number; danger?: boolean }) {
  return (
    <div><span>{label}<b>{Math.round(value)}%</b></span><i><b className={danger ? 'danger' : ''} style={{ width: `${value}%` }} /></i></div>
  )
}

interface MediaPostPresentation {
  author: string
  handle: string
  avatar: string
  message: string
  context: string
  tone: 'rival' | 'news' | 'rumor' | 'broadcast'
}

function getMediaHandle(name: string) {
  const normalized = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '').toLowerCase()
  return `@${normalized.slice(0, 20) || 'fightfeed'}`
}

function getMediaAvatar(name: string) {
  return name.split(/\s+/).filter(Boolean).map((part) => part.replace(/[^\p{L}\p{N}]/gu, '')[0]).filter(Boolean).join('').slice(0, 2).toUpperCase() || 'FF'
}

function getQuestionMediaFormat(question: CampQuestion): MmaMediaFormat {
  if (question.mediaFormat) return question.mediaFormat
  const subject = `${question.title} ${question.prompt}`.toLocaleLowerCase('fr')
  if (/documentaire|tournage|plateforme/.test(subject)) return 'documentary'
  if (/vidéo amateur|video amateur|filmée? au téléphone|filmé au téléphone/.test(subject)) return /bad buzz|polémique|sortie? de son contexte/.test(subject) ? 'amateur-bad-buzz' : 'amateur-buzz'
  if (/podcast|youtube|chaîne vidéo|chaine video/.test(subject)) return 'youtube'
  if (/conférence|conference|media day|pesée|pesee/.test(subject)) return 'press-conference'
  if (/plateau|télévision|television|matinale|émission|emission|chaîne|chaine/.test(subject)) return 'television'
  return 'social'
}

function MediaFormatStage({ question, opponentName, fighterName, followerCount }: { question: CampQuestion; opponentName: string; fighterName: string; followerCount: number }) {
  const format = getQuestionMediaFormat(question)
  if (format === 'social') return <MediaEventPost question={question} opponentName={opponentName} fighterName={fighterName} seed={question.title.length * 97} followerCount={followerCount} />

  if (format === 'television') return (
    <section className="mma-media-format-stage format-television" aria-label="Passage télévisé en direct">
      <header><strong>FIGHT NIGHT <i>LIVE</i></strong><span>● EN DIRECT</span></header>
      <div className="mma-tv-studio">
        <span className="mma-tv-host" aria-hidden="true">TV</span>
        <div><small>LE GRAND ENTRETIEN</small><h3>{question.title}</h3><p>« {question.prompt} »</p></div>
      </div>
      <footer><b>{fighterName.toUpperCase()}</b><span>INVITÉ · STAR DU MMA</span><small>{formatFollowerCount(followerCount)} abonnés suivent la séquence</small></footer>
    </section>
  )

  if (format === 'press-conference') return (
    <section className="mma-media-format-stage format-press" aria-label="Conférence de presse">
      <div className="mma-press-backdrop" aria-hidden="true"><span>UTC</span><span>FIGHT WEEK</span><span>UTC</span><span>FIGHT WEEK</span></div>
      <header><span>CONFÉRENCE DE PRESSE · EN DIRECT</span><b>REC ●</b></header>
      <div className="mma-press-stage">
        <div className="mma-press-mics" aria-hidden="true"><i /><i /><i /></div>
        <h3>{question.title}</h3><p>{question.prompt}</p>
      </div>
      <footer><strong>{fighterName}</strong><span>Face à la presse · {opponentName} dans la salle</span></footer>
    </section>
  )

  if (format === 'youtube') return (
    <section className="mma-media-format-stage format-youtube" aria-label="Podcast vidéo sur YouTube">
      <div className="mma-youtube-player">
        <header><span>● REC</span><b>2:04:18</b></header>
        <div><i aria-hidden="true">▶</i><span>FIGHT TALK</span><strong>{fighterName}</strong><small>SANS FILTRE</small></div>
        <footer><i><b /></i><span>01:16:42 / 02:04:18</span><b>HD</b></footer>
      </div>
      <div className="mma-youtube-meta"><span>FT</span><div><h3>{question.title}</h3><p>{question.prompt}</p><small>{formatFollowerCount(Math.max(12_000, followerCount * 2))} vues · Première aujourd’hui</small></div></div>
    </section>
  )

  if (format === 'documentary') return (
    <section className="mma-media-format-stage format-documentary" aria-label="Tournage documentaire">
      <header><span>ORIGINAL DOCUMENTARY</span><b>REC ●</b></header>
      <div><small>DANS L’OMBRE DE LA CAGE</small><h3>{fighterName}</h3><p>{question.prompt}</p></div>
      <footer><span>ACCÈS EXCLUSIF · CAMP · VESTIAIRE · ENTOURAGE</span><b>ÉPISODE 01</b></footer>
    </section>
  )

  const badBuzz = format === 'amateur-bad-buzz'
  return (
    <section className={`mma-media-format-stage format-amateur ${badBuzz ? 'is-bad-buzz' : 'is-positive-buzz'}`} aria-label={badBuzz ? 'Vidéo amateur provoquant un bad buzz' : 'Vidéo amateur devenue virale'}>
      <div className="mma-amateur-phone">
        <header><span>9:41</span><b>● ● ●</b></header>
        <div className="mma-amateur-video"><span aria-hidden="true">▶</span><i>VIDÉO AMATEUR</i><small>Image tremblante · son original</small></div>
        <footer><span>♡</span><span>◌</span><span>↗</span></footer>
      </div>
      <div className="mma-amateur-copy"><span>{badBuzz ? 'BAD BUZZ · LE CLIP DIVISE' : 'BUZZ · LA SÉQUENCE TOUCHE LE PUBLIC'}</span><h3>{question.title}</h3><p>{question.prompt}</p><small>{formatFollowerCount(Math.max(8_500, followerCount))} vues en moins d’une heure</small></div>
    </section>
  )
}

function getMediaPostPresentation(question: CampQuestion, opponentName: string, fighterName: string): MediaPostPresentation {
  const subject = `${question.title} ${question.prompt}`.toLocaleLowerCase('fr')
  const fighterLastName = fighterName.split(' ').at(-1) ?? fighterName

  if (/rival|adversaire|provo|défi|conférence de presse/.test(subject)) {
    return {
      author: opponentName,
      handle: getMediaHandle(opponentName),
      avatar: getMediaAvatar(opponentName),
      message: `« ${fighterLastName} choisit ses adversaires et protège sa place. Moi, je suis prêt maintenant. Qu’il signe le combat ou qu’il arrête de parler. »`,
      context: `LA DIVISION RÉAGIT · ${opponentName.toUpperCase()} VOUS INTERPELLE`,
      tone: 'rival',
    }
  }

  if (/retraite|rumeur/.test(subject)) {
    return {
      author: 'Fight Feed Alertes',
      handle: '@fightfeedalertes',
      avatar: 'FF',
      message: `RUMEUR — L’entourage de ${fighterName} évoquerait une possible retraite après le prochain combat. Le camp n’a encore rien confirmé.`,
      context: 'SUJET TENDANCE · VOTRE AVENIR DEVIENT PUBLIC',
      tone: 'rumor',
    }
  }

  if (/podcast|émission|plateau|portrait|interview|chaîne|média local/.test(subject)) {
    return {
      author: 'Fight Feed Studio',
      handle: '@fightfeedstudio',
      avatar: 'FS',
      message: `${fighterName} sera notre invité. Parcours, argent, rivalités et coulisses du camp : aucune question ne sera écartée.`,
      context: 'ANNONCE MÉDIA · VOTRE IMAGE SORT DE LA CAGE',
      tone: 'broadcast',
    }
  }

  return {
    author: 'Fight Feed MMA',
    handle: '@fightfeedmma',
    avatar: 'FF',
    message: `${question.title} — ${fighterName} doit maintenant reprendre le contrôle du récit. Sa prochaine déclaration sera scrutée par toute la communauté MMA.`,
    context: 'FIL D’ACTUALITÉ · LA PRESSION MÉDIATIQUE MONTE',
    tone: question.title.toLocaleLowerCase('fr').includes('défaite') ? 'news' : 'broadcast',
  }
}

function MediaEventPost({ question, opponentName, fighterName, seed, followerCount }: {
  question: CampQuestion
  opponentName: string
  fighterName: string
  seed: number
  followerCount: number
}) {
  const post = getMediaPostPresentation(question, opponentName, fighterName)
  const replies = Math.max(18, seededIndex(seed, 701, 780) + Math.round(followerCount * .00018))
  const reposts = Math.max(34, seededIndex(seed, 709, 2_400) + Math.round(followerCount * .0007))
  const likes = Math.max(120, seededIndex(seed, 719, 9_800) + Math.round(followerCount * .003))
  const views = Math.max(likes * 12, Math.round(followerCount * (1.2 + seededIndex(seed, 727, 90) / 100)))

  return (
    <section className={`mma-media-event-post post-${post.tone}`} aria-label={`Publication de ${post.author}`}>
      <div className="mma-media-network"><span>FIGHT</span><b>FEED</b><small>EN DIRECT</small></div>
      <article>
        <header>
          <span className="mma-media-avatar" aria-hidden="true">{post.avatar}</span>
          <div><strong>{post.author} <i aria-label="Compte vérifié">✓</i></strong><small>{post.handle} · maintenant</small></div>
          <b aria-hidden="true">•••</b>
        </header>
        <p>{post.message}</p>
        <footer aria-label="Engagement de la publication">
          <span>↩ <b>{formatFollowerCount(replies)}</b></span>
          <span>↻ <b>{formatFollowerCount(reposts)}</b></span>
          <span>♡ <b>{formatFollowerCount(likes)}</b></span>
          <span>◉ <b>{formatFollowerCount(views)}</b></span>
        </footer>
      </article>
      <div className="mma-media-context"><i /><span>{post.context}</span></div>
    </section>
  )
}

function MediaFanPoll({ fighterName, opponentName, winChance, seed }: { fighterName: string; opponentName: string; winChance: number; seed: number }) {
  const publicShift = seededIndex(seed, 809, 17) - 8
  const fighterVote = clamp(Math.round(winChance + publicShift), 18, 82)
  const votes = 1_200 + seededIndex(seed, 811, 48_000)
  return (
    <section className="mma-media-poll" aria-label="Sondage des supporters">
      <header><span>FIGHT FEED · SONDAGE</span><small>{formatFollowerCount(votes)} votes · clôture avant le combat</small></header>
      <h3>Qui remportera le prochain combat ?</h3>
      <div className="mma-media-poll-option favorite"><span>{fighterName}</span><strong>{fighterVote}%</strong><i><b style={{ width: `${fighterVote}%` }} /></i></div>
      <div className="mma-media-poll-option"><span>{opponentName}</span><strong>{100 - fighterVote}%</strong><i><b style={{ width: `${100 - fighterVote}%` }} /></i></div>
      <p>Le vote mesure l’opinion du public, pas l’estimation tactique du staff.</p>
    </section>
  )
}

function MediaBreakingNotification({ fighterName, opponentName, label = 'ALERTE COMBAT' }: { fighterName: string; opponentName: string; label?: string }) {
  return (
    <aside className="mma-media-breaking" role="note">
      <span className="mma-media-breaking-icon" aria-hidden="true">FF</span>
      <div><small>FIGHT FEED NEWS · À L’INSTANT</small><strong>{label}</strong><p>{fighterName} et {opponentName} font basculer l’actualité MMA. Les rédactions suivent désormais chaque déclaration.</p></div>
      <time>maintenant</time>
    </aside>
  )
}

function MediaSponsorPost({ fighterName, won = true, controversy = 0, amount = 0 }: { fighterName: string; won?: boolean; controversy?: number; amount?: number }) {
  const distancing = controversy >= 55
  return (
    <article className={`mma-media-sponsor ${distancing ? 'is-crisis' : ''}`}>
      <header><span>AF</span><div><strong>APEX FUEL <i>✓</i></strong><small>Partenaire officiel · Publication sponsorisée</small></div><b>PARTENARIAT</b></header>
      <p>{distancing
        ? `Apex Fuel prend acte de la polémique autour de ${fighterName}. La campagne est suspendue dans l’attente d’éclaircissements.`
        : won
          ? `${fighterName} ne recule jamais. Une performance construite dans le silence, livrée sous les projecteurs. #BuiltForTheFight`
          : `${fighterName} reviendra. Le résultat change une soirée, jamais le travail accompli. #StillStanding`}</p>
      <footer><span>{amount > 0 ? `${formatMoney(amount)} de droits d’image` : distancing ? 'Contrat sous surveillance' : 'Campagne mondiale active'}</span><b>APEXFUEL.COM</b></footer>
    </article>
  )
}

function MediaLeakCard({ fighterName, opponentName, controversy = 0 }: { fighterName: string; opponentName: string; controversy?: number }) {
  const serious = controversy >= 55
  return (
    <figure className={`mma-media-leak ${serious ? 'is-serious' : ''}`}>
      <div className="mma-media-leak-shot">
        <header><span>FIGHT ROOM</span><small>CAPTURE PARTAGÉE · SOURCE NON CONFIRMÉE</small></header>
        <p>« {serious
          ? `Le sponsor principal de ${fighterName} envisagerait une clause de sortie après les dernières déclarations.`
          : `Le camp de ${opponentName} pense avoir identifié une faille dans la préparation de ${fighterName}.`} »</p>
        <footer><span>12:47</span><i>Transféré</i></footer>
      </div>
      <figcaption><b>RUMEUR</b><span>La capture circule, mais Fight Feed n’a pas pu vérifier son origine.</span></figcaption>
    </figure>
  )
}

function MediaReactionGrid({ fighterName, opponentName, result }: { fighterName: string; opponentName: string; result: FightResult }) {
  const decision = /décision|points/i.test(result.method)
  const finish = /KO|TKO|soumission|limite/i.test(result.method)
  const shortName = fighterName.split(' ').at(-1) ?? fighterName
  const reactions = result.won
    ? [
        { source: '@CageCulture', mark: finish ? '💥' : '📈', text: finish ? `${shortName} vient de casser Internet.` : `${shortName} a gagné le combat des nerfs.` },
        { source: '@MMADataLab', mark: '◫', text: decision ? `Décision logique ou vol manifeste ? Le débat est lancé.` : `La séquence finale tourne déjà en boucle.` },
        { source: '@CornerMeme', mark: '☕', text: `${opponentName} demain matin en regardant les ralentis…` },
      ]
    : [
        { source: '@CageCulture', mark: '😶', text: `La salle s’est figée. ${shortName} doit maintenant répondre.` },
        { source: '@MMADataLab', mark: '◫', text: decision ? `Les cartes des juges vont faire parler toute la nuit.` : `Le scénario que personne n’avait anticipé.` },
        { source: '@CornerMeme', mark: '🔁', text: `Le bouton « revanche immédiate » vient de devenir tendance.` },
      ]
  return (
    <section className="mma-media-reactions" aria-label="Réactions des réseaux sociaux">
      <header><span>LA COMMUNAUTÉ RÉAGIT</span><small>Tendances · extraits du fil public</small></header>
      <div>{reactions.map((reaction) => <article key={reaction.source}><b aria-hidden="true">{reaction.mark}</b><p>{reaction.text}</p><small>{reaction.source} · il y a 2 min</small></article>)}</div>
    </section>
  )
}

function MediaAudiencePulse({ format, fighterName }: { format: MmaMediaFormat; fighterName: string }) {
  const shortName = fighterName.split(' ').at(-1) ?? fighterName
  const label = format === 'youtube' ? 'CHAT DU PODCAST' : format === 'amateur-bad-buzz' ? 'LE CLIP DIVISE LES RÉSEAUX' : format === 'amateur-buzz' ? 'LA VIDÉO PREND DE L’AMPLEUR' : 'RÉACTIONS EN DIRECT'
  const comments = format === 'youtube'
    ? [`Enfin un format long avec ${shortName}.`, 'On veut les vraies histoires du vestiaire.', 'Le premier extrait va tourner partout.']
    : format === 'amateur-bad-buzz'
      ? ['Il manque clairement le début de la vidéo.', 'Un champion doit mieux gérer ce genre de moment.', 'La réponse du camp est attendue maintenant.']
      : [`Cette séquence montre une autre facette de ${shortName}.`, 'Enfin une vidéo qui ne ressemble pas à une publicité.', 'Le club entier va profiter de ce buzz.']
  return (
    <section className={`mma-media-audience-pulse pulse-${format}`}>
      <header><span>{label}</span><small>Actualisation en direct</small></header>
      <div>{comments.map((comment, index) => <p key={comment}><b>@{['CageCulture', 'FightTalk', 'CornerFR'][index]}</b><span>{comment}</span><i>{12 + index * 9} s</i></p>)}</div>
    </section>
  )
}

function MediaStoryInsert({ question, opponentName, fighterName, winChance, seed }: { question: CampQuestion; opponentName: string; fighterName: string; winChance: number; seed: number }) {
  const subject = `${question.title} ${question.prompt}`.toLocaleLowerCase('fr')
  const format = getQuestionMediaFormat(question)
  if (format === 'youtube' || format === 'amateur-buzz' || format === 'amateur-bad-buzz') return <MediaAudiencePulse format={format} fighterName={fighterName} />
  if (format === 'television') return <MediaBreakingNotification fighterName={fighterName} opponentName={opponentName} label="PASSAGE TV EN DIRECT" />
  if (format === 'documentary') return <MediaBreakingNotification fighterName={fighterName} opponentName={opponentName} label="TOURNAGE EXCLUSIF ANNONCÉ" />
  if (format === 'press-conference') return <MediaFanPoll fighterName={fighterName} opponentName={opponentName} winChance={winChance} seed={seed} />
  if (/rival|adversaire|provo|défi|combat/.test(subject)) return <MediaFanPoll fighterName={fighterName} opponentName={opponentName} winChance={winChance} seed={seed} />
  if (/sponsor|marque|partenariat|campagne/.test(subject)) return <MediaSponsorPost fighterName={fighterName} />
  if (/rumeur|fuite|retraite|capture/.test(subject)) return <MediaLeakCard fighterName={fighterName} opponentName={opponentName} />
  return <MediaBreakingNotification fighterName={fighterName} opponentName={opponentName} label="NOUVELLE SÉQUENCE MÉDIATIQUE" />
}

function MediaReplyThread({ question, fighterName, cash, disabled, onChoose }: { question: CampQuestion; fighterName: string; cash: number; disabled: boolean; onChoose: (choice: CampQuestionChoice) => void }) {
  const format = getQuestionMediaFormat(question)
  const actionLabel: Record<MmaMediaFormat, string> = {
    social: 'RÉPONDRE EN TANT QUE',
    television: 'CHOISIR VOTRE PRISE DE PAROLE',
    'press-conference': 'RÉPONDRE FACE AUX MICROS',
    youtube: 'CHOISIR LE TON DU PODCAST',
    'amateur-buzz': 'RÉAGIR À LA VIDÉO EN TANT QUE',
    'amateur-bad-buzz': 'GÉRER LA CRISE EN TANT QUE',
    documentary: 'FIXER LES LIMITES DU TOURNAGE',
  }
  const buttonLabel = format === 'social' ? 'Publier cette réponse →' : format === 'documentary' ? 'Valider cet accès →' : format.startsWith('amateur') ? 'Choisir cette réaction →' : 'Donner cette réponse →'
  return (
    <section className={`mma-media-reply-thread reply-${format}`}>
      <header><span className="mma-media-avatar">{getMediaAvatar(fighterName)}</span><div><small>{actionLabel[format]}</small><strong>{fighterName} <i>✓</i></strong></div></header>
      <p>{question.prompt}</p>
      <div className="mma-media-reply-options">
        {question.choices.map((choice) => {
          const unavailable = ((choice.money ?? 0) < 0 && cash < Math.abs(choice.money ?? 0)) || cash < (choice.minimumCash ?? 0)
          const choiceTone = getChoiceTone(choice, question.choices)
          return (
            <button type="button" className={`choice-tone-${choiceTone.tone}`} key={choice.id} onClick={() => onChoose(choice)} disabled={unavailable || disabled}>
              <span className="mma-reply-line" aria-hidden="true" />
              <i>{choiceTone.label}</i><strong>{choice.title}</strong><small>{buttonLabel}</small>
              {unavailable ? <em>Trésorerie insuffisante</em> : null}
            </button>
          )
        })}
      </div>
      <footer>Chaque réponse modifie réellement votre image, votre relation avec le staff et parfois le prochain combat.</footer>
    </section>
  )
}

function FightScreen({ fight, identity, nickname, domains, styleId, badges, onPlan }: { fight: ActiveFight; identity: FighterIdentity; nickname?: string | null; domains: ReturnType<typeof getDomains>; styleId: string; badges: string[]; onPlan: (choice: RoundChoice) => void }) {
  const badgeName = getStyleBadge(styleId)
  const scenarios = getRoundScenarios(styleId, fight, domains, badges.includes(badgeName))
  const lastRound = fight.rounds.at(-1)
  const format = fight.format ?? (fight.totalRounds === 1 ? 'condensed' : fight.totalRounds === 5 ? 'title' : 'major')
  const condensed = format === 'condensed'
  return (
    <section className="mma-fight-screen">
      <div className="mma-fight-title">
        <span>{fight.specialCareerFight === 'street-origin' || fight.specialCareerFight === 'street-return' ? 'COMBAT DE RUE · HORS PALMARÈS' : fight.specialCareerFight === 'street-audition' ? 'AUDITION DANS UNE VRAIE CAGE' : fight.specialChampionship === 'bmf' ? 'COMBAT POUR LA CEINTURE BMF' : format === 'title' ? 'COMBAT POUR LA CEINTURE' : format === 'major' ? 'COMBAT MAJEUR' : 'COMBAT CONDENSÉ'}</span>
        <h1>{condensed ? 'UNE DÉCISION POUR TOUT LE COMBAT' : `ROUND ${fight.round} / ${fight.totalRounds}`}</h1>
        <p>{condensed ? fight.specialCareerFight ? 'Un seul choix décide de cet affrontement sans arbitre officiel' : 'Les trois rounds réglementaires seront résolus à partir de ce plan global' : 'Chaque round demande un nouveau choix tactique'} · {fight.specialCareerFight === 'street-origin' ? 'fort gain de notoriété · aucun résultat officiel' : fight.specialCareerFight === 'street-audition' ? 'un contrat professionnel peut suivre' : fight.specialCareerFight === 'street-return' ? `${formatMoney(fight.streetCashPrize ?? 0)} de cashprize · contrat en danger` : fight.specialChampionship === 'bmf' ? `${formatUsd((fight.specialCashPrizeUsd ?? bmfCashPrizeUsd) / 2)} garantis + prime identique en cas de victoire` : `${formatGuaranteedFightPay(fight.purse)} + prime équivalente en cas de victoire`}</p>
      </div>
      <div className="mma-matchup">
        <div><small>VOTRE COMBATTANT</small><strong>{formatFighterName(identity.firstName, identity.lastName, nickname)}</strong><span>Énergie {Math.round(fight.playerEnergy)}%</span></div>
        <b>VS</b>
        <div><small>{fight.archetype.toUpperCase()} · {fight.opponentRecord ?? 'Palmarès inconnu'}</small><strong>{fight.opponent}</strong><span>Énergie {Math.round(fight.opponentEnergy)}%</span></div>
      </div>
      {(fight.opponentCut || (fight.opponentLegDamage ?? 0) > 0 || (fight.opponentBodyDamage ?? 0) > 0) ? <div className="mma-fight-damage-state">
        <small>ÉTAT DE L’ADVERSAIRE</small>
        {fight.opponentCut ? <span>Arcade ouverte · arrêt médical possible si elle est ciblée</span> : null}
        {(fight.opponentLegDamage ?? 0) > 0 ? <span>Jambe avant entamée · mobilité réduite niveau {fight.opponentLegDamage}</span> : null}
        {(fight.opponentBodyDamage ?? 0) > 0 ? <span>Corps travaillé · cardio sous pression niveau {fight.opponentBodyDamage}</span> : null}
      </div> : null}
      <div className="mma-corner-read">
        <small>LECTURE DU COIN</small>
        <p>{getOpponentScoutHint(fight.archetype)}</p>
        {fight.archetype === 'Lutteur' ? <span>Camp anti-lutte · défense {Math.round(fight.tacticalPreparation?.takedownDefense ?? 0)}/6 · low kicks {Math.round(fight.tacticalPreparation?.lowKickGameplan ?? 0)}/6</span> : null}
        {fight.tacticalPreparation?.nemesis && getNemesisPlanBonus(fight.tacticalPreparation.nemesis, fight.opponent, fight.tacticalPreparation.nemesis.plan).score > 0 ? (
          <span>CAMP ANTI-NÉMÉSIS · {fight.tacticalPreparation.nemesis.destination} · bonus maximal avec le plan {fightPlanLabels[fight.tacticalPreparation.nemesis.plan]} (+{fight.tacticalPreparation.nemesis.scoreBonus} et +{Math.round(fight.tacticalPreparation.nemesis.finishChanceBonus * 100)} pts de finition)</span>
        ) : null}
        {(fight.eliteCompleteness ?? 0) >= .7 ? <span>ADVERSAIRE TRÈS COMPLET · les avantages tactiques sont réduits et l’incertitude augmente.</span> : null}
      </div>
      {fight.rounds.length > 0 ? (
        <>
          <div className="mma-round-history">{fight.rounds.map((round) => <span className={round.won ? 'won' : 'lost'} key={round.round}>R{round.round} · {round.won ? 'Gagné' : 'Perdu'}</span>)}</div>
          {lastRound ? <div key={lastRound.round} className="mma-last-round"><p>{lastRound.text}</p>{lastRound.event ? <strong>{lastRound.event}</strong> : null}{lastRound.badgeNote ? <small>{lastRound.badgeNote}</small> : null}</div> : null}
        </>
      ) : null}
      <div className="mma-round-question">
        <span className="mma-kicker">{condensed ? 'PLAN GLOBAL DU COMBAT' : `PLAN DU ROUND ${fight.round}`}</span>
        <h2>{condensed ? 'Quelle consigne doit guider les trois rounds ?' : 'Quelle stratégie imposez-vous ?'}</h2>
      </div>
      <div className="mma-round-choices">
        {scenarios.map((scenario) => <FightChoice key={scenario.id} cue={scenario.cue} title={scenario.title} detail={scenario.detail} onClick={() => onPlan(scenario.id)} />)}
      </div>
    </section>
  )
}

function FightChoice({ cue, title, detail, onClick }: { cue: string; title: string; detail: string; onClick: () => void }) {
  return <button type="button" onClick={onClick}><span>{cue}</span><strong>{title}</strong><p>{detail}</p><small>Analyser puis choisir →</small></button>
}

function NightclubFightScreen({ identity, fight, onChoose }: { identity: FighterIdentity; fight: NightclubFight; onChoose: (choice: NightclubChoice) => void }) {
  const lastRound = fight.rounds.at(-1)
  const choices: Array<{ id: NightclubChoice; cue: string; title: string; detail: string }> = [
    { id: 'control', cue: 'GARDER LE CONTRÔLE', title: 'Le cadrer sans perdre votre calme', detail: 'Utiliser votre placement et votre expérience pour maîtriser l’altercation.' },
    { id: 'pressure', cue: 'IMPOSER LA PRESSION', title: 'Avancer et le faire reculer', detail: 'Faire sentir immédiatement la différence physique, au risque d’alimenter la vidéo.' },
    { id: 'finish', cue: 'CHERCHER LE KO', title: fight.round === 3 ? 'Placer le crochet final' : 'Préparer une fin spectaculaire', detail: 'Le combat est gagné d’avance, mais la manière définira l’image publique qui restera.' },
  ]
  return (
    <section className="mma-fight-screen mma-nightclub-fight">
      <div className="mma-fight-title"><span>ALTERCATION PRIVÉE · COMBAT FICTIF</span><h1>ROUND {fight.round} / 3</h1><p>Aucun salaire, aucun arbitre, aucune défaite possible · seules les conséquences médiatiques sont réelles.</p></div>
      <div className="mma-matchup"><div><small>CHAMPION MMA</small><strong>{identity.firstName} {identity.lastName}</strong><span>Contrôle total</span></div><b>VS</b><div><small>PROVOCATEUR · 0-0</small><strong>L’inconnu de la soirée</strong><span>Niveau très inférieur</span></div></div>
      {lastRound ? <div key={lastRound.round} className="mma-last-round"><p>{lastRound.text}</p></div> : null}
      <div className="mma-round-question"><span className="mma-kicker">LA SALLE VOUS REGARDE</span><h2>Comment gérez-vous ce round ?</h2></div>
      <div className="mma-round-choices">{choices.map((choice) => <FightChoice key={choice.id} cue={choice.cue} title={choice.title} detail={choice.detail} onClick={() => onChoose(choice.id)} />)}</div>
    </section>
  )
}

function NightclubFightResult({ identity, fight, onContinue }: { identity: FighterIdentity; fight: NightclubFight; onContinue: () => void }) {
  return (
    <section className="mma-result-screen victory mma-nightclub-result">
      <span className="mma-kicker">LA VIDÉO FAIT LE TOUR DES RÉSEAUX</span><h1>KO EN SOIRÉE</h1>
      <h2>{identity.firstName} {identity.lastName} impose la différence de niveau</h2><strong>Crochet final · Round 3</strong>
      {fight.badgeUnlocked ? <div className="mma-promotion"><small>BADGE DE PERSONNALITÉ DÉBLOQUÉ</small><strong>◆ BAD BOY</strong></div> : null}
      <div className="mma-result-rounds">{fight.rounds.map((round) => <div key={round.round}><span>ROUND {round.round} · GAGNÉ</span><p>{round.text}</p></div>)}</div>
      <p>Notoriété en hausse, mais controverse, confiance du staff et intérêt de certains sponsors sont désormais affectés.</p>
      <button type="button" onClick={onContinue}>Assumer les conséquences</button>
    </section>
  )
}

function ResultScreen({ identity, nickname, result, rounds, format, onContinue }: { identity: FighterIdentity; nickname?: string | null; result: FightResult; rounds: RoundResult[]; format: FightFormat; onContinue: () => void }) {
  if (result.championshipWon) return <ChampionshipVictoryScreen identity={identity} nickname={nickname} result={result} rounds={rounds} onContinue={onContinue} />
  return (
    <section className={`mma-result-screen ${result.won ? 'victory' : 'defeat'}`} style={result.won ? { '--result-scene': `url(${internationalBelt})` } as CSSProperties : undefined}>
      {result.won ? <div className="mma-victory-atmosphere" aria-hidden="true"><i /><i /><i /></div> : null}
      <span className="mma-kicker">{result.specialCareerFight === 'street-origin' || result.specialCareerFight === 'street-return' ? 'RÉSULTAT CLANDESTIN · HORS PALMARÈS' : result.specialCareerFight === 'street-audition' ? 'RÉSULTAT DE L’AUDITION' : 'RÉSULTAT OFFICIEL'}</span>
      <h1>{result.won ? 'VICTOIRE' : 'DÉFAITE'}</h1>
      <h2>contre {result.opponent}</h2>
      <strong>{result.method}</strong>
      {result.won ? <div className="mma-victory-wordmark"><small>UNE NUIT DE PLUS GRAVÉE DANS LA CARRIÈRE</small><strong>LE TRAVAIL PAIE.</strong></div> : null}
      <div className="mma-purse-earned">
        <small>{(result.guaranteedPurse ?? result.purseEarned) >= cashPrizeThreshold ? 'REVENUS DU COMBAT · CASHPRIZE' : 'REVENUS DU COMBAT · SALAIRE'}</small>
        <strong>{formatMoney(result.purseEarned)}</strong>
        {result.guaranteedPurse !== undefined ? (
          <div className="mma-payout-breakdown">
            <span><small>{getGuaranteedFightPayLabel(result.guaranteedPurse).toUpperCase()}</small><b>{formatMoney(result.guaranteedPurse)}</b></span>
            {(result.winBonus ?? 0) > 0 ? <span><small>PRIME DE VICTOIRE</small><b>+ {formatMoney(result.winBonus ?? 0)}</b></span> : null}
            {(result.performanceBonus ?? 0) > 0 ? <span><small>PERFORMANCE</small><b>+ {formatMoney(result.performanceBonus ?? 0)}</b></span> : null}
            {(result.titleBonus ?? 0) > 0 ? <span><small>PRIME DE TITRE</small><b>+ {formatMoney(result.titleBonus ?? 0)}</b></span> : null}
            {(result.sponsorEarned ?? 0) > 0 ? <span><small>SPONSORS</small><b>+ {formatMoney(result.sponsorEarned ?? 0)}</b></span> : null}
          </div>
        ) : null}
      </div>
      {(result.followersGained ?? 0) > 0 ? <div className="mma-promotion"><small>AUDIENCE EN HAUSSE</small><strong>+{formatFollowerCount(result.followersGained ?? 0)} abonnés</strong></div> : null}
      {(result.followersGained ?? 0) < 0 ? <div className="mma-promotion"><small>AUDIENCE EN BAISSE</small><strong>−{formatFollowerCount(Math.abs(result.followersGained ?? 0))} abonnés</strong></div> : null}
      {result.contractConsequence ? <div className="mma-promotion"><small>CONSÉQUENCE CONTRACTUELLE</small><strong>{result.contractConsequence}</strong></div> : null}
      <div className="mma-result-rounds">
        {rounds.map((round) => <div key={round.round}><span>{format === 'condensed' ? 'DÉCISION GLOBALE' : `ROUND ${round.round}`} · {round.won ? 'GAGNÉ' : 'PERDU'}</span><p>{round.text}</p>{round.event ? <strong>{round.event}</strong> : null}{round.badgeNote ? <small>{round.badgeNote}</small> : null}</div>)}
      </div>
      {result.promotion ? <div className="mma-promotion"><small>NOUVELLE ÉTAPE DÉBLOQUÉE</small><strong>{result.promotion}</strong></div> : null}
      <button type="button" onClick={onContinue}>Retourner au gym</button>
    </section>
  )
}

function ChampionshipVictoryScreen({ identity, nickname, result, rounds, onContinue }: { identity: FighterIdentity; nickname?: string | null; result: FightResult; rounds: RoundResult[]; onContinue: () => void }) {
  const isBmf = result.specialChampionshipWon === 'bmf'
  const isUtc = Boolean(result.championshipWon && /\bUTC\b/i.test(result.championshipWon))
  return (
    <section className={`mma-champion-screen${isBmf ? ' mma-bmf-champion' : ''}`} style={{ '--champion-scene': `url(${isBmf ? bmfVictoryMiami : isUtc ? utcVictory : internationalBelt})` } as CSSProperties}>
      <div className="mma-champion-confetti" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <div className="mma-champion-rays" aria-hidden="true" />
      <span className="mma-champion-kicker">{isBmf ? 'BADDEST ON THE PLANET' : 'AND NEW'}</span>
      <div className="mma-belt-visual" aria-label="Ceinture de champion"><i /><strong>{isBmf ? 'BMF' : 'CHAMPION'}</strong><i /></div>
      <p>{isBmf ? 'TITRE SPÉCIAL UTC' : 'NOUVEAU CHAMPION MMA'}</p>
      <h1>{formatFighterName(identity.firstName, identity.lastName, nickname)}</h1>
      <h2>{result.championshipWon}</h2>
      {isBmf ? <div className="mma-champion-era"><small>TITRE SPÉCIAL DÉBLOQUÉ</small><strong>BADDEST MOTHERFUCKER</strong></div> : null}
      <div className="mma-champion-result">
        <span>VICTOIRE CONTRE {result.opponent.toUpperCase()}</span>
        <strong>{result.method}</strong>
        <small>{isBmf ? `Cashprize maximal · ${formatUsd(result.specialCashPrizeUsd ?? bmfCashPrizeUsd)} · revenu total avec sponsors : ` : 'Revenu total · '}{formatMoney(result.purseEarned)}</small>
        {result.guaranteedPurse !== undefined ? <small>Organisation {formatMoney((result.guaranteedPurse ?? 0) + (result.winBonus ?? 0) + (result.performanceBonus ?? 0) + (result.titleBonus ?? 0))} · sponsors {formatMoney(result.sponsorEarned ?? 0)}</small> : null}
      </div>
      {(result.followersGained ?? 0) > 0 ? <div className="mma-champion-era"><small>AUDIENCE EN HAUSSE</small><strong>+{formatFollowerCount(result.followersGained ?? 0)} abonnés</strong></div> : null}
      <div className="mma-champion-rounds">
        {rounds.map((round) => <span className={round.won ? 'won' : 'lost'} key={round.round}>R{round.round} · {round.won ? 'GAGNÉ' : 'PERDU'}</span>)}
      </div>
      {(result.championshipLegacyEvents ?? []).length > 0 ? (
        <div className="mma-champion-legacy-events" aria-label="Hommages au nouveau champion">
          <small>VOTRE VICTOIRE MARQUE L’HISTOIRE</small>
          {result.championshipLegacyEvents?.map((event) => <strong key={event}>{event}</strong>)}
        </div>
      ) : null}
      {result.promotion ? <div className="mma-champion-era"><small>UNE NOUVELLE ÈRE COMMENCE</small><strong>{result.promotion}</strong></div> : null}
      <button type="button" onClick={onContinue}>Entrer dans l’ère du champion</button>
    </section>
  )
}

export function BmfVictoryPreview() {
  const previewIdentity = { firstName: 'Jordan', lastName: 'Mercier', city: 'Paris' } as FighterIdentity
  const previewResult: FightResult = {
    won: true,
    method: 'KO · coup de coude retourné · round 4',
    opponent: 'Dante « Cold Blood » Mercer',
    purseEarned: 43_800_000,
    guaranteedPurse: 20_700_000,
    winBonus: 20_700_000,
    sponsorEarned: 2_400_000,
    championshipWon: 'Ceinture BMF · « Baddest Motherfucker »',
    championshipLegacyEvents: ['L’UTC vous couronne officiellement « Baddest Motherfucker » devant le monde entier.'],
    specialChampionshipWon: 'bmf',
    specialCashPrizeUsd: bmfCashPrizeUsd,
    followersGained: 4_800_000,
  }
  const previewRounds: RoundResult[] = [
    { round: 1, won: true, text: 'Pression maîtrisée.' },
    { round: 2, won: false, text: 'Le rival répond.' },
    { round: 3, won: true, text: 'Le rythme bascule.' },
    { round: 4, won: true, text: 'KO spectaculaire.' },
  ]
  return <main className="mma-career mma-tier-champion"><ChampionshipVictoryScreen identity={previewIdentity} nickname="The Riot" result={previewResult} rounds={previewRounds} onContinue={() => window.history.back()} /></main>
}

export function BoxingGalaVictoryPreview() {
  const previewIdentity = { firstName: 'Jordan', lastName: 'Mercier', city: 'Paris' } as FighterIdentity
  const previewCrossover: BoxingCrossover = {
    status: 'won',
    opponent: 'Malik « The Crown » Washington',
    division: 'Poids lourd WBC',
    opponentRecord: 'Champion WBC en titre · 34-0 · 27 KO',
    purseUsd: 280_000_000,
    purseEur: 252_000_000,
    campStep: boxingCampQuestions.length,
    focus: 'counter',
    technique: 94,
    defense: 92,
    cardio: 95,
    power: 96,
    ringIq: 97,
    round: 12,
    playerEnergy: 18,
    opponentEnergy: 9,
    rounds: Array.from({ length: 12 }, (_, index) => ({
      round: index + 1,
      won: index !== 2 && index !== 6 && index !== 9,
      choice: index % 3 === 0 ? 'counter' : index % 3 === 1 ? 'jab' : 'pressure',
      text: 'Un round disputé au plus haut niveau mondial.',
    })),
  }
  return <main className="mma-career mma-tier-champion"><BoxingCrossoverResult identity={previewIdentity} crossover={previewCrossover} onContinue={() => window.history.back()} /></main>
}

export function DoubleUtcChampionPreview() {
  const previewIdentity = { firstName: 'Jordan', lastName: 'Mercier', city: 'Paris' } as FighterIdentity
  const previewChallenge: WeightClassChallenge = {
    status: 'won',
    fromDivisionId: 'light',
    fromDivisionTitle: 'Poids légers',
    targetDivisionId: 'welter',
    targetDivisionTitle: 'Poids mi-moyens',
    targetLimitKg: 77,
    direction: 'up',
    campStep: 3,
    adaptation: 96,
    power: 95,
    speed: 94,
    cardio: 97,
    fightIndex: 2,
    round: 5,
    playerEnergy: 12,
    opponentEnergy: 4,
    rounds: [
      { round: 1, won: true, choice: 'speed', text: 'Le champion impose son rythme.' },
      { round: 2, won: false, choice: 'grapple', text: 'Le rival résiste.' },
      { round: 3, won: true, choice: 'power', text: 'La puissance change le combat.' },
      { round: 4, won: true, choice: 'speed', text: 'La seconde ceinture se rapproche.' },
      { round: 5, won: true, choice: 'power', text: 'L’histoire est écrite.' },
    ],
    currentRank: 1,
    lastFightWon: true,
  }
  return <main className="mma-career mma-tier-champion"><WeightClassResultScreen identity={previewIdentity} challenge={previewChallenge} onContinue={() => window.history.back()} /></main>
}

type AnimationPreviewKind = 'decision' | 'round' | 'contract' | 'opponent' | 'media' | 'language' | 'drawers'

export function AnimationPreview({ kind }: { kind: string }) {
  const [replayKey, setReplayKey] = useState(0)
  const [mediaReplyPreview, setMediaReplyPreview] = useState('')
  const previewKind = (['decision', 'round', 'contract', 'opponent', 'media', 'language', 'drawers'].includes(kind) ? kind : 'decision') as AnimationPreviewKind
  const titles: Record<AnimationPreviewKind, string> = {
    decision: 'Conséquences d’une décision',
    round: 'Transition entre deux rounds',
    contract: 'Proposition de contrat',
    opponent: 'Annonce du prochain adversaire',
    media: 'Écosystème médiatique Fight Feed',
    language: 'Confirmation de langue',
    drawers: 'Ouverture du dossier de carrière',
  }

  const content = previewKind === 'decision' ? (
    <section className="mma-decision-reveal choice-tone-wise">
      <div className="mma-decision-reveal-card">
        <span className="mma-kicker">CONSÉQUENCES DE VOTRE CHOIX</span><i>CHOIX MAÎTRISÉ</i><small>Le camp touche à sa fin</small>
        <h2>Vous accordez une journée au repos actif</h2><p>Le corps récupère sans perdre le rythme. Votre équipe apprécie cette décision lucide.</p>
        <div className="mma-decision-outcomes"><span className="outcome-positive"><small>Préparation</small><strong>+4</strong></span><span className="outcome-positive"><small>Fatigue</small><strong>−12</strong></span><span className="outcome-positive"><small>Confiance du staff</small><strong>+3</strong></span></div>
        <button type="button">Continuer</button>
      </div>
    </section>
  ) : previewKind === 'round' ? (
    <section className="mma-fight-screen"><div className="mma-fight-title"><span>GFL · COMBAT CLASSÉ</span><h1>ROUND 3 / 3</h1><p>Le combat reste serré. Votre lecture du dernier round peut tout changer.</p></div>
      <div className="mma-round-history"><span className="won">R1 · Gagné</span><span className="lost">R2 · Perdu</span></div>
      <div className="mma-last-round"><p>Votre série de low kicks ralentit nettement les entrées en lutte adverses.</p><strong>La jambe avant de votre rival commence à céder.</strong></div>
      <div className="mma-round-question"><span className="mma-kicker">PLAN DU ROUND 3</span><h2>Quelle stratégie imposez-vous ?</h2></div>
      <div className="mma-round-choices"><button type="button"><span>PRESSION</span><strong>Continuer les low kicks</strong><p>Attaquer la mobilité avant de chercher l’ouverture.</p><small>Usure progressive</small></button><button type="button"><span>LUTTE</span><strong>Changer de niveau</strong><p>Surprendre avec une entrée en double-leg.</p><small>Contrôle</small></button><button type="button"><span>RISQUE</span><strong>Coude retourné</strong><p>Jouer le coup spectaculaire au moment où il avance.</p><small>KO possible</small></button></div>
    </section>
  ) : previewKind === 'contract' ? (
    <section className="mma-motion-stage"><section className="mma-contract-offer"><span className="mma-kicker">DÉCISION DE CARRIÈRE · CONTRAT</span><h2>L’UTC vous ouvre ses portes</h2><p>Votre série de victoires en GFL attire l’organisation la plus prestigieuse au monde.</p>
      <div className="mma-contract-value"><span><small>ORGANISATION</small><strong>UTC</strong></span><span><small>SALAIRE / COMBAT</small><strong>85 000 $</strong></span><span><small>BONUS DE VICTOIRE</small><strong>+85 000 $</strong></span><span><small>DURÉE</small><strong>5 combats</strong></span></div>
      <div><button type="button">Signer à l’UTC</button><button type="button" className="secondary">Rester en GFL</button></div></section></section>
  ) : previewKind === 'opponent' ? (
    <section className="mma-motion-stage"><div className="mma-fight-callout"><div className="mma-opponent-preview"><span className="mma-opponent-avatar">IK</span><div className="mma-opponent-identity"><small>PROCHAINE OPPOSITION</small><strong>Ilian Kovalenko</strong><span>Lutteur pression · 18-3</span></div><div className="mma-next-fight-date"><small>COMBAT FIXÉ</small><strong>OCTOBRE 2034</strong><span>Camp de 10 semaines</span></div></div></div></section>
  ) : previewKind === 'media' ? (
    <section className="mma-motion-stage mma-media-preview">
      <MediaEventPost
        question={{ category: 'Média', title: 'Un rival classé vous interpelle publiquement', prompt: 'Votre adversaire vous provoque et réclame votre place.', choices: [] }}
        opponentName="Ilian Kovalenko"
        fighterName="Jordan “The Riot” Mercier"
        seed={2034}
        followerCount={184_000}
      />
      <MediaFanPoll fighterName="Jordan “The Riot” Mercier" opponentName="Ilian Kovalenko" winChance={61} seed={2034} />
      <MediaReplyThread
        question={{ category: 'Média', title: 'Choisir une réplique', prompt: 'Répondre peut accroître la notoriété et la pression médiatique. Quelle image voulez-vous renvoyer ?', choices: [
          { id: 'preview-calm', title: '« Je parlerai dans la cage. D’ici là, continue à chercher de l’attention. »', detail: 'Réponse sobre et maîtrisée.', effects: {}, fatigue: 0, readiness: 0, reaction: 'professionalism' },
          { id: 'preview-fire', title: '« Tu as demandé mon nom. Maintenant assume la date. »', detail: 'Réplique directe qui accélère la rivalité.', effects: {}, fatigue: 0, readiness: 0, reaction: 'trash-talk' },
          { id: 'preview-ignore', title: 'Ne rien publier et laisser le staff répondre', detail: 'Protéger le camp et couper le cycle médiatique.', effects: {}, fatigue: 0, readiness: 0, reaction: 'ambition' },
        ] }}
        fighterName="Jordan “The Riot” Mercier"
        cash={250_000}
        disabled={false}
        onChoose={(choice) => setMediaReplyPreview(choice.title)}
      />
      {mediaReplyPreview ? <div className="mma-media-preview-confirmation"><span>RÉPONSE SÉLECTIONNÉE</span><strong>{mediaReplyPreview}</strong></div> : null}
      <div className="mma-media-preview-grid">
        <MediaBreakingNotification fighterName="Jordan “The Riot” Mercier" opponentName="Ilian Kovalenko" label="COMBAT PRINCIPAL CONFIRMÉ" />
        <MediaSponsorPost fighterName="Jordan “The Riot” Mercier" amount={85_000} />
        <MediaLeakCard fighterName="Jordan “The Riot” Mercier" opponentName="Ilian Kovalenko" />
      </div>
      <MediaReactionGrid fighterName="Jordan “The Riot” Mercier" opponentName="Ilian Kovalenko" result={{ won: true, method: 'KO · R3', opponent: 'Ilian Kovalenko', purseEarned: 420_000 }} />
    </section>
  ) : previewKind === 'language' ? (
    <section className="mma-motion-stage"><div className="language-confirmation-backdrop"><section className="language-confirmation" role="dialog"><span>LANGUAGE · IDIOMA · LANGUE</span><h2>Recommencer la carrière ?</h2><p>Êtes-vous sûr de vouloir changer de langue ? La carrière sera remise à zéro.</p><small>Nouvelle langue : EN</small><div><button type="button" className="secondary">Annuler</button><button type="button" className="confirm">Changer de langue</button></div></section></div></section>
  ) : (
    <section className="mma-motion-stage"><aside className="mma-motion-drawers"><details className="mma-side-drawer" open><summary><span>Profil & entourage</span><small>Personnalité, lifestyle et badges</small></summary><div className="mma-side-drawer-content"><div className="mma-lifestyle-card"><small>VIE PERSONNELLE</small><strong>Discipline professionnelle</strong><p>Votre entourage protège votre concentration avant les combats majeurs.</p></div></div></details><details className="mma-side-drawer"><summary><span>Classement de la ligue</span><small>Top 15 GFL</small></summary><div className="mma-side-drawer-content"><p>Ouvrez ce dossier pour consulter le classement complet.</p></div></details><details className="mma-side-drawer"><summary><span>Journal de carrière</span><small>6 événements récents</small></summary><div className="mma-side-drawer-content"><p>Votre dernière victoire vous propulse dans le top 10.</p></div></details></aside></section>
  )

  return <main className="mma-career mma-motion-preview"><header><span>APERÇU D’ANIMATION</span><strong>{titles[previewKind]}</strong><button type="button" onClick={() => setReplayKey((value) => value + 1)}>Rejouer l’effet</button></header><div key={replayKey} className="mma-motion-preview-content">{content}</div></main>
}
