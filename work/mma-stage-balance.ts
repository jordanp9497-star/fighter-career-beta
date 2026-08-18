import { strict as assert } from 'node:assert'
import { estimateFightWinChance } from '../src/MmaCareerGame'

const archetypes = ['Striker', 'Lutteur', 'Grappler', 'Complet'] as const
const styles = ['mma-school', 'striking-school', 'ground-school'] as const

const stages = [
  { label: 'GFL', player: 75, opponent: 77, rounds: 3, target: [55, 68] },
  { label: 'UTC', player: 81, opponent: 84, rounds: 3, target: [50, 63] },
  { label: 'Title shot UTC', player: 85, opponent: 87, rounds: 5, target: [45, 60] },
] as const

const results = stages.map((stage) => {
  const chances = styles.flatMap((styleId) => archetypes.map((archetype) => estimateFightWinChance(
    styleId,
    { striking: stage.player, wrestling: stage.player, ground: stage.player, defense: stage.player, cardio: stage.player },
    stage.opponent,
    archetype,
    72,
    35,
    65,
    70,
    [],
    stage.rounds,
    0,
    { takedownDefense: 0, lowKickGameplan: 0, opponentPlanChosen: false },
    0,
    undefined,
    '',
    stage.label === 'Title shot UTC' ? .72 : .86,
  )))
  const average = chances.reduce((total, chance) => total + chance, 0) / chances.length
  return {
    stage: stage.label,
    average: Math.round(average * 10) / 10,
    range: [Math.min(...chances), Math.max(...chances)],
    target: stage.target,
  }
})

console.log(JSON.stringify({ cases: stages.length * styles.length * archetypes.length, results }, null, 2))

for (const result of results) {
  assert.ok(
    result.average >= result.target[0] && result.average <= result.target[1],
    `${result.stage}: ${result.average}% sort de la cible ${result.target[0]}–${result.target[1]}%.`,
  )
}
