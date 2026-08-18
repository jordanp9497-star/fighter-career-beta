import type { TraitScores } from './gameData'

export type MmaFightPlan = 'striking' | 'takedown' | 'ground' | 'counter'
export type MmaCombatArchetypeId = 'sniper' | 'wrestler' | 'grappler' | 'counter' | 'pressure' | 'complete'

export interface MmaCombatProfile {
  id: MmaCombatArchetypeId
  title: string
  primaryDomain: keyof ReturnType<typeof getMmaDomains>
  secondaryDomain: keyof ReturnType<typeof getMmaDomains>
  weakness: keyof ReturnType<typeof getMmaDomains>
}

export interface MmaProfileFightModifiers {
  scoreModifier: number
  energyDiscount: number
  opponentEnergyDrain: number
}

function clampAttributeValue(value: number, minimum = 0, maximum = 100) {
  return Math.max(minimum, Math.min(maximum, value))
}

export function migrateMmaTraitScores(traits: TraitScores): TraitScores {
  const legacyTraits = traits as TraitScores & { wrestling?: number }
  return {
    ...traits,
    // Avant l'ajout de Lutte, Grappling alimentait à la fois la lutte et le sol.
    // Cette copie conserve donc exactement le niveau dérivé d'une ancienne sauvegarde.
    wrestling: legacyTraits.wrestling ?? traits.grappling,
  }
}

export function getMmaDomains(traits: TraitScores) {
  return {
    striking: Math.round(traits.technique * .45 + traits.athleticism * .2 + traits.defense * .2 + traits.confidence * .15),
    wrestling: Math.round(traits.wrestling * .45 + traits.athleticism * .2 + traits.discipline * .2 + traits.fightIq * .15),
    ground: Math.round(traits.grappling * .45 + traits.fightIq * .25 + traits.technique * .15 + traits.composure * .15),
    defense: Math.round(traits.defense * .45 + traits.composure * .2 + traits.fightIq * .2 + traits.resilience * .15),
    cardio: Math.round(traits.athleticism * .35 + traits.resilience * .3 + traits.discipline * .25 + traits.composure * .1),
  }
}

export function getMmaOverall(traits: TraitScores) {
  const domains = getMmaDomains(traits)
  return Math.round((domains.striking + domains.wrestling + domains.ground + domains.defense + domains.cardio) / 5)
}

export function hasEliteMmaSpecialty(
  styleId: string,
  traits: TraitScores,
  league: 'gfl' | 'utc',
) {
  const domains = getMmaDomains(traits)
  const offensiveThreshold = league === 'utc' ? 85 : 82
  const supportThreshold = league === 'utc' ? 75 : 72

  if (styleId === 'striking-school') {
    return domains.striking >= offensiveThreshold + 4 && domains.defense >= supportThreshold + 4
  }
  if (styleId === 'ground-school') {
    return (domains.wrestling + domains.ground) / 2 >= offensiveThreshold + 5
      && Math.max(domains.defense, domains.cardio) >= supportThreshold + 6
  }
  return false
}

export function getMmaCombatProfile(traits: TraitScores): MmaCombatProfile {
  const domains = getMmaDomains(traits)
  const rankedDomains = (Object.entries(domains) as Array<[keyof typeof domains, number]>).sort((a, b) => b[1] - a[1])
  const weakness = rankedDomains.at(-1)![0]
  const scores: Record<Exclude<MmaCombatArchetypeId, 'complete'>, number> = {
    sniper: domains.striking + Math.max(0, traits.confidence - 55) * .12,
    wrestler: domains.wrestling + Math.max(0, traits.discipline - 55) * .1,
    grappler: domains.ground + Math.max(0, traits.fightIq - 55) * .12,
    counter: domains.defense + Math.max(0, traits.composure - 50) * .18 + Math.max(0, traits.fightIq - 50) * .1,
    pressure: domains.cardio + Math.max(0, traits.resilience - 50) * .2 + Math.max(0, traits.confidence - 50) * .08,
  }
  const rankedProfiles = (Object.entries(scores) as Array<[Exclude<MmaCombatArchetypeId, 'complete'>, number]>).sort((a, b) => b[1] - a[1])
  const isComplete = rankedDomains[0][1] - rankedDomains.at(-1)![1] <= 6
  const id: MmaCombatArchetypeId = isComplete ? 'complete' : rankedProfiles[0][0]
  const titles: Record<MmaCombatArchetypeId, string> = {
    sniper: 'Sniper',
    wrestler: 'Lutteur dominant',
    grappler: 'Chasseur de soumissions',
    counter: 'Contreur',
    pressure: 'Pressure fighter',
    complete: 'Combattant complet',
  }
  const primaryDomain = id === 'counter' ? 'defense' : id === 'pressure' ? 'cardio' : id === 'wrestler' ? 'wrestling' : id === 'grappler' ? 'ground' : rankedDomains[0][0]
  return { id, title: titles[id], primaryDomain, secondaryDomain: rankedDomains.find(([domain]) => domain !== primaryDomain)![0], weakness }
}

export function getMmaProfileFightModifiers(traits: TraitScores, plan: MmaFightPlan, round: number, totalRounds: number): MmaProfileFightModifiers {
  const profile = getMmaCombatProfile(traits)
  if (profile.id === 'counter' && plan === 'counter') {
    return {
      scoreModifier: 2 + Math.max(0, getMmaDomains(traits).defense - 70) * .08,
      energyDiscount: 2,
      opponentEnergyDrain: 0,
    }
  }
  if (profile.id === 'pressure' && (plan === 'striking' || plan === 'takedown')) {
    const lateFightFactor = totalRounds <= 1 ? 0 : (round - 1) / (totalRounds - 1)
    return {
      scoreModifier: 1 + lateFightFactor * 3,
      energyDiscount: 0,
      opponentEnergyDrain: 2 + lateFightFactor * 3,
    }
  }
  return { scoreModifier: 0, energyDiscount: 0, opponentEnergyDrain: 0 }
}

export function getMmaKoWeightModifier(limitKg: number) {
  if (limitKg <= 56.7) return -.035
  if (limitKg <= 61.2) return -.025
  if (limitKg <= 65.8) return -.015
  if (limitKg <= 70.3) return -.005
  if (limitKg <= 77.1) return 0
  if (limitKg <= 83.9) return .015
  if (limitKg <= 93) return .035
  return .065
}

export function getMmaStandardFinishChance(plan: MmaFightPlan, margin: number, traits: TraitScores, weightLimitKg = 70.3) {
  const offensiveFinishSkill = plan === 'ground'
    ? traits.grappling * .65 + traits.fightIq * .35
    : plan === 'takedown'
      ? traits.wrestling * .55 + traits.athleticism * .25 + traits.grappling * .2
      : traits.technique * .55 + traits.athleticism * .3 + traits.confidence * .15
  const finishResistance = traits.resilience * .55 + traits.composure * .3 + traits.defense * .15
  const offensiveBonus = clampAttributeValue((offensiveFinishSkill - 60) * .003, -.04, .11)
  const defensiveReduction = clampAttributeValue((finishResistance - 60) * .003, -.04, .11)
  return clampAttributeValue(
    .13 + Math.abs(margin) / 100 + (margin > 0 ? offensiveBonus : -defensiveReduction) + (plan === 'ground' ? 0 : getMmaKoWeightModifier(weightLimitKg)),
    .04,
    .46,
  )
}

export function getMmaPublicVisibility(notoriety: number, popularity: number) {
  return clampAttributeValue(notoriety + (popularity - 50) * .2)
}

export function getMmaPopularitySponsorFactor(popularity: number) {
  return clampAttributeValue(.8 + popularity / 250, .8, 1.2)
}
