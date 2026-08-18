import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getCareerEventNarrativeKey, type CareerCategory, type CareerChoice, type CareerEvent, type FightSetup, type ResourceEffects, type ResourceKey, type TendencyEffects, type TendencyKey } from './careerData'
import { countries, fightingStyles, traitLabels, type FighterIdentity, type FightingStyle, type RareTrait, type TraitEffects, type TraitKey, type TraitScores } from './gameData'
import { buildCareerEvents, isStreetFightBackground, type CareerBackground } from './personalizedEvents'
import { buildAdultCareerArc, createMeritProfessionalContractOffer } from './adultCareerData'
import { buildPrimeCareerArc } from './primeCareerData'
import { buildVeteranCareerArc } from './veteranCareerData'
import type { PhysicalProfile } from './physicalData'
import { getCareerTrack, getEligibleLevelIndex, getNotorietyLabel, getStylePerformanceRating, getWinRate, isInternationalLevel, normalizeCareerLevelIndexForStatus, type CareerLevel } from './careerProgression'
import { calculateLegacyScore, getLegacyTier } from './legacy'
import { formatFollowerCount, getFollowerCount } from './followers'
import { getRandomState, random, restoreRandom, type RandomState } from './random'
import { collapseAmateurFightTimeline, expandFightTimeline, finishFightSequenceEarly, getFightLoadMultiplier, getFightSafeInsertionIndex, getNextFightRoundIndex, getSafeTimelineResumeIndex, repairFightTimeline } from './fightCadence'
import { getSceneVisual } from './sceneVisuals'
import { getCompetitionLocaleForLocation, getCountryContinent, type CompetitionLocale } from './competitionLocale'
import CountryFlag from './CountryFlag'
import { getScoreColor } from './scoreColor'
import { applyMmaTransitionHeritage, canTransitionDirectlyToProfessionalMma, getMmaTransitionHeritage } from './mmaTransition'
import { getProfessionalContractUpdate, reconcileRankedLeagueContract } from './contractRules'
import { cleanHonourTitle, getFightHonourTitle } from './honours'
import { applyAttributeProgression, capLegacyAttributeScores } from './attributeProgression'
import { normalizeNarrativeMoneyChange } from './economy'
import { calculateRoundTacticalImpact, canSecureEarlyFinish, resolveTacticalFight } from './fightStrategy'
import { createFightRefusalTimeline, createReplacementFightEvents, getRefusalOfferAdjustment } from './fightRefusals'
import { CAREER_START_MONTH_INDEX, clampCareerMonthsElapsed, getCareerAge, shouldForceRetirement } from './careerTimeline'
import {
  createCombatArchetypeEvent,
  getCombatArchetype,
  getCombatArchetypesForStyle,
  getCombatStyleAffinity,
  getOpponentStyleAdvice,
  getOpponentStyleMatchupBonus,
  inferCombatApproach,
} from './combatStyles'
import {
  advanceLeagueState,
  calculateRankedFightPurse,
  canCallOutFighter,
  canEnterLeagueTop15,
  createLeagueState,
  fighterFullName,
  getActiveLeague,
  getDisplayRank,
  getLeagueHierarchy,
  getLeagueTitleFightKind,
  getRankedFighters,
  normalizeLeagueRankingEligibility,
  selectLeagueOpponent,
  updateLeagueAfterFight,
  type LeagueDefinition,
  type LeagueFighter,
  type LeagueState,
} from './leagueRankings'

interface CareerGameProps {
  identity: FighterIdentity
  style: FightingStyle
  physical: PhysicalProfile
  background: CareerBackground
  initialTraits: TraitScores
  onReturnToMenu: () => void
}

type Resources = Record<ResourceKey, number>
type Tendencies = Record<TendencyKey, number>

interface EarnedTrait {
  id: string
  title: string
  description: string
}

interface CombatRecord {
  wins: number
  losses: number
}

interface CareerHonour {
  id: string
  title: string
  year: number
  division: 'Amateur' | 'Professionnel'
}

function hasLegendaryBelt(honours: CareerHonour[]): boolean {
  return honours.some((honour) => /world crown boxing council|\bwbc\b|ultimate titan championship|\butc\b/i.test(honour.title))
}

interface ArchivedDisciplineRecord {
  styleId: string
  styleName: string
  amateurRecord: CombatRecord
  professionalRecord: CombatRecord
}

interface FinancialAsset {
  id: string
  title: string
  investedAmount: number
  acquiredYear: number
}

interface NarrativeBadge {
  id: string
  title: string
  description: string
  unlock: string
}

interface Resolution {
  kind?: 'standard' | 'fight-refused'
  summary: string
  fightWon: boolean | null
  opponent: string | null
  championshipWon?: boolean
  championshipTitle?: string | null
  newTraits: EarnedTrait[]
  uncertainty: UncertaintyOutcome
  traitChanges: TraitEffects
  resourceChanges: ResourceEffects
  moneyCurrency?: 'EUR' | 'USD'
  followersChange?: number
}

const progressSaveKey = 'fighter-career-progress-v1'

interface CareerProgressSave {
  eventIndex: number
  traits: TraitScores
  attributeBalanceVersion?: number
  resources: Resources
  tendencies: Tendencies
  amateurRecord: CombatRecord
  streetFightRecord?: CombatRecord
  professionalRecord: CombatRecord
  archivedDisciplineRecords: ArchivedDisciplineRecord[]
  financialAssets: FinancialAsset[]
  isProfessional: boolean
  contractStatus: 'none' | 'active' | 'probation' | 'cancelled'
  professionalLossStreak: number
  fightPreparationBonus: number
  sportingNotoriety: number
  mediaNotoriety: number
  honours: CareerHonour[]
  lastFightWon: boolean | null
  monthsElapsed: number
  resolution: Resolution | null
  finished: boolean
  retirementScore: number | null
  currentPath: string
  residenceCountryId?: string
  residenceCountryName?: string
  residenceCity?: string
  seenOpportunityIds: string[]
  secondarySports: string[]
  mmaPathUnlocked: boolean
  activeStyleId: string
  careerLevelIndex: number
  choiceHistory: string[]
  seenNarrativeKeys?: string[]
  internationalWins: number
  acceptedFightOfferKeys?: string[]
  acceptedFightRolls?: Record<string, number>
  acceptedFightChances?: Record<string, number>
  fightRefusalStreak?: number
  combatArchetypeId?: string | null
  leagueStates?: Record<string, LeagueState>
  calledOutFighterIds?: Record<string, string>
  youthEvents: CareerEvent[]
  adultEvents: CareerEvent[] | null
  careerArc: 'adult' | 'prime' | 'veteran'
  destinyTier: DestinyTier
  random: RandomState
}

interface FightOffer {
  key: string
  opponentName: string
  opponentCountryId: string
  opponentCountryName: string
  opponentAge: number
  opponentRecord: string
  opponentRole: string
  league: string
  stake: string
  purse: number
  winChance: number
  titleFight: boolean
  leagueId?: string
  opponentId?: string
  opponentRank?: number | null
  playerRank?: number | null
  rankingAdvice: string
  rankingTone: 'opportunity' | 'neutral' | 'risk'
  opponentStyleId: string
  opponentStyleName: string
  opponentStyleTagline: string
  opponentStyleAdvice: string
  refusalOfferMode?: 'safer' | 'premium'
}

function insertMissingCombatArchetypeEvent(
  events: CareerEvent[],
  style: FightingStyle,
  insertionIndex: number,
): CareerEvent[] {
  const alreadyScheduled = events.some((careerEvent) =>
    careerEvent.id.startsWith('combat-archetype-')
    || careerEvent.choices.some((choice) => Boolean(choice.combatArchetypeId)),
  )
  if (alreadyScheduled) return events
  const safeIndex = getFightSafeInsertionIndex(events, insertionIndex)
  return [
    ...events.slice(0, safeIndex),
    createCombatArchetypeEvent(style, 'save-migration'),
    ...events.slice(safeIndex),
  ]
}

function loadCareerProgress(): CareerProgressSave | null {
  try {
    const serialized = localStorage.getItem(progressSaveKey)
    return serialized ? JSON.parse(serialized) as CareerProgressSave : null
  } catch {
    return null
  }
}

const eventOutcomeSentences: Record<string, string> = {
  'country-story': 'ton environnement marque tes premiers pas.',
  'studies-or-sport': 'ton quotidien trouve un nouvel équilibre.',
  'style-story': 'ta discipline commence à façonner ton identité.',
  'origin-story': 'tes origines influencent ta manière d’avancer.',
  'first-training-camp': 'ce premier camp transforme ta préparation.',
  'after-result': 'ta réaction laisse une impression durable.',
  'adolescence-story': 'ton caractère se précise dans cette épreuve.',
  'short-notice': 'ce court préavis teste immédiatement tes limites.',
  'external-story': 'cet incident révèle une facette de ta personnalité.',
  'entourage-story': 'ce choix modifie l’équilibre de tes proches.',
  'local-sponsor': 'ton image prend une nouvelle direction.',
  'new-relationship': 'ta vie personnelle trouve une nouvelle place.',
  'silent-injury': 'ton corps conserve la trace de cette décision.',
  'cross-training-offer-1': 'une nouvelle discipline élargit ton horizon.',
  'media-breakthrough': 'le public découvre une nouvelle image de toi.',
  'regional-physical-prep': 'ta préparation régionale change de rythme.',
  'regional-championship': 'ce championnat redéfinit ton niveau actuel.',
  rival: 'cette rivalité nourrit désormais ton histoire.',
  'amateur-story': 'ta structure influence la suite de ton parcours.',
}

type CompetitionScope = 'local' | 'regional' | 'national' | 'international'

const competitionScopes: Record<CompetitionScope, { icon: string; label: string }> = {
  local: { icon: '🥊', label: 'Compétition locale' },
  regional: { icon: '🗺️', label: 'Compétition régionale' },
  national: { icon: '🏅', label: 'Compétition nationale' },
  international: { icon: '🌍', label: 'Compétition internationale' },
}

function getCompetitionScope(level: CareerLevel): CompetitionScope {
  const value = `${level.id} ${level.title}`.toLowerCase()
  if (/continental|international|mondial|monde|world|apex|global|jeux|olymp|grand slam|masters|ceinture|private|pan-global|stadium/.test(value)) return 'international'
  if (/national|coupe nationale|open national/.test(value)) return 'national'
  if (/regional|régional/.test(value)) return 'regional'
  return 'local'
}

function getEventCompetitionScope(event: CareerEvent, level: CareerLevel, locale: CompetitionLocale): CompetitionScope {
  const eventText = `${event.id} ${event.title} ${event.prompt}`.toLowerCase()
  const regionalName = locale.regionalChampionship.toLowerCase()
  const nationalName = locale.nationalChampionship.toLowerCase()
  const continentalName = locale.continentalChampionship.toLowerCase()

  if (eventText.includes(continentalName) || /continental|championnat d[’']europe|championnat d[’']asie|championnat d[’']afrique|nord-américain|sud-américain/.test(eventText)) return 'international'
  if (eventText.includes(nationalName) || /championnat national|coupe nationale|open national|championnat de france/.test(eventText)) return 'national'
  if (eventText.includes(regionalName) || /régional|regional|ligues régionales|circuit provincial|circuit préfectoral|circuit cantonal/.test(eventText)) return 'regional'
  return getCompetitionScope(level)
}

function getEventCompetitionTitle(event: CareerEvent, level: CareerLevel): string {
  if (!isCompetitionEvent(event)) return level.title
  const competitionName = event.competitionName ?? event.title
  const tacticalContext = /un départ sous pression|le problème de distance|un public hostile|le changement de garde|une faiblesse visible|le combat d.usure|un adversaire imprévisible|la décision se resserre|le jeune affamé|le vétéran calculateur|le plan tombe à l.eau|la dernière accélération/i
  if (tacticalContext.test(competitionName)) return level.title
  return competitionName
    .replace(/\s+·\s+round\s+\d+$/i, '')
    .replace(/\s+[—-]\s+saison\s+\d+/i, '')
    .replace(/\s+·\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)$/i, '')
}

function isCompetitionEvent(event: CareerEvent) {
  if (event.eventType === 'fight' || event.eventType === 'fight-round') return true
  if (event.eventType === 'narrative') return false
  return /fight|combat|championnat|competition|compétition|tournoi|coupe|open|grand prix|ceinture|mondial|short-notice|under-pressure/.test(`${event.id} ${event.title}`.toLowerCase())
}

function getOutcomeSentence(eventId: string, fightWon: boolean | null): string {
  if (fightWon === true) return 'victoire !'
  if (fightWon === false) return 'défaite.'
  if (eventId.startsWith('adult-life-')) return 'ta vie personnelle trouve un nouvel équilibre.'
  if (eventId.startsWith('adult-camp-')) return 'ce camp transforme ta préparation.'
  if (eventId.startsWith('prime-camp-')) return 'ta préparation s’adapte au très haut niveau.'
  if (eventId.startsWith('prime-offer-')) return 'ta carrière change désormais d’échelle.'
  if (eventId.startsWith('prime-development-')) return 'la progression suit son cours.'
  if (eventId.startsWith('prime-mma-switch-')) return 'une autre discipline entre dans ton avenir.'
  if (eventId.startsWith('prime-')) return 'ce choix façonne ton image au sommet.'
  if (eventId.startsWith('veteran-camp-')) return 'ton corps s’adapte à une nouvelle réalité.'
  if (eventId.startsWith('veteran-fight-')) return fightWon === null ? 'ce combat éprouve ton expérience.' : getOutcomeSentence(eventId, fightWon)
  if (eventId.startsWith('veteran-')) return 'ce choix prépare autant le présent que l’après-carrière.'
  if (eventId === 'adult-education-choice') return 'ton projet adulte prend forme.'
  if (eventId === 'adult-first-contract') return 'ton premier cadre professionnel se dessine.'
  if (eventId === 'adult-specialist-sponsor') return 'une marque entre dans ta carrière.'
  if (eventId === 'adult-advertising') return 'ton image dépasse le monde du combat.'
  if (eventId === 'adult-mma-elite-coach') return 'un nouveau staff peut changer ta carrière.'
  if (eventId === 'adult-mma-elite-sparring') return 'le monde du mma commence à te regarder.'
  if (eventId === 'adult-property-choice') return 'ton argent commence à construire ton avenir.'
  if (eventId === 'adult-broad-partnership') return 'ton image devient un véritable actif.'
  return eventOutcomeSentences[eventId] ?? 'ce choix modifie ton parcours.'
}

function getEventPhase(eventId: string): string {
  if (eventId.includes('camp') || eventId.includes('prep')) return 'préparation'
  if (eventId.startsWith('street-fight-') || eventId === 'street-cage-audition' || eventId === 'street-return-offer') return 'combat hors circuit'
  if (eventId.startsWith('adult-fight') || eventId.startsWith('prime-fight') || eventId.startsWith('veteran-fight') || ['under-pressure', 'short-notice', 'regional-championship'].includes(eventId)) return 'combat'
  if (eventId === 'after-result') return 'après-combat'
  if (eventId.includes('cross-training')) return 'évolution sportive'
  return 'vie du fighter'
}

type EventTone = 'positive' | 'negative' | 'risk' | 'neutral'

function getEventTone(eventId: string): EventTone {
  if (/fan-photo|school-visit|charity-gala|charity-foundation|sponsor|advertising|property-choice|first-contract|promotion|airport-fans|gaming-stream|prime-offer/.test(eventId)) return 'positive'
  if (/silent-injury|hidden-fatigue|relationship-pressure|financial-reality|contract-status|street-recognition/.test(eventId)) return 'negative'
  if (/nightclub|street-fight|short-notice|viral-training|fashion-shoot|broad-partnership|career-rebuild|mma-elite-sparring|night-incident|supplement-trap|crypto-trap|mma-switch/.test(eventId)) return 'risk'
  return 'neutral'
}

const eventToneLabels: Record<EventTone, string> = {
  positive: 'opportunité',
  negative: 'tension',
  risk: 'décision risquée',
  neutral: 'moment de carrière',
}

const narrativeDirections: Record<TendencyKey, { label: string; abbreviation: string; color: string }> = {
  workEthic: { label: 'Bosseur acharné', abbreviation: 'TRA', color: '#d9b44a' },
  analysis: { label: 'Élève du combat', abbreviation: 'IQ+', color: '#a77bff' },
  risk: { label: 'Tête brûlée', abbreviation: 'RIS', color: '#df6666' },
  familyFirst: { label: 'Pilier familial', abbreviation: 'FAM', color: '#65a8a1' },
  media: { label: 'Showman', abbreviation: 'MED', color: '#ef9f45' },
  discretion: { label: 'Combattant de l’ombre', abbreviation: 'DIS', color: '#7894c7' },
  toughness: { label: 'Dur au mal', abbreviation: 'DUR', color: '#d86c52' },
  specialization: { label: 'Spécialiste', abbreviation: 'SPE', color: '#4ba3ff' },
  versatility: { label: 'Nomade technique', abbreviation: 'POL', color: '#2ec4b6' },
  professionalism: { label: 'Professionnel exemplaire', abbreviation: 'PRO', color: '#74c99d' },
  infamy: { label: 'Bad Boy', abbreviation: 'BAD', color: '#d84949' },
}

interface PathChoice extends CareerChoice {
  pathName?: string
}

interface PathOpportunity {
  id: string
  title: string
  prompt: string
  source: string
  choices: PathChoice[]
}

type DestinyTier = 'standard' | 'favored' | 'god-roll'
type UncertaintyTone = 'positive' | 'mixed' | 'negative'

interface UncertaintyOutcome {
  tone: UncertaintyTone
  label: string
  text: string
  traitEffects: TraitEffects
  resourceEffects: ResourceEffects
}

type Interlude = { type: 'opportunity'; offer: PathOpportunity }

const initialResources: Resources = {
  money: 350,
  health: 100,
  fatigue: 8,
  morale: 70,
  family: 60,
  reputation: 5,
}

const initialTendencies: Tendencies = {
  workEthic: 0,
  analysis: 0,
  risk: 0,
  familyFirst: 0,
  media: 0,
  discretion: 0,
  toughness: 0,
  specialization: 0,
  versatility: 0,
  professionalism: 0,
  infamy: 0,
}

function initialTendenciesFor(amateurStartId: string): Tendencies {
  const tendencies = { ...initialTendencies }

  if (amateurStartId === 'mma-mentor') {
    tendencies.versatility = 4
    tendencies.analysis = 2
    tendencies.risk = 1
  }
  if (amateurStartId === 'national-school') {
    tendencies.professionalism = 5
    tendencies.specialization = 3
    tendencies.workEthic = 3
  }
  if (amateurStartId === 'specialist-school') {
    tendencies.specialization = 3
    tendencies.professionalism = 3
  }
  if (amateurStartId === 'neighborhood-club') tendencies.familyFirst = 3
  if (amateurStartId === 'elite-academy') tendencies.professionalism = 3
  if (amateurStartId === 'independent-gym') tendencies.versatility = 3

  return tendencies
}

function contextualizeChoice(choice: CareerChoice, background: CareerBackground, traits: TraitScores, resources: Resources): CareerChoice {
  const contextualChoice: CareerChoice = {
    ...choice,
    effects: { ...choice.effects },
    resources: { ...choice.resources },
    tendencies: { ...choice.tendencies },
  }
  const academicProfile = background.origin.id === 'academic-prodigy'
    || background.adolescence.id === 'model-student'
    || background.amateurStart.id === 'national-school'
  const strictFamily = background.entourage.id === 'demanding-parent'
  const streetProfile = background.origin.id === 'popular-neighborhood'
    || background.adolescence.id === 'rebel'
  const mediaProvocation = choice.id === 'press-trash-talk' || choice.id === 'planned-bad-buzz'

  if (mediaProvocation && academicProfile) {
    contextualChoice.effects!.notoriety = (contextualChoice.effects!.notoriety ?? 0) - 5
    contextualChoice.effects!.discipline = (contextualChoice.effects!.discipline ?? 0) - 2
    contextualChoice.resources!.reputation = (contextualChoice.resources!.reputation ?? 0) - 4
    contextualChoice.resources!.family = (contextualChoice.resources!.family ?? 0) - (strictFamily ? 7 : 3)
  }
  if (mediaProvocation && streetProfile) {
    contextualChoice.effects!.notoriety = (contextualChoice.effects!.notoriety ?? 0) + 5
    contextualChoice.resources!.reputation = (contextualChoice.resources!.reputation ?? 0) + 2
    contextualChoice.tendencies!.infamy = (contextualChoice.tendencies!.infamy ?? 0) + 2
  }
  if (choice.id === 'charity-action' && ['supportive-family', 'sacrificing-family', 'neighborhood-circle'].includes(background.entourage.id)) {
    contextualChoice.effects!.notoriety = (contextualChoice.effects!.notoriety ?? 0) + 4
    contextualChoice.resources!.family = (contextualChoice.resources!.family ?? 0) + 3
    contextualChoice.resources!.reputation = (contextualChoice.resources!.reputation ?? 0) + 3
  }
  if (choice.id === 'training-content' && ['model-student', 'obsessive', 'observer'].includes(background.adolescence.id)) {
    contextualChoice.effects!.notoriety = (contextualChoice.effects!.notoriety ?? 0) + 3
    contextualChoice.effects!.discipline = (contextualChoice.effects!.discipline ?? 0) + 1
  }

  const risk = choice.tendencies?.risk ?? 0
  const professionalism = choice.tendencies?.professionalism ?? 0
  const analysis = choice.tendencies?.analysis ?? 0
  const media = choice.tendencies?.media ?? 0
  const specialization = choice.tendencies?.specialization ?? 0
  const moneyCost = Math.max(0, -(choice.resources?.money ?? 0))

  if (risk >= 3) {
    if (traits.composure >= 70 && traits.confidence >= 68) {
      contextualChoice.effects!.confidence = (contextualChoice.effects!.confidence ?? 0) + 2
      contextualChoice.effects!.notoriety = (contextualChoice.effects!.notoriety ?? 0) + 2
    } else {
      contextualChoice.effects!.confidence = (contextualChoice.effects!.confidence ?? 0) - 3
      contextualChoice.resources!.health = (contextualChoice.resources!.health ?? 0) - 4
      contextualChoice.resources!.fatigue = (contextualChoice.resources!.fatigue ?? 0) + 6
      contextualChoice.resources!.reputation = (contextualChoice.resources!.reputation ?? 0) - 3
    }
  }
  if (professionalism >= 3) {
    if (traits.discipline >= 66) {
      contextualChoice.effects!.fightIq = (contextualChoice.effects!.fightIq ?? 0) + 2
      contextualChoice.resources!.fatigue = (contextualChoice.resources!.fatigue ?? 0) - 3
    } else {
      contextualChoice.resources!.fatigue = (contextualChoice.resources!.fatigue ?? 0) + 5
      contextualChoice.resources!.morale = (contextualChoice.resources!.morale ?? 0) - 3
    }
  }
  if (analysis >= 3) {
    contextualChoice.effects!.fightIq = (contextualChoice.effects!.fightIq ?? 0) + (traits.fightIq >= 68 ? 3 : -2)
  }
  if (specialization >= 3) {
    contextualChoice.effects!.technique = (contextualChoice.effects!.technique ?? 0) + (traits.technique >= 70 ? 3 : -1)
    if (traits.technique < 60) contextualChoice.resources!.fatigue = (contextualChoice.resources!.fatigue ?? 0) + 4
  }
  if (media >= 3) {
    if (traits.composure < 60) {
      contextualChoice.resources!.reputation = (contextualChoice.resources!.reputation ?? 0) - 6
      contextualChoice.resources!.morale = (contextualChoice.resources!.morale ?? 0) - 4
    } else if (traits.popularity >= 68) {
      contextualChoice.effects!.notoriety = (contextualChoice.effects!.notoriety ?? 0) + 3
    }
  }
  if (moneyCost > 0 && moneyCost <= resources.money && moneyCost > Math.max(500, resources.money * 0.55)) {
    contextualChoice.resources!.morale = (contextualChoice.resources!.morale ?? 0) - 6
    contextualChoice.resources!.family = (contextualChoice.resources!.family ?? 0) - 4
    contextualChoice.effects!.discipline = (contextualChoice.effects!.discipline ?? 0) - 2
  }

  return contextualChoice
}

function deriveNarrativeBadges(
  background: CareerBackground,
  traits: TraitScores,
  tendencies: Tendencies,
  record: { wins: number; losses: number },
  secondarySports: string[],
  choiceHistory: string[],
): NarrativeBadge[] {
  const badges: NarrativeBadge[] = []
  const streetProfile = background.origin.id === 'popular-neighborhood'
    || background.adolescence.id === 'rebel'

  const badBoyChoices = ['planned-bad-buzz', 'press-trash-talk', 'prime-rival-humiliate', 'prime-incident-own', 'prime-contender-bully']
  const exemplaryChoices = ['prime-foundation-build', 'prime-incident-cooperate', 'prime-supplement-clean', 'prime-doc-honest', 'prime-crypto-warn', 'prime-contender-mentor']

  if (tendencies.infamy >= (streetProfile ? 7 : 12) && traits.notoriety >= 45 && record.wins >= 3 && choiceHistory.some((choice) => badBoyChoices.includes(choice))) {
    badges.push({ id: 'bad-boy', title: 'Bad Boy', description: 'Une réputation dangereuse devenue une marque.', unlock: 'Route vers la ceinture Apex Baddest' })
  }
  if (tendencies.professionalism >= 18 && traits.discipline >= 78 && traits.notoriety >= 55 && record.wins >= 8 && choiceHistory.filter((choice) => exemplaryChoices.includes(choice)).length >= 2) {
    badges.push({ id: 'role-model', title: 'Icône exemplaire', description: 'Ses actes publics renforcent durablement la valeur de ses performances.', unlock: 'Ambassadeur mondial et événements caritatifs majeurs' })
  }
  if (background.origin.id === 'academic-prodigy' && background.entourage.id === 'demanding-parent' && traits.discipline >= 72 && traits.notoriety >= 35 && record.wins >= 5 && getWinRate(record) >= 0.72) {
    badges.push({ id: 'golden-child', title: 'Golden Child', description: 'Le produit modèle d’un système exigeant.', unlock: 'Sélections internationales accélérées' })
  }
  if ((background.origin.id === 'popular-neighborhood' || background.entourage.id === 'neighborhood-circle') && choiceHistory.includes('charity-action') && traits.notoriety >= 40 && record.wins >= 4) {
    badges.push({ id: 'peoples-champion', title: 'Champion du peuple', description: 'Une communauté entière se reconnaît dans son parcours.', unlock: 'Main events communautaires' })
  }
  if (secondarySports.length >= 2 && traits.fightIq >= 72 && traits.technique >= 68 && tendencies.versatility >= 10) {
    badges.push({ id: 'technical-chameleon', title: 'Caméléon technique', description: 'Plusieurs disciplines reliées avec intelligence.', unlock: 'Événements MMA spécialisés' })
  }
  if (background.origin.id === 'pro-child' && traits.notoriety >= 48 && record.wins >= 6 && getWinRate(record) >= 0.68) {
    badges.push({ id: 'heir', title: 'Héritier', description: 'Un nom familial devenu une histoire personnelle.', unlock: 'Rivalités générationnelles' })
  }
  if (background.adolescence.id === 'observer' && background.entourage.id === 'quiet-family' && traits.composure >= 72 && traits.defense >= 68 && record.wins >= 5) {
    badges.push({ id: 'silent-threat', title: 'Menace silencieuse', description: 'Peu de mots, aucun geste inutile.', unlock: 'Combats pièges à haut risque' })
  }
  if (background.style.olympicPath && background.amateurStart.id === 'national-school' && traits.discipline >= 75 && traits.technique >= 70 && traits.notoriety >= 38 && record.wins >= 5) {
    badges.push({ id: 'national-hope', title: 'Espoir national', description: 'Le profil attendu par une fédération ambitieuse.', unlock: 'Qualifications olympiques' })
  }

  return badges
}

function eventIcon(eventId: string): string {
  if (eventId.includes('fight') || eventId === 'short-notice') return '🥊'
  if (eventId.includes('camp') || eventId.includes('prep')) return '🏋️'
  if (eventId.includes('country')) return '🌍'
  if (eventId.includes('studies')) return '🎓'
  if (eventId.includes('entourage') || eventId.includes('family')) return '👨‍👩‍👦'
  if (eventId.includes('sponsor')) return '🤝'
  if (eventId.includes('relationship')) return '❤️'
  if (eventId.includes('injury')) return '🩹'
  if (eventId.includes('regional')) return '🏆'
  if (eventId.includes('rival')) return '🔥'
  if (eventId.includes('external')) return '⚡'
  if (eventId.includes('cross-training')) return '🔀'
  if (eventId.includes('media')) return '🎙️'
  return '◆'
}

function eventsAfterCompletedEvent(refreshedEvents: CareerEvent[], completedEventId: string): CareerEvent[] {
  const refreshedIndex = refreshedEvents.findIndex((careerEvent) => careerEvent.id === completedEventId)
  if (refreshedIndex < 0) return refreshedEvents
  return refreshedEvents.slice(getSafeTimelineResumeIndex(refreshedEvents, refreshedIndex))
}

function createFightRefusalFollowUp(fightOffer: FightOffer, event: CareerEvent): CareerEvent {
  return {
    id: `fight-refusal-follow-up-${fightOffer.key}`,
    year: event.year,
    category: 'Personnel',
    title: 'Le calendrier se réorganise',
    prompt: `Tu as refusé le combat contre ${fightOffer.opponentName}. Cette affiche est retirée de ton calendrier : aucune défaite n’est ajoutée à ton palmarès et ton équipe négocie déjà une nouvelle proposition. Comment utilises-tu ce temps ?`,
    timeCost: 1,
    choices: [
      {
        id: `${fightOffer.key}-refusal-train`,
        text: 'Retourner travailler à la salle sans chercher un remplaçant immédiatement.',
        result: 'Préparation relancée.',
        effects: { discipline: 2, technique: 1 },
        resources: { fatigue: -8, morale: 2 },
        tendencies: { workEthic: 2, professionalism: 1 },
      },
      {
        id: `${fightOffer.key}-refusal-review`,
        text: 'Étudier le classement avec ton équipe avant de choisir la prochaine cible.',
        result: 'Stratégie ajustée.',
        effects: { fightIq: 2, composure: 2 },
        resources: { fatigue: -6 },
        tendencies: { analysis: 2, professionalism: 1 },
      },
      {
        id: `${fightOffer.key}-refusal-public`,
        text: 'Expliquer publiquement que ce combat ne servait pas ta progression.',
        result: 'Refus assumé.',
        effects: { confidence: 2, popularity: 1 },
        resources: { reputation: -1, fatigue: -5 },
        tendencies: { media: 1, risk: 1 },
      },
    ],
  }
}

function createPrivateLeagueNarrative(
  league: LeagueDefinition,
  state: LeagueState,
  identity: FighterIdentity,
  year: number,
  traits: TraitScores,
  mediaNotoriety: number,
  choiceHistory: string[],
): CareerEvent | null {
  const rankedFighters = getRankedFighters(state)
  const champion = rankedFighters.find((fighter) => fighter.displayRank === 1)
  if (!champion) return null

  const closeToTitleShot = getLeagueTitleFightKind(state, true) === 'title-shot'
  const championEventKey = `league-champion-provocation-${league.id}-${champion.id}`
  const championEventSeen = choiceHistory.some((choiceId) => choiceId.startsWith(championEventKey))
  if (closeToTitleShot && !championEventSeen) {
    const championName = fighterFullName(champion)
    return {
      id: championEventKey,
      year,
      category: 'Médias',
      title: `Le champion vous provoque`,
      prompt: `🏆 ${championName}, détenteur de la ceinture du ${league.shortName}, publie une vidéo depuis sa salle : « ${identity.firstName} se rapproche, mais il n’est pas prêt pour cinq minutes avec moi. » Toute la ligue attend votre réponse.`,
      timeCost: 1,
      choices: [
        {
          id: `${championEventKey}-answer-live`,
          text: `Répondre en direct et promettre de lui prendre sa ceinture.`,
          result: `La rivalité devient virale.`,
          effects: { popularity: 5, notoriety: 4, confidence: 3, composure: -2 },
          resources: { reputation: 2, morale: 3 },
          tendencies: { media: 3, risk: 2, infamy: 1 },
          challengeFight: {
            leagueId: league.id,
            fighterId: champion.id,
            fighterName: championName,
            leagueName: league.name,
            leagueShortName: league.shortName,
            opponentRating: champion.rating,
            titleFight: true,
          },
        },
        {
          id: `${championEventKey}-technical-answer`,
          text: `Décortiquer calmement ses faiblesses devant les journalistes.`,
          result: `Votre analyse impressionne.`,
          effects: { fightIq: 3, composure: 3, notoriety: 2, confidence: 1 },
          resources: { reputation: 4 },
          tendencies: { analysis: 3, professionalism: 2, media: 1 },
          challengeFight: {
            leagueId: league.id,
            fighterId: champion.id,
            fighterName: championName,
            leagueName: league.name,
            leagueShortName: league.shortName,
            opponentRating: champion.rating,
            titleFight: true,
          },
        },
        {
          id: `${championEventKey}-ignore`,
          text: `Ne rien répondre et retourner travailler à la salle.`,
          result: `Le silence entretient la tension.`,
          effects: { discipline: 3, technique: 2, notoriety: -1 },
          resources: { fatigue: 3, morale: 1 },
          tendencies: { discretion: 3, workEthic: 2 },
        },
      ],
    }
  }

  const superstarEligible = traits.notoriety >= 58 && (traits.popularity >= 62 || mediaNotoriety >= 45)
  const superstarEventKey = `superstar-music-video-${league.id}`
  const superstarEventSeen = choiceHistory.some((choiceId) => choiceId.startsWith(superstarEventKey))
  if (superstarEligible && !superstarEventSeen) {
    const appearanceFee = Math.round(clamp(30000 + (traits.notoriety - 58) * 3500 + mediaNotoriety * 450, 30000, 260000) / 1000) * 1000
    return {
      id: superstarEventKey,
      year,
      category: 'Médias',
      title: `Une superstar veut vous mettre dans son clip`,
      prompt: `🎬 Kairo Vee, le rappeur américain du moment suivi par 17 millions d’abonnés, veut vous placer au centre de son prochain clip. Son équipe propose ${Math.round(appearanceFee).toLocaleString('fr-FR')} $ pour une journée de tournage entre deux obligations du ${league.shortName}.`,
      timeCost: 1,
      choices: [
        {
          id: `${superstarEventKey}-accept`,
          text: `Accepter le rôle principal et profiter de cette exposition mondiale.`,
          result: `Le clip explose les compteurs.`,
          effects: { popularity: 8, notoriety: 5, confidence: 3 },
          resources: { money: appearanceFee, fatigue: 5, reputation: 3 },
          tendencies: { media: 4, professionalism: -1 },
          moneyCurrency: 'USD',
        },
        {
          id: `${superstarEventKey}-negotiate`,
          text: `Négocier un caméo plus court et une campagne commune sur les réseaux.`,
          result: `Votre image devient une marque.`,
          effects: { popularity: 6, notoriety: 4, fightIq: 1 },
          resources: { money: Math.round(appearanceFee * 0.7), fatigue: 2, reputation: 5 },
          tendencies: { media: 3, professionalism: 2 },
          moneyCurrency: 'USD',
        },
        {
          id: `${superstarEventKey}-decline`,
          text: `Décliner pour préserver entièrement la préparation sportive.`,
          result: `Votre priorité ne fait aucun doute.`,
          effects: { discipline: 3, composure: 2, popularity: -1 },
          resources: { morale: 2, reputation: 2 },
          tendencies: { discretion: 2, professionalism: 3, workEthic: 2 },
        },
      ],
    }
  }

  if (state.season % 2 !== 0) return null
  const eligibleRivals = rankedFighters.filter((fighter) => fighter.id !== champion.id)
  if (eligibleRivals.length === 0) return null
  const rival = eligibleRivals[stableIndex(`${league.id}:${state.season}:${state.playerRank ?? 99}`, eligibleRivals.length)]
  const rivalName = fighterFullName(rival)
  const rivalEventKey = `league-rivalry-${league.id}-${rival.id}`
  if (choiceHistory.some((choiceId) => choiceId.startsWith(rivalEventKey))) return null
  return {
    id: rivalEventKey,
    year,
    category: 'Médias',
    title: `Tension dans les coulisses du ${league.shortName}`,
    prompt: `⚡ ${rivalName}, #${rival.displayRank} du classement, vous croise après une soirée du ${league.name}. Il affirme devant les caméras que votre progression est surévaluée et réclame votre place sur la prochaine carte.`,
    timeCost: 1,
    choices: [
      {
        id: `${rivalEventKey}-faceoff`,
        text: `Accepter le face-à-face et lui dire de signer le contrat.`,
        result: `La ligue tient une nouvelle rivalité.`,
        effects: { confidence: 3, popularity: 4, notoriety: 2 },
        resources: { reputation: 1, morale: 2 },
        tendencies: { risk: 2, media: 2, infamy: 1 },
        challengeFight: {
          leagueId: league.id,
          fighterId: rival.id,
          fighterName: rivalName,
          leagueName: league.name,
          leagueShortName: league.shortName,
          opponentRating: rival.rating,
          titleFight: false,
        },
      },
      {
        id: `${rivalEventKey}-respect`,
        text: `Reconnaître son classement, mais rappeler que la cage décidera.`,
        result: `La tension reste sportive.`,
        effects: { composure: 3, confidence: 2, notoriety: 1 },
        resources: { reputation: 4 },
        tendencies: { professionalism: 3, media: 1 },
        challengeFight: {
          leagueId: league.id,
          fighterId: rival.id,
          fighterName: rivalName,
          leagueName: league.name,
          leagueShortName: league.shortName,
          opponentRating: rival.rating,
          titleFight: false,
        },
      },
      {
        id: `${rivalEventKey}-walk-away`,
        text: `Quitter les caméras sans alimenter sa provocation.`,
        result: `Vous refusez son terrain médiatique.`,
        effects: { discipline: 2, composure: 2, popularity: -1 },
        resources: { morale: 1 },
        tendencies: { discretion: 3, workEthic: 1 },
      },
    ],
  }
}

function createProvocationFightOffer(choice: NonNullable<CareerChoice['challengeFight']>, style: FightingStyle, year: number): CareerEvent {
  const groundStyle = ['mma', 'bjj', 'judo', 'wrestling'].includes(style.id)
  const stake = choice.titleFight
    ? `Combat pour la ceinture du ${choice.leagueShortName}`
    : `Combat classé au ${choice.leagueShortName}`
  const baseFight = {
    opponent: choice.fighterName,
    opponentRating: choice.opponentRating,
  }

  return {
    id: `provocation-fight-${choice.leagueId}-${choice.fighterId}-${year}`,
    year,
    category: 'Sport',
    eventType: 'fight',
    title: stake,
    competitionName: choice.leagueName,
    prompt: `La ligue a entendu votre réponse : ${choice.fighterName} a signé. Le contrat officiel est prêt et le combat peut maintenant être accepté ou refusé.`,
    timeCost: 2,
    choices: [
      {
        id: `provocation-${choice.fighterId}-pressure`,
        text: `Imposer un rythme élevé dès le début du combat.`,
        result: `Le défi est relevé.`,
        fight: { ...baseFight, focus: ['athleticism', 'technique', 'confidence'], bonus: 1, volatility: 0.1 },
        combatApproach: 'pressure',
      },
      {
        id: `provocation-${choice.fighterId}-technical`,
        text: `Construire le combat avec patience et précision.`,
        result: `Le plan est appliqué.`,
        fight: { ...baseFight, focus: ['fightIq', 'defense', 'technique'], bonus: 2, volatility: 0.05 },
        combatApproach: 'technical',
      },
      {
        id: `provocation-${choice.fighterId}-control`,
        text: groundStyle ? `Chercher le contrôle et les phases au sol.` : `Contrôler la distance et gagner les échanges.`,
        result: `Le combat reste maîtrisé.`,
        fight: {
          ...baseFight,
          focus: groundStyle ? ['grappling', 'fightIq', 'composure'] : ['defense', 'fightIq', 'composure'],
          bonus: 1,
          volatility: 0.04,
        },
        combatApproach: groundStyle ? 'grappling' : 'scoring',
      },
    ],
  }
}

const monthNames = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

const visibleTraits: TraitKey[] = [
  'technique',
  'athleticism',
  'fightIq',
  'grappling',
  'wrestling',
  'defense',
  'discipline',
  'composure',
  'resilience',
  'confidence',
  'popularity',
  'notoriety',
]

const uncertaintyStories: Record<CareerCategory | 'Parcours', Record<UncertaintyTone, string[]>> = {
  Sport: {
    positive: ['Un détail imprévu dans la préparation se transforme en avantage.', 'Un partenaire inattendu t’aide à mieux comprendre la situation.', 'Le contexte convient finalement mieux à ton style que prévu.'],
    mixed: ['Le choix produit des progrès, mais ouvre aussi une nouvelle faiblesse.', 'Le résultat reste difficile à lire : certaines choses avancent, d’autres résistent.', 'Cette décision demandera plusieurs mois avant de révéler sa vraie valeur.'],
    negative: ['Un contretemps sportif réduit une partie des bénéfices espérés.', 'La réaction du club est plus froide que prévu.', 'Ton corps assimile mal cette nouvelle charge de travail.'],
  },
  Finances: {
    positive: ['Une petite aide imprévue allège la pression financière.', 'Une dépense prévue coûte finalement moins cher.', 'Ton sérieux convainc quelqu’un de soutenir temporairement ton projet.'],
    mixed: ['Le budget tient, mais laisse très peu de marge pour la suite.', 'La décision résout un problème immédiat sans sécuriser les prochains mois.', 'L’argent gagné s’accompagne de nouvelles obligations.'],
    negative: ['Une dépense oubliée fragilise immédiatement le budget.', 'Le coût réel de la décision dépasse les premières estimations.', 'Une aide promise se retire au dernier moment.'],
  },
  Famille: {
    positive: ['Un proche comprend mieux ton choix qu’il ne le laissait paraître.', 'La discussion renforce un lien important.', 'Un membre de la famille trouve une manière inattendue de t’aider.'],
    mixed: ['La paix revient, mais le sujet n’est pas réellement réglé.', 'Certains proches soutiennent ta décision, d’autres s’en éloignent.', 'Le compromis protège la relation sans satisfaire tout le monde.'],
    negative: ['Un proche vit ta décision comme une trahison.', 'Une tension ancienne revient au pire moment.', 'Le silence familial devient plus lourd que prévu.'],
  },
  Personnel: {
    positive: ['Cette décision te libère d’un poids que tu n’avais jamais nommé.', 'Une rencontre inattendue renforce ta confiance.', 'Tu découvres une maturité nouvelle face à la situation.'],
    mixed: ['Tu avances sans savoir encore ce que cette décision t’a réellement coûté.', 'Le soulagement immédiat laisse place à de nouvelles questions.', 'Cette expérience te change, sans être clairement bonne ou mauvaise.'],
    negative: ['Le choix laisse une tension durable dans ta vie quotidienne.', 'Tu sous-estimes l’impact émotionnel de la situation.', 'Une réaction inattendue fragilise ton moral.'],
  },
  Médias: {
    positive: ['Le public interprète ton geste de la meilleure manière possible.', 'Une publication locale amplifie ton histoire sans la déformer.', 'Ton authenticité attire un soutien inattendu.'],
    mixed: ['Ton image progresse, mais une partie du public comprend le message autrement.', 'L’attention augmente sans que tu puisses encore la contrôler.', 'La visibilité ouvre autant de questions que de portes.'],
    negative: ['Une phrase sortie de son contexte déclenche des critiques.', 'Le public réagit beaucoup plus durement que prévu.', 'Une polémique mineure détourne l’attention de tes performances.'],
  },
  Santé: {
    positive: ['Ton corps récupère mieux que les premières estimations.', 'Le problème révèle une faiblesse qui peut maintenant être corrigée.', 'Une adaptation simple améliore rapidement ton état.'],
    mixed: ['La douleur diminue sans disparaître totalement.', 'La récupération avance, mais le calendrier reste incertain.', 'Le corps répond différemment d’une séance à l’autre.'],
    negative: ['La gêne cache un problème plus sérieux que prévu.', 'La récupération prend du retard.', 'Une compensation physique crée une nouvelle douleur.'],
  },
  Parcours: {
    positive: ['La nouvelle structure voit immédiatement quelque chose de spécial en toi.', 'Un responsable influent décide de défendre personnellement ton dossier.', 'Les premières séances confirment une compatibilité inattendue.'],
    mixed: ['La nouvelle voie semble prometteuse, mais aucune place n’est garantie.', 'Les méthodes conviennent à certaines qualités et exposent d’autres limites.', 'Cette direction reste une possibilité, pas encore une certitude.'],
    negative: ['La structure ne tient pas toutes les promesses annoncées.', 'Ton profil correspond moins bien que prévu à leur méthode.', 'Une rivalité interne complique immédiatement ton intégration.'],
  },
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value))
}

function clampTrait(key: TraitKey, value: number) {
  return clamp(value, key === 'notoriety' ? 0 : 20, 95)
}

function stableIndex(value: string, length: number) {
  let hash = 0
  for (const character of value) hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0
  return Math.abs(hash) % length
}

function getFightSetup(choices: CareerChoice[]): FightSetup | null {
  for (const choice of choices) {
    if (choice.fight) return choice.fight
    if (choice.earlyFinish?.fight) return choice.earlyFinish.fight
  }
  return null
}

function synchronizeFightOpponent(text: string, opponentName: string): string {
  return text.replace(
    /(face à|contre|affronte|affronter|opposé à)\s+[A-ZÀ-ÖØ-Ý][\p{L}'’-]+(?:\s+[A-ZÀ-ÖØ-Ý][\p{L}'’-]+){1,2}/giu,
    `$1 ${opponentName}`,
  )
}

function formatMoney(value: number, countryId: string, currencyOverride?: 'EUR' | 'USD') {
  const profile = currencyOverride
    ? { code: currencyOverride, rate: currencyOverride === 'USD' ? 1.08 : 1 }
    : getCountryContinent(countryId) === 'europe'
      ? { code: 'EUR', rate: 1 }
      : { code: 'USD', rate: 1.08 }
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: profile.code,
    maximumFractionDigits: 0,
  }).format(Math.round(value * profile.rate))
}

function formatCompactMoney(value: number, countryId: string) {
  const profile = getCountryContinent(countryId) === 'europe'
    ? { code: 'EUR', rate: 1 }
    : { code: 'USD', rate: 1.08 }
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: profile.code,
    notation: Math.abs(value * profile.rate) >= 100000 ? 'compact' : 'standard',
    compactDisplay: 'short',
    maximumFractionDigits: 0,
  }).format(Math.round(value * profile.rate))
}

function normalizeContractMoney(value: number, currency?: 'EUR' | 'USD') {
  if (currency !== 'USD') return value
  return Math.round(value / 1.08)
}

function getChoiceMoneyCost(choice: CareerChoice) {
  if (choice.fight || choice.earlyFinish) return 0
  const moneyChange = normalizeContractMoney(choice.resources?.money ?? 0, choice.moneyCurrency)
  return moneyChange < 0 ? Math.abs(moneyChange) : 0
}

function ensureFreeAlternative(event: CareerEvent, choices: CareerChoice[]): CareerChoice[] {
  if (choices.some((choice) => getChoiceMoneyCost(choice) === 0)) return choices

  const fightTemplate = choices.find((choice) => choice.fight)?.fight
  const eventSignature = `${event.id} ${event.title}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const isTrainingEvent = /camp|training|entrain|prepa|preparation/.test(eventSignature)

  const freeAlternative: CareerChoice = fightTemplate
    ? {
        id: `${event.id}-free-alternative`,
        text: 'Combattre avec les moyens déjà disponibles.',
        result: 'Préparation limitée.',
        effects: { fightIq: 1, discipline: 1, confidence: -1 },
        resources: { fatigue: 18, health: -3, morale: -1 },
        tendencies: { workEthic: 2, toughness: 1 },
        fight: {
          ...fightTemplate,
          opponentRating: fightTemplate.opponentRating + 2,
          bonus: (fightTemplate.bonus ?? 0) - 2,
        },
      }
    : isTrainingEvent
      ? {
          id: `${event.id}-free-alternative`,
          text: 'Utiliser les installations du club sans frais.',
          result: 'Moyens du club.',
          effects: { discipline: 1, confidence: -1 },
          resources: { fatigue: 7, morale: -1 },
          tendencies: { workEthic: 2 },
          fightPreparation: 1,
        }
      : {
          id: `${event.id}-free-alternative`,
          text: 'Décliner la dépense et conserver mes moyens.',
          result: 'Budget préservé.',
          effects: { discipline: 1, confidence: -1 },
          resources: { morale: -1 },
          tendencies: { discretion: 2 },
        }

  return [...choices, freeAlternative]
}

function getChoiceNarrativeDirection(choice: CareerChoice): TendencyKey | null {
  const direction = (Object.entries(choice.tendencies ?? {}) as Array<[TendencyKey, number]>)
    .filter(([, value]) => value >= 3)
    .sort((left, right) => right[1] - left[1])[0]
  return direction?.[0] ?? null
}

const financialAssetTitles: Record<string, string> = {
  'property-buy': 'Logement personnel',
  'property-invest': 'Fonds immobiliers diversifiés',
  'property-risk': 'Placement spéculatif',
  'prime-wealth-property': 'Structure immobilière',
  'prime-wealth-diversify': 'Portefeuille diversifié',
  'prime-wealth-home-comfort': 'Résidence principale',
  'veteran-home-buy': 'Villa et espace sportif',
  'veteran-home-modest': 'Bien immobilier',
  'veteran-gym-invest': 'Parts dans une salle',
  'veteran-gym-audit': 'Parts auditées dans une salle',
  'veteran-club-buy': 'Club de combat',
  'veteran-club-partners': 'Parts dans une académie',
  'legacy-gym-owner': 'Salle de sport',
  'legacy-small-business': 'Activité entrepreneuriale',
}

function getFinancialAsset(choice: CareerChoice, acquiredYear: number): FinancialAsset | null {
  const title = financialAssetTitles[choice.id]
    ?? (choice.id.includes('interfight-invest-fund') ? 'Portefeuille diversifié' : undefined)
    ?? (choice.id.includes('interfight-invest-business') ? 'Participation dans une entreprise' : undefined)
  const investedAmount = getChoiceMoneyCost(choice)
  return title && investedAmount > 0 ? { id: choice.id, title, investedAmount, acquiredYear } : null
}

function resolveUncertainty(
  choice: CareerChoice,
  traits: TraitScores,
  destinyTier: DestinyTier,
  category: CareerCategory | 'Parcours',
): UncertaintyOutcome {
  const relevantTraits = (Object.entries(choice.effects ?? {}) as Array<[TraitKey, number]>)
    .filter(([, value]) => value !== 0)
    .map(([key]) => key)
  const fallbackTraits: TraitKey[] = ['composure', 'resilience', 'fightIq', 'discipline', 'confidence']
  const consideredTraits = relevantTraits.length > 0 ? relevantTraits : fallbackTraits
  const attributeAverage = consideredTraits.reduce((total, key) => total + traits[key], 0) / consideredTraits.length
  const attributeModifier = clamp((attributeAverage - 50) / 180, -0.15, 0.15)
  const destinyModifier = destinyTier === 'god-roll' ? 0.065 : destinyTier === 'favored' ? 0.025 : 0
  const quality = random() + attributeModifier + destinyModifier
  const tone: UncertaintyTone = quality < 0.36 ? 'negative' : quality > 0.78 ? 'positive' : 'mixed'
  const storyPool = uncertaintyStories[category][tone]
  const selectedTrait = consideredTraits[Math.floor(random() * consideredTraits.length)]
  const traitMagnitude = tone === 'mixed' ? 0 : tone === 'positive' ? 2 + Math.floor(random() * 3) : -(3 + Math.floor(random() * 4))
  const traitEffects: TraitEffects = traitMagnitude === 0 ? {} : { [selectedTrait]: traitMagnitude }
  const resourceEffects: ResourceEffects = {}

  if (tone !== 'mixed') {
    const direction = tone === 'positive' ? 1 : -1
    if (category === 'Finances') {
      const financialStake = Math.abs(choice.resources?.money ?? 0)
      resourceEffects.money = direction * Math.max(150, Math.round(financialStake * (tone === 'positive' ? 0.08 : 0.18)))
    }
    if (category === 'Famille') resourceEffects.family = direction * (4 + Math.floor(random() * 5))
    if (category === 'Santé') resourceEffects.health = direction * (4 + Math.floor(random() * 6))
    if (category === 'Sport' || category === 'Médias' || category === 'Parcours') resourceEffects.reputation = direction * (3 + Math.floor(random() * 5))
    if (category === 'Personnel') resourceEffects.morale = direction * (4 + Math.floor(random() * 6))
    resourceEffects.fatigue = tone === 'positive' ? -3 : 6
  }

  return {
    tone,
    label: tone === 'positive' ? 'Bonne surprise' : tone === 'negative' ? 'Contretemps' : 'Effet mitigé',
    text: storyPool[Math.floor(random() * storyPool.length)],
    traitEffects,
    resourceEffects,
  }
}

function deriveEarnedTraits(
  traits: TraitScores,
  tendencies: Tendencies,
  record: { wins: number; losses: number },
  secondarySports: string[],
  combatArchetypeId?: string | null,
): EarnedTrait[] {
  const earned: EarnedTrait[] = []
  const totalFights = record.wins + record.losses

  if (tendencies.workEthic >= 8 && traits.discipline >= 70 && record.wins >= 3) {
    earned.push({ id: 'hard-worker', title: 'Bosseur acharné', description: 'Il progresse grâce à une capacité rare à supporter le travail quotidien.' })
  }
  if (tendencies.analysis >= 8 && traits.fightIq >= 70 && totalFights >= 4) {
    earned.push({ id: 'student', title: 'Élève du combat', description: 'Chaque expérience devient une information réutilisable.' })
  }
  if (tendencies.risk >= 9 && traits.confidence >= 68 && totalFights >= 4) {
    earned.push({ id: 'reckless', title: 'Tête brûlée', description: 'Il accepte les situations que la plupart des combattants évitent.' })
  }
  if (tendencies.familyFirst >= 10 && traits.resilience >= 68 && totalFights >= 4) {
    earned.push({ id: 'family-pillar', title: 'Pilier familial', description: 'Sa famille constitue sa force autant que sa responsabilité.' })
  }
  if (tendencies.media >= 10 && traits.popularity >= 72 && traits.notoriety >= 48 && record.wins >= 3) {
    earned.push({ id: 'showman', title: 'Showman', description: 'Il sait transformer un combat en événement attendu.' })
  }
  if (tendencies.discretion >= 9 && traits.discipline >= 70 && totalFights >= 4) {
    earned.push({ id: 'shadow', title: 'Combattant de l’ombre', description: 'Peu visible hors de la salle, il laisse ses performances parler.' })
  }
  if (tendencies.toughness >= 9 && traits.resilience >= 72 && totalFights >= 4 && record.losses >= 1) {
    earned.push({ id: 'hard-to-break', title: 'Dur au mal', description: 'La douleur et les conditions difficiles modifient rarement son intention.' })
  }
  if (tendencies.specialization >= 11 && Math.max(traits.technique, traits.grappling) >= 74 && record.wins >= 4) {
    earned.push({ id: 'specialist', title: 'Spécialiste précoce', description: 'Sa discipline d’origine possède déjà une profondeur inhabituelle.' })
  }
  if (tendencies.versatility >= 11 && traits.fightIq >= 72 && secondarySports.length >= 2 && totalFights >= 4) {
    earned.push({ id: 'technical-nomad', title: 'Nomade technique', description: 'Il relie rapidement les méthodes venues de disciplines différentes.' })
  }
  if (tendencies.professionalism >= 12 && traits.discipline >= 75 && record.wins >= 5) {
    earned.push({ id: 'exemplary-pro', title: 'Professionnel exemplaire', description: 'Préparation, engagements et récupération sont traités avec le même sérieux.' })
  }

  if (combatArchetypeId === 'boxing-slugger' && traits.athleticism >= 72 && record.wins >= 5) {
    earned.push({ id: 'natural-finisher', title: 'Finisseur naturel', description: 'Sa puissance et son instinct rendent chaque échange dangereux jusqu’à la dernière seconde.' })
  }
  if (['boxing-wasp', 'striking-mobile'].includes(combatArchetypeId ?? '') && traits.defense >= 74 && traits.athleticism >= 70 && totalFights >= 6) {
    earned.push({ id: 'untouchable', title: 'Insaisissable', description: 'Ses déplacements obligent les adversaires à combattre dans le vide.' })
  }
  if (['boxing-mathematician', 'mma-fly', 'grappling-controller'].includes(combatArchetypeId ?? '') && traits.fightIq >= 75 && traits.composure >= 70 && record.wins >= 5) {
    earned.push({ id: 'score-master', title: 'Maître du score', description: 'Il comprend exactement ce qu’il faut gagner, minute après minute.' })
  }
  if (['boxing-counterpuncher', 'striking-technician', 'mma-striking-specialist', 'mma-ground-specialist-cross-striking', 'mma-striking-specialist-cross-ground'].includes(combatArchetypeId ?? '') && traits.fightIq >= 76 && traits.defense >= 72 && record.wins >= 5) {
    earned.push({ id: 'counter-eye', title: 'Œil du contre', description: 'Une faute adverse suffit pour déclencher une réponse parfaitement placée.' })
  }
  if (['boxing-pressure', 'mma-warrior'].includes(combatArchetypeId ?? '') && traits.resilience >= 75 && tendencies.toughness >= 10 && record.wins >= 5) {
    earned.push({ id: 'relentless-pressure', title: 'Pression constante', description: 'Son rythme transforme progressivement chaque combat en épreuve de survie.' })
  }
  if (['mma-technician', 'mma-complete', 'mma-striking-specialist', 'mma-ground-specialist-cross-striking', 'mma-striking-specialist-cross-ground'].includes(combatArchetypeId ?? '') && traits.technique >= 76 && tendencies.versatility >= 10 && record.wins >= 5) {
    earned.push({ id: 'creative-arsenal', title: 'Arsenal créatif', description: 'Il trouve des enchaînements que peu de combattants savent anticiper.' })
  }
  if (['mma-cobra', 'grappling-hunter', 'mma-ground-specialist', 'mma-ground-specialist-cross-striking', 'mma-striking-specialist-cross-ground'].includes(combatArchetypeId ?? '') && traits.grappling >= 77 && record.wins >= 5) {
    earned.push({ id: 'ground-predator', title: 'Prédateur au sol', description: 'La moindre transition peut devenir une soumission décisive.' })
  }

  return earned
}

function createPathOpportunity(
  style: FightingStyle,
  traits: TraitScores,
  tendencies: Tendencies,
  resources: Resources,
  record: { wins: number; losses: number },
  seenOpportunityIds: string[],
  currentPath: string,
  mmaPathUnlocked: boolean,
  narrativeBadges: NarrativeBadge[],
  careerLevel: CareerLevel,
): PathOpportunity {
  const opportunities: Array<{ id: string; title: string; prompt: string; source: string; path: string; effects: TraitEffects; resources: ResourceEffects; tendencies: TendencyEffects }> = []

  if (style.olympicPath && traits.discipline >= 62 && record.wins >= 2 && !currentPath.toLowerCase().includes('nationale')) {
    opportunities.push({
      id: 'national-program',
      title: 'Le programme fédéral',
      prompt: `Tes résultats et ta discipline attirent un programme national de ${style.shortName}. Il propose un calendrier entièrement tourné vers les sélections internationales.`,
      source: 'Fédération nationale',
      path: `Programme national de ${style.shortName}`,
      effects: { discipline: 7, technique: 5, athleticism: 3, notoriety: 8, composure: -2, confidence: -2 },
      resources: { reputation: 10, money: -250, fatigue: 12, family: -4 },
      tendencies: { professionalism: 5, specialization: 4, workEthic: 3 },
    })
  }

  if (style.id !== 'mma' && !currentPath.toLowerCase().includes('mma') && mmaPathUnlocked && tendencies.versatility >= 5 && record.wins >= 1) {
    opportunities.push({
      id: 'mma-academy',
      title: 'Une académie MMA te suit',
      prompt: `Une académie a observé ta capacité à relier les différentes phases du combat. Elle veut accélérer ta transition vers un parcours MMA complet.`,
      source: 'Académie MMA régionale',
      path: 'Académie MMA — parcours polyvalent',
      effects: { fightIq: 7, defense: 5, athleticism: 4, discipline: 2, notoriety: 10, technique: -3 },
      resources: { reputation: 9, money: -300, fatigue: 14, family: -3 },
      tendencies: { versatility: 6, risk: 2, professionalism: 3 },
    })
  }

  if (tendencies.specialization >= 2 || traits.technique >= 59) {
    opportunities.push({
      id: 'specialist-center',
      title: 'La voie du spécialiste',
      prompt: `Un entraîneur reconnu pense que ta maîtrise de ${style.shortName} peut t’emmener beaucoup plus loin si tu acceptes de concentrer toute ta saison sur cette discipline.`,
      source: `Centre international de ${style.shortName}`,
      path: `Circuit international spécialisé — ${style.shortName}`,
      effects: { technique: 7, defense: 4, fightIq: 3, notoriety: 8, athleticism: -2 },
      resources: { reputation: 8, money: -220, fatigue: 10, family: -2 },
      tendencies: { specialization: 6, workEthic: 3, professionalism: 2 },
    })
  }

  if (traits.popularity >= 56 || resources.reputation >= 15 || record.wins >= 2) {
    opportunities.push({
      id: 'regional-promoter',
      title: 'Le promoteur veut accélérer',
      prompt: 'Un promoteur régional propose davantage de combats, de meilleures affiches et une progression plus rapide. Il attend des résultats immédiats.',
      source: 'Promotion régionale',
      path: 'Circuit promotionnel accéléré',
      effects: { popularity: 3, confidence: 2, composure: -1 },
      resources: { money: 180, reputation: 5, fatigue: 7 },
      tendencies: { media: 2, risk: 2 },
    })
  }

  if (tendencies.familyFirst >= 4) {
    opportunities.push({
      id: 'local-project',
      title: 'Le projet du club local',
      prompt: 'Ton premier cercle veut construire une équipe autour de toi. Les moyens resteront limités, mais tu deviendrais le visage d’un projet collectif.',
      source: 'Club et communauté locale',
      path: 'Projet local — fighter principal',
      effects: { resilience: 3, confidence: 2, popularity: 1 },
      resources: { family: 7, morale: 5, reputation: 2 },
      tendencies: { familyFirst: 3, specialization: 1 },
    })
  }

  if (narrativeBadges.some((badge) => badge.id === 'bad-boy') && currentPath.toLowerCase().includes('mma') && careerLevel.id === 'mma-elite') {
    opportunities.push({
      id: 'apex-baddest-belt',
      title: 'La ceinture Apex Baddest',
      prompt: 'Ton histoire, tes rivalités et ton style imprévisible poussent Apex à proposer un combat spécial entre les deux figures les plus dangereuses du moment.',
      source: 'Apex Fighting Championship',
      path: 'Combat pour la ceinture Apex Baddest',
      effects: { notoriety: 10, confidence: 5, popularity: 5, composure: -2 },
      resources: { reputation: 8, fatigue: 8 },
      tendencies: { media: 4, risk: 4, infamy: 2 },
    })
  }

  if (narrativeBadges.some((badge) => badge.id === 'golden-child') && careerLevel.id === 'national') {
    opportunities.push({
      id: 'international-youth-selection',
      title: 'La sélection internationale jeunes',
      prompt: 'La fédération veut faire de toi le visage de sa nouvelle génération lors d’un tournoi international très exposé.',
      source: 'Sélection nationale jeunes',
      path: 'Programme international jeunes',
      effects: { notoriety: 7, discipline: 4, technique: 3, confidence: -2 },
      resources: { reputation: 7, fatigue: 8, family: -2 },
      tendencies: { professionalism: 4, specialization: 3 },
    })
  }

  if (narrativeBadges.some((badge) => badge.id === 'peoples-champion') && resources.reputation >= 20) {
    opportunities.push({
      id: 'community-main-event',
      title: 'Le combat du quartier',
      prompt: 'Une soirée caritative veut te placer en tête d’affiche devant ceux qui ont suivi tes débuts.',
      source: 'Collectif sportif local',
      path: 'Main event communautaire',
      effects: { notoriety: 6, popularity: 5, composure: 2 },
      resources: { family: 7, reputation: 6, fatigue: 5 },
      tendencies: { familyFirst: 3, media: 2 },
    })
  }

  const unseenOpportunities = opportunities.filter(
    (opportunity) => !seenOpportunityIds.includes(opportunity.id) && opportunity.path !== currentPath,
  )

  if (unseenOpportunities.length === 0) {
    opportunities.push({
      id: `independent-academy-${seenOpportunityIds.length}`,
      title: 'Un nouveau club ouvre ses portes',
      prompt: 'Une jeune structure multidisciplinaire cherche des combattants à développer sur plusieurs saisons, sans promettre de raccourci.',
      source: 'Nouvelle académie indépendante',
      path: 'Académie indépendante en développement',
      effects: { fightIq: 2, discipline: 2, resilience: 1 },
      resources: { money: -60, reputation: 2 },
      tendencies: { versatility: 1, professionalism: 1 },
    })
  }

  const availableOpportunities = opportunities.filter(
    (opportunity) => !seenOpportunityIds.includes(opportunity.id) && opportunity.path !== currentPath,
  )
  const selected = availableOpportunities[Math.floor(random() * availableOpportunities.length)]

  return {
    id: selected.id,
    title: selected.title,
    prompt: selected.prompt,
    source: selected.source,
    choices: [
      {
        id: 'accept-path',
        text: 'Accepter cette nouvelle direction.',
        result: `Tu rejoins ${selected.path}. Cette décision redessine la prochaine partie de ta carrière.`,
        pathName: selected.path,
        effects: selected.effects,
        resources: selected.resources,
        tendencies: selected.tendencies,
      },
      {
        id: 'trial-path',
        text: 'Demander une période d’essai.',
        result: `Tu testes les méthodes de ${selected.source} sans abandonner immédiatement ta route actuelle.`,
        pathName: `Période d’essai — ${selected.path}`,
        effects: { fightIq: 3, composure: 2, discipline: 1 },
        resources: { money: -100, fatigue: 5, reputation: 2 },
        tendencies: { analysis: 2, versatility: 2, professionalism: 1 },
      },
      {
        id: 'decline-path',
        text: 'Refuser et poursuivre le projet actuel.',
        result: 'Tu déclines la proposition. La stabilité devient elle-même un choix de carrière.',
        effects: { discipline: 1, confidence: 1 },
        resources: { family: 2, reputation: -1 },
        tendencies: { specialization: 1, professionalism: 1 },
      },
    ],
  }
}

function CareerGame({ identity, style, physical, background, initialTraits, onReturnToMenu }: CareerGameProps) {
  const [savedProgress] = useState(loadCareerProgress)
  useState(() => {
    if (savedProgress?.random) restoreRandom(savedProgress.random)
    return true
  })
  const [savedTimelineRepair] = useState(() => {
    if (!savedProgress) return null
    const sourceEvents = savedProgress.adultEvents ?? savedProgress.youthEvents
    if (!sourceEvents?.some((event) => event.fightSequence)) return null
    const amateurRepair = !savedProgress.isProfessional
      ? collapseAmateurFightTimeline(sourceEvents, savedProgress.eventIndex)
      : { events: sourceEvents, eventIndex: savedProgress.eventIndex }
    const sequenceRepair = repairFightTimeline(amateurRepair.events, amateurRepair.eventIndex)
    const repaired = !savedProgress.isProfessional || sequenceRepair.repaired
    if (!repaired) return null
    return {
      events: sequenceRepair.events,
      eventIndex: sequenceRepair.eventIndex,
      timeline: savedProgress.adultEvents ? 'adult' as const : 'youth' as const,
    }
  })
  const [eventIndex, setEventIndex] = useState(savedTimelineRepair?.eventIndex ?? savedProgress?.eventIndex ?? 0)
  const [traits, setTraits] = useState(savedProgress?.traits ?? initialTraits)
  const [attributeBalanceVersion, setAttributeBalanceVersion] = useState(savedProgress?.attributeBalanceVersion ?? 0)
  const [resources, setResources] = useState(savedProgress?.resources ?? initialResources)
  const [tendencies, setTendencies] = useState(savedProgress?.tendencies ?? (() => initialTendenciesFor(background.amateurStart.id))())
  const [amateurRecord, setAmateurRecord] = useState<CombatRecord>(savedProgress?.amateurRecord ?? { wins: 0, losses: 0 })
  const [streetFightRecord, setStreetFightRecord] = useState<CombatRecord>(savedProgress?.streetFightRecord ?? { wins: 0, losses: 0 })
  const [professionalRecord, setProfessionalRecord] = useState<CombatRecord>(savedProgress?.professionalRecord ?? { wins: 0, losses: 0 })
  const [archivedDisciplineRecords, setArchivedDisciplineRecords] = useState<ArchivedDisciplineRecord[]>(savedProgress?.archivedDisciplineRecords ?? [])
  const [financialAssets, setFinancialAssets] = useState<FinancialAsset[]>(savedProgress?.financialAssets ?? [])
  const [isProfessional, setIsProfessional] = useState(savedProgress?.isProfessional ?? false)
  const [contractStatus, setContractStatus] = useState<'none' | 'active' | 'probation' | 'cancelled'>(savedProgress?.contractStatus ?? 'none')
  const [professionalLossStreak, setProfessionalLossStreak] = useState(savedProgress?.professionalLossStreak ?? 0)
  const [fightPreparationBonus, setFightPreparationBonus] = useState(savedProgress?.fightPreparationBonus ?? 0)
  const [sportingNotoriety, setSportingNotoriety] = useState(savedProgress?.sportingNotoriety ?? 0)
  const [mediaNotoriety, setMediaNotoriety] = useState(savedProgress?.mediaNotoriety ?? 0)
  const [honours, setHonours] = useState<CareerHonour[]>(savedProgress?.honours ?? [])
  const record = isProfessional ? professionalRecord : amateurRecord
  const archivedRecordTotals = archivedDisciplineRecords.reduce((total, discipline) => ({
    wins: total.wins + discipline.amateurRecord.wins + discipline.professionalRecord.wins,
    losses: total.losses + discipline.amateurRecord.losses + discipline.professionalRecord.losses,
  }), { wins: 0, losses: 0 })
  const lifetimeRecord = {
    wins: streetFightRecord.wins + amateurRecord.wins + professionalRecord.wins + archivedRecordTotals.wins,
    losses: streetFightRecord.losses + amateurRecord.losses + professionalRecord.losses + archivedRecordTotals.losses,
  }
  const [lastFightWon, setLastFightWon] = useState<boolean | null>(savedProgress?.lastFightWon ?? null)
  const [monthsElapsed, setMonthsElapsed] = useState(
    clampCareerMonthsElapsed(savedProgress?.monthsElapsed ?? 0),
  )
  const [resolution, setResolution] = useState<Resolution | null>(savedTimelineRepair ? null : savedProgress?.resolution ?? null)
  const [finished, setFinished] = useState(savedProgress?.finished ?? false)
  const [retirementScore, setRetirementScore] = useState<number | null>(savedProgress?.retirementScore ?? null)
  const [currentPath, setCurrentPath] = useState(savedProgress?.currentPath ?? background.amateurStart.title)
  const [residenceCountryId, setResidenceCountryId] = useState(savedProgress?.residenceCountryId ?? background.country.id)
  const [residenceCountryName, setResidenceCountryName] = useState(savedProgress?.residenceCountryName ?? background.country.title)
  const [residenceCity, setResidenceCity] = useState(savedProgress?.residenceCity ?? background.homeCity)
  const [interlude, setInterlude] = useState<Interlude | null>(null)
  const [seenOpportunityIds, setSeenOpportunityIds] = useState<string[]>(savedProgress?.seenOpportunityIds ?? [])
  const [secondarySports, setSecondarySports] = useState<string[]>(savedProgress?.secondarySports ?? [])
  const [mmaPathUnlocked, setMmaPathUnlocked] = useState(savedProgress?.mmaPathUnlocked ?? (background.style.id === 'mma' || background.amateurStart.id === 'mma-mentor'))
  const [activeStyle, setActiveStyle] = useState(() => fightingStyles.find((candidate) => candidate.id === savedProgress?.activeStyleId) ?? style)
  const careerTrack = useMemo(() => getCareerTrack(activeStyle), [activeStyle])
  const [careerLevelIndex, setCareerLevelIndex] = useState(() =>
    normalizeCareerLevelIndexForStatus(
      careerTrack,
      activeStyle.id,
      savedProgress?.careerLevelIndex ?? 0,
      savedProgress?.isProfessional ?? false,
    ),
  )
  const [choiceHistory, setChoiceHistory] = useState<string[]>(savedProgress?.choiceHistory ?? [])
  const [seenNarrativeKeys, setSeenNarrativeKeys] = useState<string[]>(savedProgress?.seenNarrativeKeys ?? [])
  const [internationalWins, setInternationalWins] = useState(savedProgress?.internationalWins ?? 0)

  useEffect(() => {
    setCareerLevelIndex((currentIndex) =>
      normalizeCareerLevelIndexForStatus(careerTrack, activeStyle.id, currentIndex, isProfessional),
    )
  }, [activeStyle.id, careerTrack, isProfessional])
  const [acceptedFightOfferKeys, setAcceptedFightOfferKeys] = useState<string[]>(savedProgress?.acceptedFightOfferKeys ?? [])
  const [acceptedFightRolls, setAcceptedFightRolls] = useState<Record<string, number>>(savedProgress?.acceptedFightRolls ?? {})
  const [acceptedFightChances, setAcceptedFightChances] = useState<Record<string, number>>(savedProgress?.acceptedFightChances ?? {})
  const [fightRefusalStreak, setFightRefusalStreak] = useState(savedProgress?.fightRefusalStreak ?? 0)
  const [combatArchetypeId, setCombatArchetypeId] = useState<string | null>(savedProgress?.combatArchetypeId ?? null)
  const [leagueStates, setLeagueStates] = useState<Record<string, LeagueState>>(savedProgress?.leagueStates ?? {})
  const [calledOutFighterIds, setCalledOutFighterIds] = useState<Record<string, string>>(savedProgress?.calledOutFighterIds ?? {})
  const [youthEvents, setYouthEvents] = useState<CareerEvent[]>(() => {
    const generatedEvents = savedTimelineRepair?.timeline === 'youth'
      ? savedTimelineRepair.events
      : savedProgress?.youthEvents ?? buildCareerEvents(background)
    if (savedProgress?.combatArchetypeId || savedProgress?.adultEvents) return generatedEvents
    const insertionIndex = savedProgress
      ? (savedTimelineRepair?.eventIndex ?? savedProgress.eventIndex) + (!savedTimelineRepair && savedProgress.resolution ? 1 : 0)
      : 2
    return insertMissingCombatArchetypeEvent(generatedEvents, style, insertionIndex)
  })
  const [adultEvents, setAdultEvents] = useState<CareerEvent[] | null>(() => {
    const generatedEvents = savedTimelineRepair?.timeline === 'adult'
      ? savedTimelineRepair.events
      : savedProgress?.adultEvents ?? null
    if (!generatedEvents || !savedProgress || savedProgress.combatArchetypeId) return generatedEvents
    const insertionIndex = (savedTimelineRepair?.eventIndex ?? savedProgress.eventIndex) + (!savedTimelineRepair && savedProgress.resolution ? 1 : 0)
    return insertMissingCombatArchetypeEvent(generatedEvents, style, insertionIndex)
  })
  const [careerArc, setCareerArc] = useState<'adult' | 'prime' | 'veteran'>(savedProgress?.careerArc ?? 'adult')
  const [destinyTier] = useState<DestinyTier>(() => {
    if (savedProgress?.destinyTier) return savedProgress.destinyTier
    const roll = random()
    if (roll < 0.01) return 'god-roll'
    if (roll < 0.13) return 'favored'
    return 'standard'
  })
  const currentBackground = useMemo<CareerBackground>(() => ({
    ...background,
    residenceCountryId,
    residenceCountryName,
    residenceCity,
  }), [background, residenceCountryId, residenceCountryName, residenceCity])

  useEffect(() => {
    if (attributeBalanceVersion >= 1) return
    setTraits((current) => capLegacyAttributeScores(
      current,
      careerTrack[careerLevelIndex].id,
      destinyTier,
    ))
    setAttributeBalanceVersion(1)
  }, [attributeBalanceVersion, careerLevelIndex, careerTrack, destinyTier])

  useEffect(() => {
    const progress: CareerProgressSave = {
      eventIndex, traits, attributeBalanceVersion, resources, tendencies, amateurRecord, streetFightRecord, professionalRecord, archivedDisciplineRecords, financialAssets, isProfessional,
      contractStatus, professionalLossStreak, fightPreparationBonus, sportingNotoriety, mediaNotoriety,
      honours, lastFightWon, monthsElapsed, resolution, finished, retirementScore, currentPath,
      residenceCountryId, residenceCountryName, residenceCity,
      seenOpportunityIds, secondarySports, mmaPathUnlocked, activeStyleId: activeStyle.id,
      careerLevelIndex, choiceHistory, seenNarrativeKeys, internationalWins, acceptedFightOfferKeys, acceptedFightRolls, acceptedFightChances, fightRefusalStreak, combatArchetypeId, leagueStates, calledOutFighterIds,
      youthEvents, adultEvents, careerArc, destinyTier,
      random: getRandomState(),
    }
    localStorage.setItem(progressSaveKey, JSON.stringify(progress))
  }, [eventIndex, traits, attributeBalanceVersion, resources, tendencies, amateurRecord, streetFightRecord, professionalRecord, archivedDisciplineRecords, financialAssets, isProfessional, contractStatus, professionalLossStreak, fightPreparationBonus, sportingNotoriety, mediaNotoriety, honours, lastFightWon, monthsElapsed, resolution, finished, retirementScore, currentPath, residenceCountryId, residenceCountryName, residenceCity, seenOpportunityIds, secondarySports, mmaPathUnlocked, activeStyle, careerLevelIndex, choiceHistory, seenNarrativeKeys, internationalWins, acceptedFightOfferKeys, acceptedFightRolls, acceptedFightChances, fightRefusalStreak, combatArchetypeId, leagueStates, calledOutFighterIds, youthEvents, adultEvents, careerArc, destinyTier])

  const events = adultEvents ?? youthEvents

  useEffect(() => {
    const repairedTimeline = repairFightTimeline(events, eventIndex)
    if (!repairedTimeline.repaired) return
    if (adultEvents) setAdultEvents(repairedTimeline.events)
    else setYouthEvents(repairedTimeline.events)
    setEventIndex(repairedTimeline.eventIndex)
    setResolution(null)
  }, [adultEvents, eventIndex, events, youthEvents])

  const safeEventIndex = events.length > 0 ? clamp(eventIndex, 0, events.length - 1) : 0
  useEffect(() => {
    if (events.length === 0 || eventIndex === safeEventIndex) return
    setEventIndex(safeEventIndex)
    setResolution(null)
  }, [eventIndex, events.length, safeEventIndex])

  const event = events[safeEventIndex]
  const streetCareerOrigin = isStreetFightBackground(background)
  const isStreetFightEvent = event.id.startsWith('street-fight-') || event.id === 'street-return-offer'
  const isUnofficialFightEvent = isStreetFightEvent || event.id === 'street-cage-audition'
  const streetPathActive = streetCareerOrigin
    && !adultEvents
    && !isProfessional
    && !choiceHistory.includes('street-contract-refuse')
  const earnedTraits = useMemo(
    () => deriveEarnedTraits(traits, tendencies, lifetimeRecord, secondarySports, combatArchetypeId),
    [traits, tendencies, streetFightRecord, amateurRecord, professionalRecord, archivedDisciplineRecords, secondarySports, combatArchetypeId],
  )
  const narrativeBadges = useMemo(
    () => deriveNarrativeBadges(background, traits, tendencies, lifetimeRecord, secondarySports, choiceHistory),
    [background, traits, tendencies, streetFightRecord, amateurRecord, professionalRecord, secondarySports, choiceHistory],
  )
  const eventChoices = event.winChoices && event.lossChoices
    ? lastFightWon === false ? event.lossChoices : event.winChoices
    : event.choices

  const totalMonth = CAREER_START_MONTH_INDEX + monthsElapsed
  const currentAge = getCareerAge(monthsElapsed)

  useEffect(() => {
    if (!adultEvents || isProfessional || finished || contractStatus === 'active' || contractStatus === 'probation') return
    const currentEventId = adultEvents[safeEventIndex]?.id ?? ''
    if (/contract|breakthrough/.test(currentEventId)) return

    const meritOffer = createMeritProfessionalContractOffer({
      background: currentBackground,
      style: activeStyle,
      traits,
      record: amateurRecord,
      secondarySports,
      currentPath,
      mmaPathUnlocked,
      isProfessional,
      contractStatus,
      money: resources.money,
      sportingNotoriety,
      mediaNotoriety,
      choiceHistory,
      currentAge,
      currentCareerLevelId: careerTrack[careerLevelIndex]?.id,
      honours,
      rareTraitId: identity.rareTrait?.id,
      destinyTier,
      combatArchetypeId,
    })
    if (!meritOffer || adultEvents.some((careerEvent) => careerEvent.id === meritOffer.id)) return

    setAdultEvents((currentEvents) => {
      if (!currentEvents || currentEvents.some((careerEvent) => careerEvent.id === meritOffer.id)) return currentEvents
      const insertionIndex = getFightSafeInsertionIndex(currentEvents, Math.min(currentEvents.length, safeEventIndex + 1))
      return [
        ...currentEvents.slice(0, insertionIndex),
        meritOffer,
        ...currentEvents.slice(insertionIndex).filter((careerEvent) => careerEvent.id !== 'adult-first-contract'),
      ]
    })
  }, [activeStyle, adultEvents, amateurRecord, careerLevelIndex, careerTrack, choiceHistory, combatArchetypeId, contractStatus, currentAge, currentBackground, currentPath, destinyTier, finished, honours, identity.rareTrait?.id, isProfessional, mediaNotoriety, mmaPathUnlocked, resources.money, safeEventIndex, secondarySports, sportingNotoriety, traits])

  const currentMonth = monthNames[totalMonth % 12]
  const currentCalendarYear = 2026 + Math.floor(totalMonth / 12)
  const currentLeagueMonth = currentCalendarYear * 12 + (totalMonth % 12)
  const eventTone = getEventTone(event.id)
  const competitionLocale = getCompetitionLocaleForLocation(residenceCountryId, residenceCountryName, activeStyle)
  const competitionTitle = getEventCompetitionTitle(event, careerTrack[careerLevelIndex])
  const competitionScope = getEventCompetitionScope(event, careerTrack[careerLevelIndex], competitionLocale)
  const competitionPresentation = competitionScopes[competitionScope]
  const sceneVisual = getSceneVisual({
    event,
    styleId: activeStyle.id,
    countryId: residenceCountryId,
    originId: background.origin.id,
    adolescenceId: background.adolescence.id,
    amateurStartId: background.amateurStart.id,
    careerLevel: careerTrack[careerLevelIndex],
    fightWon: resolution?.fightWon ?? null,
    health: resources.health,
    age: currentAge,
    money: resources.money,
    notoriety: traits.notoriety,
    isProfessional,
  })
  const fightSetup = getFightSetup(eventChoices)
  const fightOfferKey = `${event.fightSequence?.id ?? event.id}:${currentCalendarYear}`
  const isMajorFight = Boolean(fightSetup && /ceinture|championnat du monde|mondial|monde|finale|jeux|grand slam|masters|apex|utc|wbc/i.test(`${event.id} ${event.title}`))
  const rankedLeague = getActiveLeague(activeStyle.id, careerTrack[careerLevelIndex].id)
  const activeLeague = isProfessional && contractStatus === 'cancelled' ? null : rankedLeague
  const displayedCareerLevel = streetPathActive
    ? { ...careerTrack[careerLevelIndex], title: 'Circuit clandestin · combats de rue' }
    : contractStatus === 'cancelled' && rankedLeague
      ? { ...careerTrack[careerLevelIndex], title: 'Agent libre · circuit professionnel' }
      : careerTrack[careerLevelIndex]
  const currentLeagueState = activeLeague
    ? (() => {
        const state = leagueStates[activeLeague.id] ?? createLeagueState(activeLeague, currentCalendarYear)
        const eligibleState = normalizeLeagueRankingEligibility(state, professionalRecord)
        if (eligibleState.playerIsChampion !== undefined) return eligibleState
        const normalizedLeagueName = activeLeague.name.toLocaleLowerCase('fr-FR')
        const ownsLeagueTitle = honours.some((honour) => honour.title.toLocaleLowerCase('fr-FR').includes(normalizedLeagueName))
        return { ...eligibleState, playerIsChampion: eligibleState.playerRank === 1 && ownsLeagueTitle }
      })()
    : null
  useEffect(() => {
    if (!activeLeague) return
    setLeagueStates((current) => {
      const existingState = current[activeLeague.id]
      const baseState = existingState ?? createLeagueState(activeLeague, currentCalendarYear)
      const advancedState = advanceLeagueState(
        baseState,
        activeLeague,
        currentLeagueMonth,
        `${identity.firstName}:${identity.lastName}:${activeLeague.id}`,
      )
      if (existingState === advancedState) return current
      return { ...current, [activeLeague.id]: advancedState }
    })
  }, [activeLeague?.id, currentCalendarYear, currentLeagueMonth, identity.firstName, identity.lastName])
  useEffect(() => {
    const reconciledStatus = reconcileRankedLeagueContract(
      contractStatus,
      professionalRecord,
      professionalLossStreak,
      Boolean(activeLeague),
    )
    if (reconciledStatus !== contractStatus) setContractStatus(reconciledStatus)
  }, [activeLeague?.id, contractStatus, professionalLossStreak, professionalRecord])
  const fightOffer = fightSetup ? (() => {
    const refusalAdjustment = getRefusalOfferAdjustment(fightRefusalStreak, fightOfferKey)
    const adjustedOpponentRating = fightSetup.opponentRating + (refusalAdjustment?.opponentRatingDelta ?? 0)
    const totalFights = record.wins + record.losses
    const expectedFights = Math.max(totalFights + (isProfessional ? 5 : 2), Math.round((adjustedOpponentRating - 42) / (isProfessional ? 2.2 : 3.8)))
    const opponentWins = Math.max(1, Math.round(expectedFights * clamp(0.58 + (adjustedOpponentRating - 55) / 180, 0.5, 0.88)))
    const opponentLosses = Math.max(0, expectedFights - opponentWins)
    const requestedTitleFight = /ceinture|wbc|utc|apex/i.test(`${event.id} ${event.title}`)
    const titleFightKind = currentLeagueState
      ? getLeagueTitleFightKind(currentLeagueState, requestedTitleFight)
      : requestedTitleFight ? 'title-shot' : 'none'
    const titleFight = titleFightKind !== 'none'
    const overallRating = getStylePerformanceRating(traits, activeStyle.id)
    const leagueOpponent = currentLeagueState
      ? selectLeagueOpponent(
          currentLeagueState,
          fightOfferKey,
          titleFight,
          calledOutFighterIds[currentLeagueState.leagueId] ?? null,
          {
            name: `${identity.firstName} ${identity.lastName}`,
            countryId: residenceCountryId,
            age: currentAge,
            wins: record.wins,
            losses: record.losses,
            rating: overallRating,
          },
          event.excludedOpponentIds,
        )
      : null
    const residenceCountry = countries.find((candidate) => candidate.id === residenceCountryId) ?? background.country
    const domesticAmateurFight = !isProfessional && ['local', 'regional', 'national'].includes(competitionScope)
    const fallbackOpponentCountry = domesticAmateurFight
      ? residenceCountry
      : countries[stableIndex(`${fightOfferKey}:country`, countries.length)]
    const opponentCountry = domesticAmateurFight
      ? residenceCountry
      : countries.find((candidate) => candidate.id === leagueOpponent?.countryId) ?? fallbackOpponentCountry
    const excludedOpponentNames = new Set(event.excludedOpponentNames ?? [])
    const firstNameStart = stableIndex(`${fightOfferKey}:first`, opponentCountry.firstNames.length)
    const lastNameStart = stableIndex(`${fightOfferKey}:last`, opponentCountry.lastNames.length)
    const generatedOpponentNames = Array.from(
      { length: Math.max(opponentCountry.firstNames.length * opponentCountry.lastNames.length, 1) },
      (_, attempt) => {
        const firstName = opponentCountry.firstNames[(firstNameStart + attempt) % opponentCountry.firstNames.length]
        const lastNameOffset = Math.floor(attempt / opponentCountry.firstNames.length)
        const lastName = opponentCountry.lastNames[(lastNameStart + lastNameOffset) % opponentCountry.lastNames.length]
        return `${firstName} ${lastName}`
      },
    )
    const opponentName = isUnofficialFightEvent
      ? fightSetup.opponent
      : leagueOpponent
      ? fighterFullName(leagueOpponent)
      : generatedOpponentNames.find((name) => !excludedOpponentNames.has(name)) ?? generatedOpponentNames[0]
    const focusRating = fightSetup.focus.reduce((total, key) => total + traits[key], 0) / fightSetup.focus.length
    const conditionModifier = (resources.health - 70) * 0.12 - resources.fatigue * 0.12 + (resources.morale - 50) * 0.07 + (resources.family - 50) * 0.03
    const neutralRating = focusRating * 0.72 + overallRating * 0.28 + conditionModifier + fightPreparationBonus + (fightSetup.bonus ?? 0)
    const explicitPurse = Math.max(...eventChoices.map((choice) => Math.max(
      0,
      choice.resources?.money ?? 0,
      choice.winResources?.money ?? 0,
    )))
    const levelPurse = isProfessional
      ? Math.round(1500 * Math.pow(2.05, Math.min(careerLevelIndex, 8)))
      : careerLevelIndex >= 4 ? 2500 : careerLevelIndex >= 2 ? 600 : 0
    const advertisedPurse = titleFight ? Math.round(levelPurse * 2.5) : levelPurse
    const opponentRole = leagueOpponent?.displayRank === 1
      ? 'Champion en titre'
      : leagueOpponent?.displayRank
        ? `#${leagueOpponent.displayRank} du classement`
        : currentLeagueState
          ? 'Prospect de la ligue'
          : titleFight ? 'Adversaire pour le titre' : isProfessional ? 'Professionnel non classé' : 'Amateur de votre niveau'
    const playerRank = currentLeagueState?.playerRank ?? null
    const opponentRank = leagueOpponent?.displayRank ?? null
    const basePurse = Math.max(explicitPurse, advertisedPurse)
    const rankedPurse = activeLeague && currentLeagueState
      ? calculateRankedFightPurse(basePurse, playerRank, opponentRank, titleFight, activeLeague.prestige, {
          leagueId: activeLeague.id,
          notoriety: Math.max(traits.notoriety, sportingNotoriety),
        })
      : basePurse
    const adjustedPurse = Math.max(0, Math.round(rankedPurse * (refusalAdjustment?.purseMultiplier ?? 1)))
    const championshipDifficultyPenalty = titleFight
      ? activeLeague?.id === 'world-crown-boxing'
        ? clamp(0.12 - Math.max(traits.notoriety, sportingNotoriety) / 2000, 0.07, 0.12)
        : activeLeague?.prestige === 'élite' ? 0.05 : 0.025
      : 0
    const professionalFightCount = professionalRecord.wins + professionalRecord.losses
    const top15Eligible = canEnterLeagueTop15(professionalRecord)
    const fightsBeforeStandardEligibility = Math.max(0, 15 - professionalFightCount)
    const fightsBeforePerfectEligibility = professionalRecord.losses === 0
      ? Math.max(0, 10 - professionalFightCount)
      : null
    const rankingSituation = !currentLeagueState
      ? { advice: 'Combat hors classement officiel.', tone: 'neutral' as const }
      : playerRank === null
        ? !top15Eligible
          ? {
              advice: fightsBeforePerfectEligibility !== null
                ? `Top 15 verrouillé : encore ${fightsBeforePerfectEligibility} combat${fightsBeforePerfectEligibility > 1 ? 's' : ''} sans défaite, ou ${fightsBeforeStandardEligibility} au total.`
                : `Top 15 verrouillé : encore ${fightsBeforeStandardEligibility} combat${fightsBeforeStandardEligibility > 1 ? 's' : ''} professionnel${fightsBeforeStandardEligibility > 1 ? 's' : ''}.`,
              tone: 'neutral' as const,
            }
          : opponentRank !== null
            ? { advice: `Une victoire peut vous ouvrir les portes du Top 15 face au #${opponentRank}.`, tone: 'opportunity' as const }
            : { advice: 'Combat de placement : construisez votre bilan dans cette ligue.', tone: 'neutral' as const }
        : opponentRank === null
          ? { advice: 'Combat risqué : peu à gagner au classement, mais une défaite peut coûter cher.', tone: 'risk' as const }
          : opponentRank < playerRank
            ? { advice: `Belle opportunité : battre le #${opponentRank} peut accélérer votre progression.`, tone: 'opportunity' as const }
            : { advice: 'Défense de position : ce combat offre peu de progression et exige de rester vigilant.', tone: 'risk' as const }
    const opponentArchetypes = getCombatArchetypesForStyle(activeStyle.id)
    const fallbackOpponentArchetype = opponentArchetypes[stableIndex(`${fightOfferKey}:opponent-style`, opponentArchetypes.length)]
    const opponentArchetype = getCombatArchetype(leagueOpponent?.archetypeId) ?? fallbackOpponentArchetype
    return {
      key: fightOfferKey,
      opponentName,
      opponentCountryId: opponentCountry.id,
      opponentCountryName: opponentCountry.title,
      opponentAge: leagueOpponent?.age ?? clamp(currentAge + stableIndex(`${fightOfferKey}:age`, 9) - 3 + (titleFight ? 2 : 0), 17, 39),
      opponentRecord: leagueOpponent ? `${leagueOpponent.wins}-${leagueOpponent.losses}` : `${opponentWins}-${opponentLosses}`,
      opponentRole,
      league: activeLeague?.name ?? competitionTitle,
      stake: requestedTitleFight && !titleFight && activeLeague
        ? `Combat classé au ${activeLeague.shortName}`
        : isMajorFight ? event.title.replace(/\s+·\s+Round\s+\d+$/i, '') : competitionTitle,
      purse: adjustedPurse,
      winChance: Math.round(clamp(
        0.5
          + (neutralRating - ((leagueOpponent?.rating ?? fightSetup.opponentRating) + (refusalAdjustment?.opponentRatingDelta ?? 0))) / 65
          + (refusalAdjustment?.winChancePoints ?? 0) / 100
          - championshipDifficultyPenalty,
        0.05,
        0.95,
      ) * 100),
      titleFight,
      leagueId: activeLeague?.id,
      opponentId: leagueOpponent?.id,
      opponentRank,
      playerRank,
      rankingAdvice: refusalAdjustment?.advice ?? rankingSituation.advice,
      rankingTone: refusalAdjustment?.tone ?? rankingSituation.tone,
      opponentStyleId: opponentArchetype.id,
      opponentStyleName: opponentArchetype.title,
      opponentStyleTagline: opponentArchetype.tagline,
      opponentStyleAdvice: getOpponentStyleAdvice(opponentArchetype.id),
      refusalOfferMode: refusalAdjustment?.mode,
    } satisfies FightOffer
  })() : null
  const showFightOffer = Boolean(
    !isUnofficialFightEvent
    && fightOffer
    && (!event.fightSequence || event.fightSequence.round === 1)
    && !acceptedFightOfferKeys.includes(fightOffer.key),
  )

  useEffect(() => {
    if (!fightSetup || event.fightSequence || isUnofficialFightEvent) return
    const expandedFight = expandFightTimeline([event], activeStyle.id, isProfessional)
    if (expandedFight.length <= 1) return
    const replaceCurrentFight = (current: CareerEvent[]) => [
      ...current.slice(0, eventIndex),
      ...expandedFight,
      ...current.slice(eventIndex + 1),
    ]
    if (adultEvents) setAdultEvents((current) => current ? replaceCurrentFight(current) : current)
    else setYouthEvents(replaceCurrentFight)
  }, [event.id, event.fightSequence, fightSetup, activeStyle.id, isProfessional, eventIndex, adultEvents, isUnofficialFightEvent])

  useEffect(() => {
    if (!event.fightSequence || event.fightSequence.round === 1 || acceptedFightOfferKeys.includes(fightOfferKey)) return
    setAcceptedFightOfferKeys((current) => current.includes(fightOfferKey) ? current : [...current, fightOfferKey])
  }, [event.fightSequence, fightOfferKey, acceptedFightOfferKeys, adultEvents])
  const availableChoices = ensureFreeAlternative(event, eventChoices)
  const displayedEventTitle = fightOffer ? synchronizeFightOpponent(event.title, fightOffer.opponentName) : event.title
  const displayedEventPrompt = fightOffer ? synchronizeFightOpponent(event.prompt, fightOffer.opponentName) : event.prompt
  const finalRecord = professionalRecord.wins + professionalRecord.losses > 0 ? professionalRecord : amateurRecord
  const careerLevelProgress = careerLevelIndex / Math.max(1, careerTrack.length - 1)
  const liveLegacyScore = calculateLegacyScore({
    traits,
    record: finalRecord,
    styleId: activeStyle.id,
    styleName: activeStyle.shortName,
    careerLevelProgress,
    honoursCount: honours.length,
    internationalWins,
    isProfessional,
    destinyTier,
  })
  const legacyScore = retirementScore ?? liveLegacyScore
  const legacyTier = getLegacyTier(legacyScore, activeStyle.shortName)

  useEffect(() => {
    if (finished || !shouldForceRetirement(monthsElapsed)) return
    if (retirementScore === null) setRetirementScore(liveLegacyScore)
    setResolution(null)
    setFinished(true)
  }, [finished, liveLegacyScore, monthsElapsed, retirementScore])

  function getAcceptedFightRoll() {
    if (!fightOffer) return random()
    return acceptedFightRolls[fightOffer.key] ?? stableIndex(`${fightOffer.key}:outcome`, 10000) / 10000
  }

  function getCombatChoiceSignal(choice: CareerChoice): 'style' | 'unexpected' | null {
    if (getCombatStyleAffinity(combatArchetypeId, choice) > 0) return 'style'
    const direction = getChoiceNarrativeDirection(choice)
    const choiceText = `${choice.id} ${choice.text}`.toLowerCase()
    const invitesNarrativeRisk = direction !== null && ['risk', 'media', 'infamy'].includes(direction)
    const promisesSpectacle = Boolean(choice.earlyFinish)
      || /spectacul|provoc|buzz|show|panache|finish|finir|ko\b|soumission/.test(choiceText)
    return invitesNarrativeRisk || promisesSpectacle ? 'unexpected' : null
  }

  function getStrategicFightChance(choice: CareerChoice, updatedTraits: TraitScores) {
    if (!choice.fight) return 0
    const baselineChance = fightOffer
      ? (acceptedFightChances[fightOffer.key] ?? fightOffer.winChance) / 100
      : 0.5 + (getStylePerformanceRating(updatedTraits, activeStyle.id) - choice.fight.opponentRating) / 65
    const advertisedFocus = fightSetup
      ? fightSetup.focus.reduce((total, key) => total + traits[key], 0) / fightSetup.focus.length
      : choice.fight.focus.reduce((total, key) => total + traits[key], 0) / choice.fight.focus.length
    const selectedFocus = choice.fight.focus.reduce((total, key) => total + updatedTraits[key], 0) / choice.fight.focus.length
    const focusAdjustment = (selectedFocus - advertisedFocus) / 110
    const bonusAdjustment = ((choice.fight.bonus ?? 0) - (fightSetup?.bonus ?? 0)) / 50
    const combatApproach = inferCombatApproach(choice)
    const aggressiveChoice = ['power', 'pressure'].includes(combatApproach)
    const athleticFinisherBonus = aggressiveChoice ? clamp((updatedTraits.athleticism - 58) * 0.08, 0, 3) : 0
    const controlledRiskBonus = aggressiveChoice ? clamp((tendencies.risk - 6) * 0.08, 0, 1.5) : 0
    const strategyRating = athleticFinisherBonus
      + controlledRiskBonus
      + getCombatStyleAffinity(combatArchetypeId, choice)
      + getOpponentStyleMatchupBonus(fightOffer?.opponentStyleId, choice)
    const strategyAdjustment = clamp(focusAdjustment + bonusAdjustment + strategyRating / 45, -0.22, 0.22)
    const strategicChance = clamp(baselineChance + strategyAdjustment, 0.05, 0.95)
    return getCombatChoiceSignal(choice) === 'unexpected'
      ? clamp(strategicChance, baselineChance - 0.04, baselineChance + 0.04)
      : strategicChance
  }

  function getProjectedCombatChoice(choice: CareerChoice): CareerChoice | null {
    const projectedFight = choice.fight ?? choice.earlyFinish?.fight ?? fightSetup
    return projectedFight ? { ...choice, fight: projectedFight } : null
  }

  function getRoundTacticalImpact(choice: CareerChoice, updatedTraits: TraitScores, round: number, totalRounds: number) {
    const projectedChoice = getProjectedCombatChoice(choice)
    if (!projectedChoice || !fightOffer) return 0
    const baselineChance = (acceptedFightChances[fightOffer.key] ?? fightOffer.winChance) / 100
    return calculateRoundTacticalImpact({
      baselineChance,
      strategicChance: getStrategicFightChance(projectedChoice, updatedTraits),
      signal: getCombatChoiceSignal(choice),
      matchupBonus: getOpponentStyleMatchupBonus(fightOffer.opponentStyleId, choice),
      round,
      totalRounds,
    })
  }

  function getPriorRoundTacticalSummary(updatedTraits: TraitScores) {
    const activeFightSequence = event.fightSequence
    if (!activeFightSequence) return { impact: 0, count: 0 }
    const previousRoundChoices = events
      .filter((careerEvent) => careerEvent.fightSequence?.id === activeFightSequence.id
        && careerEvent.fightSequence.round < activeFightSequence.round)
      .map((careerEvent) => ({
        careerEvent,
        choice: careerEvent.choices.find((candidate) => choiceHistory.includes(candidate.id)),
      }))
      .filter((entry): entry is { careerEvent: CareerEvent; choice: CareerChoice } => Boolean(entry.choice))
    return previousRoundChoices.reduce((summary, entry) => ({
      impact: summary.impact + getRoundTacticalImpact(
        entry.choice,
        updatedTraits,
        entry.careerEvent.fightSequence?.round ?? 1,
        entry.careerEvent.fightSequence?.totalRounds ?? activeFightSequence.totalRounds,
      ),
      count: summary.count + 1,
    }), { impact: 0, count: 0 })
  }

  function getCombatChoiceGuidance(choice: CareerChoice) {
    if (choice.declinesFight || !(choice.fight || choice.earlyFinish || event.fightSequence)) return null
    const projectedChoice = getProjectedCombatChoice(choice)
    if (!projectedChoice || !fightSetup) return null
    const signal = getCombatChoiceSignal(choice)
    if (!signal) return null
    const direction = getChoiceNarrativeDirection(choice)
    return {
      signal,
      styleName: getCombatArchetype(combatArchetypeId)?.title ?? 'Style personnel',
      direction,
      multiplier: signal === 'unexpected' && direction ? 2 as const : 1 as const,
    }
  }

  function resolveFight(choice: CareerChoice, updatedTraits: TraitScores, updatedResources: Resources) {
    if (!choice.fight) return null
    if (choice.fight.forcedOutcome !== undefined) {
      return { won: choice.fight.forcedOutcome, opponent: choice.fight.opponent }
    }

    const focusRating = choice.fight.focus.reduce((total, key) => total + updatedTraits[key], 0) / choice.fight.focus.length
    const overallRating = getStylePerformanceRating(updatedTraits, activeStyle.id)
    const conditionModifier =
      (updatedResources.health - 70) * 0.12
      - updatedResources.fatigue * 0.12
      + (updatedResources.morale - 50) * 0.07
      + (updatedResources.family - 50) * 0.03
      - (updatedResources.money < 0 ? Math.min(8, Math.abs(updatedResources.money) / 2000) : 0)
    const amateurWinRate = getWinRate(amateurRecord)
    const professionalFights = professionalRecord.wins + professionalRecord.losses
    const amateurPedigreeBonus = isProfessional && amateurRecord.wins >= 4
      ? (amateurRecord.losses === 0 ? 7 : amateurWinRate >= 0.75 ? 4 : 2) * Math.max(0.45, 1 - professionalFights * 0.14)
      : 0
    const destinyCombatBonus = destinyTier === 'god-roll' ? 1.5 : destinyTier === 'favored' ? 0.5 : 0
    const fighterRating = focusRating * 0.72 + overallRating * 0.28 + conditionModifier + fightPreparationBonus + amateurPedigreeBonus + (choice.fight.bonus ?? 0) + destinyCombatBonus
    const winChance = fightOffer
      ? getStrategicFightChance(choice, updatedTraits)
      : clamp(0.5 + (fighterRating - choice.fight.opponentRating) / 65, 0.05, 0.95)

    if (event.fightSequence && fightOffer) {
      const priorRounds = getPriorRoundTacticalSummary(updatedTraits)
      const finalRoundImpact = getRoundTacticalImpact(
        choice,
        updatedTraits,
        event.fightSequence.round,
        event.fightSequence.totalRounds,
      )
      const tacticalResolution = resolveTacticalFight({
        advertisedWinChance: acceptedFightChances[fightOffer.key] ?? fightOffer.winChance,
        priorRoundImpact: priorRounds.impact,
        priorRoundCount: priorRounds.count,
        finalRoundImpact,
        titleFight: fightOffer.titleFight,
        eliteTitleFight: fightOffer.titleFight && activeLeague?.prestige === 'élite',
        worldCrownTitleFight: fightOffer.titleFight && fightOffer.leagueId === 'world-crown-boxing',
      })
      return { won: tacticalResolution.won, opponent: choice.fight.opponent }
    }

    return { won: getAcceptedFightRoll() < winChance, opponent: choice.fight.opponent }
  }

  function choose(choice: CareerChoice) {
    if (finished || shouldForceRetirement(monthsElapsed)) {
      if (retirementScore === null) setRetirementScore(liveLegacyScore)
      setResolution(null)
      setFinished(true)
      return
    }
    const followersBefore = getFollowerCount(traits.notoriety)
    const combatGuidance = getCombatChoiceGuidance(choice)
    const refusalFollowUp = choice.declinesFight && fightOffer
      ? createFightRefusalFollowUp(fightOffer, event)
      : null
    const refusalNumber = refusalFollowUp
      ? choiceHistory.filter((choiceId) => choiceId.endsWith('-refused')).length + 1
      : 0
    const replacementFightEvents = refusalFollowUp
      ? createReplacementFightEvents(events, eventIndex, refusalNumber, {
          id: fightOffer?.opponentId,
          name: fightOffer!.opponentName,
        })
      : []
    if (fightOffer) {
      choice = {
        ...choice,
        fight: choice.fight ? { ...choice.fight, opponent: fightOffer.opponentName } : undefined,
        earlyFinish: choice.earlyFinish ? {
          ...choice.earlyFinish,
          fight: { ...choice.earlyFinish.fight, opponent: fightOffer.opponentName },
        } : undefined,
      }
    }
    choice = contextualizeChoice(choice, background, traits, resources)
    if (getChoiceMoneyCost(choice) > Math.max(0, resources.money)) return
    if (choice.declinesFight) setFightRefusalStreak((current) => current + 1)
    if (choice.earlyFinish) {
      const projectedFinishChoice: CareerChoice = { ...choice, fight: choice.earlyFinish.fight }
      const finishRating = choice.earlyFinish.fight.focus.reduce(
        (total, key) => total + traits[key],
        0,
      ) / choice.earlyFinish.fight.focus.length
      const baselineChance = fightOffer
        ? (acceptedFightChances[fightOffer.key] ?? fightOffer.winChance) / 100
        : 0.5
      const securedFinish = canSecureEarlyFinish({
        baselineChance,
        strategicChance: getStrategicFightChance(projectedFinishChoice, traits),
        signal: getCombatChoiceSignal(choice),
        matchupBonus: getOpponentStyleMatchupBonus(fightOffer?.opponentStyleId, choice),
        round: event.fightSequence?.round ?? 1,
        totalRounds: event.fightSequence?.totalRounds ?? 1,
        fighterRating: finishRating,
        opponentRating: choice.earlyFinish.fight.opponentRating,
        finishOpportunity: choice.earlyFinish.chance,
        worldCrownTitleFight: Boolean(fightOffer?.titleFight && fightOffer.leagueId === 'world-crown-boxing'),
      })
      if (securedFinish) {
        const earlyFinish = choice.earlyFinish
        choice = {
          ...choice,
          fight: earlyFinish.fight,
          winResult: earlyFinish.result,
          effects: { ...choice.effects, ...earlyFinish.effects },
          resources: { ...choice.resources, ...earlyFinish.resources },
          tendencies: { ...choice.tendencies, ...earlyFinish.tendencies },
        }
        if (event.fightSequence) {
          if (adultEvents) {
            setAdultEvents((current) => current ? finishFightSequenceEarly(current, eventIndex, choice) : current)
          } else {
            setYouthEvents((current) => finishFightSequenceEarly(current, eventIndex, choice))
          }
        }
      }
    }
    if (combatGuidance?.direction && combatGuidance.multiplier > 1) {
      const direction = combatGuidance.direction
      const baseProgress = choice.tendencies?.[direction] ?? 0
      if (baseProgress > 0) {
        choice = {
          ...choice,
          tendencies: {
            ...choice.tendencies,
            [direction]: baseProgress * combatGuidance.multiplier,
          },
        }
      }
    }
    const isCombatDecision = Boolean(choice.fight || choice.earlyFinish || event.fightSequence)
    const nextFightRoundIndex = event.fightSequence
      && event.fightSequence.round < event.fightSequence.totalRounds
      && !choice.fight
      && !choice.declinesFight
      ? getNextFightRoundIndex(events, eventIndex)
      : null
    const advancesToNextRound = nextFightRoundIndex !== null
    const interruptedFightRound = Boolean(
      event.fightSequence
      && event.fightSequence.round < event.fightSequence.totalRounds
      && !choice.fight
      && !choice.declinesFight
      && nextFightRoundIndex === null,
    )
    if (interruptedFightRound) {
      const repairedTimeline = repairFightTimeline(events, eventIndex)
      if (adultEvents) setAdultEvents(repairedTimeline.events)
      else setYouthEvents(repairedTimeline.events)
      setEventIndex(repairedTimeline.eventIndex)
      setResolution(null)
      return
    }
    if (event.id === 'veteran-retirement-decision' && retirementScore === null) setRetirementScore(liveLegacyScore)
    let updatedTraits = { ...traits }
    let updatedResources = { ...resources }
    const updatedTendencies = { ...tendencies }
    let updatedRecord = { ...(isStreetFightEvent ? streetFightRecord : record) }
    let updatedHonours = honours
    let championshipTitle: string | null = null
    let offCombatNotorietyGain = 0
    let contractBreachSummary: string | null = null

    if (advancesToNextRound) {
      if (choice.fightPreparation) setFightPreparationBonus(choice.fightPreparation)
      if (choice.tendencies) {
        setTendencies((current) => {
          const next = { ...current }
          for (const [key, value] of Object.entries(choice.tendencies ?? {})) {
            next[key as TendencyKey] += value ?? 0
          }
          return next
        })
      }
      setChoiceHistory((current) => [...current, choice.id])
      setEventIndex(nextFightRoundIndex)
      setResolution(null)
      return
    }

    const completedNarrativeKey = event.eventType !== 'fight'
      && event.eventType !== 'fight-round'
      && !event.choices.some((eventChoice) => Boolean(eventChoice.fight || eventChoice.earlyFinish))
      ? getCareerEventNarrativeKey(event)
      : null
    const nextSeenNarrativeKeys = completedNarrativeKey && !seenNarrativeKeys.includes(completedNarrativeKey)
      ? [...seenNarrativeKeys, completedNarrativeKey]
      : seenNarrativeKeys
    if (completedNarrativeKey) setSeenNarrativeKeys(nextSeenNarrativeKeys)

    for (const [key, value] of Object.entries(choice.effects ?? {})) {
      const traitKey = key as TraitKey
      let adjustedValue = traitKey === 'notoriety' && adultEvents && (value ?? 0) > 0
        ? Math.max(1, Math.round((value ?? 0) * 0.55))
        : value ?? 0
      if (event.category === 'Finances' && adjustedValue > 0 && ['technique', 'athleticism', 'fightIq', 'grappling', 'defense', 'discipline'].includes(traitKey)) adjustedValue = Math.max(0, Math.round(adjustedValue * 0.4))
      if (traitKey === 'discipline' && adjustedValue > 0) adjustedValue = Math.max(1, Math.round(adjustedValue * 0.75))
      if ((event.id.includes('camp') || event.id.includes('prep')) && traitKey === 'athleticism' && adjustedValue > 0) {
        updatedTraits.technique = clampTrait('technique', updatedTraits.technique + 1)
        updatedTraits.defense = clampTrait('defense', updatedTraits.defense + 1)
      }
      updatedTraits[traitKey] = clampTrait(traitKey, updatedTraits[traitKey] + adjustedValue)
      if (traitKey === 'notoriety' && !choice.fight && adjustedValue > 0) offCombatNotorietyGain += adjustedValue
    }

    const visibilityGain = Math.max(0, choice.effects?.popularity ?? 0)
      + Math.max(0, choice.resources?.reputation ?? 0) / 2
    if (visibilityGain > 0 && (choice.effects?.notoriety ?? 0) <= 0) {
      const visibilityNotoriety = Math.min(2, Math.ceil(visibilityGain / 5))
      updatedTraits.notoriety = clampTrait('notoriety', updatedTraits.notoriety + visibilityNotoriety)
      if (!choice.fight) offCombatNotorietyGain += visibilityNotoriety
    }

    for (const [key, value] of Object.entries(choice.resources ?? {})) {
      const resourceKey = key as ResourceKey
      const multiplier = choice.fight && ((resourceKey === 'fatigue' && (value ?? 0) > 0) || (resourceKey === 'health' && (value ?? 0) < 0))
        ? getFightLoadMultiplier(activeStyle.id)
        : 1
      const adjustedResourceValue = Math.round((value ?? 0) * multiplier)
      if (resourceKey === 'money') {
        if (!isCombatDecision) {
          const normalizedMoney = normalizeContractMoney(adjustedResourceValue, choice.moneyCurrency)
          updatedResources.money += normalizeNarrativeMoneyChange(normalizedMoney, {
            isProfessional,
            professionalWins: professionalRecord.wins,
            careerLevelId: careerTrack[careerLevelIndex].id,
            mediaNotoriety,
            sportingNotoriety,
          })
        }
      } else {
        updatedResources[resourceKey] = clamp(updatedResources[resourceKey] + adjustedResourceValue, 0, 100)
      }
    }

    for (const [key, value] of Object.entries(choice.tendencies ?? {})) {
      const tendencyKey = key as TendencyKey
      updatedTendencies[tendencyKey] += value ?? 0
    }

    let nextCombatArchetypeId = choice.combatArchetypeId ?? combatArchetypeId
    if (choice.combatArchetypeId) setCombatArchetypeId(choice.combatArchetypeId)

    if (choice.secondarySport) {
      setSecondarySports((current) => current.includes(choice.secondarySport!) ? current : [...current, choice.secondarySport!])
    }
    if (choice.opensMmaPath) setMmaPathUnlocked(true)
    if (choice.activatesContract) setContractStatus('active')
    if (choice.startsProfessionalCareer && !isProfessional) {
      setIsProfessional(true)
      setContractStatus('active')
      setProfessionalLossStreak(0)
    }
    if (choice.fightPreparation) setFightPreparationBonus(choice.fightPreparation)
    else if (event.id.includes('camp') || event.id.includes('prep')) setFightPreparationBonus(4)
    setChoiceHistory((current) => [...current, choice.id])
    if (
      choice.contractBreachRisk
      && isProfessional
      && (contractStatus === 'active' || contractStatus === 'probation')
    ) {
      const discretionProtection = Math.min(0.18, Math.max(0, updatedTendencies.discretion) * 0.008)
      const mediaExposure = Math.min(0.12, Math.max(0, updatedTendencies.media) * 0.004)
      const breachChance = clamp(choice.contractBreachRisk.chance - discretionProtection + mediaExposure, 0.15, 0.75)
      if (random() < breachChance) {
        contractBreachSummary = choice.contractBreachRisk.result
        updatedResources.reputation = clamp(
          updatedResources.reputation - choice.contractBreachRisk.reputationPenalty,
          0,
          100,
        )
        setContractStatus('cancelled')
        setCurrentPath(choice.contractBreachRisk.newPath)
      }
    }
    const acquiredAsset = getFinancialAsset(choice, currentCalendarYear)
    if (acquiredAsset) {
      setFinancialAssets((current) => current.some((asset) => asset.id === acquiredAsset.id)
        ? current
        : [...current, acquiredAsset])
    }

    const uncertainty = resolveUncertainty(choice, updatedTraits, destinyTier, event.category)
    for (const [key, value] of Object.entries(uncertainty.traitEffects)) {
      const traitKey = key as TraitKey
      updatedTraits[traitKey] = clampTrait(traitKey, updatedTraits[traitKey] + (value ?? 0))
      if (traitKey === 'notoriety' && !choice.fight && (value ?? 0) > 0) offCombatNotorietyGain += value ?? 0
    }
    for (const [key, value] of Object.entries(uncertainty.resourceEffects)) {
      const resourceKey = key as ResourceKey
      if (isCombatDecision && resourceKey === 'money') continue
      updatedResources[resourceKey] = resourceKey === 'money'
        ? updatedResources[resourceKey] + (value ?? 0)
        : clamp(updatedResources[resourceKey] + (value ?? 0), 0, 100)
    }

    updatedTraits = applyAttributeProgression(
      updatedTraits,
      traits,
      careerTrack[careerLevelIndex].id,
      destinyTier,
      `${event.id}:${choice.id}:decision`,
    )
    const traitsBeforeFightOutcome = { ...updatedTraits }

    const fightResult = resolveFight(choice, updatedTraits, updatedResources)
    if (fightResult) {
      setFightRefusalStreak(0)
      setLastFightWon(fightResult.won)
      if (fightOffer?.leagueId && fightOffer.opponentId) {
        setLeagueStates((current) => {
          const leagueState = current[fightOffer.leagueId!] ?? currentLeagueState
          if (!leagueState) return current
          return {
            ...current,
            [fightOffer.leagueId!]: updateLeagueAfterFight(
              leagueState,
              fightOffer.opponentId!,
              fightResult.won,
              `${fightOffer.key}:${choice.id}`,
              fightOffer.titleFight,
              {
                wins: professionalRecord.wins + (fightResult.won ? 1 : 0),
                losses: professionalRecord.losses + (fightResult.won ? 0 : 1),
              },
            ),
          }
        })
        setCalledOutFighterIds((current) => {
          if (!current[fightOffer.leagueId!]) return current
          const next = { ...current }
          delete next[fightOffer.leagueId!]
          return next
        })
      }
      const routineTrainingTrait = choice.fight!.focus.reduce((lowestTrait, candidate) =>
        updatedTraits[candidate] < updatedTraits[lowestTrait] ? candidate : lowestTrait,
      )
      updatedTraits[routineTrainingTrait] = clampTrait(routineTrainingTrait, updatedTraits[routineTrainingTrait] + 1)
      const fightHistoryRecord = isStreetFightEvent ? streetFightRecord : record
      const nextFightCount = fightHistoryRecord.wins + fightHistoryRecord.losses + 1
      if (nextFightCount % 2 === 0) {
        const secondaryTrainingTrait: TraitKey = routineTrainingTrait === 'technique' ? 'fightIq' : 'technique'
        updatedTraits[secondaryTrainingTrait] = clampTrait(secondaryTrainingTrait, updatedTraits[secondaryTrainingTrait] + 1)
      }
      const aggressiveChoice = /finish|war|spectacular|pace|body|accelerate|ko/.test(choice.id)
      if (fightResult.won) {
        const sportingGain = 2 + Math.min(careerLevelIndex, 2) + (aggressiveChoice ? 1 : 0)
        const advertisedFightPurse = fightOffer?.purse
          ?? Math.max(0, choice.winResources?.money ?? 0, choice.resources?.money ?? 0)
        updatedTraits = {
          ...updatedTraits,
          popularity: clampTrait('popularity', updatedTraits.popularity + 2),
          notoriety: clampTrait('notoriety', updatedTraits.notoriety + sportingGain),
          confidence: clampTrait('confidence', updatedTraits.confidence + 2),
        }
        updatedResources = {
          ...updatedResources,
          money: updatedResources.money + normalizeContractMoney(advertisedFightPurse, choice.moneyCurrency),
          morale: clamp(updatedResources.morale + 7, 0, 100),
          reputation: clamp(updatedResources.reputation + 5, 0, 100),
        }
        updatedRecord = isUnofficialFightEvent
          ? isStreetFightEvent
            ? { ...streetFightRecord, wins: streetFightRecord.wins + 1 }
            : { ...record }
          : { ...record, wins: record.wins + 1 }
        if (isStreetFightEvent) setStreetFightRecord(updatedRecord)
        else if (!isUnofficialFightEvent) {
          if (isProfessional) setProfessionalRecord(updatedRecord)
          else setAmateurRecord(updatedRecord)
        }
        setSportingNotoriety((current) => clamp(current + sportingGain, 0, 100))
        if (isProfessional && !isUnofficialFightEvent) {
          const contractUpdate = getProfessionalContractUpdate(contractStatus, record, true, professionalLossStreak)
          setProfessionalLossStreak(contractUpdate.lossStreak)
          if (contractUpdate.status !== contractStatus) setContractStatus(contractUpdate.status)
        }
        const honourTitle = isUnofficialFightEvent
          ? null
          : getFightHonourTitle(event.title, fightOffer?.titleFight ?? false, fightOffer?.league)
        if (honourTitle) {
          if (fightOffer?.titleFight) championshipTitle = honourTitle
          const honourId = event.fightSequence?.id ?? event.id
          if (!updatedHonours.some((honour) => honour.id === honourId)) {
            updatedHonours = [...updatedHonours, {
                id: honourId,
                title: honourTitle,
                year: currentCalendarYear,
                division: isProfessional ? 'Professionnel' : 'Amateur',
              }]
            setHonours(updatedHonours)
          }
        }
        if (!isUnofficialFightEvent && isInternationalLevel(careerTrack[careerLevelIndex].id)) {
          setInternationalWins((current) => current + 1)
        }
        const eligibleLevelIndex = isUnofficialFightEvent
          ? careerLevelIndex
          : getEligibleLevelIndex(careerTrack, updatedTraits, updatedRecord, careerLevelIndex, [], activeStyle.id, isProfessional)
        if (eligibleLevelIndex > careerLevelIndex) {
          const promotionNotoriety = 2 + eligibleLevelIndex
          updatedTraits.notoriety = clampTrait(
            'notoriety',
            updatedTraits.notoriety + promotionNotoriety,
          )
          setSportingNotoriety((current) => clamp(current + promotionNotoriety, 0, 100))
          setCareerLevelIndex(eligibleLevelIndex)
        }
      } else {
        updatedTraits = {
          ...updatedTraits,
          resilience: clampTrait('resilience', updatedTraits.resilience + 1),
          confidence: clampTrait('confidence', updatedTraits.confidence - 3),
          notoriety: updatedTraits.notoriety,
        }
        updatedResources = {
          ...updatedResources,
          health: clamp(updatedResources.health - 8 - (aggressiveChoice ? 3 : 0), 0, 100),
          morale: clamp(updatedResources.morale - 10, 0, 100),
          reputation: clamp(updatedResources.reputation - (isProfessional ? 5 : 2), 0, 100),
        }
        updatedRecord = isUnofficialFightEvent
          ? isStreetFightEvent
            ? { ...streetFightRecord, losses: streetFightRecord.losses + 1 }
            : { ...record }
          : { ...record, losses: record.losses + 1 }
        if (isStreetFightEvent) setStreetFightRecord(updatedRecord)
        else if (isProfessional && !isUnofficialFightEvent) {
          setProfessionalRecord(updatedRecord)
          const contractUpdate = getProfessionalContractUpdate(contractStatus, record, false, professionalLossStreak)
          setProfessionalLossStreak(contractUpdate.lossStreak)
          if (contractUpdate.status !== contractStatus) setContractStatus(contractUpdate.status)
          if (contractUpdate.status === 'cancelled' && contractStatus !== 'cancelled') {
            setCurrentPath('Agent libre · reconstruction professionnelle')
          }
        } else if (!isUnofficialFightEvent) setAmateurRecord(updatedRecord)
      }

      const conditionalEffects = fightResult.won ? choice.winEffects : choice.lossEffects
      const conditionalResources = fightResult.won ? choice.winResources : choice.lossResources
      for (const [key, value] of Object.entries(conditionalEffects ?? {})) {
        const traitKey = key as TraitKey
        updatedTraits[traitKey] = clampTrait(traitKey, updatedTraits[traitKey] + (value ?? 0))
        if (traitKey === 'notoriety' && (value ?? 0) > 0) {
          setSportingNotoriety((current) => clamp(current + (value ?? 0), 0, 100))
        }
      }
      for (const [key, value] of Object.entries(conditionalResources ?? {})) {
        const resourceKey = key as ResourceKey
        const multiplier = ((resourceKey === 'fatigue' && (value ?? 0) > 0) || (resourceKey === 'health' && (value ?? 0) < 0))
          ? getFightLoadMultiplier(activeStyle.id)
          : 1
        const adjustedValue = Math.round((value ?? 0) * multiplier)
        if (isCombatDecision && resourceKey === 'money') continue
        updatedResources[resourceKey] = resourceKey === 'money'
          ? updatedResources[resourceKey] + normalizeContractMoney(adjustedValue, choice.moneyCurrency)
          : clamp(updatedResources[resourceKey] + adjustedValue, 0, 100)
      }
      setFightPreparationBonus(0)
    }
    if (offCombatNotorietyGain > 0) {
      if (event.category === 'Sport') setSportingNotoriety((current) => clamp(current + offCombatNotorietyGain, 0, 100))
      else setMediaNotoriety((current) => clamp(current + offCombatNotorietyGain, 0, 100))
    }

    updatedResources.money = Math.max(0, updatedResources.money)

    const switchesToMma = activeStyle.id !== 'mma' && choice.newStyleId === 'mma'
    updatedTraits = applyAttributeProgression(
      updatedTraits,
      traitsBeforeFightOutcome,
      careerTrack[careerLevelIndex].id,
      destinyTier,
      `${event.id}:${choice.id}:outcome`,
    )

    const mmaHeritage = switchesToMma
      ? getMmaTransitionHeritage({
          sourceStyleId: activeStyle.id,
          sourceCareerLevelId: careerTrack[careerLevelIndex].id,
          sourceTraits: updatedTraits,
          sourceRecord: updatedRecord,
          honours: updatedHonours,
        })
      : null
    if (mmaHeritage) {
      updatedTraits = applyMmaTransitionHeritage(updatedTraits, mmaHeritage)
      updatedTendencies.specialization += mmaHeritage.specializationBonus
      nextCombatArchetypeId = mmaHeritage.archetypeId
    }

    const previousTraitIds = new Set(earnedTraits.map((trait) => trait.id))
    const nextSecondarySports = choice.secondarySport && !secondarySports.includes(choice.secondarySport)
      ? [...secondarySports, choice.secondarySport]
      : secondarySports
    const nextEarnedTraits = deriveEarnedTraits(updatedTraits, updatedTendencies, updatedRecord, nextSecondarySports, nextCombatArchetypeId)
    const unlockedTraits = nextEarnedTraits.filter((trait) => !previousTraitIds.has(trait.id))
    const traitChanges = Object.fromEntries(
      (Object.keys(updatedTraits) as TraitKey[])
        .map((key) => [key, updatedTraits[key] - traits[key]])
        .filter(([, value]) => value !== 0),
    ) as TraitEffects
    const resourceChanges = Object.fromEntries(
      (Object.keys(updatedResources) as ResourceKey[])
        .map((key) => [key, updatedResources[key] - resources[key]])
        .filter(([, value]) => value !== 0),
    ) as ResourceEffects
    const followersChange = getFollowerCount(updatedTraits.notoriety) - followersBefore

    const sourceProfessionalRecord = isProfessional ? updatedRecord : professionalRecord
    const startsMmaAsProfessional = switchesToMma
      && canTransitionDirectlyToProfessionalMma(isProfessional, sourceProfessionalRecord)
    const nextPath = switchesToMma
      ? `${choice.newPath ?? 'Transition vers le MMA'} · ${startsMmaAsProfessional ? 'départ professionnel' : 'reprise amateur'}${mmaHeritage ? ` · ${mmaHeritage.title}` : ''}`
      : choice.newPath ?? currentPath
    const nextMmaPathUnlocked = mmaPathUnlocked || Boolean(choice.opensMmaPath)
    const nextProfessionalStatus = switchesToMma
      ? startsMmaAsProfessional
      : isProfessional || Boolean(choice.startsProfessionalCareer)
    const nextContractStatus = switchesToMma
      ? 'none'
      : choice.activatesContract ? 'active' : contractStatus
    const nextResidence = choice.relocation ?? {
      countryId: residenceCountryId,
      countryName: residenceCountryName,
      city: residenceCity,
    }
    const nextBackground: CareerBackground = {
      ...currentBackground,
      residenceCountryId: nextResidence.countryId,
      residenceCountryName: nextResidence.countryName,
      residenceCity: nextResidence.city,
    }
    const nextActiveStyle = choice.newStyleId
      ? fightingStyles.find((candidate) => candidate.id === choice.newStyleId) ?? activeStyle
      : activeStyle
    const mmaStartingRecord: CombatRecord = { wins: 0, losses: 0 }

    if (nextPath !== currentPath) setCurrentPath(nextPath)
    if (choice.relocation) {
      setResidenceCountryId(choice.relocation.countryId)
      setResidenceCountryName(choice.relocation.countryName)
      setResidenceCity(choice.relocation.city)
    }
    if (nextActiveStyle.id !== activeStyle.id) {
      const nextTrack = getCareerTrack(nextActiveStyle)
      if (switchesToMma) {
        setCombatArchetypeId(nextCombatArchetypeId)
        const archivedAmateurRecord = isProfessional ? amateurRecord : updatedRecord
        const archivedProfessionalRecord = isProfessional ? updatedRecord : professionalRecord
        setArchivedDisciplineRecords((current) => current.some((discipline) => discipline.styleId === activeStyle.id)
          ? current
          : [...current, {
              styleId: activeStyle.id,
              styleName: activeStyle.title,
              amateurRecord: archivedAmateurRecord,
              professionalRecord: archivedProfessionalRecord,
            }])
        setAmateurRecord(mmaStartingRecord)
        setProfessionalRecord(mmaStartingRecord)
        setProfessionalLossStreak(0)
        setIsProfessional(startsMmaAsProfessional)
        setContractStatus('none')
      } else setCombatArchetypeId(null)
      setActiveStyle(nextActiveStyle)
      setCareerLevelIndex(getEligibleLevelIndex(nextTrack, updatedTraits, switchesToMma ? mmaStartingRecord : updatedRecord, 0, [], nextActiveStyle.id, nextProfessionalStatus))
    } else if (choice.newCareerLevelId) {
      const requestedLevelIndex = careerTrack.findIndex((level) => level.id === choice.newCareerLevelId)
      if (requestedLevelIndex >= 0) setCareerLevelIndex(requestedLevelIndex)
    }
    if (adultEvents && (careerArc === 'veteran' || choice.relocation || choice.newStyleId || choice.newPath || choice.newCareerLevelId || choice.opensMmaPath || choice.secondarySport || choice.startsProfessionalCareer || choice.activatesContract || choice.id.startsWith('contract-'))) {
      const refreshedRecord = switchesToMma
        ? mmaStartingRecord
        : choice.startsProfessionalCareer && !isProfessional ? professionalRecord : updatedRecord
      const refreshedSportingNotoriety = sportingNotoriety + (event.category === 'Sport' ? offCombatNotorietyGain : 0)
      const refreshedMediaNotoriety = mediaNotoriety + (event.category === 'Sport' ? 0 : offCombatNotorietyGain)
      const excludedEventIds = adultEvents.slice(0, eventIndex + 1).map((careerEvent) => careerEvent.id)
      const nextTrack = getCareerTrack(nextActiveStyle)
      const requestedLevelIndex = choice.newCareerLevelId
        ? nextTrack.findIndex((level) => level.id === choice.newCareerLevelId)
        : -1
      const nextLevelIndex = requestedLevelIndex >= 0
        ? requestedLevelIndex
        : nextActiveStyle.id !== activeStyle.id
        ? getEligibleLevelIndex(nextTrack, updatedTraits, refreshedRecord, 0, [], nextActiveStyle.id, nextProfessionalStatus)
        : normalizeCareerLevelIndexForStatus(nextTrack, nextActiveStyle.id, careerLevelIndex, nextProfessionalStatus)
      const refreshedArc = careerArc === 'veteran'
        ? buildVeteranCareerArc({
            background: nextBackground,
            style: nextActiveStyle,
            traits: updatedTraits,
            record: refreshedRecord,
            secondarySports: nextSecondarySports,
            currentPath: nextPath,
            mmaPathUnlocked: nextMmaPathUnlocked,
            isProfessional: nextProfessionalStatus,
            contractStatus: nextContractStatus,
            money: updatedResources.money,
            sportingNotoriety: refreshedSportingNotoriety,
            mediaNotoriety: refreshedMediaNotoriety,
            tendencies: updatedTendencies,
            choiceHistory: [...choiceHistory, choice.id],
            careerLevel: nextTrack[nextLevelIndex],
            honoursCount: honours.length,
            internationalWins,
            careerLevelProgress: nextLevelIndex / Math.max(1, nextTrack.length - 1),
            legacyScoreOverride: event.id === 'veteran-retirement-decision' ? liveLegacyScore : retirementScore ?? undefined,
            destinyTier,
            excludedEventIds,
            excludedNarrativeKeys: nextSeenNarrativeKeys,
          })
        : careerArc === 'prime'
          ? buildPrimeCareerArc({
            background: nextBackground,
            style: nextActiveStyle,
            traits: updatedTraits,
            record: refreshedRecord,
            secondarySports: nextSecondarySports,
            currentPath: nextPath,
            mmaPathUnlocked: nextMmaPathUnlocked,
            isProfessional: nextProfessionalStatus,
            contractStatus: nextContractStatus,
            money: updatedResources.money,
            sportingNotoriety: refreshedSportingNotoriety,
            mediaNotoriety: refreshedMediaNotoriety,
            tendencies: updatedTendencies,
            choiceHistory: [...choiceHistory, choice.id],
            careerLevel: nextTrack[nextLevelIndex],
            honours: updatedHonours,
            excludedEventIds,
            excludedNarrativeKeys: nextSeenNarrativeKeys,
            combatArchetypeId: nextCombatArchetypeId,
            })
          : buildAdultCareerArc({
            background: nextBackground,
            style: nextActiveStyle,
            traits: updatedTraits,
            record: refreshedRecord,
            secondarySports: nextSecondarySports,
            currentPath: nextPath,
            mmaPathUnlocked: nextMmaPathUnlocked,
            isProfessional: nextProfessionalStatus,
            contractStatus: nextContractStatus,
            money: updatedResources.money,
            sportingNotoriety: refreshedSportingNotoriety,
            mediaNotoriety: refreshedMediaNotoriety,
            choiceHistory: [...choiceHistory, choice.id],
            excludedEventIds,
            excludedNarrativeKeys: nextSeenNarrativeKeys,
            currentAge,
            currentCareerLevelId: nextTrack[nextLevelIndex]?.id,
            honours: updatedHonours,
            rareTraitId: identity.rareTrait?.id,
            destinyTier,
            combatArchetypeId: nextCombatArchetypeId,
            })
      const combatIdentityEvent = nextActiveStyle.id !== activeStyle.id && !switchesToMma
        ? [createCombatArchetypeEvent(nextActiveStyle, `transition-${choiceHistory.length}`)]
        : []
      const refreshedRemainder = (choice.relocation
        ? refreshedArc
        : eventsAfterCompletedEvent(refreshedArc, event.id))
        .filter((careerEvent) => !event.fightSequence || careerEvent.fightSequence?.id !== event.fightSequence.id)
      setAdultEvents([
        ...adultEvents.slice(0, eventIndex + 1),
        ...combatIdentityEvent,
        ...(refusalFollowUp ? [refusalFollowUp] : []),
        ...refreshedRemainder,
      ])
    } else if (refusalFollowUp) {
      const currentTimeline = adultEvents ?? youthEvents
      const replacementTimeline = createFightRefusalTimeline(
        currentTimeline,
        eventIndex,
        refusalFollowUp,
        replacementFightEvents,
      )
      if (adultEvents) setAdultEvents(replacementTimeline)
      else setYouthEvents(replacementTimeline)
    }

    if (adultEvents && choice.challengeFight) {
      const challengeFight = choice.challengeFight
      const fightEvent = createProvocationFightOffer(challengeFight, activeStyle, currentCalendarYear)
      const fightSequence = expandFightTimeline([fightEvent], activeStyle.id, isProfessional)
      setCalledOutFighterIds((current) => ({
        ...current,
        [challengeFight.leagueId]: challengeFight.fighterId,
      }))
      setAdultEvents((current) => {
        if (!current || current.some((careerEvent) => careerEvent.id === fightEvent.id || careerEvent.fightSequence?.id === `fight-${fightEvent.id}`)) return current
        return [
          ...current.slice(0, eventIndex + 1),
          ...fightSequence,
          ...current.slice(eventIndex + 1),
        ]
      })
    }

    setTraits(updatedTraits)
    setResources(updatedResources)
    setTendencies(updatedTendencies)
    setMonthsElapsed((current) => clampCareerMonthsElapsed(current + event.timeCost))
    setResolution({
      kind: choice.declinesFight ? 'fight-refused' : 'standard',
      summary: `${fightResult?.won === true
        ? choice.winResult ?? getOutcomeSentence(event.id, true)
        : fightResult?.won === false
          ? choice.lossResult ?? getOutcomeSentence(event.id, false)
          : getOutcomeSentence(event.id, null)}${contractBreachSummary ? ` ${contractBreachSummary}` : ''}`,
      fightWon: fightResult?.won ?? null,
      opponent: fightResult ? fightOffer?.opponentName ?? fightResult.opponent : null,
      championshipWon: fightResult?.won === true && Boolean(fightOffer?.titleFight),
      championshipTitle,
      newTraits: unlockedTraits,
      uncertainty,
      traitChanges,
      resourceChanges,
      moneyCurrency: choice.moneyCurrency,
      followersChange,
    })
  }

  function acceptFightOffer() {
    if (!fightOffer) return
    setAcceptedFightOfferKeys((current) => current.includes(fightOffer.key) ? current : [...current, fightOffer.key])
    setAcceptedFightRolls((current) => current[fightOffer.key] === undefined
      ? { ...current, [fightOffer.key]: random() }
      : current)
    setAcceptedFightChances((current) => current[fightOffer.key] === undefined
      ? { ...current, [fightOffer.key]: fightOffer.winChance }
      : current)
  }

  function refuseFightOffer() {
    if (!fightOffer) return
    const nextRefusalStreak = fightRefusalStreak + 1
    if (fightOffer.leagueId && fightOffer.opponentId) {
      setCalledOutFighterIds((current) => current[fightOffer.leagueId!] === fightOffer.opponentId
        ? { ...current, [fightOffer.leagueId!]: '' }
        : current)
    }
    choose({
      id: `${fightOffer.key}-refused`,
      text: 'Refuser le combat',
      result: isMajorFight ? 'Occasion abandonnée.' : 'Offre déclinée.',
      effects: { confidence: -1, notoriety: isMajorFight ? -3 : -Math.min(2, Math.max(0, nextRefusalStreak - 1)) },
      resources: {
        morale: isMajorFight ? -4 : -Math.min(3, nextRefusalStreak),
        reputation: isMajorFight ? -6 : -Math.min(4, nextRefusalStreak),
        fatigue: -6,
      },
      tendencies: { discretion: 1, professionalism: isMajorFight ? -1 : 0 },
      declinesFight: true,
    })
  }

  function continueCareer() {
    if (finished || shouldForceRetirement(monthsElapsed)) {
      if (retirementScore === null) setRetirementScore(liveLegacyScore)
      setResolution(null)
      setFinished(true)
      return
    }
    const completedEvent = events[eventIndex]
    if (!completedEvent) {
      setEventIndex(safeEventIndex)
      setResolution(null)
      return
    }
    const intermediateRound = Boolean(completedEvent.fightSequence && completedEvent.fightSequence.round < completedEvent.fightSequence.totalRounds)
    if (intermediateRound) {
      const nextRoundIndex = getNextFightRoundIndex(events, eventIndex)
      if (nextRoundIndex !== null) {
        setEventIndex(nextRoundIndex)
        setResolution(null)
        return
      }
      const repairedTimeline = repairFightTimeline(events, eventIndex)
      if (adultEvents) setAdultEvents(repairedTimeline.events)
      else setYouthEvents(repairedTimeline.events)
      setEventIndex(repairedTimeline.eventIndex)
      setResolution(null)
      return
    }
    const completedFight = /^(adult|prime|veteran)-fight-/.test(completedEvent.id)
      || ['under-pressure', 'short-notice', 'regional-championship'].includes(completedEvent.id)
    const recoveryBase = completedFight
      ? 13
      : completedEvent.id.includes('camp') || completedEvent.id.includes('prep')
        ? 6
        : completedEvent.category === 'Sport'
          ? 8
          : 11
    const disciplineRecovery = Math.max(0, Math.floor((traits.discipline - 50) / 15))
    const healthPenalty = resources.health < 45 ? 3 : resources.health < 70 ? 1 : 0
    const fatigueRecovery = intermediateRound ? 0 : Math.max(4, recoveryBase + disciplineRecovery - healthPenalty)
    if (fatigueRecovery > 0) {
      setResources((current) => ({
        ...current,
        fatigue: clamp(current.fatigue - fatigueRecovery, 0, 100),
      }))
    }

    if (eventIndex === events.length - 1) {
      if (!adultEvents) {
        setAdultEvents(buildAdultCareerArc({
          background: currentBackground,
          style: activeStyle,
          traits,
          record,
          secondarySports,
          currentPath,
          mmaPathUnlocked,
          isProfessional,
          contractStatus,
          money: resources.money,
          sportingNotoriety,
          mediaNotoriety,
          choiceHistory,
          currentAge,
          currentCareerLevelId: careerTrack[careerLevelIndex]?.id,
          honours,
          rareTraitId: identity.rareTrait?.id,
          destinyTier,
          excludedNarrativeKeys: seenNarrativeKeys,
          combatArchetypeId,
        }))
        setEventIndex(0)
        setMonthsElapsed((current) => Math.max(current, 16))
        setResolution(null)
        setInterlude(null)
        return
      }
      if (careerArc === 'adult') {
        setAdultEvents(buildPrimeCareerArc({
          background: currentBackground,
          style: activeStyle,
          traits,
          record,
          secondarySports,
          currentPath,
          mmaPathUnlocked,
          isProfessional,
          contractStatus,
          money: resources.money,
          sportingNotoriety,
          mediaNotoriety,
          tendencies,
          choiceHistory,
          careerLevel: careerTrack[careerLevelIndex],
          honours,
          excludedNarrativeKeys: seenNarrativeKeys,
          combatArchetypeId,
        }))
        setCareerArc('prime')
        setEventIndex(0)
        setResolution(null)
        setInterlude(null)
        return
      }
      if (careerArc === 'prime') {
        setAdultEvents(buildVeteranCareerArc({
          background: currentBackground,
          style: activeStyle,
          traits,
          record,
          secondarySports,
          currentPath,
          mmaPathUnlocked,
          isProfessional,
          contractStatus,
          money: resources.money,
          sportingNotoriety,
          mediaNotoriety,
          tendencies,
          choiceHistory,
          careerLevel: careerTrack[careerLevelIndex],
          honoursCount: honours.length,
          internationalWins,
          careerLevelProgress,
          legacyScoreOverride: retirementScore ?? undefined,
          destinyTier,
          excludedNarrativeKeys: seenNarrativeKeys,
        }))
        setCareerArc('veteran')
        setEventIndex(0)
        setResolution(null)
        setInterlude(null)
        return
      }
      setFinished(true)
      setResolution(null)
      return
    }

    const completedIndex = eventIndex
    const completedPrivateLeagueFight = Boolean(
      activeLeague
      && currentLeagueState
      && resolution?.kind !== 'fight-refused'
      && !intermediateRound
      && /^(adult|prime|veteran)-fight-/.test(events[completedIndex]?.id),
    )
    const privateLeagueNarrative = completedPrivateLeagueFight && activeLeague && currentLeagueState
      ? createPrivateLeagueNarrative(
          activeLeague,
          currentLeagueState,
          identity,
          currentCalendarYear,
          traits,
          mediaNotoriety,
          choiceHistory,
        )
      : null
    const postFightNarratives = privateLeagueNarrative ? [privateLeagueNarrative] : []
    if (adultEvents && resolution?.kind !== 'fight-refused' && events[completedIndex]?.id.startsWith('adult-fight-')) {
      const refreshedArc = buildAdultCareerArc({
        background: currentBackground,
        style: activeStyle,
        traits,
        record,
        secondarySports,
        currentPath,
        mmaPathUnlocked,
        isProfessional,
        contractStatus,
        money: resources.money,
        sportingNotoriety,
        mediaNotoriety,
        choiceHistory,
        excludedEventIds: adultEvents.slice(0, completedIndex + 1).map((careerEvent) => careerEvent.id),
        excludedNarrativeKeys: seenNarrativeKeys,
        currentAge,
        currentCareerLevelId: careerTrack[careerLevelIndex]?.id,
        honours,
        rareTraitId: identity.rareTrait?.id,
        destinyTier,
        combatArchetypeId,
      })
      setAdultEvents([
        ...adultEvents.slice(0, completedIndex + 1),
        ...postFightNarratives,
        ...eventsAfterCompletedEvent(refreshedArc, events[completedIndex].id),
      ])
    }
    if (adultEvents && resolution?.kind !== 'fight-refused' && careerArc === 'prime' && events[completedIndex]?.id.startsWith('prime-fight-')) {
      const refreshedArc = buildPrimeCareerArc({
        background: currentBackground,
        style: activeStyle,
        traits,
        record,
        secondarySports,
        currentPath,
        mmaPathUnlocked,
        isProfessional,
        contractStatus,
        money: resources.money,
        sportingNotoriety,
        mediaNotoriety,
        tendencies,
        choiceHistory,
        careerLevel: careerTrack[careerLevelIndex],
        honours,
        excludedEventIds: adultEvents.slice(0, completedIndex + 1).map((careerEvent) => careerEvent.id),
        excludedNarrativeKeys: seenNarrativeKeys,
        combatArchetypeId,
      })
      setAdultEvents([
        ...adultEvents.slice(0, completedIndex + 1),
        ...postFightNarratives,
        ...eventsAfterCompletedEvent(refreshedArc, events[completedIndex].id),
      ])
    }
    if (adultEvents && resolution?.kind !== 'fight-refused' && careerArc === 'veteran' && /^(?:prime-fight-late|veteran-fight)-/.test(events[completedIndex]?.id ?? '')) {
      const refreshedArc = buildVeteranCareerArc({
        background: currentBackground,
        style: activeStyle,
        traits,
        record,
        secondarySports,
        currentPath,
        mmaPathUnlocked,
        isProfessional,
        contractStatus,
        money: resources.money,
        sportingNotoriety,
        mediaNotoriety,
        tendencies,
        choiceHistory,
        careerLevel: careerTrack[careerLevelIndex],
        honoursCount: honours.length,
        internationalWins,
        careerLevelProgress,
        legacyScoreOverride: retirementScore ?? undefined,
        destinyTier,
        excludedEventIds: adultEvents.slice(0, completedIndex + 1).map((careerEvent) => careerEvent.id),
        excludedNarrativeKeys: seenNarrativeKeys,
      })
      setAdultEvents([
        ...adultEvents.slice(0, completedIndex + 1),
        ...postFightNarratives,
        ...eventsAfterCompletedEvent(refreshedArc, events[completedIndex].id),
      ])
    }
    setEventIndex((current) => current + 1)
    setResolution(null)

    const lateCrossroads = events[completedIndex]?.id === 'regional-championship'
      && seenOpportunityIds.length === 0
      && random() < 0.55

    if (lateCrossroads) {
      const offer = createPathOpportunity(
        activeStyle,
        traits,
        tendencies,
        resources,
        record,
        seenOpportunityIds,
        currentPath,
        mmaPathUnlocked,
        narrativeBadges,
        careerTrack[careerLevelIndex],
      )
      setSeenOpportunityIds((current) => [...current, offer.id])
      setInterlude({
        type: 'opportunity',
        offer,
      })
      return
    }

  }

  function choosePath(choice: PathChoice) {
    let updatedTraits = { ...traits }
    const updatedResources = { ...resources }
    const updatedTendencies = { ...tendencies }

    for (const [key, value] of Object.entries(choice.effects ?? {})) {
      const traitKey = key as TraitKey
      updatedTraits[traitKey] = clampTrait(traitKey, updatedTraits[traitKey] + (value ?? 0))
    }

    const pathVisibilityGain = Math.max(0, choice.effects?.popularity ?? 0)
      + Math.max(0, choice.resources?.reputation ?? 0) / 2
    if (pathVisibilityGain > 0) {
      updatedTraits.notoriety = clampTrait('notoriety', updatedTraits.notoriety + Math.ceil(pathVisibilityGain / 2))
    }
    for (const [key, value] of Object.entries(choice.resources ?? {})) {
      const resourceKey = key as ResourceKey
      updatedResources[resourceKey] = resourceKey === 'money'
        ? updatedResources[resourceKey] + normalizeNarrativeMoneyChange(value ?? 0, {
            isProfessional,
            professionalWins: professionalRecord.wins,
            careerLevelId: careerTrack[careerLevelIndex].id,
            mediaNotoriety,
            sportingNotoriety,
          })
        : clamp(updatedResources[resourceKey] + (value ?? 0), 0, 100)
    }
    for (const [key, value] of Object.entries(choice.tendencies ?? {})) {
      const tendencyKey = key as TendencyKey
      updatedTendencies[tendencyKey] += value ?? 0
    }

    const uncertainty = resolveUncertainty(choice, updatedTraits, destinyTier, 'Parcours')
    for (const [key, value] of Object.entries(uncertainty.traitEffects)) {
      const traitKey = key as TraitKey
      updatedTraits[traitKey] = clampTrait(traitKey, updatedTraits[traitKey] + (value ?? 0))
    }
    for (const [key, value] of Object.entries(uncertainty.resourceEffects)) {
      const resourceKey = key as ResourceKey
      updatedResources[resourceKey] = resourceKey === 'money'
        ? updatedResources[resourceKey] + normalizeNarrativeMoneyChange(value ?? 0, {
            isProfessional,
            professionalWins: professionalRecord.wins,
            careerLevelId: careerTrack[careerLevelIndex].id,
            mediaNotoriety,
            sportingNotoriety,
          })
        : clamp(updatedResources[resourceKey] + (value ?? 0), 0, 100)
    }

    updatedTraits = applyAttributeProgression(
      updatedTraits,
      traits,
      careerTrack[careerLevelIndex].id,
      destinyTier,
      `path:${choice.id}`,
    )

    const nextPath = choice.pathName ?? currentPath
    setTraits(updatedTraits)
    updatedResources.money = Math.max(0, updatedResources.money)
    setResources(updatedResources)
    setTendencies(updatedTendencies)
    setCurrentPath(nextPath)
    setInterlude(null)
  }

  if (finished) {
    return (
      <main className="career-game retirement-screen">
        <section className={`legacy-card legacy-${legacyTier.id}`}>
          <header className="legacy-header">
            <div>
              <p className="event-kicker">CARRIÈRE TERMINÉE · {currentAge} ANS</p>
              <span className="legacy-identity">
                <CountryFlag countryId={background.country.id} countryName={background.country.title} />
                {identity.firstName} {identity.lastName}
              </span>
              <small>{identity.city} · {physical.heightCm} cm · {physical.competitionWeightKg} kg · {activeStyle.title}</small>
            </div>
            <div className="legacy-score" aria-label={`Note finale ${legacyScore} sur 100`}>
              <strong>{legacyScore}</strong>
              <span>/ 100</span>
            </div>
          </header>

          <div className="legacy-verdict">
            <span>HÉRITAGE</span>
            <h1>{legacyTier.title}</h1>
            <p>{legacyTier.text}</p>
          </div>

          <div className="legacy-record-grid">
            <article>
              <span>Palmarès amateur</span>
              <strong>{recordSummary(amateurRecord)}</strong>
            </article>
            <article>
              <span>Palmarès professionnel</span>
              <strong>{recordSummary(professionalRecord)}</strong>
            </article>
            {streetFightRecord.wins + streetFightRecord.losses > 0 ? (
              <article>
                <span>Combats de rue</span>
                <strong>{recordSummary(streetFightRecord)}</strong>
              </article>
            ) : null}
            <article>
              <span>Victoires internationales</span>
              <strong>{internationalWins}</strong>
            </article>
            <article>
              <span>Titres remportés</span>
              <strong>{honours.length}</strong>
            </article>
            <article>
              <span>Dernier échelon</span>
              <strong>{displayedCareerLevel.title}</strong>
            </article>
            <article>
              <span>Patrimoine final</span>
              <strong title={formatMoney(resources.money, background.country.id)}>{formatCompactMoney(resources.money, background.country.id)}</strong>
            </article>
            <article>
              <span>Abonnés</span>
              <strong>{formatFollowerCount(getFollowerCount(traits.notoriety))}</strong>
            </article>
          </div>

          <div className="legacy-details">
            <section>
              <div className="legacy-section-title"><span>STATISTIQUES FINALES</span><small>niveau atteint à la retraite</small></div>
              <div className="legacy-stats">
                {visibleTraits.map((key) => {
                  const scoreColor = getScoreColor(traits[key])
                  return (
                    <div key={key}>
                      <span>{traitLabels[key]}</span>
                      <i><b style={{ width: `${traits[key]}%`, backgroundColor: scoreColor }} /></i>
                      <strong style={key === 'notoriety' ? undefined : { color: scoreColor }}>
                        {key === 'notoriety' ? getNotorietyLabel(traits[key], careerTrack[careerLevelIndex].id, internationalWins, hasLegendaryBelt(honours)) : traits[key]}
                      </strong>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="legacy-honours">
              <div className="legacy-section-title"><span>PALMARÈS</span><small>titres et distinctions</small></div>
              {honours.length > 0 ? (
                <ul>
                  {honours.map((honour) => <li key={honour.id}><span>{honour.year}</span><strong>{cleanHonourTitle(honour.title)}</strong><small>{honour.division}</small></li>)}
                </ul>
              ) : <p>Aucun titre majeur remporté.</p>}
            </section>
          </div>

          <footer className="legacy-aftercare">
            <span>APRÈS-CARRIÈRE</span>
            <strong>{currentPath}</strong>
            <small>{earnedTraits.length} trait{earnedTraits.length > 1 ? 's' : ''} de carrière · {narrativeBadges.length} badge{narrativeBadges.length > 1 ? 's' : ''} narratif{narrativeBadges.length > 1 ? 's' : ''}</small>
          </footer>
          <div className="legacy-actions">
            <button className="primary-button" type="button" onClick={onReturnToMenu}>Menu principal</button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className={`career-game${sceneVisual ? ' has-scene-visual' : ''}`}>
      {sceneVisual ? (
        <div className={`career-scene-visual scene-${sceneVisual.tone}`} aria-hidden="true">
          <div
            key={sceneVisual.id}
            style={{
              backgroundImage: `url("${sceneVisual.url}")`,
              backgroundPosition: sceneVisual.focalPoint,
            }}
          />
        </div>
      ) : null}
      <CareerHud
        identity={identity}
        style={activeStyle}
        physical={physical}
        secondarySports={secondarySports}
        age={currentAge}
        month={currentMonth}
        calendarYear={currentCalendarYear}
        resources={resources}
        record={record}
        amateurRecord={amateurRecord}
        streetFightRecord={streetFightRecord}
        professionalRecord={professionalRecord}
        archivedDisciplineRecords={archivedDisciplineRecords}
        financialAssets={financialAssets}
        isProfessional={isProfessional}
        contractStatus={contractStatus}
        honours={honours}
        notorietyLabel={getNotorietyLabel(traits.notoriety, careerTrack[careerLevelIndex].id, internationalWins, hasLegendaryBelt(honours))}
        followers={getFollowerCount(traits.notoriety)}
        streetPathActive={streetPathActive}
        careerLevel={displayedCareerLevel}
        countryId={background.country.id}
        countryName={background.country.title}
        residenceCountryId={residenceCountryId}
        residenceCountryName={residenceCountryName}
        residenceCity={residenceCity}
        combatArchetypeTitle={getCombatArchetype(combatArchetypeId)?.title ?? 'À définir'}
      />

      <div className="career-stage">
        <section className="event-panel">
          {interlude ? (
            <InterludePanel
              interlude={interlude}
              currentPath={currentPath}
              onChoosePath={choosePath}
            />
          ) : null}
          <div className={`${interlude ? 'event-content hidden' : 'event-content'} tone-${eventTone}${showFightOffer && !resolution ? ' fight-offer-mode' : ''}`}>
          {!showFightOffer ? <>
            <div className="event-meta">
              <span className={`scenario-tone tone-${eventTone}`}>{eventToneLabels[eventTone]} · {getEventPhase(event.id)}</span>
              <span>{currentMonth} {currentCalendarYear} · {currentAge} ans · {eventIndex + 1} / {events.length}</span>
            </div>
            <div className="career-event-progress" aria-label={`Progression : ${eventIndex + 1} événements sur ${events.length}`}>
              <i style={{ width: `${((eventIndex + 1) / events.length) * 100}%` }} />
            </div>
          </> : null}

          {fightSetup && !showFightOffer ? (
            <div className="combat-alert" aria-label="Événement de combat">
              <span>{isStreetFightEvent ? 'COMBAT DE RUE' : event.id === 'street-cage-audition' ? 'AUDITION EN CAGE' : 'COMBAT'}</span>
              <small>{isUnofficialFightEvent ? 'HORS PALMARÈS OFFICIEL' : event.fightSequence ? `ROUND ${event.fightSequence.round}` : 'AFFICHE OFFICIELLE'}</small>
            </div>
          ) : null}

          {!showFightOffer && isCompetitionEvent(event) ? (
            <div className={`competition-context competition-${competitionScope}`}>
              <span aria-hidden="true">{competitionPresentation.icon}</span>
              <div>
                <small>{competitionPresentation.label}</small>
                <strong>{competitionTitle}</strong>
              </div>
              {competitionScope === 'international' ? <em>GRANDE SCÈNE</em> : null}
            </div>
          ) : null}

          {!resolution ? (
            showFightOffer && fightOffer ? (
              <section className="fight-offer-card">
                <p className="fight-offer-kicker">PROPOSITION DE COMBAT</p>
                <h1>Combat pour {fightOffer.stake} contre {fightOffer.opponentName}</h1>
                <div className="fight-offer-league">
                  <span>Organisation</span>
                  <strong>{fightOffer.league}</strong>
                </div>
                <div className="fight-ranking-matchup" aria-label="Comparaison des classements">
                  <div>
                    <small>Votre rang</small>
                    <strong>{fightOffer.playerRank === 1 ? 'CHAMPION' : fightOffer.playerRank ? `#${fightOffer.playerRank}` : 'NON CLASSÉ'}</strong>
                    <span>{identity.firstName} {identity.lastName}</span>
                  </div>
                  <b aria-hidden="true">VS</b>
                  <div>
                    <small>Rang adverse</small>
                    <strong>{fightOffer.opponentRank === 1 ? 'CHAMPION' : fightOffer.opponentRank ? `#${fightOffer.opponentRank}` : 'NON CLASSÉ'}</strong>
                    <span>{fightOffer.opponentName}</span>
                  </div>
                </div>
                <p className={`ranking-advice ranking-${fightOffer.rankingTone}`}>{fightOffer.rankingAdvice}</p>
                <div className="opponent-profile">
                  <div className="opponent-monogram" aria-hidden="true">{fightOffer.opponentName.split(' ').map((part) => part[0]).join('')}</div>
                  <div>
                    <small>{fightOffer.opponentRole}</small>
                    <strong>{fightOffer.opponentName}</strong>
                    <span>{fightOffer.opponentAge} ans · Palmarès {fightOffer.opponentRecord}</span>
                    <span className="opponent-nationality">
                      <CountryFlag countryId={fightOffer.opponentCountryId} countryName={fightOffer.opponentCountryName} className="opponent-flag" />
                      Originaire de {fightOffer.opponentCountryName}
                    </span>
                  </div>
                </div>
                <div className="opponent-style-scout">
                  <div>
                    <small>Style adverse</small>
                    <strong>{fightOffer.opponentStyleName}</strong>
                    <span>{fightOffer.opponentStyleTagline}</span>
                  </div>
                  <p>{fightOffer.opponentStyleAdvice}</p>
                </div>
                <div className="fight-offer-stats">
                  <div>
                    <span>Probabilité de victoire</span>
                    <strong>{fightOffer.winChance} %</strong>
                    <i><b style={{ width: `${fightOffer.winChance}%` }} /></i>
                    <small>Estimation avant votre stratégie</small>
                  </div>
                  <div>
                    <span>Cash prize</span>
                    <strong>{fightOffer.purse > 0 ? formatMoney(fightOffer.purse, background.country.id) : 'Aucune bourse'}</strong>
                    <small>{isProfessional ? 'Bourse annoncée pour cette affiche' : 'Circuit amateur · prestige prioritaire'}</small>
                  </div>
                </div>
                <div className="fight-offer-actions">
                  <button className="accept-fight-button" type="button" onClick={acceptFightOffer}>Accepter le combat</button>
                  <button className="refuse-fight-button" type="button" onClick={refuseFightOffer}>Refuser le combat</button>
                </div>
              </section>
            ) : <>
              <span className="event-icon" aria-hidden="true">{eventIcon(event.id)}</span>
              <h1>{displayedEventTitle}</h1>
              <p className="event-prompt">{displayedEventPrompt}</p>
              {fightSetup && fightOffer ? (
                <div className="opponent-style-scout opponent-style-scout-compact">
                  <div>
                    <small>Style de {fightOffer.opponentName}</small>
                    <strong>{fightOffer.opponentStyleName}</strong>
                  </div>
                  <p>{fightOffer.opponentStyleAdvice}</p>
                </div>
              ) : null}
              <div className="career-choices">
                {availableChoices.map((choice) => {
                  const moneyCost = getChoiceMoneyCost(choice)
                  const missingMoney = Math.max(0, moneyCost - resources.money)
                  const unavailable = missingMoney > 0
                  const traitDirection = getChoiceNarrativeDirection(choice)
                  const combatGuidance = getCombatChoiceGuidance(choice)
                  const isCombatChoice = Boolean(choice.fight || choice.earlyFinish || event.fightSequence)
                  const choiceClassName = [
                    unavailable ? 'choice-unavailable' : '',
                    combatGuidance ? `combat-choice-${combatGuidance.signal}` : '',
                  ].filter(Boolean).join(' ') || undefined

                  return (
                    <button
                      type="button"
                      key={choice.id}
                      className={choiceClassName}
                      disabled={unavailable}
                      onClick={() => choose(choice)}
                    >
                      <span>{choice.text}</span>
                      {combatGuidance ? <CombatChoiceGuidance {...combatGuidance} /> : null}
                      {!isCombatChoice && traitDirection ? <ChoiceTraitCue direction={traitDirection} /> : null}
                      <small>{unavailable ? `Il manque ${formatMoney(missingMoney, background.country.id)}` : 'Choisir →'}</small>
                    </button>
                  )
                })}
              </div>
              {fightSetup && combatArchetypeId ? (
                <p className="choice-reminder">Vert : adapté à ton style, avec de meilleures chances. Jaune : chances moyennes, avec une possible conséquence inattendue.</p>
              ) : null}
            </>
          ) : resolution.championshipWon ? (
            <div className="championship-celebration" aria-live="assertive">
              <div
                className="championship-celebration-visual"
                style={sceneVisual ? {
                  '--championship-image': `url(${sceneVisual.url})`,
                  '--championship-focus': sceneVisual.focalPoint ?? 'center',
                } as CSSProperties : undefined}
                role="img"
                aria-label="Célébration de la victoire pour la ceinture"
              >
                <div className="championship-celebration-emojis" aria-hidden="true">🏆 👑 🎉 🥇 🎊</div>
                <div className="championship-celebration-copy">
                  <span>VICTOIRE POUR LA CEINTURE</span>
                  <h2>TU ES CHAMPION !!!!</h2>
                  {resolution.championshipTitle ? <strong>{resolution.championshipTitle}</strong> : null}
                </div>
              </div>
              <div className="championship-celebration-details">
                <p>{resolution.summary}</p>
                <ImpactList
                  traitChanges={resolution.traitChanges}
                  resourceChanges={resolution.resourceChanges}
                  followersChange={resolution.followersChange}
                  countryId={background.country.id}
                  moneyCurrency={resolution.moneyCurrency}
                />
                {resolution.newTraits.map((trait) => (
                  <div className="new-trait" key={trait.id}>
                    <span>NOUVEAU TRAIT</span>
                    <strong>{trait.title}</strong>
                  </div>
                ))}
                <button className="primary-button" type="button" onClick={continueCareer}>
                  Continuer la carrière
                </button>
              </div>
            </div>
          ) : (
            <div className={`resolution-panel ${resolution.fightWon !== null ? 'fight-resolution' : ''} ${resolution.kind === 'fight-refused' ? 'fight-refused-resolution' : ''} resolution-${resolution.fightWon === true ? 'positive' : resolution.fightWon === false ? 'negative' : resolution.uncertainty.tone}`} aria-live="polite">
              {resolution.kind === 'fight-refused' ? <p className="refusal-status">COMBAT REFUSÉ · AUCUN RÉSULTAT AU PALMARÈS</p> : null}
              {resolution.opponent && resolution.fightWon === null ? <p className="result-opponent">{resolution.opponent}</p> : null}
              <p className={resolution.fightWon === true ? 'result-summary win' : resolution.fightWon === false ? 'result-summary loss' : 'result-summary'}>
                {resolution.summary}
              </p>
              <ImpactList
                traitChanges={resolution.traitChanges}
                resourceChanges={resolution.resourceChanges}
                followersChange={resolution.followersChange}
                countryId={background.country.id}
                moneyCurrency={resolution.moneyCurrency}
              />
              {resolution.newTraits.map((trait) => (
                <div className="new-trait" key={trait.id}>
                  <span>NOUVEAU TRAIT</span>
                  <strong>{trait.title}</strong>
                </div>
              ))}
              <button className="primary-button" type="button" onClick={continueCareer}>
                {resolution.kind === 'fight-refused' ? 'Réorganiser le calendrier' : 'Continuer'}
              </button>
            </div>
          )}
          </div>
        </section>

        <aside className="career-side-panel">
        <LeagueHierarchyPanel styleId={activeStyle.id} activeLeagueShortName={activeLeague?.shortName ?? null} />
        {activeLeague && currentLeagueState ? (
          <LeagueRankingPanel
            league={activeLeague}
            state={currentLeagueState}
            player={{
              name: `${identity.firstName} ${identity.lastName}`,
              countryId: background.country.id,
              age: currentAge,
              wins: record.wins,
              losses: record.losses,
              rating: Math.round(getStylePerformanceRating(traits, activeStyle.id)),
            }}
            selectedFighterId={calledOutFighterIds[activeLeague.id] ?? null}
            onCallOut={(fighter) => setCalledOutFighterIds((current) => ({ ...current, [activeLeague.id]: fighter.id }))}
          />
        ) : null}
        <details className="fighter-evolution">
          <summary className="evolution-title">
            <span>ÉVOLUTION</span>
            <small>Afficher les attributs, traits et badges</small>
          </summary>
          <div className="evolution-content" aria-live="polite">
            <div className="evolution-traits">
              {visibleTraits.map((key) => {
                const scoreColor = getScoreColor(traits[key])
                return (
                  <div className={resolution?.traitChanges[key] ? 'trait-updated' : ''} key={key}>
                    <span>{traitLabels[key]}</span>
                    <div><i style={{ width: `${traits[key]}%`, backgroundColor: scoreColor }} /></div>
                    <strong
                      className={key === 'notoriety' ? 'text-value' : ''}
                      style={key === 'notoriety' ? undefined : { color: scoreColor }}
                    >
                      {key === 'notoriety'
                        ? getNotorietyLabel(traits[key], careerTrack[careerLevelIndex].id, internationalWins, hasLegendaryBelt(honours))
                        : traits[key]}
                    </strong>
                    {resolution?.traitChanges[key] ? (
                      <em className={resolution.traitChanges[key]! > 0 ? 'positive' : 'negative'}>
                        {resolution.traitChanges[key]! > 0 ? '+' : ''}{resolution.traitChanges[key]}
                      </em>
                    ) : null}
                  </div>
                )
              })}
            </div>
            <TraitCollection innateTrait={identity.rareTrait ?? undefined} earnedTraits={earnedTraits} compact />
            <BadgeCollection badges={narrativeBadges} compact />
          </div>
        </details>
        </aside>
      </div>
    </main>
  )
}

function LeagueHierarchyPanel({
  styleId,
  activeLeagueShortName,
}: {
  styleId: string
  activeLeagueShortName: string | null
}) {
  const hierarchy = [...getLeagueHierarchy(styleId)].reverse()

  if (hierarchy.length === 0) return null

  return (
    <section className="league-hierarchy-panel" aria-label="Organisations privées">
      <header>
        <div>
          <span>ORGANISATIONS PRIVÉES</span>
          <small>Du sommet aux organisations d’accès</small>
        </div>
        <b aria-hidden="true">♛</b>
      </header>
      <div className="league-hierarchy">
        {hierarchy.map((entry, index) => {
          const tierClass = entry.prestige === 'élite' ? 'elite' : entry.prestige
          const active = entry.shortName === activeLeagueShortName
          const isSummit = styleId === 'mma' && entry.shortName === 'UTC'
          return (
            <div
              className={`league-tier league-tier-${tierClass}${active ? ' active' : ''}${isSummit ? ' summit' : ''}`}
              key={entry.shortName}
              title={entry.name}
            >
              <b>{isSummit ? '♛' : index + 1}</b>
              <div>
                <strong>{entry.shortName}</strong>
                <small>{entry.name}</small>
              </div>
              {active ? <em>ACTUELLE</em> : null}
            </div>
          )
        })}
      </div>
      {styleId === 'mma' ? <p><strong>UTC</strong> est le sommet mondial du MMA.</p> : null}
    </section>
  )
}

function LeagueRankingPanel({
  league,
  state,
  player,
  selectedFighterId,
  onCallOut,
}: {
  league: LeagueDefinition
  state: LeagueState
  player: { name: string; countryId: string; age: number; wins: number; losses: number; rating: number }
  selectedFighterId: string | null
  onCallOut: (fighter: LeagueFighter) => void
}) {
  const rankedFighters = getRankedFighters(state)
  const prestigeClass = league.prestige === 'élite' ? 'elite' : league.prestige
  const localPlayerRecord = `${player.wins}-${player.losses}`
  const playerFightCount = player.wins + player.losses
  const top15Eligible = canEnterLeagueTop15(player)
  const fightsBeforeStandardEligibility = Math.max(0, 15 - playerFightCount)
  const fightsBeforePerfectEligibility = player.losses === 0
    ? Math.max(0, 10 - playerFightCount)
    : null
  const rows = [
    ...rankedFighters.map((fighter) => ({
      id: fighter.id,
      rank: fighter.displayRank!,
      name: fighterFullName(fighter),
      countryId: fighter.countryId,
      record: `${fighter.wins}-${fighter.losses}`,
      fighter,
      isPlayer: false,
    })),
    ...(state.playerRank ? [{
      id: 'player',
      rank: state.playerRank,
      name: player.name,
      countryId: player.countryId,
      record: localPlayerRecord,
      fighter: null,
      isPlayer: true,
    }] : []),
  ].sort((first, second) => first.rank - second.rank).slice(0, 15)

  return (
    <details className={`league-ranking league-prestige-${prestigeClass}`} open>
      <summary>
        <span>{league.shortName} · CLASSEMENT</span>
        <small>{state.playerRank ? `Vous êtes #${state.playerRank}` : 'Prospect non classé'}</small>
      </summary>
      <div className="league-ranking-content">
        <header>
          <strong>{league.name}</strong>
          <span>Top 15 · catégorie actuelle</span>
        </header>
        <ol>
          {rows.map((row) => {
            const country = countries.find((candidate) => candidate.id === row.countryId)
            const callOutAvailable = row.fighter ? canCallOutFighter(state, row.fighter, player) : false
            return (
              <li className={row.isPlayer ? 'player-ranking-row' : undefined} key={row.id}>
                <b>{row.rank === 1 ? 'C' : row.rank}</b>
                <CountryFlag countryId={row.countryId} countryName={country?.title ?? row.countryId} />
                <div>
                  <strong>{row.name}</strong>
                  <small>{row.record}</small>
                </div>
                {row.isPlayer ? <em>VOUS</em> : callOutAvailable ? (
                  <button
                    className={selectedFighterId === row.id ? 'callout-selected' : undefined}
                    type="button"
                    onClick={() => onCallOut(row.fighter!)}
                  >
                    {selectedFighterId === row.id ? 'Ciblé' : 'Call-out'}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ol>
        {state.playerRank === null && !top15Eligible ? (
          <p>
            Top 15 verrouillé · {fightsBeforePerfectEligibility !== null
              ? `${fightsBeforePerfectEligibility} combat${fightsBeforePerfectEligibility > 1 ? 's' : ''} sans défaite ou ${fightsBeforeStandardEligibility} au total`
              : `${fightsBeforeStandardEligibility} combat${fightsBeforeStandardEligibility > 1 ? 's' : ''} professionnel${fightsBeforeStandardEligibility > 1 ? 's' : ''} restant${fightsBeforeStandardEligibility > 1 ? 's' : ''}`}
          </p>
        ) : state.playerRank === null ? (
          <p>Vous êtes éligible : remportez 3 combats dans la ligue pour pouvoir défier le #15.</p>
        ) : (
          <p>Vous pouvez défier jusqu’à trois places au-dessus de vous.</p>
        )}
      </div>
    </details>
  )
}

function CareerHud({
  identity,
  style,
  physical,
  secondarySports,
  age,
  month,
  calendarYear,
  resources,
  record,
  amateurRecord,
  streetFightRecord,
  professionalRecord,
  archivedDisciplineRecords,
  financialAssets,
  isProfessional,
  contractStatus,
  honours,
  notorietyLabel,
  followers,
  streetPathActive,
  careerLevel,
  countryId,
  countryName,
  residenceCountryId,
  residenceCountryName,
  residenceCity,
  combatArchetypeTitle,
}: {
  identity: FighterIdentity
  style: FightingStyle
  physical: PhysicalProfile
  secondarySports: string[]
  age: number
  month: string
  calendarYear: number
  resources: Resources
  record: CombatRecord
  amateurRecord: CombatRecord
  streetFightRecord: CombatRecord
  professionalRecord: CombatRecord
  archivedDisciplineRecords: ArchivedDisciplineRecord[]
  financialAssets: FinancialAsset[]
  isProfessional: boolean
  contractStatus: 'none' | 'active' | 'probation' | 'cancelled'
  honours: CareerHonour[]
  notorietyLabel: string
  followers: number
  streetPathActive: boolean
  careerLevel: CareerLevel
  countryId: string
  countryName: string
  residenceCountryId: string
  residenceCountryName: string
  residenceCity: string
  combatArchetypeTitle: string
}) {
  return (
    <header className="career-hud">
      <div className="hud-identity">
        <CountryFlag countryId={countryId} countryName={countryName} />
        <div>
          <strong>{identity.firstName} {identity.lastName}</strong>
          <small>{style.title}{secondarySports.length ? ` + ${secondarySports.join(' + ')}` : ''} · {physical.weightClass.title} · {physical.heightCm} cm · {age} ans · {month} {calendarYear}{residenceCountryId !== countryId ? ` · Réside à ${residenceCity}, ${residenceCountryName}` : ''}</small>
        </div>
      </div>
      <div className="hud-resources">
        <RecordMenu
          activeRecord={streetPathActive ? streetFightRecord : record}
          amateurRecord={amateurRecord}
          streetFightRecord={streetFightRecord}
          professionalRecord={professionalRecord}
          activeStyleName={style.title}
          archivedDisciplineRecords={archivedDisciplineRecords}
          isProfessional={isProfessional}
          contractStatus={contractStatus}
          honours={honours}
          streetPathActive={streetPathActive}
        />
        <FinancialAssetsMenu assets={financialAssets} countryId={residenceCountryId} />
        <CompetitionLevel level={careerLevel} />
        <HudValue label="Style combat" value={combatArchetypeTitle} />
        <HudValue label="Notoriété" value={notorietyLabel} />
        <HudValue label="Abonnés" value={formatFollowerCount(followers)} />
        <HudValue label="Argent" value={formatCompactMoney(resources.money, residenceCountryId)} title={formatMoney(resources.money, residenceCountryId)} warning={resources.money < 0} />
        <HudValue label="Santé" value={resources.health} score={resources.health} warning={resources.health < 45} />
        <HudValue label="Fatigue" value={resources.fatigue} score={resources.fatigue} scoreInverse warning={resources.fatigue > 65} />
        <HudValue label="Moral" value={resources.morale} score={resources.morale} warning={resources.morale < 40} />
        <HudValue label="Famille" value={resources.family} score={resources.family} warning={resources.family < 35} />
        <HudValue label="Réputation" value={resources.reputation} score={resources.reputation} />
      </div>
    </header>
  )
}

function InterludePanel({
  interlude,
  currentPath,
  onChoosePath,
}: {
  interlude: Interlude
  currentPath: string
  onChoosePath: (choice: PathChoice) => void
}) {
  return (
    <div className="interlude-panel opportunity-panel tone-risk">
      <p className="event-kicker">NOUVELLE OPPORTUNITÉ · {interlude.offer.source}</p>
      <h1>{interlude.offer.title}</h1>
      <p className="event-prompt">{interlude.offer.prompt}</p>
      <div className="current-path"><span>Voie actuelle</span><strong>{currentPath}</strong></div>
      <div className="career-choices">
        {interlude.offer.choices.map((choice) => {
          const traitDirection = getChoiceNarrativeDirection(choice)
          return (
            <button type="button" key={choice.id} onClick={() => onChoosePath(choice)}>
              <span>{choice.text}</span>
              {traitDirection ? <ChoiceTraitCue direction={traitDirection} /> : null}
              <small>Décider</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ChoiceTraitCue({ direction }: { direction: TendencyKey }) {
  const cue = narrativeDirections[direction]
  return (
    <span
      className="choice-trait-cue"
      style={{ '--trait-direction-color': cue.color } as CSSProperties}
      title={`Orientation narrative : ${cue.label}`}
      aria-label={`Orientation narrative : ${cue.label}`}
    >
      <i aria-hidden="true">{cue.abbreviation}</i>
      <em>{cue.label}</em>
    </span>
  )
}

function CombatChoiceGuidance({
  signal,
  styleName,
}: {
  signal: 'style' | 'unexpected'
  styleName: string
}) {
  if (signal === 'style') {
    return (
      <span className="fight-choice-guidance style" title={`Cette réponse correspond au style ${styleName} et augmente les chances de victoire.`}>
        <strong>Adapté à ton style</strong>
        <em>{styleName}</em>
      </span>
    )
  }
  return (
    <span className="fight-choice-guidance unexpected" title="Cette réponse conserve des chances moyennes, mais peut provoquer un événement narratif ou un badge spécial.">
      <strong>Issue imprévisible</strong>
      <em>Spectacle, buzz ou badge</em>
    </span>
  )
}

function ImpactList({
  traitChanges,
  resourceChanges,
  followersChange,
  countryId,
  moneyCurrency,
}: {
  traitChanges: TraitEffects
  resourceChanges: ResourceEffects
  followersChange?: number
  countryId: string
  moneyCurrency?: 'EUR' | 'USD'
}) {
  const resourceLabels: Record<ResourceKey, string> = {
    money: 'Argent',
    health: 'Santé',
    fatigue: 'Fatigue',
    morale: 'Moral',
    family: 'Famille',
    reputation: 'Réputation',
  }
  const traitEntries = Object.entries(traitChanges) as Array<[TraitKey, number]>
  const resourceEntries = Object.entries(resourceChanges) as Array<[ResourceKey, number]>

  return (
    <div className="impact-list" aria-label="Conséquences du choix">
      {traitEntries.map(([key, value]) => (
        <span className={value > 0 ? 'benefit' : 'penalty'} key={key}>
          {value > 0 ? '+' : ''}{value} {traitLabels[key]}
        </span>
      ))}
      {resourceEntries.map(([key, value]) => {
        const beneficial = key === 'fatigue' ? value < 0 : value > 0
        const displayedValue = key === 'money'
          ? `${value > 0 ? '+' : ''}${formatMoney(value, countryId, moneyCurrency)}`
          : `${value > 0 ? '+' : ''}${value}`
        return (
          <span className={beneficial ? 'benefit' : 'penalty'} key={key}>
            {displayedValue} {resourceLabels[key]}
          </span>
        )
      })}
      {followersChange ? (
        <span className={followersChange > 0 ? 'benefit' : 'penalty'}>
          {followersChange > 0 ? '+' : '−'}{formatFollowerCount(Math.abs(followersChange))} abonnés
        </span>
      ) : null}
    </div>
  )
}

function DestinyReveal({ tier }: { tier: DestinyTier }) {
  const content = tier === 'god-roll'
    ? {
        label: 'GOD ROLL · 1 %',
        title: 'Potentiel ultime',
        text: 'Les premières années révèlent une convergence rarissime entre potentiel naturel, opportunités et capacité à progresser. Les plus grands sommets deviennent accessibles, sans être garantis.',
      }
    : tier === 'favored'
      ? {
          label: 'TIRAGE FAVORABLE',
          title: 'Destin prometteur',
          text: 'Certains événements semblent légèrement favoriser cette carrière. Le très haut niveau devient crédible, mais le statut de légende ultime restera hors de portée sans un alignement exceptionnel.',
        }
      : {
          label: 'DESTIN ORDINAIRE',
          title: 'Tout reste à conquérir',
          text: 'Aucun alignement exceptionnel ne porte cette carrière. Une grande carrière reste possible grâce aux choix et au travail, mais pas l’ultime succès réservé aux god rolls.',
        }

  return (
    <div className={`destiny-reveal ${tier}`}>
      <span>{content.label}</span>
      <strong>{content.title}</strong>
      <p>{content.text}</p>
    </div>
  )
}

function recordSummary(record: CombatRecord): string {
  const fights = record.wins + record.losses
  const winRate = fights > 0 ? `${Math.round((record.wins / fights) * 100)} %` : '—'
  return `${record.wins}-${record.losses} · ${winRate}`
}

function RecordMenu({
  activeRecord,
  amateurRecord,
  streetFightRecord,
  professionalRecord,
  activeStyleName,
  archivedDisciplineRecords,
  isProfessional,
  contractStatus,
  honours,
  streetPathActive,
}: {
  activeRecord: CombatRecord
  amateurRecord: CombatRecord
  streetFightRecord: CombatRecord
  professionalRecord: CombatRecord
  activeStyleName: string
  archivedDisciplineRecords: ArchivedDisciplineRecord[]
  isProfessional: boolean
  contractStatus: 'none' | 'active' | 'probation' | 'cancelled'
  honours: CareerHonour[]
  streetPathActive: boolean
}) {
  return (
    <details className="record-menu">
      <summary>
        <span>{streetPathActive ? 'Combats de rue · clandestin' : `Palmarès ${activeStyleName} · ${isProfessional ? 'pro' : 'amateur'}`}</span>
        <strong>{recordSummary(activeRecord)}</strong>
      </summary>
      <div className="record-popover">
        <section>
          <span>{activeStyleName} · discipline actuelle</span>
          <div><span>Amateur</span><strong>{recordSummary(amateurRecord)}</strong></div>
          <div><span>Professionnel</span><strong>{recordSummary(professionalRecord)}</strong></div>
          {streetFightRecord.wins + streetFightRecord.losses > 0 ? (
            <div><span>Combats de rue</span><strong>{recordSummary(streetFightRecord)}</strong></div>
          ) : null}
        </section>
        <div><span>Contrat</span><strong>{contractStatus === 'active' ? 'Actif' : contractStatus === 'probation' ? 'Sous surveillance' : contractStatus === 'cancelled' ? 'Résilié' : 'Aucun'}</strong></div>
        {archivedDisciplineRecords.map((discipline) => (
          <section key={discipline.styleId}>
            <span>{discipline.styleName} · palmarès conservé</span>
            <div><span>Amateur</span><strong>{recordSummary(discipline.amateurRecord)}</strong></div>
            <div><span>Professionnel</span><strong>{recordSummary(discipline.professionalRecord)}</strong></div>
          </section>
        ))}
        <section>
          <span>Titres et ceintures</span>
          {honours.length ? honours.map((honour) => (
            <p key={honour.id}><strong>{cleanHonourTitle(honour.title)}</strong><small>{honour.division} · {honour.year}</small></p>
          )) : <p className="empty-honours">Aucun titre remporté</p>}
        </section>
      </div>
    </details>
  )
}

function FinancialAssetsMenu({ assets, countryId }: { assets: FinancialAsset[]; countryId: string }) {
  const investedTotal = assets.reduce((total, asset) => total + asset.investedAmount, 0)
  return (
    <details className="record-menu financial-menu">
      <summary>
        <span>Patrimoine financier</span>
        <strong>{assets.length ? formatMoney(investedTotal, countryId) : 'Aucun actif'}</strong>
      </summary>
      <div className="record-popover">
        <section>
          <span>Investissements répertoriés</span>
          {assets.length ? assets.map((asset) => (
            <p key={asset.id}>
              <strong>{asset.title}</strong>
              <small>{asset.acquiredYear} · {formatMoney(asset.investedAmount, countryId)}</small>
            </p>
          )) : <p className="empty-honours">Aucun investissement pour le moment</p>}
        </section>
      </div>
    </details>
  )
}

function HudValue({
  label,
  value,
  warning = false,
  wide = false,
  title,
  score,
  scoreInverse = false,
}: {
  label: string
  value: string | number
  warning?: boolean
  wide?: boolean
  title?: string
  score?: number
  scoreInverse?: boolean
}) {
  const scoreColor = score === undefined ? undefined : getScoreColor(score, scoreInverse)
  const displayedValue = typeof value === 'number' ? Math.round(value) : value
  return <div className={`${warning ? 'warning' : ''} ${wide ? 'wide' : ''}`}><span>{label}</span><strong title={title} style={scoreColor ? { color: scoreColor } : undefined}>{displayedValue}</strong></div>
}

function CompetitionLevel({ level }: { level: CareerLevel }) {
  const scope = getCompetitionScope(level)
  const presentation = competitionScopes[scope]
  return (
    <div className={`hud-competition wide competition-${scope}`}>
      <span>{presentation.icon} Échelon</span>
      <strong>{level.title}</strong>
    </div>
  )
}

function TraitCollection({
  innateTrait,
  earnedTraits,
  compact = false,
}: {
  innateTrait?: RareTrait
  earnedTraits: EarnedTrait[]
  compact?: boolean
}) {
  return (
    <div className={`trait-collection ${compact ? 'compact' : ''}`}>
      <span>TRAITS</span>
      <div>
        {innateTrait ? <strong className="innate-trait trait-tooltip" data-tooltip={innateTrait.description} tabIndex={0}>✦ {innateTrait.title}</strong> : null}
        {earnedTraits.map((trait) => <strong className="trait-tooltip" data-tooltip={trait.description} key={trait.id} tabIndex={0}>{trait.title}</strong>)}
        {!innateTrait && earnedTraits.length === 0 ? <small>Aucun trait révélé</small> : null}
      </div>
    </div>
  )
}

function BadgeCollection({ badges, compact = false }: { badges: NarrativeBadge[]; compact?: boolean }) {
  if (badges.length === 0) return null

  return (
    <div className={`badge-collection ${compact ? 'compact' : ''}`}>
      <span>BADGES NARRATIFS</span>
      <div>
          {badges.map((badge) => (
            <article key={badge.id}>
              <strong>◆ {badge.title}</strong>
              {!compact ? <p>{badge.description}</p> : null}
              <small>Débloque : {badge.unlock}</small>
            </article>
          ))}
      </div>
    </div>
  )
}

export default CareerGame
