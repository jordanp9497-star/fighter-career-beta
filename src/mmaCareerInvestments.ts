export const MAX_RELOCATIONS_PER_CAREER = 2

export function getCareerRelocationCostMultiplier(relocationCount = 0) {
  return relocationCount > 0 ? 1.6 : 1
}

export function getCareerRelocationReserve(currentPurse: number, standardCampCost: number) {
  return Math.max(1_000, Math.round(Math.max(currentPurse * 2, standardCampCost * 2)))
}

export function canAffordCareerRelocation(cash: number, relocationCost: number, reserve: number) {
  return cash >= relocationCost + reserve
}

export function shouldOfferCareerRelocation(relocationCount = 0, currentMonth = 0, cooldownUntil = 0) {
  return relocationCount < MAX_RELOCATIONS_PER_CAREER && currentMonth >= cooldownUntil
}

export type InvestmentRisk = 'prudent' | 'modéré' | 'élevé' | 'spéculatif'

export interface InvestmentVentureTemplate {
  key: 'local-gym' | 'real-estate' | 'fast-food' | 'stock-market' | 'crypto' | 'personal-brand' | 'management-company'
  title: string
  risk: InvestmentRisk
  durationMonths: number
  successChance: number
  successMultiplier: number
  failureMultiplier: number
  minimumStage?: number
  minimumNotoriety?: number
}

export interface InvestmentVenture extends InvestmentVentureTemplate {
  id: string
  principal: number
  openedMonth: number
  resolvesAt: number
}

export interface InvestmentOutcome {
  id: string
  title: string
  resolvedMonth: number
  success: boolean
  principal: number
  finalValue: number
  delta: number
}

export const investmentVentureTemplates: InvestmentVentureTemplate[] = [
  { key: 'local-gym', title: 'Rachat d’un club MMA local', risk: 'modéré', durationMonths: 30, successChance: .7, successMultiplier: 4.4, failureMultiplier: .5 },
  { key: 'real-estate', title: 'Portefeuille immobilier locatif', risk: 'prudent', durationMonths: 42, successChance: .84, successMultiplier: 3, failureMultiplier: .78 },
  { key: 'fast-food', title: 'Ouverture d’un fast-food franchisé', risk: 'élevé', durationMonths: 24, successChance: .52, successMultiplier: 7, failureMultiplier: .25 },
  { key: 'stock-market', title: 'Portefeuille diversifié en bourse', risk: 'prudent', durationMonths: 36, successChance: .8, successMultiplier: 3.2, failureMultiplier: .68 },
  { key: 'crypto', title: 'Position spéculative en crypto', risk: 'spéculatif', durationMonths: 18, successChance: .25, successMultiplier: 18, failureMultiplier: .05 },
  { key: 'personal-brand', title: 'Création d’une marque personnelle', risk: 'élevé', durationMonths: 30, successChance: .56, successMultiplier: 8, failureMultiplier: .3, minimumStage: 5, minimumNotoriety: 60 },
  { key: 'management-company', title: 'Agence de management de combattants', risk: 'modéré', durationMonths: 36, successChance: .68, successMultiplier: 6.5, failureMultiplier: .45, minimumStage: 6, minimumNotoriety: 72 },
]

export function getInvestmentVentureTemplate(index: number, stageIndex = 8, notoriety = 100) {
  const available = investmentVentureTemplates.filter((venture) => stageIndex >= (venture.minimumStage ?? 0) && notoriety >= (venture.minimumNotoriety ?? 0))
  return available[Math.abs(index) % available.length]
}

export function resolveInvestmentVenture(venture: InvestmentVenture, roll: number): InvestmentOutcome {
  const success = roll < venture.successChance
  const finalValue = Math.max(0, Math.round(venture.principal * (success ? venture.successMultiplier : venture.failureMultiplier)))
  return {
    id: venture.id,
    title: venture.title,
    resolvedMonth: venture.resolvesAt,
    success,
    principal: venture.principal,
    finalValue,
    delta: finalValue - venture.principal,
  }
}
