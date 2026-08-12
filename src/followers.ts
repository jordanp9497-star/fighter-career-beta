function roundedFollowerCount(value: number): number {
  const absolute = Math.abs(value)
  const step = absolute >= 1_000_000
    ? 50_000
    : absolute >= 100_000
      ? 5_000
      : absolute >= 10_000
        ? 500
        : absolute >= 1_000
          ? 100
          : 10
  return Math.round(value / step) * step
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

/**
 * Estimation utilisée uniquement pour initialiser une carrière ou migrer une
 * ancienne sauvegarde. Ensuite, l'audience évolue indépendamment de la
 * notoriété afin qu'un point de statistique ne vaille jamais des millions.
 */
export function getFollowerCount(notoriety: number): number {
  const score = Math.max(0, Math.min(100, Math.round(notoriety)))
  const value = score <= 30
    ? 250 + score * score * 2
    : score <= 60
      ? 2_050 + Math.pow(score - 30, 2) * 125
      : score <= 85
        ? 114_550 + Math.pow(score - 60, 2) * 2_100
        : 1_427_050 + Math.pow(score - 85, 2) * 82_500
  return Math.max(0, roundedFollowerCount(value))
}

export type FollowerDecisionCategory = 'Entraînement' | 'Récupération' | 'Finance' | 'Média' | 'Lifestyle' | 'Événement spécial'

interface DecisionFollowerContext {
  category: FollowerDecisionCategory
  notorietyDelta: number
  buzz?: number
  stageIndex: number
  currentFollowers: number
}

/** Une décision privée d'entraînement ou de récupération ne modifie pas l'audience. */
export function getDecisionFollowerDelta({ category, notorietyDelta, buzz = 0, stageIndex, currentFollowers }: DecisionFollowerContext): number {
  if (category === 'Entraînement' || category === 'Récupération') return 0

  const signal = notorietyDelta + buzz * .12
  if (Math.abs(signal) < .1) return 0

  const stageScale = [220, 420, 750, 1_500, 3_500, 7_500, 18_000, 28_000, 40_000][clamp(Math.round(stageIndex), 0, 8)]
  const categoryMultiplier = category === 'Média'
    ? 1
    : category === 'Événement spécial'
      ? .85
      : category === 'Lifestyle'
        ? .45
        : .28
  const maximumGain = stageIndex >= 7 ? 240_000 : stageIndex === 6 ? 150_000 : stageIndex === 5 ? 75_000 : stageIndex === 4 ? 40_000 : 18_000
  const maximumLoss = Math.min(
    Math.max(500, currentFollowers * .06),
    stageIndex >= 6 ? 180_000 : stageIndex === 5 ? 90_000 : 35_000,
  )
  const rawDelta = signal * stageScale * categoryMultiplier * (signal < 0 ? .7 : 1)
  return roundedFollowerCount(clamp(rawDelta, -maximumLoss, maximumGain))
}

export type SpecialAudienceFight = 'street-origin' | 'street-audition' | 'street-return' | 'boxing-gala' | 'double-title'

interface FightFollowerContext {
  stageIndex: number
  currentFollowers: number
  won: boolean
  titleFight?: boolean
  titleDefense?: boolean
  championshipWon?: boolean
  finish?: boolean
  spectacular?: boolean
  specialChampionship?: 'bmf'
  specialFight?: SpecialAudienceFight
}

/**
 * Audience gagnée ou perdue à l'issue d'un combat. Les gains à sept chiffres
 * sont strictement réservés aux combats de ceinture et aux deux arcs ultimes.
 */
export function getFightFollowerDelta(context: FightFollowerContext): number {
  const {
    stageIndex,
    currentFollowers,
    won,
    titleFight = false,
    titleDefense = false,
    championshipWon = false,
    finish = false,
    spectacular = false,
    specialChampionship,
    specialFight,
  } = context

  if (specialFight === 'street-origin' || specialFight === 'street-audition' || specialFight === 'street-return') {
    const base = specialFight === 'street-origin' ? 4_000 : specialFight === 'street-audition' ? 9_000 : 55_000
    const raw = base * (won ? 1 : .45) * (finish ? 1.35 : 1) * (spectacular ? 1.35 : 1)
    return roundedFollowerCount(Math.min(specialFight === 'street-return' ? 220_000 : 35_000, raw))
  }

  if (titleFight || specialFight === 'boxing-gala' || specialFight === 'double-title') {
    if (!won) {
      const exposure = specialFight === 'boxing-gala' ? 850_000 : stageIndex >= 6 ? 480_000 : 220_000
      return roundedFollowerCount(exposure)
    }
    let base = specialFight === 'boxing-gala'
      ? 5_500_000
      : specialFight === 'double-title'
        ? 4_500_000
        : specialChampionship === 'bmf'
          ? 3_200_000
          : stageIndex >= 6
            ? 2_200_000
            : 1_050_000
    if (titleDefense) base *= 1.12
    if (championshipWon) base *= 1.18
    if (finish) base *= 1.12
    if (spectacular) base *= 1.1
    return roundedFollowerCount(Math.min(specialFight === 'boxing-gala' ? 8_000_000 : 5_500_000, base))
  }

  const winBase = [450, 800, 1_500, 3_500, 8_000, 22_000, 70_000, 120_000, 170_000][clamp(Math.round(stageIndex), 0, 8)]
  if (won) {
    const raw = winBase * (finish ? 1.38 : 1) * (spectacular ? 1.32 : 1) + Math.min(currentFollowers * .008, 55_000)
    return roundedFollowerCount(Math.min(650_000, raw))
  }

  const maximumLoss = stageIndex >= 6 ? 90_000 : stageIndex === 5 ? 45_000 : stageIndex >= 3 ? 12_000 : 2_000
  const loss = Math.min(maximumLoss, Math.max(100, currentFollowers * .012))
  return -roundedFollowerCount(loss)
}

export function formatFollowerCount(value: number): string {
  return Math.max(0, Math.round(value)).toLocaleString('fr-FR')
}
