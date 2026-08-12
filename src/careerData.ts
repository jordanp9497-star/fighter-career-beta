import type { TraitEffects, TraitKey } from './gameData'

export type CareerCategory = 'Sport' | 'Finances' | 'Famille' | 'Personnel' | 'Médias' | 'Santé'
export type ResourceKey = 'money' | 'health' | 'fatigue' | 'morale' | 'family' | 'reputation'
export type TendencyKey =
  | 'workEthic'
  | 'analysis'
  | 'risk'
  | 'familyFirst'
  | 'media'
  | 'discretion'
  | 'toughness'
  | 'specialization'
  | 'versatility'
  | 'professionalism'
  | 'infamy'

export type ResourceEffects = Partial<Record<ResourceKey, number>>
export type TendencyEffects = Partial<Record<TendencyKey, number>>
export type CombatApproach = 'power' | 'pressure' | 'mobility' | 'counter' | 'scoring' | 'technical' | 'grappling' | 'control' | 'balanced'

export interface FightSetup {
  opponent: string
  opponentRating: number
  focus: TraitKey[]
  bonus?: number
  volatility?: number
  prizeChance?: number
  prizeMoney?: number
  forcedOutcome?: boolean
}

export interface EarlyFightFinish {
  chance: number
  fight: FightSetup
  result: string
  effects?: TraitEffects
  resources?: ResourceEffects
  tendencies?: TendencyEffects
}

export interface CareerChoice {
  id: string
  text: string
  result: string
  effects?: TraitEffects
  resources?: ResourceEffects
  tendencies?: TendencyEffects
  fight?: FightSetup
  secondarySport?: string
  opensMmaPath?: boolean
  newStyleId?: string
  newPath?: string
  newCareerLevelId?: string
  startsProfessionalCareer?: boolean
  activatesContract?: boolean
  contractBreachRisk?: {
    chance: number
    reputationPenalty: number
    result: string
    newPath: string
  }
  fightPreparation?: number
  winEffects?: TraitEffects
  lossEffects?: TraitEffects
  winResources?: ResourceEffects
  lossResources?: ResourceEffects
  winResult?: string
  lossResult?: string
  moneyCurrency?: 'EUR' | 'USD'
  earlyFinish?: EarlyFightFinish
  combatApproach?: CombatApproach
  combatArchetypeId?: string
  declinesFight?: boolean
  challengeFight?: {
    leagueId: string
    fighterId: string
    fighterName: string
    leagueName: string
    leagueShortName: string
    opponentRating: number
    titleFight: boolean
  }
  relocation?: {
    countryId: string
    countryName: string
    city: string
  }
}

export type CareerEventType = 'narrative' | 'fight' | 'fight-round'

export interface CareerEvent {
  id: string
  narrativeKey?: string
  year: number
  category: CareerCategory
  title: string
  prompt: string
  timeCost: number
  choices: CareerChoice[]
  winChoices?: CareerChoice[]
  lossChoices?: CareerChoice[]
  eventType?: CareerEventType
  competitionName?: string
  fightSequence?: { id: string; round: number; totalRounds: number }
  excludedOpponentIds?: string[]
  excludedOpponentNames?: string[]
}

function narrativeSignature(event: CareerEvent): string {
  return `${event.title} ${event.prompt}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\d[\d\s.,]*[€$]?/g, '#')
    .replace(/[^a-z#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function getCareerEventNarrativeKey(event: CareerEvent): string {
  return event.narrativeKey ?? narrativeSignature(event)
}

export function dedupeCareerEvents(
  events: CareerEvent[],
  excludedNarrativeKeys: Iterable<string> = [],
): CareerEvent[] {
  const seenNarratives = new Set(excludedNarrativeKeys)
  return events.filter((event) => {
    const isFight = event.eventType === 'fight'
      || event.eventType === 'fight-round'
      || event.choices.some((choice) => Boolean(choice.fight || choice.earlyFinish))
    if (isFight) return true
    const signature = getCareerEventNarrativeKey(event)
    if (seenNarratives.has(signature)) return false
    seenNarratives.add(signature)
    return true
  })
}

export const careerEvents: CareerEvent[] = [
  {
    id: 'impossible-schedule',
    year: 1,
    category: 'Finances',
    title: 'Un emploi du temps impossible',
    prompt: 'Le club propose quatre entraînements par semaine, mais les cours et ton petit travail du week-end occupent déjà presque tout ton temps.',
    timeCost: 1,
    choices: [
      {
        id: 'reduce-work',
        text: 'Je réduis mes heures de travail.',
        result: 'Tu arrives plus frais à la salle, mais chaque dépense devient une décision importante.',
        effects: { discipline: 2, technique: 1 },
        resources: { money: -90, fatigue: -5, family: -2 },
        tendencies: { workEthic: 1, professionalism: 1 },
      },
      {
        id: 'keep-work',
        text: 'Je conserve mon travail et je m’entraîne quand je peux.',
        result: 'Tes journées deviennent longues. Tu apprends à avancer sans disposer des conditions idéales.',
        effects: { resilience: 2, discipline: 1 },
        resources: { money: 130, fatigue: 8, morale: -2 },
        tendencies: { toughness: 1, familyFirst: 1 },
      },
      {
        id: 'leave-school',
        text: 'Je mets les études de côté pour le sport.',
        result: 'Pour la première fois, tu traites ton rêve comme un projet professionnel. Ta famille mesure le risque.',
        effects: { technique: 2, athleticism: 1, confidence: 2, discipline: -1 },
        resources: { money: -60, family: -7, reputation: 1 },
        tendencies: { risk: 1, specialization: 1 },
      },
    ],
  },
  {
    id: 'studies-or-sport',
    year: 1,
    category: 'Personnel',
    title: 'Les études ou le sport',
    prompt: 'Les entraînements et les déplacements commencent à empiéter sur les cours. Tes résultats scolaires baissent et ta famille demande un choix plus clair.',
    timeCost: 1,
    choices: [
      {
        id: 'keep-both',
        text: 'Continuer les études tout en maintenant les entraînements.',
        result: 'Tu refuses de sacrifier immédiatement une partie de ton avenir. Les journées deviennent plus longues et chaque heure doit être organisée.',
        effects: { discipline: 2, composure: 1 },
        resources: { fatigue: 7, family: 4, morale: -1 },
        tendencies: { professionalism: 1, workEthic: 2 },
      },
      {
        id: 'sport-first',
        text: 'Me concentrer pleinement sur le sport.',
        result: 'Tu assumes que le combat n’est plus une activité parmi les autres. Cette décision crée autant d’espoir que d’inquiétude.',
        effects: { technique: 2, athleticism: 1, confidence: 2 },
        resources: { family: -5, morale: 2, reputation: 1 },
        tendencies: { specialization: 2, risk: 1 },
      },
      {
        id: 'adapted-schooling',
        text: 'Chercher un cursus aménagé ou à distance.',
        result: 'Tu construis une solution moins simple, mais capable de préserver plusieurs chemins à la fois.',
        effects: { fightIq: 2, discipline: 1, composure: 1 },
        resources: { fatigue: 3, family: 2 },
        tendencies: { analysis: 1, professionalism: 1, versatility: 1 },
      },
    ],
  },
  {
    id: 'first-competition',
    year: 1,
    category: 'Sport',
    title: 'La première compétition',
    prompt: 'Le club veut t’inscrire à une compétition amateur dans ta discipline. Tu ne te sens pas totalement prêt.',
    timeCost: 2,
    choices: [
      {
        id: 'accept-now',
        text: 'J’accepte. C’est en combattant qu’on apprend.',
        result: 'Ton nom apparaît sur une feuille de match pour la première fois. Le rêve devient concret.',
        effects: { confidence: 2, resilience: 1 },
        resources: { fatigue: 5, reputation: 2, morale: 4 },
        tendencies: { risk: 1 },
      },
      {
        id: 'full-camp',
        text: 'J’accepte seulement avec un camp complet.',
        result: 'Le combat attendra quelques semaines, mais chaque séance possède désormais un objectif précis.',
        effects: { discipline: 2, technique: 2, fightIq: 1 },
        resources: { money: -100, fatigue: 4, reputation: 1 },
        tendencies: { professionalism: 1, analysis: 1 },
      },
      {
        id: 'wait',
        text: 'Je préfère attendre quelques mois.',
        result: 'Tu refuses de confondre courage et précipitation. Certains comprennent, d’autres doutent.',
        effects: { technique: 2, defense: 1, confidence: -1 },
        resources: { health: 2, reputation: -1 },
        tendencies: { analysis: 1, specialization: 1 },
      },
    ],
  },
  {
    id: 'family-eve',
    year: 1,
    category: 'Famille',
    title: 'La veille du combat',
    prompt: 'Ta famille organise un événement important la veille de ta compétition. Elle compte réellement sur ta présence.',
    timeCost: 1,
    choices: [
      {
        id: 'stay-family',
        text: 'Rester avec la famille jusqu’à la fin.',
        result: 'Tu rentres tard, mais tu n’oublies pas ceux qui te soutenaient avant les combats.',
        effects: { resilience: 1 },
        resources: { family: 8, morale: 4, fatigue: 6 },
        tendencies: { familyFirst: 2 },
      },
      {
        id: 'brief-visit',
        text: 'Passer brièvement puis rentrer me reposer.',
        result: 'Tu trouves un compromis imparfait, mais personne ne peut dire que tu n’as pas essayé.',
        effects: { composure: 2, discipline: 1 },
        resources: { family: 3, fatigue: 1 },
        tendencies: { professionalism: 1, familyFirst: 1 },
      },
      {
        id: 'refuse',
        text: 'Refuser complètement pour protéger ma préparation.',
        result: 'Ta préparation reste intacte. Le silence au téléphone rappelle toutefois le prix de cette décision.',
        effects: { discipline: 3, confidence: 1 },
        resources: { family: -8, morale: -2, fatigue: -3 },
        tendencies: { professionalism: 2, specialization: 1 },
      },
    ],
  },
  {
    id: 'under-pressure',
    year: 1,
    category: 'Sport',
    title: 'Sous la pression',
    prompt: 'Pendant ton premier combat, l’adversaire impose un rythme que tu n’avais jamais connu. La salle devient soudain très petite.',
    timeCost: 1,
    choices: [
      {
        id: 'follow-plan',
        text: 'Respecter strictement le plan préparé.',
        result: 'Tu t’accroches aux consignes entendues pendant le camp et refuses de combattre sous le coup de la panique.',
        effects: { fightIq: 2, discipline: 1 },
        resources: { fatigue: 12 },
        tendencies: { analysis: 1, professionalism: 1 },
        fight: { opponent: 'Premier adversaire amateur', opponentRating: 52, focus: ['fightIq', 'discipline', 'technique'] },
      },
      {
        id: 'accelerate',
        text: 'Accélérer et chercher à terminer rapidement.',
        result: 'Tu réponds à la pression par la violence du rythme. Le combat peut basculer dans les deux directions.',
        effects: { athleticism: 2, confidence: 2, defense: -1 },
        resources: { fatigue: 18 },
        tendencies: { risk: 2 },
        fight: { opponent: 'Premier adversaire amateur', opponentRating: 52, focus: ['athleticism', 'confidence', 'resilience'], bonus: 1, volatility: 0.12 },
      },
      {
        id: 'observe',
        text: 'Observer et accepter de perdre le début du combat.',
        result: 'Tu cèdes du terrain pour comprendre le rythme adverse et chercher le moment juste.',
        effects: { fightIq: 3, composure: 2 },
        resources: { fatigue: 10 },
        tendencies: { analysis: 2 },
        fight: { opponent: 'Premier adversaire amateur', opponentRating: 53, focus: ['fightIq', 'composure', 'defense'], bonus: -1 },
      },
    ],
  },
  {
    id: 'after-result',
    year: 1,
    category: 'Personnel',
    title: 'Après le résultat',
    prompt: 'Le combat est terminé. Ton entourage, le club et quelques spectateurs attendent maintenant de voir comment tu vas réagir.',
    timeCost: 2,
    choices: [],
    winChoices: [
      {
        id: 'humble-win',
        text: 'Remercier le club et rester humble.',
        result: 'La victoire ne change pas ton comportement. Le club remarque cette maturité.',
        effects: { discipline: 2, popularity: 1 },
        resources: { family: 2, reputation: 3, morale: 4, fatigue: -8 },
        tendencies: { professionalism: 1, discretion: 1 },
      },
      {
        id: 'callout-win',
        text: 'Provoquer déjà le prochain adversaire.',
        result: 'La vidéo de ta déclaration circule davantage que certains passages du combat.',
        effects: { confidence: 3, popularity: 4, composure: -1 },
        resources: { reputation: 2, morale: 3 },
        tendencies: { media: 2, risk: 1 },
      },
      {
        id: 'admit-errors-win',
        text: 'Reconnaître publiquement mes erreurs.',
        result: 'Tu transformes ta première victoire en leçon plutôt qu’en preuve définitive de ton talent.',
        effects: { fightIq: 3, confidence: -1 },
        resources: { reputation: 2, fatigue: -6 },
        tendencies: { analysis: 2, discretion: 1 },
      },
    ],
    lossChoices: [
      {
        id: 'train-loss',
        text: 'Retourner immédiatement à l’entraînement.',
        result: 'Tu utilises la honte comme carburant, sans laisser à ton corps le temps de comprendre ce qui s’est passé.',
        effects: { resilience: 3, discipline: 1 },
        resources: { morale: 1, fatigue: 8, health: -2 },
        tendencies: { workEthic: 2, toughness: 1 },
      },
      {
        id: 'analyse-loss',
        text: 'Prendre quelques jours pour analyser la défaite.',
        result: 'La vidéo est difficile à regarder, puis elle devient progressivement une source d’informations.',
        effects: { fightIq: 3, composure: 2, confidence: -1 },
        resources: { fatigue: -10, morale: 2 },
        tendencies: { analysis: 2, professionalism: 1 },
      },
      {
        id: 'excuses-loss',
        text: 'Chercher des excuses publiquement.',
        result: 'Tu protèges ton ego, mais plusieurs personnes du club savent que ton récit est incomplet.',
        effects: { confidence: 1, discipline: -2, popularity: -1 },
        resources: { reputation: -4, family: -1 },
        tendencies: { media: 1 },
      },
    ],
  },
  {
    id: 'viral-video',
    year: 1,
    category: 'Médias',
    title: 'La vidéo qui circule',
    prompt: 'Un passage spectaculaire de ton combat commence à circuler sur les réseaux locaux. Des inconnus découvrent ton nom.',
    timeCost: 2,
    choices: [
      {
        id: 'build-image',
        text: 'Publier régulièrement et construire mon image.',
        result: 'Tu découvres que raconter une carrière peut demander presque autant d’énergie que la vivre.',
        effects: { popularity: 4, discipline: -1, confidence: 1 },
        resources: { reputation: 2, fatigue: 2 },
        tendencies: { media: 2 },
      },
      {
        id: 'family-manage',
        text: 'Laisser ma famille gérer les messages.',
        result: 'Tes proches filtrent le bruit extérieur, mais leur influence sur ta carrière augmente.',
        effects: { popularity: 2, composure: 1 },
        resources: { family: 4, morale: 2 },
        tendencies: { familyFirst: 1 },
      },
      {
        id: 'ignore-media',
        text: 'Ignorer complètement les réseaux.',
        result: 'Le bruit retombe. À la salle, rien ne change et cela te convient parfaitement.',
        effects: { discipline: 2, popularity: -2 },
        resources: { fatigue: -3 },
        tendencies: { discretion: 2, specialization: 1 },
      },
    ],
  },
  {
    id: 'short-notice',
    year: 1,
    category: 'Sport',
    title: 'Le gala amateur',
    prompt: 'Ton adversaire impose son rythme dès le début. Quel plan de combat adoptes-tu ?',
    timeCost: 2,
    choices: [
      {
        id: 'youth-gala-pressure',
        text: 'Prendre le centre et imposer immédiatement mon rythme.',
        result: 'Pression imposée.',
        effects: { confidence: 2, athleticism: 1 },
        resources: { reputation: 3, fatigue: 13, health: -2 },
        tendencies: { risk: 1, toughness: 1 },
        fight: { opponent: 'Adversaire du gala', opponentRating: 55, focus: ['athleticism', 'confidence', 'resilience'], volatility: 0.08 },
        combatApproach: 'pressure',
      },
      {
        id: 'youth-gala-technical',
        text: 'Observer ses automatismes et construire le combat progressivement.',
        result: 'Lecture appliquée.',
        effects: { fightIq: 2, technique: 1 },
        resources: { reputation: 2, fatigue: 10 },
        tendencies: { analysis: 2, professionalism: 1 },
        fight: { opponent: 'Adversaire du gala', opponentRating: 55, focus: ['fightIq', 'technique', 'discipline'], bonus: 1 },
        combatApproach: 'technical',
      },
      {
        id: 'youth-gala-control',
        text: 'Rester propre, défendre et marquer les échanges les plus sûrs.',
        result: 'Combat contrôlé.',
        effects: { defense: 2, composure: 1 },
        resources: { reputation: 1, fatigue: 8 },
        tendencies: { analysis: 1, discretion: 1 },
        fight: { opponent: 'Adversaire du gala', opponentRating: 55, focus: ['defense', 'composure', 'fightIq'] },
        combatApproach: 'control',
      },
    ],
  },
  {
    id: 'specialize-or-open',
    year: 2,
    category: 'Sport',
    title: 'Se spécialiser ou s’ouvrir',
    prompt: 'Tu progresses dans ta discipline, mais plusieurs combattants de la salle commencent à travailler le MMA.',
    timeCost: 2,
    choices: [
      {
        id: 'specialize',
        text: 'Approfondir uniquement ma discipline actuelle.',
        result: 'Tu choisis la profondeur. Chaque détail de ta discipline devient un monde à maîtriser.',
        effects: { technique: 4, defense: 2, fightIq: 1 },
        resources: { reputation: 2 },
        tendencies: { specialization: 3, workEthic: 1 },
      },
      {
        id: 'complementary',
        text: 'Ajouter une discipline complémentaire.',
        result: 'Les premières séances sont frustrantes, puis certaines positions commencent à prendre un sens nouveau.',
        effects: { fightIq: 4, technique: 2, athleticism: 1 },
        resources: { money: -90, fatigue: 5 },
        tendencies: { versatility: 2, analysis: 1 },
      },
      {
        id: 'full-mma',
        text: 'Commencer immédiatement une préparation MMA complète.',
        result: 'Tu redeviens débutant dans plusieurs domaines, avec l’ambition de devenir complet avant les autres.',
        effects: { fightIq: 3, athleticism: 2, defense: 2, technique: -1 },
        resources: { money: -120, fatigue: 7, reputation: -1 },
        tendencies: { versatility: 3, risk: 1 },
      },
    ],
  },
  {
    id: 'better-job',
    year: 2,
    category: 'Finances',
    title: 'Une meilleure situation professionnelle',
    prompt: 'Ton employeur propose davantage d’heures et un meilleur salaire. Cela permettrait d’aider ta famille, mais supprimerait plusieurs entraînements.',
    timeCost: 2,
    choices: [
      {
        id: 'accept-hours',
        text: 'Accepter les nouvelles heures.',
        result: 'L’argent soulage le quotidien, mais tu regardes parfois l’horloge en pensant à la salle.',
        effects: { resilience: 1, discipline: -1 },
        resources: { money: 320, family: 6, fatigue: 6 },
        tendencies: { familyFirst: 2 },
      },
      {
        id: 'refuse-hours',
        text: 'Refuser pour privilégier le sport.',
        result: 'Tu conserves ton temps d’entraînement et acceptes une nouvelle année de sacrifices.',
        effects: { discipline: 3, technique: 2 },
        resources: { money: -80, family: -2, morale: 2 },
        tendencies: { workEthic: 2, specialization: 1 },
      },
      {
        id: 'negotiate-hours',
        text: 'Négocier des horaires adaptés aux compétitions.',
        result: 'Tu défends ton projet avec calme. L’employeur accepte un compromis fragile.',
        effects: { confidence: 2, fightIq: 1, composure: 1 },
        resources: { money: 150, reputation: 1 },
        tendencies: { professionalism: 1 },
      },
    ],
  },
  {
    id: 'local-sponsor',
    year: 2,
    category: 'Médias',
    title: 'Le sponsor local',
    prompt: 'Une petite entreprise propose de financer tes déplacements en échange d’une présence régulière sur les réseaux.',
    timeCost: 1,
    choices: [
      {
        id: 'accept-sponsor',
        text: 'Accepter toutes les conditions.',
        result: 'Ton visage apparaît dans une campagne locale. Les déplacements sont payés, mais ton image ne t’appartient plus totalement.',
        effects: { popularity: 4, confidence: 1 },
        resources: { money: 280, reputation: 2, fatigue: 3 },
        tendencies: { media: 2 },
      },
      {
        id: 'negotiate-sponsor',
        text: 'Négocier un accord plus limité.',
        result: 'Tu obtiens moins d’argent, mais conserves le droit de dire non à certaines opérations.',
        effects: { popularity: 2, composure: 1 },
        resources: { money: 140, reputation: 3 },
        tendencies: { professionalism: 1, media: 1 },
      },
      {
        id: 'refuse-sponsor',
        text: 'Refuser pour rester concentré sur le sport.',
        result: 'Tu restes indépendant. Le prochain déplacement devra toutefois être payé autrement.',
        effects: { discipline: 2, popularity: -1 },
        resources: { money: -40 },
        tendencies: { discretion: 2, specialization: 1 },
      },
    ],
  },
  {
    id: 'new-relationship',
    year: 2,
    category: 'Personnel',
    title: 'Une relation naissante',
    prompt: 'Tu commences à voir régulièrement quelqu’un qui connaît encore mal les exigences du sport de haut niveau.',
    timeCost: 2,
    choices: [
      {
        id: 'make-room',
        text: 'Faire une vraie place à cette personne.',
        result: 'La carrière cesse d’être le seul centre de ta vie. Cet équilibre demande du temps et de l’attention.',
        effects: { composure: 2, resilience: 1 },
        resources: { morale: 7, fatigue: 3, family: 2 },
        tendencies: { familyFirst: 1 },
      },
      {
        id: 'career-first',
        text: 'Expliquer que la carrière restera prioritaire.',
        result: 'La discussion est honnête. La relation continue, avec une fragilité déjà visible.',
        effects: { discipline: 2, confidence: 1 },
        resources: { morale: 1 },
        tendencies: { professionalism: 1, specialization: 1 },
      },
      {
        id: 'keep-secret',
        text: 'Garder la relation occasionnelle et secrète.',
        result: 'Tu conserves ta liberté immédiate et repousses une conversation qui reviendra probablement plus tard.',
        effects: { confidence: 1, composure: -1 },
        resources: { morale: 3, family: -1 },
        tendencies: { risk: 1 },
      },
    ],
  },
  {
    id: 'silent-injury',
    year: 2,
    category: 'Santé',
    title: 'La blessure silencieuse',
    prompt: 'Une douleur apparaît pendant le camp. Elle reste supportable, mais le prochain combat approche.',
    timeCost: 1,
    choices: [
      {
        id: 'consult',
        text: 'Prévenir le club et consulter un spécialiste.',
        result: 'Le diagnostic impose du repos. Tu perds du temps maintenant pour protéger les années à venir.',
        effects: { discipline: 2, composure: 1 },
        resources: { money: -180, health: 8, fatigue: -10, reputation: -1 },
        tendencies: { professionalism: 2 },
      },
      {
        id: 'reduce-secretly',
        text: 'Continuer en réduisant discrètement l’intensité.',
        result: 'Tu traverses le camp en adaptant chaque séance. Personne ne connaît vraiment ton état.',
        effects: { fightIq: 1, resilience: 1 },
        resources: { health: -4, fatigue: 4 },
        tendencies: { analysis: 1, toughness: 1 },
      },
      {
        id: 'hide-injury',
        text: 'Cacher totalement la douleur.',
        result: 'Tu refuses de laisser une douleur décider à ta place. Ton corps, lui, enregistre chaque séance.',
        effects: { resilience: 3, discipline: -1 },
        resources: { health: -12, fatigue: 8, reputation: 2 },
        tendencies: { toughness: 3, risk: 2 },
      },
    ],
  },
  {
    id: 'regional-championship',
    year: 2,
    category: 'Sport',
    title: 'Le championnat régional',
    prompt: 'Tu atteins une compétition importante. Plusieurs combats peuvent s’enchaîner et chaque erreur coûtera cher.',
    timeCost: 2,
    choices: [
      {
        id: 'low-risk',
        text: 'Gagner avec le moins de risques possible.',
        result: 'Tu cherches l’efficacité plutôt que les applaudissements, en économisant chaque mouvement.',
        effects: { fightIq: 2, defense: 2 },
        resources: { fatigue: 12, money: -60 },
        tendencies: { analysis: 2, professionalism: 1 },
        fight: { opponent: 'Tableau du championnat régional', opponentRating: 61, focus: ['fightIq', 'defense', 'discipline'], bonus: 2 },
      },
      {
        id: 'spectacular',
        text: 'Chercher des victoires spectaculaires.',
        result: 'Chaque échange devient une occasion de marquer les esprits, mais aussi de laisser une ouverture.',
        effects: { confidence: 2, popularity: 3, defense: -1 },
        resources: { fatigue: 18, health: -3, money: -60 },
        tendencies: { media: 2, risk: 2 },
        fight: { opponent: 'Tableau du championnat régional', opponentRating: 62, focus: ['athleticism', 'confidence', 'technique'], volatility: 0.12 },
      },
      {
        id: 'physical-pace',
        text: 'Imposer mon rythme physique dès le début.',
        result: 'Tu transformes chaque combat en épreuve d’endurance pour toi comme pour les autres.',
        effects: { athleticism: 3, resilience: 2 },
        resources: { fatigue: 21, health: -2, money: -60 },
        tendencies: { toughness: 2, workEthic: 1 },
        fight: { opponent: 'Tableau du championnat régional', opponentRating: 61, focus: ['athleticism', 'resilience', 'discipline'], bonus: 1 },
      },
    ],
  },
  {
    id: 'rival',
    year: 2,
    category: 'Médias',
    title: 'Le rival',
    prompt: 'Un adversaire affirme publiquement que ton parcours est protégé et que tu évites les vrais défis.',
    timeCost: 1,
    choices: [
      {
        id: 'ask-fight',
        text: 'Ne rien répondre et demander le combat.',
        result: 'Une seule phrase quitte ton camp : vous réglerez cela dans la compétition.',
        effects: { composure: 3, confidence: 1, popularity: 1 },
        resources: { reputation: 4 },
        tendencies: { discretion: 1, professionalism: 1 },
      },
      {
        id: 'feed-rivalry',
        text: 'Répondre publiquement et alimenter la rivalité.',
        result: 'Les messages se multiplient. Pour la première fois, des gens attendent réellement votre affrontement.',
        effects: { popularity: 5, confidence: 2, composure: -1 },
        resources: { reputation: 2, morale: 2 },
        tendencies: { media: 3, risk: 1 },
      },
      {
        id: 'deny-attention',
        text: 'Refuser de lui offrir de l’attention.',
        result: 'Tu coupes le bruit, au risque de laisser ton rival raconter seul l’histoire.',
        effects: { discipline: 2, popularity: -2 },
        resources: { reputation: -1, fatigue: -2 },
        tendencies: { discretion: 2, specialization: 1 },
      },
    ],
  },
  {
    id: 'leave-city',
    year: 2,
    category: 'Personnel',
    title: 'Quitter sa ville',
    prompt: 'Une académie réputée propose de t’accueillir. Il faudrait quitter ta famille, ton travail et ton premier club.',
    timeCost: 1,
    choices: [
      {
        id: 'leave-now',
        text: 'Partir immédiatement.',
        result: 'Une valise, quelques économies et un billet suffisent pour fermer le premier chapitre de ta carrière.',
        effects: { technique: 3, athleticism: 2, confidence: 2 },
        resources: { money: -220, family: -8, reputation: 5, morale: -2 },
        tendencies: { risk: 2, specialization: 1 },
      },
      {
        id: 'stay-loyal',
        text: 'Rester fidèle au club actuel.',
        result: 'Tu choisis ceux qui t’ont formé plutôt que la promesse d’un environnement plus prestigieux.',
        effects: { resilience: 2, discipline: 1 },
        resources: { family: 5, morale: 5, reputation: -1 },
        tendencies: { familyFirst: 2, specialization: 1 },
      },
      {
        id: 'trial-period',
        text: 'Demander une période d’essai.',
        result: 'Tu découvres la grande académie sans fermer immédiatement la porte de ton premier club.',
        effects: { fightIq: 2, technique: 2, composure: 1 },
        resources: { money: -120, family: -2, reputation: 2, fatigue: 3 },
        tendencies: { versatility: 2, analysis: 1 },
      },
    ],
  },
]
