import { buildAdultCareerArc, createMeritProfessionalContractOffer } from '../src/adultCareerData'
import { getCareerEventNarrativeKey } from '../src/careerData'
import { getCareerTrack, normalizeCareerLevelIndexForStatus } from '../src/careerProgression'
import { buildCareerEvents } from '../src/personalizedEvents'
import { getCompetitionLocale } from '../src/competitionLocale'
import { createMmaComplementaryStyleCamp, getCombatArchetypesForStyle, getNarrativeRiskRewardMultiplier } from '../src/combatStyles'
import { createInterFightEvent, expandFightTimeline, finishFightSequenceEarly, getAnnualFightCount, getFightLoadMultiplier, getFightSafeInsertionIndex, getFightTimelineIssues, getNextFightRoundIndex, getSafeTimelineResumeIndex, isReigningChampion, repairFightTimeline } from '../src/fightCadence'
import { adolescences, calculateTraits, countries, familyEntourages, fightingStyles, getAmateurStarts, origins, type TraitScores } from '../src/gameData'
import { calculateLegacyScore } from '../src/legacy'
import { advanceLeagueState, calculateRankedFightPurse, canCallOutFighter, canEnterLeagueTop15, createLeagueState, getDisplayRank, getLeagueHierarchy, getLeagueTitleFightKind, getRankedFighters, leagueDefinitions, selectLeagueOpponent, updateLeagueAfterFight } from '../src/leagueRankings'
import { calculateRoundTacticalImpact, canSecureEarlyFinish, resolveTacticalFight } from '../src/fightStrategy'
import { getChampionLeagueUpgrade } from '../src/primeCareerData'
import { applyMmaTransitionHeritage, canTransitionDirectlyToProfessionalMma, getMmaGroundAdvantage, getMmaStrikingAdvantage, getMmaTransitionHeritage, getMmaTransitionHeritageEffects, MMA_DIRECT_PRO_MINIMUM_FIGHTS } from '../src/mmaTransition'
import { getWeightClasses, generatePhysicalProfile } from '../src/physicalData'
import { initializeRandom } from '../src/random'
import { getPhysicalDeclineForAge, isVeteranFightAge, PHYSICAL_DECLINE_START_AGE, VETERAN_FIGHT_START_AGE } from '../src/veteranCareerData'
import { getProfessionalContractUpdate, reconcileRankedLeagueContract } from '../src/contractRules'
import { getPromotionEntryOpponentRank, getRankFromPoints } from '../src/mmaBalance'
import { cleanHonourTitle, getFightHonourTitle, hasApexBelt } from '../src/honours'
import { applyAttributeProgression, capLegacyAttributeScores, getPerformanceCeiling } from '../src/attributeProgression'
import { normalizeNarrativeMoneyChange } from '../src/economy'
import { createFightRefusalTimeline, createReplacementFightEvents, getRefusalOfferAdjustment } from '../src/fightRefusals'
import { getDisciplineRoundPlan, getRoundPlanCount } from '../src/fightRoundPlans'
import { canOfferInvestment, canOfferLuxury, getWealthBudgets, getWealthProfile } from '../src/wealthProgression'
import { clampCareerMonthsElapsed, getCareerAge, MAX_CAREER_MONTHS_ELAPSED, shouldForceRetirement } from '../src/careerTimeline'

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
}

assert(getRankFromPoints(8) === 13, 'Huit points doivent correspondre à la place #13 du classement courant.')
assert(getPromotionEntryOpponentRank('gfl', 8, false) === 14, 'Un Top 10 privé doit recevoir un premier adversaire GFL crédible sans hériter du classement.')
assert(getPromotionEntryOpponentRank('gfl', 1, true) === 6, 'Un champion privé doit commencer contre un adversaire GFL solide.')
assert(getPromotionEntryOpponentRank('utc', 4, false) === 8, 'Un Top 5 GFL doit débuter contre un Top 10 UTC sans recevoir un title shot immédiat.')
assert(getPromotionEntryOpponentRank('utc', 1, true) === 5, 'Un champion GFL recruté par l’UTC doit commencer contre le Top 5.')

const eliteTraits = Object.fromEntries([
  'technique', 'athleticism', 'fightIq', 'grappling', 'wrestling', 'defense', 'discipline', 'composure', 'resilience', 'confidence', 'popularity', 'notoriety',
].map((key) => [key, 95])) as TraitScores

const apexCappedTraits = capLegacyAttributeScores(eliteTraits, 'mma-elite', 'standard')
assert(getPerformanceCeiling('mma-elite', 'standard') === 88, 'Apex doit plafonner les capacités sportives à 88 pour un destin standard.')
assert(apexCappedTraits.technique === 88 && apexCappedTraits.grappling === 88, 'Une ancienne sauvegarde Apex surdéveloppée doit être ramenée au plafond de la ligue.')
assert(apexCappedTraits.popularity === 95 && apexCappedTraits.notoriety === 95, 'La popularité et la notoriété ne doivent pas être limitées par la ligue.')

const apexProgressionAttempt = applyAttributeProgression(
  { ...apexCappedTraits, technique: 95 },
  apexCappedTraits,
  'mma-elite',
  'standard',
  'apex-ceiling-test',
)
assert(apexProgressionAttempt.technique === 88, 'Un fighter Apex ne doit pas dépasser son plafond sportif.')
assert(getPerformanceCeiling('mma-legendary-title', 'standard') === 95, 'La ceinture UTC doit permettre d’atteindre le maximum.')

const legacyInput = {
  traits: eliteTraits,
  record: { wins: 30, losses: 1 },
  styleId: 'mma',
  styleName: 'MMA',
  careerLevelProgress: 1,
  honoursCount: 6,
  internationalWins: 12,
}

assert(
  normalizeNarrativeMoneyChange(500_000, { isProfessional: false, professionalWins: 0, careerLevelId: 'national', mediaNotoriety: 8, sportingNotoriety: 12 }) <= 10_000,
  'Un amateur ne doit jamais recevoir un partenariat démesuré.',
)
assert(
  normalizeNarrativeMoneyChange(5_000_000, { isProfessional: true, professionalWins: 2, careerLevelId: 'small-promotion', mediaNotoriety: 18, sportingNotoriety: 25 }) <= 50_000,
  'Un jeune professionnel de petite organisation ne doit pas toucher des millions hors combat.',
)

assert(calculateLegacyScore({ ...legacyInput, destinyTier: 'standard' }) === 96, 'Un destin standard doit être plafonné à 96.')
assert(calculateLegacyScore({ ...legacyInput, destinyTier: 'favored' }) === 98, 'Un tirage favorable doit être plafonné à 98.')
assert(calculateLegacyScore({ ...legacyInput, destinyTier: 'god-roll' }) >= 99, 'Un God Roll parfait doit pouvoir atteindre 99 ou 100.')
assert(calculateLegacyScore({ ...legacyInput, isProfessional: false, destinyTier: 'god-roll' }) <= 69, 'Une carrière restée amateur ne doit pas recevoir une note professionnelle ou internationale.')
assert(isReigningChampion('mma-elite', [{ title: 'Ceinture Apex Fighting Championship' }]), 'Une ceinture active doit identifier le fighter comme champion.')
assert(getAnnualFightCount('boxing', 'adult', { age: 22, reigningChampion: true }) === 1, 'Un champion ne doit pas défendre plus d’une fois par an.')
assert(getFightLoadMultiplier('muay-thai') < getFightLoadMultiplier('boxing'), 'Le Muay-thaï doit réduire davantage la charge par combat que la boxe.')
assert(getFightLoadMultiplier('boxing') < getFightLoadMultiplier('mma'), 'La boxe doit réduire davantage la charge par combat que le MMA.')
assert(getNarrativeRiskRewardMultiplier(0.65, 0.64) === 1, 'Un choix presque équivalent ne doit pas recevoir de bonus artificiel.')
assert(getNarrativeRiskRewardMultiplier(0.65, 0.6) === 2, 'Un choix sensiblement plus risqué doit doubler sa progression narrative.')
assert(getNarrativeRiskRewardMultiplier(0.65, 0.54) === 3, 'Un choix très risqué doit tripler sa progression narrative.')
assert(!isVeteranFightAge(30), 'Un combattant de 30 ans ne doit pas être présenté comme un vétéran.')
assert(!isVeteranFightAge(40), 'Les combats de vétéran ne doivent pas commencer à 40 ans.')
assert(isVeteranFightAge(41), `Les combats de vétéran doivent commencer à ${VETERAN_FIGHT_START_AGE} ans.`)
assert(getPhysicalDeclineForAge(36) === 0, 'Le déclin physique ne doit pas commencer avant 37 ans.')
assert(getPhysicalDeclineForAge(37) === -1, `Le déclin physique doit commencer progressivement à ${PHYSICAL_DECLINE_START_AGE} ans.`)

const establishedFighterLoss = getProfessionalContractUpdate('active', { wins: 20, losses: 9 }, false, 2)
assert(establishedFighterLoss.status === 'probation', 'Une série de trois défaites ne doit pas résilier le contrat d’un professionnel confirmé.')
const failedProfessionalStart = getProfessionalContractUpdate('active', { wins: 0, losses: 2 }, false, 2)
assert(failedProfessionalStart.status === 'cancelled', 'Un départ professionnel à 0-3 doit pouvoir provoquer une résiliation.')
const comebackWin = getProfessionalContractUpdate('probation', { wins: 20, losses: 10 }, true, 3)
assert(comebackWin.status === 'active' && comebackWin.lossStreak === 0, 'Une victoire doit lever la surveillance et remettre la série de défaites à zéro.')
assert(
  reconcileRankedLeagueContract('cancelled', { wins: 20, losses: 10 }, 3, true) === 'cancelled',
  'Un contrat résilié doit rester résilié jusqu’à la signature explicite d’un nouveau contrat.',
)
assert(
  getFightHonourTitle('Apex Fighting Championship · combat principal', true, 'Apex Fighting Championship') === 'Ceinture Apex Fighting Championship',
  'Une victoire pour le titre Apex doit ajouter sa ceinture au palmarès.',
)
assert(
  getFightHonourTitle('Apex Fighting Championship · combat classé', false, 'Apex Fighting Championship') === null,
  'Un combat Apex ordinaire ne doit pas ajouter une fausse ceinture.',
)
assert(hasApexBelt(['Ceinture Apex Fighting Championship']), 'La migration doit reconnaître une ceinture Apex déjà enregistrée.')
assert(cleanHonourTitle('Ceinture Apex · Round 3') === 'Ceinture Apex', 'Le palmarès ne doit pas afficher le round du titre.')
assert(cleanHonourTitle('Grand Prix mondial · combat principal · automne') === 'Grand Prix mondial', 'Le palmarès ne doit pas afficher un libellé technique de combat.')

const bjjMmaHeritage = getMmaTransitionHeritageEffects('bjj')
const wrestlingMmaHeritage = getMmaTransitionHeritageEffects('wrestling')
assert((bjjMmaHeritage.grappling ?? 0) >= 9, 'Le JJB doit transmettre un avantage majeur au sol lors du passage en MMA.')
assert((wrestlingMmaHeritage.wrestling ?? 0) >= 9, 'La lutte doit transmettre un avantage majeur de lutte lors du passage en MMA.')
assert(
  getMmaGroundAdvantage('bjj', [], 'mma') > getMmaGroundAdvantage('boxing', [], 'mma'),
  'Un combattant issu du JJB doit mieux performer au sol en MMA qu’un pur striker.',
)

assert(
  getMmaStrikingAdvantage('boxing', [], 'mma') > getMmaStrikingAdvantage('bjj', [], 'mma'),
  'Un boxeur doit mieux performer debout en MMA qu’un pur grappler.',
)

const transitionTraits = {
  technique: 72, athleticism: 72, fightIq: 72, grappling: 72, wrestling: 72, defense: 72, discipline: 72,
  composure: 72, resilience: 72, confidence: 72, popularity: 30, notoriety: 30,
} satisfies TraitScores

const specialistCases = [
  { styleId: 'bjj', levelId: 'bjj-world', specialty: 'ground', primary: 'grappling' },
  { styleId: 'wrestling', levelId: 'wrestling-world', specialty: 'ground', primary: 'wrestling' },
  { styleId: 'judo', levelId: 'judo-world', specialty: 'ground', primary: 'grappling' },
  { styleId: 'boxing', levelId: 'world-belt', specialty: 'striking', primary: 'technique' },
  { styleId: 'muay-thai', levelId: 'muay-world', specialty: 'striking', primary: 'technique' },
  { styleId: 'kickboxing', levelId: 'kick-world-cup', specialty: 'striking', primary: 'technique' },
  { styleId: 'taekwondo', levelId: 'tkd-world', specialty: 'striking', primary: 'technique' },
] as const

specialistCases.forEach(({ styleId, levelId, specialty, primary }) => {
  const heritage = getMmaTransitionHeritage({
    sourceStyleId: styleId,
    sourceCareerLevelId: levelId,
    sourceTraits: { ...transitionTraits, [primary]: 88 },
    sourceRecord: { wins: 18, losses: 2 },
    honours: [{ title: `Champion du monde de ${styleId}` }],
  })
  assert(heritage?.specialty === specialty, `${styleId} doit transmettre la bonne spécialité au MMA.`)
  const inheritedTraits = applyMmaTransitionHeritage(transitionTraits, heritage)
  assert(inheritedTraits[primary] >= 92, `${styleId} mondial doit entrer en MMA avec une expertise d’élite.`)
})

const nationalBjjHeritage = getMmaTransitionHeritage({
  sourceStyleId: 'bjj',
  sourceCareerLevelId: 'bjj-national',
  sourceTraits: transitionTraits,
  sourceRecord: { wins: 7, losses: 2 },
  honours: [{ title: 'Champion national de JJB' }],
})
const worldBjjHeritage = getMmaTransitionHeritage({
  sourceStyleId: 'bjj',
  sourceCareerLevelId: 'bjj-world',
  sourceTraits: { ...transitionTraits, grappling: 88 },
  sourceRecord: { wins: 18, losses: 2 },
  honours: [{ title: 'Champion du monde de JJB' }],
})
assert(
  applyMmaTransitionHeritage(transitionTraits, worldBjjHeritage).grappling
    > applyMmaTransitionHeritage(transitionTraits, nationalBjjHeritage).grappling,
  'Un champion du monde de JJB doit conserver un avantage supérieur à un champion national.',
)
assert(
  getMmaTransitionHeritage({ sourceStyleId: 'mma', sourceCareerLevelId: 'mma-elite', sourceTraits: transitionTraits, sourceRecord: { wins: 12, losses: 3 }, honours: [] }) === null,
  'Un pur combattant MMA ne doit pas recevoir un faux héritage de sous-discipline.',
)

initializeRandom(42)
const unrankedPurse = calculateRankedFightPurse(100_000, null, null, false, 'majeure')
const topTenPurse = calculateRankedFightPurse(100_000, 10, 10, false, 'majeure')
const topFivePurse = calculateRankedFightPurse(100_000, 5, 5, false, 'majeure')
const numberOnePurse = calculateRankedFightPurse(100_000, 1, 1, false, 'majeure')
const eliteTitleShotPurse = calculateRankedFightPurse(100_000, 2, 1, true, 'élite')
const worldCrownPurse = calculateRankedFightPurse(12_000_000, 2, 1, true, 'élite', {
  leagueId: 'world-crown-boxing',
  notoriety: 60,
})
const superstarWorldCrownPurse = calculateRankedFightPurse(80_000_000, 1, 1, true, 'élite', {
  leagueId: 'world-crown-boxing',
  notoriety: 100,
})
assert(unrankedPurse < topTenPurse && topTenPurse < topFivePurse && topFivePurse < numberOnePurse, 'La bourse doit progresser à chaque palier du classement.')
assert(eliteTitleShotPurse >= 450_000 && eliteTitleShotPurse > numberOnePurse, 'Un title shot élite doit proposer une bourse exceptionnelle.')
assert(worldCrownPurse >= 40_000_000, 'Un championnat WCBC doit rapporter plusieurs dizaines de millions.')
assert(superstarWorldCrownPurse >= 300_000_000 && superstarWorldCrownPurse <= 450_000_000, 'Une superstar à 100 de notoriété doit pouvoir toucher plusieurs centaines de millions sans dépasser le plafond.')

const alignedRoundImpact = calculateRoundTacticalImpact({
  baselineChance: 0.62,
  strategicChance: 0.82,
  signal: 'style',
  matchupBonus: 4,
  round: 8,
  totalRounds: 12,
})
const poorRoundImpact = calculateRoundTacticalImpact({
  baselineChance: 0.62,
  strategicChance: 0.54,
  signal: null,
  matchupBonus: -2,
  round: 8,
  totalRounds: 12,
})
assert(alignedRoundImpact > 2 && poorRoundImpact < 0, 'Le choix tactique adapté doit peser nettement plus que le mauvais choix.')
const masteredWorldTitle = resolveTacticalFight({
  advertisedWinChance: 62,
  priorRoundImpact: alignedRoundImpact * 11,
  priorRoundCount: 11,
  finalRoundImpact: alignedRoundImpact,
  titleFight: true,
  eliteTitleFight: true,
  worldCrownTitleFight: true,
})
const mishandledWorldTitle = resolveTacticalFight({
  advertisedWinChance: 62,
  priorRoundImpact: poorRoundImpact * 11,
  priorRoundCount: 11,
  finalRoundImpact: poorRoundImpact,
  titleFight: true,
  eliteTitleFight: true,
  worldCrownTitleFight: true,
})
assert(masteredWorldTitle.won && !mishandledWorldTitle.won, 'Une même finale WCBC doit être gagnée ou perdue selon les décisions de round, sans tirage aléatoire.')
assert(canSecureEarlyFinish({
  baselineChance: 0.62,
  strategicChance: 0.82,
  signal: 'style',
  matchupBonus: 4,
  round: 8,
  totalRounds: 12,
  fighterRating: 90,
  opponentRating: 84,
  finishOpportunity: 0.22,
  worldCrownTitleFight: true,
}), 'Une finition mondiale doit rester possible après une excellente lecture tactique.')
assert(!canSecureEarlyFinish({
  baselineChance: 0.62,
  strategicChance: 0.58,
  signal: null,
  matchupBonus: -2,
  round: 3,
  totalRounds: 12,
  fighterRating: 82,
  opponentRating: 88,
  finishOpportunity: 0.08,
  worldCrownTitleFight: true,
}), 'Une tentative de finition mal préparée ne doit pas réussir par hasard.')

const apexLeague = leagueDefinitions.find((league) => league.id === 'apex-fighting-championship')!
const provocationLeagueState = createLeagueState(apexLeague, 2034)
const provocateur = provocationLeagueState.fighters.find((fighter) => fighter.rank === 1)!
const fifteenthRankedFighter = provocationLeagueState.fighters.find((fighter) => getDisplayRank(provocationLeagueState, fighter) === 15)!
assert(!canEnterLeagueTop15({ wins: 9, losses: 0 }), 'Un fighter 9-0 ne doit pas encore pouvoir entrer dans le Top 15.')
assert(canEnterLeagueTop15({ wins: 10, losses: 0 }), 'Un fighter 10-0 doit pouvoir entrer dans le Top 15 grâce à son invincibilité.')
assert(!canEnterLeagueTop15({ wins: 10, losses: 1 }), 'L’exception à dix combats doit rester réservée aux invaincus.')
assert(canEnterLeagueTop15({ wins: 8, losses: 7 }), 'Quinze combats professionnels doivent rendre le fighter éligible au Top 15.')
const threeLeagueWinsState = { ...provocationLeagueState, playerWins: 3 }
assert(!canCallOutFighter(threeLeagueWinsState, fifteenthRankedFighter, { wins: 9, losses: 0 }), 'Trois victoires internes ne doivent pas contourner le minimum d’expérience professionnelle.')
assert(canCallOutFighter(threeLeagueWinsState, fifteenthRankedFighter, { wins: 10, losses: 0 }), 'Un fighter 10-0 avec trois victoires dans la ligue doit pouvoir défier le #15.')
const prematureRankState = updateLeagueAfterFight(
  threeLeagueWinsState,
  fifteenthRankedFighter.id,
  true,
  'premature-ranking',
  false,
  { wins: 9, losses: 0 },
)
assert(prematureRankState.playerRank === null, 'Battre un classé avant le seuil d’expérience ne doit pas attribuer un rang prématuré.')
const eligibleRankState = updateLeagueAfterFight(
  threeLeagueWinsState,
  fifteenthRankedFighter.id,
  true,
  'eligible-ranking',
  false,
  { wins: 10, losses: 0 },
)
assert(eligibleRankState.playerRank === 15, 'Battre le #15 avec un bilan 10-0 doit faire entrer dans le classement.')
const provocationOpponent = selectLeagueOpponent(provocationLeagueState, 'provocation-test', false, provocateur.id)
const initialLeagueOffer = selectLeagueOpponent(provocationLeagueState, 'refusal-opponent-test', false, null)
const renewedLeagueOffer = selectLeagueOpponent(
  provocationLeagueState,
  'refusal-opponent-test',
  false,
  null,
  undefined,
  [initialLeagueOffer.id],
)
assert(renewedLeagueOffer.id !== initialLeagueOffer.id, 'Une nouvelle offre en ligue privee doit exclure le combattant deja refuse.')
assert(provocationOpponent.id === provocateur.id, 'Accepter une provocation doit cibler exactement le combattant concerné, même hors appel manuel classique.')

const thirdRankedState = { ...provocationLeagueState, playerRank: 3 }
assert(getLeagueTitleFightKind(thirdRankedState, true) === 'none', 'Un combattant classe #3 ne doit pas recevoir de title shot.')
const secondRankedState = { ...provocationLeagueState, playerRank: 2 }
assert(getLeagueTitleFightKind(secondRankedState, true) === 'title-shot', 'Seul le #2 doit pouvoir obtenir un title shot direct.')
const titleShotLossState = updateLeagueAfterFight(secondRankedState, provocateur.id, false, 'title-loss', true)
assert(getLeagueTitleFightKind(titleShotLossState, true) === 'none', 'Une defaite pour le titre doit bloquer un nouveau title shot immediat.')
const rebuildOpponent = selectLeagueOpponent(titleShotLossState, 'rebuild-opponent', false, null)
assert(
  rebuildOpponent.displayRank !== null && rebuildOpponent.displayRank > (titleShotLossState.playerRank ?? 0),
  'Apres une defaite pour le titre, le fighter doit affronter un classe situe sous lui.',
)
const firstRebuildWin = updateLeagueAfterFight(titleShotLossState, rebuildOpponent.id, true, 'rebuild-win-1')
const secondRebuildOpponent = selectLeagueOpponent(firstRebuildWin, 'rebuild-opponent-2', false, null)
const secondRebuildWin = updateLeagueAfterFight(firstRebuildWin, secondRebuildOpponent.id, true, 'rebuild-win-2')
const eligibleRebuiltState = { ...secondRebuildWin, playerRank: 2 }
assert(getLeagueTitleFightKind(eligibleRebuiltState, true) === 'title-shot', 'Deux victoires de reconstruction et la place #2 doivent rouvrir le title shot.')
const championState = updateLeagueAfterFight(secondRankedState, provocateur.id, true, 'title-win', true)
assert(championState.playerIsChampion && championState.playerRank === 1, 'Une victoire pour le titre doit enregistrer le statut de champion.')
assert(getLeagueTitleFightKind(championState, true) === 'none', 'Le champion ne doit pas enchainer deux defenses de titre sans intervalle.')
assert(championState.season === secondRankedState.season, 'Un combat du joueur ne doit pas faire avancer artificiellement une saison entiere.')

const livingLeagueState = advanceLeagueState(
  provocationLeagueState,
  apexLeague,
  2040 * 12,
  'living-league-regression',
)
const initialRosterIds = new Set(provocationLeagueState.fighters.map((fighter) => fighter.id))
const initialRankedNames = getRankedFighters(provocationLeagueState).map((fighter) => `${fighter.firstName} ${fighter.lastName}`).join('|')
const livingRankedNames = getRankedFighters(livingLeagueState).map((fighter) => `${fighter.firstName} ${fighter.lastName}`).join('|')
assert(livingLeagueState.season === 2040, 'La saison de ligue doit suivre le calendrier de la carriere.')
assert(livingLeagueState.fighters.some((fighter) => !initialRosterIds.has(fighter.id)), 'La ligue doit accueillir de nouveaux prospects au fil des saisons.')
assert(livingLeagueState.fighters.length === 24, 'Les departs et retraites ne doivent pas vider la ligue.')
assert(new Set(livingLeagueState.fighters.map((fighter) => `${fighter.firstName} ${fighter.lastName}`)).size === 24, 'Le roster simule ne doit pas contenir de doublons de noms.')
assert(livingRankedNames !== initialRankedNames, 'Le Top 15 doit evoluer en arriere-plan avec les resultats et les retraites.')
assert(getRankedFighters(livingLeagueState).length === 15, 'Le classement vivant doit toujours conserver un Top 15 complet.')

assert(getCareerAge(MAX_CAREER_MONTHS_ELAPSED - 1) === 44, 'La carriere doit rester active avant la limite de retraite.')
assert(getCareerAge(MAX_CAREER_MONTHS_ELAPSED) === 45, 'La limite de carriere doit correspondre a 45 ans.')
assert(shouldForceRetirement(MAX_CAREER_MONTHS_ELAPSED), 'La retraite doit devenir obligatoire a 45 ans.')
assert(clampCareerMonthsElapsed(10_000) === MAX_CAREER_MONTHS_ELAPSED, 'Le calendrier ne doit jamais pouvoir depasser 45 ans.')

const mmaHierarchy = getLeagueHierarchy('mma')
assert(mmaHierarchy.at(-1)?.shortName === 'UTC', 'L’UTC doit être le sommet de la hiérarchie MMA.')
assert(leagueDefinitions.some((league) => league.id === 'ultimate-titan-championship' && league.levelIds.includes('mma-legendary-title')), 'La ligue UTC doit gérer son classement et sa ceinture.')
assert(getChampionLeagueUpgrade('mma', 'mma-title', [{ title: 'Apex Fighting Championship', division: 'Professionnel' }]) === 'Ultimate Titan Championship', 'Le champion Apex doit recevoir une offre de l’UTC.')
assert(getChampionLeagueUpgrade('boxing', 'private-belt', [{ title: 'Alliance Mondiale du Ring', division: 'Professionnel' }]) === 'World Crown Boxing Council', 'Le champion de boxe intermédiaire doit recevoir une offre du WCBC.')
assert(getChampionLeagueUpgrade('mma', 'mma-title', [{ title: 'Apex Fighting Championship', division: 'Amateur' }]) === null, 'Un titre amateur ne doit pas déclencher un contrat de ligue privée supérieure.')

const experiencedProspectOpponent = selectLeagueOpponent(
  provocationLeagueState,
  'experienced-prospect-test',
  false,
  null,
  { name: 'Test Fighter', countryId: 'usa', age: 28, wins: 13, losses: 4, rating: 82 },
)
const experiencedOpponentFights = experiencedProspectOpponent.wins + experiencedProspectOpponent.losses
const experiencedOpponentWinRate = experiencedProspectOpponent.wins / Math.max(1, experiencedOpponentFights)
assert(experiencedOpponentFights >= 10, 'Un combattant à 13-4 ne doit pas affronter un prospect inexpérimenté.')
assert(experiencedOpponentWinRate >= 0.55, 'Un combattant à 13-4 doit recevoir une opposition crédible et compétitive.')

const country = countries.find((item) => item.id === 'france')!
const style = fightingStyles.find((item) => item.id === 'muay-thai')
if (style) {
const adolescence = adolescences.find((item) => item.id === 'obsessive')!
const entourage = familyEntourages.find((item) => item.id === 'demanding-parent')!
const origin = origins.find((item) => item.id === 'late-reveal')!
const amateurStart = getAmateurStarts(style).find((item) => item.id === 'specialist-school')!
const physical = generatePhysicalProfile(getWeightClasses(style)[0])
const traits = calculateTraits([country, style, origin, adolescence, entourage, amateurStart])

const muayThaiTrack = getCareerTrack(style)
assert(muayThaiTrack[0].id === 'muay-local', 'Le premier echelon muay-thai doit rester le circuit local.')
assert(/local/i.test(muayThaiTrack[0].title) && !/national/i.test(muayThaiTrack[0].title), 'Le muay-thai ne doit pas commencer au circuit national.')

for (const fightingStyle of fightingStyles) {
  const styleAmateurStart = getAmateurStarts(fightingStyle)[0]
  const stylePhysical = generatePhysicalProfile(getWeightClasses(fightingStyle)[0])
  const youthEvents = buildCareerEvents({
    country,
    style: fightingStyle,
    homeCity: country.cities[0],
    origin,
    adolescence,
    entourage,
    amateurStart: styleAmateurStart,
    physical: stylePhysical,
  })
  const youthGala = youthEvents.find((event) => event.id === 'short-notice')

  assert(Boolean(youthGala), `Le gala amateur doit exister pour ${fightingStyle.title}.`)
  assert(youthGala!.choices.length === 3, `Le gala amateur doit proposer trois choix tactiques en ${fightingStyle.title}.`)
  assert(youthGala!.choices.every((choice) => Boolean(choice.fight)), `Chaque choix du gala doit lancer le combat en ${fightingStyle.title}.`)
  assert(youthGala!.choices.every((choice) => !choice.declinesFight), `Le refus doit rester sur le teaser en ${fightingStyle.title}.`)
  assert(!/remplacement|remplacer/i.test(`${youthGala!.title} ${youthGala!.prompt}`), `L'ancien remplacement ne doit plus apparaitre en ${fightingStyle.title}.`)
}

const events = buildAdultCareerArc({
  background: { country, style, homeCity: country.cities[0], origin, adolescence, entourage, amateurStart, physical },
  style,
  traits,
  record: { wins: 1, losses: 3 },
  secondarySports: [],
  currentPath: amateurStart.title,
  mmaPathUnlocked: false,
  isProfessional: false,
  contractStatus: 'none',
  money: 350,
  sportingNotoriety: 4,
  mediaNotoriety: 2,
})

assert(events.some((event) => event.id.startsWith('adult-reconstruction-')), 'Un background difficile doit recevoir un événement de reconstruction.')
const tacticalFightTitles = /un départ sous pression|le problème de distance|un public hostile|le changement de garde|une faiblesse visible|le combat d.usure|un adversaire imprévisible|la décision se resserre|le jeune affamé|le vétéran calculateur|le plan tombe à l.eau|la dernière accélération/i
const generatedFights = events.filter((event) => event.eventType === 'fight' || event.eventType === 'fight-round')
assert(generatedFights.length > 0, 'La carrière adulte doit générer des combats typés.')
assert(generatedFights.every((event) => Boolean(event.competitionName)), 'Chaque combat doit conserver un nom de compétition explicite.')
assert(generatedFights.every((event) => !tacticalFightTitles.test(event.competitionName ?? '')), 'Un contexte tactique ne doit jamais devenir un nom de compétition.')
assert(events.filter((event) => event.eventType === 'narrative').every((event) => !event.fightSequence && !event.choices.some((choice) => choice.fight || choice.earlyFinish)), 'Un interlude narratif ne doit contenir aucune mécanique de round.')
assert(generatedFights.filter((event) => event.fightSequence).every((event) => event.eventType === 'fight-round'), 'Chaque événement avec un numéro de round doit être typé comme round de combat.')

const boxingNarrativeMemory = new Set<string>()
for (let sequenceIndex = 0; sequenceIndex < 120; sequenceIndex += 1) {
  const narrative = createInterFightEvent(
    'boxing',
    'adult',
    3 + Math.floor(sequenceIndex / 12),
    sequenceIndex,
    { money: 25_000, notoriety: 38, isProfessional: true },
    boxingNarrativeMemory,
  )
  const narrativeKey = getCareerEventNarrativeKey(narrative)
  assert(!boxingNarrativeMemory.has(narrativeKey), `La scène narrative ${narrativeKey} ne doit jamais être rejouée dans la même carrière.`)
  boxingNarrativeMemory.add(narrativeKey)
}
assert(boxingNarrativeMemory.size === 120, 'La banque adulte de boxe doit fournir au moins 120 situations distinctes sans recyclage.')

const legacyDynamicFight = {
  id: 'legacy-dynamic-fight',
  year: 8,
  category: 'Sport' as const,
  title: 'Combat classé au test',
  prompt: 'Une ancienne offre dynamique.',
  timeCost: 2,
  choices: [
    { id: 'legacy-fight', text: 'Combattre.', result: 'Combat.', fight: { opponent: 'Test', opponentRating: 70, focus: ['fightIq' as const] } },
    { id: 'legacy-refusal', text: 'Refuser.', result: 'Refus.' },
  ],
}
const migratedDynamicFight = expandFightTimeline([legacyDynamicFight], 'mma', true)
assert(migratedDynamicFight.length === 3, 'Une ancienne offre MMA doit être migrée vers trois rounds.')
assert(migratedDynamicFight.every((event) => event.eventType === 'fight-round'), 'Une offre migrée ne doit plus conserver l’ancien format de combat.')
assert(migratedDynamicFight.every((event) => event.choices.every((choice) => choice.id !== 'legacy-refusal')), 'Le refus doit rester sur le teaser et ne jamais réapparaître pendant les rounds.')

const roundPlanStyles = ['boxing', 'mma', 'muay-thai', 'kickboxing', 'wrestling', 'bjj', 'judo', 'taekwondo']
for (const styleId of roundPlanStyles) {
  assert(getRoundPlanCount(styleId) >= 6, `${styleId} doit proposer au moins six situations techniques distinctes.`)
  const sampledRounds = styleId === 'boxing' ? 12 : styleId === 'mma' ? 5 : 3
  const plans = Array.from({ length: sampledRounds }, (_, index) => getDisciplineRoundPlan(styleId, `test-${styleId}`, index + 1))
  assert(new Set(plans.map((plan) => plan.prompt)).size === sampledRounds, `${styleId} ne doit pas répéter une situation pendant un même combat.`)
  assert(plans.every((plan) => plan.choices.length === 3), `${styleId} doit toujours proposer trois choix pendant un round.`)
  assert(plans.every((plan) => new Set(plan.choices.map((choice) => choice.text)).size === 3), `${styleId} doit proposer trois actions différentes par round.`)
  assert(plans.every((plan) => plan.choices.every((choice) => Boolean(choice.combatApproach))), `${styleId} doit relier chaque action à une approche de combat.`)
}

const boxingWorldTitleFight = expandFightTimeline([{
  ...legacyDynamicFight,
  id: 'boxing-world-title-test',
  title: 'Championnat du monde de boxe anglaise',
  competitionName: 'Championnat du monde de boxe anglaise',
  choices: [{
    ...legacyDynamicFight.choices[0],
    id: 'boxing-world-title-choice',
    fight: { opponent: 'Champion test', opponentRating: 88, focus: ['technique' as const] },
  }],
}], 'boxing', true)
assert(boxingWorldTitleFight.length === 12, 'Un championnat du monde professionnel de boxe doit proposer douze rounds.')
assert(new Set(boxingWorldTitleFight.map((event) => event.prompt)).size === 12, 'Les douze rounds de boxe doivent raconter douze situations différentes.')
assert(boxingWorldTitleFight.at(-1)?.choices.length === 3, 'Le dernier round doit conserver trois décisions techniques.')

assert(getRefusalOfferAdjustment(0, 'refusal-control') === null, 'Sans refus, une offre ne doit recevoir aucun ajustement artificiel.')
const refusalAdjustments = Array.from({ length: 100 }, (_, index) => getRefusalOfferAdjustment(2, `refusal-offer-${index}`)!)
const saferRefusalOffer = refusalAdjustments.find((adjustment) => adjustment.mode === 'safer')!
const premiumRefusalOffer = refusalAdjustments.find((adjustment) => adjustment.mode === 'premium')!
assert(Boolean(saferRefusalOffer) && Boolean(premiumRefusalOffer), 'Les refus doivent produire des offres accessibles et des offres premium.')
assert(saferRefusalOffer.winChancePoints > 0 && saferRefusalOffer.purseMultiplier < 1 && saferRefusalOffer.opponentRatingDelta < 0, 'Une offre accessible doit augmenter les chances en reduisant la bourse et le niveau adverse.')
assert(premiumRefusalOffer.winChancePoints < 0 && premiumRefusalOffer.purseMultiplier > 1 && premiumRefusalOffer.opponentRatingDelta > 0, 'Une offre premium doit augmenter la bourse et le niveau adverse.')

const firstReplacementFight = createReplacementFightEvents(migratedDynamicFight, 0, 1, { id: 'opponent-a', name: 'Adversaire A' })
const secondReplacementFight = createReplacementFightEvents(firstReplacementFight, 0, 2, { id: 'opponent-b', name: 'Adversaire B' })
assert(firstReplacementFight.length === migratedDynamicFight.length, 'Un refus doit reprogrammer tous les rounds du combat.')
assert(secondReplacementFight.length === migratedDynamicFight.length, 'Deux refus successifs doivent encore reprogrammer un combat complet.')
assert(firstReplacementFight[0].id !== secondReplacementFight[0].id, 'Chaque nouvelle offre doit posseder une identite unique.')
assert(firstReplacementFight[0].fightSequence?.id !== secondReplacementFight[0].fightSequence?.id, 'Deux offres successives ne doivent pas partager la meme sequence.')
assert(firstReplacementFight.every((event) => event.excludedOpponentIds?.includes('opponent-a')), 'Le premier adversaire refuse doit etre exclu de la nouvelle offre.')
assert(secondReplacementFight.every((event) => event.excludedOpponentIds?.includes('opponent-a') && event.excludedOpponentIds?.includes('opponent-b')), 'Les refus successifs doivent cumuler les adversaires exclus.')
assert(secondReplacementFight.every((event) => event.excludedOpponentNames?.includes('Adversaire A') && event.excludedOpponentNames?.includes('Adversaire B')), 'Les noms refuses doivent rester exclus meme hors classement prive.')
const refusalInterlude = {
  id: 'refusal-interlude',
  year: 8,
  category: 'Personnel' as const,
  title: 'Le calendrier se reorganise',
  prompt: 'Le combat refuse laisse place a un temps de reconstruction.',
  timeCost: 1,
  eventType: 'narrative' as const,
  choices: [{ id: 'recover', text: 'Recuperer.', result: 'Tu recuperes.' }],
}
const refusalTimeline = createFightRefusalTimeline(migratedDynamicFight, 0, refusalInterlude, firstReplacementFight)
assert(refusalTimeline[1].id === refusalInterlude.id && refusalTimeline[1].eventType === 'narrative', 'Un refus doit toujours mener a un evenement narratif avant toute nouvelle offre.')
assert(refusalTimeline[2].fightSequence?.id === firstReplacementFight[0].fightSequence?.id, 'La nouvelle proposition ne doit apparaitre qu apres l interlude narratif.')
assert(!refusalTimeline.slice(2 + firstReplacementFight.length).some((event) => event.fightSequence?.id === migratedDynamicFight[0].fightSequence?.id), 'Les anciens rounds du combat refuse doivent etre retires de la chronologie.')
assert(getFightTimelineIssues(firstReplacementFight).length === 0, 'Le premier combat de remplacement doit conserver des rounds continus.')
assert(getFightTimelineIssues(secondReplacementFight).length === 0, 'Le combat propose apres deux refus ne doit pas bloquer la carriere.')

const interruptedFight = [
  migratedDynamicFight[0],
  events.find((event) => event.eventType === 'narrative')!,
  migratedDynamicFight[1],
  migratedDynamicFight[2],
]
assert(getNextFightRoundIndex(interruptedFight, 0) === null, 'Le moteur ne doit jamais sauter un narratif pour chercher le round suivant.')
assert(getFightTimelineIssues(interruptedFight).length > 0, 'Un narratif inséré entre deux rounds doit être détecté.')

const repairedInterruptedFight = repairFightTimeline(interruptedFight, 1)
assert(repairedInterruptedFight.repaired, 'Une ancienne chronologie interrompue doit être réparée.')
assert(repairedInterruptedFight.events.slice(0, 3).every((event, index) => event.fightSequence?.round === index + 1), 'Les rounds réparés doivent redevenir contigus et ordonnés.')
assert(repairedInterruptedFight.events[3].eventType === 'narrative', 'Le narratif intercalé doit être repoussé après le verdict.')
assert(repairedInterruptedFight.eventIndex === 1, 'Une sauvegarde reprise sur un narratif intercalé doit reprendre au prochain round.')
assert(getNextFightRoundIndex(repairedInterruptedFight.events, 0) === 1, 'Après réparation, le round suivant doit être immédiat.')
assert(getFightTimelineIssues(repairedInterruptedFight.events).length === 0, 'Une chronologie réparée ne doit conserver aucune anomalie de combat.')
assert(getSafeTimelineResumeIndex(repairedInterruptedFight.events, 0) === 1, 'Une reprise normale doit avancer vers le round contigu.')
assert(getFightSafeInsertionIndex(repairedInterruptedFight.events, 1) === 3, 'Une insertion narrative doit toujours être repoussée après le dernier round.')

const incompleteFight = [migratedDynamicFight[0], events.find((event) => event.eventType === 'narrative')!]
const repairedIncompleteFight = repairFightTimeline(incompleteFight, 0)
assert(repairedIncompleteFight.repaired, 'Un combat sans round final doit être réparé.')
assert(repairedIncompleteFight.events[0].eventType === 'fight' && !repairedIncompleteFight.events[0].fightSequence, 'Un combat incomplet doit devenir un combat unique avec verdict immédiat.')
assert(repairedIncompleteFight.events[0].choices.some((choice) => choice.fight), 'Le combat réparé doit toujours posséder une issue calculable.')
assert(getFightTimelineIssues(repairedIncompleteFight.events).length === 0, 'Un combat incomplet réparé ne doit plus exposer de round orphelin.')

const earlyFinishChoice = migratedDynamicFight[1].choices.find((choice) => choice.earlyFinish)!
const earlyFinish = earlyFinishChoice.earlyFinish!
const resolvingEarlyFinishChoice = {
  ...earlyFinishChoice,
  fight: earlyFinish.fight,
  winResult: earlyFinish.result,
  effects: { ...earlyFinishChoice.effects, ...earlyFinish.effects },
  resources: { ...earlyFinishChoice.resources, ...earlyFinish.resources },
  tendencies: { ...earlyFinishChoice.tendencies, ...earlyFinish.tendencies },
  earlyFinish: undefined,
}
const earlyFinishedFight = finishFightSequenceEarly(migratedDynamicFight, 1, resolvingEarlyFinishChoice)
assert(earlyFinishedFight.length === 2, 'Une finition au round 2 doit supprimer tous les rounds fantômes suivants.')
assert(earlyFinishedFight.every((event) => event.fightSequence?.totalRounds === 2), 'Le total des rounds doit refléter le round de la finition.')
assert(earlyFinishedFight[1].choices.some((choice) => choice.fight), 'Le round de finition doit devenir le verdict du combat.')
assert(getFightTimelineIssues(earlyFinishedFight).length === 0, 'Une finition anticipée doit produire une séquence complète et cohérente.')

const boxingStyle = fightingStyles.find((item) => item.id === 'boxing')!
const boxingTrack = getCareerTrack(boxingStyle)
const boxingProfessionalIndex = boxingTrack.findIndex((level) => level.id === 'private-ranking')
assert(boxingProfessionalIndex > 0, 'Boxing must have a clear amateur-to-professional boundary.')
assert(normalizeCareerLevelIndexForStatus(boxingTrack, 'boxing', boxingProfessionalIndex, false) === boxingProfessionalIndex - 1, 'An amateur boxer must not receive private professional titles.')
assert(normalizeCareerLevelIndexForStatus(boxingTrack, 'boxing', 0, true) === boxingProfessionalIndex, 'A professional boxer must enter the private ranking.')

const mexico = countries.find((item) => item.id === 'mexico')!
const boxingAmateurStart = getAmateurStarts(boxingStyle)[0]
const mexicanBoxerBackground = {
  country: mexico,
  style: boxingStyle,
  homeCity: 'Las Vegas',
  residenceCountryId: 'usa',
  residenceCountryName: 'United States',
  residenceCity: 'Las Vegas',
  origin,
  adolescence,
  entourage,
  amateurStart: boxingAmateurStart,
  physical: generatePhysicalProfile(getWeightClasses(boxingStyle)[0]),
}
const eliteAmateurHonours = [
  { title: 'Champion du monde Alliance mondiale du ring' },
  { title: 'Champion du monde Alliance mondiale du ring' },
  { title: 'Champion du monde Alliance mondiale du ring' },
  { title: 'Champion nord-americain' },
]
const eliteMexicanBoxerContext = {
  background: mexicanBoxerBackground,
  style: boxingStyle,
  traits,
  record: { wins: 17, losses: 3 },
  secondarySports: [],
  currentPath: boxingAmateurStart.title,
  mmaPathUnlocked: false,
  isProfessional: false,
  contractStatus: 'none' as const,
  money: 8_000,
  sportingNotoriety: 58,
  mediaNotoriety: 22,
  choiceHistory: [],
  currentAge: 23,
  currentCareerLevelId: boxingTrack[boxingProfessionalIndex - 1].id,
  honours: eliteAmateurHonours,
  destinyTier: 'standard' as const,
}
const eliteBoxingOffer = createMeritProfessionalContractOffer(eliteMexicanBoxerContext)
assert(Boolean(eliteBoxingOffer), 'A 23-year-old Mexican boxer at 17-3 with four major titles must receive a professional offer.')
assert(eliteBoxingOffer?.choices.some((choice) => choice.startsProfessionalCareer && choice.newCareerLevelId === 'private-ranking') ?? false, 'The merit offer must start a 0-0 professional record in the private ranking.')
assert(buildAdultCareerArc(eliteMexicanBoxerContext).some((event) => event.id === 'adult-merit-contract'), 'The adult schedule must preserve the deserved professional offer.')

const mmaStyle = fightingStyles.find((item) => item.id === 'mma')!
const mmaTrack = getCareerTrack(mmaStyle)
const selectableMmaStyleIds = getCombatArchetypesForStyle('mma').map((archetype) => archetype.id)
assert(!selectableMmaStyleIds.some((id) => id.includes('specialist')), 'Les styles MMA hérités ne doivent jamais apparaître dans le choix générique.')
const groundComplementaryCamp = createMmaComplementaryStyleCamp('mma-ground-specialist')
assert(Boolean(groundComplementaryCamp), 'Un spécialiste du sol doit pouvoir recevoir un camp de pied-poing.')
assert(Boolean(groundComplementaryCamp?.choices.filter((choice) => choice.combatArchetypeId).every((choice) => choice.combatArchetypeId === 'mma-ground-specialist-cross-striking')), 'Le camp du spécialiste sol doit seulement ajouter le pied-poing à son identité initiale.')
assert(Boolean(groundComplementaryCamp?.choices.some((choice) => (choice.resources?.money ?? 0) >= 0)), 'Le camp de pied-poing doit conserver une alternative gratuite.')
const strikingComplementaryCamp = createMmaComplementaryStyleCamp('mma-striking-specialist')
assert(Boolean(strikingComplementaryCamp), 'Un spécialiste pied-poing doit pouvoir recevoir un camp de sol.')
assert(Boolean(strikingComplementaryCamp?.choices.filter((choice) => choice.combatArchetypeId).every((choice) => choice.combatArchetypeId === 'mma-striking-specialist-cross-ground')), 'Le camp du spécialiste pied-poing doit seulement ajouter le sol à son identité initiale.')
assert(Boolean(strikingComplementaryCamp?.choices.some((choice) => (choice.resources?.money ?? 0) >= 0)), 'Le camp de sol doit conserver une alternative gratuite.')
assert(createMmaComplementaryStyleCamp('mma-warrior') === null, 'Un combattant MMA natif ne doit pas recevoir un camp réservé aux héritages de transition.')
assert(createMmaComplementaryStyleCamp('mma-ground-specialist-cross-striking') === null, 'Le camp complémentaire ne doit être proposé qu’une seule fois.')
assert(MMA_DIRECT_PRO_MINIMUM_FIGHTS === 5, 'Le passage direct en MMA professionnel doit demander cinq combats professionnels.')
assert(!canTransitionDirectlyToProfessionalMma(false, { wins: 8, losses: 0 }), 'Un amateur ne doit jamais accéder directement au MMA professionnel.')
assert(!canTransitionDirectlyToProfessionalMma(true, { wins: 4, losses: 0 }), 'Quatre combats professionnels doivent ramener le combattant en MMA amateur.')
assert(canTransitionDirectlyToProfessionalMma(true, { wins: 3, losses: 2 }), 'Cinq combats professionnels doivent autoriser un départ direct en MMA professionnel.')
assert(normalizeCareerLevelIndexForStatus(mmaTrack, 'mma', 2, true) === 3, 'Un combattant MMA professionnel ne doit jamais rester à un échelon amateur.')
assert(normalizeCareerLevelIndexForStatus(mmaTrack, 'mma', 3, false) === 2, 'Un combattant MMA amateur ne doit jamais apparaître dans une ligue professionnelle.')
const mmaAmateurStart = getAmateurStarts(mmaStyle)[0]
const mmaEvents = buildAdultCareerArc({
  background: { country, style: mmaStyle, homeCity: country.cities[0], origin, adolescence, entourage, amateurStart: mmaAmateurStart, physical },
  style: mmaStyle,
  traits,
  record: { wins: 5, losses: 1 },
  secondarySports: ['Jiu-jitsu brésilien'],
  currentPath: mmaAmateurStart.title,
  mmaPathUnlocked: true,
  isProfessional: true,
  contractStatus: 'active',
  money: 12000,
  sportingNotoriety: 30,
  mediaNotoriety: 12,
  combatArchetypeId: 'mma-ground-specialist',
})
const mmaCoachEvent = mmaEvents.find((event) => event.id === 'adult-mma-elite-coach')
assert(Boolean(mmaCoachEvent), 'Un combattant MMA doit recevoir une proposition de nouveau staff.')
assert(!mmaEvents.some((event) => event.id === 'adult-mma-elite-sparring'), 'Un combattant MMA ne doit pas recevoir une transition vers le MMA.')
assert(!mmaCoachEvent?.choices.some((choice) => choice.newStyleId === 'mma' || /transition.*mma/i.test(choice.text)), 'Une évolution de staff MMA ne doit jamais être présentée comme une reconversion.')
assert(mmaCoachEvent?.choices.some((choice) => choice.id === 'mma-elite-coach-switch'), 'Le coach d’un champion doit pouvoir recruter le combattant MMA.')
assert(mmaCoachEvent?.choices.some((choice) => (choice.resources?.money ?? 0) >= 0), 'La proposition de coaching doit conserver une alternative gratuite.')
assert(mmaEvents.some((event) => event.id === 'mma-cross-training-ground-to-striking'), 'Le camp complémentaire doit être intégré à la carrière MMA après une transition depuis le sol.')

for (const playableCountry of countries) {
  for (const fightingStyle of fightingStyles) {
    const locale = getCompetitionLocale(playableCountry, fightingStyle)
    const domesticLevels = [locale.localChampionship, locale.regionalChampionship, locale.nationalChampionship, locale.continentalChampionship]
    assert(domesticLevels.every(Boolean), `Chaque échelon doit être nommé pour ${playableCountry.title} en ${fightingStyle.title}.`)
    assert(new Set(domesticLevels).size === domesticLevels.length, `Les échelons doivent avoir des noms distincts pour ${playableCountry.title} en ${fightingStyle.title}.`)
  }
}

const wealthSamples = [0, 4_999, 5_000, 20_000, 80_000, 250_000, 1_000_000, 5_000_000, 20_000_000]
let previousInvestmentBudget = 0
for (const money of wealthSamples) {
  const budgets = getWealthBudgets(money)
  const proposedBudgets = [budgets.investment, budgets.business, budgets.major, budgets.comfort, budgets.family]
  assert(proposedBudgets.every((budget) => budget >= 0 && budget <= money), `Chaque proposition patrimoniale doit rester accessible avec ${money.toLocaleString('fr-FR')} €.`)
  assert(budgets.investment >= previousInvestmentBudget, 'Le budget de placement doit augmenter avec la fortune disponible.')
  previousInvestmentBudget = budgets.investment
}
assert(getWealthProfile(0).id === 'starting', 'Une carrière sans épargne doit rester au palier de départ.')
assert(getWealthProfile(80_000).id === 'comfortable', '80 000 € doivent débloquer le palier confortable.')
assert(getWealthProfile(1_000_000).id === 'millionaire', 'Un million doit débloquer le palier millionnaire.')
assert(getWealthProfile(5_000_000).id === 'mogul', 'Cinq millions doivent débloquer le palier grande fortune.')
assert(!canOfferInvestment(4_999) && canOfferInvestment(5_000), 'Les placements doivent apparaître uniquement à partir de 5 000 €.')
assert(!canOfferLuxury(19_999) && canOfferLuxury(20_000), 'Les dépenses de luxe doivent apparaître uniquement à partir de 20 000 €.')

const lowCashInvestmentSlot = createInterFightEvent('boxing', 'prime', 12, 4, { money: 4_999, notoriety: 50, isProfessional: true }, [])
assert(!lowCashInvestmentSlot.narrativeKey?.startsWith('financial:career-investment'), 'Un fighter sans épargne suffisante ne doit pas recevoir une proposition de placement.')

const stableInvestment = createInterFightEvent('boxing', 'prime', 12, 4, { money: 20_000, notoriety: 50, isProfessional: true }, [])
const millionaireInvestment = createInterFightEvent('boxing', 'prime', 12, 4, { money: 1_000_000, notoriety: 70, isProfessional: true }, [])
assert(stableInvestment.narrativeKey === 'financial:career-investment:stable', 'Le premier placement doit correspondre au palier financier du fighter.')
assert(millionaireInvestment.narrativeKey === 'financial:career-investment:millionaire', 'Une fortune millionnaire doit débloquer une offre de placement supérieure.')
const stableInvestmentCosts = stableInvestment.choices.map((choice) => Math.max(0, -(choice.resources?.money ?? 0)))
const millionaireInvestmentCosts = millionaireInvestment.choices.map((choice) => Math.max(0, -(choice.resources?.money ?? 0)))
assert(Math.max(...stableInvestmentCosts) <= 20_000, 'Les placements stables doivent rester finançables sans solde négatif.')
assert(Math.max(...millionaireInvestmentCosts) > Math.max(...stableInvestmentCosts), 'Les placements proposés doivent monter en gamme avec la fortune.')
assert(stableInvestmentCosts.some((cost) => cost === 0), 'Chaque proposition financière doit conserver une alternative gratuite.')

const lifestyleEvent = createInterFightEvent('boxing', 'prime', 12, 7, { money: 20_000, notoriety: 50, isProfessional: true }, [])
assert(lifestyleEvent.narrativeKey === 'financial:lifestyle:stable', 'Le luxe doit être adapté au palier financier atteint.')
assert(lifestyleEvent.choices.some((choice) => (choice.resources?.money ?? 0) >= 0), 'Une dépense de luxe doit toujours pouvoir être refusée gratuitement.')
} else {
  console.log('ℹ Scénarios multisports historiques ignorés : la création active est désormais exclusivement MMA.')
}

console.log('✓ Plafonds de destinée')
console.log('✓ Charge adaptée à la cadence')
console.log('✓ Compromis victoire et progression narrative')
console.log('✓ Reconstruction des backgrounds difficiles')
console.log('✓ Séparation stricte entre compétitions, rounds et interludes')
console.log('✓ Compétitions locales uniques par pays et échelon')
console.log('✓ Provocations reliées au combattant ciblé')
console.log('✓ Patrimoine progressif et dépenses accessibles')
