import type { TraitKey, TraitScores } from './gameData'

export type NemesisArchetype = 'Striker' | 'Lutteur' | 'Grappler' | 'Complet'
export type NemesisFightPlan = 'striking' | 'takedown' | 'ground' | 'counter'

export interface NemesisPreparation {
  opponentName: string
  plan: NemesisFightPlan
  scoreBonus: number
  finishChanceBonus: number
  label: string
  destination: string
}

export interface NemesisFightSnapshot {
  id: string
  opponent: string
  opponentRating: number
  won: boolean
  stageIndex: number
  combatType: 'MMA' | 'Boxe' | 'Rue'
}

const sportingTraitKeys: TraitKey[] = ['technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense']

function normalizedName(value: string) {
  return value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
}

export function getConsecutiveNemesisLosses(history: NemesisFightSnapshot[]) {
  const [previous, latest] = history.slice(-2)
  if (!previous || !latest) return null
  if (previous.combatType !== 'MMA' || latest.combatType !== 'MMA' || previous.won || latest.won) return null
  if (previous.stageIndex < 5 || latest.stageIndex < 5) return null
  if (normalizedName(previous.opponent) !== normalizedName(latest.opponent)) return null
  return { opponentName: latest.opponent, opponentRating: latest.opponentRating, triggerFightId: latest.id, eventKey: `nemesis-camp-${normalizedName(latest.opponent)}` }
}

export function getWeakestSportingTrait(traits: TraitScores) {
  return sportingTraitKeys.reduce((weakest, trait) => traits[trait] < traits[weakest] ? trait : weakest, sportingTraitKeys[0])
}

export function getNemesisCounterProfile(archetype: NemesisArchetype) {
  if (archetype === 'Striker') return { plan: 'ground' as const, destination: 'Makhatchkala, Daghestan', label: 'Lutte en chaîne, contrôle au sol et soumissions', primary: 'grappling' as TraitKey, secondary: 'wrestling' as TraitKey }
  if (archetype === 'Lutteur') return { plan: 'striking' as const, destination: 'Phuket, Thaïlande', label: 'Striking mobile, genoux et low kicks masqués', primary: 'technique' as TraitKey, secondary: 'defense' as TraitKey }
  if (archetype === 'Grappler') return { plan: 'striking' as const, destination: 'Rotterdam, Pays-Bas', label: 'Boxe à distance, sorties d’angle et défense des saisies', primary: 'technique' as TraitKey, secondary: 'defense' as TraitKey }
  return { plan: 'counter' as const, destination: 'Paris, France', label: 'Lecture tactique, défense et transitions complètes', primary: 'fightIq' as TraitKey, secondary: 'defense' as TraitKey }
}

export function getWeaknessCampProfile(trait: TraitKey) {
  if (trait === 'grappling') return { plan: 'ground' as const, destination: 'Rio de Janeiro, Brésil', label: 'Jiu-jitsu et survie dans les mauvaises positions', secondary: 'fightIq' as TraitKey }
  if (trait === 'wrestling') return { plan: 'takedown' as const, destination: 'Makhatchkala, Daghestan', label: 'Lutte en chaîne et contrôle contre la cage', secondary: 'athleticism' as TraitKey }
  if (trait === 'technique') return { plan: 'striking' as const, destination: 'Phuket, Thaïlande', label: 'Précision, combinaisons et timing', secondary: 'defense' as TraitKey }
  if (trait === 'athleticism') return { plan: 'striking' as const, destination: 'Phuket, Thaïlande', label: 'Cardio de combat, explosivité et rythme', secondary: 'resilience' as TraitKey }
  if (trait === 'defense') return { plan: 'counter' as const, destination: 'Rotterdam, Pays-Bas', label: 'Défense, contres et sorties de danger', secondary: 'fightIq' as TraitKey }
  return { plan: 'counter' as const, destination: 'Paris, France', label: 'Analyse vidéo et décisions sous pression', secondary: 'defense' as TraitKey }
}

export function getNemesisPlanBonus(preparation: NemesisPreparation | undefined, opponentName: string, plan: NemesisFightPlan) {
  if (!preparation || normalizedName(preparation.opponentName) !== normalizedName(opponentName)) return { score: 0, finishChance: 0, active: false }
  if (preparation.plan !== plan) return { score: Math.round(preparation.scoreBonus * .2), finishChance: 0, active: false }
  return { score: preparation.scoreBonus, finishChance: preparation.finishChanceBonus, active: true }
}
