export type MmaBadgeCategory = 'style' | 'destiny' | 'achievement'
export type MmaBadgeGameplayStatus = 'active' | 'honorific'

export interface MmaBadgeDefinition {
  title: string
  category: MmaBadgeCategory
  gameplayStatus: MmaBadgeGameplayStatus
  description: string
}

export type MmaBadgeFightPlan = 'striking' | 'takedown' | 'ground' | 'counter'

export const MMA_STYLE_BADGE_UNLOCK_PROGRESS = 5

export interface MmaStyleBadgeEffect {
  chaosPlans: readonly MmaBadgeFightPlan[]
  scenarioModifier: number
  volatilityMultiplier: number
  energyDiscount: number
  majorSuccessBonus: number
  failureThresholdReduction: number
  failurePenaltyMultiplier: number
  finishChanceBonus: number
}

const styleBadgeEffects: Record<string, MmaStyleBadgeEffect> = {
  'striking-school': {
    chaosPlans: ['striking', 'counter'],
    scenarioModifier: 3,
    volatilityMultiplier: .8,
    energyDiscount: 2,
    majorSuccessBonus: .05,
    failureThresholdReduction: .04,
    failurePenaltyMultiplier: .72,
    finishChanceBonus: .05,
  },
  'ground-school': {
    chaosPlans: ['takedown', 'ground'],
    scenarioModifier: 3,
    volatilityMultiplier: .84,
    energyDiscount: 1,
    majorSuccessBonus: .03,
    failureThresholdReduction: .07,
    failurePenaltyMultiplier: .6,
    finishChanceBonus: .06,
  },
  'mma-school': {
    chaosPlans: ['striking', 'takedown', 'ground', 'counter'],
    scenarioModifier: 2,
    volatilityMultiplier: .65,
    energyDiscount: 3,
    majorSuccessBonus: .02,
    failureThresholdReduction: .05,
    failurePenaltyMultiplier: .78,
    finishChanceBonus: .02,
  },
}

const styleBadges: Record<string, MmaBadgeDefinition> = {
  'striking-school': {
    title: 'Sniper imprévisible',
    category: 'style',
    gameplayStatus: 'active',
    description: 'ACTIF · Les improvisations debout ou en contre gagnent en précision, coûtent moins d’énergie et peuvent davantage finir par KO.',
  },
  'ground-school': {
    title: 'Chasseur de chaos',
    category: 'style',
    gameplayStatus: 'active',
    description: 'ACTIF · Les prises de risque en lutte ou au sol échouent moins durement et offrent davantage d’occasions de soumission.',
  },
  'mma-school': {
    title: 'Architecte de cage',
    category: 'style',
    gameplayStatus: 'active',
    description: 'ACTIF · Le plan improvisé s’adapte au match-up, devient nettement moins volatil et consomme moins d’énergie.',
  },
}

const careerBadges: Record<string, MmaBadgeDefinition> = {
  'Pépite prometteuse': {
    title: 'Pépite prometteuse',
    category: 'destiny',
    gameplayStatus: 'active',
    description: 'DESTINÉE ACTIVE · Potentiel 98, progression accélérée et accès anticipé aux grandes opportunités.',
  },
  'KO de la soirée': {
    title: 'KO de la soirée',
    category: 'achievement',
    gameplayStatus: 'honorific',
    description: 'HONORIFIQUE · Mémorise le KO viral en soirée ; aucun bonus statistique supplémentaire.',
  },
  'Baddest Motherfucker': {
    title: 'Baddest Motherfucker',
    category: 'achievement',
    gameplayStatus: 'honorific',
    description: 'PALMARÈS · La ceinture BMF agit déjà sur le prestige et la Legacy ; ce badge n’ajoute pas un second bonus.',
  },
  'Légende vivante': {
    title: 'Légende vivante',
    category: 'achievement',
    gameplayStatus: 'honorific',
    description: 'PALMARÈS · Consacre la victoire au gala de boxe ; l’exploit lui-même alimente la Legacy.',
  },
  'Double champion UTC': {
    title: 'Double champion UTC',
    category: 'achievement',
    gameplayStatus: 'honorific',
    description: 'PALMARÈS · Atteste deux ceintures UTC simultanées ; les ceintures et le règne portent l’effet de Legacy.',
  },
}

export function getMmaStyleBadge(styleId: string) {
  return styleBadges[styleId] ?? styleBadges['mma-school']
}

export function getMmaStyleBadgeEffect(styleId: string) {
  return styleBadgeEffects[styleId] ?? styleBadgeEffects['mma-school']
}

export function getMmaBadgeDefinition(title: string): MmaBadgeDefinition {
  return Object.values(styleBadges).find((badge) => badge.title === title)
    ?? careerBadges[title]
    ?? {
      title,
      category: 'achievement',
      gameplayStatus: 'honorific',
      description: 'HONORIFIQUE · Accomplissement conservé dans l’historique, sans bonus caché.',
    }
}
