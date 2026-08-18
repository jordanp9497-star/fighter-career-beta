import type { TraitKey, TraitScores } from './gameData'

const coachedTraits: TraitKey[] = ['technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense', 'discipline', 'composure', 'resilience', 'confidence']
const strikingSpecialties = new Set<TraitKey>(['technique', 'athleticism', 'defense', 'composure', 'confidence'])
const grapplingSpecialties = new Set<TraitKey>(['fightIq', 'grappling', 'wrestling', 'discipline', 'resilience'])

export function getMmaCoachBonuses(tier: number): Partial<Record<TraitKey, number>> {
  if (tier < 0) return {}
  return Object.fromEntries(coachedTraits.map((trait) => {
    if (tier >= 3) return [trait, 20]
    if (tier === 1) return [trait, strikingSpecialties.has(trait) ? 20 : 10]
    if (tier === 2) return [trait, grapplingSpecialties.has(trait) ? 20 : 10]
    return [trait, 10]
  }))
}

export function getMmaCoachBonusSummary(tier: number) {
  if (tier < 0) return 'Aucun bonus de progression'
  if (tier === 0) return '+10 sur toutes les disciplines'
  if (tier === 1) return '+20 striking/défense/mental · +10 lutte/sol/cardio'
  if (tier === 2) return '+20 lutte/sol/cardio · +10 striking/défense/mental'
  return '+20 sur toutes les disciplines'
}

export function applyMmaCoachTrainingBonus(
  traits: TraitScores,
  tier: number,
  trainedGains: Partial<Record<TraitKey, number>>,
  ceiling: number,
): TraitScores {
  const next = { ...traits }
  const bonuses = getMmaCoachBonuses(tier)
  for (const [key, trainedGain] of Object.entries(trainedGains)) {
    const trait = key as TraitKey
    const bonus = bonuses[trait] ?? 0
    // Le coach amplifie seulement le travail réellement effectué pendant cette
    // décision. Il ne distribue plus des points passifs à toutes les disciplines.
    next[trait] = Math.min(ceiling, next[trait] + Math.max(0, trainedGain ?? 0) * bonus / 100)
  }
  return next
}

export function shouldStarCoachLeave(tier: number, trailingLosses: number) {
  return tier >= 3 && trailingLosses >= 3
}

export function canOfferMmaCoachTier(tier: number, stageIndex: number) {
  return tier < 3 && (tier + 1 < 3 || stageIndex >= 5)
}
