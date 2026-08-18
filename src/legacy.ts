import type { TraitKey, TraitScores } from './gameData'

export interface LegacyEvaluationInput {
  traits: TraitScores
  record: { wins: number; losses: number }
  styleId: string
  styleName: string
  careerLevelProgress: number
  honoursCount: number
  internationalWins: number
  isProfessional?: boolean
  destinyTier?: 'standard' | 'favored' | 'god-roll'
}

export interface LegacyTier {
  id: 'failed' | 'unfinished' | 'respected' | 'notable' | 'international' | 'elite' | 'super' | 'icon' | 'legend'
  title: string
  text: string
}

const strikingTraits: TraitKey[] = ['technique', 'athleticism', 'fightIq', 'defense', 'discipline', 'composure', 'resilience', 'confidence']
const grapplingTraits: TraitKey[] = ['technique', 'grappling', 'wrestling', 'fightIq', 'defense', 'discipline', 'composure', 'resilience', 'confidence']

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value))
}

function sportingAverage(traits: TraitScores, styleId: string) {
  const keys = ['mma', 'bjj', 'wrestling', 'judo'].includes(styleId) ? grapplingTraits : strikingTraits
  return keys.reduce((total, key) => total + traits[key], 0) / keys.length
}

export function calculateLegacyScore(input: LegacyEvaluationInput): number {
  const totalFights = input.record.wins + input.record.losses
  const winRate = totalFights === 0 ? 0 : input.record.wins / totalFights
  const performance = sportingAverage(input.traits, input.styleId)
  const honourValue = Math.min(100, input.honoursCount * 25)
  const internationalBonus = Math.min(5, input.internationalWins * 0.5)
  const inactivityPenalty = totalFights < 4 ? 12 : totalFights < 8 ? 6 : 0
  const failurePenalty = input.record.wins === 0 ? 12 : winRate < 0.35 ? 6 : 0
  const rawScore = performance * 0.5
    + winRate * 100 * 0.2
    + honourValue * 0.15
    + clamp(input.careerLevelProgress, 0, 1) * 100 * 0.1
    + input.traits.notoriety * 0.05
    + Math.min(3, internationalBonus)
    - inactivityPenalty
    - failurePenalty
  const destinyCap = input.destinyTier === 'god-roll' ? 100 : input.destinyTier === 'favored' ? 98 : 96
  const careerCap = input.isProfessional === false ? Math.min(destinyCap, 69) : destinyCap

  return Math.round(clamp(rawScore, 0, careerCap))
}

export function getLegacyTier(score: number, styleName: string): LegacyTier {
  if (score >= 97) return { id: 'legend', title: 'Légende du sport', text: `Ton nom restera à tout jamais comme une référence du ${styleName}. Ton époque porte ton empreinte.` }
  if (score >= 93) return { id: 'icon', title: 'Icône mondiale', text: `Tu as dépassé les titres : toute une génération associera le ${styleName} à ton nom.` }
  if (score >= 90) return { id: 'super', title: 'Combattant légendaire', text: 'Tu as marqué ton époque. Tes plus grands combats resteront dans la mémoire du public.' }
  if (score >= 85) return { id: 'elite', title: 'Figure du circuit', text: `Tu quittes le ${styleName} comme une figure de premier plan, reconnue bien au-delà de ton pays.` }
  if (score >= 80) return { id: 'international', title: 'Combattant international', text: 'Tu as atteint le niveau que peu de combattants connaissent et gagné le respect des grandes scènes.' }
  if (score >= 72) return { id: 'notable', title: 'Combattant notable', text: 'Ta carrière compte de vrais moments forts et ton nom reste connu des passionnés.' }
  if (score >= 62) return { id: 'respected', title: 'Combattant respecté', text: 'Tu n’as pas dominé ton époque, mais ton sérieux et ton expérience ont gagné le respect du milieu.' }
  if (score >= 50) return { id: 'unfinished', title: 'Carrière inachevée', text: 'Le potentiel existait, mais les décisions, les défaites ou les occasions manquées ont limité ton parcours.' }
  return { id: 'failed', title: 'Combattant raté', text: 'Les mauvais choix se sont accumulés. Ta carrière s’arrête sans résultat majeur ni place durable dans le sport.' }
}
