import { dedupeCareerEvents, type CareerChoice, type CareerEvent } from './careerData'
import type { TraitKey } from './gameData'
import type { PrimeArcContext } from './primeCareerData'
import { getStylePerformanceRating, getWinRate } from './careerProgression'
import { addBreathersBeforeFightGroups, diversifyCampEvent, diversifyFightEvent, expandMajorFightRounds, getAnnualFightCount, getFightMonth, getFightTimeCost, isHighLevelFightSchedule, isReigningChampion } from './fightCadence'
import { formatInternationalMoney, getCountryContinent, getOrganizationCurrency } from './competitionLocale'
import { calculateLegacyScore } from './legacy'
import { random } from './random'
import { getWealthBudgets, getWealthProfile } from './wealthProgression'

export interface VeteranArcContext extends PrimeArcContext {
  honoursCount?: number
  internationalWins?: number
  careerLevelProgress?: number
  legacyScoreOverride?: number
  destinyTier?: 'standard' | 'favored' | 'god-roll'
}

const veteranOpponents = ['Noah Dragan', 'Elias Carter', 'Riku Matsuda', 'Sandro Vieira', 'Milan Kovac', 'Adam Mensah', 'Luis Ortega']

function randomItem<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)]
}

function veteranPurseBase(context: VeteranArcContext): number {
  const level = context.careerLevel.title
  const notoriety = context.sportingNotoriety
  if (context.style.id === 'boxing') return /world crown|mondial|monde|ceinture/i.test(level) ? 3_000_000 + notoriety * 85_000 : 250_000 + notoriety * 15_000
  if (context.style.id === 'mma') return /apex|ceinture/i.test(level) ? 400_000 + notoriety * 30_000 : 80_000 + notoriety * 8_000
  if (context.style.id === 'kickboxing') return 90_000 + notoriety * 5_000
  if (context.style.id === 'muay-thai') return 65_000 + notoriety * 3_500
  if (context.style.id === 'bjj') return 45_000 + notoriety * 2_500
  return 0
}

function lifestyleEvent(season: number, context: VeteranArcContext): CareerEvent {
  const age = 30 + season
  const wealthProfile = getWealthProfile(context.money)
  const wealth = getWealthBudgets(context.money)
  const tier = wealthProfile.id === 'starting' ? 'fragile'
    : ['stable', 'comfortable'].includes(wealthProfile.id) ? 'stable'
      : wealthProfile.id === 'wealthy' ? 'wealthy' : 'elite'
  const notoriety = context.traits.notoriety
  const winRate = getWinRate(context.record)

  if (season === 0) {
    return {
      id: 'veteran-lifestyle-budget', year: 15, category: 'Finances', title: 'Le train de vie change',
      prompt: tier === 'fragile'
        ? '💳 À 30 ans, les revenus restent irréguliers. Ton conseiller veut fixer un budget capable de faire durer la carrière sans dépendre du prochain combat.'
        : `💳 À 30 ans, ton patrimoine atteint environ ${Math.round(context.money).toLocaleString('fr-FR')} €. Les dépenses quotidiennes commencent à ressembler à celles d’une célébrité plutôt qu’à celles d’un jeune athlète.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-budget-structured', text: 'Fixer un salaire mensuel et placer le reste.', result: 'Budget structuré.', effects: { discipline: 4, fightIq: 2 }, resources: { money: -wealth.investment, morale: 2 }, tendencies: { professionalism: 4, analysis: 3 } },
        { id: 'veteran-budget-comfort', text: 'Améliorer le confort sans changer totalement de vie.', result: 'Confort maîtrisé.', effects: { composure: 2, confidence: 2 }, resources: { money: -wealth.family, family: 3, morale: 5 }, tendencies: { familyFirst: 2 } },
        { id: 'veteran-budget-star', text: 'Vivre désormais comme une véritable star.', result: 'Train de vie élevé.', effects: { popularity: 5, notoriety: 3, discipline: -3 }, resources: { money: -wealth.comfort, morale: 8, reputation: -2 }, tendencies: { media: 3, risk: 3 } },
      ],
    }
  }

  if (season === 1) {
    const carPrice = wealth.major
    return {
      id: 'veteran-first-coach-gift', year: 16, category: 'Personnel', title: 'Le premier coach',
      prompt: `🚗 Ton premier coach utilise toujours la même voiture pour rejoindre le club. Tu repenses aux déplacements qu’il payait lorsque personne ne connaissait encore ton nom.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-coach-car', text: `Lui offrir une voiture à ${Math.round(carPrice).toLocaleString('fr-FR')} € sans prévenir.`, result: 'Dette morale honorée.', effects: { popularity: 4, composure: 3 }, resources: { money: -carPrice, reputation: 10, family: 4 }, tendencies: { familyFirst: 4, professionalism: 2 } },
        { id: 'veteran-coach-club-help', text: 'Financer du matériel pour son club.', result: 'Club soutenu.', effects: { notoriety: 4, discipline: 2 }, resources: { money: -Math.max(3500, Math.round(carPrice * 0.45)), reputation: 8 }, tendencies: { familyFirst: 3 } },
        { id: 'veteran-coach-thanks', text: 'Le remercier publiquement lors du prochain combat.', result: 'Hommage public.', effects: { popularity: 4, notoriety: 3 }, resources: { reputation: 4 }, tendencies: { media: 2 } },
      ],
    }
  }

  if (season === 2) {
    const villaPrice = wealth.major
    return {
      id: 'veteran-home-upgrade', year: 17, category: 'Finances', title: tier === 'elite' || tier === 'wealthy' ? 'La villa de tes rêves' : 'Un véritable chez-soi',
      prompt: tier === 'elite' || tier === 'wealthy'
        ? `🏡 Une villa à ${Math.round(villaPrice).toLocaleString('fr-FR')} € offre salle d’entraînement, récupération et sécurité. Son entretien annuel serait toutefois considérable.`
        : `🏡 Un logement plus stable coûterait environ ${Math.round(villaPrice).toLocaleString('fr-FR')} €. Il sécuriserait ta famille, mais immobiliserait une grande partie de l’épargne.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-home-buy', text: 'Acheter le logement et y construire un espace sportif.', result: 'Nouveau foyer.', effects: { composure: 4, confidence: 3 }, resources: { money: -villaPrice, family: 9, morale: 7 }, tendencies: { familyFirst: 4, professionalism: 2 } },
        { id: 'veteran-home-modest', text: 'Choisir un bien plus discret et conserver des réserves.', result: 'Patrimoine protégé.', effects: { discipline: 3, fightIq: 2 }, resources: { money: -Math.round(villaPrice * 0.45), family: 5 }, tendencies: { analysis: 4, discretion: 2 } },
        { id: 'veteran-home-rent', text: 'Louer pour rester libre de changer de pays.', result: 'Mobilité conservée.', effects: { confidence: 2 }, resources: { money: -Math.round(villaPrice * 0.08), morale: 3 }, tendencies: { versatility: 2 } },
      ],
    }
  }

  if (season === 3) {
    const watchPrice = wealth.comfort
    return {
      id: 'veteran-luxury-watch', year: 18, category: 'Médias', title: 'La montre après la victoire',
      prompt: `⌚ Un joaillier propose une montre à ${Math.round(watchPrice).toLocaleString('fr-FR')} € et promet de publier la remise sur ses réseaux. Certains champions considèrent ce genre d’achat comme un symbole de réussite.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-watch-buy', text: 'Acheter la montre et assumer ce symbole.', result: 'Luxe affiché.', effects: { popularity: 6, notoriety: 4, confidence: 3 }, resources: { money: -watchPrice, reputation: -2 }, tendencies: { media: 4 } },
        { id: 'veteran-watch-deal', text: 'Négocier un prêt rémunéré plutôt qu’un achat.', result: 'Image monétisée.', effects: { notoriety: 4, fightIq: 2 }, resources: { money: Math.round(watchPrice * 0.15), reputation: 1 }, tendencies: { professionalism: 3, media: 3 } },
        { id: 'veteran-watch-refuse', text: 'Refuser et garder ce moment privé.', result: 'Luxe refusé.', effects: { discipline: 3, composure: 2 }, resources: { reputation: 4 }, tendencies: { discretion: 3 } },
      ],
    }
  }

  if (season === 4) {
    return {
      id: 'veteran-entourage-requests', year: 19, category: 'Famille', title: 'Les demandes se multiplient',
      prompt: '👥 Un cousin veut lancer une entreprise, un ami demande un prêt et un membre du staff souhaite une augmentation. Chaque demande paraît raisonnable lorsqu’elle est présentée seule.',
      timeCost: 4,
      choices: [
        { id: 'veteran-entourage-pay', text: 'Aider tout le monde tant que les revenus suivent.', result: 'Générosité coûteuse.', effects: { popularity: 4, composure: -3 }, resources: { money: -wealth.investment, family: 8, morale: -3 }, tendencies: { familyFirst: 5, risk: 3 } },
        { id: 'veteran-entourage-rules', text: 'Créer un budget d’aide avec des règles identiques.', result: 'Aide encadrée.', effects: { fightIq: 3, discipline: 3 }, resources: { money: -wealth.family, family: 3 }, tendencies: { analysis: 4, professionalism: 3 } },
        { id: 'veteran-entourage-no', text: 'Refuser désormais toute demande financière.', result: 'Cercle resserré.', effects: { confidence: 2, composure: 2 }, resources: { family: -9, reputation: -2 }, tendencies: { discretion: 3 } },
      ],
    }
  }

  if (season === 5) {
    return {
      id: 'veteran-tax-audit', year: 20, category: 'Finances', title: 'Les comptes sont contrôlés',
      prompt: '📑 Plusieurs années de primes, sponsors et déplacements internationaux attirent un contrôle fiscal. Ton ancien comptable reconnaît que certains justificatifs sont incomplets.',
      timeCost: 4,
      choices: [
        { id: 'veteran-tax-clean', text: 'Régulariser immédiatement et changer de cabinet.', result: 'Comptes assainis.', effects: { discipline: 4, composure: 2 }, resources: { money: -wealth.comfort, reputation: 7 }, tendencies: { professionalism: 5 } },
        { id: 'veteran-tax-lawyer', text: 'Contester chaque point avec une équipe juridique.', result: 'Procédure ouverte.', effects: { fightIq: 3, confidence: 2 }, resources: { money: -wealth.family, fatigue: 6, reputation: -2 }, tendencies: { analysis: 4, risk: 2 } },
        { id: 'veteran-tax-hide', text: 'Déplacer discrètement une partie des revenus.', result: 'Montage risqué.', effects: { discipline: -5, confidence: 2 }, resources: { money: 12000, reputation: -10, family: -3 }, tendencies: { risk: 6, infamy: 4 } },
      ],
    }
  }

  if (season === 6) {
    return {
      id: 'veteran-surgery-choice', year: 21, category: 'Santé', title: 'La blessure qui ne disparaît plus',
      prompt: `🩻 À ${age} ans, une articulation abîmée limite désormais certains gestes. Une opération pourrait prolonger la carrière, mais supprimerait presque une saison entière.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-surgery-now', text: 'Me faire opérer et annuler le prochain combat.', result: 'Saison sacrifiée.', effects: { resilience: 3, athleticism: -2 }, resources: { money: -18000, health: 18, fatigue: -12, morale: -4 }, tendencies: { professionalism: 4 } },
        { id: 'veteran-surgery-manage', text: 'Adapter l’entraînement avec un suivi quotidien.', result: 'Douleur gérée.', effects: { fightIq: 3, discipline: 2, athleticism: -2 }, resources: { money: -9000, health: 5, fatigue: 3 }, tendencies: { analysis: 3, professionalism: 3 } },
        { id: 'veteran-surgery-hide', text: 'Cacher la douleur jusqu’au prochain grand combat.', result: 'Combat maintenu.', effects: { confidence: 3, resilience: 2, athleticism: -4 }, resources: { health: -12, fatigue: 10 }, tendencies: { toughness: 4, risk: 5 } },
      ],
    }
  }

  if (season === 7) {
    const oldValue = Math.round((6000 + context.mediaNotoriety * 250) * Math.max(0.35, 1 - season * 0.06))
    return {
      id: 'veteran-sponsor-renewal', year: 22, category: 'Médias', title: 'Le sponsor renégocie',
      prompt: `🤝 Une marque historique propose ${Math.round(oldValue).toLocaleString('fr-FR')} € pour renouveler le partenariat. Le montant baisse : elle préfère désormais investir sur de jeunes prospects.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-sponsor-accept', text: 'Accepter une rémunération plus faible par fidélité.', result: 'Partenaire conservé.', effects: { composure: 2, popularity: 2 }, resources: { money: oldValue, reputation: 5 }, tendencies: { professionalism: 3 } },
        { id: 'veteran-sponsor-results', text: 'Négocier des bonus liés aux victoires et à l’audience.', result: 'Contrat variable.', effects: { fightIq: 3, confidence: 2 }, resources: { money: Math.round(oldValue * (winRate >= 0.65 ? 1.35 : 0.75)), reputation: 2 }, tendencies: { analysis: 3, media: 2 } },
        { id: 'veteran-sponsor-leave', text: 'Refuser et lancer ma propre marque.', result: 'Indépendance commerciale.', effects: { confidence: 4, notoriety: 3 }, resources: { money: -Math.max(12000, oldValue), reputation: -2 }, tendencies: { risk: 4, media: 3 } },
      ],
    }
  }

  if (season === 8) {
    const sharePrice = wealth.major
    return {
      id: 'veteran-gym-shares', year: 23, category: 'Finances', title: 'Entrer au capital d’une salle',
      prompt: `🏢 Une académie reconnue cherche ${Math.round(sharePrice).toLocaleString('fr-FR')} € pour ouvrir un second site. Ton nom attirerait immédiatement des adhérents, mais les comptes reposent sur des prévisions optimistes.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-gym-invest', text: 'Investir et devenir associé visible.', result: 'Associé du club.', effects: { notoriety: 5, confidence: 3 }, resources: { money: -sharePrice, reputation: 6 }, tendencies: { risk: 3, media: 2 } },
        { id: 'veteran-gym-audit', text: 'Financer uniquement après un audit indépendant.', result: 'Investissement contrôlé.', effects: { fightIq: 4, discipline: 2 }, resources: { money: -wealth.investment, reputation: 5 }, tendencies: { analysis: 5, professionalism: 3 } },
        { id: 'veteran-gym-license', text: 'Prêter mon nom sans investir directement.', result: 'Licence de marque.', effects: { popularity: 4, notoriety: 3 }, resources: { money: Math.round(sharePrice * 0.08), reputation: -2 }, tendencies: { media: 3 } },
      ],
    }
  }

  if (season === 9) {
    return {
      id: 'veteran-decline-interview', year: 24, category: 'Médias', title: 'La question du déclin',
      prompt: `🎤 À ${age} ans, un journaliste affirme que tes meilleures années sont derrière toi. La séquence est diffusée en direct avant un combat important.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-decline-threat', text: 'Promettre une humiliation au prochain adversaire.', result: 'Pression maximale.', effects: { notoriety: 7, confidence: 4, composure: -3 }, resources: { reputation: -4 }, tendencies: { infamy: 3, media: 4, risk: 2 } },
        { id: 'veteran-decline-honest', text: 'Reconnaître le temps qui passe sans renoncer.', result: 'Lucidité respectée.', effects: { composure: 5, resilience: 3, popularity: 3 }, resources: { reputation: 8 }, tendencies: { professionalism: 4 } },
        { id: 'veteran-decline-silent', text: 'Refuser de répondre avant le combat.', result: 'Silence maintenu.', effects: { discipline: 3, confidence: 2 }, resources: { reputation: 1 }, tendencies: { discretion: 4 } },
      ],
    }
  }

  if (season === 10) {
    return {
      id: 'veteran-coach-license', year: 25, category: 'Personnel', title: 'Passer la licence de coach',
      prompt: `📚 La fédération propose une formation adaptée aux athlètes expérimentés. Elle prend plusieurs semaines, mais permettrait de préparer officiellement la génération suivante.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-license-complete', text: 'Suivre toute la formation dès cette année.', result: 'Licence préparée.', effects: { fightIq: 4, discipline: 3, popularity: 2 }, resources: { money: -6500, fatigue: 6, reputation: 7 }, tendencies: { professionalism: 5, analysis: 3 }, newPath: `${context.currentPath} · futur coach diplômé` },
        { id: 'veteran-license-assistant', text: 'Commencer comme assistant dans mon club.', result: 'Transmission progressive.', effects: { fightIq: 3, composure: 3 }, resources: { fatigue: 4, reputation: 5 }, tendencies: { familyFirst: 2, professionalism: 3 }, newPath: `${context.currentPath} · mentor du club` },
        { id: 'veteran-license-later', text: 'Reporter pour rester entièrement combattant.', result: 'Carrière prolongée.', effects: { confidence: 3, technique: 2 }, resources: { family: -2 }, tendencies: { specialization: 3 } },
      ],
    }
  }

  if (season === 11) {
    const clubPrice = wealth.major
    return {
      id: 'veteran-club-buyout', year: 26, category: 'Finances', title: 'Racheter un club',
      prompt: `🏟️ Le propriétaire d’un club historique souhaite vendre pour ${Math.round(clubPrice).toLocaleString('fr-FR')} €. Le lieu a une vraie identité, mais exige des travaux et une gestion quotidienne.`,
      timeCost: 4,
      choices: [
        { id: 'veteran-club-buy', text: 'Racheter le club et y installer mon équipe.', result: 'Club acquis.', effects: { notoriety: 7, confidence: 4, discipline: 2 }, resources: { money: -clubPrice, reputation: 10, family: 4 }, tendencies: { professionalism: 4, risk: 3 }, newPath: 'Combattant et propriétaire de club' },
        { id: 'veteran-club-partners', text: 'Former un groupe d’investisseurs pour partager le risque.', result: 'Rachat collectif.', effects: { fightIq: 4, composure: 2 }, resources: { money: -Math.round(clubPrice * 0.35), reputation: 6 }, tendencies: { analysis: 5, professionalism: 3 }, newPath: 'Associé d’une académie' },
        { id: 'veteran-club-refuse', text: 'Refuser et conserver des liquidités pour l’après-carrière.', result: 'Capital préservé.', effects: { discipline: 3, composure: 3 }, resources: { reputation: -1 }, tendencies: { analysis: 3, discretion: 2 } },
      ],
    }
  }

  const finalPurse = Math.round(veteranPurseBase(context) * Math.max(0.3, winRate) * 0.55 / 500) * 500
  const finalCurrency = getOrganizationCurrency(context.careerLevel.title, getCountryContinent(context.background.country.id))
  return {
    id: 'veteran-last-contracts', year: 27, category: 'Personnel', title: 'Les derniers grands contrats',
    prompt: `⏳ À ${age} ans, trois routes restent ouvertes : un dernier combat à ${formatInternationalMoney(finalPurse, finalCurrency)}, une tournée d’exhibition ou un passage immédiat vers la direction sportive.`,
    timeCost: 4,
    choices: [
      { id: 'veteran-last-title-run', text: 'Tenter une dernière campagne sportive complète.', result: 'Dernière campagne.', effects: { confidence: 5, resilience: 3, athleticism: -3 }, resources: { money: finalPurse, health: -6, fatigue: 8 }, tendencies: { toughness: 4, risk: 4 }, newPath: 'Dernière campagne sportive', moneyCurrency: finalCurrency },
      { id: 'veteran-exhibition-tour', text: 'Choisir une tournée d’exhibition mieux contrôlée.', result: 'Tournée annoncée.', effects: { popularity: 6, notoriety: 4, composure: 2 }, resources: { money: Math.round(finalPurse * 1.6), health: -2, reputation: 4 }, tendencies: { media: 4, professionalism: 2 }, newPath: 'Tournée internationale d’exhibition', moneyCurrency: finalCurrency },
      { id: 'veteran-sporting-director', text: 'Préparer la direction sportive de mon club.', result: 'Transmission engagée.', effects: { fightIq: 5, discipline: 4, confidence: 2 }, resources: { money: -8000, reputation: 10, family: 5 }, tendencies: { professionalism: 6, familyFirst: 3 }, newPath: 'Futur directeur sportif' },
    ],
  }
}

export const PHYSICAL_DECLINE_START_AGE = 37

export function getPhysicalDeclineForAge(age: number): number {
  if (age < PHYSICAL_DECLINE_START_AGE) return 0
  if (age < 40) return -1
  if (age < 43) return -2
  return -3
}

function veteranCamp(season: number, context: VeteranArcContext): CareerEvent {
  const age = 30 + season
  const decline = getPhysicalDeclineForAge(age)
  const declineHasStarted = age >= PHYSICAL_DECLINE_START_AGE
  return {
    id: `veteran-camp-${season}`,
    year: 15 + season,
    category: 'Santé',
    title: declineHasStarted ? `Préparation adaptée · ${age} ans` : `Camp de performance · ${age} ans`,
    prompt: declineHasStarted
      ? `🏋️ À partir de 37 ans, le staff surveille davantage la récupération. Ton expérience compense encore beaucoup, mais le déclin physique devient progressivement perceptible.`
      : `🏋️ Ton corps reste dans ses meilleures années. Le staff cherche surtout à prolonger ce pic de performance sans accumuler de fatigue inutile.`,
    timeCost: 4,
    choices: [
      { id: `veteran-camp-${season}-intense`, text: 'Maintenir le volume des meilleures années.', result: 'Volume maintenu.', effects: { athleticism: decline + 2, technique: 2, resilience: 2 }, resources: { money: -4500, fatigue: 17 + season, health: -4 - Math.floor(season / 3) }, tendencies: { toughness: 3, risk: 3 }, fightPreparation: 7 },
      { id: `veteran-camp-${season}-science`, text: 'Individualiser chaque séance avec le staff médical.', result: 'Charge individualisée.', effects: { athleticism: decline, fightIq: 3, defense: 2, discipline: 2 }, resources: { money: -8500, fatigue: 8, health: 3 }, tendencies: { professionalism: 4, analysis: 3 }, fightPreparation: 8 },
      { id: `veteran-camp-${season}-recovery`, text: 'Réduire fortement le volume pour arriver frais.', result: 'Fraîcheur prioritaire.', effects: { athleticism: Math.min(0, decline + 1), composure: 3, technique: -1 }, resources: { money: -6000, fatigue: -12, health: 8 }, tendencies: { professionalism: 3 }, fightPreparation: 5 },
    ],
  }
}

export const VETERAN_FIGHT_START_AGE = 41

export function isVeteranFightAge(age: number): boolean {
  return age >= VETERAN_FIGHT_START_AGE
}

function veteranFight(season: number, context: VeteranArcContext, seasonTarget = true): CareerEvent {
  const age = 30 + season
  const isVeteranBout = isVeteranFightAge(age)
  const fightPrefix = isVeteranBout ? 'veteran-fight' : 'prime-fight-late'
  const opponent = randomItem(veteranOpponents)
  const rating = getStylePerformanceRating(context.traits, context.style.id)
  const winRate = getWinRate(context.record)
  const level = context.careerLevel.title
  const payoutCurrency = getOrganizationCurrency(level, getCountryContinent(context.background.country.id))
  const professional = context.isProfessional
  const veteranYears = Math.max(0, age - 40)
  const declineMultiplier = Math.max(0.32, 1 - veteranYears * 0.055)
  const performanceMultiplier = winRate >= 0.7 ? 1.25 : winRate >= 0.5 ? 0.85 : 0.5
  const purse = professional ? Math.round(veteranPurseBase(context) * declineMultiplier * performanceMultiplier * (seasonTarget ? 1 : 0.35) / 500) * 500 : 0
  const opponentRating = Math.min(92, 70 + season * 1.3 + Math.max(0, rating - 75) * 0.2)
  const grappling = ['mma', 'bjj', 'wrestling', 'judo'].includes(context.style.id)
  const major = seasonTarget && /ceinture|mondial|monde|apex|jeux|grand slam|masters/i.test(level)
  const focusAggressive: TraitKey[] = grappling ? ['grappling', 'technique', 'confidence'] : ['athleticism', 'technique', 'confidence']

  return {
    id: `${fightPrefix}-${season}`,
    year: 15 + season,
    category: 'Sport',
    title: major
      ? `${level} · ${isVeteranBout ? 'combat de vétéran' : 'combat principal'}`
      : `Saison sportive · ${age} ans`,
    prompt: isVeteranBout
      ? major
        ? `🥊 Dans le moment décisif, ${opponent} tente d’accélérer sur ta fatigue. Ton expérience te permet encore de choisir où le combat va se décider.`
        : `🥊 ${opponent}, plus jeune et très actif, veut construire sa réputation sur ton nom. Ton expérience reste supérieure, mais chaque échange coûte davantage qu’autrefois.`
      : major
        ? `🥊 ${opponent} dispute avec toi un combat majeur au sommet de votre circuit. Chaque décision peut faire basculer l’affiche.`
        : `🥊 ${opponent} représente un nouveau défi dans tes meilleures années. Ta préparation et ta maîtrise doivent confirmer ta place dans la hiérarchie.`,
    timeCost: 4,
    choices: [
      { id: `${fightPrefix}-${season}-finish`, text: grappling ? 'Forcer la finition au sol avant que le rythme ne tombe.' : 'Chercher la finition avant que le rythme ne tombe.', result: 'Finition recherchée.', resources: { money: purse, fatigue: 21 + season, health: -5 - Math.floor(season / 3) }, tendencies: { risk: 4, toughness: 3 }, winEffects: grappling ? { grappling: 2, notoriety: 7, confidence: 3 } : { athleticism: 2, notoriety: 7, confidence: 3 }, winResources: { reputation: 7 }, lossEffects: { confidence: -3, athleticism: -1 }, lossResources: { health: -6 }, winResult: grappling ? 'finition au sol !' : 'fin spectaculaire !', lossResult: isVeteranBout ? 'le corps ne suit plus.' : 'attaque contrée.', fight: { opponent: `${opponent} · ${level}`, opponentRating: opponentRating + 2, focus: focusAggressive, volatility: 0.1 }, moneyCurrency: professional ? payoutCurrency : undefined },
      { id: `${fightPrefix}-${season}-experience`, text: 'Casser son rythme et gagner chaque détail tactique.', result: 'Expérience imposée.', resources: { money: purse, fatigue: 15 + season, health: -3 }, tendencies: { analysis: 3, professionalism: 3 }, winEffects: { fightIq: 2, composure: 2, notoriety: 4 }, winResources: { reputation: 5 }, lossEffects: { athleticism: -1 }, winResult: 'leçon tactique !', lossResult: 'rythme subi.', fight: { opponent: `${opponent} · ${level}`, opponentRating, focus: ['fightIq', 'composure', 'defense'], volatility: 0.04 }, moneyCurrency: professional ? payoutCurrency : undefined },
      { id: `${fightPrefix}-${season}-safe`, text: 'Réduire les risques et protéger ma santé.', result: 'Combat contrôlé.', resources: { money: purse, fatigue: 10 + season, health: -1 }, tendencies: { professionalism: 4, analysis: 2 }, winEffects: { defense: 2, discipline: 2, notoriety: 2 }, winResult: 'victoire maîtrisée.', lossResult: 'décision serrée perdue.', fight: { opponent: `${opponent} · ${level}`, opponentRating: opponentRating - 1, focus: ['defense', 'discipline', 'fightIq'], volatility: 0.03 }, moneyCurrency: professional ? payoutCurrency : undefined },
    ],
  }
}

function retirementDecision(context: VeteranArcContext): CareerEvent {
  return {
    id: 'veteran-retirement-decision',
    year: 28,
    category: 'Personnel',
    title: 'Le moment de raccrocher',
    prompt: '🥊 À 43 ans, le corps récupère moins vite et chaque camp laisse une trace. Ton entourage attend une décision claire sur la manière de refermer ta carrière.',
    timeCost: 1,
    choices: [
      { id: 'retirement-at-the-top', text: 'Annoncer ma retraite immédiatement, sans combat de trop.', result: 'Départ maîtrisé.', effects: { composure: 5, discipline: 3, popularity: 2 }, resources: { health: 7, fatigue: -15, reputation: 8 }, tendencies: { professionalism: 5 }, newPath: 'Retraité au bon moment' },
      { id: 'retirement-farewell', text: 'Organiser une dernière cérémonie devant le public.', result: 'Adieux publics.', effects: { popularity: 6, notoriety: 3, confidence: 2 }, resources: { money: 12000, fatigue: 4, reputation: 6 }, tendencies: { media: 4 }, newPath: 'Retraité après une tournée d’adieux' },
      { id: 'retirement-home', text: 'Quitter discrètement la compétition et rentrer auprès des miens.', result: 'Page tournée.', effects: { composure: 4, resilience: 2 }, resources: { family: 10, morale: 7, fatigue: -12 }, tendencies: { familyFirst: 5, discretion: 4 }, newPath: 'Retraité loin des projecteurs' },
    ],
  }
}

function reconversionDecision(context: VeteranArcContext): CareerEvent {
  const score = context.legacyScoreOverride ?? calculateLegacyScore({
    traits: context.traits,
    record: context.record,
    styleId: context.style.id,
    styleName: context.style.shortName,
    careerLevelProgress: context.careerLevelProgress ?? 0,
    honoursCount: context.honoursCount ?? 0,
    internationalWins: context.internationalWins ?? 0,
    isProfessional: context.isProfessional,
    destinyTier: context.destinyTier,
  })

  const choices: CareerChoice[] = score >= 97
    ? [
        { id: 'legacy-federation-president', text: 'Accepter la présidence de la fédération.', result: 'Président fédéral.', effects: { notoriety: 5, composure: 3 }, resources: { money: 85000, reputation: 12 }, tendencies: { professionalism: 4 }, newPath: `Président de la fédération de ${context.style.shortName}` },
        { id: 'legacy-world-academy', text: 'Créer un réseau international d’académies.', result: 'Académie mondiale.', effects: { fightIq: 4, popularity: 4 }, resources: { money: -180000, reputation: 10 }, tendencies: { risk: 3, professionalism: 4 }, newPath: `Fondateur d’académies de ${context.style.shortName}` },
        { id: 'legacy-global-ambassador', text: 'Devenir ambassadeur mondial de la discipline.', result: 'Ambassadeur mondial.', effects: { popularity: 6, notoriety: 4 }, resources: { money: 140000, reputation: 8 }, tendencies: { media: 5 }, newPath: `Ambassadeur mondial du ${context.style.shortName}` },
      ]
    : score >= 90
      ? [
          { id: 'legacy-elite-coach', text: 'Diriger une équipe de champions internationaux.', result: 'Coach d’élite.', effects: { fightIq: 5, discipline: 3 }, resources: { money: 55000, reputation: 10 }, tendencies: { professionalism: 5 }, newPath: `Coach international de ${context.style.shortName}` },
          { id: 'legacy-sporting-director', text: 'Devenir directeur sportif d’une grande organisation.', result: 'Direction sportive.', effects: { composure: 4, notoriety: 3 }, resources: { money: 80000, reputation: 8 }, tendencies: { analysis: 4 }, newPath: 'Directeur sportif international' },
          { id: 'legacy-prime-commentator', text: 'Rejoindre la télévision comme consultant vedette.', result: 'Consultant vedette.', effects: { popularity: 5, confidence: 3 }, resources: { money: 65000, reputation: 6 }, tendencies: { media: 5 }, newPath: 'Consultant sportif vedette' },
        ]
      : score >= 85
        ? [
            { id: 'legacy-commentator', text: 'Devenir commentateur des grandes soirées.', result: 'Voix du circuit.', effects: { popularity: 4, composure: 2 }, resources: { money: 38000, reputation: 6 }, tendencies: { media: 4 }, newPath: 'Commentateur sportif' },
            { id: 'legacy-head-coach', text: 'Prendre la tête d’un club reconnu.', result: 'Coach principal.', effects: { fightIq: 4, discipline: 3 }, resources: { money: 28000, reputation: 7 }, tendencies: { professionalism: 4 }, newPath: `Coach principal de ${context.style.shortName}` },
            { id: 'legacy-gym-owner', text: 'Investir dans ma propre salle.', result: 'Salle ouverte.', effects: { confidence: 3, notoriety: 2 }, resources: { money: -75000, reputation: 5 }, tendencies: { risk: 3 }, newPath: 'Propriétaire de salle' },
          ]
        : score >= 72
          ? [
              { id: 'legacy-club-coach', text: 'Former les jeunes de mon premier club.', result: 'Transmission locale.', effects: { fightIq: 3, composure: 3 }, resources: { money: 18000, reputation: 6 }, tendencies: { familyFirst: 3 }, newPath: `Entraîneur de club en ${context.style.shortName}` },
              { id: 'legacy-regional-analyst', text: 'Commenter les compétitions régionales.', result: 'Consultant régional.', effects: { popularity: 3, confidence: 2 }, resources: { money: 16000, reputation: 3 }, tendencies: { media: 3 }, newPath: 'Consultant sportif régional' },
              { id: 'legacy-small-business', text: 'Utiliser mes économies pour lancer une activité.', result: 'Nouvelle activité.', effects: { discipline: 2, resilience: 2 }, resources: { money: -25000, family: 4 }, tendencies: { risk: 2 }, newPath: 'Entrepreneur après-carrière' },
            ]
          : [
              { id: 'legacy-assistant-coach', text: 'Passer mes diplômes et devenir assistant coach.', result: 'Nouveau départ.', effects: { fightIq: 3, discipline: 3 }, resources: { money: -3500, reputation: 3 }, tendencies: { professionalism: 4 }, newPath: `Assistant coach de ${context.style.shortName}` },
              { id: 'legacy-regular-job', text: 'Reprendre un métier stable hors du sport.', result: 'Vie reconstruite.', effects: { composure: 3, resilience: 3 }, resources: { family: 6, morale: 4 }, tendencies: { familyFirst: 4 }, newPath: 'Reconversion professionnelle hors du sport' },
              { id: 'legacy-community-gym', text: 'Aider bénévolement un petit club de quartier.', result: 'Club soutenu.', effects: { popularity: 2, composure: 2 }, resources: { money: -2000, reputation: 5 }, tendencies: { familyFirst: 3 }, newPath: 'Éducateur sportif bénévole' },
            ]

  return {
    id: 'veteran-reconversion-decision',
    year: 28,
    category: 'Personnel',
    title: 'Une nouvelle vie commence',
    prompt: score >= 97
      ? '🏛️ Ton empreinte dépasse les résultats. Les plus hautes institutions du sport veulent désormais s’appuyer sur ton nom et ton expérience.'
      : score >= 90
        ? '🎓 Ton prestige ouvre des postes majeurs. Il faut choisir comment transmettre ce que la compétition t’a appris.'
        : score >= 85
          ? '🎙️ Ton nom reste suffisamment fort pour ouvrir les portes des médias, des clubs et de l’entrepreneuriat sportif.'
          : score >= 72
            ? '🔄 Ta carrière t’a construit un réseau solide. Plusieurs reconversions réalistes permettent de rester dans le milieu.'
            : '🧭 La célébrité ne garantit pas l’avenir. Il faut reconstruire une stabilité avec ton expérience et les moyens encore disponibles.',
    timeCost: 1,
    choices,
  }
}

export function buildVeteranCareerArc(context: VeteranArcContext): CareerEvent[] {
  const events: CareerEvent[] = []
  const excludedNarrativeKeys = context.excludedNarrativeKeys ?? []
  const narrativeMemory = new Set(excludedNarrativeKeys)
  const specialCampSeason = Math.floor(random() * 13)
  const narrativeSeasons = new Set([0, 1, 2, 4, 6, 8, 10, 11, 12])
  for (let season = 0; season < 13; season += 1) {
    const age = 30 + season
    const fightPrefix = isVeteranFightAge(age) ? 'veteran-fight' : 'prime-fight-late'
    const reigningChampion = isReigningChampion(context.careerLevel.id, context.honours)
    const fightCount = getAnnualFightCount(context.style.id, 'veteran', {
      age,
      highLevel: isHighLevelFightSchedule(context.careerLevel.id, context.honours),
      reigningChampion,
    })
    const fights = Array.from({ length: fightCount }, (_, fightIndex) => {
      const seasonTarget = fightIndex === fightCount - 1
      const fight = diversifyFightEvent(
        veteranFight(season, context, seasonTarget),
        context.style.id,
        season * fightCount + fightIndex,
        seasonTarget,
      )
      const fightNumber = fightIndex + 1
      const scheduledFight = {
        ...fight,
        id: `${fightPrefix}-${season}-${fightNumber}`,
        eventType: 'fight' as const,
        competitionName: fight.competitionName ?? fight.title,
        title: `${fight.title} · ${getFightMonth(fightIndex, fightCount)}`,
        timeCost: getFightTimeCost(fightCount, 'veteran'),
        choices: fight.choices.map((choice) => ({ ...choice, id: `${choice.id}-${fightNumber}` })),
      }
      return expandMajorFightRounds(scheduledFight, context.style.id, context.isProfessional)
    }).flat()
    if (narrativeSeasons.has(season)) events.push(lifestyleEvent(season, context))
    if (season === specialCampSeason) events.push(diversifyCampEvent(veteranCamp(season, context), 12 + season))
    events.push(...addBreathersBeforeFightGroups(fights, context.style.id, 'veteran', 15 + season, season * 8, {
      money: context.money,
      notoriety: Math.max(context.sportingNotoriety, context.mediaNotoriety),
      isProfessional: context.isProfessional,
      isChampion: reigningChampion,
    }, narrativeMemory))
  }
  events.push(retirementDecision(context), reconversionDecision(context))
  return dedupeCareerEvents(events, excludedNarrativeKeys)
}
