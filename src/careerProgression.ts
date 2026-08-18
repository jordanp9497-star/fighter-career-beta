import type { FightingStyle, TraitKey, TraitScores } from './gameData'

export interface CareerLevel {
  id: string
  title: string
  minimumRating: number
  minimumWinRate: number
  minimumWins: number
  minimumNotoriety: number
}

export type ProspectOpportunityTier = 'standard' | 'accelerated' | 'generational' | 'historic'

export interface ProspectOpportunityInput {
  age: number
  styleId: string
  traits: TraitScores
  record: { wins: number; losses: number }
  sportingNotoriety: number
  rareTraitId?: string | null
  destinyTier?: 'standard' | 'favored' | 'god-roll'
  isProfessional?: boolean
}

export type NotorietyLabel = 'Locale' | 'Régionale' | 'Nationale' | 'Continentale' | 'Internationale' | 'Légendaire'

const performanceTraits: TraitKey[] = [
  'technique',
  'athleticism',
  'fightIq',
  'defense',
  'discipline',
  'composure',
  'resilience',
  'confidence',
]

const amateurLevels: CareerLevel[] = [
  { id: 'local', title: 'Circuit amateur local', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'regional', title: 'Compétitions régionales', minimumRating: 52, minimumWinRate: 0.4, minimumWins: 1, minimumNotoriety: 7 },
  { id: 'national', title: 'Championnat national', minimumRating: 58, minimumWinRate: 0.55, minimumWins: 3, minimumNotoriety: 16 },
  { id: 'continental', title: 'Circuit continental', minimumRating: 64, minimumWinRate: 0.6, minimumWins: 6, minimumNotoriety: 28 },
  { id: 'youth-world', title: 'Mondial jeunes', minimumRating: 69, minimumWinRate: 0.65, minimumWins: 9, minimumNotoriety: 40 },
  { id: 'world', title: 'Championnat du monde', minimumRating: 75, minimumWinRate: 0.68, minimumWins: 13, minimumNotoriety: 58 },
]

const boxingLevels: CareerLevel[] = [
  ...amateurLevels,
  { id: 'private-ranking', title: 'Classement des ceintures privées', minimumRating: 79, minimumWinRate: 0.7, minimumWins: 10, minimumNotoriety: 70 },
  { id: 'private-belt', title: 'Ceinture internationale', minimumRating: 83, minimumWinRate: 0.74, minimumWins: 13, minimumNotoriety: 82 },
  { id: 'world-belt', title: 'Championnat mondial professionnel', minimumRating: 101, minimumWinRate: 1, minimumWins: 99, minimumNotoriety: 101 },
]

const mmaLevels: CareerLevel[] = [
  { id: 'mma-amateur-local', title: 'MMA amateur local', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'mma-amateur-regional', title: 'MMA amateur régional', minimumRating: 53, minimumWinRate: 0.45, minimumWins: 1, minimumNotoriety: 8 },
  { id: 'mma-amateur-national', title: 'MMA amateur national', minimumRating: 59, minimumWinRate: 0.56, minimumWins: 4, minimumNotoriety: 18 },
  { id: 'mma-small-promotion', title: 'Petite organisation professionnelle', minimumRating: 65, minimumWinRate: 0.6, minimumWins: 5, minimumNotoriety: 30 },
  { id: 'mma-rising-promotion', title: 'Global Fight League', minimumRating: 73, minimumWinRate: 0.66, minimumWins: 8, minimumNotoriety: 52 },
  { id: 'mma-elite', title: 'Apex Fighting Championship', minimumRating: 82, minimumWinRate: 0.72, minimumWins: 11, minimumNotoriety: 78 },
  { id: 'mma-title', title: 'Ceinture Apex', minimumRating: 101, minimumWinRate: 1, minimumWins: 99, minimumNotoriety: 101 },
  { id: 'mma-legendary', title: 'Ultimate Titan Championship', minimumRating: 101, minimumWinRate: 1, minimumWins: 99, minimumNotoriety: 101 },
  { id: 'mma-legendary-title', title: 'Ceinture UTC', minimumRating: 101, minimumWinRate: 1, minimumWins: 99, minimumNotoriety: 101 },
]

const muayThaiLevels: CareerLevel[] = [
  { id: 'muay-local', title: 'Circuit amateur local de muay thaï', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'muay-national', title: 'Championnat national', minimumRating: 58, minimumWinRate: 0.58, minimumWins: 5, minimumNotoriety: 16 },
  { id: 'muay-continental', title: 'Circuit continental de stadiums', minimumRating: 65, minimumWinRate: 0.65, minimumWins: 8, minimumNotoriety: 30 },
  { id: 'muay-world', title: 'Championnat mondial fédéral', minimumRating: 73, minimumWinRate: 0.68, minimumWins: 11, minimumNotoriety: 48 },
  { id: 'muay-private', title: 'Siam Elite Championship', minimumRating: 81, minimumWinRate: 0.7, minimumWins: 15, minimumNotoriety: 68 },
]

const kickboxingLevels: CareerLevel[] = [
  { id: 'kick-local', title: 'Open national', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'kick-national', title: 'Coupe nationale', minimumRating: 57, minimumWinRate: 0.58, minimumWins: 5, minimumNotoriety: 14 },
  { id: 'kick-continental', title: 'Coupe continentale', minimumRating: 64, minimumWinRate: 0.65, minimumWins: 7, minimumNotoriety: 28 },
  { id: 'kick-world-cup', title: 'Coupe du monde', minimumRating: 72, minimumWinRate: 0.7, minimumWins: 10, minimumNotoriety: 46 },
  { id: 'kick-private', title: 'Zenith World Circuit', minimumRating: 80, minimumWinRate: 0.72, minimumWins: 14, minimumNotoriety: 66 },
]

const bjjLevels: CareerLevel[] = [
  { id: 'bjj-open', title: 'International Open', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'bjj-national', title: 'Championnat national', minimumRating: 57, minimumWinRate: 0.6, minimumWins: 5, minimumNotoriety: 12 },
  { id: 'bjj-continental', title: 'Championnat continental', minimumRating: 64, minimumWinRate: 0.65, minimumWins: 7, minimumNotoriety: 26 },
  { id: 'bjj-pan-global', title: 'Circuit Pan-Global', minimumRating: 72, minimumWinRate: 0.68, minimumWins: 10, minimumNotoriety: 44 },
  { id: 'bjj-world', title: 'Mondial de grappling', minimumRating: 80, minimumWinRate: 0.7, minimumWins: 14, minimumNotoriety: 64 },
]

const judoLevels: CareerLevel[] = [
  { id: 'judo-national', title: 'Circuit national', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'judo-continental-open', title: 'Continental Open', minimumRating: 58, minimumWinRate: 0.55, minimumWins: 4, minimumNotoriety: 12 },
  { id: 'judo-grand-prix', title: 'Grand Prix mondial', minimumRating: 66, minimumWinRate: 0.6, minimumWins: 6, minimumNotoriety: 27 },
  { id: 'judo-grand-slam', title: 'Grand Slam', minimumRating: 74, minimumWinRate: 0.62, minimumWins: 9, minimumNotoriety: 45 },
  { id: 'judo-world', title: 'Masters et championnat du monde', minimumRating: 82, minimumWinRate: 0.65, minimumWins: 13, minimumNotoriety: 65 },
  { id: 'judo-olympic', title: 'Jeux mondiaux', minimumRating: 87, minimumWinRate: 0.68, minimumWins: 16, minimumNotoriety: 84 },
]

const wrestlingLevels: CareerLevel[] = [
  { id: 'wrestling-national', title: 'Championnat national', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'wrestling-continental', title: 'Championnat continental', minimumRating: 59, minimumWinRate: 0.58, minimumWins: 4, minimumNotoriety: 14 },
  { id: 'wrestling-ranking', title: 'Ranking Series', minimumRating: 67, minimumWinRate: 0.62, minimumWins: 6, minimumNotoriety: 29 },
  { id: 'wrestling-world', title: 'Championnat du monde', minimumRating: 76, minimumWinRate: 0.64, minimumWins: 9, minimumNotoriety: 48 },
  { id: 'wrestling-olympic', title: 'Qualification olympique', minimumRating: 84, minimumWinRate: 0.66, minimumWins: 13, minimumNotoriety: 68 },
]

const taekwondoLevels: CareerLevel[] = [
  { id: 'tkd-national', title: 'Circuit national', minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: 'tkd-g2', title: 'Open international G2', minimumRating: 57, minimumWinRate: 0.58, minimumWins: 4, minimumNotoriety: 12 },
  { id: 'tkd-continental', title: 'Championnat continental', minimumRating: 65, minimumWinRate: 0.62, minimumWins: 6, minimumNotoriety: 27 },
  { id: 'tkd-grand-prix', title: 'Grand Prix mondial', minimumRating: 73, minimumWinRate: 0.64, minimumWins: 9, minimumNotoriety: 45 },
  { id: 'tkd-world', title: 'Championnat du monde', minimumRating: 81, minimumWinRate: 0.66, minimumWins: 13, minimumNotoriety: 65 },
  { id: 'tkd-olympic', title: 'Jeux mondiaux', minimumRating: 86, minimumWinRate: 0.68, minimumWins: 16, minimumNotoriety: 84 },
]

export function getCareerTrack(style: FightingStyle): CareerLevel[] {
  if (style.id === 'boxing') return boxingLevels
  if (style.id === 'mma') return mmaLevels
  if (style.id === 'muay-thai') return muayThaiLevels
  if (style.id === 'kickboxing') return kickboxingLevels
  if (style.id === 'bjj') return bjjLevels
  if (style.id === 'judo') return judoLevels
  if (style.id === 'wrestling') return wrestlingLevels
  if (style.id === 'taekwondo') return taekwondoLevels
  return amateurLevels
}

export function getMinimumProfessionalLevelIndex(track: CareerLevel[], styleId: string): number {
  const firstProfessionalLevelId: Record<string, string> = {
    mma: 'mma-small-promotion',
    boxing: 'private-ranking',
    'muay-thai': 'muay-private',
    kickboxing: 'kick-private',
  }
  const levelId = firstProfessionalLevelId[styleId]
  if (!levelId) return track.length

  const professionalLevelIndex = track.findIndex((level) => level.id === levelId)
  return professionalLevelIndex >= 0 ? professionalLevelIndex : track.length
}

export function normalizeCareerLevelIndexForStatus(
  track: CareerLevel[],
  styleId: string,
  levelIndex: number,
  isProfessional: boolean,
): number {
  const clampedIndex = Math.max(0, Math.min(levelIndex, track.length - 1))
  const professionalLevelIndex = getMinimumProfessionalLevelIndex(track, styleId)
  if (professionalLevelIndex >= track.length) return clampedIndex

  return isProfessional
    ? Math.max(clampedIndex, professionalLevelIndex)
    : Math.min(clampedIndex, Math.max(0, professionalLevelIndex - 1))
}

export function getPerformanceRating(traits: TraitScores): number {
  return performanceTraits.reduce((total, key) => total + traits[key], 0) / performanceTraits.length
}

export function getStylePerformanceRating(traits: TraitScores, styleId: string): number {
  if (!['mma', 'bjj', 'wrestling', 'judo'].includes(styleId)) return getPerformanceRating(traits)
  const specialistTraits: TraitKey[] = styleId === 'bjj'
    ? ['technique', 'grappling', 'fightIq', 'defense', 'discipline', 'composure', 'resilience', 'confidence']
    : styleId === 'wrestling'
      ? ['technique', 'wrestling', 'athleticism', 'fightIq', 'defense', 'discipline', 'resilience', 'confidence']
      : ['technique', 'grappling', 'wrestling', 'fightIq', 'defense', 'discipline', 'composure', 'resilience', 'confidence']
  return specialistTraits.reduce((total, key) => total + traits[key], 0) / specialistTraits.length
}

export function getWinRate(record: { wins: number; losses: number }): number {
  const total = record.wins + record.losses
  return total === 0 ? 0 : record.wins / total
}

export function getProspectOpportunityTier(input: ProspectOpportunityInput): ProspectOpportunityTier {
  const rating = getStylePerformanceRating(input.traits, input.styleId)
  const winRate = getWinRate(input.record)
  const totalFights = input.record.wins + input.record.losses
  const eliteRareTraits = new Set(['young-prodigy', 'athletic-monster', 'tactical-genius', 'generational'])
  const exceptionalRareTraits = new Set(['young-prodigy', 'athletic-monster', 'tactical-genius', 'fighter-instinct', 'natural-power', 'generational'])
  const hasEliteTrait = Boolean(input.rareTraitId && eliteRareTraits.has(input.rareTraitId))
  const hasExceptionalTrait = Boolean(input.rareTraitId && exceptionalRareTraits.has(input.rareTraitId))
  const isGodRoll = input.destinyTier === 'god-roll'
  const isFavored = input.destinyTier === 'favored'
  const youthDemand = input.age <= 18 ? 4 : input.age <= 20 ? 2 : 0

  const historicProfile = Boolean(input.isProfessional)
    && input.record.wins >= 10
    && totalFights >= 10
    && winRate >= 0.9
    && rating >= 88 + youthDemand
    && input.sportingNotoriety >= 80
    && (input.rareTraitId === 'generational' || (isGodRoll && hasEliteTrait))
  if (historicProfile) return 'historic'

  const generationalProfile = input.record.wins >= 6
    && totalFights >= 6
    && winRate >= 0.84
    && rating >= 80 + youthDemand
    && input.sportingNotoriety >= 36 + youthDemand * 2
    && (hasEliteTrait || isGodRoll)
  if (generationalProfile) return 'generational'

  const acceleratedProfile = input.record.wins >= 3
    && totalFights >= 3
    && winRate >= 0.72
    && rating >= 68 + youthDemand
    && input.sportingNotoriety >= 14 + youthDemand
    && (hasExceptionalTrait || isFavored || isGodRoll || rating >= 76 + youthDemand)
  return acceleratedProfile ? 'accelerated' : 'standard'
}

export function isInternationalLevel(levelId: string): boolean {
  return [
    'continental',
    'youth-world',
    'world',
    'private-ranking',
    'private-belt',
    'world-belt',
    'mma-rising-promotion',
    'mma-elite',
    'mma-title',
    'mma-legendary',
    'mma-legendary-title',
    'muay-continental',
    'muay-world',
    'muay-private',
    'kick-continental',
    'kick-world-cup',
    'kick-private',
    'bjj-continental',
    'bjj-pan-global',
    'bjj-world',
    'judo-grand-prix',
    'judo-continental-open',
    'judo-grand-slam',
    'judo-world',
    'judo-olympic',
    'wrestling-ranking',
    'wrestling-continental',
    'wrestling-world',
    'wrestling-olympic',
    'tkd-continental',
    'tkd-grand-prix',
    'tkd-world',
    'tkd-olympic',
  ].includes(levelId)
}

export function getNotorietyLabel(
  value: number,
  careerLevelId = 'local',
  internationalWins = 0,
  hasLegendaryBelt = false,
): NotorietyLabel {
  if (hasLegendaryBelt) return 'Légendaire'

  const valueRank = value >= 88 ? 4 : value >= 72 ? 3 : value >= 50 ? 2 : value >= 25 ? 1 : 0
  const sportingRank = careerLevelId.includes('regional') || careerLevelId === 'regional'
    ? 1
    : careerLevelId.includes('national') || careerLevelId === 'national'
      ? 2
      : isInternationalLevel(careerLevelId) || careerLevelId === 'continental'
        ? internationalWins > 0 ? 4 : 3
        : 0
  const labels: NotorietyLabel[] = ['Locale', 'Régionale', 'Nationale', 'Continentale', 'Internationale', 'Légendaire']

  return labels[Math.min(valueRank, sportingRank, 4)]
}

export function getEligibleLevelIndex(
  track: CareerLevel[],
  traits: TraitScores,
  record: { wins: number; losses: number },
  currentIndex: number,
  accolades: string[] = [],
  styleId?: string,
  isProfessional = false,
): number {
  const rating = styleId ? getStylePerformanceRating(traits, styleId) : getPerformanceRating(traits)
  const winRate = getWinRate(record)
  const normalizedCurrentIndex = styleId
    ? normalizeCareerLevelIndexForStatus(track, styleId, currentIndex, isProfessional)
    : Math.max(0, Math.min(currentIndex, track.length - 1))
  const professionalLevelIndex = styleId
    ? getMinimumProfessionalLevelIndex(track, styleId)
    : track.length
  let highestIndex = normalizedCurrentIndex

  for (let index = normalizedCurrentIndex + 1; index < track.length; index += 1) {
    if (!isProfessional && professionalLevelIndex < track.length && index >= professionalLevelIndex) break

    const level = track[index]
    const olympicShortcut = accolades.includes('olympic-champion') && ['regional', 'national', 'continental', 'mma-amateur-regional', 'mma-amateur-national'].includes(level.id)
    const eligible = olympicShortcut || (
      rating >= level.minimumRating
      && winRate >= level.minimumWinRate
      && record.wins >= level.minimumWins
      && traits.notoriety >= level.minimumNotoriety
    )

    if (!eligible) break
    highestIndex = index
  }

  return Math.min(highestIndex, normalizedCurrentIndex + 1)
}
