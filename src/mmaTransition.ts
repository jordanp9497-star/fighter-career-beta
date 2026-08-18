import type { TraitEffects, TraitKey, TraitScores } from './gameData'

export const MMA_DIRECT_PRO_MINIMUM_FIGHTS = 5

export type MmaTransitionSpecialty = 'ground' | 'striking'
export type MmaHeritageTier = 'foundation' | 'national' | 'continental' | 'world' | 'elite'

interface CareerHonourLike {
  title: string
}

interface MmaTransitionHeritageInput {
  sourceStyleId: string
  sourceCareerLevelId: string
  sourceTraits: TraitScores
  sourceRecord: { wins: number; losses: number }
  honours: CareerHonourLike[]
}

export interface MmaTransitionHeritage {
  specialty: MmaTransitionSpecialty
  tier: MmaHeritageTier
  title: string
  archetypeId: 'mma-ground-specialist' | 'mma-striking-specialist'
  effects: TraitEffects
  minimums: TraitEffects
  specializationBonus: number
}

interface SpecialtyDefinition {
  specialty: MmaTransitionSpecialty
  label: string
  effects: TraitEffects
  secondaryTraits: TraitKey[]
}

const specialtyDefinitions: Record<string, SpecialtyDefinition> = {
  bjj: {
    specialty: 'ground',
    label: 'JJB',
    effects: { grappling: 9, technique: 2, fightIq: 2, defense: 1 },
    secondaryTraits: ['technique', 'fightIq'],
  },
  wrestling: {
    specialty: 'ground',
    label: 'Lutte',
    effects: { wrestling: 9, athleticism: 3, defense: 2, fightIq: 1 },
    secondaryTraits: ['athleticism', 'defense'],
  },
  judo: {
    specialty: 'ground',
    label: 'Judo',
    effects: { grappling: 4, wrestling: 4, technique: 3, athleticism: 2, defense: 1 },
    secondaryTraits: ['technique', 'athleticism'],
  },
  boxing: {
    specialty: 'striking',
    label: 'Boxe anglaise',
    effects: { technique: 5, defense: 4, fightIq: 2, athleticism: 1 },
    secondaryTraits: ['defense', 'fightIq'],
  },
  'muay-thai': {
    specialty: 'striking',
    label: 'Muay-thaï',
    effects: { technique: 5, athleticism: 4, resilience: 2, defense: 1 },
    secondaryTraits: ['athleticism', 'resilience'],
  },
  kickboxing: {
    specialty: 'striking',
    label: 'Kick-boxing',
    effects: { technique: 5, athleticism: 3, defense: 3, fightIq: 1 },
    secondaryTraits: ['athleticism', 'defense'],
  },
  taekwondo: {
    specialty: 'striking',
    label: 'Taekwondo',
    effects: { technique: 5, athleticism: 4, defense: 3 },
    secondaryTraits: ['athleticism', 'defense'],
  },
}

const tierOrder: MmaHeritageTier[] = ['foundation', 'national', 'continental', 'world', 'elite']

const eliteCareerLevels = new Set([
  'world', 'private-belt', 'world-belt',
  'muay-world', 'muay-private',
  'kick-world-cup', 'kick-private',
  'bjj-world',
  'judo-world', 'judo-olympic',
  'wrestling-world', 'wrestling-olympic',
  'tkd-world', 'tkd-olympic',
])

function promoteTier(current: MmaHeritageTier, candidate: MmaHeritageTier): MmaHeritageTier {
  return tierOrder.indexOf(candidate) > tierOrder.indexOf(current) ? candidate : current
}

function getHeritageTier(
  sourceCareerLevelId: string,
  sourceRecord: { wins: number; losses: number },
  honours: CareerHonourLike[],
): MmaHeritageTier {
  let tier: MmaHeritageTier = 'foundation'
  const normalizedLevel = sourceCareerLevelId.toLowerCase()
  const honourText = honours.map((honour) => honour.title).join(' ').toLowerCase()
  const totalFights = sourceRecord.wins + sourceRecord.losses
  const winRate = totalFights > 0 ? sourceRecord.wins / totalFights : 0

  if (/national/.test(normalizedLevel)) tier = promoteTier(tier, 'national')
  if (/continental|grand-prix|ranking|g2/.test(normalizedLevel)) tier = promoteTier(tier, 'continental')
  if (/pan-global|grand-slam|youth-world/.test(normalizedLevel)) tier = promoteTier(tier, 'world')
  if (eliteCareerLevels.has(normalizedLevel)) tier = 'elite'

  if (/champion(?:nat)? du monde|titre mondial|ceinture mondiale|jeux olympiques|champion olympique/.test(honourText)) {
    tier = 'elite'
  } else if (/mondial|world|olympique|grand slam/.test(honourText)) {
    tier = promoteTier(tier, 'world')
  } else if (/continental|europ|asie|amérique|afrique/.test(honourText)) {
    tier = promoteTier(tier, 'continental')
  } else if (/national|championnat de /.test(honourText)) {
    tier = promoteTier(tier, 'national')
  }

  if (sourceRecord.wins >= 12 && winRate >= 0.75) tier = promoteTier(tier, 'continental')
  else if (sourceRecord.wins >= 7 && winRate >= 0.65) tier = promoteTier(tier, 'national')

  return tier
}

function getPrimaryFloor(tier: MmaHeritageTier) {
  return ({ foundation: 70, national: 77, continental: 83, world: 88, elite: 92 } as const)[tier]
}

function getSecondaryFloor(tier: MmaHeritageTier) {
  return ({ foundation: 62, national: 68, continental: 74, world: 80, elite: 85 } as const)[tier]
}

export function canTransitionDirectlyToProfessionalMma(
  wasProfessional: boolean,
  professionalRecord: { wins: number; losses: number },
) {
  return wasProfessional
    && professionalRecord.wins + professionalRecord.losses >= MMA_DIRECT_PRO_MINIMUM_FIGHTS
}

export function getMmaTransitionHeritage(
  input: MmaTransitionHeritageInput,
): MmaTransitionHeritage | null {
  const definition = specialtyDefinitions[input.sourceStyleId]
  if (!definition) return null

  const primaryTrait: TraitKey = input.sourceStyleId === 'wrestling'
    ? 'wrestling'
    : definition.specialty === 'ground' ? 'grappling' : 'technique'
  let tier = getHeritageTier(input.sourceCareerLevelId, input.sourceRecord, input.honours)
  if (input.sourceTraits[primaryTrait] >= 88) tier = promoteTier(tier, 'world')
  else if (input.sourceTraits[primaryTrait] >= 82) tier = promoteTier(tier, 'continental')
  else if (input.sourceTraits[primaryTrait] >= 76) tier = promoteTier(tier, 'national')
  const minimums: TraitEffects = { [primaryTrait]: getPrimaryFloor(tier) }
  definition.secondaryTraits.forEach((trait) => {
    minimums[trait] = getSecondaryFloor(tier)
  })

  const tierIndex = tierOrder.indexOf(tier)
  const effects = { ...definition.effects }
  effects[primaryTrait] = (effects[primaryTrait] ?? 0) + Math.max(0, tierIndex - 1)
  if (tier === 'world' || tier === 'elite') effects.confidence = tier === 'elite' ? 3 : 2

  return {
    specialty: definition.specialty,
    tier,
    title: `${definition.specialty === 'ground' ? 'Spécialiste du sol' : 'Spécialiste pied-poing'} · ${definition.label}`,
    archetypeId: definition.specialty === 'ground' ? 'mma-ground-specialist' : 'mma-striking-specialist',
    effects,
    minimums,
    specializationBonus: 4 + tierIndex,
  }
}

export function applyMmaTransitionHeritage(
  traits: TraitScores,
  heritage: MmaTransitionHeritage | null,
): TraitScores {
  if (!heritage) return traits
  const updated = { ...traits }

  Object.entries(heritage.effects).forEach(([key, value]) => {
    const trait = key as TraitKey
    const ceiling = trait === 'popularity' || trait === 'notoriety' ? 100 : 95
    updated[trait] = Math.max(0, Math.min(ceiling, updated[trait] + (value ?? 0)))
  })
  Object.entries(heritage.minimums).forEach(([key, value]) => {
    const trait = key as TraitKey
    updated[trait] = Math.max(updated[trait], value ?? 0)
  })

  return updated
}

export function getMmaTransitionHeritageEffects(sourceStyleId: string): TraitEffects {
  return specialtyDefinitions[sourceStyleId]?.effects ?? {}
}

export function getMmaGroundAdvantage(
  sourceStyleId: string,
  secondarySports: string[],
  activeStyleId: string,
) {
  if (sourceStyleId === 'bjj' || sourceStyleId === 'wrestling') return 7
  if (sourceStyleId === 'judo') return 6
  if (secondarySports.some((sport) => /bjj|jjb|wrestling|lutte|judo|grappling/i.test(sport))) return 3
  return activeStyleId === 'mma' ? 1 : -2
}

export function getMmaStrikingAdvantage(
  sourceStyleId: string,
  secondarySports: string[],
  activeStyleId: string,
) {
  if (['boxing', 'muay-thai', 'kickboxing'].includes(sourceStyleId)) return 7
  if (sourceStyleId === 'taekwondo') return 6
  if (secondarySports.some((sport) => /boxe|boxing|muay|kick|taekwondo|pied.?poing/i.test(sport))) return 3
  return activeStyleId === 'mma' ? 1 : -2
}
