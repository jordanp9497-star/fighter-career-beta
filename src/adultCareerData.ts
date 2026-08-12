import { dedupeCareerEvents, type CareerChoice, type CareerEvent, type ResourceEffects } from './careerData'
import type { CareerBackground } from './personalizedEvents'
import { getMmaGroundAdvantage, getMmaStrikingAdvantage } from './mmaTransition'
import { countries, type FightingStyle, type TraitScores } from './gameData'
import { getCareerTrack, getProspectOpportunityTier, getStylePerformanceRating, getWinRate, type ProspectOpportunityTier } from './careerProgression'
import { addBreathersBeforeFightGroups, diversifyCampEvent, diversifyFightEvent, expandMajorFightRounds, getAnnualFightCount, getFightMonth, getFightTimeCost, isHighLevelFightSchedule, isReigningChampion } from './fightCadence'
import { getCompetitionLocaleForLocation, getCountryContinent } from './competitionLocale'
import { random } from './random'
import { createMmaComplementaryStyleCamp } from './combatStyles'

export interface AdultArcContext {
  background: CareerBackground
  style: FightingStyle
  traits: TraitScores
  record: { wins: number; losses: number }
  secondarySports: string[]
  currentPath: string
  mmaPathUnlocked: boolean
  isProfessional?: boolean
  contractStatus?: 'none' | 'active' | 'probation' | 'cancelled'
  money?: number
  sportingNotoriety?: number
  mediaNotoriety?: number
  choiceHistory?: string[]
  excludedEventIds?: string[]
  excludedNarrativeKeys?: string[]
  currentAge?: number
  currentCareerLevelId?: string
  honours?: Array<{ title: string }>
  rareTraitId?: string | null
  destinyTier?: 'standard' | 'favored' | 'god-roll'
  combatArchetypeId?: string | null
}

interface CircuitProfile {
  federation: string
  developmentLeague: string
  eliteCircuit: string
  stages: string[]
  professionalPurses: boolean
  basePurse: number
}

interface LocalizedCircuitProfile extends CircuitProfile {
  nationalPromotion: string
  continentalPromotion: string
}

function getLocalizedCircuit(context: AdultArcContext): LocalizedCircuitProfile {
  const baseCircuit = circuits[context.style.id] ?? circuits.mma
  const locale = getCompetitionLocaleForLocation(
    context.background.residenceCountryId ?? context.background.country.id,
    context.background.residenceCountryName ?? context.background.country.title,
    context.style,
  )
  return {
    ...baseCircuit,
    federation: locale.federation,
    developmentLeague: locale.nationalPromotion,
    stages: [
      locale.regionalChampionship,
      locale.nationalChampionship,
      locale.continentalChampionship,
      baseCircuit.developmentLeague,
      baseCircuit.eliteCircuit,
    ],
    nationalPromotion: locale.nationalPromotion,
    continentalPromotion: locale.continentalPromotion,
  }
}

type PerformanceTier = 'dominant' | 'competitive' | 'stagnant'

interface ExpatriationDestination {
  countryId: string
  countryName: string
  city: string
  academy: string
}

function getExpatriationDestination(context: AdultArcContext): ExpatriationDestination | null {
  const originId = context.background.country.id
  const residenceId = context.background.residenceCountryId ?? originId
  if (residenceId !== originId) return null

  if (context.style.id === 'taekwondo' && ['algeria', 'morocco', 'brazil', 'mexico', 'thailand', 'china'].includes(originId)) {
    return { countryId: 'south-korea', countryName: 'Corée du Sud', city: 'Séoul', academy: 'Institut Han de Taekwondo' }
  }
  if (originId === 'algeria' || originId === 'morocco') {
    return { countryId: 'france', countryName: 'France', city: originId === 'algeria' ? 'Marseille' : 'Lyon', academy: 'Pôle Combat France' }
  }
  if (originId === 'brazil') {
    return { countryId: 'usa', countryName: 'États-Unis', city: 'Miami', academy: 'Atlantic Fight Lab' }
  }
  if (originId === 'japan' || originId === 'mexico') {
    return { countryId: 'usa', countryName: 'États-Unis', city: originId === 'japan' ? 'Los Angeles' : 'Las Vegas', academy: 'Pacific Combat Center' }
  }
  if (originId === 'thailand') {
    return context.style.id === 'muay-thai' || context.style.id === 'kickboxing'
      ? { countryId: 'netherlands', countryName: 'Pays-Bas', city: 'Amsterdam', academy: 'Lowlands Striking Academy' }
      : { countryId: 'usa', countryName: 'États-Unis', city: 'Las Vegas', academy: 'Desert Fight Lab' }
  }
  if (originId === 'china') {
    return context.style.id === 'judo'
      ? { countryId: 'france', countryName: 'France', city: 'Paris', academy: 'Institut National du Combat' }
      : { countryId: 'usa', countryName: 'États-Unis', city: 'San Francisco', academy: 'Pacific Combat Center' }
  }
  return null
}

function createExpatriationEvent(context: AdultArcContext, attempt: 1 | 2): CareerEvent | null {
  const destination = getExpatriationDestination(context)
  if (!destination) return null
  const earlyMaghrebMove = context.background.country.id === 'algeria' || context.background.country.id === 'morocco'
  const title = attempt === 1 ? 'Une porte s’ouvre à l’étranger' : 'Une seconde chance de partir'
  const prompt = attempt === 1
    ? `Le ${destination.academy} te propose de t’installer à ${destination.city}, en ${destination.countryName}. Le club prend en charge ton arrivée et t’intègre à son circuit local.`
    : `Deux ans après ton premier refus, le ${destination.academy} revient avec un projet plus clair à ${destination.city}. En cas d’accord, tu résideras sur place et pourras disputer les compétitions locales.`
  return {
    id: `adult-expatriation-${attempt}`,
    year: attempt === 1 && earlyMaghrebMove ? 0 : attempt === 1 ? 1 : 4,
    category: 'Personnel',
    title,
    prompt,
    timeCost: 3,
    choices: [
      {
        id: `expatriation-supported-${attempt}`,
        text: `Accepter l’aide du club et partir à ${destination.city}.`,
        result: 'Nouveau départ.',
        effects: { technique: 4, fightIq: 3, discipline: 2, confidence: 2 },
        resources: { money: 0, family: -4, morale: 5, reputation: 3, fatigue: 4 },
        tendencies: { versatility: 4, professionalism: 3, risk: 2 },
        newPath: `${context.currentPath} · expatrié à ${destination.city}`,
        relocation: destination,
      },
      {
        id: `expatriation-independent-${attempt}`,
        text: 'Financer une installation plus ambitieuse et choisir mon propre staff.',
        result: 'Pari international.',
        effects: { technique: 5, athleticism: 3, fightIq: 3, confidence: 3 },
        resources: { money: attempt === 1 ? -1800 : -3200, family: -5, morale: 3, reputation: 5, fatigue: 6 },
        tendencies: { versatility: 4, professionalism: 4, risk: 4 },
        newPath: `${context.currentPath} · projet international indépendant`,
        relocation: destination,
      },
      {
        id: `expatriation-stay-${attempt}`,
        text: `Rester à ${context.background.homeCity} et continuer avec mon équipe.`,
        result: 'Ancrage local.',
        effects: { discipline: 2, resilience: 2, composure: 2 },
        resources: { money: 0, family: 5, morale: 1 },
        tendencies: { specialization: 3, familyFirst: 3, discretion: 1 },
      },
    ],
  }
}

const circuits: Record<string, CircuitProfile> = {
  mma: {
    federation: 'Alliance Mondiale de MMA',
    developmentLeague: 'Forge Fighting Series',
    eliteCircuit: 'Global Combat League',
    stages: ['championnat amateur national', 'circuit continental amateur', 'Forge Fighting Series', 'Global Combat League'],
    professionalPurses: true,
    basePurse: 1200,
  },
  boxing: {
    federation: 'Fédération Mondiale du Ring',
    developmentLeague: 'Crown Boxing Group',
    eliteCircuit: 'Conseil International des Ceintures',
    stages: ['Coupe nationale U19', 'Circuit continental du Ring', 'Crown Boxing Group', 'classement international des ceintures'],
    professionalPurses: true,
    basePurse: 1000,
  },
  'muay-thai': {
    federation: 'Alliance Internationale de Muay',
    developmentLeague: 'Siam Rising Series',
    eliteCircuit: 'Siam Elite Championship',
    stages: ['championnat national', 'championnat continental', 'Mondial U23', 'Siam Elite Championship'],
    professionalPurses: true,
    basePurse: 650,
  },
  kickboxing: {
    federation: 'Union Mondiale de Kick',
    developmentLeague: 'Zenith Kick Series',
    eliteCircuit: 'Zenith World Circuit',
    stages: ['Coupe nationale', 'Coupe continentale', 'Coupe du monde', 'Zenith World Circuit'],
    professionalPurses: true,
    basePurse: 700,
  },
  wrestling: {
    federation: 'Fédération Unie de Lutte',
    developmentLeague: 'Circuit U23 des Nations',
    eliteCircuit: 'Série Mondiale de Lutte',
    stages: ['championnat national U20', 'Mondial U20', 'Mondial U23', 'championnat du monde senior'],
    professionalPurses: true,
    basePurse: 650,
  },
  bjj: {
    federation: 'Fédération Globale de Jiu-Jitsu',
    developmentLeague: 'International Open Series',
    eliteCircuit: 'Crown Grappling Grand Prix',
    stages: ['Open national', 'Championnat continental', 'Circuit Pan-Global', 'Mondial et Crown Grand Prix'],
    professionalPurses: true,
    basePurse: 500,
  },
  judo: {
    federation: 'Union Internationale de Judo',
    developmentLeague: 'Junior World Tour',
    eliteCircuit: 'World Judo Series',
    stages: ['Coupe nationale junior', 'Open continental', 'Grand Prix mondial', 'Grand Slam et Masters'],
    professionalPurses: true,
    basePurse: 700,
  },
  taekwondo: {
    federation: 'Ligue Mondiale de Taekwondo',
    developmentLeague: 'Grand Prix Challenge',
    eliteCircuit: 'World Taekwondo Series',
    stages: ['championnat national junior', 'Open continental', 'Grand Prix Challenge', 'Mondial senior'],
    professionalPurses: true,
    basePurse: 600,
  },
}

function getBreakthroughTargetId(context: AdultArcContext, tier: ProspectOpportunityTier): string | null {
  if (tier === 'standard') return null
  const track = getCareerTrack(context.style)
  const currentIndex = Math.max(0, track.findIndex((level) => level.id === context.currentCareerLevelId))
  const targetByStyle: Record<string, Record<Exclude<ProspectOpportunityTier, 'standard'>, string>> = {
    mma: { accelerated: 'mma-small-promotion', generational: 'mma-rising-promotion', historic: 'mma-legendary' },
    boxing: { accelerated: 'private-ranking', generational: 'private-belt', historic: 'world-belt' },
    'muay-thai': { accelerated: 'muay-continental', generational: 'muay-world', historic: 'muay-private' },
    kickboxing: { accelerated: 'kick-continental', generational: 'kick-world-cup', historic: 'kick-private' },
    bjj: { accelerated: 'bjj-continental', generational: 'bjj-pan-global', historic: 'bjj-world' },
    wrestling: { accelerated: 'wrestling-continental', generational: 'wrestling-ranking', historic: 'wrestling-world' },
    judo: { accelerated: 'judo-continental-open', generational: 'judo-grand-prix', historic: 'judo-grand-slam' },
    taekwondo: { accelerated: 'tkd-g2', generational: 'tkd-continental', historic: 'tkd-grand-prix' },
  }
  const requestedId = targetByStyle[context.style.id]?.[tier]
  const requestedIndex = track.findIndex((level) => level.id === requestedId)
  if (requestedIndex <= currentIndex) {
    return track[Math.min(track.length - 1, currentIndex + 1)]?.id ?? null
  }
  return requestedId
}

function getBreakthroughOrganization(styleId: string, levelId: string, circuit: LocalizedCircuitProfile): string {
  const organizations: Record<string, string> = {
    'mma-small-promotion': circuit.developmentLeague,
    'mma-rising-promotion': 'Global Fight League',
    'mma-legendary': 'Ultimate Titan Championship',
    'private-ranking': 'Crown Boxing Group',
    'private-belt': 'International Ring Authority',
    'world-belt': 'World Crown Boxing Council',
    'muay-private': 'Siam Elite Championship',
    'kick-private': 'Zenith World Circuit',
    'bjj-world': 'Crown Grappling Grand Prix',
  }
  return organizations[levelId] ?? (styleId === 'mma' || styleId === 'boxing' ? circuit.eliteCircuit : circuit.federation)
}

function createBreakthroughOffer(context: AdultArcContext, circuit: LocalizedCircuitProfile): CareerEvent | null {
  const choiceHistory = context.choiceHistory ?? []
  const hasActiveContract = context.isProfessional || context.contractStatus === 'active' || context.contractStatus === 'probation'
  if (hasActiveContract || choiceHistory.some((choiceId) => choiceId.startsWith('breakthrough-'))) return null

  const opportunityTier = getProspectOpportunityTier({
    age: context.currentAge ?? 18,
    styleId: context.style.id,
    traits: context.traits,
    record: context.record,
    sportingNotoriety: context.sportingNotoriety ?? 0,
    rareTraitId: context.rareTraitId,
    destinyTier: context.destinyTier,
    isProfessional: context.isProfessional,
  })
  const targetId = getBreakthroughTargetId(context, opportunityTier)
  if (!targetId) return null

  const track = getCareerTrack(context.style)
  const targetLevel = track.find((level) => level.id === targetId)
  if (!targetLevel) return null
  const organization = getBreakthroughOrganization(context.style.id, targetId, circuit)
  const professionalOffer = circuit.professionalPurses
  const rating = Math.round(getStylePerformanceRating(context.traits, context.style.id))
  const winRate = Math.round(getWinRate(context.record) * 100)
  const age = context.currentAge ?? 18
  const baseAmount = opportunityTier === 'historic' ? 75000 : opportunityTier === 'generational' ? 18000 : 5000
  const amount = professionalOffer ? baseAmount : Math.round(baseAmount * 0.35)
  const exceptionalYouthText = age <= 19
    ? ` À seulement ${age} ans, le contrat prévoit un encadrement renforcé : ton âge rend l'offre exceptionnelle, pas automatique.`
    : ''

  return {
    id: `career-breakthrough-${targetId}`,
    year: Math.max(1, age - 15),
    category: 'Sport',
    title: opportunityTier === 'historic' ? 'Une offre historique' : opportunityTier === 'generational' ? 'Le monde professionnel accélère' : 'Des recruteurs avancent leur calendrier',
    prompt: `Ton palmarès de ${context.record.wins}-${context.record.losses}, ton niveau estimé à ${rating} et ton taux de victoire de ${winRate} % poussent ${organization} à te proposer directement l'échelon « ${targetLevel.title} ».${exceptionalYouthText}`,
    timeCost: 2,
    choices: [
      {
        id: `breakthrough-accept-${targetId}`,
        text: `Accepter l'offre de ${organization}.`,
        result: 'Carrière accélérée.',
        effects: { confidence: 4, notoriety: 6, discipline: 2 },
        resources: { money: amount, reputation: 7, morale: 5, fatigue: 3 },
        tendencies: { professionalism: 4, risk: 2 },
        newCareerLevelId: targetId,
        startsProfessionalCareer: professionalOffer,
        activatesContract: true,
        newPath: `${organization} · ${targetLevel.title}`,
      },
      {
        id: `breakthrough-negotiate-${targetId}`,
        text: 'Demander un calendrier progressif et des garanties sportives.',
        result: 'Accord encadré.',
        effects: { fightIq: 3, composure: 3, notoriety: 4 },
        resources: { money: Math.round(amount * 0.7), reputation: 5, morale: 3 },
        tendencies: { professionalism: 4, analysis: 3 },
        newCareerLevelId: targetId,
        startsProfessionalCareer: professionalOffer,
        activatesContract: true,
        newPath: `${organization} · progression encadrée`,
      },
      {
        id: `breakthrough-refuse-${targetId}`,
        text: 'Refuser pour continuer à progresser sans brûler les étapes.',
        result: 'Offre déclinée.',
        effects: { discipline: 3, composure: 2, notoriety: -2 },
        resources: { reputation: -4, morale: 1 },
        tendencies: { specialization: 3, discretion: 2 },
        newPath: `${context.currentPath} · progression indépendante`,
      },
    ],
  }
}

function hasDeclinedProfessionalOffer(choiceHistory: string[]): boolean {
  return choiceHistory.some((choiceId) =>
    (choiceId.startsWith('contract-') || choiceId.startsWith('breakthrough-'))
    && choiceId.includes('refuse'),
  )
}

function countMajorAmateurHonours(context: AdultArcContext): number {
  return (context.honours ?? []).filter(({ title }) =>
    /monde|mondial|continental|nord-am|alliance mondiale|ceinture/i.test(title),
  ).length
}

function createMeritProfessionalContractEvent(context: AdultArcContext, circuit: LocalizedCircuitProfile): CareerEvent | null {
  const choiceHistory = context.choiceHistory ?? []
  const hasActiveContract = context.isProfessional || context.contractStatus === 'active' || context.contractStatus === 'probation'
  const hasAlreadyAnsweredContract = choiceHistory.some((choiceId) =>
    (choiceId.startsWith('contract-') || choiceId.startsWith('breakthrough-'))
    && !choiceId.includes('refuse'),
  )
  if (hasActiveContract || hasAlreadyAnsweredContract || !circuit.professionalPurses) return null

  const totalFights = context.record.wins + context.record.losses
  const winRate = getWinRate(context.record)
  const majorHonours = countMajorAmateurHonours(context)
  const eliteCandidate = (context.record.wins >= 12 && totalFights >= 14 && winRate >= 0.65)
    || (context.record.wins >= 8 && winRate >= 0.6 && majorHonours >= 2)
  const strongCandidate = (context.record.wins >= 7 && totalFights >= 8 && winRate >= 0.6)
    || majorHonours >= 1
  const standardCandidate = context.record.wins >= 4 && totalFights >= 5 && winRate >= 0.5
  if (!eliteCandidate && !strongCandidate && !standardCandidate) return null

  const track = getCareerTrack(context.style)
  const targetLevelIdByStyle: Record<string, string> = {
    mma: 'mma-small-promotion',
    boxing: 'private-ranking',
    'muay-thai': 'muay-private',
    kickboxing: 'kick-private',
  }
  const requestedTargetId = targetLevelIdByStyle[context.style.id]
  const targetLevel = track.find((level) => level.id === requestedTargetId)
  const organization = context.style.id === 'boxing'
    ? 'Crown Boxing Group'
    : context.style.id === 'mma'
      ? circuit.developmentLeague
      : circuit.eliteCircuit
  const amount = eliteCandidate ? 18000 : strongCandidate ? 8000 : 3500
  const candidateLabel = eliteCandidate ? 'élite amateur' : strongCandidate ? 'solide prétendant' : 'espoir confirmé'
  const honourText = majorHonours > 0 ? ` et ${majorHonours} titre${majorHonours > 1 ? 's' : ''} majeur${majorHonours > 1 ? 's' : ''}` : ''

  return {
    id: 'adult-merit-contract',
    year: Math.max(1, (context.currentAge ?? 18) - 15),
    category: 'Finances',
    title: eliteCandidate ? 'Le contrat professionnel devient incontournable' : 'Une offre professionnelle méritée',
    prompt: `Avec un palmarès amateur de ${context.record.wins}-${context.record.losses}${honourText}, tu es désormais considéré comme un ${candidateLabel}. ${organization} te propose ${Math.round(amount).toLocaleString('fr-FR')} $ pour lancer ta carrière professionnelle. Ton bilan professionnel commencera à 0-0.`,
    timeCost: 2,
    choices: [
      {
        id: 'contract-merit-sign',
        text: `Signer avec ${organization}.`,
        result: 'Passage professionnel.',
        effects: { confidence: 4, notoriety: 6, discipline: 2 },
        resources: { money: amount, reputation: 7, morale: 5, fatigue: 2 },
        tendencies: { professionalism: 4, specialization: 2 },
        newCareerLevelId: targetLevel?.id,
        startsProfessionalCareer: true,
        activatesContract: true,
        newPath: `${organization} · contrat professionnel`,
      },
      {
        id: 'contract-merit-negotiate',
        text: 'Négocier une prime plus faible avec un calendrier protégé.',
        result: 'Débuts encadrés.',
        effects: { fightIq: 3, composure: 3, notoriety: 4 },
        resources: { money: Math.round(amount * 0.7), reputation: 5, morale: 3 },
        tendencies: { professionalism: 4, analysis: 3 },
        newCareerLevelId: targetLevel?.id,
        startsProfessionalCareer: true,
        activatesContract: true,
        newPath: `${organization} · contrat progressif`,
      },
      {
        id: 'contract-merit-refuse',
        text: 'Refuser et défendre encore mon statut amateur.',
        result: 'Offre déclinée.',
        effects: { discipline: 2, confidence: 1, notoriety: -2 },
        resources: { reputation: -5, morale: 1 },
        tendencies: { specialization: 3, risk: 2 },
        newPath: `${context.currentPath} · dernière campagne amateur`,
      },
    ],
  }
}

export function createMeritProfessionalContractOffer(context: AdultArcContext): CareerEvent | null {
  return createMeritProfessionalContractEvent(context, getLocalizedCircuit(context))
}

interface NarrativeEventTemplate {
  id: string
  title: string
  prompt: string
  minNotoriety?: number
  choices?: CareerChoice[]
}

const lifeEvents: NarrativeEventTemplate[] = [
  { id: 'leave-home', title: 'Quitter le foyer familial', prompt: '🏠 Une salle plus ambitieuse se trouve à plusieurs heures de route. Pour la rejoindre, il faudrait prendre un petit appartement et quitter le quotidien familial.' },
  { id: 'adult-rhythm', title: 'Le rythme devient adulte', prompt: '⏱️ Les entraînements, les déplacements et les obligations personnelles occupent désormais chaque semaine. Ton entourage te demande de redevenir plus disponible.' },
  { id: 'relationship-pressure', title: 'Une relation sous pression', prompt: '❤️ Une relation importante supporte de moins en moins les absences, les régimes et les changements de calendrier.' },
  { id: 'first-staff', title: 'Le premier cercle professionnel', prompt: '🤝 Un préparateur, un kiné et un analyste proposent de travailler régulièrement avec toi, mais leurs services ont un coût.' },
  { id: 'hidden-fatigue', title: 'La fatigue invisible', prompt: '🩹 Aucun diagnostic grave, mais ton sommeil, ton humeur et tes performances indiquent une accumulation préoccupante.' },
  { id: 'family-support', title: 'La famille compte sur toi', prompt: '👨‍👩‍👦 Tes revenus progressent et certains proches commencent à considérer que tu peux désormais régler plusieurs problèmes du foyer.' },
  { id: 'private-life', title: 'Protéger sa vie privée', prompt: '📱 Une partie du public veut tout connaître de ta vie. Chaque silence crée des rumeurs et chaque publication devient un sujet.' },
  { id: 'staff-loyalty', title: 'Un membre historique du staff', prompt: '🤝 Un membre présent depuis les débuts reçoit une meilleure proposition ailleurs. Il accepterait de rester si son rôle évolue réellement.' },
  { id: 'travel-solitude', title: 'Les hôtels se ressemblent', prompt: '🧳 Les déplacements s’enchaînent et les soirées loin de tes proches deviennent plus lourdes que les combats eux-mêmes.' },
  { id: 'mentor-disagreement', title: 'Le désaccord avec le mentor', prompt: '🗣️ Ton mentor refuse une évolution proposée par le reste de l’équipe. Pour la première fois, son expérience et ton ambition tirent dans deux directions.' },
  { id: 'friend-wedding', title: 'Un mariage pendant la préparation', prompt: '💍 Un ami très proche se marie à quelques jours du départ en camp. Ton absence serait comprise sportivement, mais difficilement sur le plan personnel.' },
  { id: 'old-neighborhood', title: 'Retour dans ton ancien quartier', prompt: '🏘️ Une journée libre te ramène là où tout a commencé. Certains visages sont fiers, d’autres estiment que tu as oublié tes premières promesses.' },
  { id: 'sleep-routine', title: 'Le sommeil devient une priorité', prompt: '🌙 Les analyses du staff montrent que tes horaires irréguliers ralentissent nettement la récupération malgré la qualité des entraînements.' },
  { id: 'team-boundaries', title: 'Définir les limites de l’équipe', prompt: '🚪 Ton entourage sportif intervient désormais dans les voyages, les repas et la vie privée. Les résultats progressent, mais l’espace personnel disparaît.' },
]

const notorietyEvents: NarrativeEventTemplate[] = [
  {
    id: 'fan-photo', title: 'Une photo avec un jeune fan', minNotoriety: 8,
    prompt: '📸 À la sortie d’un entraînement, un jeune fan intimidé demande une photo. Son parent commence déjà à filmer la scène.',
    choices: [
      { id: 'fan-photo-warm', text: 'Prendre le temps de discuter et poser avec lui.', result: 'Moment partagé.', effects: { notoriety: 4, popularity: 4, composure: 1 }, resources: { reputation: 4, fatigue: 1 }, tendencies: { media: 1 } },
      { id: 'fan-photo-fast', text: 'Faire rapidement la photo puis repartir.', result: 'Photo accordée.', effects: { notoriety: 2, popularity: 1 }, resources: { reputation: 1 } },
      { id: 'fan-photo-refuse', text: 'Refuser pour préserver ce moment privé.', result: 'Distance gardée.', effects: { discipline: 1, popularity: -2 }, resources: { reputation: -2 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    id: 'nightclub', title: 'Une invitation en boîte de nuit', minNotoriety: 12,
    prompt: '🍾 Après une victoire, des connaissances proposent une soirée dans le club le plus en vue de la ville. Plusieurs téléphones sont déjà braqués vers votre table.',
    choices: [
      { id: 'nightclub-bottle', text: 'Accepter et payer la plus grosse bouteille.', result: 'Soirée remarquée.', effects: { notoriety: 7, popularity: 5, discipline: -3 }, resources: { money: -850, fatigue: 16, morale: 6, reputation: -2 }, tendencies: { media: 3, risk: 3 } },
      { id: 'nightclub-quiet', text: 'Passer une heure puis rentrer discrètement.', result: 'Présence maîtrisée.', effects: { notoriety: 3, composure: 2 }, resources: { money: -120, fatigue: 5, morale: 2 }, tendencies: { professionalism: 2, media: 1 } },
      { id: 'nightclub-sleep', text: 'Refuser et rester dormir sagement.', result: 'Repos préservé.', effects: { discipline: 4, athleticism: 1, popularity: -1 }, resources: { fatigue: -7, health: 3 }, tendencies: { professionalism: 3, discretion: 1 } },
    ],
  },
  {
    id: 'local-podcast', title: 'Le podcast qui monte', minNotoriety: 14,
    prompt: '🎙️ Un podcast sportif local propose une longue interview sans questions préparées. Une séquence forte pourrait circuler bien au-delà du public habituel.',
    choices: [
      { id: 'podcast-open', text: 'Parler franchement de mon parcours et de mes ambitions.', result: 'Parole remarquée.', effects: { notoriety: 6, popularity: 4, confidence: 2 }, resources: { reputation: 2 }, tendencies: { media: 3 } },
      { id: 'podcast-controlled', text: 'Préparer les sujets avec mon entourage.', result: 'Interview maîtrisée.', effects: { notoriety: 4, composure: 3 }, resources: { money: -100, reputation: 4 }, tendencies: { professionalism: 2, media: 1 } },
      { id: 'podcast-refuse', text: 'Attendre une occasion médiatique plus importante.', result: 'Silence choisi.', effects: { discipline: 2 }, resources: { reputation: -1 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    id: 'viral-training', title: 'Un extrait d’entraînement devient viral', minNotoriety: 10,
    prompt: '📱 Un partenaire publie une séquence spectaculaire du sparring. Les vues montent vite, mais la vidéo révèle aussi une partie du travail tactique.',
    choices: [
      { id: 'viral-share', text: 'Relayer immédiatement la vidéo.', result: 'Vidéo amplifiée.', effects: { notoriety: 8, popularity: 6, fightIq: -1 }, resources: { reputation: 2 }, tendencies: { media: 4, risk: 1 } },
      { id: 'viral-edit', text: 'Demander une version plus courte et moins révélatrice.', result: 'Buzz contrôlé.', effects: { notoriety: 5, composure: 2 }, resources: { reputation: 4 }, tendencies: { professionalism: 2, media: 2 } },
      { id: 'viral-delete', text: 'Faire retirer la séquence.', result: 'Secrets protégés.', effects: { fightIq: 2, discipline: 2, popularity: -2 }, resources: { reputation: -1 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    id: 'school-visit', title: 'Retour devant les jeunes du quartier', minNotoriety: 18,
    prompt: '🏫 Une école proche de ton premier club t’invite à raconter ton parcours. La visite prend une demi-journée au milieu de la préparation.',
    choices: [
      { id: 'school-full', text: 'Accepter et organiser une initiation complète.', result: 'Exemple local.', effects: { notoriety: 5, popularity: 6, composure: 2 }, resources: { family: 3, reputation: 7, fatigue: 4 }, tendencies: { familyFirst: 1, media: 1 } },
      { id: 'school-short', text: 'Passer brièvement entre deux séances.', result: 'Visite rapide.', effects: { notoriety: 3, popularity: 3 }, resources: { reputation: 3, fatigue: 1 } },
      { id: 'school-decline', text: 'Décliner pour ne pas perturber le camp.', result: 'Camp prioritaire.', effects: { discipline: 3, popularity: -1 }, resources: { fatigue: -2 }, tendencies: { specialization: 2 } },
    ],
  },
  {
    id: 'street-recognition', title: 'Reconnu au mauvais moment', minNotoriety: 20,
    prompt: '🚦 Dans la rue, un inconnu insiste pour te provoquer devant ses amis. Les passants filment avant même que tu aies répondu.',
    choices: [
      { id: 'street-ignore', text: 'Ignorer totalement et continuer mon chemin.', result: 'Calme conservé.', effects: { composure: 4, discipline: 3, notoriety: 2 }, resources: { reputation: 5 }, tendencies: { professionalism: 3 } },
      { id: 'street-answer', text: 'Répondre fermement sans chercher le contact.', result: 'Limite posée.', effects: { confidence: 3, notoriety: 4 }, resources: { reputation: 1 }, tendencies: { media: 1 } },
      { id: 'street-escalate', text: 'Le confronter devant tout le monde.', result: 'Scène filmée.', effects: { notoriety: 9, confidence: 3, discipline: -5 }, resources: { reputation: -8, health: -2 }, tendencies: { infamy: 4, risk: 4 } },
    ],
  },
  {
    id: 'charity-gala', title: 'Un gala pour une association', minNotoriety: 24,
    prompt: '🤲 Une association locale souhaite vendre aux enchères une séance privée avec toi. La soirée tombe la veille d’un déplacement sportif.',
    choices: [
      { id: 'gala-attend', text: 'Participer personnellement à toute la soirée.', result: 'Présence généreuse.', effects: { notoriety: 7, popularity: 7, composure: 1 }, resources: { reputation: 9, fatigue: 6 }, tendencies: { media: 2, familyFirst: 1 } },
      { id: 'gala-donate', text: 'Offrir la séance mais éviter le déplacement.', result: 'Soutien discret.', effects: { notoriety: 4, popularity: 3 }, resources: { reputation: 6, money: -250 }, tendencies: { discretion: 1 } },
      { id: 'gala-refuse', text: 'Refuser pour respecter le calendrier sportif.', result: 'Calendrier protégé.', effects: { discipline: 2 }, resources: { reputation: -2, fatigue: -2 }, tendencies: { specialization: 1 } },
    ],
  },
  {
    id: 'fashion-shoot', title: 'Une séance photo inattendue', minNotoriety: 30,
    prompt: '📷 Un magazine urbain propose une séance photo loin de ton image sportive habituelle. Le cachet est modeste, mais la diffusion nationale.',
    choices: [
      { id: 'fashion-bold', text: 'Accepter la direction artistique la plus audacieuse.', result: 'Nouvelle image.', effects: { notoriety: 9, popularity: 7, confidence: 2 }, resources: { money: 900, reputation: 1, fatigue: 4 }, tendencies: { media: 4 } },
      { id: 'fashion-sport', text: 'Accepter uniquement avec une identité sportive.', result: 'Image cohérente.', effects: { notoriety: 6, popularity: 4 }, resources: { money: 650, reputation: 4 }, tendencies: { professionalism: 2, media: 2 } },
      { id: 'fashion-no', text: 'Refuser pour rester concentré sur le combat.', result: 'Identité sportive.', effects: { discipline: 3 }, resources: { reputation: 1 }, tendencies: { specialization: 2 } },
    ],
  },
  {
    id: 'airport-fans', title: 'Une arrivée qui attire les regards', minNotoriety: 26,
    prompt: '🛬 Au retour d’une compétition, quelques supporters et deux vidéastes attendent dans le hall. Le staff veut rejoindre rapidement le véhicule.',
    choices: [
      { id: 'airport-stop', text: 'M’arrêter pour tout le monde.', result: 'Accueil partagé.', effects: { notoriety: 5, popularity: 6 }, resources: { reputation: 6, fatigue: 4 }, tendencies: { media: 2 } },
      { id: 'airport-team', text: 'Laisser le staff organiser une courte file.', result: 'Accueil organisé.', effects: { notoriety: 4, composure: 2 }, resources: { reputation: 4, fatigue: 2 }, tendencies: { professionalism: 2 } },
      { id: 'airport-exit', text: 'Sortir par une porte secondaire.', result: 'Retour discret.', effects: { discipline: 1, popularity: -2 }, resources: { fatigue: -3 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    id: 'gaming-stream', title: 'Une vidéo YouTube en direct', minNotoriety: 22,
    prompt: '🎮 Un créateur YouTube populaire propose un direct détendu autour d’un jeu de combat. Le public est jeune et très différent de celui des compétitions.',
    choices: [
      { id: 'stream-accept', text: 'Participer et jouer le jeu à fond.', result: 'Nouveau public.', effects: { notoriety: 7, popularity: 8, confidence: 1 }, resources: { money: 500, fatigue: 4 }, tendencies: { media: 4 } },
      { id: 'stream-short', text: 'Faire une apparition courte et encadrée.', result: 'Passage efficace.', effects: { notoriety: 4, popularity: 4 }, resources: { money: 250, reputation: 2 }, tendencies: { media: 2, professionalism: 1 } },
      { id: 'stream-refuse', text: 'Refuser ce format trop éloigné du sport.', result: 'Distance médiatique.', effects: { discipline: 2, popularity: -1 }, tendencies: { discretion: 2 } },
    ],
  },
]

const coachNames = ['Marcus Hale', 'Rafael Sato', 'Idris Coleman', 'Aleksandar Vukov', 'Nassim Rahmani']
const championNames = ['Dante Reed', 'Kenji Arata', 'Malik Stone', 'Viktor Soren', 'Thiago Varela']

function randomItem<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)]
}

function shuffled<T>(items: T[]): T[] {
  return [...items].sort(() => random() - 0.5)
}

function getPerformanceTier(record: { wins: number; losses: number }): PerformanceTier {
  const winRate = getWinRate(record)
  if (record.wins >= 2 && winRate >= 0.8) return 'dominant'
  if (winRate > 0.5) return 'competitive'
  return 'stagnant'
}

function scaledAmount(base: number, notoriety: number, season: number): number {
  const notorietyMultiplier = notoriety >= 85 ? 2 : notoriety >= 65 ? 1.6 : notoriety >= 45 ? 1.3 : notoriety >= 25 ? 1.1 : 1
  return Math.round((base * notorietyMultiplier * (1 + season * 0.1)) / 50) * 50
}

function commercialMultiplier(context: AdultArcContext): number {
  if (!context.isProfessional) return context.record.wins >= 6 ? 0.55 : 0.3
  const winRate = getWinRate(context.record)
  const performanceMultiplier = context.record.wins === 0 ? 0.12 : winRate <= 0.33 ? 0.22 : winRate <= 0.5 ? 0.42 : context.record.wins >= 4 ? 1 : 0.7
  const contractMultiplier = context.contractStatus === 'cancelled' ? 0.2 : context.contractStatus === 'probation' ? 0.55 : 1
  return performanceMultiplier * contractMultiplier
}

function mediaCommercialMultiplier(context: AdultArcContext): number {
  const mediaNotoriety = context.mediaNotoriety ?? 0
  return mediaNotoriety >= 70 ? 2 : mediaNotoriety >= 50 ? 1.5 : mediaNotoriety >= 30 ? 1 : mediaNotoriety >= 15 ? 0.6 : 0.25
}

function standardLifeChoices(id: string, season: number): CareerChoice[] {
  return [
    { id: `${id}-career`, text: 'Faire passer la carrière en premier.', result: 'Priorité sportive.', effects: { discipline: 3, technique: 2, composure: -1 }, resources: { family: -5, morale: -2, fatigue: 5 }, tendencies: { professionalism: 2, specialization: 1 } },
    { id: `${id}-balance`, text: 'Construire un compromis durable.', result: 'Équilibre fragile.', effects: { composure: 3, fightIq: 1 }, resources: { family: 4, money: -50 - season * 20, fatigue: 2 }, tendencies: { familyFirst: 1, analysis: 1 } },
    { id: `${id}-personal`, text: 'Protéger d’abord ma vie personnelle.', result: 'Vie préservée.', effects: { resilience: 2, confidence: 1, discipline: -2 }, resources: { family: 6, morale: 5, fatigue: -4 }, tendencies: { familyFirst: 2 } },
  ]
}

function createLifeEvent(season: number, context: AdultArcContext, event: NarrativeEventTemplate): CareerEvent {
  return {
    id: `adult-life-${event.id}`,
    year: season + 3,
    category: 'Personnel',
    title: event.title,
    prompt: event.prompt.replace('la ville', context.background.homeCity),
    timeCost: 3,
    choices: event.choices ?? standardLifeChoices(`adult-life-${event.id}`, season),
  }
}

function createCampEvent(season: number, style: FightingStyle): CareerEvent {
  const calendarYear = 2028 + season
  const campTitles = [
    'Préparation physique',
    'Camp technique',
    'Préparation du championnat',
    'Camp en altitude',
    'Cycle de perfectionnement',
    'Préparation estivale',
    'Camp international',
  ]
  const campThemes = [
    ['volume technique', 'préparation physique', 'récupération'],
    ['défense spécifique', 'puissance', 'analyse vidéo'],
    ['sparrings difficiles', 'cardio long', 'mobilité'],
    ['précision', 'explosivité', 'gestion du poids'],
  ][season % 4]

  return {
    id: `adult-camp-${season}`,
    year: season + 3,
    category: 'Sport',
    title: `${campTitles[season]} · ${calendarYear}`,
    prompt: `🏋️ En ${calendarYear}, le prochain cycle de ${style.shortName} dure dix semaines. Le staff veut donner une priorité claire à la préparation plutôt que disperser le travail.`,
    timeCost: 3,
    choices: [
      { id: `camp-${season}-technical`, text: `Prioriser le ${campThemes[0]}.`, result: 'Camp technique.', effects: { technique: 4, fightIq: 2 }, resources: { money: -250 - season * 60, fatigue: 8 }, tendencies: { specialization: 2, workEthic: 2 }, fightPreparation: 5 },
      { id: `camp-${season}-physical`, text: `Prioriser la ${campThemes[1]}.`, result: 'Camp physique.', effects: { athleticism: 4, resilience: 2 }, resources: { money: -180 - season * 50, fatigue: 11, health: -1 }, tendencies: { toughness: 2, workEthic: 2 }, fightPreparation: 6 },
      { id: `camp-${season}-smart`, text: `Prioriser la ${campThemes[2]}.`, result: 'Camp maîtrisé.', effects: { composure: 3, defense: 3, discipline: 1 }, resources: { money: -220 - season * 40, fatigue: 4, health: 3 }, tendencies: { analysis: 2, professionalism: 2 }, fightPreparation: 7 },
    ],
  }
}

function createEducationEvent(context: AdultArcContext): CareerEvent {
  const olympicText = context.style.olympicPath
    ? `Le pôle national propose un cursus sport-études avec accès aux sélections de ${context.style.shortName}.`
    : `Une université propose un cursus aménagé et un programme sportif renforcé autour du ${context.style.shortName}.`
  return {
    id: 'adult-education-choice',
    year: 3,
    category: 'Personnel',
    title: 'Étudier ou se professionnaliser',
    prompt: `🎓 À 18 ans, une décision structure les prochaines saisons. ${olympicText}`,
    timeCost: 3,
    choices: [
      { id: 'adult-sport-study', text: 'Choisir le cursus sport-études.', result: 'Double projet.', effects: { discipline: 4, fightIq: 2, notoriety: 2 }, resources: { money: -500, fatigue: 8, family: 4 }, tendencies: { professionalism: 3, analysis: 2 } },
      { id: 'adult-full-time', text: 'Me consacrer entièrement au sport.', result: 'Tout miser.', effects: { technique: 5, athleticism: 3, confidence: 2 }, resources: { money: -900, family: -2, fatigue: 6 }, tendencies: { specialization: 4, risk: 2 } },
      { id: 'adult-work-study', text: 'Travailler et conserver un entraînement aménagé.', result: 'Sécurité choisie.', effects: { resilience: 3, discipline: 2, technique: -1 }, resources: { money: 1400, fatigue: 12, morale: 1 }, tendencies: { familyFirst: 2, workEthic: 2 } },
    ],
  }
}

function createContractEvent(season: number, context: AdultArcContext, circuit: LocalizedCircuitProfile, tier: PerformanceTier, suppressFirstContract = false): CareerEvent | null {
  if (season === 0) return createEducationEvent(context)
  const notoriety = context.traits.notoriety
  const sportingNotoriety = context.sportingNotoriety ?? 0
  const mediaNotoriety = context.mediaNotoriety ?? 0
  const choiceHistory = context.choiceHistory ?? []
  const hasActiveContract = context.isProfessional || context.contractStatus === 'active' || context.contractStatus === 'probation'

  if (season === 1) {
    if (suppressFirstContract || hasActiveContract) return null
    const amount = scaledAmount(tier === 'dominant' ? 3500 : tier === 'competitive' ? 1800 : 900, sportingNotoriety, season)
    const professionalContract = circuit.professionalPurses
    const organization = professionalContract ? circuit.developmentLeague : circuit.federation
    return {
      id: 'adult-first-contract', year: 4, category: 'Finances', title: professionalContract ? 'Le premier contrat professionnel' : 'Le premier contrat d’athlète',
      prompt: `📄 ${organization} veut encadrer ta prochaine saison. ${professionalContract ? 'Cette ligue privée te fait automatiquement passer professionnel : seuls tes combats professionnels formeront désormais ton nouveau bilan.' : 'Le contrat finance ton parcours, mais tes compétitions restent inscrites dans le circuit fédéral.'} Il apporte ${Math.round(amount).toLocaleString('fr-FR')} € et impose des dates ainsi que des obligations médiatiques.`,
      timeCost: 3,
      choices: [
        { id: 'contract-sign', text: `Signer le contrat ${professionalContract ? 'professionnel' : 'sportif'} complet.`, result: professionalContract ? 'Passage professionnel.' : 'Statut encadré.', effects: { notoriety: 6, confidence: 2 }, resources: { money: amount, reputation: 5, fatigue: 5 }, tendencies: { professionalism: 3, media: 1 }, startsProfessionalCareer: professionalContract, activatesContract: true, newPath: `${organization} · contrat ${professionalContract ? 'professionnel' : 'sportif'}` },
        { id: 'contract-negotiate', text: `Négocier un contrat ${professionalContract ? 'professionnel' : 'sportif'} plus souple.`, result: professionalContract ? 'Débuts professionnels.' : 'Accord sportif.', effects: { composure: 2, fightIq: 1, notoriety: 3 }, resources: { money: Math.round(amount * 0.65), reputation: 3 }, tendencies: { professionalism: 2 }, startsProfessionalCareer: professionalContract, activatesContract: true, newPath: `${organization} · contrat souple` },
        { id: 'contract-refuse', text: 'Rester libre pour choisir mes compétitions.', result: 'Offre retirée.', effects: { confidence: 1, discipline: 1, notoriety: -2 }, resources: { reputation: -4 }, tendencies: { risk: 2, specialization: 1 }, newPath: `${context.currentPath} · sans contrat` },
      ],
    }
  }

  const totalFights = context.record.wins + context.record.losses
  const earnedAnotherOffer = context.record.wins >= 3 && totalFights >= 4 && getWinRate(context.record) >= 0.5
  if (season === 3 && !choiceHistory.includes('contract-second-refuse') && !hasActiveContract && (hasDeclinedProfessionalOffer(choiceHistory) || earnedAnotherOffer)) {
    return createFollowUpContractEvent('second', context, circuit)
  }

  const earnedFinalOffer = context.record.wins >= 5 && totalFights >= 7 && getWinRate(context.record) >= 0.45
  if (season === 5 && !hasActiveContract && (hasDeclinedProfessionalOffer(choiceHistory) || earnedFinalOffer)) {
    return createFollowUpContractEvent('final', context, circuit)
  }

  if (season === 2) {
    const hasProfessionalWin = !context.isProfessional || context.record.wins > 0
    const mediaSponsor = !hasProfessionalWin && mediaNotoriety >= 18
    const sponsorAmount = mediaSponsor
      ? Math.max(400, Math.round(scaledAmount(900, mediaNotoriety, season) * mediaCommercialMultiplier(context) / 50) * 50)
      : Math.max(250, Math.round(scaledAmount(1400, sportingNotoriety, season) * commercialMultiplier(context) / 50) * 50)
    return {
      id: 'adult-specialist-sponsor', year: 5, category: 'Médias', title: hasProfessionalWin ? 'Une marque spécialisée' : mediaSponsor ? 'Un sponsor venu des réseaux' : 'Un soutien matériel limité',
      prompt: hasProfessionalWin
        ? `🥊 Une marque d’équipement de combat propose ${Math.round(sponsorAmount).toLocaleString('fr-FR')} € par an, du matériel et quelques apparitions sur ses réseaux. L’offre reste directement liée à tes résultats.`
        : mediaSponsor
          ? `📱 Tes résultats professionnels ne convainquent pas encore les équipementiers, mais ta visibilité hors combat attire une marque numérique. Elle propose ${Math.round(sponsorAmount).toLocaleString('fr-FR')} € pour du contenu sur les réseaux.`
        : '🥊 Sans victoire professionnelle, aucune marque ne veut encore payer un véritable partenariat. Un équipementier local accepte seulement de fournir du matériel pour le prochain combat.',
      timeCost: 3,
      choices: [
        { id: 'specialist-exclusive', text: hasProfessionalWin ? 'Accepter l’exclusivité.' : mediaSponsor ? 'Créer le contenu demandé par la marque.' : 'Accepter le matériel sans paiement.', result: hasProfessionalWin ? 'Sponsor exclusif.' : mediaSponsor ? 'Sponsor numérique.' : 'Matériel fourni.', effects: { notoriety: hasProfessionalWin || mediaSponsor ? 4 : 1, popularity: hasProfessionalWin || mediaSponsor ? 3 : 1 }, resources: { money: hasProfessionalWin || mediaSponsor ? sponsorAmount : 0, reputation: 2, fatigue: 2 }, tendencies: { media: 2, professionalism: 2 } },
        { id: 'specialist-limited', text: mediaSponsor ? 'Limiter le partenariat à une seule vidéo.' : 'Limiter le partenariat au prochain combat.', result: 'Accord limité.', effects: { notoriety: hasProfessionalWin || mediaSponsor ? 2 : 1, popularity: 1 }, resources: { money: hasProfessionalWin || mediaSponsor ? Math.round(sponsorAmount * 0.45) : 100, reputation: 2 }, tendencies: { professionalism: 2 } },
        { id: 'specialist-refuse', text: 'Refuser pour préserver mon image.', result: 'Image protégée.', effects: { discipline: 2, composure: 1 }, resources: { money: -150 }, tendencies: { discretion: 2 } },
      ],
    }
  }

  if (season === 3) {
    const winRate = getWinRate(context.record)
    const sportingAdvertising = context.isProfessional
      ? context.record.wins >= 2 && winRate >= 0.5 && sportingNotoriety >= 10
      : context.record.wins >= 7 && sportingNotoriety >= 24
    const mediaAdvertising = mediaNotoriety >= 30
    const advertisingEligible = sportingAdvertising || mediaAdvertising
    const adAmount = advertisingEligible
      ? sportingAdvertising
        ? Math.round(scaledAmount(2800, sportingNotoriety, season) * commercialMultiplier(context) / 50) * 50
        : Math.round(scaledAmount(1800, mediaNotoriety, season) * mediaCommercialMultiplier(context) / 50) * 50
      : 350
    return {
      id: 'adult-advertising', year: 6, category: 'Médias', title: advertisingEligible ? 'La première publicité' : 'Une apparition locale',
      prompt: advertisingEligible
        ? sportingAdvertising
          ? `📺 Tes victoires rendent ton profil crédible pour une campagne spécialisée à ${Math.round(adAmount).toLocaleString('fr-FR')} €. La marque veut associer ton image à une boisson de récupération.`
          : `📺 Ton audience s’est construite hors des combats. Une marque grand public propose ${Math.round(adAmount).toLocaleString('fr-FR')} € pour une campagne numérique qui repose uniquement sur ton image.`
        : `📺 Les marques nationales attendent encore des victoires. Une salle locale propose ${Math.round(adAmount).toLocaleString('fr-FR')} € pour une courte apparition lors de son inauguration.`,
      timeCost: 3,
      choices: [
        { id: 'ad-accept', text: advertisingEligible ? 'Tourner la publicité sans poser de question.' : 'Accepter l’apparition locale.', result: advertisingEligible ? 'Publicité diffusée.' : 'Présence locale.', effects: { notoriety: advertisingEligible ? 6 : 2, popularity: advertisingEligible ? 4 : 2, discipline: advertisingEligible ? -2 : 0 }, resources: { money: adAmount, reputation: advertisingEligible ? -2 : 2 }, tendencies: { media: advertisingEligible ? 4 : 1, risk: advertisingEligible ? 2 : 0 } },
        { id: 'ad-control', text: advertisingEligible ? 'Exiger un droit de regard sur le message.' : 'Négocier une séance avec les jeunes du club.', result: 'Image contrôlée.', effects: { notoriety: advertisingEligible ? 4 : 2, popularity: 3, composure: 2 }, resources: { money: advertisingEligible ? Math.round(adAmount * 0.7) : 200, reputation: 3 }, tendencies: { professionalism: 3, media: 2 } },
        { id: 'ad-refuse', text: 'Refuser un produit que je ne comprends pas.', result: 'Crédibilité gardée.', effects: { discipline: 3, notoriety: 2 }, resources: { reputation: 5 }, tendencies: { professionalism: 2, discretion: 1 } },
      ],
    }
  }

  const establishedForMmaAttention = context.record.wins >= 6
    || context.traits.fightIq >= 64
    || (context.honours?.length ?? 0) > 0
  if (season === 4 && (context.style.id === 'mma' || context.secondarySports.length > 0 || context.mmaPathUnlocked || establishedForMmaAttention)) {
    const coach = randomItem(coachNames)
    const champion = randomItem(championNames)

    if (context.style.id === 'mma') {
      return {
        id: 'adult-mma-elite-coach', year: 7, category: 'Sport', title: `${coach} veut reconstruire ton équipe`,
        prompt: `🥋 ${coach}, l’entraîneur de ${champion}, champion actuel de l’Ultimate Titan Championship, suit ta progression en MMA. Il te propose de rejoindre son équipe et de préparer tes prochains combats aux côtés du champion.`,
        timeCost: 3,
        choices: [
          { id: 'mma-elite-coach-switch', text: `Quitter mon équipe et rejoindre définitivement le camp de ${coach}.`, result: 'Nouveau staff.', effects: { fightIq: 5, defense: 4, technique: 3, notoriety: 5, confidence: 2 }, resources: { money: -1800, fatigue: 10, family: -3, reputation: 5, morale: 3 }, tendencies: { professionalism: 4, versatility: 3, risk: 2 }, newPath: `Équipe élite de ${coach}` },
          { id: 'mma-elite-coach-camp', text: `Faire un camp avec ${champion} sans quitter mon entraîneur.`, result: 'Camp partagé.', effects: { fightIq: 4, defense: 3, athleticism: 2, notoriety: 3 }, resources: { money: -900, fatigue: 8, reputation: 3, morale: 2 }, tendencies: { professionalism: 3, versatility: 2 }, newPath: `${context.currentPath} · camp invité chez ${coach}` },
          { id: 'mma-elite-coach-loyal', text: 'Rester fidèle à mon entraîneur actuel et poursuivre notre projet.', result: 'Staff maintenu.', effects: { discipline: 4, composure: 3, confidence: 2 }, resources: { family: 3, morale: 3 }, tendencies: { specialization: 3, professionalism: 2 }, newPath: `${context.currentPath} · équipe historique` },
        ],
      }
    }

    return {
      id: 'adult-mma-elite-sparring', year: 7, category: 'Sport', title: `${coach} t’a repéré`,
      prompt: `🥋 Le célèbre coach de MMA ${coach} veut te faire venir dans sa salle. Il te propose un sparring en ${context.style.shortName} avec ${champion}, champion actuel de l’Ultimate Titan Championship. Il ne promet aucun contrat.`,
      timeCost: 3,
      choices: [
        { id: 'mma-sparring-accept', text: 'Accepter et commencer une transition complète vers le MMA.', result: 'Virage MMA.', effects: { fightIq: 5, notoriety: 6, confidence: 3, defense: 2, technique: -2 }, resources: { money: -900, fatigue: 14, reputation: 6 }, tendencies: { versatility: 5, risk: 2 }, opensMmaPath: true, newStyleId: 'mma', newPath: 'Transition complète vers le MMA' },
        { id: 'mma-sparring-team', text: 'Venir avec mon coach actuel.', result: 'Contact prudent.', effects: { fightIq: 3, composure: 3, notoriety: 3 }, resources: { money: -1200, fatigue: 9, family: 2 }, tendencies: { professionalism: 3, versatility: 2 }, opensMmaPath: true },
        { id: 'mma-sparring-refuse', text: `Rester concentré sur le ${context.style.shortName}.`, result: 'Voie maintenue.', effects: { technique: 4, discipline: 3 }, resources: { reputation: -1 }, tendencies: { specialization: 4 }, newPath: `Carrière spécialisée en ${context.style.shortName}` },
      ],
    }
  }

  if (season === 5) {
    const availableMoney = Math.max(0, context.money ?? 0)
    const propertyEligible = availableMoney >= 15000 && (context.isProfessional ? context.record.wins >= 3 && getWinRate(context.record) >= 0.5 : context.record.wins >= 8)
    if (!propertyEligible) {
      return {
        id: 'adult-financial-reality', year: 8, category: 'Finances', title: 'Faire durer la carrière',
        prompt: `💶 Avec ${Math.round(availableMoney).toLocaleString('fr-FR')} € disponibles et des résultats encore fragiles, aucun achat immobilier sérieux n’est envisageable. Il faut sécuriser les prochains mois.`,
        timeCost: 3,
        choices: [
          { id: 'finance-part-time', text: 'Reprendre une activité à temps partiel.', result: 'Revenus stabilisés.', effects: { resilience: 3, discipline: 2, athleticism: -1 }, resources: { money: 3200, fatigue: 10, morale: -1 }, tendencies: { workEthic: 3, familyFirst: 1 } },
          { id: 'finance-cut-camp', text: 'Réduire les dépenses du prochain camp.', result: 'Budget resserré.', effects: { fightIq: 2, technique: -1 }, resources: { money: 900, fatigue: -2 }, tendencies: { analysis: 2 } },
          { id: 'finance-small-loan', text: 'Demander une avance à mon entourage.', result: 'Aide temporaire.', effects: { confidence: -2 }, resources: { money: 1800, family: -5, morale: 2 }, tendencies: { familyFirst: 1 } },
        ],
      }
    }
    const savings = Math.min(Math.round(availableMoney * 0.4 / 500) * 500, scaledAmount(10000, notoriety, season))
    return {
      id: 'adult-property-choice', year: 8, category: 'Finances', title: 'Une première décision patrimoniale',
      prompt: `🏡 Tes revenus et ton épargne permettent d’envisager un apport proche de ${Math.round(savings).toLocaleString('fr-FR')} €. Un conseiller te présente plusieurs choix, sans pouvoir garantir leur résultat.`,
      timeCost: 3,
      choices: [
        { id: 'property-buy', text: 'Utiliser l’épargne comme apport pour un logement.', result: 'Logement acheté.', effects: { composure: 3, confidence: 2 }, resources: { money: -savings, family: 7, morale: 5 }, tendencies: { familyFirst: 2, professionalism: 2 } },
        { id: 'property-invest', text: 'Placer progressivement dans des fonds diversifiés.', result: 'Placement prudent.', effects: { fightIq: 2, discipline: 2 }, resources: { money: -Math.round(savings * 0.55), morale: 1 }, tendencies: { analysis: 3, professionalism: 2 } },
        { id: 'property-risk', text: 'Suivre un partenaire qui promet un rendement exceptionnel.', result: 'Placement risqué.', effects: { confidence: 3, discipline: -2 }, resources: { money: -Math.round(savings * 0.8), family: -3 }, tendencies: { risk: 4 } },
      ],
    }
  }

  const sportingPartnership = context.isProfessional
    && context.record.wins >= 5
    && getWinRate(context.record) >= 0.6
    && sportingNotoriety >= 28
    && context.contractStatus !== 'cancelled'
  const mediaPartnership = mediaNotoriety >= 55 && notoriety >= 50
  const partnershipEligible = sportingPartnership || mediaPartnership
  if (!partnershipEligible) {
    const comebackAmount = context.contractStatus === 'cancelled' ? 500 : Math.max(600, Math.round(1400 * commercialMultiplier(context) / 50) * 50)
    return {
      id: 'adult-career-rebuild', year: 9, category: 'Finances', title: context.contractStatus === 'cancelled' ? 'Repartir sans contrat' : 'Une carrière encore fragile',
      prompt: context.contractStatus === 'cancelled'
        ? `📄 Depuis la résiliation, les grandes organisations ne garantissent plus rien. Un promoteur régional offre ${Math.round(comebackAmount).toLocaleString('fr-FR')} € pour un combat unique.`
        : `📉 Ton palmarès ne justifie pas encore un partenariat grand public. Une petite marque locale propose seulement ${Math.round(comebackAmount).toLocaleString('fr-FR')} € et du matériel.`,
      timeCost: 3,
      choices: [
        { id: 'rebuild-accept', text: 'Accepter cette offre modeste.', result: 'Relance modeste.', effects: { confidence: 2, notoriety: 2 }, resources: { money: comebackAmount, reputation: 2 }, tendencies: { professionalism: 2, workEthic: 2 } },
        { id: 'rebuild-negotiate', text: 'Demander une prime uniquement en cas de victoire.', result: 'Prime négociée.', effects: { fightIq: 2, confidence: 1 }, resources: { money: Math.round(comebackAmount * 0.35), reputation: 1 }, tendencies: { risk: 2, professionalism: 1 } },
        { id: 'rebuild-refuse', text: 'Refuser et reconstruire sportivement.', result: 'Priorité sportive.', effects: { discipline: 3, technique: 2 }, resources: { money: -300, fatigue: 2 }, tendencies: { specialization: 2 } },
      ],
    }
  }

  const partnershipAmount = sportingPartnership
    ? Math.round(scaledAmount(6500, sportingNotoriety, season) * commercialMultiplier(context) / 50) * 50
    : Math.round(scaledAmount(4200, mediaNotoriety, season) * mediaCommercialMultiplier(context) / 50) * 50
  return {
    id: 'adult-broad-partnership', year: 9, category: 'Médias', title: sportingPartnership ? 'Une marque grand public' : 'Ta notoriété devient une activité',
    prompt: sportingPartnership
      ? `🌐 Tes résultats sportifs attirent une marque grand public qui offre ${Math.round(partnershipAmount).toLocaleString('fr-FR')} € et une campagne continentale. Une clause lui permet toutefois d’utiliser ton image pendant trois ans.`
      : `🌐 Malgré un parcours sportif irrégulier, ton audience née des réseaux, des polémiques et des apparitions publiques vaut désormais ${Math.round(partnershipAmount).toLocaleString('fr-FR')} € pour une marque lifestyle. Le contrat dépend de ton activité médiatique, pas de tes victoires.`,
    timeCost: 3,
    choices: [
      { id: 'broad-sign', text: 'Signer pour sécuriser les revenus.', result: 'Partenariat signé.', effects: { notoriety: 12, popularity: 7 }, resources: { money: partnershipAmount, reputation: 3, fatigue: 4 }, tendencies: { media: 4, professionalism: 1 } },
      { id: 'broad-lawyer', text: 'Payer un avocat pour renégocier la clause.', result: 'Clause réduite.', effects: { notoriety: 8, composure: 3 }, resources: { money: Math.round(partnershipAmount * 0.55) - 1800, reputation: 5 }, tendencies: { professionalism: 4, analysis: 2 } },
      { id: 'broad-refuse', text: 'Refuser de céder mon image aussi longtemps.', result: 'Liberté conservée.', effects: { discipline: 2, confidence: 2 }, resources: { reputation: 2 }, tendencies: { discretion: 2 } },
    ],
  }
}

function createFollowUpContractEvent(
  step: 'second' | 'final',
  context: AdultArcContext,
  circuit: LocalizedCircuitProfile,
): CareerEvent {
  const professionalContract = circuit.professionalPurses
  const totalFights = context.record.wins + context.record.losses
  const winRate = getWinRate(context.record)
  const strongRun = context.record.wins >= 6 && winRate >= 0.7
  const difficultRun = context.record.losses >= 3 || (totalFights >= 6 && winRate < 0.55)
  const offerLevel = strongRun ? 'better' : difficultRun ? 'lower' : 'steady'
  const baseAmount = offerLevel === 'better' ? 6200 : offerLevel === 'lower' ? 1100 : 3200
  const lateMultiplier = step === 'final' ? 1.18 : 1
  const amount = Math.max(
    offerLevel === 'lower' ? 700 : 1500,
    Math.round(scaledAmount(baseAmount, context.sportingNotoriety ?? 0, step === 'second' ? 3 : 5) * lateMultiplier / 50) * 50,
  )
  const organization = professionalContract
    ? step === 'second'
      ? circuit.continentalPromotion
      : circuit.eliteCircuit
    : step === 'final'
      ? circuit.eliteCircuit
      : offerLevel === 'better'
        ? circuit.developmentLeague
        : offerLevel === 'lower'
          ? circuit.federation
          : circuit.nationalPromotion
  const contractLabel = professionalContract ? 'professionnel' : 'sportif'
  const title = offerLevel === 'better'
    ? 'Une offre nettement supérieure'
    : offerLevel === 'lower'
      ? 'Une offre sous conditions'
      : 'Une nouvelle proposition'
  const performanceText = offerLevel === 'better'
    ? `Depuis ton refus, ton bilan amateur de ${context.record.wins}-${context.record.losses} a pris de la valeur. ${organization}, une organisation concurrente, propose un meilleur contrat ${contractLabel}`
    : offerLevel === 'lower'
      ? `Depuis ton refus, plusieurs défaites ont réduit ton pouvoir de négociation. ${organization} propose malgré tout un contrat ${contractLabel} plus court et moins rémunérateur`
      : `Deux saisons après ton refus, ton bilan amateur de ${context.record.wins}-${context.record.losses} reste crédible. ${organization}, une nouvelle organisation, propose un contrat ${contractLabel} réévalué`
  const prefix = step === 'second' ? 'contract-second' : 'contract-final'

  return {
    id: `adult-${prefix}`,
    year: step === 'second' ? 6 : 8,
    category: 'Finances',
    title,
    prompt: `📄 ${performanceText}. L’offre garantit ${Math.round(amount).toLocaleString('fr-FR')} € et adapte les prochaines oppositions à ton niveau actuel.`,
    timeCost: 3,
    choices: [
      {
        id: `${prefix}-sign`,
        text: `Accepter cette nouvelle offre ${contractLabel}.`,
        result: professionalContract ? 'Passage professionnel.' : 'Parcours sécurisé.',
        effects: { notoriety: offerLevel === 'better' ? 7 : 3, confidence: offerLevel === 'lower' ? 1 : 3 },
        resources: { money: amount, reputation: offerLevel === 'lower' ? 1 : 5, fatigue: 4 },
        tendencies: { professionalism: 4 },
        startsProfessionalCareer: professionalContract,
        activatesContract: true,
        newPath: `${organization} · contrat ${contractLabel}`,
      },
      {
        id: `${prefix}-negotiate`,
        text: offerLevel === 'lower' ? 'Accepter avec une clause de sortie après deux victoires.' : 'Négocier une prime liée aux prochaines victoires.',
        result: 'Accord renégocié.',
        effects: { fightIq: 2, composure: 2, notoriety: 2 },
        resources: { money: Math.round(amount * 0.62), reputation: 3 },
        tendencies: { professionalism: 3, analysis: 2 },
        startsProfessionalCareer: professionalContract,
        activatesContract: true,
        newPath: `${organization} · contrat à objectifs`,
      },
      {
        id: `${prefix}-refuse`,
        text: 'Refuser encore et poursuivre le circuit amateur.',
        result: 'Offre définitivement retirée.',
        effects: { discipline: 2, confidence: offerLevel === 'lower' ? 0 : -2, notoriety: step === 'final' ? -4 : -2 },
        resources: { reputation: step === 'final' ? -8 : offerLevel === 'better' ? -6 : -4 },
        tendencies: { risk: 2, specialization: 2 },
        newPath: `${context.currentPath} · indépendant`,
      },
    ],
  }
}

function fightChoices(
  season: number,
  opponent: string,
  opponentRating: number,
  purse: number,
  purseResources: ResourceEffects,
): CareerChoice[] {
  const sets = [
    [
      { suffix: 'read', text: 'Lire le début avant d’accélérer.', effects: { fightIq: 3, defense: 2 }, focus: ['fightIq', 'defense', 'composure'] },
      { suffix: 'pace', text: 'Imposer immédiatement un rythme élevé.', effects: { athleticism: 3, confidence: 2 }, focus: ['athleticism', 'confidence', 'resilience'] },
      { suffix: 'craft', text: 'Chercher la maîtrise technique.', effects: { technique: 4, discipline: 1 }, focus: ['technique', 'discipline', 'fightIq'] },
    ],
    [
      { suffix: 'counter', text: 'Attirer l’adversaire dans mes contres.', effects: { defense: 3, composure: 2 }, focus: ['defense', 'composure', 'fightIq'] },
      { suffix: 'body', text: 'Construire le combat sur l’usure.', effects: { resilience: 3, technique: 2 }, focus: ['resilience', 'technique', 'discipline'] },
      { suffix: 'surprise', text: 'Préparer une stratégie inattendue.', effects: { fightIq: 4, confidence: 1 }, focus: ['fightIq', 'confidence', 'technique'] },
    ],
  ][season % 2]

  return sets.map((strategy, index) => ({
    id: `adult-fight-${season}-${strategy.suffix}`,
    text: strategy.text,
    result: 'Combat disputé.',
    effects: strategy.effects,
    resources: { ...purseResources, money: purse, fatigue: 13 + index * 3, health: index === 1 ? -3 : -1 },
    tendencies: index === 0 ? { analysis: 2 } : index === 1 ? { toughness: 2 } : { professionalism: 2 },
    fight: {
      opponent,
      opponentRating: opponentRating + index,
      focus: strategy.focus as Array<keyof TraitScores>,
      volatility: index === 2 ? 0.08 : 0.04,
      prizeChance: purse === 0 ? 0.18 : undefined,
      prizeMoney: purse === 0 ? 800 + season * 350 : undefined,
    },
  }))
}

function decisiveFightChoices(
  season: number,
  opponent: string,
  stage: string,
  opponentRating: number,
  purse: number,
  purseResources: ResourceEffects,
  context: AdultArcContext,
): CareerChoice[] {
  const grapplingStyle = ['bjj', 'wrestling', 'judo'].includes(context.style.id)
  const strikingBackground = ['boxing', 'muay-thai', 'kickboxing', 'taekwondo'].includes(context.background.style.id)
  const groundBonus = getMmaGroundAdvantage(
    context.background.style.id,
    context.secondarySports,
    context.style.id,
  )
  const strikingBonus = strikingBackground
    ? getMmaStrikingAdvantage(context.background.style.id, context.secondarySports, context.style.id)
    : 0
  const baseResources = { ...purseResources, money: purse }

  if (context.style.id === 'mma') {
    return [
      { id: `adult-live-${season}-ko`, text: 'Profiter de son visage ouvert pour chercher le KO.', result: 'Assaut lancé.', resources: { ...baseResources, fatigue: 20, health: -5 }, tendencies: { risk: 4, media: 2 }, winEffects: { notoriety: 8, popularity: 6, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, lossResources: { health: -6 }, winResult: 'ko spectaculaire !', lossResult: 'contré dans l’échange.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 2, focus: ['athleticism', 'technique', 'confidence'], bonus: strikingBonus, volatility: 0.1 } },
      { id: `adult-live-${season}-submission`, text: 'Changer de niveau et chercher la soumission.', result: 'Transition au sol.', resources: { ...baseResources, fatigue: 17, health: -3 }, tendencies: { versatility: 3, analysis: 2 }, winEffects: { grappling: 3, fightIq: 2, notoriety: 6 }, winResources: { reputation: 7 }, lossEffects: { confidence: -2 }, winResult: 'soumission !', lossResult: 'position renversée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['grappling', 'fightIq', 'technique'], bonus: groundBonus, volatility: 0.06 } },
      { id: `adult-live-${season}-safe`, text: 'Rester prudent et protéger l’avantage.', result: 'Gestion tactique.', resources: { ...baseResources, fatigue: 13, health: -2 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { composure: 2, defense: 2, notoriety: 3 }, winResult: 'victoire maîtrisée.', lossResult: 'décision perdue.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'fightIq'], volatility: 0.03 } },
    ]
  }

  if (grapplingStyle) {
    return [
      { id: `adult-live-${season}-finish`, text: context.style.id === 'judo' ? 'Tenter la projection pour ippon.' : context.style.id === 'wrestling' ? 'Chercher la projection décisive.' : 'Tout miser sur la soumission.', result: 'Finale attaquée.', resources: { ...baseResources, fatigue: 18, health: -2 }, tendencies: { risk: 4, specialization: 3 }, winEffects: { grappling: 3, notoriety: 7, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, winResult: context.style.id === 'judo' ? 'ippon !' : context.style.id === 'wrestling' ? 'projection décisive !' : 'soumission !', lossResult: 'attaque renversée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 1, focus: ['grappling', 'technique', 'confidence'], bonus: groundBonus, volatility: 0.08 } },
      { id: `adult-live-${season}-control`, text: 'Contrôler la position et construire le score.', result: 'Contrôle recherché.', resources: { ...baseResources, fatigue: 15 }, tendencies: { analysis: 3, professionalism: 2 }, winEffects: { grappling: 2, fightIq: 2, notoriety: 4 }, winResult: 'titre remporté !', lossResult: 'contrôle échappé.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['grappling', 'fightIq', 'discipline'], bonus: groundBonus, volatility: 0.04 } },
      { id: `adult-live-${season}-safe`, text: 'Fermer les espaces et attendre son erreur.', result: 'Avantage protégé.', resources: { ...baseResources, fatigue: 12 }, tendencies: { professionalism: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 2 }, winResult: 'victoire maîtrisée.', lossResult: 'pénalité décisive.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'grappling'], volatility: 0.03 } },
    ]
  }

  return [
    { id: `adult-live-${season}-ko`, text: 'Accélérer pour terminer le combat avec éclat.', result: 'Assaut final.', resources: { ...baseResources, fatigue: 20, health: -5 }, tendencies: { risk: 4, media: 2 }, winEffects: { notoriety: 8, popularity: 6, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, lossResources: { health: -6 }, winResult: 'fin spectaculaire !', lossResult: 'surpris en avançant.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 2, focus: ['athleticism', 'technique', 'confidence'], bonus: strikingBonus, volatility: 0.1 } },
    { id: `adult-live-${season}-technical`, text: 'Continuer à marquer sans rompre le plan.', result: 'Pression maîtrisée.', resources: { ...baseResources, fatigue: 16, health: -2 }, tendencies: { specialization: 3, analysis: 2 }, winEffects: { technique: 2, fightIq: 2, notoriety: 4 }, winResult: 'victoire nette !', lossResult: 'retour adverse.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['technique', 'fightIq', 'discipline'], volatility: 0.04 } },
    { id: `adult-live-${season}-safe`, text: 'Gérer la distance et sécuriser la décision.', result: 'Avantage protégé.', resources: { ...baseResources, fatigue: 12, health: -2 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 2 }, winResult: 'victoire aux points.', lossResult: 'décision renversée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'fightIq'], volatility: 0.03 } },
  ]
}

function createFightEvent(season: number, context: AdultArcContext, circuit: LocalizedCircuitProfile, tier: PerformanceTier, seasonTarget = true): CareerEvent {
  const stageIndex = tier === 'dominant' ? Math.min(season + 1, circuit.stages.length - 1) : tier === 'competitive' ? Math.min(Math.floor((season + 1) / 2), circuit.stages.length - 1) : Math.min(Math.floor(season / 3), 1)
  const amateurStage = circuit.stages[stageIndex]
  const stage = context.isProfessional
    ? seasonTarget && tier === 'dominant' && season >= 5
      ? `Ceinture continentale · ${circuit.continentalPromotion}`
      : seasonTarget && tier === 'dominant' && season >= 3
        ? `Ceinture nationale · ${circuit.nationalPromotion}`
        : tier === 'stagnant'
          ? `Carte régionale professionnelle · ${circuit.nationalPromotion}`
          : `Combat professionnel · ${circuit.nationalPromotion}`
    : amateurStage
  const residenceCountryId = context.background.residenceCountryId ?? context.background.country.id
  const residenceCountry = countries.find((country) => country.id === residenceCountryId) ?? context.background.country
  const continent = getCountryContinent(residenceCountry.id)
  const opponentCountries = !context.isProfessional && stageIndex >= 2
    ? countries.filter((country) => getCountryContinent(country.id) === continent)
    : [residenceCountry]
  const opponentCountry = randomItem(opponentCountries)
  const opponent = `${randomItem(opponentCountry.firstNames)} ${randomItem(opponentCountry.lastNames)}`
  const purseMultiplier = context.contractStatus === 'cancelled' ? 0.3 : context.contractStatus === 'probation' ? 0.6 : 1
  const purse = circuit.professionalPurses && context.isProfessional
    ? Math.max(250, Math.round(scaledAmount(circuit.basePurse, context.sportingNotoriety ?? 0, season) * purseMultiplier * (seasonTarget ? 1 : 0.65) / 50) * 50)
    : 0
  const opponentRating = context.isProfessional
    ? 57 + season * 2 + (tier === 'dominant' ? 2 : tier === 'stagnant' ? -2 : 0)
    : 52 + stageIndex * 4 + Math.floor(season / 2)
  const prompt = tier === 'dominant'
    ? `🏆 Ton invincibilité accélère naturellement les invitations. ${circuit.developmentLeague} te place directement sur le ${stage}.`
    : tier === 'competitive'
      ? `🥊 Tes résultats restent positifs. Une victoire contre ${opponent} peut installer durablement ton nom sur le ${stage}.`
      : `🔁 ${circuit.developmentLeague} organise une nouvelle étape contre ${opponent}. Ce combat doit consolider les bases avant les affiches suivantes.`
  const decisiveFight = seasonTarget && /ceinture|mondial|championnat du monde|grand slam|masters|coupe du monde/i.test(stage)
  const decisivePrompt = context.style.id === 'mma' || ['boxing', 'muay-thai', 'kickboxing'].includes(context.style.id)
    ? `🥊 Troisième reprise. ${opponent} est marqué et ralentit, mais reste dangereux. Le titre se joue maintenant.`
    : `🏟️ La dernière minute commence. ${opponent} fatigue, mais une seule erreur peut encore décider du titre.`

  return {
    id: `adult-fight-${season}`,
    year: season + 3,
    category: 'Sport',
    title: `${stage} — saison ${season + 1}`,
    prompt: decisiveFight ? decisivePrompt : prompt,
    timeCost: 3,
    choices: decisiveFight
      ? decisiveFightChoices(season, opponent, stage, opponentRating, purse, purse === 0 ? { reputation: 2 } : { reputation: 4 }, context)
      : fightChoices(season, `${opponent} · ${stage}`, opponentRating, purse, purse === 0 ? { reputation: 2 } : { reputation: 4 }),
  }
}

function createReconstructionEvent(context: AdultArcContext): CareerEvent | null {
  const fights = context.record.wins + context.record.losses
  const winRate = fights === 0 ? 0.5 : context.record.wins / fights
  const mentalPressure = context.background.adolescence.id === 'obsessive'
    || context.background.entourage.id === 'demanding-parent'
    || context.traits.composure < 52
  const lateDevelopment = context.background.origin.id === 'late-reveal'
  const muayOverload = context.style.id === 'muay-thai'
  const sportingStall = fights >= 3 && winRate < 0.5
  if (!mentalPressure && !lateDevelopment && !muayOverload && !sportingStall) return null

  const title = sportingStall ? 'Reconstruire après les défaites' : mentalPressure ? 'Sortir de la pression permanente' : muayOverload ? 'Le corps réclame une autre cadence' : 'Le potentiel tardif se révèle enfin'
  const prompt = sportingStall
    ? '🔄 Les résultats stagnent. Ton équipe propose de suspendre la course aux combats pour reconstruire une base cohérente.'
    : mentalPressure
      ? '🧠 La peur de décevoir accompagne chaque séance. Un préparateur mental veut travailler sur ton rapport à l’échec et aux attentes familiales.'
      : muayOverload
        ? '🩺 L’enchaînement des combats ralentit ta récupération. Le staff veut individualiser le calendrier sans abandonner la compétition.'
        : '📈 Tes progrès montrent que ton développement n’était pas en retard, seulement différent. Un cycle personnalisé pourrait enfin exploiter ce potentiel.'

  return {
    id: `adult-reconstruction-${sportingStall ? 'results' : mentalPressure ? 'mental' : muayOverload ? 'cadence' : 'late'}`,
    year: 6,
    category: mentalPressure ? 'Personnel' : 'Sport',
    title,
    prompt,
    timeCost: 4,
    choices: [
      { id: 'reconstruction-specialists', text: 'Accepter un cycle complet avec des spécialistes.', result: 'Base reconstruite.', effects: { technique: 4, fightIq: 3, composure: 4, discipline: 2 }, resources: { money: -4500, fatigue: -12, health: 8, morale: 6 }, tendencies: { professionalism: 4, analysis: 4 }, newPath: `${context.currentPath} · cycle de reconstruction` },
      { id: 'reconstruction-cross-training', text: 'Changer d’environnement et ajouter une autre discipline.', result: 'Nouveaux repères.', effects: { fightIq: 5, defense: 3, confidence: 2 }, resources: { money: -2500, fatigue: 5, family: -2 }, tendencies: { versatility: 5, risk: 2 }, opensMmaPath: true, secondarySport: context.style.id === 'bjj' ? 'Boxe anglaise' : 'Jiu-jitsu brésilien', newPath: `${context.currentPath} · reconstruction multidisciplinaire` },
      { id: 'reconstruction-break', text: 'Prendre plusieurs mois sans combat pour retrouver l’envie.', result: 'Pause assumée.', effects: { composure: 5, resilience: 3, athleticism: -1 }, resources: { money: -1800, fatigue: -20, health: 12, morale: 10, family: 6 }, tendencies: { familyFirst: 3, professionalism: 2 }, newPath: `${context.currentPath} · retour progressif` },
    ],
  }
}

export function buildAdultCareerArc(context: AdultArcContext): CareerEvent[] {
  const circuit = getLocalizedCircuit(context)
  const tier = getPerformanceTier(context.record)
  const events: CareerEvent[] = []
  const excludedIds = new Set(context.excludedEventIds ?? [])
  const excludedNarrativeKeys = context.excludedNarrativeKeys ?? []
  const narrativeMemory = new Set(excludedNarrativeKeys)
  const trainingNarrativeIds = new Set([
    'adult-rhythm',
    'first-staff',
    'hidden-fatigue',
    'sleep-routine',
    'viral-training',
  ])
  const fameCandidates = notorietyEvents.filter((candidate) =>
    (candidate.minNotoriety ?? 0) <= context.traits.notoriety
    && !excludedIds.has(`adult-life-${candidate.id}`),
  )
  const ordinaryCandidates = lifeEvents.filter((candidate) => !excludedIds.has(`adult-life-${candidate.id}`))
  const trainingCandidates = [...fameCandidates, ...ordinaryCandidates].filter((candidate) => trainingNarrativeIds.has(candidate.id))
  const variedCandidates = [...fameCandidates, ...ordinaryCandidates].filter((candidate) => !trainingNarrativeIds.has(candidate.id))
  const trainingNarrative = random() < 0.3 ? shuffled(trainingCandidates).slice(0, 1) : []
  const narrativeSequence = shuffled([
    ...shuffled(variedCandidates).slice(0, 4 - trainingNarrative.length),
    ...trainingNarrative,
  ]).slice(0, 4)
  const fallbackNarrative = variedCandidates[0] ?? ordinaryCandidates[0] ?? lifeEvents[0]
  const specialCampSeason = random() < 0.7 ? Math.floor(random() * 7) : -1
  const narrativeSeasons = new Set([0, 2, 4, 6])
  const firstExpatriation = createExpatriationEvent(context, 1)
  const secondExpatriation = createExpatriationEvent(context, 2)
  const breakthroughOffer = createBreakthroughOffer(context, circuit)
  const scheduledBreakthroughOffer = breakthroughOffer && !excludedIds.has(breakthroughOffer.id)
    ? breakthroughOffer
    : null
  const meritContractOffer = scheduledBreakthroughOffer
    ? null
    : createMeritProfessionalContractEvent(context, circuit)
  const scheduledMeritContractOffer = meritContractOffer && !excludedIds.has(meritContractOffer.id)
    ? meritContractOffer
    : null
  const complementaryMmaCamp = context.style.id === 'mma'
    && !(context.choiceHistory ?? []).some((choiceId) => choiceId.startsWith('mma-cross-'))
    ? createMmaComplementaryStyleCamp(context.combatArchetypeId, 1)
    : null

  if (scheduledBreakthroughOffer) events.push(scheduledBreakthroughOffer)
  else if (scheduledMeritContractOffer) events.push(scheduledMeritContractOffer)

  for (let season = 0; season < 7; season += 1) {
    if (firstExpatriation?.year === season && !excludedIds.has(firstExpatriation.id)) events.push(firstExpatriation)
    if (secondExpatriation?.year === season && !excludedIds.has(secondExpatriation.id)) events.push(secondExpatriation)
    const narrativeEvent = narrativeSequence.length > 0
      ? narrativeSequence[Math.floor(season / 2) % narrativeSequence.length]
      : fallbackNarrative
    const reconstructionEvent = season === 3 ? createReconstructionEvent(context) : null
    const seasonAge = (context.currentAge ?? 18) + season
    const reigningChampion = isReigningChampion(context.currentCareerLevelId, context.honours)
    const fightCount = getAnnualFightCount(context.style.id, 'adult', {
      age: seasonAge,
      highLevel: isHighLevelFightSchedule(context.currentCareerLevelId),
      reigningChampion,
    })
    const fights = Array.from({ length: fightCount }, (_, fightIndex) => {
      const seasonTarget = fightIndex === fightCount - 1
      const fight = diversifyFightEvent(
        createFightEvent(season, context, circuit, tier, seasonTarget),
        context.style.id,
        season * fightCount + fightIndex,
        seasonTarget,
      )
      const fightNumber = fightIndex + 1
      const scheduledFight = {
        ...fight,
        id: `adult-fight-${season}-${fightNumber}`,
        eventType: 'fight' as const,
        competitionName: fight.competitionName ?? fight.title,
        title: `${fight.title} · ${getFightMonth(fightIndex, fightCount)}`,
        timeCost: getFightTimeCost(fightCount, 'adult'),
        choices: fight.choices.map((choice) => ({ ...choice, id: `${choice.id}-${fightNumber}` })),
      }
      return expandMajorFightRounds(scheduledFight, context.style.id, Boolean(context.isProfessional))
    }).flat()
    const narrative = reconstructionEvent ?? createLifeEvent(season, context, narrativeEvent)
    const careerEvent = createContractEvent(season, context, circuit, tier, Boolean(scheduledBreakthroughOffer || scheduledMeritContractOffer))
    const specialCamp = season === specialCampSeason
      ? diversifyCampEvent(createCampEvent(season, context.style), season)
      : null
    if (narrativeSeasons.has(season) || reconstructionEvent) events.push(narrative)
    if (complementaryMmaCamp?.year === season && !excludedIds.has(complementaryMmaCamp.id)) events.push(complementaryMmaCamp)
    if (specialCamp) events.push(specialCamp)
    if (careerEvent) events.push(careerEvent)
    events.push(
      ...addBreathersBeforeFightGroups(fights, context.style.id, 'adult', season + 3, season * 8, {
        money: context.money ?? 0,
        notoriety: Math.max(context.sportingNotoriety ?? 0, context.mediaNotoriety ?? 0),
        isProfessional: context.isProfessional ?? false,
        isChampion: reigningChampion,
      }, narrativeMemory),
    )
  }

  return dedupeCareerEvents(events, excludedNarrativeKeys)
}
