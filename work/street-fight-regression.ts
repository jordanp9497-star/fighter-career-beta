import { strict as assert } from 'node:assert'
import { adolescences, calculateTraits, countries, familyEntourages, fightingStyles, getAmateurStarts, origins, traitLabels, type TraitScores } from '../src/gameData'
import { buildCareerEvents, isStreetFightBackground, type CareerBackground } from '../src/personalizedEvents'
import { estimateFightWinChance, getArchetypeSignatureQuestion, getCareerBiography, getDomains, getStreetAuditionOpponentRating, getStreetOriginQuestion, getStreetProbationOpponentRating, getStreetReturnCashPrize, isStreetCareerBackground } from '../src/MmaCareerGame'
import { getFollowerCount } from '../src/followers'

const mma = fightingStyles.find((style) => style.id === 'mma-school')!
const background: CareerBackground = {
  country: countries.find((country) => country.id === 'france')!,
  style: mma,
  homeCity: 'Paris',
  origin: origins.find((choice) => choice.id === 'popular-neighborhood')!,
  adolescence: adolescences.find((choice) => choice.id === 'rebel')!,
  entourage: familyEntourages.find((choice) => choice.id === 'neighborhood-circle')!,
  amateurStart: getAmateurStarts(mma).find((choice) => choice.id === 'neighborhood-club')!,
  physical: {} as CareerBackground['physical'],
}

const events = buildCareerEvents(background)
assert.equal(events.filter((event) => event.id.startsWith('street-fight-')).length, 3)
assert.equal(events.some((event) => ['under-pressure', 'short-notice', 'regional-championship'].includes(event.id)), false)
assert.match(events.find((event) => event.id === 'street-agent-scout')!.prompt, /agent curieux des combats de rue/i)
assert.equal(events.find((event) => event.id === 'street-first-pro-contract')!.choices.filter((choice) => choice.startsProfessionalCareer).length, 2)

const conventionalBackground = {
  ...background,
  amateurStart: getAmateurStarts(mma).find((choice) => choice.id === 'specialist-school')!,
}
assert.equal(isStreetFightBackground(conventionalBackground), false)
assert.equal(isStreetCareerBackground(background), true)
assert.equal(isStreetCareerBackground(conventionalBackground), false)

const recoveryQuestion = getStreetOriginQuestion({
  streetRecord: { wins: 1, losses: 2 },
  eventHistory: [],
} as never, 'Paris')
assert.equal(recoveryQuestion.eventId, 'street-mandatory-recovery')
assert.equal(recoveryQuestion.category, 'Récupération')
assert.equal(recoveryQuestion.choices.every((choice) => choice.fatigue <= -30), true)
const scoutQuestion = getStreetOriginQuestion({
  streetRecord: { wins: 1, losses: 2 },
  eventHistory: ['street-mandatory-recovery'],
} as never, 'Paris')
assert.equal(scoutQuestion.eventId, 'street-agent-scout')

const streetTraits = calculateTraits([background.country, background.style, background.origin, background.adolescence, background.entourage, background.amateurStart])
const streetDomains = getDomains(streetTraits)
const streetOverall = Math.round(Object.values(streetDomains).reduce((total, value) => total + value, 0) / Object.values(streetDomains).length)
const auditionRatings = {
  instinct: getStreetAuditionOpponentRating(streetOverall, 'instinct'),
  prepare: getStreetAuditionOpponentRating(streetOverall, 'prepare'),
  entourage: getStreetAuditionOpponentRating(streetOverall, 'entourage'),
}
assert.ok(auditionRatings.prepare <= auditionRatings.entourage && auditionRatings.entourage <= auditionRatings.instinct)
assert.ok(Math.max(...Object.values(auditionRatings)) <= 62)

const auditionChances = (['Striker', 'Lutteur', 'Grappler', 'Complet'] as const).map((archetype) => estimateFightWinChance(
  background.style.id,
  streetDomains,
  auditionRatings.prepare,
  archetype,
  78,
  28,
  streetTraits.confidence,
  65,
  [],
  3,
))
assert.ok(Math.min(...auditionChances) >= 35, `L'audition préparée reste trop punitive : ${auditionChances.join(', ')} %`)
assert.ok(Math.max(...auditionChances) <= 75, `L'audition préparée devient automatique : ${auditionChances.join(', ')} %`)

const firstProbationRating = getStreetProbationOpponentRating(streetOverall + 2, 0)
const secondProbationRating = getStreetProbationOpponentRating(streetOverall + 3, 1)
assert.ok(firstProbationRating >= 58 && firstProbationRating <= 61)
assert.ok(secondProbationRating > firstProbationRating && secondProbationRating <= 63)
const firstProbationChances = (['Striker', 'Lutteur', 'Grappler', 'Complet'] as const).map((archetype) => estimateFightWinChance(
  background.style.id,
  streetDomains,
  firstProbationRating,
  archetype,
  82,
  25,
  streetTraits.confidence,
  68,
  [],
  3,
))
assert.ok(Math.min(...firstProbationChances) >= 20, `Le premier combat probatoire recrée une impasse : ${firstProbationChances.join(', ')} %`)
assert.ok(Math.max(...firstProbationChances) <= 78, `Le premier combat probatoire est trop facile : ${firstProbationChances.join(', ')} %`)

assert.equal(getStreetReturnCashPrize(5, 60_000), 400_000)
assert.equal(getStreetReturnCashPrize(6, 400_000), 2_000_000)

assert.ok(getFollowerCount(50) > getFollowerCount(20))
assert.ok(getFollowerCount(80) > getFollowerCount(50))
assert.ok(getFollowerCount(100) >= 20_000_000)

const signatureIds = ['model-student', 'obsessive', 'observer', 'natural-leader', 'balanced-life']
const signatureEvents = signatureIds.map((id) => getArchetypeSignatureQuestion(id, 5, 80_000)!)
assert.equal(signatureEvents.every((event) => event.choices.length === 3), true)
assert.equal(new Set(signatureEvents.map((event) => event.eventId)).size, signatureIds.length)
assert.equal(signatureEvents.every((event) => event.choices.every((choice) => Object.values(choice.effects ?? {}).filter((value) => value > 0).reduce((total, value) => total + value, 0) <= 6)), true)
assert.equal(signatureEvents.every((event) => event.choices.every((choice) => Math.max(0, choice.money ?? 0) <= 120_000)), true)
assert.equal(getArchetypeSignatureQuestion('rebel', 5, 80_000), null)

const biography = getCareerBiography(
  { firstName: 'Jordan', lastName: 'Morel', age: 18 } as never,
  background as never,
  {
    careerId: 'street-legend-test',
    stageIndex: 6,
    record: { amateurWins: 0, amateurLosses: 0, proWins: 22, proLosses: 4, kos: 10, submissions: 3 },
    traits: { ...Object.keys(traitLabels).reduce((traits, key) => ({ ...traits, [key]: 72 }), {} as TraitScores), notoriety: 82 },
    finances: { cash: 3_000_000, investments: 2_000_000, careerEarnings: 8_000_000, careerExpenses: 3_000_000 },
    careerStats: { peakStageIndex: 6, bestPrivateRank: 1, bestUtcRank: 8, belts: ['Ceinture GFL'], titleDefenses: 1, sponsorshipIncome: 900_000, biggestPurse: 450_000, titleReigns: [] },
    fightHistory: [],
    personalMilestones: ['A refusé une fortune clandestine pour protéger sa carrière officielle'],
    badges: [],
  } as never,
  42,
  'UTC · United Titan Championship',
)
assert.equal(biography.paragraphs.length, 4)
assert.match(biography.paragraphs.join(' '), /Jordan Morel/i)
assert.match(biography.paragraphs.join(' '), /Paris/i)
assert.match(biography.paragraphs.join(' '), /rue|parkings/i)

console.log('Régression des arcs narratifs et du départ rue : validation complète.')
