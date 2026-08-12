export type CombatDecisionSignal = 'style' | 'unexpected' | null

interface RoundTacticalImpactInput {
  baselineChance: number
  strategicChance: number
  signal: CombatDecisionSignal
  matchupBonus: number
  round: number
  totalRounds: number
}

interface TacticalFightResolutionInput {
  advertisedWinChance: number
  priorRoundImpact: number
  priorRoundCount: number
  finalRoundImpact: number
  titleFight: boolean
  eliteTitleFight: boolean
  worldCrownTitleFight: boolean
}

interface EarlyFinishInput extends RoundTacticalImpactInput {
  fighterRating: number
  opponentRating: number
  finishOpportunity: number
  worldCrownTitleFight: boolean
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value))
}

export function calculateRoundTacticalImpact(input: RoundTacticalImpactInput): number {
  const chanceEdge = (input.strategicChance - input.baselineChance) * 14
  const signalImpact = input.signal === 'style' ? 0.8 : input.signal === 'unexpected' ? -0.35 : -0.15
  const matchupImpact = clamp(input.matchupBonus / 5, -0.5, 0.8)
  const roundWeight = 0.9 + clamp(input.round / Math.max(1, input.totalRounds), 0, 1) * 0.2
  return clamp((chanceEdge + signalImpact + matchupImpact) * roundWeight, -3, 3)
}

export function resolveTacticalFight(input: TacticalFightResolutionInput) {
  const baselineScore = (clamp(input.advertisedWinChance, 5, 95) - 50) / 12
  const averageRoundImpact = input.priorRoundCount > 0
    ? input.priorRoundImpact / input.priorRoundCount
    : 0
  const difficulty = input.worldCrownTitleFight
    ? 2.4
    : input.eliteTitleFight
      ? 1.6
      : input.titleFight
        ? 1.05
        : 0
  const performanceScore = baselineScore + averageRoundImpact + input.finalRoundImpact
  return {
    won: performanceScore >= difficulty,
    performanceScore,
    difficulty,
  }
}

export function canSecureEarlyFinish(input: EarlyFinishInput): boolean {
  const tacticalImpact = calculateRoundTacticalImpact(input)
  const ratingEdge = (input.fighterRating - input.opponentRating) * 0.22
  const roundProgress = input.round / Math.max(1, input.totalRounds)
  const finishScore = tacticalImpact * 4 + ratingEdge + input.finishOpportunity * 16 + roundProgress * 5
  const requiredScore = input.worldCrownTitleFight ? 16 : 11
  return finishScore >= requiredScore
}
