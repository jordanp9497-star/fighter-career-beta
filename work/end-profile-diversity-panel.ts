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
  if (styleId === 'striking-school') return roll < .5 ? 'striking' : roll < .7 ? 'complete' : roll < .85 ? 'wrestling' : 'ground'
  if (styleId === 'ground-school') return roll < .42 ? 'ground' : roll < .7 ? 'wrestling' : roll < .88 ? 'complete' : 'striking'
  return roll < .5 ? 'complete' : roll < .68 ? 'striking' : roll < .84 ? 'wrestling' : 'ground'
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
  const ceiling = 80 + Math.floor(random() * 19)
  const careerYears = 22 + Math.floor(random() * 6)
  let focus = chooseFocus(style.id)

  for (let year = 0; year < careerYears; year += 1) {
    const sessions = 4 + Math.floor(random() * 3)
    const coachTier = year < careerYears * .35 ? 0 : year < careerYears * .75 ? 1 : 2
    for (let session = 0; session < sessions; session += 1) {
      if (random() < .28) focus = chooseFocus(style.id)
      const rate = identity.sportGrowth * (.65 + random() * .5)
      const trainedGains: Partial<Record<TraitKey, number>> = {}
      const nextTraits = { ...traits }
      for (const [trait, gain] of Object.entries(getMmaTeamFocusTrainingGains(focus)) as [TraitKey, number][]) {
        const before = nextTraits[trait]
        nextTraits[trait] = Math.min(ceiling, before + gain * rate)
        trainedGains[trait] = nextTraits[trait] - before
      }
      traits = applyMmaCoachTrainingBonus(nextTraits, coachTier, trainedGains, ceiling)
      traits = applyMmaCountryTrainingBonus(traits, country.id, focus, ceiling, rate)
    }
    for (const trait of ['technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense', 'discipline', 'composure', 'resilience', 'confidence'] as TraitKey[]) {
      traits[trait] = Math.min(ceiling, traits[trait] + (.2 + random() * .22) * identity.sportGrowth)
    }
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
