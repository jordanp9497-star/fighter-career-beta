import type { TraitKey, TraitScores } from './gameData'

export type CareerQuestionCategory = 'Entraînement' | 'Récupération' | 'Finance' | 'Média' | 'Lifestyle' | 'Événement spécial'

const sportingTraits = new Set<TraitKey>(['technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense'])
const personalTraits = new Set<TraitKey>(['discipline', 'composure', 'resilience', 'confidence', 'popularity', 'notoriety'])

const allowedPositiveTraits: Record<Exclude<CareerQuestionCategory, 'Événement spécial'>, Set<TraitKey>> = {
  Entraînement: new Set([...sportingTraits, 'discipline', 'composure', 'resilience', 'confidence']),
  Récupération: new Set(['technique', 'fightIq', 'defense', 'discipline', 'composure', 'resilience', 'confidence']),
  Finance: personalTraits,
  Média: personalTraits,
  Lifestyle: personalTraits,
}

export function getCategoryAwareTraitEffects(category: CareerQuestionCategory, effects: Partial<TraitScores> = {}) {
  if (category === 'Événement spécial') return { ...effects }
  const allowed = allowedPositiveTraits[category]
  return Object.fromEntries(
    Object.entries(effects).filter(([trait, amount]) => (amount ?? 0) <= 0 || allowed.has(trait as TraitKey)),
  ) as Partial<TraitScores>
}

export function getSuppressedPositiveTraitKeys(category: CareerQuestionCategory, effects: Partial<TraitScores> = {}) {
  const filtered = getCategoryAwareTraitEffects(category, effects)
  return (Object.keys(effects) as TraitKey[]).filter((trait) => (effects[trait] ?? 0) > 0 && filtered[trait] === undefined)
}

function normalizeQuestionText(value: string) {
  return value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function canCareerQuestionChoiceCauseInjury(input: {
  category: CareerQuestionCategory
  questionTitle: string
  choiceTitle: string
  choiceDetail: string
  fatigue: number
}) {
  if (input.fatigue <= 0) return false
  if (input.category === 'Entraînement') return input.fatigue >= 8
  if (input.category !== 'Événement spécial') return false

  const choiceText = normalizeQuestionText(`${input.choiceTitle} ${input.choiceDetail}`)
  return /sparring|entrainement|open mat|camp (?:complet|spartiate|physique|de lutte)|lutte|round|gauntlet|protocole physique|tests? d'endurance|ascensions?|combat de rue|audition dans une vraie cage/.test(choiceText)
}

export function isSportingTrait(trait: TraitKey) {
  return sportingTraits.has(trait)
}
