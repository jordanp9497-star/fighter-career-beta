export type WealthTierId = 'starting' | 'stable' | 'comfortable' | 'wealthy' | 'millionaire' | 'mogul'

export interface WealthProfile {
  id: WealthTierId
  label: string
  investmentTitle: string
  lifestyleTitle: string
  investmentLead: string
  lifestyleLead: string
  reserveRatio: number
  investmentRatio: number
  businessRatio: number
  majorRatio: number
  comfortRatio: number
}

const wealthProfiles: Array<WealthProfile & { minimum: number }> = [
  {
    id: 'mogul', minimum: 5_000_000, label: 'Fortune internationale',
    investmentTitle: 'Bâtir un empire hors du sport', lifestyleTitle: 'Le luxe sans limite',
    investmentLead: 'Un family office propose de répartir la fortune entre immobilier, entreprises et placements internationaux.',
    lifestyleLead: 'Résidences, déplacements privés et objets de collection deviennent accessibles sans compromettre la carrière.',
    reserveRatio: 0.12, investmentRatio: 0.28, businessRatio: 0.22, majorRatio: 0.42, comfortRatio: 0.16,
  },
  {
    id: 'millionaire', minimum: 1_000_000, label: 'Millionnaire',
    investmentTitle: 'Structurer une fortune durable', lifestyleTitle: 'Le luxe devient accessible',
    investmentLead: 'Un conseiller patrimonial propose une structure capable de protéger plusieurs générations.',
    lifestyleLead: 'Une villa, une voiture de prestige ou des voyages privés peuvent désormais entrer dans ton quotidien.',
    reserveRatio: 0.15, investmentRatio: 0.25, businessRatio: 0.20, majorRatio: 0.40, comfortRatio: 0.14,
  },
  {
    id: 'wealthy', minimum: 250_000, label: 'Fortuné',
    investmentTitle: 'Diversifier un patrimoine important', lifestyleTitle: 'Afficher sa réussite',
    investmentLead: 'Immobilier, entreprise sportive et portefeuille diversifié deviennent des options crédibles.',
    lifestyleLead: 'Voiture haut de gamme, grand voyage et logement premium sont à portée de main.',
    reserveRatio: 0.20, investmentRatio: 0.22, businessRatio: 0.17, majorRatio: 0.38, comfortRatio: 0.12,
  },
  {
    id: 'comfortable', minimum: 80_000, label: 'Aisé',
    investmentTitle: 'Faire travailler les gains', lifestyleTitle: 'Le train de vie accélère',
    investmentLead: 'Les revenus permettent enfin de répartir l’épargne entre sécurité et rendement.',
    lifestyleLead: 'Un voyage premium, une belle montre ou un meilleur logement deviennent raisonnablement accessibles.',
    reserveRatio: 0.25, investmentRatio: 0.20, businessRatio: 0.15, majorRatio: 0.35, comfortRatio: 0.10,
  },
  {
    id: 'stable', minimum: 20_000, label: 'Stable',
    investmentTitle: 'Créer le premier portefeuille', lifestyleTitle: 'Profiter sans se mettre en danger',
    investmentLead: 'Une première épargne structurée peut préparer les périodes sans combat.',
    lifestyleLead: 'Un peu de confort et une vraie récupération sont possibles sans vider le compte.',
    reserveRatio: 0.30, investmentRatio: 0.16, businessRatio: 0.12, majorRatio: 0.30, comfortRatio: 0.08,
  },
  {
    id: 'starting', minimum: 0, label: 'En construction',
    investmentTitle: 'Constituer la première réserve', lifestyleTitle: 'Un premier confort',
    investmentLead: 'La priorité reste de créer un matelas de sécurité avant de prendre des risques.',
    lifestyleLead: 'Une petite récompense reste possible, mais chaque dépense compte encore.',
    reserveRatio: 0.45, investmentRatio: 0.12, businessRatio: 0.08, majorRatio: 0.22, comfortRatio: 0.05,
  },
]

function roundingStep(money: number): number {
  if (money >= 5_000_000) return 10_000
  if (money >= 1_000_000) return 5_000
  if (money >= 250_000) return 1_000
  if (money >= 50_000) return 500
  return 100
}

function affordableBudget(money: number, ratio: number, reserveRatio: number): number {
  const balance = Math.max(0, Math.floor(money))
  if (balance === 0) return 0
  const step = roundingStep(balance)
  const maximumSpend = balance * (1 - reserveRatio)
  const target = Math.min(balance * ratio, maximumSpend)
  return Math.max(0, Math.floor(target / step) * step)
}

export function getWealthProfile(money: number): WealthProfile {
  const balance = Math.max(0, money)
  const profile = wealthProfiles.find((candidate) => balance >= candidate.minimum) ?? wealthProfiles.at(-1)!
  return profile
}

export function getWealthBudgets(money: number) {
  const profile = getWealthProfile(money)
  const investment = affordableBudget(money, profile.investmentRatio, profile.reserveRatio)
  const business = affordableBudget(money, profile.businessRatio, profile.reserveRatio)
  const major = affordableBudget(money, profile.majorRatio, profile.reserveRatio)
  const comfort = affordableBudget(money, profile.comfortRatio, profile.reserveRatio)
  const family = affordableBudget(money, profile.comfortRatio * 0.55, profile.reserveRatio)
  return { profile, investment, business, major, comfort, family }
}

export function canOfferInvestment(money: number): boolean {
  return money >= 5_000 && getWealthBudgets(money).investment > 0
}

export function canOfferLuxury(money: number): boolean {
  return money >= 20_000 && getWealthBudgets(money).comfort > 0
}
