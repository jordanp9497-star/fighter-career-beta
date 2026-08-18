import { canAffordCareerRelocation, getCareerRelocationCostMultiplier, getCareerRelocationReserve } from '../src/mmaCareerInvestments'

const careers = Math.max(1, Number(process.env.MMA_EARLY_ECONOMY_COUNT ?? 100_000))
const purses = [100, 100, 175, 175, 300, 300, 1_500, 1_500]

function randomFactory(seed: number) {
  let state = seed >>> 0
  return () => ((state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0) / 0x1_0000_0000)
}

type Result = {
  firstFourWins: number
  finalCash: number
  premiumCamps: number
  couldAffordFirstRelocation: boolean
  couldAffordSecondRelocation: boolean
}

function simulate(index: number): Result {
  const random = randomFactory(2_026_081_8 ^ Math.imul(index + 1, 2_654_435_761))
  let cash = 600
  let firstFourWins = 0
  let premiumCamps = 0
  let relocations = 0
  let couldAffordFirstRelocation = false
  let couldAffordSecondRelocation = false

  for (let fight = 0; fight < purses.length; fight += 1) {
    const purse = purses[fight]
    const premiumCampCost = Math.max(220, Math.round(purse * .28))
    const routineCampCost = Math.max(60, Math.round(purse * .08))
    const relocationCost = Math.round(Math.max(1_500, purse * .75) * getCareerRelocationCostMultiplier(relocations))
    const reserve = getCareerRelocationReserve(purse, Math.max(120, purse * .14))
    if (cash >= premiumCampCost + reserve && random() < .42) {
      cash -= premiumCampCost
      premiumCamps += 1
    } else if (cash >= routineCampCost && random() < .7) {
      cash -= routineCampCost
    }

    const won = random() < .62
    if (fight < 4 && won) firstFourWins += 1
    cash += purse * (won ? 2 : 1)

    const relocationAffordable = canAffordCareerRelocation(cash, relocationCost, reserve)
    if (fight === 5) couldAffordFirstRelocation = relocationAffordable
    if (fight === 7 && relocations === 1) couldAffordSecondRelocation = relocationAffordable
    if ((fight === 5 || fight === 7) && relocationAffordable && random() < .3) {
      cash -= relocationCost
      relocations += 1
    }
    cash = Math.max(0, Math.round(cash))
  }

  return { firstFourWins, finalCash: cash, premiumCamps, couldAffordFirstRelocation, couldAffordSecondRelocation }
}

const results = Array.from({ length: careers }, (_, index) => simulate(index))
const dominantStarts = results.filter((result) => result.firstFourWins === 4)
const difficultStarts = results.filter((result) => result.firstFourWins <= 2)
const summarize = (panel: Result[]) => ({
  careers: panel.length,
  averageCashAfterEightFights: Math.round(panel.reduce((sum, result) => sum + result.finalCash, 0) / Math.max(1, panel.length)),
  premiumCampsPerCareer: Math.round(panel.reduce((sum, result) => sum + result.premiumCamps, 0) / Math.max(1, panel.length) * 100) / 100,
  firstRelocationAffordablePercent: Math.round(panel.filter((result) => result.couldAffordFirstRelocation).length / Math.max(1, panel.length) * 10_000) / 100,
  secondRelocationAffordablePercent: Math.round(panel.filter((result) => result.couldAffordSecondRelocation).length / Math.max(1, panel.length) * 10_000) / 100,
})

console.log(JSON.stringify({ careers, all: summarize(results), dominantStarts: summarize(dominantStarts), difficultStarts: summarize(difficultStarts) }, null, 2))
