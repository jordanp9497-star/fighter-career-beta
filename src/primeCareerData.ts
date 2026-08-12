import { dedupeCareerEvents, type CareerChoice, type CareerEvent, type TendencyKey } from './careerData'
import { isStreetFightBackground, type CareerBackground } from './personalizedEvents'
import { getMmaGroundAdvantage, getMmaStrikingAdvantage } from './mmaTransition'
import type { FightingStyle, TraitKey, TraitScores } from './gameData'
import type { CareerLevel } from './careerProgression'
import { getStylePerformanceRating, getWinRate } from './careerProgression'
import { addBreathersBeforeFightGroups, diversifyCampEvent, diversifyFightEvent, expandMajorFightRounds, getAnnualFightCount, getFightMonth, getFightTimeCost, isHighLevelFightSchedule, isReigningChampion } from './fightCadence'
import { formatInternationalMoney, getCompetitionLocaleForLocation, getCountryContinent, getOrganizationCurrency } from './competitionLocale'
import { random } from './random'
import { createMmaComplementaryStyleCamp } from './combatStyles'
import { canOfferInvestment, canOfferLuxury, getWealthBudgets } from './wealthProgression'

export interface PrimeArcContext {
  background: CareerBackground
  style: FightingStyle
  traits: TraitScores
  record: { wins: number; losses: number }
  secondarySports: string[]
  currentPath: string
  mmaPathUnlocked: boolean
  isProfessional: boolean
  contractStatus: 'none' | 'active' | 'probation' | 'cancelled'
  money: number
  sportingNotoriety: number
  mediaNotoriety: number
  tendencies: Partial<Record<TendencyKey, number>>
  choiceHistory: string[]
  careerLevel: CareerLevel
  honours?: PrimeHonour[]
  excludedEventIds?: string[]
  excludedNarrativeKeys?: string[]
  combatArchetypeId?: string | null
}

export interface PrimeHonour {
  title: string
  division?: 'Amateur' | 'Professionnel'
}

type PrimeStageKey = 'continental' | 'world' | 'grail'

interface PrimeCircuit {
  continental: string
  world: string
  grail: string
  basePurse: number
  professional: boolean
  privateStages: PrimeStageKey[]
  nationalWinRate: number
  internationalWinRate: number
  nationalWins: number
  internationalWins: number
}

const primeCircuits: Record<string, PrimeCircuit> = {
  boxing: { continental: 'Crown Continental Series', world: 'Alliance Mondiale du Ring', grail: 'World Crown Boxing Council', basePurse: 9000, professional: true, privateStages: ['continental', 'grail'], nationalWinRate: 0.75, internationalWinRate: 0.8, nationalWins: 8, internationalWins: 14 },
  mma: { continental: 'Global Fight League', world: 'Apex Fighting Championship', grail: 'Ultimate Titan Championship', basePurse: 5500, professional: true, privateStages: ['continental', 'world', 'grail'], nationalWinRate: 0.7, internationalWinRate: 0.75, nationalWins: 6, internationalWins: 9 },
  'muay-thai': { continental: 'Continental Stadium Series', world: 'Mondial des Nations de Muay', grail: 'Siam Elite Championship', basePurse: 2800, professional: true, privateStages: ['continental', 'grail'], nationalWinRate: 0.65, internationalWinRate: 0.7, nationalWins: 15, internationalWins: 24 },
  kickboxing: { continental: 'Zenith Continental Cup', world: 'Coupe du monde Zenith', grail: 'Zenith World Circuit', basePurse: 3500, professional: true, privateStages: ['continental', 'grail'], nationalWinRate: 0.65, internationalWinRate: 0.7, nationalWins: 10, internationalWins: 16 },
  bjj: { continental: 'Pan-Global Series', world: 'Mondial de Jiu-Jitsu', grail: 'Crown Grappling Grand Prix', basePurse: 2200, professional: true, privateStages: ['grail'], nationalWinRate: 0.65, internationalWinRate: 0.68, nationalWins: 10, internationalWins: 16 },
  judo: { continental: 'Continental Open', world: 'World Judo Masters', grail: 'Finale des Jeux', basePurse: 3000, professional: true, privateStages: ['world'], nationalWinRate: 0.55, internationalWinRate: 0.62, nationalWins: 4, internationalWins: 10 },
  wrestling: { continental: 'Ranking Series continentale', world: 'World Grappling League', grail: 'Finale des Jeux', basePurse: 2800, professional: true, privateStages: ['world'], nationalWinRate: 0.58, internationalWinRate: 0.64, nationalWins: 4, internationalWins: 10 },
  taekwondo: { continental: 'Open international G2', world: 'World Taekwondo Masters', grail: 'Finale des Jeux', basePurse: 2600, professional: true, privateStages: ['world'], nationalWinRate: 0.58, internationalWinRate: 0.64, nationalWins: 4, internationalWins: 10 },
}

interface PrimeNarrative {
  id: string
  title: string
  prompt: string
  choices: CareerChoice[]
  minimumNotoriety?: number
}

function getStreetReturnCashPrize(careerLevelId: string): number {
  if (careerLevelId === 'mma-legendary-title') return 12_000_000
  if (careerLevelId === 'mma-legendary') return 7_500_000
  if (careerLevelId === 'mma-title') return 4_000_000
  if (careerLevelId === 'mma-elite') return 1_500_000
  if (careerLevelId === 'mma-rising-promotion') return 400_000
  if (careerLevelId === 'mma-small-promotion') return 40_000
  return 18_000
}

function createStreetReturnOffer(context: PrimeArcContext): CareerEvent {
  const cashPrize = getStreetReturnCashPrize(context.careerLevel.id)
  const opponentRating = Math.max(63, Math.round(getStylePerformanceRating(context.traits, context.style.id) - 3))
  const opponent = 'Rayan « Le Mur » Sorel'
  const formattedCashPrize = formatInternationalMoney(cashPrize, 'USD')
  return {
    id: 'street-return-offer',
    narrativeKey: 'street-origin-exclusive-return-offer',
    year: 12,
    category: 'Finances',
    eventType: 'fight',
    competitionName: 'Combat clandestin · hors contrat',
    title: 'La rue veut récupérer son champion',
    prompt: `🩸 Un organisateur de vos anciens combats réapparaît avec une mallette et une proposition impossible à ignorer : ${formattedCashPrize} pour affronter ${opponent}, sans caméras officielles et sans l'autorisation de votre organisation. À votre niveau actuel, cette somme est exceptionnelle. Si la ligue découvre votre participation, elle peut rompre votre contrat sur-le-champ.`,
    timeCost: 1,
    choices: [
      {
        id: 'street-return-discreet',
        text: `Accepter les ${formattedCashPrize}, imposer le huis clos et combattre proprement.`,
        result: 'Vous revenez sur le béton en tentant de ne laisser aucune trace.',
        fight: { opponent, opponentRating, focus: ['defense', 'fightIq', 'composure'], bonus: 3, volatility: 0.18 },
        combatApproach: 'counter',
        effects: { composure: 2, fightIq: 1 },
        resources: { health: -4, fatigue: 9 },
        tendencies: { risk: 3, discretion: 2, infamy: 1 },
        winEffects: { notoriety: 8, popularity: 3 },
        lossEffects: { notoriety: 4, resilience: 2 },
        winResources: { money: cashPrize, reputation: -2 },
        lossResources: { health: -8, reputation: -5 },
        moneyCurrency: 'USD',
        contractBreachRisk: {
          chance: 0.34,
          reputationPenalty: 14,
          result: 'Des images ont pourtant fuité : votre organisation rompt immédiatement le contrat pour faute grave.',
          newPath: 'Agent libre · exclu après un combat clandestin',
        },
        winResult: 'Victoire clandestine : l’argent est versé et la vieille légende du quartier renaît.',
        lossResult: 'Défaite clandestine : vous repartez blessé, mais l’organisateur paie le risque pris.',
      },
      {
        id: 'street-return-viral',
        text: `Accepter et autoriser une diffusion pirate pour devenir le roi de la rue.`,
        result: 'Vous choisissez l’argent, le spectacle et un risque professionnel immense.',
        fight: { opponent, opponentRating: opponentRating + 2, focus: ['athleticism', 'technique', 'confidence'], bonus: 1, volatility: 0.38 },
        combatApproach: 'power',
        effects: { confidence: 3, discipline: -3 },
        resources: { health: -6, fatigue: 12 },
        tendencies: { risk: 5, media: 4, infamy: 4 },
        winEffects: { notoriety: 14, popularity: 7 },
        lossEffects: { notoriety: 8, resilience: 2 },
        winResources: { money: cashPrize, reputation: -8 },
        lossResources: { health: -10, reputation: -12 },
        moneyCurrency: 'USD',
        contractBreachRisk: {
          chance: 0.62,
          reputationPenalty: 20,
          result: 'La diffusion pirate devient virale. Votre organisation vous exclut avant même le lever du jour.',
          newPath: 'Agent libre · scandale du combat de rue',
        },
        winResult: 'KO viral : le cash est réel et votre nom redevient celui que la rue scandait autrefois.',
        lossResult: 'La vidéo de votre chute devient virale. Le cash est versé, mais votre image sportive vacille.',
      },
      {
        id: 'street-return-refuse',
        text: 'Refuser la mallette et prévenir votre agent officiel.',
        result: 'Vous fermez la porte à l’argent clandestin. Votre organisation comprend que votre loyauté a un prix, mais qu’elle ne s’achète pas.',
        effects: { discipline: 4, composure: 3, notoriety: -1 },
        resources: { reputation: 10, family: 4, morale: 2 },
        tendencies: { professionalism: 5, discretion: 2 },
      },
    ],
  }
}

const primeNarratives: PrimeNarrative[] = [
  {
    id: 'prime-rival-microphone',
    title: 'Le micro reste ouvert',
    prompt: '🎙️ Après une conférence tendue, ton rival insulte ton équipe sans savoir que les micros enregistrent encore. Une réponse agressive ferait immédiatement le tour des réseaux.',
    choices: [
      { id: 'prime-rival-humiliate', text: 'L’humilier publiquement et promettre de le briser.', result: 'Rivalité explosive.', effects: { notoriety: 9, popularity: 6, confidence: 3, composure: -3 }, resources: { reputation: -7 }, tendencies: { infamy: 4, media: 4, risk: 2 } },
      { id: 'prime-rival-firm', text: 'Répondre fermement sans attaquer sa famille.', result: 'Réponse maîtrisée.', effects: { notoriety: 5, confidence: 2, composure: 2 }, resources: { reputation: 3 }, tendencies: { media: 2, professionalism: 2 } },
      { id: 'prime-rival-class', text: 'Couper court et saluer uniquement son niveau sportif.', result: 'Classe reconnue.', effects: { discipline: 3, composure: 4, popularity: 3 }, resources: { reputation: 7 }, tendencies: { professionalism: 4, discretion: 2 } },
    ],
  },
  {
    id: 'prime-charity-foundation',
    title: 'Ton nom sur une fondation',
    prompt: '🤲 Une association propose de créer un programme sportif pour les jeunes sous ton nom. Le projet demande du temps, de l’argent et une implication réelle au-delà des caméras.',
    choices: [
      { id: 'prime-foundation-build', text: 'Financer le programme et venir régulièrement.', result: 'Engagement durable.', effects: { notoriety: 7, popularity: 8, composure: 2 }, resources: { money: -12000, reputation: 12, family: 5, fatigue: 4 }, tendencies: { professionalism: 4, familyFirst: 3 } },
      { id: 'prime-foundation-image', text: 'Prêter mon image sans gérer le projet.', result: 'Soutien médiatique.', effects: { notoriety: 5, popularity: 5 }, resources: { reputation: 2 }, tendencies: { media: 3 } },
      { id: 'prime-foundation-refuse', text: 'Refuser tant que ma carrière reste instable.', result: 'Priorité sportive.', effects: { discipline: 3 }, resources: { reputation: -2, fatigue: -2 }, tendencies: { specialization: 2 } },
    ],
  },
  {
    id: 'prime-night-incident',
    title: 'Une soirée dérape',
    prompt: '🚨 À la sortie d’un établissement, un membre de ton entourage provoque une altercation. Des vidéos montrent ta présence, mais pas clairement ton rôle.',
    choices: [
      { id: 'prime-incident-own', text: 'Revendiquer la bagarre et provoquer ceux qui critiquent.', result: 'Bad buzz assumé.', effects: { notoriety: 11, popularity: 5, discipline: -6 }, resources: { reputation: -14, health: -3 }, tendencies: { infamy: 6, risk: 5, media: 3 } },
      { id: 'prime-incident-protect', text: 'Assumer ma présence et protéger mon proche sans mentir.', result: 'Crise contenue.', effects: { composure: 3, resilience: 2, notoriety: 3 }, resources: { reputation: 2, family: 5 }, tendencies: { familyFirst: 3, professionalism: 2 } },
      { id: 'prime-incident-cooperate', text: 'Coopérer et éloigner les responsables de mon équipe.', result: 'Entourage assaini.', effects: { discipline: 5, composure: 4, popularity: -2 }, resources: { reputation: 9, family: -4 }, tendencies: { professionalism: 5, discretion: 2 } },
    ],
  },
  {
    id: 'prime-supplement-trap',
    title: 'Le complément miracle',
    prompt: '🧪 Un nouveau partenaire du staff propose un complément importé qui accélérerait la récupération. L’étiquette reste vague et le prochain contrôle approche.',
    choices: [
      { id: 'prime-supplement-risk', text: 'Le prendre sans poser davantage de questions.', result: 'Risque accepté.', effects: { athleticism: 4, discipline: -4 }, resources: { health: -2, fatigue: -8, reputation: -5 }, tendencies: { risk: 5, infamy: 2 } },
      { id: 'prime-supplement-test', text: 'Faire analyser chaque produit par un laboratoire.', result: 'Produit contrôlé.', effects: { fightIq: 3, discipline: 3 }, resources: { money: -1400, reputation: 4, fatigue: -2 }, tendencies: { professionalism: 4, analysis: 3 } },
      { id: 'prime-supplement-clean', text: 'Écarter le produit et la personne qui l’a proposé.', result: 'Ligne claire.', effects: { discipline: 5, composure: 2 }, resources: { reputation: 7 }, tendencies: { professionalism: 5 } },
    ],
  },
  {
    id: 'prime-documentary-edit',
    title: 'Le documentaire veut un héros',
    prompt: '🎬 Une plateforme prépare un documentaire sur ton ascension. Le réalisateur veut simplifier ton histoire et transformer certains anciens proches en antagonistes.',
    choices: [
      { id: 'prime-doc-drama', text: 'Accepter le récit le plus spectaculaire.', result: 'Série événement.', effects: { notoriety: 12, popularity: 8, composure: -2 }, resources: { money: 18000, reputation: -6, family: -7 }, tendencies: { media: 5, infamy: 2 } },
      { id: 'prime-doc-honest', text: 'Imposer un récit fidèle, même moins vendeur.', result: 'Portrait sincère.', effects: { notoriety: 7, popularity: 5, composure: 3 }, resources: { money: 9000, reputation: 8, family: 4 }, tendencies: { professionalism: 4, media: 2 } },
      { id: 'prime-doc-private', text: 'Refuser de vendre mon histoire personnelle.', result: 'Vie protégée.', effects: { discipline: 3, popularity: -2 }, resources: { reputation: 3 }, tendencies: { discretion: 4 } },
    ],
  },
  {
    id: 'prime-crypto-trap',
    title: 'Le sponsor trop généreux',
    prompt: '💼 Une plateforme financière inconnue propose un cachet exceptionnel pour porter son logo. Ton conseiller insiste sur le montant, mais aucun partenaire sérieux ne connaît la société.',
    choices: [
      { id: 'prime-crypto-sign', text: 'Signer avant que l’offre disparaisse.', result: 'Argent immédiat.', effects: { notoriety: 6, discipline: -3 }, resources: { money: 45000, reputation: -12, family: -2 }, tendencies: { risk: 5, media: 3 } },
      { id: 'prime-crypto-audit', text: 'Payer un audit avant toute signature.', result: 'Piège évité.', effects: { fightIq: 4, composure: 3 }, resources: { money: -2200, reputation: 6 }, tendencies: { analysis: 4, professionalism: 3 } },
      { id: 'prime-crypto-warn', text: 'Refuser et avertir publiquement les supporters.', result: 'Public protégé.', effects: { notoriety: 5, popularity: 6, discipline: 2 }, resources: { reputation: 10 }, tendencies: { professionalism: 5, media: 2 } },
    ],
  },
  {
    id: 'prime-family-manager',
    title: 'Un proche veut gérer ta carrière',
    prompt: '👥 Un proche présent depuis tes débuts estime mériter un poste rémunéré dans ton équipe. Il connaît ton histoire, mais pas les contrats internationaux.',
    choices: [
      { id: 'prime-family-hire', text: 'L’engager comme manager principal.', result: 'Famille aux commandes.', effects: { confidence: 2, fightIq: -2 }, resources: { family: 8, money: -6000, reputation: -3 }, tendencies: { familyFirst: 4, risk: 2 } },
      { id: 'prime-family-role', text: 'Lui donner un rôle limité et encadré.', result: 'Place définie.', effects: { composure: 3, fightIq: 2 }, resources: { family: 4, money: -2500, reputation: 3 }, tendencies: { professionalism: 3, familyFirst: 2 } },
      { id: 'prime-family-refuse', text: 'Séparer totalement famille et affaires.', result: 'Frontière posée.', effects: { discipline: 3, confidence: 1 }, resources: { family: -7, reputation: 2 }, tendencies: { professionalism: 3, discretion: 2 } },
    ],
  },
  {
    id: 'prime-young-contender',
    title: 'Le jeune prétendant',
    prompt: '🔥 Un jeune combattant invaincu affirme que ta génération bloque sa place. Les médias te demandent de répondre alors qu’aucun combat n’est encore signé.',
    choices: [
      { id: 'prime-contender-bully', text: 'Le ridiculiser et exiger qu’il gagne encore.', result: 'Tension publique.', effects: { notoriety: 8, confidence: 3, popularity: 2 }, resources: { reputation: -5 }, tendencies: { infamy: 4, media: 4 } },
      { id: 'prime-contender-fight', text: 'Accepter de le combattre si l’offre est juste.', result: 'Défi accepté.', effects: { confidence: 3, notoriety: 5 }, resources: { reputation: 5, fatigue: 2 }, tendencies: { professionalism: 3, risk: 2 } },
      { id: 'prime-contender-mentor', text: 'Le féliciter et l’inviter à un entraînement.', result: 'Respect transmis.', effects: { composure: 4, popularity: 5, fightIq: 2 }, resources: { reputation: 9 }, tendencies: { professionalism: 5 } },
    ],
  },
]

const coaches = ['Rafael Sato', 'Amir Volkov', 'Marcus Hale', 'Nassim Rahmani', 'Thiago Varela']
const opponents = ['Dario Costa', 'Malik Stone', 'Jun Arata', 'Viktor Soren', 'Idris Coleman', 'Mateo Silva', 'Anton Karev']

function randomItem<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)]
}

function shuffled<T>(items: T[]): T[] {
  return [...items].sort(() => random() - 0.5)
}

function progressionTier(context: PrimeArcContext): 'elite' | 'ready' | 'fragile' {
  const winRate = getWinRate(context.record)
  const rating = getStylePerformanceRating(context.traits, context.style.id)
  if (winRate >= 0.8 && rating >= 74) return 'elite'
  if (winRate >= 0.6 && rating >= 65) return 'ready'
  return 'fragile'
}

function createPrimeWealthNarrative(context: PrimeArcContext, variant: 'investment' | 'lifestyle'): PrimeNarrative {
  const budgets = getWealthBudgets(context.money)
  const balance = Math.max(0, Math.round(context.money)).toLocaleString('fr-FR')

  if (variant === 'investment') {
    return {
      id: 'prime-wealth-investment',
      title: budgets.profile.investmentTitle,
      prompt: `📈 Ton solde atteint ${balance} €. ${budgets.profile.investmentLead}`,
      choices: [
        { id: 'prime-wealth-property', text: ['millionaire', 'mogul'].includes(budgets.profile.id) ? 'Acheter un immeuble et créer une structure patrimoniale.' : 'Financer un bien proche du centre d’entraînement.', result: 'Patrimoine construit.', effects: { composure: 4, confidence: 2 }, resources: { money: -budgets.major, family: 6, morale: 4 }, tendencies: { analysis: 4, professionalism: 3 } },
        { id: 'prime-wealth-diversify', text: 'Investir progressivement avec un conseiller indépendant.', result: 'Épargne diversifiée.', effects: { fightIq: 3, discipline: 3 }, resources: { money: -budgets.investment, morale: 1 }, tendencies: { analysis: 5, professionalism: 3 } },
        { id: 'prime-wealth-reserve', text: 'Conserver une réserve liquide pour les prochains camps.', result: 'Réserve protégée.', effects: { discipline: 3, composure: 2 }, resources: { morale: -1 }, tendencies: { discretion: 2, professionalism: 2 } },
      ],
    }
  }

  return {
    id: 'prime-wealth-lifestyle',
    title: budgets.profile.lifestyleTitle,
    prompt: `✨ Avec ${balance} € disponibles, ${budgets.profile.lifestyleLead}`,
    choices: [
      { id: 'prime-wealth-home-comfort', text: ['millionaire', 'mogul'].includes(budgets.profile.id) ? 'Acheter une villa avec salle privée et espace de récupération.' : 'Améliorer fortement le logement et la récupération.', result: 'Confort quotidien.', effects: { composure: 3, confidence: 2 }, resources: { money: -budgets.major, morale: 10, family: 8, fatigue: -5 }, tendencies: { familyFirst: 4 } },
      { id: 'prime-wealth-public-luxury', text: ['millionaire', 'mogul'].includes(budgets.profile.id) ? 'S’offrir voiture, voyages et soirées très médiatisées.' : 'Célébrer avec un voyage et un achat visible.', result: 'Réussite affichée.', effects: { popularity: 6, notoriety: 4, discipline: -3 }, resources: { money: -budgets.comfort, morale: 9, reputation: -2, fatigue: 5 }, tendencies: { media: 4, risk: 3 } },
      { id: 'prime-wealth-family-break', text: 'Financer des vacances calmes avec les proches.', result: 'Souffle retrouvé.', effects: { composure: 3, resilience: 2 }, resources: { money: -budgets.family, morale: 7, family: 9, fatigue: -6 }, tendencies: { familyFirst: 5, discretion: 2 } },
      { id: 'prime-wealth-stay-focused', text: 'Reporter les dépenses et rester concentré sur la carrière.', result: 'Priorité au sport.', effects: { discipline: 4, technique: 2 }, resources: { morale: -3, family: -2 }, tendencies: { specialization: 3, professionalism: 2 } },
    ],
  }
}

function routeStage(context: PrimeArcContext, circuit: PrimeCircuit): 'early' | 'continental' | 'world' | 'grail' {
  const path = context.currentPath.toLowerCase()
  const committedOrganization = !/progression vers|route indépendante vers|superfights hors|en attente de/.test(path)
  if (committedOrganization && path.includes(circuit.grail.toLowerCase())) return 'grail'
  if (committedOrganization && path.includes(circuit.world.toLowerCase())) return 'world'
  if (committedOrganization && path.includes(circuit.continental.toLowerCase())) return 'continental'
  if (context.style.id === 'mma') {
    if (['mma-legendary', 'mma-legendary-title'].includes(context.careerLevel.id)) return 'grail'
    if (['mma-elite', 'mma-title'].includes(context.careerLevel.id)) return 'world'
    if (context.careerLevel.id === 'mma-rising-promotion') return 'continental'
  }
  if (context.style.id === 'boxing') {
    if (context.careerLevel.id === 'world-belt') return 'grail'
    if (context.careerLevel.id === 'private-belt') return 'world'
    if (context.careerLevel.id === 'private-ranking') return 'continental'
  }
  if (/mondial|monde|world|grand slam|masters/i.test(context.careerLevel.title)) return 'world'
  if (/continental|global fight|grand prix|ranking series|pan-global/i.test(context.careerLevel.title)) return 'continental'
  return 'early'
}

function normalizeLeagueText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function hasProfessionalHonour(honours: PrimeHonour[], pattern: RegExp): boolean {
  return honours.some((honour) => honour.division !== 'Amateur' && pattern.test(normalizeLeagueText(honour.title)))
}

export function getChampionLeagueUpgrade(styleId: string, currentLevelId: string, honours: PrimeHonour[] = []): string | null {
  if (styleId === 'mma') {
    if (currentLevelId === 'mma-rising-promotion' && hasProfessionalHonour(honours, /global fight league|\bgfl\b/)) return 'Apex Fighting Championship'
    if (['mma-elite', 'mma-title', 'mma-legendary'].includes(currentLevelId) && hasProfessionalHonour(honours, /apex fighting championship|ceinture apex|\bafc\b/)) return 'Ultimate Titan Championship'
  }
  if (styleId === 'boxing') {
    if (currentLevelId === 'private-ranking' && hasProfessionalHonour(honours, /crown boxing group|\bcbg\b/)) return 'International Ring Alliance'
    if (['private-belt', 'world-belt'].includes(currentLevelId) && hasProfessionalHonour(honours, /international ring alliance|alliance mondiale du ring|\bira\b/)) return 'World Crown Boxing Council'
  }
  return null
}

function getDestinationCareerLevelId(styleId: string, destination: string): string | undefined {
  if (styleId === 'mma') {
    if (destination === 'Apex Fighting Championship') return 'mma-elite'
    if (destination === 'Ultimate Titan Championship') return 'mma-legendary'
  }
  if (styleId === 'boxing') {
    if (destination === 'International Ring Alliance') return 'private-belt'
    if (destination === 'World Crown Boxing Council') return 'world-belt'
  }
  return undefined
}

function nextDestination(context: PrimeArcContext, circuit: PrimeCircuit): string {
  const stage = routeStage(context, circuit)
  if (stage === 'early') return circuit.continental
  if (stage === 'continental') return circuit.world
  return circuit.grail
}

function getPrimeStageKey(circuit: PrimeCircuit, stage: string): PrimeStageKey | undefined {
  if (stage === circuit.continental) return 'continental'
  if (stage === circuit.world) return 'world'
  if (stage === circuit.grail) return 'grail'
  return undefined
}

function isPrivateLeagueStage(circuit: PrimeCircuit, stage: string): boolean {
  const stageKey = getPrimeStageKey(circuit, stage)
  return stageKey !== undefined && circuit.privateStages.includes(stageKey)
}

function calculatePrimePurse(context: PrimeArcContext, circuit: PrimeCircuit, stage: string, season: number, seasonTarget: boolean, assumeProfessional = false): number {
  if (!isPrivateLeagueStage(circuit, stage) || (!context.isProfessional && !assumeProfessional)) return 0
  const notoriety = context.sportingNotoriety
  const winRate = getWinRate(context.record)
  const isGrail = stage === circuit.grail
  const isWorld = stage === circuit.world
  const isContinental = stage === circuit.continental
  let purse: number

  if (context.style.id === 'boxing') {
    const megaFight = season === 4 && isGrail && notoriety >= 90 && context.record.wins >= 20 && winRate >= 0.78
    if (megaFight) return 250_000_000
    purse = isGrail
        ? 2_500_000 + notoriety * 125_000
        : isWorld
          ? 500_000 + notoriety * 35_000
          : isContinental
            ? 80_000 + notoriety * 4_000
            : 25_000 + notoriety * 1_200
  } else if (context.style.id === 'mma') {
    purse = isGrail ? 350_000 + notoriety * 28_000 : isWorld ? 90_000 + notoriety * 8_000 : isContinental ? 25_000 + notoriety * 2_000 : 8_000 + notoriety * 500
  } else if (context.style.id === 'kickboxing') {
    purse = isGrail ? 120_000 + notoriety * 6_000 : isWorld ? 45_000 + notoriety * 2_500 : 12_000 + notoriety * 700
  } else if (context.style.id === 'muay-thai') {
    purse = isGrail ? 90_000 + notoriety * 4_000 : isWorld ? 30_000 + notoriety * 1_500 : 8_000 + notoriety * 500
  } else {
    purse = isGrail ? 60_000 + notoriety * 2_500 : isWorld ? 20_000 + notoriety * 1_000 : 6_000 + notoriety * 350
  }

  const activityMultiplier = seasonTarget ? 1 : 0.32
  const formMultiplier = winRate >= 0.8 ? 1.2 : winRate < 0.55 ? 0.65 : 1
  return Math.max(1500, Math.round(purse * activityMultiplier * formMultiplier / 500) * 500)
}

function createNarrativeEvent(season: number, narrative: PrimeNarrative): CareerEvent {
  return {
    id: narrative.id,
    year: 10 + season,
    category: narrative.id.includes('supplement') ? 'Santé' : narrative.id.includes('crypto') || narrative.id.includes('wealth') ? 'Finances' : 'Médias',
    title: narrative.title,
    prompt: narrative.prompt,
    timeCost: 3,
    choices: narrative.choices,
  }
}

function createPrimeCamp(season: number, context: PrimeArcContext): CareerEvent {
  const year = 2035 + season
  const elite = progressionTier(context) === 'elite'
  return {
    id: `prime-camp-${season}`,
    year: 10 + season,
    category: 'Sport',
    title: season % 2 === 0 ? `Préparation internationale · ${year}` : `Camp de haute performance · ${year}`,
    prompt: elite
      ? `🏋️ Ton statut attire des sparring-partners internationaux. Le staff veut éviter qu’un camp spectaculaire devienne un camp trop lourd.`
      : `🏋️ À ce niveau, chaque détail conditionne la prochaine victoire. Le staff doit choisir entre rattraper tes faiblesses et renforcer ton identité.`,
    timeCost: 3,
    choices: [
      { id: `prime-camp-${season}-identity`, text: `Renforcer mon arme principale en ${context.style.shortName}.`, result: 'Identité renforcée.', effects: { technique: 4, confidence: 2 }, resources: { money: -2500, fatigue: 8 }, tendencies: { specialization: 3, workEthic: 2 }, fightPreparation: 6 },
      { id: `prime-camp-${season}-complete`, text: 'Construire un camp complet autour de mes faiblesses.', result: 'Failles travaillées.', effects: { fightIq: 4, defense: 3, composure: 2 }, resources: { money: -4200, fatigue: 11 }, tendencies: { analysis: 3, professionalism: 3 }, fightPreparation: 8 },
      { id: `prime-camp-${season}-recovery`, text: 'Réduire le volume et investir dans la récupération.', result: 'Corps préservé.', effects: { discipline: 3, resilience: 2 }, resources: { money: -3200, fatigue: -9, health: 7 }, tendencies: { professionalism: 4 }, fightPreparation: 5 },
    ],
  }
}

function createMmaSwitchEvent(season: number, context: PrimeArcContext): CareerEvent {
  const coach = randomItem(coaches)
  return {
    id: `prime-mma-switch-${season}`,
    year: 10 + season,
    category: 'Sport',
    title: `${coach} propose un nouveau départ`,
    prompt: `🥋 Après un entraînement commun, le coach de MMA ${coach} estime que ton palmarès en ${context.style.shortName} peut accélérer ton adaptation. Il propose dix-huit mois de transition, sans garantir une place à l’Apex Fighting Championship.`,
    timeCost: 3,
    choices: [
      { id: 'prime-mma-switch-full', text: 'Quitter mon circuit et basculer entièrement vers le MMA.', result: 'Transition MMA.', effects: { fightIq: 5, defense: 4, notoriety: 6, technique: -3 }, resources: { money: -12000, fatigue: 13, reputation: 5 }, tendencies: { versatility: 6, risk: 4, professionalism: 2 }, opensMmaPath: true, newStyleId: 'mma', newPath: `Transition MMA avec ${coach}` },
      { id: 'prime-mma-switch-test', text: 'Faire un camp d’essai sans abandonner ma discipline.', result: 'Porte entrouverte.', effects: { fightIq: 4, defense: 2 }, resources: { money: -5500, fatigue: 9, reputation: 2 }, tendencies: { versatility: 4, analysis: 2 }, opensMmaPath: true, secondarySport: 'MMA' },
      { id: 'prime-mma-switch-refuse', text: `Viser le sommet en ${context.style.shortName}.`, result: 'Spécialisation maintenue.', effects: { technique: 4, discipline: 3, confidence: 2 }, resources: { reputation: 2 }, tendencies: { specialization: 5 } },
    ],
  }
}

function createAscensionEvent(season: number, context: PrimeArcContext, circuit: PrimeCircuit): CareerEvent {
  const tier = progressionTier(context)
  const winRate = getWinRate(context.record)
  const currentRouteStage = routeStage(context, circuit)
  const isEarlyLevel = currentRouteStage === 'early'
  const requiredRate = isEarlyLevel ? circuit.nationalWinRate : circuit.internationalWinRate
  const requiredWins = isEarlyLevel ? circuit.nationalWins : circuit.internationalWins
  const championDestination = getChampionLeagueUpgrade(context.style.id, context.careerLevel.id, context.honours)
  const championPromotion = championDestination !== null
  const eligible = championPromotion || (winRate >= requiredRate && context.record.wins >= requiredWins && getStylePerformanceRating(context.traits, context.style.id) >= (isEarlyLevel ? 64 : 72))
  const destination = championDestination ?? nextDestination(context, circuit)
  const privateDestination = isPrivateLeagueStage(circuit, destination)
  const support = privateDestination ? 0 : 8000 + season * 2500
  const projectedPurse = calculatePrimePurse(context, circuit, destination, season, true, privateDestination)
  const signingAmount = privateDestination
    ? Math.max(
        Math.round(circuit.basePurse * (tier === 'elite' ? 3.2 : eligible ? 1.8 : 0.7) / 500) * 500,
        Math.round(projectedPurse * 0.12 / 500) * 500,
      )
    : support
  const contractCurrency = getOrganizationCurrency(destination, getCountryContinent(context.background.country.id))
  const destinationKey = destination.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const destinationCareerLevelId = getDestinationCareerLevelId(context.style.id, destination)
  const destinationAlreadyOffered = context.choiceHistory.some((choiceId) => choiceId.startsWith(`prime-offer-${destinationKey}-`))

  if (currentRouteStage === 'grail' && !championPromotion) {
    const championTitles = ['Le champion doit choisir', 'Le prix du statut', 'La défense ou le spectacle', 'Le calendrier du roi', 'Le dernier mot du champion']
    const championPrompts = [
      `👑 ${circuit.grail} ne propose plus un nouveau contrat : tu es déjà au sommet. Une défense obligatoire protège la ceinture, tandis qu’un superfight peut rapporter beaucoup plus au prix d’un risque sportif réel.`,
      `📺 Les diffuseurs veulent transformer ton règne en événement mondial. Refuser protège ton corps, mais réduit immédiatement ta valeur commerciale.`,
      `🥊 Le challenger officiel attend. En parallèle, un rival plus célèbre propose un combat sans titre dont la rémunération dépasse largement la défense obligatoire.`,
      `📅 Ton équipe ne peut accepter qu’une seule grande date. La ceinture, l’argent et la récupération tirent désormais la carrière dans trois directions différentes.`,
      `🌍 À ce niveau, chaque décision modifie ton héritage : défendre, chercher le combat le plus riche ou préserver ton corps avant la fin de l’apogée.`,
    ]
    const championChoiceTexts = [
      ['Respecter le challenger obligatoire.', 'Signer le superfight proposé par la télévision.', 'Demander un report médical.'],
      ['Défendre rapidement avant la prochaine négociation.', 'Choisir le rival qui garantit la plus forte audience.', 'Refuser la date et perdre une partie des garanties.'],
      ['Prendre le combat officiel pour protéger la ceinture.', 'Affronter la star hors classement.', 'Organiser une saison sans combat majeur.'],
      ['Donner la priorité au classement sportif.', 'Donner la priorité au contrat le plus riche.', 'Donner la priorité à la récupération.'],
      ['Défendre une dernière fois pendant l’apogée.', 'Chercher le combat qui marquera l’époque.', 'Préserver le corps avant le prochain arc.'],
    ]
    const championChoices = championChoiceTexts[season % championChoiceTexts.length]
    const championPurse = calculatePrimePurse(context, circuit, circuit.grail, season, true)
    return {
      id: `prime-champion-status-${season}`,
      year: 10 + season,
      category: 'Finances',
      title: championTitles[season % championTitles.length],
      prompt: `${championPrompts[season % championPrompts.length]} La défense garantit ${formatInternationalMoney(championPurse, contractCurrency)}.`,
      timeCost: 3,
      choices: [
        { id: `prime-champion-defense-${season}`, text: championChoices[0], result: 'Ceinture défendue.', effects: { discipline: 4, confidence: 2 }, resources: { money: Math.round(championPurse * 0.2), fatigue: 10, reputation: 8 }, tendencies: { professionalism: 5, specialization: 3 }, newPath: circuit.grail, moneyCurrency: contractCurrency, fightPreparation: 4 },
        { id: `prime-champion-superfight-${season}`, text: championChoices[1], result: 'Méga-combat signé.', effects: { notoriety: 8, popularity: 6, discipline: -2 }, resources: { money: Math.round(championPurse * 0.45), fatigue: 16, health: -5, reputation: -4 }, tendencies: { risk: 6, media: 5 }, newPath: `${circuit.grail} · superfight mondial`, moneyCurrency: contractCurrency },
        { id: `prime-champion-rest-${season}`, text: championChoices[2], result: 'Date abandonnée.', effects: { composure: 4, athleticism: 2, notoriety: -5 }, resources: { money: -Math.round(championPurse * 0.04), fatigue: -16, health: 10, reputation: -7 }, tendencies: { professionalism: 2, discretion: 3 }, newPath: circuit.grail },
      ],
    }
  }

  if (destinationAlreadyOffered && !context.currentPath.toLowerCase().includes(destination.toLowerCase())) {
    const alternateTitles = ['Un autre chemin vers le classement', 'Le promoteur concurrent', 'Une place à gagner sur la route', 'Le tournoi de la dernière chance', 'Construire sans invitation']
    const alternatePrompts = [
      `🚪 ${destination} ne reviendra pas avec la même proposition. Un calendrier indépendant peut toutefois rendre ton classement impossible à ignorer.`,
      `🤝 Un promoteur concurrent veut profiter du refus envoyé à ${destination}. Son offre rapporte davantage, mais ne garantit aucun accès au titre.`,
      `📈 Ton manager a identifié trois adversaires classés capables de remplacer l’invitation perdue. Chacun exige un déplacement et une préparation différente.`,
      `🏟️ Un tournoi à élimination directe offre une route sportive vers ${destination}, avec trois combats rapprochés et aucune garantie financière en cas d’échec.`,
      `🧱 Sans invitation officielle, ta réputation doit désormais se construire combat après combat, au prix d’un calendrier plus long et plus coûteux.`,
    ]
    return {
      id: `prime-alternate-route-${destinationKey}-${season}`,
      year: 10 + season,
      category: 'Sport',
      title: alternateTitles[season % alternateTitles.length],
      prompt: alternatePrompts[season % alternatePrompts.length],
      timeCost: 3,
      choices: [
        { id: `prime-alternate-ranking-${destinationKey}-${season}`, text: 'Accumuler les victoires classantes jusqu’à devenir incontournable.', result: 'Route sportive.', effects: { discipline: 5, technique: 3, confidence: 2 }, resources: { money: -8000, fatigue: 8, reputation: 5 }, tendencies: { professionalism: 5, workEthic: 4 }, newPath: `Route indépendante vers ${destination}` },
        { id: `prime-alternate-superfight-${destinationKey}-${season}`, text: 'Affronter un rival connu hors du circuit officiel.', result: 'Route lucrative.', effects: { notoriety: 6, popularity: 5, discipline: -2 }, resources: { money: privateDestination ? Math.round(projectedPurse * 0.35) : support, fatigue: 14, health: -4, reputation: -5 }, tendencies: { risk: 5, media: 4 }, newPath: `Superfights hors ${destination}`, moneyCurrency: privateDestination ? contractCurrency : undefined },
        { id: `prime-alternate-wait-${destinationKey}-${season}`, text: 'Attendre qu’un changement de direction crée une nouvelle ouverture.', result: 'Saison perdue.', effects: { composure: 3, notoriety: -4, confidence: -2 }, resources: { money: -12000, fatigue: -5, morale: -6 }, tendencies: { discretion: 3 }, newPath: `En attente de ${destination}` },
      ],
    }
  }

  if (!eligible) {
    const developmentTitles = ['Le combat classant', 'Une saison de reconstruction', 'Le test à l’extérieur', 'Le tournoi des prétendants', 'La route fédérale']
    const developmentPrompts = [
      `📊 Pour avancer vers ${destination}, le classement impose désormais un adversaire situé juste devant toi. Le battre accélère la carrière ; le perdre éloigne la prochaine offre.`,
      `🧩 Ton équipe estime qu’une faiblesse précise empêche encore l’accès à ${destination}. La saison peut servir à la corriger, à la masquer ou à forcer immédiatement le passage.`,
      `✈️ Une victoire à l’extérieur donnerait davantage de poids au dossier pour ${destination}, mais le déplacement réduit le budget et les repères habituels.`,
      `🏟️ Un tournoi de prétendants offre plusieurs combats rapprochés. Le vainqueur devient prioritaire, tandis qu’une sortie précoce coûte une saison entière.`,
      `📋 La fédération propose un calendrier officiel vers ${destination}. Il protège le classement, mais limite les combats lucratifs organisés en parallèle.`,
    ]
    const developmentChoiceTexts = [
      ['Accepter immédiatement l’adversaire mieux classé.', 'Préparer une progression plus lente.', 'Chercher une affiche plus médiatique.'],
      ['Corriger la faiblesse pendant toute la saison.', 'Renforcer uniquement mon arme principale.', 'Forcer le prochain combat malgré cette limite.'],
      ['Faire tout le camp sur place.', 'Arriver seulement quelques jours avant.', 'Refuser le déplacement et rester sur le circuit local.'],
      ['Entrer dans le tournoi à élimination directe.', 'Demander un combat unique contre une tête de série.', 'Attendre la prochaine saison fédérale.'],
      ['Suivre entièrement le calendrier officiel.', 'Négocier quelques dates indépendantes.', 'Refuser les contraintes de la fédération.'],
    ]
    const developmentChoices = developmentChoiceTexts[season % developmentChoiceTexts.length]
    return {
      id: `prime-development-${season}`,
      year: 10 + season,
      category: 'Sport',
      title: developmentTitles[season % developmentTitles.length],
      prompt: developmentPrompts[season % developmentPrompts.length],
      timeCost: 3,
      choices: [
        { id: `prime-development-calendar-${season}`, text: developmentChoices[0], result: 'Progression structurée.', effects: { discipline: 4, technique: 2 }, resources: { money: circuit.professional ? 2500 : support / 2, morale: 3 }, tendencies: { professionalism: 4, workEthic: 3 }, newPath: `Progression vers ${destination}` },
        { id: `prime-development-ranked-${season}`, text: developmentChoices[1], result: 'Accélération tentée.', effects: { confidence: 4, notoriety: 3 }, resources: { fatigue: 5, reputation: 2 }, tendencies: { risk: 5 } },
        { id: `prime-development-showcase-${season}`, text: developmentChoices[2], result: 'Visibilité entretenue.', effects: { popularity: 6, notoriety: 4, discipline: -1 }, resources: { money: 4000 + context.mediaNotoriety * 120, reputation: 1 }, tendencies: { media: 4 } },
      ],
    }
  }

  return {
    id: `prime-offer-${season}`,
    year: 10 + season,
    category: privateDestination ? 'Finances' : 'Sport',
    title: championPromotion ? `${destination} contacte le champion` : `${destination} ouvre ses portes`,
    prompt: championPromotion
      ? `🏆 Ta ceinture a changé ton statut. ${destination}, l’organisation située au-dessus de ta ligue actuelle, te propose ${formatInternationalMoney(signingAmount, contractCurrency)} pour rejoindre son effectif et repartir à la conquête d’un nouveau classement.`
      : privateDestination
      ? `📄 Tes résultats permettent enfin de négocier avec ${destination}. L’offre garantit ${formatInternationalMoney(signingAmount, contractCurrency)}, mais une clause d’exclusivité limite tes autres opportunités pendant deux ans.`
      : `🌍 Tes podiums et ton classement convainquent la fédération de financer une saison vers ${destination}. La bourse de ${Math.round(signingAmount).toLocaleString('fr-FR')} € impose un calendrier strict et une sélection interne.`,
    timeCost: 3,
    choices: [
      { id: `prime-offer-${destinationKey}-glory-${season}`, text: `Signer et viser directement ${destination}.`, result: privateDestination ? 'Passage professionnel.' : 'Échelon supérieur.', effects: { notoriety: 7, confidence: 3, discipline: 2 }, resources: { money: signingAmount, reputation: 7, fatigue: 5 }, tendencies: { professionalism: 4, specialization: 2 }, newPath: destination, newCareerLevelId: destinationCareerLevelId, moneyCurrency: privateDestination ? contractCurrency : undefined, startsProfessionalCareer: privateDestination, activatesContract: privateDestination },
      { id: `prime-offer-${destinationKey}-money-${season}`, text: 'Prendre plutôt un combat lucratif sans titre.', result: privateDestination ? 'Contrat professionnel.' : 'Argent privilégié.', effects: { popularity: 4, confidence: 2, notoriety: 2 }, resources: { money: Math.round(signingAmount * 1.65), reputation: -4, fatigue: 8 }, tendencies: { risk: 3, media: 3 }, newPath: privateDestination ? `${destination} · superfights` : 'Superfights internationaux', newCareerLevelId: destinationCareerLevelId, moneyCurrency: privateDestination ? contractCurrency : undefined, startsProfessionalCareer: privateDestination, activatesContract: privateDestination },
      { id: `prime-offer-${destinationKey}-control-${season}`, text: 'Payer un avocat et négocier une sortie possible.', result: privateDestination ? 'Contrat professionnel.' : 'Liberté négociée.', effects: { fightIq: 3, composure: 3, notoriety: 4 }, resources: { money: Math.round(signingAmount * 0.65) - 3500, reputation: 5 }, tendencies: { analysis: 3, professionalism: 4 }, newPath: `${destination} · contrat maîtrisé`, newCareerLevelId: destinationCareerLevelId, moneyCurrency: privateDestination ? contractCurrency : undefined, startsProfessionalCareer: privateDestination, activatesContract: privateDestination },
      { id: `prime-offer-${destinationKey}-refuse-${season}`, text: 'Refuser cette organisation et attendre une autre voie.', result: 'Organisation écartée.', effects: { discipline: 2, confidence: -2, notoriety: -3 }, resources: { reputation: -7 }, tendencies: { risk: 3, specialization: 2 }, newPath: `${context.currentPath} · indépendant` },
    ],
  }
}

function createPrimeFight(season: number, context: PrimeArcContext, circuit: PrimeCircuit, seasonTarget = true): CareerEvent {
  const tier = progressionTier(context)
  const currentLevel = context.careerLevel.title
  const currentRouteStage = routeStage(context, circuit)
  const currentStage = currentRouteStage === 'grail'
    ? circuit.grail
    : currentRouteStage === 'world'
      ? circuit.world
      : currentRouteStage === 'continental'
        ? circuit.continental
        : currentLevel
  const nextStage = nextDestination(context, circuit)
  const stage = currentRouteStage === 'early' && seasonTarget && tier !== 'fragile' ? nextStage : currentStage
  const payoutCurrency = getOrganizationCurrency(stage, getCountryContinent(context.background.country.id))
  const opponent = randomItem(opponents)
  const purse = calculatePrimePurse(context, circuit, stage, season, seasonTarget)
  const opponentRating = Math.min(91, 66 + season * 3 + (stage === circuit.grail ? 7 : stage === circuit.world ? 4 : 0))
  const prizeMoney = seasonTarget && stage === circuit.grail && isPrivateLeagueStage(circuit, stage)
    ? context.style.id === 'boxing' ? 5_000_000 : context.style.id === 'mma' ? 1_000_000 : context.style.id === 'kickboxing' ? 250_000 : context.style.id === 'muay-thai' ? 150_000 : 100_000
    : undefined
  const majorFight = seasonTarget && (stage === circuit.world || stage === circuit.grail || /ceinture|championnat du monde|mondial|jeux|grand slam|masters/i.test(stage))
  const strikingBackground = ['boxing', 'muay-thai', 'kickboxing', 'taekwondo'].includes(context.background.style.id)
  const strikingBonus = strikingBackground
    ? getMmaStrikingAdvantage(context.background.style.id, context.secondarySports, context.style.id)
    : 0
  const groundBonus = getMmaGroundAdvantage(
    context.background.style.id,
    context.secondarySports,
    context.style.id,
  )

  const standardChoices: CareerChoice[] = [
    { id: `prime-fight-${season}-patient`, text: 'Construire le combat sans forcer le moment décisif.', result: 'Combat disputé.', effects: { fightIq: 3, defense: 2 }, resources: { money: purse, fatigue: 14, health: -2, reputation: 4 }, tendencies: { analysis: 2, professionalism: 2 }, fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['fightIq', 'defense', 'composure'], volatility: 0.04, prizeChance: prizeMoney ? 0.22 : undefined, prizeMoney } },
    { id: `prime-fight-${season}-war`, text: 'Imposer une guerre pour marquer les esprits.', result: 'Combat intense.', effects: { athleticism: 3, confidence: 3, defense: -1 }, resources: { money: purse, fatigue: 20, health: -5, reputation: 6 }, tendencies: { toughness: 3, risk: 3, media: 2 }, fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 1, focus: ['athleticism', 'resilience', 'confidence'], volatility: 0.08, prizeChance: prizeMoney ? 0.28 : undefined, prizeMoney } },
    { id: `prime-fight-${season}-mastery`, text: 'Chercher une victoire technique incontestable.', result: 'Démonstration visée.', effects: { technique: 4, discipline: 2 }, resources: { money: purse, fatigue: 16, health: -2, reputation: 5 }, tendencies: { specialization: 3, professionalism: 2 }, fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 2, focus: ['technique', 'discipline', 'fightIq'], volatility: 0.05, prizeChance: prizeMoney ? 0.25 : undefined, prizeMoney } },
  ]

  let livePrompt = `🥊 Le combat entre dans son moment décisif. ${opponent} ralentit, mais reste dangereux sur chaque erreur.`
  let liveChoices: CareerChoice[]

  if (context.style.id === 'mma') {
    livePrompt = `🥊 Troisième round. ${opponent} est ouvert au visage et recule, mais conserve assez de lucidité pour contrer ou défendre une amenée au sol.`
    liveChoices = [
      { id: `prime-live-${season}-ko`, text: 'Le terminer par un KO spectaculaire.', result: 'Accélération lancée.', resources: { money: purse, fatigue: 21, health: -5 }, tendencies: { risk: 4, media: 3 }, winEffects: { notoriety: 9, popularity: 7, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -4 }, lossResources: { health: -7, reputation: -3 }, winResult: 'ko spectaculaire !', lossResult: 'contré dans l’échange.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 2, focus: ['athleticism', 'technique', 'confidence'], bonus: strikingBonus, volatility: 0.1, prizeChance: prizeMoney ? 0.32 : undefined, prizeMoney } },
      { id: `prime-live-${season}-submission`, text: 'Miser sur le sol pour le soumettre.', result: 'Transition au sol.', resources: { money: purse, fatigue: 18, health: -3 }, tendencies: { analysis: 2, versatility: 3 }, winEffects: { grappling: 3, fightIq: 2, notoriety: 6 }, winResources: { reputation: 7 }, lossEffects: { confidence: -2 }, lossResources: { fatigue: 5 }, winResult: 'soumission !', lossResult: 'position renversée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['grappling', 'fightIq', 'technique'], bonus: groundBonus, volatility: 0.06, prizeChance: prizeMoney ? 0.27 : undefined, prizeMoney } },
      { id: `prime-live-${season}-safe`, text: 'Jouer safe : un contre reste possible.', result: 'Gestion tactique.', resources: { money: purse, fatigue: 14, health: -2 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { fightIq: 2, composure: 2, notoriety: 3 }, winResources: { reputation: 5 }, lossEffects: { confidence: -1 }, winResult: 'victoire maîtrisée.', lossResult: 'décision perdue.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'fightIq'], volatility: 0.03, prizeChance: prizeMoney ? 0.18 : undefined, prizeMoney } },
    ]
  } else if (context.style.id === 'boxing' || context.style.id === 'muay-thai' || context.style.id === 'kickboxing') {
    livePrompt = `🥊 La dernière reprise commence. ${opponent} est marqué et sa garde s’ouvre, mais sa puissance peut encore retourner le combat.`
    liveChoices = [
      { id: `prime-live-${season}-ko`, text: 'Chercher le KO devant tout le public.', result: 'Assaut final.', resources: { money: purse, fatigue: 21, health: -6 }, tendencies: { risk: 4, media: 3 }, winEffects: { notoriety: 9, popularity: 7, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -4 }, lossResources: { health: -7 }, winResult: 'ko spectaculaire !', lossResult: 'surpris en avançant.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 2, focus: ['athleticism', 'technique', 'confidence'], bonus: strikingBonus, volatility: 0.1, prizeChance: prizeMoney ? 0.32 : undefined, prizeMoney } },
      { id: `prime-live-${season}-breakdown`, text: 'Continuer à casser son rythme et son corps.', result: 'Pression méthodique.', resources: { money: purse, fatigue: 17, health: -3 }, tendencies: { specialization: 3, toughness: 2 }, winEffects: { technique: 2, fightIq: 2, notoriety: 5 }, winResources: { reputation: 6 }, winResult: 'arrêt de l’arbitre !', lossResult: 'retour adverse.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['technique', 'resilience', 'fightIq'], volatility: 0.05, prizeChance: prizeMoney ? 0.25 : undefined, prizeMoney } },
      { id: `prime-live-${season}-safe`, text: 'Garder la distance et sécuriser la décision.', result: 'Avantage protégé.', resources: { money: purse, fatigue: 13, health: -2 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 3 }, winResources: { reputation: 4 }, winResult: 'victoire aux points.', lossResult: 'décision renversée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'fightIq'], volatility: 0.03, prizeChance: prizeMoney ? 0.18 : undefined, prizeMoney } },
    ]
  } else if (context.style.id === 'bjj') {
    livePrompt = `🥋 À une minute de la fin, ${opponent} protège son bras mais laisse brièvement son dos accessible. Tu mènes de peu aux points.`
    liveChoices = [
      { id: `prime-live-${season}-submission`, text: 'Abandonner la position pour chercher la soumission.', result: 'Soumission engagée.', resources: { money: purse, fatigue: 18 }, tendencies: { risk: 4, specialization: 3 }, winEffects: { grappling: 4, notoriety: 7, confidence: 2 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, winResult: 'soumission !', lossResult: 'position perdue.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 1, focus: ['grappling', 'technique', 'fightIq'], bonus: groundBonus, volatility: 0.08, prizeChance: prizeMoney ? 0.3 : undefined, prizeMoney } },
      { id: `prime-live-${season}-position`, text: 'Prendre le dos et consolider les points.', result: 'Contrôle recherché.', resources: { money: purse, fatigue: 15 }, tendencies: { analysis: 3, professionalism: 2 }, winEffects: { grappling: 2, fightIq: 2, notoriety: 4 }, winResult: 'victoire technique.', lossResult: 'avantage perdu.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['grappling', 'fightIq', 'discipline'], bonus: groundBonus, volatility: 0.04, prizeChance: prizeMoney ? 0.22 : undefined, prizeMoney } },
      { id: `prime-live-${season}-safe`, text: 'Fermer les espaces et protéger le score.', result: 'Score protégé.', resources: { money: purse, fatigue: 12 }, tendencies: { professionalism: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 2 }, winResult: 'victoire aux points.', lossResult: 'pénalité décisive.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'grappling'], volatility: 0.03, prizeChance: prizeMoney ? 0.16 : undefined, prizeMoney } },
    ]
  } else if (context.style.id === 'judo' || context.style.id === 'wrestling') {
    const judo = context.style.id === 'judo'
    livePrompt = `🏟️ La finale entre dans sa dernière minute. ${opponent} respire difficilement et te laisse l’initiative, mais une attaque ratée peut décider du titre.`
    liveChoices = [
      { id: `prime-live-${season}-throw`, text: judo ? 'Tenter la projection pour ippon.' : 'Tenter une projection de grande amplitude.', result: 'Attaque totale.', resources: { fatigue: 19, health: -3 }, tendencies: { risk: 4, toughness: 2 }, winEffects: { athleticism: 3, notoriety: 7, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, winResult: judo ? 'ippon !' : 'projection décisive !', lossResult: 'attaque contrée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 1, focus: ['athleticism', 'technique', 'confidence'], volatility: 0.08 } },
      { id: `prime-live-${season}-ground`, text: judo ? 'L’amener au sol et chercher l’immobilisation.' : 'L’amener au sol et chercher le tombé.', result: 'Contrôle au sol.', resources: { fatigue: 16 }, tendencies: { analysis: 2, specialization: 3 }, winEffects: { grappling: 3, fightIq: 2, notoriety: 5 }, winResources: { reputation: 7 }, winResult: judo ? 'immobilisation !' : 'tombé !', lossResult: 'contrôle échappé.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['grappling', 'fightIq', 'technique'], bonus: groundBonus, volatility: 0.05 } },
      { id: `prime-live-${season}-safe`, text: 'Rester compact et attendre son erreur.', result: 'Patience tactique.', resources: { fatigue: 12 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 3 }, winResult: 'titre remporté !', lossResult: 'pénalité fatale.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'fightIq'], volatility: 0.03 } },
    ]
  } else {
    livePrompt = `🏟️ Dernière reprise. Tu possèdes un point d’avance sur ${opponent}, qui avance désormais sans calculer.`
    liveChoices = [
      { id: `prime-live-${season}-spectacular`, text: 'Tenter le coup de pied spectaculaire qui peut tout finir.', result: 'Coup décisif tenté.', resources: { fatigue: 18, health: -3 }, tendencies: { risk: 4, media: 2 }, winEffects: { athleticism: 3, notoriety: 8, popularity: 5 }, winResources: { reputation: 7 }, lossEffects: { confidence: -3 }, winResult: 'fin spectaculaire !', lossResult: 'attaque sanctionnée.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating + 2, focus: ['athleticism', 'technique', 'confidence'], bonus: strikingBonus, volatility: 0.09 } },
      { id: `prime-live-${season}-score`, text: 'Continuer à marquer au corps avec précision.', result: 'Score construit.', resources: { fatigue: 15 }, tendencies: { specialization: 3, analysis: 2 }, winEffects: { technique: 2, fightIq: 2, notoriety: 4 }, winResult: 'victoire nette !', lossResult: 'score renversé.', fight: { opponent: `${opponent} · ${stage}`, opponentRating, focus: ['technique', 'fightIq', 'discipline'], volatility: 0.04 } },
      { id: `prime-live-${season}-safe`, text: 'Gérer la distance et protéger le point d’avance.', result: 'Avantage défendu.', resources: { fatigue: 11 }, tendencies: { professionalism: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 2 }, winResult: 'titre remporté !', lossResult: 'égalisation tardive.', fight: { opponent: `${opponent} · ${stage}`, opponentRating: opponentRating - 1, focus: ['defense', 'composure', 'fightIq'], volatility: 0.03 } },
    ]
  }

  const importantTitle = stage === circuit.grail
    ? stage === 'Finale des Jeux' ? 'Finale des Jeux' : `Combat pour la ceinture · ${stage}`
    : stage === circuit.world ? `Championnat du monde · ${stage}` : `${stage} — combat majeur`

  return {
    id: `prime-fight-${season}`,
    year: 10 + season,
    category: 'Sport',
    title: importantTitle,
    prompt: `${purse > 0 ? `La bourse garantie atteint ${formatInternationalMoney(purse, payoutCurrency)}. ` : ''}${majorFight ? livePrompt : `🥊 ${opponent} représente l’échelon ${stage}. Cette victoire pèserait davantage que plusieurs succès ordinaires dans le classement et les prochaines négociations.`}`,
    timeCost: 3,
    choices: (majorFight ? liveChoices : standardChoices).map((choice) => ({
      ...choice,
      moneyCurrency: purse > 0 || prizeMoney ? payoutCurrency : undefined,
    })),
  }
}

export function buildPrimeCareerArc(context: PrimeArcContext): CareerEvent[] {
  const baseCircuit = primeCircuits[context.style.id] ?? primeCircuits.mma
  const locale = getCompetitionLocaleForLocation(
    context.background.residenceCountryId ?? context.background.country.id,
    context.background.residenceCountryName ?? context.background.country.title,
    context.style,
  )
  const circuit: PrimeCircuit = {
    ...baseCircuit,
    continental: context.isProfessional ? locale.continentalPromotion : locale.continentalChampionship,
  }
  const excluded = new Set(context.excludedEventIds ?? [])
  const candidates = primeNarratives.filter((narrative) =>
    (narrative.minimumNotoriety ?? 0) <= context.traits.notoriety
    && !excluded.has(narrative.id),
  )
  const narrativeSequence = shuffled(candidates).slice(0, 5)
  const events: CareerEvent[] = []
  const excludedNarrativeKeys = context.excludedNarrativeKeys ?? []
  const narrativeMemory = new Set(excludedNarrativeKeys)
  const specialCampSeason = random() < 0.65 ? Math.floor(random() * 5) : -1
  const narrativeSeasons = new Set([0, 2, 4])
  const ascensionSeasons = new Set([1, 3, 4])
  const complementaryMmaCamp = context.style.id === 'mma'
    && !context.choiceHistory.some((choiceId) => choiceId.startsWith('mma-cross-'))
    ? createMmaComplementaryStyleCamp(context.combatArchetypeId, 1)
    : null
  const streetReturnEligible = isStreetFightBackground(context.background)
    && context.isProfessional
    && !context.choiceHistory.some((choiceId) => choiceId.startsWith('street-return-'))
    && !excluded.has('street-return-offer')

  for (let season = 0; season < 5; season += 1) {
    const narrative = narrativeSequence[season] ?? primeNarratives[season % primeNarratives.length]
    const wealthNarrative = season === 2 && canOfferInvestment(context.money)
      ? createPrimeWealthNarrative(context, 'investment')
      : season === 4 && canOfferLuxury(context.money)
        ? createPrimeWealthNarrative(context, 'lifestyle')
        : null
    const selectedNarrative = wealthNarrative && !excluded.has(wealthNarrative.id) ? wealthNarrative : narrative
    const establishedNonMmaPath = context.record.wins >= 7
      || (context.honours?.length ?? 0) > 0
      || getStylePerformanceRating(context.traits, context.style.id) >= 68
    const mmaSwitchEligible = (season === 1 || season === 3)
      && context.style.id !== 'mma'
      && (context.mmaPathUnlocked || context.secondarySports.length > 0 || context.traits.fightIq >= 70 || establishedNonMmaPath)
    const reigningChampion = isReigningChampion(context.careerLevel.id, context.honours)
    const fightCount = getAnnualFightCount(context.style.id, 'prime', {
      age: 25 + season,
      highLevel: isHighLevelFightSchedule(context.careerLevel.id, context.honours),
      reigningChampion,
    })
    const fights = Array.from({ length: fightCount }, (_, fightIndex) => {
      const seasonTarget = fightIndex === fightCount - 1
      const fight = diversifyFightEvent(
        createPrimeFight(season, context, circuit, seasonTarget),
        context.style.id,
        season * fightCount + fightIndex,
        seasonTarget,
      )
      const fightNumber = fightIndex + 1
      const scheduledFight = {
        ...fight,
        id: `prime-fight-${season}-${fightNumber}`,
        eventType: 'fight' as const,
        competitionName: fight.competitionName ?? fight.title,
        title: `${fight.title} · ${getFightMonth(fightIndex, fightCount)}`,
        timeCost: getFightTimeCost(fightCount, 'prime'),
        choices: fight.choices.map((choice) => ({ ...choice, id: `${choice.id}-${fightNumber}` })),
      }
      return expandMajorFightRounds(scheduledFight, context.style.id, context.isProfessional)
    }).flat()
    if (narrativeSeasons.has(season)) events.push(createNarrativeEvent(season, selectedNarrative))
    if (season === 2 && streetReturnEligible) events.push(createStreetReturnOffer(context))
    if (complementaryMmaCamp?.year === season && !excluded.has(complementaryMmaCamp.id)) events.push(complementaryMmaCamp)
    if (season === specialCampSeason) events.push(diversifyCampEvent(createPrimeCamp(season, context), 7 + season))
    if (mmaSwitchEligible) events.push(createMmaSwitchEvent(season, context))
    else if (ascensionSeasons.has(season)) events.push(createAscensionEvent(season, context, circuit))
    events.push(...addBreathersBeforeFightGroups(fights, context.style.id, 'prime', 10 + season, season * 8, {
      money: context.money,
      notoriety: Math.max(context.sportingNotoriety, context.mediaNotoriety),
      isProfessional: context.isProfessional,
      isChampion: reigningChampion,
    }, narrativeMemory))
  }

  return dedupeCareerEvents(events, excludedNarrativeKeys)
}
