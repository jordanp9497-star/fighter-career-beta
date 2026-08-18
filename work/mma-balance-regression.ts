import { canOfferBmfChampionship, countsTowardLeagueContract, earnsTitleShotAfterContenderWin, evaluateUtcRecruitment, getAvailableOpponentRank, getBmfNotorietyDelta, getLeagueStandingRank, getMajorLeagueBasePurse, getMajorLeagueCelebrityTier, getPromotionEntryOpponentRank, getRankedWinPointGain, getRankFromPoints, isGflBuyoutEligible, shouldDismissFromUtc, UTC_DISMISSAL_LOSS_STREAK, type UtcRecruitmentInput } from '../src/mmaBalance'
import { getAlternativeContractOrganization, getAvailableContractMarketLeague, getContractMarketQuestionsBeforeOffer, getContractMarketWaitMonths, getMajorLeagueRefusalCooldown, shouldPrioritizeUtcAfterGflRenewal } from '../src/mmaContractMarket'
import { canAffordCareerRelocation, getCareerRelocationCostMultiplier, getCareerRelocationReserve, investmentVentureTemplates, MAX_RELOCATIONS_PER_CAREER, resolveInvestmentVenture, shouldOfferCareerRelocation } from '../src/mmaCareerInvestments'
import { getLuxuryExpenseAmount, getPassiveInvestmentAnnualReturn, getSpendingProfile } from '../src/mmaFinancialBalance'
import { addUtcDivisionBelts, getMmaChampionshipSummary, reconcileMmaChampionshipStats } from '../src/mmaChampionships'
import { getMmaCombatProfile, getMmaDomains, getMmaKoWeightModifier, getMmaPopularitySponsorFactor, getMmaProfileFightModifiers, getMmaPublicVisibility, getMmaStandardFinishChance, hasEliteMmaSpecialty, migrateMmaTraitScores } from '../src/mmaAttributes'
import type { TraitScores } from '../src/gameData'
import { getCareerIdentityModifiers, getPersonalityBadgeGameplayEffects, getPersonalityBadgeImpact, personalityBadgeDefinitions, resolvePersonalityBadgeState, type PersonalityScores } from '../src/fighterPersonality'
import { getMmaBadgeDefinition, getMmaStyleBadge, getMmaStyleBadgeEffect } from '../src/mmaBadges'
import { getMmaMediaEventQuestion } from '../src/mmaMediaEvents'
import { applyMmaCountryTrainingBonus, getMmaCountrySpecialization, getMmaDestinationEffects, getMmaTeamFocusTrainingGains } from '../src/mmaCountryTraining'
import { applyMmaCoachTrainingBonus, canOfferMmaCoachTier, getMmaCoachBonuses, shouldStarCoachLeave } from '../src/mmaCoaches'
import { BOXING_GALA_LEGACY_THRESHOLD, getBoxingGalaAttributeGate, getDoubleUtcAttributeGate, getMmaLegacyAttributePoints, isPerfectLegacyRecord, PERFECT_LEGACY_MAX_LOSSES, PERFECT_LEGACY_MIN_WIN_RATE } from '../src/mmaEndgame'
import { canCareerQuestionChoiceCauseInjury, getCategoryAwareTraitEffects, getSuppressedPositiveTraitKeys } from '../src/mmaQuestionRules'
import { getConsecutiveNemesisLosses, getNemesisCounterProfile, getNemesisPlanBonus, getWeakestSportingTrait } from '../src/mmaNemesis'

let assertionCount = 0

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message)
  assertionCount += 1
}

const financeEffects = getCategoryAwareTraitEffects('Finance', { technique: 2, fightIq: 1, discipline: 2, confidence: 1, defense: -1 })
assert(financeEffects.technique === undefined && financeEffects.fightIq === undefined, 'Une décision financière ne doit attribuer aucun point sportif positif.')
assert(financeEffects.discipline === 2 && financeEffects.confidence === 1 && financeEffects.defense === -1, 'Une décision financière doit conserver les effets personnels et les pénalités sportives cohérentes.')
assert(getSuppressedPositiveTraitKeys('Lifestyle', { athleticism: 1, resilience: 1 }).includes('athleticism'), 'Le lifestyle ne doit pas améliorer directement l’athlétisme.')
assert(getCategoryAwareTraitEffects('Média', { notoriety: 3, popularity: 2, fightIq: 1 }).fightIq === undefined, 'Une réponse médiatique ne doit pas faire progresser le Fight IQ.')
assert(getCategoryAwareTraitEffects('Entraînement', { technique: 2, notoriety: 4 }).notoriety === undefined, 'Un entraînement ne doit pas attribuer automatiquement de notoriété.')
assert(getCategoryAwareTraitEffects('Récupération', { technique: 1, fightIq: 1, athleticism: 2 }).athleticism === undefined, 'La récupération ne doit pas augmenter directement l’athlétisme.')
assert(!canCareerQuestionChoiceCauseInjury({ category: 'Finance', questionTitle: 'Investir son salaire', choiceTitle: 'Payer un préparateur', choiceDetail: 'Améliorer la récupération.', fatigue: 18 }), 'Une réponse financière ne doit jamais déclencher une blessure de camp.')
assert(!canCareerQuestionChoiceCauseInjury({ category: 'Média', questionTitle: 'Conférence de presse', choiceTitle: 'Provoquer le rival', choiceDetail: 'Faire monter la tension.', fatigue: 22 }), 'Une réponse médiatique ne doit jamais déclencher une blessure de camp.')
assert(!canCareerQuestionChoiceCauseInjury({ category: 'Lifestyle', questionTitle: 'Soirée VIP', choiceTitle: 'Rester tard', choiceDetail: 'Profiter de la soirée.', fatigue: 28 }), 'Un choix lifestyle ne doit jamais déclencher une blessure sportive.')
assert(canCareerQuestionChoiceCauseInjury({ category: 'Entraînement', questionTitle: 'Sparring', choiceTitle: 'Faire tous les rounds', choiceDetail: 'Accepter la séance dure.', fatigue: 18 }), 'Un entraînement physique doit conserver son risque de blessure.')
assert(!canCareerQuestionChoiceCauseInjury({ category: 'Entraînement', questionTitle: 'Camp extérieur', choiceTitle: 'Refuser le déplacement', choiceDetail: 'Rester dans la salle habituelle.', fatigue: 2 }), 'Refuser une séance ne doit pas provoquer une blessure malgré la catégorie Entraînement.')
assert(canCareerQuestionChoiceCauseInjury({ category: 'Événement spécial', questionTitle: 'Open mat', choiceTitle: 'Accepter tous les rounds de sparring', choiceDetail: 'Combattre avec chaque partenaire.', fatigue: 20 }), 'Un événement spécial réellement sportif doit pouvoir provoquer une blessure.')
assert(!canCareerQuestionChoiceCauseInjury({ category: 'Événement spécial', questionTitle: 'Plateau télévisé', choiceTitle: 'Créer le spectacle', choiceDetail: 'Faire une déclaration virale.', fatigue: 20 }), 'Un événement spécial médiatique ne doit pas provoquer une blessure sportive.')

const repeatedNemesisLosses = [
  { id: 'fight-1', opponent: 'Marcus Vale', opponentRating: 86, won: false, stageIndex: 6, combatType: 'MMA' as const },
  { id: 'fight-2', opponent: 'Marcus Vale', opponentRating: 87, won: false, stageIndex: 6, combatType: 'MMA' as const },
]
const nemesisTrigger = getConsecutiveNemesisLosses(repeatedNemesisLosses)
assert(nemesisTrigger?.opponentName === 'Marcus Vale' && nemesisTrigger.opponentRating === 87, 'Deux défaites MMA consécutives contre le même fighter GFL/UTC doivent déclencher le camp anti-némésis.')
assert(getConsecutiveNemesisLosses([{ ...repeatedNemesisLosses[0], stageIndex: 4 }, { ...repeatedNemesisLosses[1], stageIndex: 4 }]) === null, 'Le camp anti-némésis doit rester réservé à la GFL et à l’UTC.')
assert(getConsecutiveNemesisLosses([repeatedNemesisLosses[0], { ...repeatedNemesisLosses[1], opponent: 'Darius Cole' }]) === null, 'Deux défaites contre des adversaires différents ne doivent pas créer une fausse rivalité.')
assert(getNemesisCounterProfile('Striker').plan === 'ground' && getNemesisCounterProfile('Striker').destination.includes('Daghestan'), 'Un striker dominant doit ouvrir une préparation de lutte et de sol au Daghestan.')
const preparedNemesis = { opponentName: 'Marcus Vale', plan: 'ground' as const, scoreBonus: 4, finishChanceBonus: .06, label: 'Contrôle au sol', destination: 'Daghestan' }
assert(getNemesisPlanBonus(preparedNemesis, 'Marcus Vale', 'ground').score === 4 && getNemesisPlanBonus(preparedNemesis, 'Marcus Vale', 'ground').finishChance === .06, 'Le plan préparé doit donner un bonus mesuré et sa chance de finition contre le némésis ciblé.')
assert(getNemesisPlanBonus(preparedNemesis, 'Marcus Vale', 'striking').score === 1 && !getNemesisPlanBonus(preparedNemesis, 'Marcus Vale', 'striking').active, 'Sortir du plan préparé doit réduire presque entièrement le bonus anti-némésis.')
assert(getNemesisPlanBonus(preparedNemesis, 'Darius Cole', 'ground').score === 0, 'Le bonus anti-némésis ne doit jamais fonctionner contre un autre adversaire.')

assert(getRankFromPoints(0) === null, 'Un fighter sans points ne doit pas être classé.')
assert(getRankFromPoints(4) === 15 && getRankFromPoints(32) === 1, 'Le classement doit couvrir exactement le Top 15 jusqu’au champion.')
assert(getLeagueStandingRank(1, false) === 2 && getLeagueStandingRank(1, true) === 1, 'La place #1 affichée doit appartenir exclusivement au champion.')
assert(getAvailableOpponentRank(2, 2) === 3 && getAvailableOpponentRank(15, 15) === 14 && getAvailableOpponentRank(5, 2) === 5, 'Le matchmaking classé doit éviter le rang occupé par le joueur sans modifier les autres offres.')
assert(getRankFromPoints(0) === null, 'Toute entrée dans une nouvelle organisation doit commencer non classée.')
assert(getPromotionEntryOpponentRank('gfl', 8) === 14, 'Un Top 10 privé peut affronter un classé GFL sans en hériter le rang.')
assert(getPromotionEntryOpponentRank('gfl', 1, true) === 6, 'Un champion privé peut débuter contre un Top 10 GFL.')
assert(getPromotionEntryOpponentRank('utc', 4) === 8, 'Un Top 5 GFL peut débuter contre un Top 10 UTC.')
assert(getPromotionEntryOpponentRank('utc', 1, true) === 5, 'Un champion GFL peut débuter contre un Top 5 UTC.')
assert(getRankedWinPointGain('utc', false, 5, null) === 20, 'Battre le #5 UTC en étant non classé doit donner un rang officiel après la victoire.')
assert(getRankedWinPointGain('utc', false, 7, 10) === 7, 'Battre un mieux classé UTC doit accélérer le grind sans offrir la ceinture.')
assert(getRankedWinPointGain('gfl', true, 4, 9) === 6, 'Une finition contre un mieux classé GFL doit être fortement récompensée.')
assert(getPromotionEntryOpponentRank('utc', 12, false) === 15, 'Un profil GFL moins établi doit affronter le bas du Top 15 UTC.')
assert(earnsTitleShotAfterContenderWin(1, 3, true, false, 100, 0), 'Le meilleur prétendant qui bat le #3 doit obtenir le prochain title shot.')
assert(earnsTitleShotAfterContenderWin(2, 3, true, false, 100, 0), 'Un combattant qui atteint la place affichée #2 en battant le #3 doit obtenir le title shot.')
assert(earnsTitleShotAfterContenderWin(1, 2, true, false, 100, 0), 'Une victoire sur le #2 qui place le joueur comme meilleur prétendant doit être une éliminatoire.')
assert(!earnsTitleShotAfterContenderWin(3, 2, true, false, 100, 0), 'Une victoire Top 3 qui ne place pas encore le joueur #2 ne doit pas sauter une étape.')
assert(!earnsTitleShotAfterContenderWin(1, 4, true, false, 100, 0), 'Battre le #4 ne doit pas être traité comme l’éliminatoire Top 3 garantie.')
assert(!earnsTitleShotAfterContenderWin(1, 3, false, false, 100, 0), 'Une défaite contre le #3 ne doit jamais ouvrir le title shot.')
assert(!earnsTitleShotAfterContenderWin(1, 3, true, true, 100, 0), 'Une opposition volontairement facilitée ne doit pas ouvrir le title shot.')
assert(!earnsTitleShotAfterContenderWin(1, 3, true, false, 100, 112), 'Le délai de reconstruction après un title shot perdu doit rester prioritaire.')
assert(getMajorLeagueBasePurse('gfl', null) > getMajorLeagueBasePurse('utc', null), 'La GFL non classée doit payer davantage que l’UTC non classée.')
assert(getMajorLeagueBasePurse('gfl', 15) > getMajorLeagueBasePurse('utc', 15), 'Le bas du Top 15 GFL doit payer davantage que le bas du Top 15 UTC.')
assert(getMajorLeagueBasePurse('utc', 10) > getMajorLeagueBasePurse('gfl', 10), 'Le Top 10 UTC doit payer davantage que le Top 10 GFL.')
assert(getMajorLeagueBasePurse('utc', 5) > getMajorLeagueBasePurse('gfl', 5) * 2, 'Le Top 5 UTC doit changer d’échelle financière.')
assert(getMajorLeagueCelebrityTier('gfl', 1, true, 100, 50_000_000) === 2, 'Même champion, un fighter GFL ne doit pas obtenir le statut de superstar mondiale.')
assert(getMajorLeagueCelebrityTier('utc', 10, false, 60, 500_000) === 3, 'Un fighter UTC classé doit obtenir l’exposition mondiale.')
assert(getContractMarketWaitMonths(0) === 4 && getContractMarketWaitMonths(2) === 8, 'Les refus doivent allonger progressivement la prospection contractuelle.')
assert(getContractMarketQuestionsBeforeOffer(0) === 2 && getContractMarketQuestionsBeforeOffer(4) === 4, 'Au moins deux décisions narratives doivent séparer deux offres.')
assert(getMajorLeagueRefusalCooldown('utc', 1) > getMajorLeagueRefusalCooldown('gfl', 1), 'Une offre UTC refusée doit rester gelée plus longtemps que la GFL.')
assert(getAvailableContractMarketLeague('utc', 10, { utc: 20 }) === 'gfl', 'Pendant le gel UTC, le marché doit proposer une alternative GFL.')
assert(getAvailableContractMarketLeague('gfl', 10, { gfl: 20 }) === 'private', 'Pendant le gel GFL, le marché doit proposer une ligue privée.')
assert(getAvailableContractMarketLeague('utc', 20, { utc: 20 }) === 'utc', 'La ligue refusée peut revenir une fois son délai écoulé.')
assert(shouldPrioritizeUtcAfterGflRenewal(5) && shouldPrioritizeUtcAfterGflRenewal(null, true), 'Un Top 5 ou champion GFL refusant son renouvellement doit être prioritaire pour l’UTC.')
assert(!shouldPrioritizeUtcAfterGflRenewal(6), 'Un fighter hors Top 5 GFL ne doit pas recevoir automatiquement une offre UTC.')

const utcRecruitmentBase: UtcRecruitmentInput = {
  professionalWins: 11,
  professionalLosses: 2,
  overall: 78,
  notoriety: 65,
  gflRank: 11,
  isGflChampion: false,
  gflContractCompleted: 3,
  gflContractWins: 3,
  gflContractTotal: 5,
  gflFinishes: 0,
  gflRecentResults: ['W', 'W', 'W'],
  age: 24,
  currentMonth: 80,
}
assert(evaluateUtcRecruitment(utcRecruitmentBase).passedRoutes.includes('dominant-run') && !evaluateUtcRecruitment(utcRecruitmentBase).eligible, 'Trois victoires GFL dominantes doivent signaler un dossier prometteur sans court-circuiter le contrat de cinq combats.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, gflRank: 8, gflContractCompleted: 5, gflContractWins: 5, gflRecentResults: ['W', 'W', 'W', 'W', 'W'] }).route === 'dominant-run', 'Le premier dossier dominant doit être validé à la fin du contrat GFL.')
assert(!evaluateUtcRecruitment({ ...utcRecruitmentBase, overall: 69 }).eligible, 'Un niveau général 69 sans spécialité élite ne doit plus suffire pour rejoindre l’UTC.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, overall: 73, gflRank: 8, hasEliteSpecialty: true, gflContractCompleted: 5, gflContractWins: 5, gflRecentResults: ['W', 'W', 'W', 'W', 'W'] }).eligible, 'Une spécialité élite doit offrir deux points de tolérance sans rendre l’UTC automatique.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, professionalWins: 9, professionalLosses: 0, overall: 74 }).passedRoutes.includes('undefeated-prospect'), 'Un prospect invaincu doit disposer de sa propre route UTC.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, professionalWins: 9, professionalLosses: 3, overall: 74, gflFinishes: 2 }).passedRoutes.includes('finisher'), 'Deux finitions GFL doivent rendre un profil spectaculaire crédible pour l’UTC.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, professionalWins: 9, professionalLosses: 4, overall: 72, notoriety: 84 }).passedRoutes.includes('media-star'), 'La notoriété doit ouvrir une wildcard sans exiger un Top 5 rigide.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, professionalWins: 10, professionalLosses: 4, overall: 75, gflRank: 9, gflContractCompleted: 4, gflContractWins: 3, gflRecentResults: ['W', 'L', 'W', 'W'] }).passedRoutes.includes('sporting-merit'), 'Un bilan GFL 3-1 solide doit être identifié avant la décision prise au terme du contrat.')
assert(!evaluateUtcRecruitment({ ...utcRecruitmentBase, gflContractCompleted: 1, gflContractWins: 1, gflRecentResults: ['W'] }).eligible, 'Un seul combat GFL ne doit pas suffire.')
assert(!evaluateUtcRecruitment({ ...utcRecruitmentBase, professionalWins: 8, professionalLosses: 7, overall: 68, notoriety: 45, gflRank: 14, gflContractCompleted: 3, gflContractWins: 1, gflRecentResults: ['L', 'W', 'L'] }).eligible, 'Un parcours GFL insuffisant doit rester dans la ligue inférieure.')
const cooldownDecision = evaluateUtcRecruitment({ ...utcRecruitmentBase, utcApproachCooldownUntil: 90 })
assert(!cooldownDecision.eligible && cooldownDecision.blockers.includes('utc-approach-cooldown'), 'Un refus UTC doit rester le seul blocage temporaire explicite et visible.')
assert(!evaluateUtcRecruitment({ ...utcRecruitmentBase, recruitmentAttempts: 1 }).eligible, 'Après un premier dossier refusé, trois victoires GFL ne doivent plus suffire à relancer immédiatement la candidature.')
assert(evaluateUtcRecruitment({ ...utcRecruitmentBase, recruitmentAttempts: 1, gflRank: 5, gflContractCompleted: 5, gflContractWins: 4, gflRecentResults: ['L', 'W', 'W', 'W'] }).eligible, 'Le deuxième dossier doit exiger au moins un cycle 4-1, une série de trois victoires et le Top 5.')
assert(!evaluateUtcRecruitment({ ...utcRecruitmentBase, recruitmentAttempts: 2, gflRank: 3, gflContractCompleted: 5, gflContractWins: 4, gflRecentResults: ['L', 'W', 'W', 'W'] }).eligible, 'À partir du troisième dossier, un simple cycle 4-1 ne doit plus suffire.')
assert(isGflBuyoutEligible(5, 1, 70, 15, 2, 2, 3, 50, 0), 'Un jeune prospect classé doit pouvoir quitter une ligue privée après deux preuves, sans attendre quinze combats professionnels.')
const firstPrivateOffer = getAlternativeContractOrganization('private', 'France', 0, [])
const secondPrivateOffer = getAlternativeContractOrganization('private', 'France', 1, [firstPrivateOffer])
assert(firstPrivateOffer !== secondPrivateOffer, 'Deux offres privées successives doivent venir de promoteurs différents.')
assert(isGflBuyoutEligible(28, 6, 78, 8, 2, 2, 5, 80, 0), 'Un vétéran 28-6 classé doit intéresser la GFL avant la fin de son contrat local.')
assert(!isGflBuyoutEligible(28, 6, 78, 8, 1, 1, 5, 80, 0), 'La GFL doit attendre deux preuves dans le contrat local en cours.')
assert(!isGflBuyoutEligible(28, 6, 78, null, 2, 2, 5, 80, 0), 'Un gros palmarès non classé ne doit pas déclencher automatiquement un rachat GFL.')
assert(MAX_RELOCATIONS_PER_CAREER === 2, 'Une carrière ne doit jamais accepter plus de deux changements de pays d’entraînement.')
assert(shouldOfferCareerRelocation(0) && shouldOfferCareerRelocation(1) && !shouldOfferCareerRelocation(2), 'Les expatriations doivent rester proposées tant que deux changements de pays n’ont pas été réellement acceptés.')
assert(!shouldOfferCareerRelocation(1, 20, 30) && shouldOfferCareerRelocation(1, 30, 30), 'Une expatriation refusée doit respecter son délai avant de revenir.')
assert(getCareerRelocationCostMultiplier(0) === 1 && getCareerRelocationCostMultiplier(1) === 1.6, 'La deuxième expatriation doit coûter 60 % de plus.')
const relocationReserve = getCareerRelocationReserve(10_000, 1_000)
assert(relocationReserve === 20_000 && !canAffordCareerRelocation(29_999, 10_000, relocationReserve) && canAffordCareerRelocation(30_000, 10_000, relocationReserve), 'Le départ doit préserver l’équivalent de deux bourses de combat.')
assert(UTC_DISMISSAL_LOSS_STREAK === 7 && !shouldDismissFromUtc(['L', 'L', 'L', 'L', 'L', 'L']) && shouldDismissFromUtc(['L', 'L', 'L', 'L', 'L', 'L', 'L']), 'Le licenciement UTC doit survenir exactement à sept défaites consécutives.')
assert(!shouldDismissFromUtc(['L', 'L', 'L', 'W', 'L', 'L', 'L']), 'Une victoire doit interrompre la série conduisant au licenciement UTC.')
const stock = investmentVentureTemplates.find((venture) => venture.key === 'stock-market')!
const crypto = investmentVentureTemplates.find((venture) => venture.key === 'crypto')!
const stockOutcome = resolveInvestmentVenture({ ...stock, id: 'stock-test', principal: 10_000, openedMonth: 1, resolvesAt: 31 }, 0)
const cryptoLoss = resolveInvestmentVenture({ ...crypto, id: 'crypto-test', principal: 10_000, openedMonth: 1, resolvesAt: 13 }, .99)
assert(stockOutcome.finalValue === 32_000, 'La bourse doit produire un véritable effet multiplicateur à échéance quand le scénario réussit.')
assert(cryptoLoss.finalValue === 500, 'La crypto doit pouvoir provoquer une perte presque totale réelle.')
assert(crypto.successMultiplier > stock.successMultiplier && crypto.successChance < stock.successChance, 'Le rendement maximal doit rémunérer un risque de réussite nettement inférieur.')
assert(getPassiveInvestmentAnnualReturn(8, 100, 10) <= .2, 'Le portefeuille d’une superstar ne doit pas dépasser 20 % de rendement annuel, même très diversifié.')
assert(getPassiveInvestmentAnnualReturn(3, 20, 0) === .06, 'Un jeune professionnel doit partir sur un rendement passif prudent de 6 %.')
assert(getBmfNotorietyDelta(true, true) === 18 && getBmfNotorietyDelta(true, false) === 14, 'La BMF doit donner au maximum 18 points de notoriété.')
assert(getBmfNotorietyDelta(false, false) === -3, 'Une défaite BMF doit coûter exactement 3 points de notoriété.')
assert(!countsTowardLeagueContract('bmf'), 'Le combat BMF ne doit jamais consommer un combat du contrat UTC classique.')
const migratedUtcChampion = reconcileMmaChampionshipStats({ belts: [], titleDefenses: 3, titleReigns: [] }, { stageIndex: 8, currentMonth: 120, activeOrganization: 'UTC · United Titan Championship' })
assert(migratedUtcChampion.belts.includes('Ceinture mondiale UTC'), 'Une ancienne sauvegarde au stage champion UTC doit récupérer sa ceinture manquante.')
assert(migratedUtcChampion.titleReigns?.[0]?.league === 'utc' && migratedUtcChampion.titleReigns[0].defenses === 3, 'Le règne et les défenses d’un ancien champion UTC doivent être reconstruits.')
const migratedGflChampion = reconcileMmaChampionshipStats({ belts: [], titleDefenses: 1 }, { activeLeagueTitle: 'gfl', stageIndex: 5, currentMonth: 90, activeOrganization: 'GFL · Global Fighters League' })
assert(migratedGflChampion.belts.includes('Ceinture mondiale GFL') && migratedGflChampion.titleReigns?.[0]?.league === 'gfl', 'Un champion GFL actif doit toujours posséder une ceinture et un règne cohérents.')
const retiredChampionHistory = reconcileMmaChampionshipStats({ belts: ['Ceinture mondiale GFL'], titleDefenses: 0, titleReigns: [{ league: 'gfl', beltName: 'Ceinture mondiale GFL', organization: 'GFL', startMonth: 20, endMonth: 30, defenses: 0 }] }, { activeLeagueTitle: null, stageIndex: 6, currentMonth: 40 })
assert(retiredChampionHistory.titleReigns?.every((reign) => reign.endMonth !== undefined), 'Une ceinture historique ne doit jamais ressusciter un règne quitté.')
const doubleUtcBelts = addUtcDivisionBelts(['Ceinture mondiale UTC', 'Ceinture BMF · « Baddest Motherfucker »'], 'Poids légers', 'Poids mi-moyens')
assert(doubleUtcBelts.filter((belt) => /UTC/.test(belt)).length === 2 && !doubleUtcBelts.includes('Ceinture mondiale UTC'), 'Le double titre doit remplacer la ceinture UTC générique sans créer une troisième ceinture fantôme.')
const championshipSummary = getMmaChampionshipSummary({ belts: doubleUtcBelts, titleDefenses: 4, titleWins: 3, titleReigns: [{ league: 'utc', beltName: doubleUtcBelts[1], organization: 'UTC', startMonth: 10, defenses: 4 }] })
assert(championshipSummary.utcBeltCount === 2 && championshipSummary.isDoubleUtcChampion && championshipSummary.defensesByLeague.utc === 4, 'Le palmarès doit distinguer ceintures UTC, double champion et défenses UTC.')
assert(canOfferBmfChampionship({ hasBadBoyBadge: true, bmfHeat: 8, notoriety: 82, hasUtcTitleFailure: true, isUtcChampion: false, isUnderUtcContract: true, hasPendingDecision: false, alreadyHandled: false }), 'Un parcours UTC très médiatique doit pouvoir recevoir la BMF sans dépendre d’un badge de personnalité.')
assert(canOfferBmfChampionship({ hasBadBoyBadge: false, bmfHeat: 8, notoriety: 82, hasUtcTitleFailure: true, isUtcChampion: false, isUnderUtcContract: true, hasPendingDecision: false, alreadyHandled: false }), 'La BMF doit rester accessible sans Bad Boy lorsque la chaleur médiatique est réellement suffisante.')
assert(canOfferBmfChampionship({ hasBadBoyBadge: false, bmfHeat: 8, notoriety: 82, hasUtcTitleFailure: false, isUtcChampion: false, isEstablishedUtcFighter: true, isUnderUtcContract: true, hasPendingDecision: false, alreadyHandled: false }), 'Un vétéran UTC établi et très médiatique doit pouvoir créer une route BMF sans perdre artificiellement un title shot.')
assert(!canOfferBmfChampionship({ hasBadBoyBadge: true, bmfHeat: 8, notoriety: 82, hasUtcTitleFailure: true, isUtcChampion: false, isUnderUtcContract: true, hasPendingDecision: true, alreadyHandled: false }), 'La BMF ne doit jamais écraser une opposition ou une décision contractuelle déjà en attente.')
assert(getLuxuryExpenseAmount(1_000_000, 100_000, .2, 2, 20_000) === 200_000, 'Une dépense de star doit être proportionnée à la trésorerie et au salaire.')
assert(getLuxuryExpenseAmount(20_000, 1_000_000, .2, 2, 50_000) === 4_000, 'Une proposition de luxe ne doit jamais exiger une somme hors de portée.')
assert(getSpendingProfile(0, 0) === 'Économe' && getSpendingProfile(6, 100_000) === 'Flambeur', 'Le profil dépensier doit refléter les choix réellement effectués.')

const balancedTraits: TraitScores = {
  technique: 60,
  athleticism: 60,
  fightIq: 60,
  grappling: 60,
  wrestling: 60,
  defense: 60,
  discipline: 60,
  composure: 60,
  resilience: 60,
  confidence: 60,
  popularity: 50,
  notoriety: 20,
}
const eliteStrikerTraits: TraitScores = { ...balancedTraits, technique: 100, athleticism: 100, defense: 100, confidence: 90, composure: 100, resilience: 100 }
const eliteGroundTraits: TraitScores = { ...balancedTraits, wrestling: 100, grappling: 100, athleticism: 100, fightIq: 100, discipline: 100, defense: 100, composure: 100, resilience: 100 }
assert(hasEliteMmaSpecialty('striking-school', eliteStrikerTraits, 'gfl'), 'Un Striker réellement élite et suffisamment défensif doit obtenir la qualification spécialisée GFL.')
assert(hasEliteMmaSpecialty('ground-school', eliteGroundTraits, 'utc'), 'Un spécialiste sol/lutte réellement élite et durable doit obtenir la qualification spécialisée UTC.')
assert(!hasEliteMmaSpecialty('mma-school', eliteStrikerTraits, 'gfl'), 'Le profil polyvalent ne doit pas profiter de la tolérance réservée aux spécialistes.')
assert(getWeakestSportingTrait({ ...balancedTraits, wrestling: 42, grappling: 31 }) === 'grappling', 'Le camp spécial doit identifier le véritable attribut sportif le plus faible du fighter.')
const migratedLegacyTraits = migrateMmaTraitScores(({ ...balancedTraits, wrestling: undefined }) as unknown as TraitScores)
assert(migratedLegacyTraits.wrestling === migratedLegacyTraits.grappling, 'Une ancienne sauvegarde doit copier Grappling vers Lutte sans perdre son niveau historique.')
const wrestlerDomains = getMmaDomains({ ...balancedTraits, wrestling: 90, grappling: 35 })
const grapplerDomains = getMmaDomains({ ...balancedTraits, wrestling: 35, grappling: 90 })
assert(wrestlerDomains.wrestling > wrestlerDomains.ground && grapplerDomains.ground > grapplerDomains.wrestling, 'La lutte et le sol doivent désormais produire deux profils réellement distincts.')
const counterTraits: TraitScores = { ...balancedTraits, technique: 55, athleticism: 55, fightIq: 88, grappling: 45, wrestling: 45, defense: 92, composure: 92, resilience: 65, confidence: 55 }
const pressureTraits: TraitScores = { ...balancedTraits, technique: 70, athleticism: 90, fightIq: 55, grappling: 45, wrestling: 45, defense: 55, discipline: 85, composure: 60, resilience: 95, confidence: 85 }
assert(getMmaCombatProfile(counterTraits).id === 'counter', 'Une défense, un sang-froid et un fight IQ élite doivent créer un vrai profil de contreur.')
assert(getMmaProfileFightModifiers(counterTraits, 'counter', 1, 3).scoreModifier >= 2 && getMmaProfileFightModifiers(counterTraits, 'counter', 1, 3).energyDiscount === 2, 'Le contreur doit mieux exécuter son plan naturel en dépensant moins d’énergie.')
assert(getMmaCombatProfile(pressureTraits).id === 'pressure', 'Cardio, résilience et confiance doivent créer un vrai pressure fighter.')
assert(getMmaCombatProfile(balancedTraits).id === 'complete', 'Un profil homogène doit être présenté comme un combattant complet dans le bilan final.')
assert(getMmaProfileFightModifiers(pressureTraits, 'striking', 5, 5).scoreModifier > getMmaProfileFightModifiers(pressureTraits, 'striking', 1, 5).scoreModifier && getMmaProfileFightModifiers(pressureTraits, 'striking', 5, 5).opponentEnergyDrain >= 5, 'Le pressure fighter doit devenir plus dangereux et épuisant dans les derniers rounds.')
assert(getMmaPublicVisibility(40, 90) > getMmaPublicVisibility(40, 20), 'La popularité doit modifier la visibilité publique à notoriété sportive égale.')
assert(getMmaPopularitySponsorFactor(90) > getMmaPopularitySponsorFactor(20), 'La popularité doit modifier directement la valeur commerciale des sponsors.')
const finisherTraits = { ...balancedTraits, technique: 90, athleticism: 85, confidence: 85 }
assert(getMmaStandardFinishChance('striking', 18, finisherTraits) > getMmaStandardFinishChance('striking', 18, balancedTraits), 'La puissance offensive des attributs doit augmenter la probabilité de finition.')
const durableTraits = { ...balancedTraits, resilience: 92, composure: 88, defense: 86 }
assert(getMmaStandardFinishChance('striking', -18, durableTraits) < getMmaStandardFinishChance('striking', -18, balancedTraits), 'Résilience, sang-froid et défense doivent réduire le risque de subir une finition.')

const neutralPersonality: PersonalityScores = { provocation: 50, professionalism: 50, loyalty: 50, ambition: 50, selfControl: 50, showmanship: 50 }
const neutralIdentity = getCareerIdentityModifiers(neutralPersonality)
const badBoyIdentity = getCareerIdentityModifiers(neutralPersonality, ['Bad Boy'])
assert(Object.keys(personalityBadgeDefinitions).length === 8 && Object.values(personalityBadgeDefinitions).every((badge) => Object.keys(badge.modifiers).length > 0), 'Les huit badges de personnalité doivent partager un registre central avec de vrais modificateurs.')
assert(Object.values(personalityBadgeDefinitions).every((badge) => Object.keys(badge.gameplay).length > 0), 'Chaque badge de personnalité doit posséder au moins une mécanique de gameplay identifiable.')
assert(getPersonalityBadgeGameplayEffects(['Professionnel modèle']).injuryRiskMultiplier === .82, 'Le Professionnel modèle doit réduire directement le risque de blessure.')
assert(getPersonalityBadgeGameplayEffects(['Glace dans les veines']).losingStreakPenaltyMultiplier === .5, 'Glace dans les veines doit diviser par deux la pénalité mentale d’une série de défaites.')
assert(getPersonalityBadgeGameplayEffects(['Caméléon']).tacticalChoiceBonus === 1.5, 'Caméléon doit renforcer directement la lecture du match-up.')
assert(badBoyIdentity.mediaGrowth > neutralIdentity.mediaGrowth && badBoyIdentity.commercialGrowth < neutralIdentity.commercialGrowth, 'Bad Boy doit appliquer les effets commerciaux et médiatiques annoncés par son registre.')
assert(getPersonalityBadgeImpact('Bad Boy').includes('+16 %') && getPersonalityBadgeImpact('Bad Boy').includes('−4 %'), 'Le texte du badge Bad Boy doit refléter ses multiplicateurs réels.')
const firstBadgeUnlock = resolvePersonalityBadgeState([], [], ['Showman'], 'Showman')
assert(firstBadgeUnlock.activeBadges.length === 1 && firstBadgeUnlock.newlyUnlockedBadges.join('|') === 'Showman', 'Un badge forcé inédit doit être débloqué une seule fois.')
const repeatedBadgeUnlock = resolvePersonalityBadgeState(firstBadgeUnlock.activeBadges, firstBadgeUnlock.unlockedHistory, ['Showman'], 'Showman')
assert(repeatedBadgeUnlock.activeBadges.filter((badge) => badge === 'Showman').length === 1 && repeatedBadgeUnlock.newlyUnlockedBadges.length === 0, 'Un badge déjà débloqué ne doit ni être dupliqué ni être annoncé une seconde fois.')
const returningBadge = resolvePersonalityBadgeState(['Conquérant', 'Bad Boy'], ['Conquérant', 'Bad Boy', 'Showman'], ['Showman', 'Conquérant'])
assert(returningBadge.activeBadges.join('|') === 'Conquérant|Bad Boy' && returningBadge.newlyUnlockedBadges.length === 0, 'Un badge historique redevenu éligible ne doit ni remplacer un badge actif ni être annoncé comme nouveau.')
const stableBadgesAfterAnotherDecision = resolvePersonalityBadgeState(returningBadge.activeBadges, returningBadge.unlockedHistory, ['Bad Boy', 'Showman', 'Conquérant'])
assert(stableBadgesAfterAnotherDecision.activeBadges.join('|') === 'Conquérant|Bad Boy' && stableBadgesAfterAnotherDecision.newlyUnlockedBadges.length === 0, 'Les badges actifs ne doivent pas tourner entre plusieurs décisions lorsque rien de nouveau n’est débloqué.')
const migratedDuplicateBadges = resolvePersonalityBadgeState(['Bad Boy', 'Bad Boy'], [], ['Bad Boy'])
assert(migratedDuplicateBadges.activeBadges.length === 1 && migratedDuplicateBadges.unlockedHistory.length === 1, 'Les doublons historiques doivent être dédupliqués.')
const mediaEventHistory: string[] = []
const mediaEventTitles = new Set<string>()
const mediaEventFormats = new Set<string>()
for (let decisionIndex = 0; decisionIndex < 12; decisionIndex += 1) {
  const mediaEvent = getMmaMediaEventQuestion({ decisionIndex, stageIndex: 5, notoriety: 62, eventHistory: mediaEventHistory })
  const previousEvent = mediaEventHistory.at(-1)
  assert(!previousEvent || previousEvent.split('-').slice(0, -1).join('-') !== mediaEvent.eventId.split('-').slice(0, -1).join('-'), 'Deux événements médiatiques consécutifs ne doivent pas appartenir à la même famille.')
  assert(mediaEvent.choices.length === 3 && new Set(mediaEvent.choices.map((choice) => choice.id)).size === 3, 'Chaque événement médiatique doit proposer trois décisions propres au format.')
  mediaEventHistory.push(mediaEvent.eventId)
  mediaEventTitles.add(mediaEvent.title)
  mediaEventFormats.add(mediaEvent.mediaFormat)
}
assert(mediaEventTitles.size >= 6, 'La rotation médiatique doit exposer au moins six scénarios distincts sur douze apparitions.')
assert(['television', 'press-conference', 'youtube', 'amateur-buzz', 'amateur-bad-buzz', 'documentary'].every((format) => mediaEventFormats.has(format)), 'La rotation doit couvrir télévision, presse, YouTube, buzz amateur, bad buzz et documentaire.')
assert(getMmaStyleBadge('striking-school').gameplayStatus === 'active' && getMmaBadgeDefinition('Sniper imprévisible').gameplayStatus === 'active', 'Un badge de style doit être identifié comme un avantage de combat actif.')
assert(getMmaStyleBadgeEffect('striking-school').chaosPlans.includes('striking') && !getMmaStyleBadgeEffect('striking-school').chaosPlans.includes('ground'), 'Le badge Sniper doit renforcer uniquement les improvisations debout et en contre.')
assert(getMmaStyleBadgeEffect('ground-school').finishChanceBonus > getMmaStyleBadgeEffect('mma-school').finishChanceBonus, 'Le Chasseur doit posséder le meilleur bonus de finition spécialisée au sol.')
assert(getMmaStyleBadgeEffect('mma-school').volatilityMultiplier < getMmaStyleBadgeEffect('striking-school').volatilityMultiplier, 'L’Architecte doit être le style d’improvisation le plus stable.')
assert(getMmaBadgeDefinition('Légende vivante').gameplayStatus === 'honorific' && getMmaBadgeDefinition('Légende vivante').description.includes('Legacy'), 'Un badge de palmarès doit expliquer honnêtement que l’exploit, pas un bonus caché, alimente la Legacy.')
assert(getMmaDestinationEffects('wrestling').wrestling === 2 && getMmaDestinationEffects('wrestling').grappling === undefined, 'Une destination de lutte doit améliorer Lutte, sans réutiliser par erreur Grappling.')
assert(getMmaTeamFocusTrainingGains('striking').technique === .8 && getMmaTeamFocusTrainingGains('striking').grappling === undefined, 'Le focus striking doit concentrer la progression sur son identité sans gain passif au sol.')
assert(getMmaTeamFocusTrainingGains('wrestling').discipline === .3 && getMmaTeamFocusTrainingGains('ground').composure === .2, 'Les focus lutte et sol doivent posséder des attributs secondaires distincts.')
assert(getMmaCountrySpecialization('russia')?.gains.wrestling === .5 && getMmaCountrySpecialization('brazil')?.gains.grappling === .5, 'Russie et Brésil doivent posséder des spécialisations locales distinctes et visibles.')
const afterStrikingCountry = applyMmaCountryTrainingBonus(balancedTraits, 'thailand', 'striking', 95)
const afterGroundCountry = applyMmaCountryTrainingBonus(afterStrikingCountry, 'brazil', 'ground', 95)
assert(afterGroundCountry.technique === afterStrikingCountry.technique && afterGroundCountry.grappling > afterStrikingCountry.grappling, 'Changer de pays doit ajouter la nouvelle spécialité sans retirer le striking déjà acquis.')
const incompatibleCountryTraining = applyMmaCountryTrainingBonus(balancedTraits, 'thailand', 'ground', 95)
assert(incompatibleCountryTraining.technique === balancedTraits.technique, 'Une spécialité locale ne doit pas progresser pendant un focus incompatible.')
const completeCountryTraining = applyMmaCountryTrainingBonus(balancedTraits, 'thailand', 'complete', 95)
assert(completeCountryTraining.technique > balancedTraits.technique && completeCountryTraining.technique < afterStrikingCountry.technique, 'Une équipe complète doit recevoir seulement une fraction du bonus local.')
assert(getMmaKoWeightModifier(120.2) > 0 && getMmaKoWeightModifier(56.7) < 0, 'Les poids lourds doivent recevoir un bonus de KO et les poids mouche un léger malus.')
assert(getMmaStandardFinishChance('striking', 18, balancedTraits, 120.2) > getMmaStandardFinishChance('striking', 18, balancedTraits, 56.7), 'À attributs et domination identiques, une catégorie lourde doit produire davantage de KO/TKO.')
assert(getMmaStandardFinishChance('ground', 18, balancedTraits, 120.2) === getMmaStandardFinishChance('ground', 18, balancedTraits, 56.7), 'La catégorie de poids ne doit pas modifier artificiellement les chances de soumission au sol.')
assert(Object.values(getMmaCoachBonuses(0)).every((bonus) => bonus === 10), 'Le coach de base doit fournir +10 sur toutes les disciplines sportives.')
assert(getMmaCoachBonuses(1).technique === 20 && getMmaCoachBonuses(1).grappling === 10 && getMmaCoachBonuses(2).technique === 10 && getMmaCoachBonuses(2).grappling === 20, 'Les deux coachs premium doivent proposer deux spécialisations complémentaires.')
assert(Object.values(getMmaCoachBonuses(3)).every((bonus) => bonus === 20) && !canOfferMmaCoachTier(2, 4) && canOfferMmaCoachTier(2, 5), 'Le coach de star doit offrir +20 partout et rester réservé à une ligue majeure.')
assert(!shouldStarCoachLeave(2, 3) && !shouldStarCoachLeave(3, 2) && shouldStarCoachLeave(3, 3), 'Seul le coach de star doit partir, exactement après trois défaites consécutives.')
const uncoachedTraining = applyMmaCoachTrainingBonus(balancedTraits, -1, { technique: 2 }, 95)
const basicCoachedTraining = applyMmaCoachTrainingBonus(balancedTraits, 0, { technique: 2 }, 95)
assert(uncoachedTraining.technique === balancedTraits.technique && basicCoachedTraining.technique === 60.2, 'Un fighter sans coach doit conserver ses acquis, tandis que le coach de base amplifie de 10 % le gain réellement travaillé.')
assert(basicCoachedTraining.grappling === balancedTraits.grappling, 'Le coach ne doit plus distribuer de progression passive aux attributs qui ne sont pas entraînés.')
const eliteEndgameTraits: TraitScores = { ...balancedTraits, technique: 90, athleticism: 88, fightIq: 88, grappling: 88, wrestling: 88, defense: 88, discipline: 88, composure: 88, resilience: 88, confidence: 85, popularity: 80, notoriety: 95 }
assert(getBoxingGalaAttributeGate(eliteEndgameTraits).eligible && !getBoxingGalaAttributeGate({ ...eliteEndgameTraits, technique: 70 }).eligible, 'Le gala de boxe doit exiger un excellent striking et non plus seulement un score de Legacy.')
assert(getDoubleUtcAttributeGate(eliteEndgameTraits).eligible && !getDoubleUtcAttributeGate({ ...eliteEndgameTraits, wrestling: 60, grappling: 60 }).eligible, 'La double ceinture doit exiger un fighter complet avec au moins deux armes offensives élite.')
assert(getMmaLegacyAttributePoints(eliteEndgameTraits) === 3 && getMmaLegacyAttributePoints(balancedTraits) === 0, 'La maîtrise des attributs doit contribuer jusqu’à trois points au score de Legacy.')
assert(BOXING_GALA_LEGACY_THRESHOLD === 94, 'Le gala de boxe doit devenir accessible dès 94 de Legacy.')
assert(PERFECT_LEGACY_MIN_WIN_RATE === .75 && PERFECT_LEGACY_MAX_LOSSES === 8, 'Le palmarès du 100 doit exiger 75 % de victoires et huit défaites maximum.')
assert(isPerfectLegacyRecord(24, 8) && !isPerfectLegacyRecord(23, 9) && !isPerfectLegacyRecord(20, 8), 'La validation du palmarès parfait doit appliquer simultanément le taux de victoires et la limite de défaites.')

console.log(`Régression MMA : ${assertionCount} assertions validées.`)
