import { writeFileSync } from 'node:fs'
import { buildAdultCareerArc } from '../src/adultCareerData'
import { careerEvents, type CareerChoice, type CareerEvent, type TendencyKey } from '../src/careerData'
import { getCareerTrack } from '../src/careerProgression'
import {
  adolescences,
  calculateTraits,
  countries,
  familyEntourages,
  fightingStyles,
  getAmateurStarts,
  origins,
  traitLabels,
  type ChoiceItem,
  type FightingStyle,
  type TraitScores,
} from '../src/gameData'
import { buildCareerEvents, type CareerBackground } from '../src/personalizedEvents'
import { generatePhysicalProfile, getWeightClasses } from '../src/physicalData'
import { buildPrimeCareerArc } from '../src/primeCareerData'
import { initializeRandom } from '../src/random'
import { buildVeteranCareerArc } from '../src/veteranCareerData'

type ChoiceVariant = 'Réponse' | 'Après victoire' | 'Après défaite'

interface CatalogRow {
  arc: string
  context: string
  year: number
  category: string
  eventId: string
  title: string
  question: string
  variant: ChoiceVariant
  choiceId: string
  answer: string
  immediateResult: string
  winResult: string
  lossResult: string
  traitEffects: string
  resourceEffects: string
  tendencies: string
  conditions: string
  rewrittenAnswer: string
  rewrittenResult: string
}

interface CreationRow {
  step: string
  parent: string
  id: string
  choice: string
  description: string
  detail: string
  effects: string
  rewrittenChoice: string
  rewrittenDescription: string
}

const resourceLabels: Record<string, string> = {
  money: 'Argent',
  health: 'Santé',
  fatigue: 'Fatigue',
  morale: 'Moral',
  family: 'Famille',
  reputation: 'Réputation',
}

const tendencyLabels: Record<TendencyKey, string> = {
  workEthic: 'Travail',
  analysis: 'Analyse',
  risk: 'Risque',
  familyFirst: 'Famille',
  media: 'Médias',
  discretion: 'Discrétion',
  toughness: 'Dureté',
  specialization: 'Spécialisation',
  versatility: 'Polyvalence',
  professionalism: 'Professionnalisme',
  infamy: 'Infamie',
}

function formatDelta(values: Record<string, number> | undefined, labels: Record<string, string>) {
  if (!values) return ''
  return Object.entries(values)
    .filter(([, value]) => value !== 0)
    .map(([key, value]) => `${labels[key] ?? key} ${value > 0 ? '+' : ''}${value}`)
    .join(' · ')
}

function choiceConditions(choice: CareerChoice) {
  const conditions: string[] = []
  if (choice.startsProfessionalCareer) conditions.push('Démarre la carrière professionnelle')
  if (choice.activatesContract) conditions.push('Active un contrat sportif')
  if (choice.opensMmaPath) conditions.push('Ouvre la voie MMA')
  if (choice.secondarySport) conditions.push(`Ajoute ${choice.secondarySport}`)
  if (choice.newStyleId) conditions.push(`Change de discipline vers ${choice.newStyleId}`)
  if (choice.newPath) conditions.push(`Nouvelle voie : ${choice.newPath}`)
  if (choice.fight) conditions.push(`Combat : ${choice.fight.opponent} (${choice.fight.opponentRating})`)
  if (choice.moneyCurrency) conditions.push(`Devise : ${choice.moneyCurrency}`)
  return conditions.join(' · ')
}

const rows = new Map<string, CatalogRow & { contexts: Set<string> }>()

function addChoice(arc: string, context: string, event: CareerEvent, variant: ChoiceVariant, choice: CareerChoice) {
  const key = [arc, event.id, variant, choice.id, choice.text].join('|')
  const existing = rows.get(key)
  if (existing) {
    existing.contexts.add(context)
    return
  }
  rows.set(key, {
    arc,
    context,
    contexts: new Set([context]),
    year: event.year,
    category: event.category,
    eventId: event.id,
    title: event.title,
    question: event.prompt,
    variant,
    choiceId: choice.id,
    answer: choice.text,
    immediateResult: choice.result,
    winResult: choice.winResult ?? '',
    lossResult: choice.lossResult ?? '',
    traitEffects: formatDelta(choice.effects, traitLabels),
    resourceEffects: formatDelta(choice.resources, resourceLabels),
    tendencies: formatDelta(choice.tendencies, tendencyLabels),
    conditions: choiceConditions(choice),
    rewrittenAnswer: '',
    rewrittenResult: '',
  })
}

function addEvents(arc: string, context: string, events: CareerEvent[]) {
  for (const event of events) {
    for (const choice of event.choices) addChoice(arc, context, event, 'Réponse', choice)
    for (const choice of event.winChoices ?? []) addChoice(arc, context, event, 'Après victoire', choice)
    for (const choice of event.lossChoices ?? []) addChoice(arc, context, event, 'Après défaite', choice)
  }
}

function background(countryIndex: number, style: FightingStyle, origin: ChoiceItem, adolescence: ChoiceItem, entourage: ChoiceItem, amateurStart: ChoiceItem): CareerBackground {
  const country = countries[countryIndex]
  initializeRandom(1000 + countryIndex * 97 + fightingStyles.indexOf(style) * 17)
  return {
    country,
    style,
    homeCity: country.cities[0],
    origin,
    adolescence,
    entourage,
    amateurStart,
    physical: generatePhysicalProfile(getWeightClasses(style)[0]),
  }
}

const baselineStyle = fightingStyles.find((item) => item.id === 'boxing') ?? fightingStyles[0]
const baselineOrigin = origins[0]
const baselineAdolescence = adolescences[0]
const baselineEntourage = familyEntourages[0]
const baselineStart = getAmateurStarts(baselineStyle)[0]

addEvents('16–18 ans', 'Événements communs', careerEvents)

for (let countryIndex = 0; countryIndex < countries.length; countryIndex += 1) {
  const candidate = background(countryIndex, baselineStyle, baselineOrigin, baselineAdolescence, baselineEntourage, baselineStart)
  addEvents('16–18 ans', `Pays : ${candidate.country.title}`, buildCareerEvents(candidate))
}

for (const style of fightingStyles) {
  const start = getAmateurStarts(style)[0]
  const candidate = background(0, style, baselineOrigin, baselineAdolescence, baselineEntourage, start)
  addEvents('16–18 ans', `Discipline : ${style.title}`, buildCareerEvents(candidate))
}

for (const origin of origins) {
  const candidate = background(0, baselineStyle, origin, baselineAdolescence, baselineEntourage, baselineStart)
  addEvents('16–18 ans', `Origine : ${origin.title}`, buildCareerEvents(candidate))
}

for (const adolescence of adolescences) {
  for (let seedIndex = 0; seedIndex < 5; seedIndex += 1) {
    initializeRandom(3000 + seedIndex)
    const candidate = background(0, baselineStyle, baselineOrigin, adolescence, baselineEntourage, baselineStart)
    addEvents('16–18 ans', `Adolescence : ${adolescence.title}`, buildCareerEvents(candidate))
  }
}

for (const entourage of familyEntourages) {
  const candidate = background(0, baselineStyle, baselineOrigin, baselineAdolescence, entourage, baselineStart)
  addEvents('16–18 ans', `Entourage : ${entourage.title}`, buildCareerEvents(candidate))
}

for (const style of fightingStyles) {
  for (const amateurStart of getAmateurStarts(style)) {
    const candidate = background(0, style, baselineOrigin, baselineAdolescence, baselineEntourage, amateurStart)
    addEvents('16–18 ans', `Débuts : ${style.title} / ${amateurStart.title}`, buildCareerEvents(candidate))
  }
}

const traitLevels = [45, 68, 88]
const adultRecords = [
  { label: 'parcours difficile', record: { wins: 3, losses: 4 } },
  { label: 'parcours régulier', record: { wins: 6, losses: 3 } },
  { label: 'parcours dominant', record: { wins: 9, losses: 1 } },
]

function traitsAt(level: number, notoriety: number): TraitScores {
  return Object.fromEntries(Object.keys(traitLabels).map((key) => [key, key === 'notoriety' ? notoriety : level])) as TraitScores
}

for (let countryIndex = 0; countryIndex < countries.length; countryIndex += 1) {
  for (const style of fightingStyles) {
    const amateurStart = getAmateurStarts(style)[0]
    const fighterBackground = background(countryIndex, style, baselineOrigin, baselineAdolescence, baselineEntourage, amateurStart)
    for (const [recordIndex, recordContext] of adultRecords.entries()) {
      const contextBase = {
        background: fighterBackground,
        style,
        traits: traitsAt(traitLevels[recordIndex], recordIndex === 2 ? 72 : 18 + recordIndex * 20),
        record: recordContext.record,
        secondarySports: recordIndex === 2 ? ['Jiu-jitsu brésilien'] : [],
        currentPath: amateurStart.title,
        mmaPathUnlocked: recordIndex === 2,
        isProfessional: recordIndex > 0,
        contractStatus: recordIndex > 0 ? 'active' as const : 'none' as const,
        money: recordIndex === 2 ? 180000 : recordIndex === 1 ? 18000 : 700,
        sportingNotoriety: recordIndex === 2 ? 75 : 20 + recordIndex * 20,
        mediaNotoriety: recordIndex === 2 ? 65 : 8 + recordIndex * 12,
      }
      for (let seedIndex = 0; seedIndex < 8; seedIndex += 1) {
        initializeRandom(5000 + countryIndex * 1000 + fightingStyles.indexOf(style) * 100 + recordIndex * 10 + seedIndex)
        addEvents('18–25 ans', `${fighterBackground.country.title} · ${style.title} · ${recordContext.label}`, buildAdultCareerArc(contextBase))
      }

      if (recordIndex !== 1) {
        initializeRandom(6100 + countryIndex * 100 + fightingStyles.indexOf(style))
        addEvents('18–25 ans', `${fighterBackground.country.title} · ${style.title} · premier contrat refusé`, buildAdultCareerArc({
          ...contextBase,
          isProfessional: false,
          contractStatus: 'none',
          choiceHistory: ['contract-refuse'],
        }))
      }
      if (recordIndex === 2) {
        initializeRandom(7200 + countryIndex * 100 + fightingStyles.indexOf(style))
        addEvents('18–25 ans', `${fighterBackground.country.title} · ${style.title} · deux contrats refusés`, buildAdultCareerArc({
          ...contextBase,
          isProfessional: false,
          contractStatus: 'none',
          choiceHistory: ['contract-refuse', 'contract-second-refuse'],
        }))
      }
    }
  }
}

const tendencies: Partial<Record<TendencyKey, number>> = {
  workEthic: 5,
  analysis: 5,
  risk: 5,
  familyFirst: 5,
  media: 5,
  discretion: 5,
  toughness: 5,
  specialization: 5,
  versatility: 5,
  professionalism: 5,
  infamy: 5,
}

for (const style of fightingStyles) {
  const amateurStart = getAmateurStarts(style)[0]
  const fighterBackground = background(0, style, baselineOrigin, baselineAdolescence, baselineEntourage, amateurStart)
  const track = getCareerTrack(style)
  const primeVariants = [
    { label: 'stagnation', level: 48, notoriety: 22, record: { wins: 5, losses: 6 }, money: 2500, levelIndex: 0 },
    { label: 'ascension', level: 72, notoriety: 65, record: { wins: 14, losses: 4 }, money: 140000, levelIndex: Math.floor(track.length / 2) },
    { label: 'élite', level: 92, notoriety: 96, record: { wins: 25, losses: 2 }, money: 5500000, levelIndex: track.length - 1 },
  ]
  for (const variant of primeVariants) {
    for (let seedIndex = 0; seedIndex < 30; seedIndex += 1) {
      initializeRandom(9000 + fightingStyles.indexOf(style) * 1000 + seedIndex)
      addEvents('25–30 ans', `${style.title} · ${variant.label}`, buildPrimeCareerArc({
        background: fighterBackground,
        style,
        traits: traitsAt(variant.level, variant.notoriety),
        record: variant.record,
        secondarySports: variant.label === 'stagnation' ? [] : ['Jiu-jitsu brésilien'],
        currentPath: amateurStart.title,
        mmaPathUnlocked: variant.label !== 'stagnation',
        isProfessional: true,
        contractStatus: 'active',
        money: variant.money,
        sportingNotoriety: variant.notoriety,
        mediaNotoriety: variant.notoriety - 8,
        tendencies,
        choiceHistory: variant.label === 'élite' ? ['prime-rival-humiliate', 'street-fight-intervene'] : [],
        careerLevel: track[Math.min(variant.levelIndex, track.length - 1)],
      }))
    }
  }
}

for (const style of fightingStyles) {
  const amateurStart = getAmateurStarts(style)[0]
  const fighterBackground = background(0, style, baselineOrigin, baselineAdolescence, baselineEntourage, amateurStart)
  const track = getCareerTrack(style)
  const veteranVariants = [
    { label: 'carrière fragile', level: 55, notoriety: 28, record: { wins: 10, losses: 13 }, money: 8000, score: 58 },
    { label: 'carrière notable', level: 76, notoriety: 68, record: { wins: 22, losses: 8 }, money: 320000, score: 82 },
    { label: 'légende fortunée', level: 94, notoriety: 98, record: { wins: 38, losses: 3 }, money: 18000000, score: 98 },
  ]
  for (const variant of veteranVariants) {
    for (let seedIndex = 0; seedIndex < 25; seedIndex += 1) {
      initializeRandom(14000 + fightingStyles.indexOf(style) * 1000 + seedIndex)
      addEvents('30–40 ans puis vétéran dès 41 ans', `${style.title} · ${variant.label}`, buildVeteranCareerArc({
        background: fighterBackground,
        style,
        traits: traitsAt(variant.level, variant.notoriety),
        record: variant.record,
        secondarySports: ['Jiu-jitsu brésilien'],
        currentPath: amateurStart.title,
        mmaPathUnlocked: true,
        isProfessional: true,
        contractStatus: 'active',
        money: variant.money,
        sportingNotoriety: variant.notoriety,
        mediaNotoriety: Math.max(0, variant.notoriety - 5),
        tendencies,
        choiceHistory: [],
        careerLevel: track[track.length - 1],
        honoursCount: variant.label === 'légende fortunée' ? 7 : 2,
        internationalWins: variant.label === 'légende fortunée' ? 15 : 3,
        careerLevelProgress: variant.label === 'légende fortunée' ? 1 : 0.6,
        legacyScoreOverride: variant.score,
        destinyTier: variant.label === 'légende fortunée' ? 'god-roll' : 'standard',
      }))
    }
  }
}

const creationRows: CreationRow[] = []

function addCreation(step: string, parent: string, item: ChoiceItem) {
  creationRows.push({
    step,
    parent,
    id: item.id,
    choice: item.title,
    description: item.description,
    detail: item.detail ?? '',
    effects: formatDelta(item.effects, traitLabels),
    rewrittenChoice: '',
    rewrittenDescription: '',
  })
}

for (const country of countries) addCreation('Pays', '', country)
for (const style of fightingStyles) addCreation('Style de base', '', style)
for (const origin of origins) addCreation('Origine', '', origin)
for (const adolescence of adolescences) addCreation('Adolescence', '', adolescence)
for (const entourage of familyEntourages) addCreation('Entourage', '', entourage)
for (const style of fightingStyles) {
  for (const amateurStart of getAmateurStarts(style)) addCreation('Débuts amateurs', style.title, amateurStart)
  for (const weightClass of getWeightClasses(style)) addCreation('Catégorie de poids', style.title, weightClass)
}

const careerRows = [...rows.values()]
  .map(({ contexts, ...row }) => ({ ...row, context: [...contexts].slice(0, 12).join(' | ') + (contexts.size > 12 ? ` | +${contexts.size - 12} autres contextes` : '') }))
  .sort((left, right) => left.arc.localeCompare(right.arc, 'fr') || left.year - right.year || left.eventId.localeCompare(right.eventId, 'fr') || left.choiceId.localeCompare(right.choiceId, 'fr'))

writeFileSync('work/question-catalog.json', JSON.stringify({
  generatedAt: new Date().toISOString(),
  careerRows,
  creationRows,
  summary: {
    careerAnswers: careerRows.length,
    uniqueQuestions: new Set(careerRows.map((row) => `${row.arc}|${row.eventId}|${row.question}`)).size,
    creationChoices: creationRows.length,
  },
}, null, 2), 'utf8')

console.log(`✓ ${careerRows.length} réponses de carrière exportées`)
console.log(`✓ ${creationRows.length} choix de création exportés`)
