import {
  adolescences,
  calculateTraits,
  countries,
  familyEntourages,
  fightingStyles,
  getAmateurStarts,
  origins,
  type TraitKey,
} from '../src/gameData'
import { calculatePersonality, getCareerIdentityModifiers, getPersonalityArchetype } from '../src/fighterPersonality'
import { getMmaCombatProfile, getMmaDomains, getMmaOverall } from '../src/mmaAttributes'
import { applyMmaCoachTrainingBonus } from '../src/mmaCoaches'
import { applyMmaCountryTrainingBonus, getMmaTeamFocusTrainingGains, type MmaTeamFocus } from '../src/mmaCountryTraining'
import { getWeightClasses } from '../src/physicalData'

const sampleCount = Number(process.env.MMA_PROFILE_SAMPLES ?? 100_000)
let randomState = 0x4f1bbcdc

function random() {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0
  return randomState / 0x1_0000_0000
}

function pick<T>(values: readonly T[]) {
  return values[Math.floor(random() * values.length)]
}

function chooseFocus(styleId: string): MmaTeamFocus {
  const roll = random()
  if (styleId === 'striking-school') return roll < .7 ? 'striking' : roll < .85 ? 'complete' : roll < .925 ? 'wrestling' : 'ground'
  if (styleId === 'ground-school') return roll < .45 ? 'ground' : roll < .75 ? 'wrestling' : roll < .9 ? 'complete' : 'striking'
  return roll < .55 ? 'complete' : roll < .7 ? 'striking' : roll < .85 ? 'wrestling' : 'ground'
}

const dominantDomains = new Map<string, number>()
const combatArchetypes = new Map<string, number>()
const meaningfulProfiles = new Map<string, number>()
let overallSum = 0

for (let sample = 0; sample < sampleCount; sample += 1) {
  const country = pick(countries)
  const style = pick(fightingStyles)
  const weightClass = pick(getWeightClasses(style))
  const choices = [country, style, weightClass, pick(origins), pick(adolescences), pick(familyEntourages), pick(getAmateurStarts(style))]
  let traits = calculateTraits(choices)
  const personality = calculatePersonality(choices)
  const identity = getCareerIdentityModifiers(personality)
  const ceiling = 82 + Math.floor(random() * 14)
  const sessions = 72 + Math.floor(random() * 37)
  let focus = chooseFocus(style.id)

  for (let session = 0; session < sessions; session += 1) {
    if (session % 12 === 0) focus = chooseFocus(style.id)
    const rate = .18 * identity.sportGrowth * (.85 + random() * .3)
    const trainedGains: Partial<Record<TraitKey, number>> = {}
    const nextTraits = { ...traits }
    for (const [trait, gain] of Object.entries(getMmaTeamFocusTrainingGains(focus)) as [TraitKey, number][]) {
      const before = nextTraits[trait]
      nextTraits[trait] = Math.min(ceiling, before + gain * rate)
      trainedGains[trait] = nextTraits[trait] - before
    }
    const coachTier = session < sessions * .35 ? 0 : session < sessions * .75 ? 1 : 2
    traits = applyMmaCoachTrainingBonus(nextTraits, coachTier, trainedGains, ceiling)
    traits = applyMmaCountryTrainingBonus(traits, country.id, focus, ceiling, rate)
  }

  const domains = getMmaDomains(traits)
  const ranked = Object.entries(domains).sort((a, b) => b[1] - a[1])
  const dominant = ranked[0][1] - ranked[1][1] <= 1 ? 'hybrid' : ranked[0][0]
  dominantDomains.set(dominant, (dominantDomains.get(dominant) ?? 0) + 1)
  const combatArchetype = getMmaCombatProfile(traits).id
  combatArchetypes.set(combatArchetype, (combatArchetypes.get(combatArchetype) ?? 0) + 1)
  overallSum += getMmaOverall(traits)
  const signature = [
    style.id,
    getPersonalityArchetype(personality).key,
    ...Object.values(domains).map((value) => Math.round(value / 2) * 2),
    ranked[0][0],
    ranked.at(-1)![0],
  ].join('|')
  meaningfulProfiles.set(signature, (meaningfulProfiles.get(signature) ?? 0) + 1)
}

const distribution = Object.fromEntries([...dominantDomains.entries()].map(([domain, count]) => [domain, Math.round(count / sampleCount * 1000) / 10]))
const archetypeDistribution = Object.fromEntries([...combatArchetypes.entries()].map(([archetype, count]) => [archetype, Math.round(count / sampleCount * 1000) / 10]))
const singletonCareers = [...meaningfulProfiles.values()].filter((count) => count === 1).length
const report = {
  samples: sampleCount,
  averageFinalOverall: Math.round(overallSum / sampleCount * 10) / 10,
  meaningfulProfiles: meaningfulProfiles.size,
  meaningfulProfileRatio: Math.round(meaningfulProfiles.size / sampleCount * 1000) / 10,
  singletonCareerRatio: Math.round(singletonCareers / sampleCount * 1000) / 10,
  dominantDomainDistribution: distribution,
  combatArchetypeDistribution: archetypeDistribution,
  maximumDominantDomainShare: Math.max(...Object.values(distribution)),
}

console.log(JSON.stringify(report, null, 2))

if (report.maximumDominantDomainShare > 45) {
  process.exitCode = 2
  console.error('Déséquilibre : un domaine domine plus de 45 % du panel de fin de carrière.')
}
