import type { ChoiceItem, TraitEffects } from './gameData'

export type PersonalityKey = 'provocation' | 'professionalism' | 'loyalty' | 'ambition' | 'selfControl' | 'showmanship'
export type PersonalityScores = Record<PersonalityKey, number>
export type PersonalityEffects = Partial<PersonalityScores>
export type NarrativeReaction = 'trash-talk' | 'showmanship' | 'professionalism' | 'loyalty' | 'ambition' | 'risk' | 'luxury'

export interface PersonalityBadge {
  id: string
  title: string
  description: string
}

export interface CareerIdentityModifiers {
  title: string
  description: string
  sportGrowth: number
  mediaGrowth: number
  commercialGrowth: number
  fatigueLoad: number
  controversyLoad: number
  readinessGrowth: number
  teamTrustGrowth: number
  teamTrustPenalty: number
}

export const MAX_ACTIVE_PERSONALITY_BADGES = 2

export function resolvePersonalityBadgeState(
  activeBadges: string[],
  unlockedHistory: string[],
  eligibleBadges: string[],
  forcedBadge?: string,
) {
  const active = [...new Set(activeBadges)].slice(0, MAX_ACTIVE_PERSONALITY_BADGES)
  const history = [...new Set([...unlockedHistory, ...active])]
  const eligible = [...new Set(eligibleBadges)]
  const newlyEligible = eligible.filter((badge) => !active.includes(badge))
  const badgePool = [...new Set([
    ...(newlyEligible.length > 0 ? newlyEligible : active),
    ...active,
    ...eligible,
  ])]

  if (forcedBadge) {
    const replaceIndex = badgePool.indexOf(forcedBadge)
    if (replaceIndex >= 0) badgePool.splice(replaceIndex, 1)
    badgePool.unshift(forcedBadge)
  }

  const nextActiveBadges = badgePool.slice(0, MAX_ACTIVE_PERSONALITY_BADGES)
  const newlyUnlockedBadges = nextActiveBadges.filter((badge) => !history.includes(badge))
  return {
    activeBadges: nextActiveBadges,
    unlockedHistory: [...new Set([...history, ...nextActiveBadges])],
    newlyUnlockedBadges,
  }
}

type BadgeModifierKey = Exclude<keyof CareerIdentityModifiers, 'title' | 'description'>

interface PersonalityBadgeDefinition {
  impact: string
  modifiers: Partial<Record<BadgeModifierKey, number>>
  gameplay: Partial<PersonalityBadgeGameplayEffects>
}

export interface PersonalityBadgeGameplayEffects {
  injuryRiskMultiplier: number
  losingStreakPenaltyMultiplier: number
  tacticalChoiceBonus: number
  chaosNotorietyBonus: number
  spectacularNotorietyBonus: number
  victoryTeamTrustBonus: number
  underdogScoreBonus: number
}

export const personalityBadgeDefinitions: Record<string, PersonalityBadgeDefinition> = {
  'Bad Boy': {
    impact: 'Exposition +16 % · partenaires −4 % · controverse +12 % · improvisation réussie : notoriété +2',
    modifiers: { mediaGrowth: 1.16, commercialGrowth: .96, fatigueLoad: 1.03, controversyLoad: 1.12, readinessGrowth: .96, teamTrustGrowth: .9, teamTrustPenalty: 1.15 },
    gameplay: { chaosNotorietyBonus: 2 },
  },
  'Professionnel modèle': {
    impact: 'Sport +4 % · partenaires et préparation +5 % · controverse −12 % · risque de blessure −18 %',
    modifiers: { sportGrowth: 1.04, commercialGrowth: 1.05, mediaGrowth: .94, fatigueLoad: .94, controversyLoad: .88, readinessGrowth: 1.05, teamTrustGrowth: 1.15, teamTrustPenalty: .85 },
    gameplay: { injuryRiskMultiplier: .82 },
  },
  Showman: {
    impact: 'Exposition +15 % · partenaires +10 % · fatigue +6 % · finition spectaculaire : notoriété +3',
    modifiers: { sportGrowth: .97, mediaGrowth: 1.15, commercialGrowth: 1.1, fatigueLoad: 1.06, readinessGrowth: .97, teamTrustGrowth: .95, teamTrustPenalty: 1.08 },
    gameplay: { spectacularNotorietyBonus: 3 },
  },
  'Fidèle aux siens': {
    impact: 'Partenaires +8 % · controverse −10 % · confiance du staff +20 % · victoire : staff +2',
    modifiers: { sportGrowth: .99, commercialGrowth: 1.08, mediaGrowth: .98, fatigueLoad: .97, controversyLoad: .9, readinessGrowth: 1.02, teamTrustGrowth: 1.2, teamTrustPenalty: .8 },
    gameplay: { victoryTeamTrustBonus: 2 },
  },
  Conquérant: {
    impact: 'Sport +4 % · préparation et staff +5 % · fatigue +8 % · contre un adversaire supérieur : combat +2',
    modifiers: { sportGrowth: 1.04, mediaGrowth: 1.03, commercialGrowth: 1.02, fatigueLoad: 1.08, controversyLoad: 1.04, readinessGrowth: 1.05, teamTrustGrowth: 1.05, teamTrustPenalty: 1.08 },
    gameplay: { underdogScoreBonus: 2 },
  },
  'Glace dans les veines': {
    impact: 'Fatigue −8 % · controverse −18 % · préparation +4 % · pénalité mentale de série de défaites −50 %',
    modifiers: { sportGrowth: 1.02, mediaGrowth: .9, commercialGrowth: .96, fatigueLoad: .92, controversyLoad: .82, readinessGrowth: 1.04, teamTrustGrowth: 1.1, teamTrustPenalty: .85 },
    gameplay: { losingStreakPenaltyMultiplier: .5 },
  },
  Caméléon: {
    impact: 'Sport, exposition, partenaires et préparation +2 % · fatigue −3 % · lecture du match-up +1,5',
    modifiers: { sportGrowth: 1.02, mediaGrowth: 1.02, commercialGrowth: 1.02, fatigueLoad: .97, controversyLoad: .95, readinessGrowth: 1.02, teamTrustGrowth: 1.05, teamTrustPenalty: .95 },
    gameplay: { tacticalChoiceBonus: 1.5 },
  },
  'Descente aux enfers': {
    impact: 'Sport −18 % · exposition −22 % · partenaires −58 % · fatigue +28 % · controverse +60 %',
    modifiers: { sportGrowth: .82, mediaGrowth: .78, commercialGrowth: .42, fatigueLoad: 1.28, controversyLoad: 1.6, readinessGrowth: .72, teamTrustGrowth: .55, teamTrustPenalty: 1.5 },
    gameplay: { injuryRiskMultiplier: 1.35, losingStreakPenaltyMultiplier: 1.25 },
  },
}

export function getPersonalityBadgeGameplayEffects(badges: string[]): PersonalityBadgeGameplayEffects {
  const effects: PersonalityBadgeGameplayEffects = {
    injuryRiskMultiplier: 1,
    losingStreakPenaltyMultiplier: 1,
    tacticalChoiceBonus: 0,
    chaosNotorietyBonus: 0,
    spectacularNotorietyBonus: 0,
    victoryTeamTrustBonus: 0,
    underdogScoreBonus: 0,
  }
  for (const badge of badges.slice(0, MAX_ACTIVE_PERSONALITY_BADGES)) {
    const gameplay = personalityBadgeDefinitions[badge]?.gameplay
    if (!gameplay) continue
    effects.injuryRiskMultiplier *= gameplay.injuryRiskMultiplier ?? 1
    effects.losingStreakPenaltyMultiplier *= gameplay.losingStreakPenaltyMultiplier ?? 1
    effects.tacticalChoiceBonus += gameplay.tacticalChoiceBonus ?? 0
    effects.chaosNotorietyBonus += gameplay.chaosNotorietyBonus ?? 0
    effects.spectacularNotorietyBonus += gameplay.spectacularNotorietyBonus ?? 0
    effects.victoryTeamTrustBonus += gameplay.victoryTeamTrustBonus ?? 0
    effects.underdogScoreBonus += gameplay.underdogScoreBonus ?? 0
  }
  return effects
}

export function getPersonalityBadgeImpact(title: string) {
  return personalityBadgeDefinitions[title]?.impact ?? 'Ce badge influence durablement la trajectoire du fighter.'
}

export const personalityLabels: Record<PersonalityKey, string> = {
  provocation: 'Provocation',
  professionalism: 'Professionnalisme',
  loyalty: 'Loyauté',
  ambition: 'Ambition',
  selfControl: 'Maîtrise de soi',
  showmanship: 'Sens du spectacle',
}

const basePersonality: PersonalityScores = {
  provocation: 50,
  professionalism: 50,
  loyalty: 50,
  ambition: 50,
  selfControl: 50,
  showmanship: 50,
}

const explicitEffects: Record<string, PersonalityEffects> = {
  'mma-school': { professionalism: 2, ambition: 1, selfControl: 2, provocation: -1 },
  'striking-school': { ambition: 2, showmanship: 3, provocation: 2, selfControl: -1 },
  'ground-school': { professionalism: 2, selfControl: 3, showmanship: -2, provocation: -1 },

  'classic-training': { professionalism: 3, selfControl: 2, ambition: 1 },
  'pro-child': { ambition: 4, showmanship: 2, professionalism: 2, selfControl: -2 },
  'popular-neighborhood': { loyalty: 5, provocation: 4, ambition: 3, professionalism: -2 },
  'academic-prodigy': { ambition: 4, professionalism: 4, selfControl: 1, provocation: -2 },
  'late-reveal': { ambition: 3, loyalty: 2, showmanship: -2, selfControl: 1 },

  'model-student': { professionalism: 6, selfControl: 4, provocation: -5, showmanship: -2 },
  obsessive: { ambition: 7, professionalism: 3, selfControl: -4, provocation: 2 },
  observer: { selfControl: 6, professionalism: 2, showmanship: -5, provocation: -3 },
  rebel: { provocation: 8, showmanship: 3, ambition: 3, professionalism: -6, selfControl: -4 },
  'natural-leader': { ambition: 4, loyalty: 3, showmanship: 5, provocation: 2 },
  'balanced-life': { selfControl: 5, professionalism: 3, loyalty: 3, ambition: -1 },

  'supportive-family': { loyalty: 6, selfControl: 2, professionalism: 3, provocation: -2, showmanship: -2 },
  'demanding-parent': { professionalism: 3, ambition: 5, selfControl: -3, showmanship: -1, provocation: 1, loyalty: 1 },
  'quiet-family': { selfControl: 4, loyalty: 2, showmanship: -4, provocation: -2 },
  'competitive-siblings': { ambition: 5, provocation: 2, loyalty: 2, selfControl: -2 },
  'sacrificing-family': { loyalty: 7, professionalism: 3, ambition: 2, showmanship: -3 },
  'neighborhood-circle': { loyalty: 6, provocation: 5, showmanship: 3, professionalism: -4, selfControl: -2 },

  'specialist-school': { professionalism: 6, ambition: 5, selfControl: 1, provocation: -3, showmanship: 1, loyalty: -1 },
  'mma-mentor': { professionalism: 4, selfControl: 5, loyalty: 2, showmanship: -2 },
  'national-school': { professionalism: 7, ambition: 4, selfControl: 3, provocation: -5, showmanship: -3 },
  'neighborhood-club': { loyalty: 6, ambition: 3, provocation: 3, professionalism: -2 },
  'elite-academy': { professionalism: 6, ambition: 6, showmanship: 1, loyalty: -2, provocation: -3 },
  'independent-gym': { ambition: 3, provocation: 3, selfControl: -1, professionalism: -2, showmanship: 2 },
}

function sign(value: number) {
  return value === 0 ? 0 : value > 0 ? 1 : -1
}

function deriveFromSportingEffects(effects: TraitEffects): PersonalityEffects {
  const result: PersonalityEffects = {
    provocation: sign(Math.max(0, effects.confidence ?? 0)),
    professionalism: sign(Math.max(0, (effects.discipline ?? 0) + (effects.fightIq ?? 0))),
    loyalty: sign(Math.max(0, effects.resilience ?? 0)),
    ambition: sign(Math.max(0, (effects.confidence ?? 0) + (effects.athleticism ?? 0) + (effects.technique ?? 0))),
    selfControl: sign(Math.max(0, (effects.composure ?? 0) + (effects.defense ?? 0))),
    showmanship: sign(Math.max(0, (effects.popularity ?? 0) + (effects.notoriety ?? 0))),
  }
  if (Object.values(result).every((value) => value === 0)) result.ambition = 1
  return result
}

export function getChoicePersonalityEffects(choice: ChoiceItem): PersonalityEffects {
  return explicitEffects[choice.id] ?? deriveFromSportingEffects(choice.effects)
}

export function calculatePersonality(items: Array<ChoiceItem | null>): PersonalityScores {
  const scores = { ...basePersonality }
  for (const item of items) {
    if (!item) continue
    for (const [key, amount] of Object.entries(getChoicePersonalityEffects(item))) {
      scores[key as PersonalityKey] += amount ?? 0
    }
  }
  for (const key of Object.keys(scores) as PersonalityKey[]) scores[key] = Math.max(25, Math.min(85, scores[key]))
  return scores
}

export function getPersonalityArchetype(scores: PersonalityScores) {
  const ordered = (Object.keys(scores) as PersonalityKey[]).sort((a, b) => scores[b] - scores[a])
  const primary = ordered[0]
  const titles: Record<PersonalityKey, string> = {
    provocation: 'Tempérament provocateur',
    professionalism: 'Professionnel modèle',
    loyalty: 'Fidèle à ses racines',
    ambition: 'Compétiteur dévoré d’ambition',
    selfControl: 'Force tranquille',
    showmanship: 'Showman naturel',
  }
  return { key: primary, title: titles[primary], secondary: personalityLabels[ordered[1]] }
}

export function getReactionFit(scores: PersonalityScores, reaction?: NarrativeReaction) {
  if (!reaction) return { modifier: 0, label: '' }
  const affinity: Record<NarrativeReaction, number> = {
    'trash-talk': scores.provocation * .45 + scores.showmanship * .25 + scores.ambition * .15 + (100 - scores.professionalism) * .1 + (100 - scores.selfControl) * .05,
    showmanship: scores.showmanship * .7 + scores.ambition * .2 + scores.provocation * .1,
    professionalism: scores.professionalism * .6 + scores.selfControl * .4,
    loyalty: scores.loyalty * .7 + scores.selfControl * .3,
    ambition: scores.ambition * .65 + scores.professionalism * .2 + scores.selfControl * .15,
    risk: scores.provocation * .35 + scores.ambition * .35 + scores.showmanship * .2 + (100 - scores.selfControl) * .1,
    luxury: scores.showmanship * .45 + scores.ambition * .35 + scores.provocation * .1 + (100 - scores.loyalty) * .1,
  }
  const value = affinity[reaction]
  if (value >= 66) return { modifier: 2, label: 'Réaction parfaitement naturelle' }
  if (value >= 58) return { modifier: 1, label: 'Réaction cohérente avec sa personnalité' }
  if (value <= 45) return { modifier: -2, label: 'Réaction forcée, contraire à son tempérament' }
  if (value <= 51) return { modifier: -1, label: 'Réaction peu naturelle' }
  return { modifier: 0, label: 'Réaction neutre' }
}

export function getCareerIdentityModifiers(scores: PersonalityScores, badges: string[] = []): CareerIdentityModifiers {
  const title = scores.provocation >= 62 && scores.showmanship >= 57
    ? 'Star provocatrice'
    : scores.professionalism >= 62 && scores.selfControl >= 58
      ? 'Pur compétiteur'
      : scores.loyalty >= 64
        ? 'Héros de ses racines'
        : scores.showmanship >= 62
          ? 'Showman populaire'
          : scores.ambition >= 64
            ? 'Chasseur d’opportunités'
            : 'Profil hybride'
  const descriptions: Record<string, string> = {
    'Star provocatrice': 'La notoriété grimpe vite et peut provoquer des offres inattendues, mais la controverse, la fatigue médiatique et les tensions avec le staff augmentent.',
    'Pur compétiteur': 'La progression sportive, la récupération et la confiance du staff sont favorisées, au prix d’une croissance médiatique moins explosive.',
    'Héros de ses racines': 'La popularité durable et les partenaires fidèles progressent mieux, mais les obligations envers l’entourage prennent du temps.',
    'Showman populaire': 'Les apparitions et les performances spectaculaires deviennent plus rentables, avec davantage de distractions autour du camp.',
    'Chasseur d’opportunités': 'Les choix ambitieux accélèrent les contrats et le développement, mais exposent davantage aux décisions risquées.',
    'Profil hybride': 'Aucune voie n’est surspécialisée : le fighter conserve une bonne liberté de réaction sans bonus extrême.',
  }

  let sportGrowth = clampPersonalityMultiplier(1 + (scores.professionalism - 50) * .004 + (scores.selfControl - 50) * .002 + (scores.ambition - 50) * .0015 - (scores.provocation - 50) * .001)
  let mediaGrowth = clampPersonalityMultiplier(1 + (scores.showmanship - 50) * .012 + (scores.provocation - 50) * .007 + (scores.ambition - 50) * .002 - (scores.professionalism - 50) * .002, .68, 1.52)
  let commercialGrowth = clampPersonalityMultiplier(1 + (scores.showmanship - 50) * .005 + (scores.professionalism - 50) * .004 + (scores.loyalty - 50) * .001 - Math.max(0, scores.provocation - 65) * .004, .78, 1.3)
  let fatigueLoad = clampPersonalityMultiplier(1 - (scores.professionalism - 50) * .0025 - (scores.selfControl - 50) * .002 + (scores.provocation - 50) * .0015, .82, 1.2)
  let controversyLoad = clampPersonalityMultiplier(1 + (scores.provocation - 50) * .012 + (scores.showmanship - 50) * .003 - (scores.selfControl - 50) * .007 - (scores.professionalism - 50) * .003, .55, 1.6)
  let readinessGrowth = clampPersonalityMultiplier(1 + (scores.professionalism - 50) * .0025 + (scores.selfControl - 50) * .0025 + (scores.ambition - 50) * .002 - (scores.provocation - 50) * .0015, .84, 1.16)
  let teamTrustGrowth = clampPersonalityMultiplier(1 + (scores.loyalty - 50) * .003 + (scores.professionalism - 50) * .003 + (scores.selfControl - 50) * .001, .82, 1.2)
  let teamTrustPenalty = clampPersonalityMultiplier(1 + (scores.provocation - 50) * .004 - (scores.selfControl - 50) * .003 - (scores.loyalty - 50) * .001, .8, 1.22)

  const activeBadges = badges.slice(0, MAX_ACTIVE_PERSONALITY_BADGES)
  const badgeValues: Record<BadgeModifierKey, number> = { sportGrowth, mediaGrowth, commercialGrowth, fatigueLoad, controversyLoad, readinessGrowth, teamTrustGrowth, teamTrustPenalty }
  for (const badge of activeBadges) {
    const modifiers = personalityBadgeDefinitions[badge]?.modifiers
    if (!modifiers) continue
    for (const key of Object.keys(badgeValues) as BadgeModifierKey[]) badgeValues[key] *= modifiers[key] ?? 1
  }
  ;({ sportGrowth, mediaGrowth, commercialGrowth, fatigueLoad, controversyLoad, readinessGrowth, teamTrustGrowth, teamTrustPenalty } = badgeValues)

  const downfall = activeBadges.includes('Descente aux enfers')

  return {
    title,
    description: descriptions[title],
    sportGrowth: clampPersonalityMultiplier(sportGrowth, downfall ? .65 : .88, 1.18),
    mediaGrowth: clampPersonalityMultiplier(mediaGrowth, downfall ? .55 : .8, 1.35),
    commercialGrowth: clampPersonalityMultiplier(commercialGrowth, downfall ? .3 : .82, 1.25),
    fatigueLoad: clampPersonalityMultiplier(fatigueLoad, .78, downfall ? 1.55 : 1.2),
    controversyLoad: clampPersonalityMultiplier(controversyLoad, .65, downfall ? 2 : 1.4),
    readinessGrowth: clampPersonalityMultiplier(readinessGrowth, downfall ? .55 : .86, 1.14),
    teamTrustGrowth: clampPersonalityMultiplier(teamTrustGrowth, downfall ? .4 : .8, 1.25),
    teamTrustPenalty: clampPersonalityMultiplier(teamTrustPenalty, .78, downfall ? 1.7 : 1.25),
  }
}

function clampPersonalityMultiplier(value: number, minimum = .82, maximum = 1.2) {
  return Math.max(minimum, Math.min(maximum, value))
}

export function evolvePersonality(scores: PersonalityScores, reaction?: NarrativeReaction): PersonalityScores {
  if (!reaction) return scores
  const effects: Record<NarrativeReaction, PersonalityEffects> = {
    'trash-talk': { provocation: 2, showmanship: 1, professionalism: -1, selfControl: -1 },
    showmanship: { showmanship: 2, ambition: 1 },
    professionalism: { professionalism: 2, selfControl: 1, provocation: -1 },
    loyalty: { loyalty: 2, selfControl: 1 },
    ambition: { ambition: 2, professionalism: 1 },
    risk: { provocation: 1, ambition: 1, selfControl: -1 },
    luxury: { showmanship: 1, ambition: 1, loyalty: -1 },
  }
  const next = { ...scores }
  for (const [key, amount] of Object.entries(effects[reaction])) next[key as PersonalityKey] = Math.max(25, Math.min(85, next[key as PersonalityKey] + (amount ?? 0)))
  return next
}

export function derivePersonalityBadges(scores: PersonalityScores, reactions: Record<string, number>, context: { originId: string; adolescenceId: string; entourageId: string; amateurStartId: string }): PersonalityBadge[] {
  const badges: PersonalityBadge[] = []
  const streetRoots = context.originId === 'popular-neighborhood' || context.adolescenceId === 'rebel' || context.entourageId === 'neighborhood-circle' || context.amateurStartId === 'neighborhood-club'
  if (streetRoots && ((scores.provocation >= 68 && (reactions['trash-talk'] ?? 0) >= 1) || (scores.provocation >= 62 && (reactions['trash-talk'] ?? 0) >= 2))) badges.push({ id: 'bad-boy', title: 'Bad Boy', description: `Provocation, rivalités et authenticité de rue sont devenues sa marque. ${getPersonalityBadgeImpact('Bad Boy')}` })
  if (scores.professionalism >= 67 && scores.selfControl >= 60 && (reactions.professionalism ?? 0) >= 2) badges.push({ id: 'role-model', title: 'Professionnel modèle', description: `Son sérieux rassure les coachs, les ligues et les sponsors. ${getPersonalityBadgeImpact('Professionnel modèle')}` })
  if (scores.showmanship >= 66 && (reactions.showmanship ?? 0) >= 2) badges.push({ id: 'showman', title: 'Showman', description: `Il sait transformer chaque apparition en événement. ${getPersonalityBadgeImpact('Showman')}` })
  if (scores.loyalty >= 67 && (reactions.loyalty ?? 0) >= 2) badges.push({ id: 'roots', title: 'Fidèle aux siens', description: `Sa famille et son quartier font partie de son identité publique. ${getPersonalityBadgeImpact('Fidèle aux siens')}` })
  if (scores.ambition >= 67 && ((reactions.ambition ?? 0) >= 2 || (reactions.risk ?? 0) >= 3)) badges.push({ id: 'conqueror', title: 'Conquérant', description: `Il transforme chaque étape en objectif à dépasser. ${getPersonalityBadgeImpact('Conquérant')}` })
  if (scores.selfControl >= 67 && (reactions.professionalism ?? 0) + (reactions.loyalty ?? 0) >= 3) badges.push({ id: 'ice-cold', title: 'Glace dans les veines', description: `Il reste lucide quand la carrière devient chaotique. ${getPersonalityBadgeImpact('Glace dans les veines')}` })
  const scoreRange = Math.max(...Object.values(scores)) - Math.min(...Object.values(scores))
  const variedReactions = Object.values(reactions).filter((count) => count > 0).length
  if (scoreRange <= 11 && variedReactions >= 4) badges.push({ id: 'chameleon', title: 'Caméléon', description: `Il sait changer de registre sans renier son identité. ${getPersonalityBadgeImpact('Caméléon')}` })
  return badges
}
