import type { TraitScores } from './gameData'
import { getMmaDomains, getMmaOverall } from './mmaAttributes'

export interface MmaEndgameGate {
  eligible: boolean
  requirements: Record<string, boolean>
}

export function getBoxingGalaAttributeGate(traits: TraitScores): MmaEndgameGate {
  const domains = getMmaDomains(traits)
  const requirements = {
    'Striking 80': domains.striking >= 80,
    'Technique 80': traits.technique >= 80,
    'Défense 75': domains.defense >= 75,
    'Fight IQ 75': traits.fightIq >= 75,
    'Notoriété 85': traits.notoriety >= 85,
  }
  return { eligible: Object.values(requirements).every(Boolean), requirements }
}

export function getDoubleUtcAttributeGate(traits: TraitScores): MmaEndgameGate {
  const domains = getMmaDomains(traits)
  const eliteWeapons = [domains.striking, domains.wrestling, domains.ground].filter((value) => value >= 80).length
  const requirements = {
    'Niveau global 84': getMmaOverall(traits) >= 84,
    'Défense 78': domains.defense >= 78,
    'Cardio 78': domains.cardio >= 78,
    'Deux armes offensives à 80': eliteWeapons >= 2,
    'Notoriété 90': traits.notoriety >= 90,
  }
  return { eligible: Object.values(requirements).every(Boolean), requirements }
}

export function getMmaLegacyAttributePoints(traits: TraitScores) {
  const overall = getMmaOverall(traits)
  if (overall >= 88) return 3
  if (overall >= 84) return 2
  if (overall >= 80) return 1
  return 0
}
