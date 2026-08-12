import { buildAdultCareerArc } from '../src/adultCareerData'
import { adolescences, calculateTraits, countries, familyEntourages, fightingStyles, getAmateurStarts, origins } from '../src/gameData'
import { generatePhysicalProfile, getWeightClasses } from '../src/physicalData'
import { initializeRandom } from '../src/random'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

const professionalStyles = new Set(['mma', 'boxing', 'muay-thai', 'kickboxing', 'bjj'])
const country = countries.find((item) => item.id === 'france')!
const origin = origins[0]
const adolescence = adolescences[0]
const entourage = familyEntourages[0]

for (const style of fightingStyles) {
  initializeRandom(20260810)
  const amateurStart = getAmateurStarts(style)[0]
  const physical = generatePhysicalProfile(getWeightClasses(style)[0])
  const traits = calculateTraits([country, style, origin, adolescence, entourage, amateurStart])
  const background = { country, style, homeCity: country.cities[0], origin, adolescence, entourage, amateurStart, physical }
  const baseContext = {
    background,
    style,
    traits,
    secondarySports: [],
    currentPath: amateurStart.title,
    mmaPathUnlocked: false,
    isProfessional: false,
    contractStatus: 'none' as const,
    money: 900,
    sportingNotoriety: 12,
    mediaNotoriety: 4,
  }

  const firstEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 4, losses: 0 },
    choiceHistory: [],
  })
  const firstOffer = firstEvents.find((event) => event.id === 'adult-first-contract')
  const firstOrganization = firstOffer?.choices[0].newPath?.split(' · ')[0]
  const firstRefusal = firstOffer?.choices.find((choice) => choice.id === 'contract-refuse')
  assert((firstRefusal?.resources?.reputation ?? 0) <= -4, `${style.title}: refuser le premier contrat doit avoir une conséquence visible.`)

  const strongEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 8, losses: 1 },
    choiceHistory: ['contract-refuse'],
  })
  const strongOffer = strongEvents.find((event) => event.id === 'adult-contract-second')
  assert(Boolean(strongOffer), `${style.title}: la deuxième offre doit arriver après un premier refus.`)
  assert(strongOffer?.title === 'Une offre nettement supérieure', `${style.title}: une série gagnante doit améliorer la deuxième offre.`)
  assert(Boolean(strongOffer?.choices[0].activatesContract), `${style.title}: signer doit activer le contrat.`)
  assert(Boolean(strongOffer?.choices[0].startsProfessionalCareer) === professionalStyles.has(style.id), `${style.title}: le statut professionnel doit respecter la discipline.`)
  const secondOrganization = strongOffer?.choices[0].newPath?.split(' · ')[0]
  assert(firstOrganization !== secondOrganization, `${style.title}: une organisation refusée ne doit pas proposer immédiatement le même contrat.`)

  const difficultEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 3, losses: 4 },
    choiceHistory: ['contract-refuse'],
  })
  const difficultOffer = difficultEvents.find((event) => event.id === 'adult-contract-second')
  assert(difficultOffer?.title === 'Une offre sous conditions', `${style.title}: les défaites doivent réduire la qualité de la deuxième offre.`)
  assert((difficultOffer?.choices[0].resources?.money ?? 0) < (strongOffer?.choices[0].resources?.money ?? 0), `${style.title}: l'offre difficile doit être moins rémunératrice.`)

  const finalEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 10, losses: 2 },
    choiceHistory: ['contract-refuse', 'contract-second-refuse'],
  })
  const finalOffer = finalEvents.find((event) => event.id === 'adult-contract-final')
  assert(Boolean(finalOffer), `${style.title}: un deuxième refus doit ouvrir une dernière relance.`)
  const finalOrganization = finalOffer?.choices[0].newPath?.split(' · ')[0]
  assert(finalOrganization !== secondOrganization, `${style.title}: la dernière relance doit venir d'une autre organisation.`)
  const finalRefusal = finalOffer?.choices.find((choice) => choice.id === 'contract-final-refuse')
  assert((finalRefusal?.resources?.reputation ?? 0) <= -8, `${style.title}: refuser trois offres doit lourdement affecter la réputation.`)

  const activeEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 10, losses: 2 },
    contractStatus: 'active',
    choiceHistory: ['contract-refuse'],
  })
  assert(!activeEvents.some((event) => event.id === 'adult-contract-second' || event.id === 'adult-contract-final'), `${style.title}: aucun doublon de contrat ne doit apparaître avec un contrat actif.`)
}

console.log('✓ Relances de contrat validées pour toutes les disciplines')
