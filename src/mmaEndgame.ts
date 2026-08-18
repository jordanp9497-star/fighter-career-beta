import type { TraitScores } from './gameData'
import { getMmaDomains, getMmaOverall } from './mmaAttributes'

export const BOXING_GALA_LEGACY_THRESHOLD = 94
export const PERFECT_LEGACY_MIN_WIN_RATE = .75
export const PERFECT_LEGACY_MAX_LOSSES = 8

export function isPerfectLegacyRecord(wins: number, losses: number) {
  const fights = wins + losses
  return fights > 0
    && wins / fights >= PERFECT_LEGACY_MIN_WIN_RATE
    && losses <= PERFECT_LEGACY_MAX_LOSSES
}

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
  const eliteWeapons = [domains.striking, domains.wrestling, domains.ground].filter((value) => value >= 78).length
  const requirements = {
    'Niveau global 82': getMmaOverall(traits) >= 82,
    'Défense 76': domains.defense >= 76,
    'Cardio 76': domains.cardio >= 76,
    'Deux armes offensives à 78': eliteWeapons >= 2,
    'Notoriété 88': traits.notoriety >= 88,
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
