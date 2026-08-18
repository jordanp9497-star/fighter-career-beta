import type { TraitKey, TraitScores } from './gameData'

export type ProgressionDestinyTier = 'standard' | 'favored' | 'god-roll'

const performanceTraits: TraitKey[] = [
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
]

function stableRoll(value: string, modulo: number): number {
  let hash = 0
  for (const character of value) {
    hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0
  }
  return Math.abs(hash) % modulo
}

export function getPerformanceCeiling(
  levelId: string,
  destinyTier: ProgressionDestinyTier,
): number {
  let ceiling = 76

  if (/regional|g2/.test(levelId)) ceiling = 78
  if (/national/.test(levelId)) ceiling = 80
  if (/small-promotion/.test(levelId)) ceiling = 82
  if (/continental|ranking|grand-prix/.test(levelId)) ceiling = 83
  if (/youth-world|rising-promotion|world-cup|pan-global|grand-slam/.test(levelId)) ceiling = 86
  if (/private-ranking|mma-elite|muay-world|bjj-world|judo-world|wrestling-world|tkd-world/.test(levelId)) ceiling = 88
  if (/private-belt|mma-title|muay-private|kick-private|olympic/.test(levelId)) ceiling = 91
  if (/world-belt|mma-legendary/.test(levelId)) ceiling = 93
  if (/mma-legendary-title/.test(levelId)) ceiling = 95

  const destinyBonus = destinyTier === 'god-roll' ? 2 : destinyTier === 'favored' ? 1 : 0
  return Math.min(95, ceiling + destinyBonus)
}

function limitPositiveGain(
  current: number,
  requested: number,
  progressionKey: string,
  ceiling: number,
): number {
  if (requested <= current) return requested
  if (current >= ceiling) return current

  const requestedGain = requested - current
  if (current < 65) return Math.min(ceiling, requested)

  const frequency = current >= 82 ? 3 : current >= 74 ? 2 : 1
  if (requestedGain === 1 && stableRoll(progressionKey, frequency) !== 0) return current

  const gainMultiplier = current >= 82 ? 0.4 : current >= 74 ? 0.6 : 0.8
  const reducedGain = requestedGain === 1
    ? 1
    : Math.max(1, Math.round(requestedGain * gainMultiplier))

  return Math.min(ceiling, current + reducedGain)
}

export function applyAttributeProgression(
  requestedScores: TraitScores,
  currentScores: TraitScores,
  levelId: string,
  destinyTier: ProgressionDestinyTier,
  progressionKey: string,
): TraitScores {
  const ceiling = getPerformanceCeiling(levelId, destinyTier)
  const nextScores = { ...requestedScores }

  for (const trait of performanceTraits) {
    nextScores[trait] = limitPositiveGain(
      currentScores[trait],
      requestedScores[trait],
      `${progressionKey}:${trait}`,
      ceiling,
    )
  }

  return nextScores
}

export function capLegacyAttributeScores(
  scores: TraitScores,
  levelId: string,
  destinyTier: ProgressionDestinyTier,
): TraitScores {
  const ceiling = getPerformanceCeiling(levelId, destinyTier)
  const cappedScores = { ...scores }

  for (const trait of performanceTraits) {
    cappedScores[trait] = Math.min(cappedScores[trait], ceiling)
  }

  return cappedScores
}
