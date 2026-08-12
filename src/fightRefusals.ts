import type { CareerEvent } from './careerData'

export type RefusalOfferMode = 'safer' | 'premium'

export interface RefusalOfferAdjustment {
  mode: RefusalOfferMode
  winChancePoints: number
  purseMultiplier: number
  opponentRatingDelta: number
  advice: string
  tone: 'opportunity' | 'risk'
}

export interface RefusedOpponent {
  id?: string
  name: string
}

function stableHash(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function getRefusalOfferAdjustment(refusalStreak: number, offerKey: string): RefusalOfferAdjustment | null {
  if (refusalStreak <= 0) return null

  const premiumThreshold = Math.min(38, 22 + refusalStreak * 5)
  const premiumOffer = stableHash(`${offerKey}:refusal:${refusalStreak}`) % 100 < premiumThreshold

  if (premiumOffer) {
    return {
      mode: 'premium',
      winChancePoints: -Math.min(6, 2 + refusalStreak),
      purseMultiplier: Math.min(1.9, 1.4 + refusalStreak * 0.1),
      opponentRatingDelta: Math.min(5, 1 + refusalStreak),
      advice: 'Offre exceptionnelle après votre refus : la bourse augmente, mais le risque aussi.',
      tone: 'risk',
    }
  }

  return {
    mode: 'safer',
    winChancePoints: Math.min(18, 9 + refusalStreak * 3),
    purseMultiplier: Math.max(0.45, 0.72 - refusalStreak * 0.07),
    opponentRatingDelta: -Math.min(12, 5 + refusalStreak * 2),
    advice: 'Nouvelle offre après votre refus : adversaire plus abordable, mais bourse réduite.',
    tone: 'opportunity',
  }
}

export function createReplacementFightEvents(
  events: CareerEvent[],
  refusedEventIndex: number,
  refusalNumber: number,
  refusedOpponent: RefusedOpponent,
): CareerEvent[] {
  const refusedEvent = events[refusedEventIndex]
  if (!refusedEvent) return []

  const refusedSequenceId = refusedEvent.fightSequence?.id
  const sourceEvents = refusedSequenceId
    ? events.filter((event) => event.fightSequence?.id === refusedSequenceId)
    : [refusedEvent]
  const replacementSequenceId = refusedSequenceId
    ? `${refusedSequenceId}-replacement-${refusalNumber}`
    : null
  const excludedOpponentIds = Array.from(new Set([
    ...(refusedEvent.excludedOpponentIds ?? []),
    ...(refusedOpponent.id ? [refusedOpponent.id] : []),
  ]))
  const excludedOpponentNames = Array.from(new Set([
    ...(refusedEvent.excludedOpponentNames ?? []),
    refusedOpponent.name,
  ]))

  return sourceEvents.map((event, index) => ({
    ...event,
    id: `${event.id}-replacement-${refusalNumber}-${index + 1}`,
    fightSequence: event.fightSequence && replacementSequenceId
      ? { ...event.fightSequence, id: replacementSequenceId }
      : event.fightSequence,
    excludedOpponentIds,
    excludedOpponentNames,
  }))
}

export function createFightRefusalTimeline(
  events: CareerEvent[],
  refusedEventIndex: number,
  followUp: CareerEvent,
  replacementFightEvents: CareerEvent[],
): CareerEvent[] {
  const refusedEvent = events[refusedEventIndex]
  if (!refusedEvent) return events

  const remainingEvents = events.slice(refusedEventIndex + 1)
    .filter((event) => !refusedEvent.fightSequence || event.fightSequence?.id !== refusedEvent.fightSequence.id)

  return [
    ...events.slice(0, refusedEventIndex + 1),
    followUp,
    ...replacementFightEvents,
    ...remainingEvents,
  ]
}
