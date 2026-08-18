import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { adolescences, calculateTraits, countries, familyEntourages, fightingStyles, getAmateurStarts, origins, type TraitKey, type TraitScores } from '../src/gameData'
import { calculatePersonality, derivePersonalityBadges, evolvePersonality, getCareerIdentityModifiers, MAX_ACTIVE_PERSONALITY_BADGES, type NarrativeReaction, type PersonalityKey } from '../src/fighterPersonality'
import { getMmaCombatProfile, getMmaDomains, getMmaOverall, hasEliteMmaSpecialty } from '../src/mmaAttributes'
import { getMmaStyleBadge, MMA_STYLE_BADGE_UNLOCK_PROGRESS } from '../src/mmaBadges'
import { applyMmaCoachTrainingBonus } from '../src/mmaCoaches'
import { applyMmaCountryTrainingBonus, getMmaTeamFocusTrainingGains, type MmaTeamFocus } from '../src/mmaCountryTraining'
import { canOfferBmfChampionship, evaluateUtcRecruitment, isUtcTitleShotEligible, UTC_DISMISSAL_LOSS_STREAK, shouldDismissFromUtc } from '../src/mmaBalance'
import { canAffordCareerRelocation, getCareerRelocationCostMultiplier, getCareerRelocationReserve } from '../src/mmaCareerInvestments'
import { BOXING_GALA_LEGACY_THRESHOLD, getBoxingGalaAttributeGate, getDoubleUtcAttributeGate, isPerfectLegacyRecord } from '../src/mmaEndgame'
import { getWeightClasses } from '../src/physicalData'

const sampleCount = Math.max(1, Number(process.env.MMA_FINAL_CARD_COUNT ?? 100))
const sampleSeed = Number(process.env.MMA_FINAL_CARD_SEED ?? 20260818)
const outputDirectory = resolve(process.cwd(), 'outputs')

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x1_0000_0000
  }
}

function hashSeed(seed: number, index: number) {
  return (Math.imul(seed ^ (index + 1), 0x45d9f3b) ^ 0x9e3779b9) >>> 0
}

function clamp(value: number, minimum = 0, maximum = 100) {
  return Math.max(minimum, Math.min(maximum, value))
}

function pick<T>(random: () => number, values: readonly T[]) {
  return values[Math.floor(random() * values.length)]
}

function chooseFocus(random: () => number, styleId: string): MmaTeamFocus {
  const roll = random()
  if (styleId === 'striking-school') return roll < .5 ? 'striking' : roll < .7 ? 'complete' : roll < .85 ? 'wrestling' : 'ground'
  if (styleId === 'ground-school') return roll < .42 ? 'ground' : roll < .7 ? 'wrestling' : roll < .88 ? 'complete' : 'striking'
  return roll < .5 ? 'complete' : roll < .68 ? 'striking' : roll < .84 ? 'wrestling' : 'ground'
}

function train(traits: TraitScores, focus: MmaTeamFocus, coachTier: number, countryId: string, ceiling: number, rate: number) {
  const next = { ...traits }
  const gains: Partial<Record<TraitKey, number>> = {}
  for (const [trait, gain] of Object.entries(getMmaTeamFocusTrainingGains(focus)) as Array<[TraitKey, number]>) {
    const before = next[trait]
    next[trait] = Math.min(ceiling, before + gain * rate)
    gains[trait] = next[trait] - before
  }
  return applyMmaCountryTrainingBonus(applyMmaCoachTrainingBonus(next, coachTier, gains, ceiling), countryId, focus, ceiling, rate)
}

function stageOpponentRating(stage: number, random: () => number) {
  const baselines = [46, 50, 54, 59, 68, 77, 84, 87, 91]
  return (baselines[stage] ?? 91) + (random() - .5) * 9
}

function fightWinChance(traits: TraitScores, stage: number, random: () => number, playerMastery: number) {
  const domains = getMmaDomains(traits)
  const bestDomain = Math.max(...Object.values(domains))
  const score = getMmaOverall(traits) * .72 + bestDomain * .28
  const opponent = stageOpponentRating(stage, random)
  return clamp(.54 + playerMastery + (score - opponent) * .028, .18, .95)
}

function nextStage(stage: number, proWins: number, overall: number, utcTitleEligible: boolean, utcChampion: boolean, currentYear: number, gflReentryYear: number, nationalQualified: boolean, privateQualified: boolean) {
  if (utcChampion) return 8
  if (stage >= 6 && utcTitleEligible) return 7
  if (stage >= 6) return stage
  if (stage >= 5) return stage
  if (stage === 4 && privateQualified && proWins >= 8 && overall >= 68 && currentYear >= gflReentryYear) return 5
  if (stage === 3 && nationalQualified && proWins >= 3 && overall >= 63) return 4
  return stage
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value)
}

function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function csvCell(value: unknown) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

function getLegacyScore(input: { stage: number; wins: number; losses: number; belts: string[]; defenses: number; fortune: number; notoriety: number; traits: TraitScores; badges: string[] }) {
  const total = input.wins + input.losses
  const winRate = total > 0 ? input.wins / total : 0
  const wasUtcChampion = input.belts.some((belt) => belt.includes('UTC'))
  if (input.badges.includes('Double champion UTC') && input.badges.includes('Légende vivante') && input.defenses >= 1 && isPerfectLegacyRecord(input.wins, input.losses)) return 100
  const stagePoints = [22, 30, 38, 48, 56, 64, 70, 77, 82][input.stage] ?? 22
  const winRatePoints = clamp(Math.round((winRate - .55) * 18), 0, 7)
  const beltPoints = input.belts.length > 0 ? 3 : 0
  const defensePoints = Math.min(10, input.defenses * 3)
  const wealthPoints = input.fortune >= 50_000_000 ? 4 : input.fortune >= 5_000_000 ? 3 : input.fortune >= 500_000 ? 2 : input.fortune >= 50_000 ? 1 : 0
  const mediaPoints = input.notoriety >= 90 ? 2 : input.notoriety >= 65 ? 1 : 0
  const mastery = Object.values(input.traits).filter((value) => value >= 88).length >= 5 ? 3 : Object.values(input.traits).filter((value) => value >= 85).length >= 3 ? 2 : 0
  const special = input.badges.includes('Double champion UTC') ? 5 : input.badges.includes('Légende vivante') ? 3 : input.badges.includes('Baddest Motherfucker') ? 2 : 0
  let score = Math.round(stagePoints + winRatePoints + beltPoints + defensePoints + wealthPoints + mediaPoints + mastery + special)
  if (input.stage < 6) score = Math.min(score, 89)
  if (winRate < .7 || input.losses > (input.wins >= 40 ? 8 : 7)) score = Math.min(score, 89)
  if (winRate < .65 || input.losses > 10) score = Math.min(score, 84)
  if (winRate < .55 || input.losses > 15) score = Math.min(score, 74)
  if (wasUtcChampion && input.defenses >= 1) score = Math.max(score, BOXING_GALA_LEGACY_THRESHOLD)
  if (wasUtcChampion && input.defenses >= 2 && winRate >= .75 && input.losses <= 8) score = Math.max(score, 97)
  return clamp(score, 0, 99)
}

function legacyTier(score: number) {
  if (score === 100) return 'Dieu vivant du combat'
  if (score >= 97) return 'Ultime légende du sport'
  if (score >= 90) return 'Combattant légendaire'
  if (score >= 80) return 'Très bon combattant'
  if (score >= 70) return 'Combattant notable'
  if (score >= 55) return 'Professionnel respecté'
  return 'Combattant de circuit'
}

interface FinalCard {
  id: number
  seed: number
  name: string
  country: string
  style: string
  weightClass: string
  trainingCountry: string
  relocations: number
  age: number
  score: number
  tier: string
  fortune: number
  amateurRecord: string
  professionalRecord: string
  ko: number
  submissions: number
  belts: string[]
  badges: string[]
  finalStage: string
  overall: number
  combatProfile: string
  titleDefenses: number
  boxingEligible: boolean
  boxingGalaWon: boolean
  doubleUtcEligible: boolean
  doubleUtcWon: boolean
  reachedUtc: boolean
  notoriety: number
  utcTitleFailures: number
}

const stageNames = ['Amateur local', 'Amateur national', 'Amateur élite', 'Professionnel national', 'Ligue privée', 'GFL', 'UTC', 'Prétendant UTC', 'Champion UTC']
const reactionByPersonality: Record<PersonalityKey, NarrativeReaction> = {
  provocation: 'trash-talk',
  professionalism: 'professionalism',
  loyalty: 'loyalty',
  ambition: 'ambition',
  selfControl: 'professionalism',
  showmanship: 'showmanship',
}

function simulateCareer(index: number): FinalCard {
  const seed = hashSeed(sampleSeed, index)
  const random = seededRandom(seed)
  const country = pick(random, countries)
  const style = pick(random, fightingStyles)
  const origin = pick(random, origins)
  const adolescence = pick(random, adolescences)
  const entourage = pick(random, familyEntourages)
  const amateurStart = pick(random, getAmateurStarts(style))
  const weightClass = pick(random, getWeightClasses(style))
  let traits = calculateTraits([country, style, origin, adolescence, entourage, amateurStart])
  let personality = calculatePersonality([style, origin, adolescence, entourage, amateurStart])
  const identity = getCareerIdentityModifiers(personality)
  const masteryRoll = random()
  // Le panel mélange des choix aléatoires, des joueurs réguliers et des joueurs
  // engagés capables d'exploiter réellement les attributs et les styles.
  const playerMastery = masteryRoll < .35 ? .26 : masteryRoll < .7 ? .11 : 0
  const ceiling = Math.round(clamp(80 + random() * 18 + (identity.sportGrowth - 1) * 15, 76, 98))
  const retirementAge = 38 + Math.floor(random() * 6)
  const careerYears = retirementAge - 16
  let coachTier = 0
  let stage = 0
  let amateurWins = 0
  let amateurLosses = 0
  let amateurFinishes = 0
  let proWins = 0
  let proLosses = 0
  let utcWins = 0
  let gflFights = 0
  let gflWins = 0
  let gflFinishes = 0
  let gflResults: Array<'W' | 'L'> = []
  let kos = 0
  let submissions = 0
  let fortune = 600
  let notoriety = traits.notoriety
  let currentCountry = country
  let relocations = 0
  let lastRelocationOfferYear = -99
  let gflReentryYear = 0
  let utcRecruitmentAttempts = 0
  let utcApproachCooldownYear = 0
  let reachedUtc = false
  let utcTitleFailures = 0
  let nationalFights = 0
  let nationalWins = 0
  let nationalQualified = false
  let privateFights = 0
  let privateWins = 0
  let privateQualified = false
  let gflChampion = false
  let utcChampion = false
  let titleDefenses = 0
  let utcResults: Array<'W' | 'L'> = []
  const belts: string[] = []
  const reactions: Record<string, number> = {}
  let chaosSuccesses = 0

  for (let year = 0; year < careerYears; year += 1) {
    const age = 16 + year
    const sessions = 4 + Math.floor(random() * 3)
    let focus = chooseFocus(random, style.id)
    if (stage >= 5 && coachTier < 2 && random() < .32) coachTier += 1
    if (stage >= 6 && coachTier < 3 && random() < .2) coachTier = 3

    for (let session = 0; session < sessions; session += 1) {
      if (random() < .28) focus = chooseFocus(random, style.id)
      traits = train(traits, focus, coachTier, currentCountry.id, ceiling, (.65 + random() * .5) * identity.sportGrowth)
    }
    for (const trait of ['technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense', 'discipline', 'composure', 'resilience', 'confidence'] as TraitKey[]) {
      traits[trait] = Math.min(ceiling, traits[trait] + (.2 + random() * .22) * identity.sportGrowth)
    }

    if (relocations < 2 && year >= 3 && year - lastRelocationOfferYear >= (relocations === 0 ? 4 : 5)) {
      lastRelocationOfferYear = year
      const destination = pick(random, countries.filter((candidate) => candidate.id !== currentCountry.id))
      const currentPurse = [150, 300, 800, 1_500, 6_000, 28_000, 95_000, 240_000, 650_000][stage] ?? 650_000
      const standardCampCost = Math.max(120, currentPurse * .14)
      const relocationCost = Math.round(Math.max(1_500, currentPurse * .75) * getCareerRelocationCostMultiplier(relocations))
      const reserve = getCareerRelocationReserve(currentPurse, standardCampCost)
      const acceptanceChance = relocations === 0 ? .31 : .22
      if (canAffordCareerRelocation(fortune, relocationCost, reserve) && random() < acceptanceChance) {
        currentCountry = destination
        relocations += 1
        fortune -= relocationCost
      }
    }

    const personalityOrder = (Object.keys(personality) as PersonalityKey[]).sort((left, right) => personality[right] - personality[left])
    const reaction = reactionByPersonality[pick(random, personalityOrder.slice(0, 2))]
    reactions[reaction] = (reactions[reaction] ?? 0) + 1
    personality = evolvePersonality(personality, reaction)

    const fightsThisYear = age < 18 ? 1 : stage <= 2 ? 2 + (random() < .35 ? 1 : 0) : age >= 36 ? 1 + (random() < .35 ? 1 : 0) : 2
    for (let fight = 0; fight < fightsThisYear; fight += 1) {
      const stageAtStart = stage
      const win = random() < fightWinChance(traits, stage, random, playerMastery)
      const domain = getMmaDomains(traits)
      const finishChance = clamp(.17 + (Math.max(domain.striking, domain.ground) - 55) * .009, .08, .58)
      const finish = win && random() < finishChance
      if (stage <= 2) {
        if (win) amateurWins += 1
        else amateurLosses += 1
      } else {
        if (win) proWins += 1
        else proLosses += 1
      }
      if (stageAtStart === 3) {
        nationalFights += 1
        nationalWins += win ? 1 : 0
        if (nationalFights >= 3) {
          nationalQualified = nationalWins >= 2
          nationalFights = 0
          nationalWins = 0
        }
      }
      if (stageAtStart === 4) {
        privateFights += 1
        privateWins += win ? 1 : 0
        if (privateFights >= 3) {
          privateQualified = privateWins >= 2
          if (!privateQualified) {
            stage = 3
            nationalQualified = false
            nationalFights = 0
            nationalWins = 0
          }
          privateFights = 0
          privateWins = 0
        }
      }
      if (finish) {
        if (stage <= 2) amateurFinishes += 1
        if (domain.ground > domain.striking && random() < .68) submissions += 1
        else kos += 1
      }
      if (stageAtStart === 5) {
        gflFights += 1
        gflWins += win ? 1 : 0
        gflFinishes += finish ? 1 : 0
        gflResults = [...gflResults, win ? 'W' : 'L'].slice(-5)
      }
      if (stage >= 6) {
        utcResults = [...utcResults, win ? 'W' : 'L'].slice(-UTC_DISMISSAL_LOSS_STREAK)
        if (win) utcWins += 1
        if (shouldDismissFromUtc(utcResults)) {
          stage = 5
          utcResults = []
          utcWins = 0
        }
      }
      if (random() < .16 && win) chaosSuccesses += 1
      notoriety = clamp(notoriety + (win ? 1 + stage * .55 : -.55), 0, 100)
      traits.notoriety = notoriety
      const purseBase = [0, 0, 150, 1_500, 6_000, 28_000, 95_000, 240_000, 650_000][stage] ?? 650_000
      const purse = purseBase * (.75 + random() * .5) * (1 + notoriety / 180)
      const sponsor = stage >= 4 ? purse * (notoriety / 150) * (.15 + random() * .2) : 0
      fortune += Math.round(purse * (win ? 1.75 : 1) + sponsor)
      fortune -= Math.round(Math.max(300, purse * (.17 + random() * .14)))

      const overall = getMmaOverall(traits)
      const eliteGflSpecialty = hasEliteMmaSpecialty(style.id, traits, 'gfl')
      if (stageAtStart === 5 && !gflChampion && gflWins >= 4 && gflResults.slice(-4).every((result) => result === 'W') && overall >= (eliteGflSpecialty ? 79 : 84) && random() < .3) {
        gflChampion = true
        belts.push('Ceinture mondiale GFL')
      }
      const promisingProspect = amateurWins >= 8 && amateurLosses === 0 && amateurFinishes >= 4
      const utcTitleEligible = isUtcTitleShotEligible(
        utcWins >= (promisingProspect ? 2 : 3) ? 2 : null,
        utcResults,
        proWins / Math.max(1, proWins + proLosses),
        overall,
        year * 12,
        0,
        promisingProspect,
        hasEliteMmaSpecialty(style.id, traits, 'utc'),
      )
      if (stageAtStart === 7 && !utcChampion && win) {
        utcChampion = true
        stage = 8
        if (!belts.includes('Ceinture mondiale UTC')) belts.push('Ceinture mondiale UTC')
      } else if (stageAtStart === 7 && !win) {
        utcTitleFailures += 1
        stage = 6
      } else if (stage === 8 && utcChampion) {
        if (win) titleDefenses += 1
        else utcChampion = false
      }
      if (stageAtStart === 5) {
        const recruitment = evaluateUtcRecruitment({
          professionalWins: proWins,
          professionalLosses: proLosses,
          overall: overall - (style.id === 'mma-school' ? 1 : 0),
          notoriety,
          gflRank: gflWins > 0 ? Math.max(2, 16 - gflWins * 3) : null,
          isGflChampion: gflChampion,
          gflContractCompleted: gflFights,
          gflContractWins: gflWins,
          gflContractTotal: 5,
          gflFinishes,
          gflRecentResults: gflResults,
          hasPromisingProspectBadge: promisingProspect,
          hasEliteSpecialty: hasEliteMmaSpecialty(style.id, traits, 'utc'),
          age,
          currentMonth: year * 12,
          utcApproachCooldownUntil: utcApproachCooldownYear * 12,
          recruitmentAttempts: utcRecruitmentAttempts,
        })
        if (win && recruitment.eligible) {
          stage = 6
          reachedUtc = true
        } else if (gflFights >= 5) {
          if (year >= utcApproachCooldownYear) {
            utcRecruitmentAttempts += 1
            utcApproachCooldownYear = year + Math.min(5, 2 + Math.max(0, utcRecruitmentAttempts - 1))
          }
          if (gflWins < 3) {
            stage = 4
            gflReentryYear = year + 2
          }
          gflFights = 0
          gflWins = 0
          gflFinishes = 0
          gflResults = []
        }
      }
      const stageBeforePromotion = stage
      stage = nextStage(stage, proWins, overall, utcTitleEligible, utcChampion, year, gflReentryYear, nationalQualified, privateQualified)
      if (stageBeforePromotion === 3 && stage === 4) nationalQualified = false
      if (stageBeforePromotion === 4 && stage === 5) privateQualified = false
      if (stage <= 2 && amateurWins + amateurLosses >= 8 && amateurWins >= 5) stage = 3
    }
    const annualLivingCost = stage < 3 ? 1_200 : [0, 0, 0, 2_000, 6_000, 18_000, 40_000, 70_000, 110_000][stage]
    fortune = Math.max(0, Math.round(fortune - annualLivingCost * (.75 + random() * .5) + fortune * (stage >= 5 ? .025 : .01)))
  }

  const badges = derivePersonalityBadges(personality, reactions, {
    originId: origin.id,
    adolescenceId: adolescence.id,
    entourageId: entourage.id,
    amateurStartId: amateurStart.id,
  }).slice(0, MAX_ACTIVE_PERSONALITY_BADGES).map((badge) => badge.title)
  if (amateurWins >= 8 && amateurLosses === 0 && amateurFinishes >= 4) badges.push('Pépite prometteuse')
  if (chaosSuccesses >= MMA_STYLE_BADGE_UNLOCK_PROGRESS) badges.push(getMmaStyleBadge(style.id).title)
  if (kos >= 6 && random() < .48) badges.push('KO de la soirée')
  const hasBadBoyBadge = badges.includes('Bad Boy')
  const bmfHeat = Math.min(3, Math.floor(chaosSuccesses / 2))
    + Math.min(1, Math.floor((kos + submissions) / 8))
    + Math.min(2, Math.floor(utcWins / 4))
    + (utcTitleFailures > 0 ? 2 : 0)
    + (utcChampion ? 2 : 0)
    + (utcWins >= 6 ? 2 : 0)
  const bmfOffered = canOfferBmfChampionship({
    hasBadBoyBadge,
    bmfHeat,
    notoriety,
    hasUtcTitleFailure: utcTitleFailures > 0,
    isUtcChampion: utcChampion,
    isEstablishedUtcFighter: utcWins >= 6,
    isUnderUtcContract: reachedUtc,
    hasPendingDecision: false,
    alreadyHandled: false,
  }) && random() < .4
  if (bmfOffered && random() < clamp(.42 + playerMastery + (getMmaOverall(traits) - 80) * .02, .28, .82)) {
    badges.push('Baddest Motherfucker')
    if (!belts.includes('Ceinture BMF')) belts.push('Ceinture BMF')
  }
  const preliminaryBadges = [...new Set(badges)]
  const preliminaryScore = getLegacyScore({ stage, wins: proWins, losses: proLosses, belts, defenses: titleDefenses, fortune, notoriety, traits, badges: preliminaryBadges })
  const boxingEligible = utcChampion
    && belts.some((belt) => belt.includes('UTC'))
    && preliminaryScore >= BOXING_GALA_LEGACY_THRESHOLD
    && getBoxingGalaAttributeGate(traits).eligible
  const boxingWinChance = clamp(.22 + playerMastery * 1.5 + (traits.technique - 80) * .018 + (traits.fightIq - 75) * .012 + (traits.defense - 75) * .01, .12, .9)
  const boxingGalaWon = boxingEligible && random() < boxingWinChance
  if (boxingGalaWon) badges.push('Légende vivante')

  const doubleUtcEligible = boxingGalaWon
    && titleDefenses >= 1
    && getDoubleUtcAttributeGate(traits).eligible
  const secondDivisionWinChance = clamp(.3 + playerMastery * 1.8 + (getMmaOverall(traits) - 82) * .035 + (traits.composure - 76) * .012, .2, .9)
  const doubleUtcWon = doubleUtcEligible && random() < secondDivisionWinChance
  if (doubleUtcWon) {
    badges.push('Double champion UTC')
    if (!belts.includes('Seconde ceinture mondiale UTC')) belts.push('Seconde ceinture mondiale UTC')
  }
  const uniqueBadges = [...new Set(badges)]
  const score = getLegacyScore({ stage, wins: proWins, losses: proLosses, belts, defenses: titleDefenses, fortune, notoriety, traits, badges: uniqueBadges })
  const name = `${pick(random, country.firstNames)} ${pick(random, country.lastNames)}`

  return {
    id: index + 1,
    seed,
    name,
    country: country.title,
    style: style.shortName,
    weightClass: weightClass.title,
    trainingCountry: currentCountry.title,
    relocations,
    age: retirementAge,
    score,
    tier: legacyTier(score),
    fortune,
    amateurRecord: `${amateurWins}-${amateurLosses}`,
    professionalRecord: `${proWins}-${proLosses}`,
    ko: kos,
    submissions,
    belts,
    badges: uniqueBadges,
    finalStage: stageNames[stage] ?? 'UTC',
    overall: getMmaOverall(traits),
    combatProfile: getMmaCombatProfile(traits).title,
    titleDefenses,
    boxingEligible,
    boxingGalaWon,
    doubleUtcEligible,
    doubleUtcWon,
    reachedUtc,
    notoriety,
    utcTitleFailures,
  }
}

const cards = Array.from({ length: sampleCount }, (_, index) => simulateCareer(index))
const notes = cards.map((card) => card.score).sort((a, b) => a - b)
const fortunes = cards.map((card) => card.fortune).sort((a, b) => a - b)
const averageNote = cards.reduce((total, card) => total + card.score, 0) / cards.length
const averageFortune = cards.reduce((total, card) => total + card.fortune, 0) / cards.length
const medianFortune = fortunes[Math.floor(fortunes.length / 2)]
const badgeCounts = new Map<string, number>()
for (const card of cards) for (const badge of card.badges) badgeCounts.set(badge, (badgeCounts.get(badge) ?? 0) + 1)
const mostCommonBadges = [...badgeCounts.entries()].sort((left, right) => right[1] - left[1]).slice(0, 5)
const styleSummary = Object.fromEntries(fightingStyles.map((style) => {
  const styleCards = cards.filter((card) => card.style === style.shortName)
  const reachedUtc = styleCards.filter((card) => card.reachedUtc).length
  const utcChampions = styleCards.filter((card) => card.belts.some((belt) => belt.includes('UTC'))).length
  const bmfChampions = styleCards.filter((card) => card.belts.includes('Ceinture BMF')).length
  return [style.shortName, {
    careers: styleCards.length,
    reachedUtc,
    reachedUtcPercent: Math.round(reachedUtc / Math.max(1, styleCards.length) * 10_000) / 100,
    averageNote: Math.round(styleCards.reduce((total, card) => total + card.score, 0) / Math.max(1, styleCards.length) * 10) / 10,
    utcChampions,
    utcChampionPercent: Math.round(utcChampions / Math.max(1, styleCards.length) * 10_000) / 100,
    bmfChampions,
    bmfChampionPercent: Math.round(bmfChampions / Math.max(1, styleCards.length) * 10_000) / 100,
    averageNotoriety: Math.round(styleCards.reduce((total, card) => total + card.notoriety, 0) / Math.max(1, styleCards.length) * 10) / 10,
    utcTitleFailures: styleCards.reduce((total, card) => total + card.utcTitleFailures, 0),
    averageFortune: Math.round(styleCards.reduce((total, card) => total + card.fortune, 0) / Math.max(1, styleCards.length)),
  }]
}))

mkdirSync(outputDirectory, { recursive: true })
const prefix = `mma-${sampleCount}-final-career-cards`
const cardMarkup = cards.map((card) => `
  <article class="card score-${Math.floor(card.score / 10)}">
    <header><div><small>#${String(card.id).padStart(3, '0')} · ${escapeHtml(card.country)}</small><h2>${escapeHtml(card.name)}</h2><p>${escapeHtml(card.style)} · ${escapeHtml(card.weightClass)} · retraite à ${card.age} ans</p></div><strong>${card.score}<span>/100</span></strong></header>
    <div class="tier">${escapeHtml(card.tier)}</div>
    <div class="metrics"><div><span>FORTUNE</span><b>${escapeHtml(formatMoney(card.fortune))}</b></div><div><span>PALMARÈS</span><b>${escapeHtml(card.professionalRecord)} pro</b><small>${escapeHtml(card.amateurRecord)} amateur · ${card.ko} KO · ${card.submissions} SUB</small></div></div>
    <section><span>BADGES</span><div class="badges">${card.badges.length ? card.badges.map((badge) => `<b>${escapeHtml(badge)}</b>`).join('') : '<i>Aucun badge débloqué</i>'}</div></section>
    <footer><span>${escapeHtml(card.finalStage)} · niveau ${card.overall} · ${escapeHtml(card.combatProfile)}</span><span>Base finale : ${escapeHtml(card.trainingCountry)} · ${card.relocations}/2 expatriations</span>${card.belts.length ? `<span>🏆 ${escapeHtml(card.belts.join(' · '))}</span>` : ''}</footer>
  </article>`).join('')

const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${sampleCount} cartes finales MMA</title><style>
:root{color-scheme:dark;font-family:Inter,Segoe UI,sans-serif;background:#07090d;color:#f4f5f7}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 50% 0,#251c18,#080a0e 32%);min-height:100vh}.hero{padding:48px 5vw 26px;text-align:center}.hero>small{color:#d5b35e;font-weight:900;letter-spacing:.18em}.hero h1{margin:.25em;font-size:clamp(2rem,5vw,4rem)}.hero p{color:#a4a9b2}.summary{display:flex;justify-content:center;gap:9px;flex-wrap:wrap;margin-top:22px}.summary b{padding:9px 14px;border:1px solid #343841;border-radius:99px;background:#111419;color:#d8dbe0;font-size:.78rem}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(335px,1fr));gap:16px;padding:20px 3vw 60px}.card{--accent:#8290a4;padding:18px;border:1px solid #2c3038;border-top:3px solid var(--accent);border-radius:14px;background:linear-gradient(150deg,#171a20f5,#0b0d11f5);box-shadow:0 18px 48px #0007}.score-10,.score-9{--accent:#e2bb55}.score-8{--accent:#8e78ed}.score-7{--accent:#46bd81}.score-6,.score-5{--accent:#4b9bd5}.card header{display:flex;justify-content:space-between;gap:16px}.card header small,.card header p,footer span{color:#838994}.card h2{margin:.2rem 0;font-size:1.25rem}.card header p{margin:0;font-size:.73rem}.card header>strong{color:var(--accent);font-size:2.35rem}.card header>strong span{font-size:.65rem}.tier{margin:13px 0;padding:9px 0;border-block:1px solid #2a2e35;color:var(--accent);font-weight:900}.metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px}.metrics>div{display:grid;gap:3px;padding:10px;border-radius:8px;background:#090b0f}.metrics span,.card section>span{color:#747b87;font-size:.58rem;font-weight:900;letter-spacing:.1em}.metrics b{font-size:.88rem}.metrics small{color:#777e89;font-size:.62rem}.card section{padding:14px 0}.badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.badges b{padding:5px 8px;border:1px solid color-mix(in srgb,var(--accent) 38%,transparent);border-radius:99px;color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent);font-size:.64rem}.badges i{color:#696f78;font-size:.7rem}footer{display:grid;gap:5px;padding-top:12px;border-top:1px solid #282c33;font-size:.67rem}@media(max-width:430px){.grid{grid-template-columns:1fr;padding-inline:9px}.metrics{grid-template-columns:1fr}}
</style></head><body><section class="hero"><small>FIGHTER CAREER · PANEL ${sampleSeed}</small><h1>${sampleCount} cartes de fin de carrière</h1><p>Scénarios MMA aléatoires joués jusqu’à la retraite avec progression, combats, finances, expatriations et badges.</p><div class="summary"><b>Note moyenne ${averageNote.toFixed(1)}/100</b><b>Étendue ${notes[0]}–${notes.at(-1)}</b><b>Fortune moyenne ${escapeHtml(formatMoney(averageFortune))}</b><b>Médiane ${escapeHtml(formatMoney(medianFortune))}</b><b>${cards.filter((card) => card.score >= 90).length} légendes</b></div></section><main class="grid">${cardMarkup}</main></body></html>`

writeFileSync(resolve(outputDirectory, `${prefix}.html`), html, 'utf8')
const csvRows = [
  ['id', 'seed', 'fighter', 'pays', 'style', 'categorie', 'age_retraite', 'note', 'palier', 'fortune', 'amateur', 'professionnel', 'ko', 'soumissions', 'badges', 'ceintures', 'niveau_final', 'overall', 'profil_combat', 'defenses_utc', 'gala_eligible', 'gala_gagne', 'double_utc_eligible', 'double_utc_gagne', 'pays_entrainement_final', 'expatriations'],
  ...cards.map((card) => [card.id, card.seed, card.name, card.country, card.style, card.weightClass, card.age, card.score, card.tier, card.fortune, card.amateurRecord, card.professionalRecord, card.ko, card.submissions, card.badges.join(' | '), card.belts.join(' | '), card.finalStage, card.overall, card.combatProfile, card.titleDefenses, card.boxingEligible, card.boxingGalaWon, card.doubleUtcEligible, card.doubleUtcWon, card.trainingCountry, card.relocations]),
]
writeFileSync(resolve(outputDirectory, `${prefix}.csv`), csvRows.map((row) => row.map(csvCell).join(',')).join('\n'), 'utf8')
const summary = {
  seed: sampleSeed,
  careers: sampleCount,
  averageNote: Math.round(averageNote * 10) / 10,
  minimumNote: notes[0],
  maximumNote: notes.at(-1),
  averageFortune: Math.round(averageFortune),
  medianFortune,
  legends: cards.filter((card) => card.score >= 90).length,
  perfectScores: cards.filter((card) => card.score === 100).length,
  utcChampions: cards.filter((card) => card.belts.some((belt) => belt.includes('UTC'))).length,
  reachedUtc: cards.filter((card) => card.reachedUtc).length,
  bmfChampions: cards.filter((card) => card.belts.includes('Ceinture BMF')).length,
  boxingEligible: cards.filter((card) => card.boxingEligible).length,
  boxingGalaWinners: cards.filter((card) => card.boxingGalaWon).length,
  doubleUtcEligible: cards.filter((card) => card.doubleUtcEligible).length,
  doubleUtcWinners: cards.filter((card) => card.doubleUtcWon).length,
  careersWithBadges: cards.filter((card) => card.badges.length > 0).length,
  relocationDistribution: Object.fromEntries([0, 1, 2].map((count) => [count, cards.filter((card) => card.relocations === count).length])),
  finalStageDistribution: Object.fromEntries(stageNames.map((stage) => [stage, cards.filter((card) => card.finalStage === stage).length])),
  mostCommonBadges: Object.fromEntries(mostCommonBadges),
  styleSummary,
}
writeFileSync(resolve(outputDirectory, `${prefix}-summary.json`), JSON.stringify(summary, null, 2), 'utf8')
console.log(JSON.stringify(summary, null, 2))
