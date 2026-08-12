import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  adolescences,
  calculateTraits,
  countries,
  familyEntourages,
  fightingStyles,
  getAmateurStarts,
  origins,
  type ChoiceItem,
  type TraitScores,
} from '../src/gameData'
import { calculatePersonality, getCareerIdentityModifiers, getPersonalityArchetype, getReactionFit, type CareerIdentityModifiers, type NarrativeReaction, type PersonalityScores } from '../src/fighterPersonality'
import { getMmaLeagueRoute } from '../src/mmaLeagueRoutes'
import { getWeightClasses } from '../src/physicalData'
import { pickFighterNickname } from '../src/fighterNicknames'

type DomainKey = 'striking' | 'wrestling' | 'ground' | 'defense' | 'cardio'
type Domains = Record<DomainKey, number>

interface GroupAggregate {
  category: string
  id: string
  label: string
  count: number
  overall: number
  viability: number
  potential80Chance: number
  minimumViability: number
  maximumViability: number
  summitReachable: number
  sportGrowth: number
  mediaGrowth: number
  commercialGrowth: number
  fatigueLoad: number
  controversyLoad: number
  readinessGrowth: number
  teamTrustGrowth: number
  teamTrustPenalty: number
}

const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value))

function getDomains(traits: TraitScores): Domains {
  return {
    striking: Math.round((traits.technique * 2 + traits.athleticism + traits.defense) / 4),
    wrestling: Math.round((traits.grappling * 2 + traits.athleticism + traits.discipline) / 4),
    ground: Math.round((traits.grappling * 2 + traits.fightIq + traits.technique) / 4),
    defense: Math.round((traits.defense * 2 + traits.composure + traits.fightIq) / 4),
    cardio: Math.round((traits.athleticism + traits.resilience + traits.discipline) / 3),
  }
}

function getOverall(domains: Domains) {
  return Math.round(Object.values(domains).reduce((sum, value) => sum + value, 0) / 5)
}

function potentialChance(overall: number, target: number) {
  const minimum = overall + 10
  const maximum = overall + 35
  if (minimum >= target) return 1
  if (maximum < target) return 0
  return clamp((maximum - target) / 25, 0, 1)
}

function getWeightBand(limitKg: number) {
  if (limitKg <= 66) return 'léger'
  if (limitKg >= 90) return 'lourd'
  return 'intermédiaire'
}

function getReactionProfile(personality: PersonalityScores) {
  const reactions: NarrativeReaction[] = ['trash-talk', 'showmanship', 'professionalism', 'loyalty', 'ambition', 'risk', 'luxury']
  const natural = reactions.filter((reaction) => getReactionFit(personality, reaction).modifier >= 1)
  return natural.length > 0 ? natural.join('+') : 'neutre'
}

function getViabilityIndex(traits: TraitScores, domains: Domains, overall: number, personality: PersonalityScores) {
  const domainValues = Object.values(domains)
  const weakestDomain = Math.min(...domainValues)
  const stability = (traits.discipline + traits.composure + traits.resilience + traits.confidence) / 4
  const naturalReactionCount = (['trash-talk', 'showmanship', 'professionalism', 'loyalty', 'ambition', 'risk', 'luxury'] as NarrativeReaction[])
    .filter((reaction) => getReactionFit(personality, reaction).modifier >= 0).length
  return clamp(Math.round(
    50
    + (overall - 55) * 2
    + (weakestDomain - 45) * .55
    + (stability - 50) * .28
    + (potentialChance(overall, 80) - .5) * 12
    + (naturalReactionCount - 3.5) * .8
  ), 0, 100)
}

function entropyIndex(counts: Iterable<number>, total: number) {
  if (total <= 1) return 100
  let entropy = 0
  for (const count of counts) {
    const probability = count / total
    entropy -= probability * Math.log2(probability)
  }
  return Math.round(entropy / Math.log2(total) * 1000) / 10
}

function addCount(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1)
}

function addGroup(groups: Map<string, GroupAggregate>, category: string, option: ChoiceItem, overall: number, viability: number, chance80: number, summitReachable: boolean, identity: CareerIdentityModifiers) {
  const key = `${category}:${option.id}`
  const group = groups.get(key) ?? {
    category,
    id: option.id,
    label: option.title,
    count: 0,
    overall: 0,
    viability: 0,
    potential80Chance: 0,
    minimumViability: 100,
    maximumViability: 0,
    summitReachable: 0,
    sportGrowth: 0,
    mediaGrowth: 0,
    commercialGrowth: 0,
    fatigueLoad: 0,
    controversyLoad: 0,
    readinessGrowth: 0,
    teamTrustGrowth: 0,
    teamTrustPenalty: 0,
  }
  group.count += 1
  group.overall += overall
  group.viability += viability
  group.potential80Chance += chance80
  group.minimumViability = Math.min(group.minimumViability, viability)
  group.maximumViability = Math.max(group.maximumViability, viability)
  group.summitReachable += summitReachable ? 1 : 0
  group.sportGrowth += identity.sportGrowth
  group.mediaGrowth += identity.mediaGrowth
  group.commercialGrowth += identity.commercialGrowth
  group.fatigueLoad += identity.fatigueLoad
  group.controversyLoad += identity.controversyLoad
  group.readinessGrowth += identity.readinessGrowth
  group.teamTrustGrowth += identity.teamTrustGrowth
  group.teamTrustPenalty += identity.teamTrustPenalty
  groups.set(key, group)
}

const expectedCount = countries.length
  * fightingStyles.length
  * getWeightClasses(fightingStyles[0]).length
  * origins.length
  * adolescences.length
  * familyEntourages.length
  * getAmateurStarts(fightingStyles[0]).length

const signatureCounts = new Map<string, number>()
const traitProfileCounts = new Map<string, number>()
const personalityProfileCounts = new Map<string, number>()
const groups = new Map<string, GroupAggregate>()
const viabilityDistribution = new Map<number, number>()

let total = 0
let viable = 0
let viabilitySum = 0
let viabilitySquaredSum = 0
let minimumOverall = 100
let maximumOverall = 0
let minimumPotential80Chance = 1
let maximumPotential80Chance = 0
let unfavorableNaturalPotentialReachable = 0
let meritProtectedReachable = 0
let weakestPath: { label: string; viability: number; overall: number; chance80: number } | null = null
let strongestPath: { label: string; viability: number; overall: number; chance80: number } | null = null

for (const country of countries) {
  const route = getMmaLeagueRoute(country.id)
  for (const style of fightingStyles) {
    const amateurStarts = getAmateurStarts(style)
    for (const weightClass of getWeightClasses(style)) {
      for (const origin of origins) {
        for (const adolescence of adolescences) {
          for (const entourage of familyEntourages) {
            for (const amateurStart of amateurStarts) {
              const choices = [country, style, weightClass, origin, adolescence, entourage, amateurStart]
              const traits = calculateTraits(choices)
              const personality = calculatePersonality(choices)
              const identity = getCareerIdentityModifiers(personality)
              const domains = getDomains(traits)
              const overall = getOverall(domains)
              const chance80 = potentialChance(overall, 80)
              const maximumNaturalPotential = clamp(overall + 35, 64, 95)
              const unfavorableNaturalPotential = clamp(overall + 10, 64, 95)
              const summitReachable = maximumNaturalPotential >= 80
              const meritReachable = Math.max(unfavorableNaturalPotential, 88) >= 80
              const viability = getViabilityIndex(traits, domains, overall, personality)
              const sortedDomains = (Object.entries(domains) as Array<[DomainKey, number]>).sort((a, b) => b[1] - a[1])
              const archetype = getPersonalityArchetype(personality).key
              const reactionProfile = getReactionProfile(personality)
              const effectiveSignature = [
                style.id,
                getWeightBand(weightClass.limitKg),
                route.travel ? 'expatriation' : 'domestique',
                sortedDomains[0][0],
                sortedDomains.at(-1)![0],
                archetype,
                reactionProfile,
                Math.floor(viability / 5),
              ].join('|')
              const traitProfile = Object.values(traits).map((value) => Math.round(value)).join('|')
              const personalityProfile = Object.values(personality).join('|')
              const label = `${country.title} · ${style.shortName} · ${weightClass.title} · ${origin.title} · ${adolescence.title} · ${entourage.title} · ${amateurStart.title}`

              total += 1
              viable += summitReachable ? 1 : 0
              viabilitySum += viability
              viabilitySquaredSum += viability ** 2
              minimumOverall = Math.min(minimumOverall, overall)
              maximumOverall = Math.max(maximumOverall, overall)
              minimumPotential80Chance = Math.min(minimumPotential80Chance, chance80)
              maximumPotential80Chance = Math.max(maximumPotential80Chance, chance80)
              unfavorableNaturalPotentialReachable += unfavorableNaturalPotential >= 80 ? 1 : 0
              meritProtectedReachable += meritReachable ? 1 : 0
              addCount(signatureCounts, effectiveSignature)
              addCount(traitProfileCounts, traitProfile)
              addCount(personalityProfileCounts, personalityProfile)
              addCount(viabilityDistribution, viability)

              if (!weakestPath || viability < weakestPath.viability) weakestPath = { label, viability, overall, chance80 }
              if (!strongestPath || viability > strongestPath.viability) strongestPath = { label, viability, overall, chance80 }

              addGroup(groups, 'Pays', country, overall, viability, chance80, summitReachable, identity)
              addGroup(groups, 'Background sportif', style, overall, viability, chance80, summitReachable, identity)
              addGroup(groups, 'Catégorie', { ...weightClass, id: weightClass.id.replace(`${style.id}-`, '') }, overall, viability, chance80, summitReachable, identity)
              addGroup(groups, 'Origine', origin, overall, viability, chance80, summitReachable, identity)
              addGroup(groups, 'Adolescence', adolescence, overall, viability, chance80, summitReachable, identity)
              addGroup(groups, 'Entourage', entourage, overall, viability, chance80, summitReachable, identity)
              addGroup(groups, 'Club amateur', amateurStart, overall, viability, chance80, summitReachable, identity)
            }
          }
        }
      }
    }
  }
}

if (total !== expectedCount) throw new Error(`Panel incomplet : ${total} combinaisons testées sur ${expectedCount}.`)
if (viable !== total) throw new Error(`${total - viable} voies ne possèdent aucun accès naturel au seuil UTC.`)

const averageViability = viabilitySum / total
const viabilityStdDev = Math.sqrt(viabilitySquaredSum / total - averageViability ** 2)
const categoryResults = [...groups.values()].map((group) => ({
  category: group.category,
  id: group.id,
  label: group.label,
  combinations: group.count,
  averageOverall: Math.round(group.overall / group.count * 10) / 10,
  averageViability: Math.round(group.viability / group.count * 10) / 10,
  viabilityRange: [group.minimumViability, group.maximumViability],
  averageNaturalPotential80Chance: Math.round(group.potential80Chance / group.count * 1000) / 10,
  summitReachability: Math.round(group.summitReachable / group.count * 1000) / 10,
  careerIdentity: {
    sportGrowth: Math.round(group.sportGrowth / group.count * 1000) / 1000,
    mediaGrowth: Math.round(group.mediaGrowth / group.count * 1000) / 1000,
    commercialGrowth: Math.round(group.commercialGrowth / group.count * 1000) / 1000,
    fatigueLoad: Math.round(group.fatigueLoad / group.count * 1000) / 1000,
    controversyLoad: Math.round(group.controversyLoad / group.count * 1000) / 1000,
    readinessGrowth: Math.round(group.readinessGrowth / group.count * 1000) / 1000,
    teamTrustGrowth: Math.round(group.teamTrustGrowth / group.count * 1000) / 1000,
    teamTrustPenalty: Math.round(group.teamTrustPenalty / group.count * 1000) / 1000,
  },
})).sort((a, b) => a.category.localeCompare(b.category, 'fr') || b.averageViability - a.averageViability)

const categorySpreads = [...new Set(categoryResults.map((result) => result.category))].map((category) => {
  const results = categoryResults.filter((result) => result.category === category)
  return {
    category,
    best: results[0],
    worst: results.at(-1),
    viabilityGap: Math.round((results[0].averageViability - results.at(-1)!.averageViability) * 10) / 10,
  }
})

const careerPathLeaders = [...new Set(categoryResults.map((result) => result.category))].map((category) => {
  const results = categoryResults.filter((result) => result.category === category)
  const leader = (metric: keyof typeof results[number]['careerIdentity']) => [...results].sort((a, b) => b.careerIdentity[metric] - a.careerIdentity[metric])[0]
  return {
    category,
    sport: leader('sportGrowth'),
    media: leader('mediaGrowth'),
    commercial: leader('commercialGrowth'),
    lowestFatigue: [...results].sort((a, b) => a.careerIdentity.fatigueLoad - b.careerIdentity.fatigueLoad)[0],
    lowestControversy: [...results].sort((a, b) => a.careerIdentity.controversyLoad - b.careerIdentity.controversyLoad)[0],
  }
})

const personalityBadgeTitles = ['Bad Boy', 'Professionnel modèle', 'Showman', 'Fidèle aux siens', 'Conquérant', 'Glace dans les veines', 'Caméléon']
const badgeSets = [
  [] as string[],
  ...personalityBadgeTitles.map((badge) => [badge]),
  ...personalityBadgeTitles.flatMap((badge, index) => personalityBadgeTitles.slice(index + 1).map((secondBadge) => [badge, secondBadge])),
]
const archetypeSamples: PersonalityScores[] = [
  { provocation: 75, professionalism: 42, loyalty: 55, ambition: 65, selfControl: 40, showmanship: 68 },
  { provocation: 35, professionalism: 75, loyalty: 60, ambition: 62, selfControl: 70, showmanship: 40 },
  { provocation: 48, professionalism: 55, loyalty: 75, ambition: 55, selfControl: 65, showmanship: 45 },
  { provocation: 60, professionalism: 48, loyalty: 50, ambition: 68, selfControl: 48, showmanship: 75 },
  { provocation: 55, professionalism: 60, loyalty: 50, ambition: 78, selfControl: 52, showmanship: 58 },
  { provocation: 35, professionalism: 68, loyalty: 58, ambition: 55, selfControl: 78, showmanship: 38 },
  { provocation: 54, professionalism: 56, loyalty: 55, ambition: 57, selfControl: 55, showmanship: 53 },
]
const badgeBalanceSamples = archetypeSamples.flatMap((scores) => badgeSets.map((badges) => getCareerIdentityModifiers(scores, badges)))
const modifierRange = (metric: keyof CareerIdentityModifiers) => {
  const values = badgeBalanceSamples.map((sample) => sample[metric]).filter((value): value is number => typeof value === 'number')
  return [Math.min(...values), Math.max(...values)]
}
const badgeBalance = {
  badges: personalityBadgeTitles.length,
  maximumActiveBadges: 2,
  testedArchetypes: archetypeSamples.length,
  testedBadgeConfigurations: badgeSets.length,
  sportGrowthRange: modifierRange('sportGrowth'),
  mediaGrowthRange: modifierRange('mediaGrowth'),
  commercialGrowthRange: modifierRange('commercialGrowth'),
  fatigueLoadRange: modifierRange('fatigueLoad'),
  controversyLoadRange: modifierRange('controversyLoad'),
  readinessGrowthRange: modifierRange('readinessGrowth'),
  teamTrustGrowthRange: modifierRange('teamTrustGrowth'),
  teamTrustPenaltyRange: modifierRange('teamTrustPenalty'),
  automaticOutcomeModifier: false,
  explanation: 'Les badges ordinaires modifient la progression, la préparation, les médias, les partenaires et le staff. Pépite prometteuse constitue l’exception rare : plafond 98, développement accéléré et accès anticipé aux grandes opportunités, sans victoire automatique.',
}

const nicknameDomainSamples: Domains[] = [
  { striking: 90, wrestling: 60, ground: 58, defense: 64, cardio: 66 },
  { striking: 58, wrestling: 90, ground: 68, defense: 62, cardio: 70 },
  { striking: 55, wrestling: 65, ground: 90, defense: 64, cardio: 68 },
  { striking: 62, wrestling: 61, ground: 60, defense: 90, cardio: 66 },
  { striking: 65, wrestling: 62, ground: 60, defense: 64, cardio: 90 },
  { striking: 78, wrestling: 77, ground: 76, defense: 77, cardio: 78 },
]
const nicknameCoverage = countries.map((country, countryIndex) => {
  const nicknames = new Set<string>()
  for (let seed = 1; seed <= 36; seed += 1) {
    for (const domains of nicknameDomainSamples) nicknames.add(pickFighterNickname(country.id, domains, seed * 997 + countryIndex * 131))
  }
  return { country: country.title, uniqueNicknamesSampled: nicknames.size, examples: [...nicknames].slice(0, 8) }
})
if (nicknameCoverage.some((country) => country.uniqueNicknamesSampled < 12)) throw new Error('La banque de surnoms manque de variété pour au moins un pays.')

if (badgeBalance.sportGrowthRange[1] > 1.18 || badgeBalance.readinessGrowthRange[1] > 1.14 || badgeBalance.mediaGrowthRange[1] > 1.35) {
  throw new Error('Un cumul de badges dépasse les plafonds anti-snowball.')
}

const signatureEntropy = entropyIndex(signatureCounts.values(), total)
const traitEntropy = entropyIndex(traitProfileCounts.values(), total)
const personalityEntropy = entropyIndex(personalityProfileCounts.values(), total)
const meaningfulChoiceImpact = clamp(100 - categorySpreads.filter((spread) => spread.viabilityGap < 1).length / categorySpreads.length * 100, 0, 100)
const diversificationIndex = Math.round((signatureEntropy * .45 + traitEntropy * .25 + personalityEntropy * .2 + meaningfulChoiceImpact * .1) * 10) / 10

const report = {
  generatedAt: new Date().toISOString(),
  dimensions: {
    countries: countries.length,
    sportingBackgrounds: fightingStyles.length,
    weightClasses: getWeightClasses(fightingStyles[0]).length,
    origins: origins.length,
    adolescences: adolescences.length,
    entourages: familyEntourages.length,
    amateurClubs: getAmateurStarts(fightingStyles[0]).length,
    selectableCombinations: total,
    combinationsIncludingRareTraitStates: total * 8,
  },
  viability: {
    technicallySummitReachable: viable,
    unreachable: total - viable,
    reachabilityPercent: Math.round(viable / total * 1000) / 10,
    unfavorableNaturalPotentialReachable,
    meritProtectedReachable,
    overallRange: [minimumOverall, maximumOverall],
    averageViabilityIndex: Math.round(averageViability * 10) / 10,
    viabilityStandardDeviation: Math.round(viabilityStdDev * 10) / 10,
    naturalPotential80ChanceRange: [Math.round(minimumPotential80Chance * 1000) / 10, Math.round(maximumPotential80Chance * 1000) / 10],
    rngDominanceRatio: Math.round(25 / Math.max(1, maximumOverall - minimumOverall) * 10) / 10,
    rngDominanceExplanation: 'Amplitude du tirage de potentiel (25) divisée par l’écart d’overall entre toutes les créations.',
    weakestPath,
    strongestPath,
    safetyNets: {
      meritPotentialFloor: 88,
      promisingProspectPotential: 98,
      promisingProspectCondition: '8-0 amateur et au moins 4 finitions',
    },
  },
  diversification: {
    index: diversificationIndex,
    effectiveGameplaySignatures: signatureCounts.size,
    uniqueInitialTraitProfiles: traitProfileCounts.size,
    uniquePersonalityProfiles: personalityProfileCounts.size,
    effectiveSignatureEntropy: signatureEntropy,
    traitEntropy,
    personalityEntropy,
    meaningfulChoiceImpact,
    formula: '45 % signatures de gameplay + 25 % profils statistiques + 20 % personnalités + 10 % impact mesurable des catégories',
  },
  categorySpreads,
  careerPathLeaders,
  badgeBalance,
  nicknameCoverage,
  categoryResults,
}

const outputPath = resolve('work', 'creation-path-panel-report.json')
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
console.log(JSON.stringify(process.argv.includes('--full') ? report : {
  report: outputPath,
  dimensions: report.dimensions,
  viability: report.viability,
  diversification: report.diversification,
  categorySpreads: report.categorySpreads,
  careerPathLeaders: report.careerPathLeaders,
  badgeBalance: report.badgeBalance,
  nicknameCoverage: report.nicknameCoverage,
}, null, 2))
