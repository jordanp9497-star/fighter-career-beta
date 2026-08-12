import { getDecisionFollowerDelta, getFightFollowerDelta, getFollowerCount } from '../src/followers'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

const highAudience = 18_000_000
const trainingLoss = getDecisionFollowerDelta({
  category: 'Entraînement',
  notorietyDelta: -4,
  buzz: -10,
  stageIndex: 8,
  currentFollowers: highAudience,
})
assert(trainingLoss === 0, `Un entraînement a modifié l'audience de ${trainingLoss}.`)

const recoveryLoss = getDecisionFollowerDelta({
  category: 'Récupération',
  notorietyDelta: -2,
  stageIndex: 6,
  currentFollowers: 8_000_000,
})
assert(recoveryLoss === 0, `Une récupération a modifié l'audience de ${recoveryLoss}.`)

const samples = [
  ['Amateur, décision', getFightFollowerDelta({ stageIndex: 1, currentFollowers: 2_000, won: true })],
  ['National, finish', getFightFollowerDelta({ stageIndex: 3, currentFollowers: 20_000, won: true, finish: true })],
  ['GFL, finish spectaculaire', getFightFollowerDelta({ stageIndex: 5, currentFollowers: 600_000, won: true, finish: true, spectacular: true })],
  ['UTC classé, finish spectaculaire', getFightFollowerDelta({ stageIndex: 6, currentFollowers: 5_000_000, won: true, finish: true, spectacular: true })],
  ['Ceinture GFL', getFightFollowerDelta({ stageIndex: 5, currentFollowers: 900_000, won: true, titleFight: true, championshipWon: true })],
  ['Ceinture UTC', getFightFollowerDelta({ stageIndex: 6, currentFollowers: 8_000_000, won: true, titleFight: true, championshipWon: true })],
  ['Ceinture BMF', getFightFollowerDelta({ stageIndex: 6, currentFollowers: 12_000_000, won: true, titleFight: true, championshipWon: true, specialChampionship: 'bmf' })],
  ['Gala mondial', getFightFollowerDelta({ stageIndex: 8, currentFollowers: 20_000_000, won: true, titleFight: true, championshipWon: true, specialFight: 'boxing-gala' })],
] as const

for (let stageIndex = 0; stageIndex <= 8; stageIndex += 1) {
  for (const won of [false, true]) {
    for (const finish of [false, true]) {
      for (const spectacular of [false, true]) {
        const delta = getFightFollowerDelta({ stageIndex, currentFollowers: highAudience, won, finish, spectacular })
        assert(Math.abs(delta) < 1_000_000, `Combat sans ceinture à sept chiffres : stage ${stageIndex}, delta ${delta}.`)
      }
    }
  }
}

assert(samples[0][1] < 10_000, 'Un combat amateur donne déjà trop d’abonnés.')
assert(samples[2][1] < 1_000_000 && samples[3][1] < 1_000_000, 'Un combat majeur sans ceinture dépasse un million.')
assert(samples[4][1] >= 1_000_000 && samples[5][1] >= 1_000_000, 'Une victoire pour une ceinture doit pouvoir dépasser un million.')
assert(getFollowerCount(100) >= 20_000_000, 'Une notoriété maximale doit toujours illustrer une audience de légende.')

console.table(samples.map(([contexte, gain]) => ({ contexte, gain })))
console.log('AUDIT ABONNÉS OK · entraînement neutre · aucun combat ordinaire à sept chiffres · millions réservés aux titres.')
