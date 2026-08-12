import type { CareerChoice, CareerEvent, CombatApproach, TendencyEffects } from './careerData'
import type { FightingStyle, TraitEffects } from './gameData'

export interface CombatArchetype {
  id: string
  disciplineGroup: 'boxing' | 'mma' | 'striking' | 'grappling'
  transitionOnly?: boolean
  title: string
  tagline: string
  description: string
  approachBonuses: Partial<Record<CombatApproach, number>>
  effects: TraitEffects
  tendencies: TendencyEffects
}

const boxingArchetypes: CombatArchetype[] = [
  {
    id: 'boxing-slugger', disciplineGroup: 'boxing', title: 'Frappeur', tagline: 'Puissance et finitions',
    description: 'Tu imposes la menace du KO et acceptes de prendre des risques pour finir le combat.',
    approachBonuses: { power: 5, pressure: 2, scoring: -2, mobility: -1 },
    effects: { athleticism: 1, confidence: 1, defense: -1 }, tendencies: { risk: 3, toughness: 2, media: 1 },
  },
  {
    id: 'boxing-wasp', disciplineGroup: 'boxing', title: 'Guêpe', tagline: 'Vitesse et esquive',
    description: 'Tu piques, changes d’angle et refuses de rester dans la zone de puissance adverse.',
    approachBonuses: { mobility: 5, counter: 3, power: -2, pressure: -1 },
    effects: { defense: 2, athleticism: 1 }, tendencies: { analysis: 2, discretion: 1, versatility: 1 },
  },
  {
    id: 'boxing-mathematician', disciplineGroup: 'boxing', title: 'Mathématicien', tagline: 'Contrôle des rounds',
    description: 'Tu construis une avance propre, touches juste et limites les échanges inutiles.',
    approachBonuses: { scoring: 5, control: 4, technical: 2, pressure: -2 },
    effects: { fightIq: 2, composure: 1 }, tendencies: { analysis: 3, professionalism: 2, discretion: 1 },
  },
  {
    id: 'boxing-counterpuncher', disciplineGroup: 'boxing', title: 'Contreur', tagline: 'Timing et punition',
    description: 'Tu provoques la faute adverse pour répondre au moment exact.',
    approachBonuses: { counter: 5, technical: 3, mobility: 2, pressure: -2 },
    effects: { fightIq: 1, defense: 1, composure: 1 }, tendencies: { analysis: 3, specialization: 1 },
  },
  {
    id: 'boxing-pressure', disciplineGroup: 'boxing', title: 'Broyeur', tagline: 'Pression permanente',
    description: 'Tu coupes le ring, travailles au corps et forces l’adversaire à combattre sans répit.',
    approachBonuses: { pressure: 5, power: 3, control: 1, mobility: -2 },
    effects: { resilience: 1, athleticism: 1 }, tendencies: { toughness: 3, workEthic: 2, risk: 1 },
  },
]

const mmaArchetypes: CombatArchetype[] = [
  {
    id: 'mma-ground-specialist', disciplineGroup: 'mma', transitionOnly: true, title: 'Spécialiste du sol', tagline: 'Héritage d’élite',
    description: 'Ton parcours en grappling te donne une maîtrise du sol très supérieure à celle d’un combattant MMA généraliste, mais le pied-poing reste à construire.',
    approachBonuses: { grappling: 8, control: 5, technical: 1, power: -3, mobility: -1 },
    effects: {}, tendencies: { specialization: 4, analysis: 2 },
  },
  {
    id: 'mma-striking-specialist', disciplineGroup: 'mma', transitionOnly: true, title: 'Spécialiste pied-poing', tagline: 'Héritage d’élite',
    description: 'Ton parcours de striker te donne une science de la frappe très supérieure à celle d’un combattant MMA généraliste, mais la lutte reste à construire.',
    approachBonuses: { technical: 7, power: 5, counter: 4, mobility: 2, grappling: -3, control: -2 },
    effects: {}, tendencies: { specialization: 4, analysis: 2 },
  },
  {
    id: 'mma-ground-specialist-cross-striking', disciplineGroup: 'mma', transitionOnly: true, title: 'Spécialiste du sol · pied-poing acquis', tagline: 'Double menace',
    description: 'Ton héritage au sol reste ton arme principale, mais un camp spécialisé t’a donné un pied-poing assez solide pour préparer tes entrées et punir à distance.',
    approachBonuses: { grappling: 8, control: 5, technical: 4, counter: 2, power: 1, mobility: 1 },
    effects: {}, tendencies: { specialization: 4, versatility: 3, analysis: 2 },
  },
  {
    id: 'mma-striking-specialist-cross-ground', disciplineGroup: 'mma', transitionOnly: true, title: 'Spécialiste pied-poing · sol acquis', tagline: 'Double menace',
    description: 'Ton pied-poing reste ton identité, mais un camp spécialisé t’a appris à défendre les amenées au sol, te relever et menacer en grappling.',
    approachBonuses: { technical: 7, power: 5, counter: 4, mobility: 2, grappling: 4, control: 3 },
    effects: {}, tendencies: { specialization: 4, versatility: 3, analysis: 2 },
  },
  {
    id: 'mma-warrior', disciplineGroup: 'mma', title: 'Guerrier', tagline: 'Chaos et engagement',
    description: 'Tu avances sans calcul excessif et cherches à briser le rythme adverse.',
    approachBonuses: { pressure: 5, power: 4, control: -2, scoring: -2 },
    effects: { resilience: 1, confidence: 1, defense: -1 }, tendencies: { risk: 3, toughness: 3, media: 1 },
  },
  {
    id: 'mma-technician', disciplineGroup: 'mma', title: 'Technicien', tagline: 'Distance et arsenal',
    description: 'Tu varies les attaques, conserves la distance et exploites les ouvertures techniques.',
    approachBonuses: { technical: 5, mobility: 3, counter: 2, pressure: -1 },
    effects: { technique: 2, fightIq: 1 }, tendencies: { analysis: 2, versatility: 3, specialization: 1 },
  },
  {
    id: 'mma-cobra', disciplineGroup: 'mma', title: 'Cobra', tagline: 'Soumission et pièges',
    description: 'Tu entraînes le combat au sol et transformes chaque transition en menace de soumission.',
    approachBonuses: { grappling: 6, control: 3, power: -2 },
    effects: { grappling: 2, technique: 1 }, tendencies: { specialization: 3, analysis: 2, discretion: 1 },
  },
  {
    id: 'mma-fly', disciplineGroup: 'mma', title: 'Mouche', tagline: 'Volume et points',
    description: 'Tu touches souvent, sors vite et accumules les rounds sans offrir de cible fixe.',
    approachBonuses: { scoring: 5, mobility: 4, control: 2, power: -2 },
    effects: { defense: 1, fightIq: 1, composure: 1 }, tendencies: { professionalism: 2, analysis: 2, discretion: 1 },
  },
  {
    id: 'mma-wrestler', disciplineGroup: 'mma', title: 'Rouleau compresseur', tagline: 'Lutte et contrôle',
    description: 'Tu imposes les amenées au sol, la cage et un rythme physique étouffant.',
    approachBonuses: { control: 5, grappling: 4, pressure: 2, mobility: -1 },
    effects: { grappling: 1, athleticism: 1, discipline: 1 }, tendencies: { workEthic: 2, toughness: 2, specialization: 2 },
  },
  {
    id: 'mma-complete', disciplineGroup: 'mma', title: 'Polyvalent', tagline: 'Réponse à tout',
    description: 'Tu n’excelles encore nulle part, mais tu peux adapter ton plan à presque tous les adversaires.',
    approachBonuses: { power: 1, pressure: 1, mobility: 1, counter: 1, scoring: 1, technical: 1, grappling: 1, control: 1 },
    effects: { fightIq: 1, technique: 1 }, tendencies: { versatility: 3, analysis: 1 },
  },
]

const strikingArchetypes: CombatArchetype[] = [
  {
    id: 'striking-finisher', disciplineGroup: 'striking', title: 'Destructeur', tagline: 'Impact et finition',
    description: 'Tu cherches les frappes lourdes et les séquences capables d’arrêter le combat.',
    approachBonuses: { power: 5, pressure: 3, scoring: -2 }, effects: { athleticism: 1, confidence: 1 }, tendencies: { risk: 2, toughness: 2 },
  },
  {
    id: 'striking-mobile', disciplineGroup: 'striking', title: 'Insaisissable', tagline: 'Angles et vitesse',
    description: 'Tu gagnes l’espace, varies les angles et fais rater avant de répondre.',
    approachBonuses: { mobility: 5, counter: 3, power: -1 }, effects: { defense: 1, technique: 1 }, tendencies: { analysis: 2, versatility: 1 },
  },
  {
    id: 'striking-technician', disciplineGroup: 'striking', title: 'Styliste', tagline: 'Précision technique',
    description: 'Tu relies les techniques avec précision et adaptes ton arsenal au contexte.',
    approachBonuses: { technical: 5, scoring: 3, counter: 2 }, effects: { technique: 2, fightIq: 1 }, tendencies: { analysis: 2, professionalism: 2 },
  },
]

const grapplingArchetypes: CombatArchetype[] = [
  {
    id: 'grappling-hunter', disciplineGroup: 'grappling', title: 'Chasseur', tagline: 'Finalisation immédiate',
    description: 'Tu sacrifies parfois la position pour poursuivre la projection parfaite ou la soumission.',
    approachBonuses: { grappling: 5, power: 2, control: -1 }, effects: { grappling: 1, confidence: 1 }, tendencies: { risk: 2, specialization: 2 },
  },
  {
    id: 'grappling-controller', disciplineGroup: 'grappling', title: 'Contrôleur', tagline: 'Position et maîtrise',
    description: 'Tu sécurises chaque étape et obliges l’adversaire à travailler sous ta domination.',
    approachBonuses: { control: 5, scoring: 3, grappling: 2 }, effects: { fightIq: 1, discipline: 1 }, tendencies: { professionalism: 2, analysis: 2 },
  },
  {
    id: 'grappling-explosive', disciplineGroup: 'grappling', title: 'Explosif', tagline: 'Rythme et puissance',
    description: 'Tu imposes des accélérations brutales pour créer le déséquilibre décisif.',
    approachBonuses: { pressure: 4, power: 3, grappling: 2 }, effects: { athleticism: 2 }, tendencies: { toughness: 2, workEthic: 1, risk: 1 },
  },
]

export const combatArchetypes = [...boxingArchetypes, ...mmaArchetypes, ...strikingArchetypes, ...grapplingArchetypes]

function getDisciplineGroup(styleId: string): CombatArchetype['disciplineGroup'] {
  if (styleId === 'boxing') return 'boxing'
  if (styleId === 'mma') return 'mma'
  if (['wrestling', 'bjj', 'judo'].includes(styleId)) return 'grappling'
  return 'striking'
}

export function getCombatArchetype(id: string | null | undefined): CombatArchetype | null {
  return combatArchetypes.find((archetype) => archetype.id === id) ?? null
}

export function getCombatArchetypesForStyle(styleId: string): CombatArchetype[] {
  const group = getDisciplineGroup(styleId)
  return combatArchetypes.filter((archetype) => archetype.disciplineGroup === group && !archetype.transitionOnly)
}

export function createCombatArchetypeEvent(style: FightingStyle, suffix = 'youth'): CareerEvent {
  const archetypes = getCombatArchetypesForStyle(style.id)
  return {
    id: `combat-archetype-${style.id}-${suffix}`,
    year: 1,
    category: 'Sport',
    title: 'Ton identité de combat',
    prompt: `Pendant tes premières séances d’entraînement amateur en ${style.shortName}, ton entraîneur repère déjà certains réflexes naturels. Il te demande quelle manière de combattre tu veux développer. Ce choix favorisera certaines décisions, sans rendre les autres impossibles.`,
    timeCost: 1,
    choices: archetypes.map((archetype) => ({
      id: `select-${archetype.id}`,
      text: `${archetype.title} — ${archetype.tagline}. ${archetype.description}`,
      result: `${archetype.title} devient ton identité de combat.`,
      effects: archetype.effects,
      tendencies: archetype.tendencies,
      combatArchetypeId: archetype.id,
    })),
  }
}

export function createMmaComplementaryStyleCamp(
  archetypeId: string | null | undefined,
  year = 4,
): CareerEvent | null {
  if (archetypeId === 'mma-ground-specialist') {
    return {
      id: 'mma-cross-training-ground-to-striking',
      year,
      category: 'Sport',
      title: 'Camp de pied-poing pour spécialiste du sol',
      prompt: 'Ton contrôle au sol est déjà une référence. Un entraîneur de striking te propose maintenant un camp ciblé pour mieux préparer tes entrées, défendre à distance et devenir une double menace sans renier ton identité.',
      timeCost: 2,
      choices: [
        {
          id: 'mma-cross-ground-striking-elite',
          text: 'Financer six semaines avec une équipe de pied-poing spécialisée MMA.',
          result: 'Double menace.',
          effects: { technique: 4, defense: 3, fightIq: 2, athleticism: 1 },
          resources: { money: -4500, fatigue: 7, morale: 3 },
          tendencies: { versatility: 5, professionalism: 2 },
          combatArchetypeId: 'mma-ground-specialist-cross-striking',
        },
        {
          id: 'mma-cross-ground-striking-club',
          text: 'Faire ce travail gratuitement avec les strikers de mon club.',
          result: 'Bases acquises.',
          effects: { technique: 2, defense: 2, fightIq: 1 },
          resources: { money: 0, fatigue: 5, morale: 1 },
          tendencies: { versatility: 3, workEthic: 2 },
          combatArchetypeId: 'mma-ground-specialist-cross-striking',
        },
        {
          id: 'mma-cross-ground-stay-specialist',
          text: 'Rester totalement concentré sur ma domination au sol.',
          result: 'Sol renforcé.',
          effects: { grappling: 3, discipline: 2, fightIq: 1 },
          resources: { money: 0, fatigue: 2 },
          tendencies: { specialization: 4 },
        },
      ],
    }
  }

  if (archetypeId === 'mma-striking-specialist') {
    return {
      id: 'mma-cross-training-striking-to-ground',
      year,
      category: 'Sport',
      title: 'Camp de lutte pour spécialiste pied-poing',
      prompt: 'Ton striking est déjà ton avantage majeur. Un entraîneur de grappling te propose un camp ciblé pour défendre les projections, te relever contre la cage et menacer au sol sans perdre ton identité de striker.',
      timeCost: 2,
      choices: [
        {
          id: 'mma-cross-striking-ground-elite',
          text: 'Financer six semaines avec une équipe de lutte et de jiu-jitsu spécialisée MMA.',
          result: 'Double menace.',
          effects: { grappling: 4, defense: 3, fightIq: 2, resilience: 1 },
          resources: { money: -4500, fatigue: 7, morale: 3 },
          tendencies: { versatility: 5, professionalism: 2 },
          combatArchetypeId: 'mma-striking-specialist-cross-ground',
        },
        {
          id: 'mma-cross-striking-ground-club',
          text: 'Faire ce travail gratuitement avec les grapplers de mon club.',
          result: 'Bases acquises.',
          effects: { grappling: 2, defense: 2, fightIq: 1 },
          resources: { money: 0, fatigue: 5, morale: 1 },
          tendencies: { versatility: 3, workEthic: 2 },
          combatArchetypeId: 'mma-striking-specialist-cross-ground',
        },
        {
          id: 'mma-cross-striking-stay-specialist',
          text: 'Rester totalement concentré sur ma supériorité debout.',
          result: 'Striking renforcé.',
          effects: { technique: 3, athleticism: 2, confidence: 1 },
          resources: { money: 0, fatigue: 2 },
          tendencies: { specialization: 4 },
        },
      ],
    }
  }

  return null
}

export function inferCombatApproach(choice: CareerChoice): CombatApproach {
  if (choice.combatApproach) return choice.combatApproach
  const text = `${choice.id} ${choice.text}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (/soumission|submission|sol|grappl|projection|amen[ée]e|takedown|clinch/.test(text)) return 'grappling'
  if (/controle|control|cage|position|maintenir|verrouill|top control/.test(text)) return 'control'
  if (/contre|counter|timing|punir|attendre l'ouverture/.test(text)) return 'counter'
  if (/esquiv|mobil|deplac|angle|distance|sortir|movement/.test(text)) return 'mobility'
  if (/point|score|touche|jab|safe|round|decision|g[ée]rer|volume|poke/.test(text)) return 'scoring'
  if (/techni|combinaison|special|varier|feinte|arsenal|precision/.test(text)) return 'technical'
  if (/pression|pressure|avancer|rythme|corps|body|guerre|war/.test(text)) return 'pressure'
  if (/ko|finish|finir|puissance|power|frappe fort|spectacul|acceler/.test(text)) return 'power'
  return 'balanced'
}

export function getCombatStyleAffinity(archetypeId: string | null | undefined, choice: CareerChoice): number {
  const archetype = getCombatArchetype(archetypeId)
  if (!archetype) return 0
  const approach = inferCombatApproach(choice)
  return archetype.approachBonuses[approach] ?? archetype.approachBonuses.balanced ?? 0
}

const approachCounters: Partial<Record<CombatApproach, CombatApproach[]>> = {
  power: ['grappling', 'counter', 'mobility'],
  pressure: ['grappling', 'control', 'counter'],
  mobility: ['pressure', 'control'],
  scoring: ['pressure', 'power'],
  counter: ['scoring', 'grappling'],
  technical: ['pressure', 'control'],
  grappling: ['mobility', 'technical', 'control'],
  control: ['power', 'grappling'],
}

function getDominantApproach(archetype: CombatArchetype): CombatApproach {
  const entries = Object.entries(archetype.approachBonuses) as [CombatApproach, number][]
  return entries.sort((first, second) => second[1] - first[1])[0]?.[0] ?? 'balanced'
}

export function getOpponentStyleMatchupBonus(archetypeId: string | null | undefined, choice: CareerChoice): number {
  const archetype = getCombatArchetype(archetypeId)
  if (!archetype) return 0
  const opponentStrength = getDominantApproach(archetype)
  const playerApproach = inferCombatApproach(choice)
  if (approachCounters[opponentStrength]?.includes(playerApproach)) return 4
  if (playerApproach === opponentStrength) return -2
  return 0
}

export function getNarrativeRiskRewardMultiplier(bestChance: number, selectedChance: number): 1 | 2 | 3 {
  const chanceGap = Math.max(0, bestChance - selectedChance)
  if (chanceGap >= 0.08) return 3
  if (chanceGap >= 0.02) return 2
  return 1
}

export function getOpponentStyleAdvice(archetypeId: string | null | undefined): string {
  const archetype = getCombatArchetype(archetypeId)
  if (!archetype) return 'Style encore difficile à lire.'
  const advice: Partial<Record<CombatApproach, string>> = {
    power: 'Évitez l’échange frontal : mobilité, contres ou lutte peuvent casser sa puissance.',
    pressure: 'Il avance sans relâche : contrôlez-le, luttez ou punissez ses entrées.',
    mobility: 'Coupez ses déplacements avec la pression ou le contrôle de l’espace.',
    scoring: 'Ne le laissez pas installer son volume : imposez puissance et pression.',
    counter: 'Ne vous jetez pas : marquez proprement ou changez de niveau vers la lutte.',
    technical: 'Brisez son rythme par la pression ou le contrôle rapproché.',
    grappling: 'Gardez la distance, restez technique et sécurisez chaque transition.',
    control: 'Créez une rupture avec de la puissance ou une menace de soumission.',
  }
  return advice[getDominantApproach(archetype)] ?? 'Adaptez votre plan au fil des échanges.'
}
