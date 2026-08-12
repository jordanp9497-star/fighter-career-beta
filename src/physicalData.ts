import type { ChoiceItem, FightingStyle } from './gameData'
import { random } from './random'

export interface WeightClassOption extends ChoiceItem {
  limitKg: number
  heightRange: [number, number]
}

export interface PhysicalProfile {
  weightClass: WeightClassOption
  heightCm: number
  naturalWeightKg: number
  competitionWeightKg: number
}

interface Division {
  id: string
  title: string
  limitKg: number
}

const divisionsByStyle: Record<string, Division[]> = {
  mma: [
    { id: 'fly', title: 'Poids mouche', limitKg: 56.7 },
    { id: 'bantam', title: 'Poids coq', limitKg: 61.2 },
    { id: 'feather', title: 'Poids plume', limitKg: 65.8 },
    { id: 'light', title: 'Poids léger', limitKg: 70.3 },
    { id: 'welter', title: 'Poids welter', limitKg: 77.1 },
    { id: 'middle', title: 'Poids moyen', limitKg: 83.9 },
    { id: 'light-heavy', title: 'Poids mi-lourd', limitKg: 93 },
    { id: 'heavy', title: 'Poids lourd', limitKg: 120.2 },
  ],
  boxing: [
    { id: 'm55', title: 'M55 kg', limitKg: 55 },
    { id: 'm60', title: 'M60 kg', limitKg: 60 },
    { id: 'm65', title: 'M65 kg', limitKg: 65 },
    { id: 'm70', title: 'M70 kg', limitKg: 70 },
    { id: 'm75', title: 'M75 kg', limitKg: 75 },
    { id: 'm80', title: 'M80 kg', limitKg: 80 },
    { id: 'm90', title: 'M90 kg', limitKg: 90 },
    { id: 'super-heavy', title: 'Super-lourds (+90 kg)', limitKg: 115 },
  ],
  wrestling: [
    { id: 'w57', title: '57 kg', limitKg: 57 },
    { id: 'w65', title: '65 kg', limitKg: 65 },
    { id: 'w74', title: '74 kg', limitKg: 74 },
    { id: 'w86', title: '86 kg', limitKg: 86 },
    { id: 'w97', title: '97 kg', limitKg: 97 },
    { id: 'w125', title: '125 kg', limitKg: 125 },
  ],
  judo: [
    { id: 'j60', title: '-60 kg', limitKg: 60 },
    { id: 'j66', title: '-66 kg', limitKg: 66 },
    { id: 'j73', title: '-73 kg', limitKg: 73 },
    { id: 'j81', title: '-81 kg', limitKg: 81 },
    { id: 'j90', title: '-90 kg', limitKg: 90 },
    { id: 'j100', title: '-100 kg', limitKg: 100 },
  ],
  taekwondo: [
    { id: 't58', title: '-58 kg', limitKg: 58 },
    { id: 't68', title: '-68 kg', limitKg: 68 },
    { id: 't80', title: '-80 kg', limitKg: 80 },
    { id: 't87', title: '-87 kg', limitKg: 87 },
    { id: 't95', title: '+87 kg', limitKg: 95 },
  ],
  bjj: [
    { id: 'b64', title: 'Plume', limitKg: 64 },
    { id: 'b70', title: 'Léger', limitKg: 70 },
    { id: 'b76', title: 'Moyen-léger', limitKg: 76 },
    { id: 'b82', title: 'Moyen', limitKg: 82.3 },
    { id: 'b88', title: 'Mi-lourd', limitKg: 88.3 },
    { id: 'b94', title: 'Lourd', limitKg: 94.3 },
    { id: 'b100', title: 'Super-lourd', limitKg: 100.5 },
  ],
  'muay-thai': [
    { id: 'mt57', title: '-57 kg', limitKg: 57 },
    { id: 'mt60', title: '-60 kg', limitKg: 60 },
    { id: 'mt63', title: '-64 kg', limitKg: 63.5 },
    { id: 'mt67', title: '-67 kg', limitKg: 67 },
    { id: 'mt71', title: '-71 kg', limitKg: 71 },
    { id: 'mt75', title: '-75 kg', limitKg: 75 },
    { id: 'mt81', title: '-81 kg', limitKg: 81 },
  ],
  kickboxing: [
    { id: 'kb57', title: '-57 kg', limitKg: 57 },
    { id: 'kb60', title: '-60 kg', limitKg: 60 },
    { id: 'kb63', title: '-64 kg', limitKg: 63.5 },
    { id: 'kb67', title: '-67 kg', limitKg: 67 },
    { id: 'kb71', title: '-71 kg', limitKg: 71 },
    { id: 'kb75', title: '-75 kg', limitKg: 75 },
    { id: 'kb81', title: '-81 kg', limitKg: 81 },
  ],
}

function heightRange(limitKg: number): [number, number] {
  if (limitKg <= 58) return [160, 171]
  if (limitKg <= 66) return [165, 177]
  if (limitKg <= 74) return [170, 183]
  if (limitKg <= 82) return [175, 188]
  if (limitKg <= 93) return [180, 194]
  return [185, 203]
}

export function getWeightClasses(style: FightingStyle): WeightClassOption[] {
  return (divisionsByStyle[style.id] ?? divisionsByStyle.mma).map((division) => ({
    id: `${style.id}-${division.id}`,
    title: division.title,
    limitKg: division.limitKg,
    heightRange: heightRange(division.limitKg),
    description: division.id === 'super-heavy'
      ? 'Catégorie de compétition réservée aux combattants de plus de 90 kg.'
      : `Catégorie de compétition jusqu’à ${Math.round(division.limitKg)} kg.`,
    detail: 'La taille et le poids naturel seront générés de manière cohérente avec ce gabarit.',
    effects: division.limitKg <= 66
      ? { athleticism: 2, technique: 1 }
      : division.limitKg >= 90
        ? { athleticism: 3, defense: -1 }
        : { athleticism: 1, resilience: 1 },
  }))
}

export function generatePhysicalProfile(weightClass: WeightClassOption): PhysicalProfile {
  const [minimumHeight, maximumHeight] = weightClass.heightRange
  const heightCm = minimumHeight + Math.floor(random() * (maximumHeight - minimumHeight + 1))
  const naturalWeightKg = Math.round((weightClass.limitKg * (1.035 + random() * 0.035)) * 10) / 10

  return {
    weightClass,
    heightCm,
    naturalWeightKg,
    competitionWeightKg: weightClass.limitKg,
  }
}
