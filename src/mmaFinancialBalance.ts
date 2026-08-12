export type SpendingProfile = 'Économe' | 'Bon vivant' | 'Dépensier' | 'Flambeur'

export function getPassiveInvestmentAnnualReturn(stageIndex: number, notoriety: number, assetCount: number) {
  const sportingAccess = stageIndex >= 8 ? .04 : stageIndex >= 6 ? .03 : stageIndex >= 5 ? .018 : 0
  const fameAccess = notoriety >= 95 ? .04 : notoriety >= 80 ? .025 : notoriety >= 60 ? .014 : 0
  const diversification = Math.min(.04, Math.max(0, assetCount) * .006)
  return Math.min(.2, .06 + sportingAccess + fameAccess + diversification)
}

export function getLuxuryExpenseAmount(cash: number, currentPurse: number, cashShare: number, purseMultiple: number, minimum: number) {
  if (cash <= 0) return 0
  const affordableMinimum = Math.min(cash * .08, minimum)
  return Math.max(0, Math.round(Math.min(cash * cashShare, Math.max(affordableMinimum, currentPurse * purseMultiple))))
}

export function getSpendingProfile(luxuryChoices: number, luxurySpending: number): SpendingProfile {
  if (luxuryChoices >= 6 || luxurySpending >= 5_000_000) return 'Flambeur'
  if (luxuryChoices >= 3 || luxurySpending >= 250_000) return 'Dépensier'
  if (luxuryChoices >= 1 || luxurySpending > 0) return 'Bon vivant'
  return 'Économe'
}
