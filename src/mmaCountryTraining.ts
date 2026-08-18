import type { TraitEffects, TraitKey, TraitScores } from './gameData'

export type MmaTeamFocus = 'striking' | 'wrestling' | 'ground' | 'complete'

export interface MmaCountrySpecialization {
  label: string
  focus: Exclude<MmaTeamFocus, 'complete'>
  gains: TraitEffects
}

const countrySpecializations: Record<string, MmaCountrySpecialization> = {
  russia: { label: 'Lutte offensive', focus: 'wrestling', gains: { wrestling: .5, grappling: .2 } },
  brazil: { label: 'JJB et soumissions', focus: 'ground', gains: { grappling: .5, fightIq: .15 } },
  thailand: { label: 'Muay-thaï', focus: 'striking', gains: { technique: .45, athleticism: .15 } },
  netherlands: { label: 'Kick-boxing', focus: 'striking', gains: { technique: .45, athleticism: .15 } },
  mexico: { label: 'Boxe et pression', focus: 'striking', gains: { technique: .35, resilience: .2 } },
  uk: { label: 'Boxe anglaise', focus: 'striking', gains: { technique: .3, confidence: .15 } },
  morocco: { label: 'Kick-boxing', focus: 'striking', gains: { technique: .35, resilience: .15 } },
}

export function getMmaCountrySpecialization(countryId: string) {
  return countrySpecializations[countryId] ?? null
}

export function applyMmaCountryTrainingBonus(traits: TraitScores, countryId: string, teamFocus: MmaTeamFocus, ceiling: number, rate = 1): TraitScores {
  const specialization = getMmaCountrySpecialization(countryId)
  if (!specialization) return { ...traits }
  const focusMultiplier = teamFocus === specialization.focus ? 1 : teamFocus === 'complete' ? .2 : 0
  if (focusMultiplier === 0) return { ...traits }
  const next = { ...traits }
  for (const [key, gain] of Object.entries(specialization.gains)) {
    const trait = key as TraitKey
    next[trait] = Math.min(ceiling, next[trait] + (gain ?? 0) * rate * focusMultiplier)
  }
  return next
}

export function getMmaDestinationEffects(focus: MmaTeamFocus): TraitEffects {
  if (focus === 'striking') return { technique: 2 }
  if (focus === 'wrestling') return { wrestling: 2 }
  if (focus === 'ground') return { grappling: 2 }
  return { fightIq: 2 }
}

export function getMmaTeamFocusTrainingGains(focus: MmaTeamFocus): TraitEffects {
  if (focus === 'striking') return { technique: .8, athleticism: .35, defense: .25, confidence: .2 }
  if (focus === 'wrestling') return { wrestling: .8, athleticism: .35, discipline: .3, resilience: .2 }
  if (focus === 'ground') return { grappling: .8, fightIq: .35, technique: .2, composure: .2 }
  return { defense: .55, fightIq: .45, resilience: .25, technique: .15, wrestling: .15, grappling: .15 }
}
