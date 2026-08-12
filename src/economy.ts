export interface NarrativeMoneyContext {
  isProfessional: boolean
  professionalWins: number
  careerLevelId: string
  mediaNotoriety: number
  sportingNotoriety: number
}

function getNarrativeIncomeCap(context: NarrativeMoneyContext): number {
  if (!context.isProfessional || context.professionalWins === 0) {
    return Math.min(10_000, 2_500 + context.mediaNotoriety * 125)
  }

  const levelId = context.careerLevelId
  if (/legendary-title|world-belt/.test(levelId)) return 15_000_000
  if (/legendary|private-belt|mma-title/.test(levelId)) return 5_000_000
  if (/mma-elite|private-ranking|world|youth-world/.test(levelId)) return 750_000
  if (/rising|continental/.test(levelId)) return 175_000
  if (/small-promotion|national/.test(levelId)) return 50_000
  if (/regional/.test(levelId)) return 15_000

  const notorietyCap = 5_000 + Math.max(context.mediaNotoriety, context.sportingNotoriety) * 350
  return Math.min(50_000, notorietyCap)
}

export function normalizeNarrativeMoneyChange(amount: number, context: NarrativeMoneyContext): number {
  if (amount <= 0) return amount
  return Math.min(Math.round(amount), getNarrativeIncomeCap(context))
}
