import { strict as assert } from 'node:assert'
import {
  adolescences,
  calculateTraits,
  countries,
  familyEntourages,
  fightingStyles,
  getAmateurStarts,
  origins,
  type ChoiceItem,
  type TraitKey,
  type TraitScores,
} from '../src/gameData'
import { calculatePersonality, getCareerIdentityModifiers } from '../src/fighterPersonality'
import { estimateFightWinChance, getDomains, getEarlyCareerMatchmakingRating, getOverall } from '../src/MmaCareerGame'

const archetypes = ['Striker', 'Lutteur', 'Grappler', 'Complet'] as const
const openingCamps: Array<{ effects: Partial<Record<TraitKey, number>>; readiness: number; fatigue: number }> = [
  { effects: { technique: 2, defense: 1 }, readiness: 14, fatigue: 16 },
  { effects: { grappling: 2, athleticism: 1 }, readiness: 15, fatigue: 18 },
  { effects: { grappling: 2, fightIq: 1 }, readiness: 13, fatigue: 15 },
]

type Group = { label: string; count: number; chanceTotal: number; minimum: number; belowThirty: number }

const groups = new Map<string, Group>()
let tested = 0
let globalMinimum = 100
let globalMaximum = 0
let belowThirty = 0
let belowForty = 0
let chanceTotal = 0
let weakest = ''

function addGroup(category: string, choice: ChoiceItem, chance: number) {
  const key = `${category}:${choice.id}`
  const group = groups.get(key) ?? { label: `${category} · ${choice.title}`, count: 0, chanceTotal: 0, minimum: 100, belowThirty: 0 }
  group.count += 1
  group.chanceTotal += chance
  group.minimum = Math.min(group.minimum, chance)
  group.belowThirty += chance < 30 ? 1 : 0
  groups.set(key, group)
}

for (const country of countries) {
  for (const style of fightingStyles) {
    for (const weightClass of (await import('../src/physicalData')).getWeightClasses(style)) {
      for (const origin of origins) {
        for (const adolescence of adolescences) {
          for (const entourage of familyEntourages) {
            for (const amateurStart of getAmateurStarts(style)) {
              const choices = [country, style, weightClass, origin, adolescence, entourage, amateurStart]
              const baseTraits = calculateTraits(choices)
              const identity = getCareerIdentityModifiers(calculatePersonality(choices))
              let profileWorstMatchup = 100
              const openingOpponentRating = getEarlyCareerMatchmakingRating(51, 0, getOverall(baseTraits), 0, style.id)

              for (const archetype of archetypes) {
                let bestPreparedChance = 0
                for (const camp of openingCamps) {
                  const traits = { ...baseTraits }
                  for (const [key, value] of Object.entries(camp.effects) as Array<[TraitKey, number]>) traits[key] += value
                  const readinessGain = Math.round((camp.readiness * 2.3 + 12) * identity.readinessGrowth)
                  const readiness = Math.min(100, 8 + readinessGain)
                  const fatigue = Math.max(0, Math.round(camp.fatigue * identity.fatigueLoad * 1.2))
                  const chance = estimateFightWinChance(style.id, getDomains(traits), openingOpponentRating, archetype, readiness, fatigue, traits.confidence, 65, [], 1)
                  bestPreparedChance = Math.max(bestPreparedChance, chance)
                }
                profileWorstMatchup = Math.min(profileWorstMatchup, bestPreparedChance)
              }

              const label = `${country.title} · ${style.shortName} · ${weightClass.title} · ${origin.title} · ${adolescence.title} · ${entourage.title} · ${amateurStart.title}`
              tested += 1
              chanceTotal += profileWorstMatchup
              belowThirty += profileWorstMatchup < 30 ? 1 : 0
              belowForty += profileWorstMatchup < 40 ? 1 : 0
              globalMaximum = Math.max(globalMaximum, profileWorstMatchup)
              if (profileWorstMatchup < globalMinimum) {
                globalMinimum = profileWorstMatchup
                weakest = label
              }
              addGroup('Pays', country, profileWorstMatchup)
              addGroup('Style', style, profileWorstMatchup)
              addGroup('Origine', origin, profileWorstMatchup)
              addGroup('Adolescence', adolescence, profileWorstMatchup)
              addGroup('Entourage', entourage, profileWorstMatchup)
              addGroup('Club', amateurStart, profileWorstMatchup)
            }
          }
        }
      }
    }
  }
}

const groupSummary = [...groups.values()]
  .map((group) => ({
    label: group.label,
    average: Math.round(group.chanceTotal / group.count * 10) / 10,
    minimum: group.minimum,
    belowThirtyPercent: Math.round(group.belowThirty / group.count * 10_000) / 100,
  }))
  .sort((a, b) => a.average - b.average)

const report = {
  tested,
  averageWorstMatchupChance: Math.round(chanceTotal / tested * 10) / 10,
  range: [globalMinimum, globalMaximum],
  belowThirtyPercent: Math.round(belowThirty / tested * 10_000) / 100,
  belowFortyPercent: Math.round(belowForty / tested * 10_000) / 100,
  weakest,
  weakestGroups: groupSummary.slice(0, 12),
  strongestGroups: groupSummary.slice(-8).reverse(),
}

assert.equal(tested, 241_920)
console.log(JSON.stringify(report, null, 2))
assert.ok(globalMinimum >= 40, `Un profil réfléchi peut encore subir un faux départ à seulement ${globalMinimum} %.`)
assert.ok(globalMaximum <= 92, `Les meilleurs profils commencent trop facilement à ${globalMaximum} %.`)
assert.ok(belowForty === 0, `${belowForty} profils restent sous 40 % dans leur pire matchup.`)
assert.ok(chanceTotal / tested >= 63 && chanceTotal / tested <= 68, 'La difficulté moyenne du premier combat sort de la plage accessible visée.')
