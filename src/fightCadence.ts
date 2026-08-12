import type { CareerCategory, CareerChoice, CareerEvent, ResourceEffects } from './careerData'
import type { TraitKey } from './gameData'
import { getDisciplineRoundPlan } from './fightRoundPlans'
import { canOfferInvestment, canOfferLuxury, getWealthBudgets } from './wealthProgression'

export type CareerPhase = 'adult' | 'prime' | 'veteran'

export interface FightCadenceContext {
  age?: number
  highLevel?: boolean
  reigningChampion?: boolean
}

const annualFightCadence: Record<string, Record<CareerPhase, number>> = {
  mma: { adult: 3, prime: 2, veteran: 1 },
  boxing: { adult: 5, prime: 4, veteran: 2 },
  'muay-thai': { adult: 7, prime: 6, veteran: 3 },
  kickboxing: { adult: 5, prime: 5, veteran: 2 },
  bjj: { adult: 5, prime: 5, veteran: 2 },
  wrestling: { adult: 4, prime: 4, veteran: 2 },
  judo: { adult: 4, prime: 4, veteran: 2 },
  taekwondo: { adult: 4, prime: 4, veteran: 2 },
}

const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

export function isHighLevelFightSchedule(careerLevelId?: string, honours: Array<{ title: string }> = []): boolean {
  const level = careerLevelId?.toLowerCase() ?? ''
  const highLevelId = /(?:world|private|elite|title|legendary)/.test(level)
  const majorHonour = honours.some((honour) => /ceinture|champion(?:nat)? mondial|world|utc|apex/i.test(honour.title))
  return highLevelId || majorHonour
}

export function isReigningChampion(careerLevelId?: string, honours: Array<{ title: string }> = []): boolean {
  const level = careerLevelId?.toLowerCase() ?? ''
  const championLevel = /(?:private-belt|world-belt|legendary-title|mma-title|mma-legendary|belt-holder|champion)/.test(level)
  const championHonour = honours.some((honour) => /ceinture|champion(?:ne)?(?:nat)?\b|world crown|ultimate titan/i.test(honour.title))
  return championLevel || championHonour
}

export function getAnnualFightCount(styleId: string, phase: CareerPhase, context: FightCadenceContext = {}): number {
  const styleCadence = annualFightCadence[styleId]
  let fightCount = styleCadence?.[phase] ?? (phase === 'veteran' ? 1 : 2)

  if (phase === 'veteran' && context.age !== undefined) {
    const primeFightCount = styleCadence?.prime ?? 2
    const veteranFightCount = styleCadence?.veteran ?? 1
    if (context.age <= 33) fightCount = primeFightCount
    else if (context.age <= 36) fightCount = Math.max(veteranFightCount, primeFightCount - 1)
    else if (context.age <= 39) fightCount = Math.max(veteranFightCount, primeFightCount - 2)
    else if (context.age >= 42) fightCount = 0
    else if (context.age >= 40 && styleId === 'mma') fightCount = context.age % 2 === 1 ? 1 : 0
    else fightCount = Math.max(1, veteranFightCount - 1)
  }

  if (context.reigningChampion) return context.age !== undefined && context.age >= 42 ? 0 : 1

  if (context.highLevel) fightCount -= 1
  return Math.max(phase === 'veteran' ? 0 : 1, fightCount)
}

export function getFightLoadMultiplier(styleId: string): number {
  const fightCount = getAnnualFightCount(styleId, 'adult')
  return Math.max(0.55, Math.min(1, Math.sqrt(2 / Math.max(1, fightCount))))
}

export function getNextFightRoundIndex(events: CareerEvent[], currentIndex: number): number | null {
  const currentRound = events[currentIndex]?.fightSequence
  if (!currentRound || currentRound.round >= currentRound.totalRounds) return null
  const nextEvent = events[currentIndex + 1]
  return nextEvent?.fightSequence?.id === currentRound.id
    && nextEvent.fightSequence.round === currentRound.round + 1
    ? currentIndex + 1
    : null
}

export function getFightSafeInsertionIndex(events: CareerEvent[], insertionIndex: number): number {
  const safeIndex = Math.max(0, Math.min(insertionIndex, events.length))
  const previousSequenceId = events[safeIndex - 1]?.fightSequence?.id
  const nextSequenceId = events[safeIndex]?.fightSequence?.id
  if (!previousSequenceId || previousSequenceId !== nextSequenceId) return safeIndex

  let indexAfterFight = safeIndex
  while (events[indexAfterFight]?.fightSequence?.id === previousSequenceId) indexAfterFight += 1
  return indexAfterFight
}

export function getFightMonth(fightIndex: number, fightCount: number): string {
  if (fightCount <= 1) return 'automne'
  const monthIndex = Math.round(2 + fightIndex * (8 / (fightCount - 1)))
  return monthNames[Math.min(monthIndex, monthNames.length - 1)]
}

export function getFightTimeCost(fightCount: number, phase: CareerPhase): number {
  if (phase === 'veteran') return Math.max(1, Math.floor(4 / Math.max(1, fightCount)))
  if (fightCount >= 4) return 1
  if (fightCount === 3) return 2
  return 3
}

const interFightSituations: Array<{
  category: CareerCategory
  title: string
  prompt: string
  phases?: CareerPhase[]
  styles?: string[]
  choices: Omit<CareerChoice, 'id'>[]
}> = [
  {
    category: 'Médias', title: 'Les micros après le combat',
    prompt: 'La presse veut déjà une réaction sur ta prochaine affiche. Une phrase forte peut accélérer ta notoriété, mais elle peut aussi créer une pression inutile.',
    choices: [
      { text: 'Promettre un combat spectaculaire.', result: 'La tension monte.', effects: { confidence: 2, notoriety: 2 }, resources: { morale: 1, reputation: 2 }, tendencies: { media: 2, risk: 1 } },
      { text: 'Rester respectueux et remercier le public.', result: 'Image maîtrisée.', effects: { composure: 2, discipline: 1 }, resources: { reputation: 3, family: 1 }, tendencies: { professionalism: 2, discretion: 1 } },
      { text: 'Parler uniquement du travail à effectuer.', result: 'Cap maintenu.', effects: { fightIq: 2, discipline: 2 }, resources: { fatigue: -3 }, tendencies: { workEthic: 2, analysis: 1 } },
    ],
  },
  {
    category: 'Personnel', title: 'Une soirée avec les proches',
    prompt: 'Ton entourage te rappelle que la carrière ne peut pas occuper chaque journée. Tu dois choisir comment utiliser cette courte période sans combat.',
    choices: [
      { text: 'Couper complètement et profiter des proches.', result: 'Liens renforcés.', effects: { composure: 2 }, resources: { family: 6, morale: 5, fatigue: -6 }, tendencies: { familyFirst: 3 } },
      { text: 'Partager le repas puis revoir le dernier combat.', result: 'Équilibre trouvé.', effects: { fightIq: 2, resilience: 1 }, resources: { family: 3, fatigue: -2 }, tendencies: { analysis: 2, familyFirst: 1 } },
      { text: 'Décliner pour reprendre immédiatement le travail.', result: 'Priorité sportive.', effects: { discipline: 3, technique: 1 }, resources: { family: -3, fatigue: 3 }, tendencies: { workEthic: 3, specialization: 1 } },
    ],
  },
  {
    category: 'Santé', title: 'Le corps envoie un signal',
    prompt: 'Quelques douleurs persistent après la dernière opposition. Rien n’impose un arrêt, mais la manière de récupérer pèsera sur la prochaine préparation.',
    choices: [
      { text: 'Consacrer plusieurs jours à la récupération.', result: 'Corps reposé.', effects: { athleticism: 1 }, resources: { health: 5, fatigue: -9, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Reprendre doucement avec un travail technique.', result: 'Reprise contrôlée.', effects: { technique: 2, defense: 1 }, resources: { health: 2, fatigue: -4 }, tendencies: { analysis: 1, professionalism: 1 } },
      { text: 'Ignorer les gênes et conserver le rythme.', result: 'Rythme conservé.', effects: { resilience: 2, discipline: 1 }, resources: { health: -3, fatigue: 4 }, tendencies: { toughness: 2, risk: 1 } },
    ],
  },
  {
    category: 'Sport', title: 'La vidéo révèle une faille',
    prompt: 'Le staff a isolé une faiblesse récurrente dans ton dernier combat. La corriger demande de modifier une partie de tes automatismes.',
    choices: [
      { text: 'Reconstruire le geste depuis les fondamentaux.', result: 'Base corrigée.', effects: { technique: 3, discipline: 1 }, resources: { fatigue: 3 }, tendencies: { workEthic: 2, specialization: 1 } },
      { text: 'Préparer une réponse tactique spécifique.', result: 'Solution trouvée.', effects: { fightIq: 3, defense: 1 }, resources: { fatigue: 2 }, tendencies: { analysis: 3 } },
      { text: 'Conserver ton identité et renforcer ton point fort.', result: 'Identité assumée.', effects: { confidence: 2, athleticism: 1 }, resources: { fatigue: 3 }, tendencies: { specialization: 2, risk: 1 } },
    ],
  },
  {
    category: 'Médias', title: 'Une invitation publique',
    prompt: 'Une émission locale te propose une courte apparition. Elle ne change pas ton niveau sportif, mais peut modifier la manière dont le public te perçoit.',
    choices: [
      { text: 'Accepter et montrer une personnalité naturelle.', result: 'Public conquis.', effects: { confidence: 2, notoriety: 2 }, resources: { reputation: 3, morale: 2 }, tendencies: { media: 2 } },
      { text: 'Accepter avec un discours très préparé.', result: 'Message précis.', effects: { composure: 2, fightIq: 1 }, resources: { reputation: 2 }, tendencies: { professionalism: 2, analysis: 1 } },
      { text: 'Refuser pour protéger ta préparation.', result: 'Calme préservé.', effects: { discipline: 2 }, resources: { fatigue: -3, morale: 1 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    category: 'Sport', title: 'Un partenaire inhabituel',
    prompt: 'Un combattant au profil très différent passe quelques jours dans la salle. Travailler avec lui peut élargir ton jeu ou perturber tes repères.',
    choices: [
      { text: 'Multiplier les échanges pour comprendre son style.', result: 'Nouveaux repères.', effects: { fightIq: 2, technique: 2 }, resources: { fatigue: 4 }, tendencies: { versatility: 2, analysis: 1 } },
      { text: 'Tester uniquement les situations utiles.', result: 'Travail ciblé.', effects: { technique: 2, defense: 1 }, resources: { fatigue: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Rester avec tes partenaires habituels.', result: 'Routine solide.', effects: { discipline: 2, confidence: 1 }, resources: { fatigue: 1 }, tendencies: { specialization: 2 } },
    ],
  },
  {
    category: 'Médias', title: 'Une photo avec un jeune fan',
    prompt: 'À la sortie de la salle, un jeune supporter attend depuis longtemps avec un gant à faire signer. Ton équipe te rappelle que la journée est déjà chargée.',
    choices: [
      { text: 'Prendre quelques minutes et discuter avec lui.', result: 'Souvenir inoubliable.', effects: { composure: 1, notoriety: 1 }, resources: { reputation: 4, morale: 3, fatigue: 1 }, tendencies: { media: 1, professionalism: 1 } },
      { text: 'Signer rapidement avant de repartir.', result: 'Geste apprécié.', effects: { discipline: 1 }, resources: { reputation: 2 }, tendencies: { professionalism: 1 } },
      { text: 'Demander au staff de lui offrir une place au prochain combat.', result: 'Lien renforcé.', effects: { confidence: 1, notoriety: 2 }, resources: { money: -80, reputation: 5, morale: 2 }, tendencies: { media: 2 } },
    ],
  },
  {
    category: 'Personnel', title: 'Un anniversaire manqué',
    prompt: 'Une date importante pour ta famille tombe pendant une semaine de préparation. Personne ne veut te détourner du sport, mais ton absence commence à peser.',
    choices: [
      { text: 'Libérer la soirée et rejoindre tes proches.', result: 'Présence remarquée.', effects: { composure: 2 }, resources: { family: 7, morale: 4, fatigue: -2 }, tendencies: { familyFirst: 3 } },
      { text: 'Organiser un appel après l’entraînement.', result: 'Effort compris.', effects: { discipline: 1 }, resources: { family: 3, morale: 1 }, tendencies: { familyFirst: 1, professionalism: 1 } },
      { text: 'Rester totalement concentré sur la préparation.', result: 'Distance installée.', effects: { discipline: 3, technique: 1 }, resources: { family: -5, morale: -2 }, tendencies: { specialization: 2, workEthic: 1 } },
    ],
  },
  {
    category: 'Finances', title: 'Le premier vrai budget',
    prompt: 'Les revenus progressent, mais les déplacements, le staff et les impôts absorbent une part importante de chaque bourse. Il faut commencer à structurer ton argent.',
    phases: ['adult', 'prime'],
    choices: [
      { text: 'Mettre une part de côté sans frais supplémentaires.', result: 'Réserve constituée.', effects: { discipline: 2 }, resources: { morale: 1 }, tendencies: { professionalism: 2 } },
      { text: 'Payer un comptable spécialisé dans le sport.', result: 'Comptes sécurisés.', effects: { fightIq: 1, composure: 2 }, resources: { money: -600, reputation: 1 }, tendencies: { analysis: 2, professionalism: 2 } },
      { text: 'Profiter immédiatement de cette nouvelle liberté.', result: 'Plaisir immédiat.', effects: { confidence: 2 }, resources: { money: -900, morale: 5 }, tendencies: { risk: 2 } },
    ],
  },
  {
    category: 'Médias', title: 'Une séquence devient virale',
    prompt: 'Un extrait de ton dernier combat circule massivement. Les internautes discutent autant de ton attitude que de ta performance.',
    choices: [
      { text: 'Publier une analyse technique de la séquence.', result: 'Crédibilité renforcée.', effects: { fightIq: 2, notoriety: 2 }, resources: { reputation: 3 }, tendencies: { analysis: 2, media: 1 } },
      { text: 'Répondre avec humour aux commentaires.', result: 'Capital sympathie.', effects: { confidence: 2, notoriety: 2 }, resources: { morale: 2, reputation: 2 }, tendencies: { media: 2 } },
      { text: 'Ne rien publier et laisser les images parler.', result: 'Mystère entretenu.', effects: { composure: 2, notoriety: 1 }, resources: { reputation: 1 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    category: 'Sport', title: 'Le sparring dérape',
    prompt: 'Un partenaire transforme une séance contrôlée en affrontement personnel. Répondre à son intensité peut rassurer la salle, mais aussi compromettre la suite.',
    choices: [
      { text: 'Ralentir et rappeler clairement le cadre.', result: 'Séance maîtrisée.', effects: { composure: 3, defense: 1 }, resources: { health: 2, fatigue: -2 }, tendencies: { professionalism: 2 } },
      { text: 'Répondre avec fermeté sans chercher à le blesser.', result: 'Respect conservé.', effects: { resilience: 2, technique: 1 }, resources: { fatigue: 3 }, tendencies: { toughness: 1, professionalism: 1 } },
      { text: 'Transformer la séance en guerre.', result: 'Message brutal.', effects: { athleticism: 2, confidence: 2 }, resources: { health: -4, fatigue: 7, morale: 2 }, tendencies: { toughness: 2, risk: 2 } },
    ],
  },
  {
    category: 'Famille', title: 'Les proches veulent voyager',
    prompt: 'Ta famille aimerait assister à ton prochain déplacement. Leur présence peut t’apaiser, mais elle ajoute aussi des responsabilités autour du combat.',
    choices: [
      { text: 'Les inviter et organiser leur venue.', result: 'Clan réuni.', effects: { confidence: 2 }, resources: { money: -700, family: 7, morale: 4 }, tendencies: { familyFirst: 3 } },
      { text: 'Leur proposer de suivre le combat depuis la maison.', result: 'Priorités expliquées.', effects: { composure: 2 }, resources: { family: 2 }, tendencies: { professionalism: 1, familyFirst: 1 } },
      { text: 'Demander à un seul proche de t’accompagner.', result: 'Soutien discret.', effects: { resilience: 1, composure: 1 }, resources: { money: -250, family: 4, morale: 2 }, tendencies: { discretion: 1 } },
    ],
  },
  {
    category: 'Médias', title: 'Le podcast sans filtre',
    prompt: 'Un podcast populaire promet de te laisser parler librement de ton parcours, de tes rivaux et des coulisses de ta discipline.',
    phases: ['adult', 'prime'],
    choices: [
      { text: 'Raconter les difficultés sans attaquer personne.', result: 'Parcours respecté.', effects: { notoriety: 2, composure: 1 }, resources: { reputation: 4 }, tendencies: { media: 2, professionalism: 1 } },
      { text: 'Lancer une pique à un rival mieux classé.', result: 'Rivalité lancée.', effects: { notoriety: 4, confidence: 2 }, resources: { reputation: -2, morale: 1 }, tendencies: { media: 3, risk: 2, infamy: 1 } },
      { text: 'Refuser et garder le contrôle de ta parole.', result: 'Silence assumé.', effects: { discipline: 2, composure: 1 }, resources: { fatigue: -2 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    category: 'Santé', title: 'Le sommeil se dérègle',
    prompt: 'Les voyages, les sollicitations et l’adrénaline rendent les nuits plus courtes. La fatigue n’est pas encore alarmante, mais elle s’installe.',
    choices: [
      { text: 'Couper les écrans et protéger une vraie routine.', result: 'Sommeil retrouvé.', effects: { discipline: 2, composure: 1 }, resources: { fatigue: -8, health: 3, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Adapter seulement les jours les plus chargés.', result: 'Rythme stabilisé.', effects: { resilience: 1 }, resources: { fatigue: -4, health: 1 }, tendencies: { analysis: 1 } },
      { text: 'Continuer ainsi tant que les performances suivent.', result: 'Dette de sommeil.', effects: { confidence: 1 }, resources: { fatigue: 6, health: -2, morale: -1 }, tendencies: { risk: 1, toughness: 1 } },
    ],
  },
  {
    category: 'Finances', title: 'Le club cherche un soutien',
    prompt: 'La salle qui t’a aidé à progresser doit remplacer une partie de son matériel. Le coach ne demande rien directement, mais la situation est claire.',
    choices: [
      { text: 'Participer bénévolement à une journée de travaux.', result: 'Aide concrète.', effects: { resilience: 1, discipline: 1 }, resources: { family: 2, reputation: 3, fatigue: 3 }, tendencies: { workEthic: 2 } },
      { text: 'Financer une partie du nouveau matériel.', result: 'Club renforcé.', effects: { notoriety: 1, confidence: 1 }, resources: { money: -1500, reputation: 6, morale: 3 }, tendencies: { familyFirst: 1, professionalism: 1 } },
      { text: 'Partager l’appel aux dons auprès de tes abonnés.', result: 'Communauté mobilisée.', effects: { notoriety: 2 }, resources: { reputation: 4 }, tendencies: { media: 2 } },
    ],
  },
  {
    category: 'Personnel', title: 'La relation sous pression',
    prompt: 'La personne qui partage ta vie supporte de moins en moins les absences et les changements de programme. Une discussion ne peut plus être repoussée.',
    phases: ['adult', 'prime'],
    choices: [
      { text: 'Bloquer du temps régulier hors du sport.', result: 'Équilibre reconstruit.', effects: { composure: 2 }, resources: { family: 7, morale: 4, fatigue: -2 }, tendencies: { familyFirst: 3 } },
      { text: 'Expliquer que cette période exige des sacrifices.', result: 'Accord fragile.', effects: { discipline: 2 }, resources: { family: 1, morale: -1 }, tendencies: { specialization: 1 } },
      { text: 'Refuser toute concession pendant la saison.', result: 'Rupture de rythme.', effects: { confidence: 1, discipline: 2 }, resources: { family: -8, morale: -5 }, tendencies: { specialization: 2, risk: 1 } },
    ],
  },
  {
    category: 'Médias', title: 'Une conférence sous tension',
    prompt: 'Ton prochain adversaire minimise ton niveau devant les journalistes. La salle attend ta réaction et chaque phrase sera reprise.',
    phases: ['prime', 'veteran'],
    choices: [
      { text: 'Répondre calmement avec des faits.', result: 'Autorité tranquille.', effects: { composure: 3, fightIq: 1 }, resources: { reputation: 3 }, tendencies: { professionalism: 2, analysis: 1 } },
      { text: 'Promettre de lui faire payer ses paroles.', result: 'Affiche électrisée.', effects: { confidence: 3, notoriety: 3 }, resources: { reputation: -1, morale: 2 }, tendencies: { media: 2, toughness: 1, infamy: 1 } },
      { text: 'Quitter la scène sans répondre.', result: 'Tension intacte.', effects: { discipline: 2, composure: 1 }, resources: { fatigue: -1 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    category: 'Sport', title: 'Une porte vers une autre discipline',
    prompt: 'Un spécialiste de passage propose une séance privée pour enrichir un secteur secondaire de ton jeu. Le bénéfice sera progressif, pas immédiat.',
    choices: [
      { text: 'Accepter et sortir de tes habitudes.', result: 'Jeu élargi.', effects: { technique: 2, fightIq: 2 }, resources: { fatigue: 4 }, tendencies: { versatility: 3 } },
      { text: 'Observer la séance et prendre des notes.', result: 'Idées nouvelles.', effects: { fightIq: 3 }, resources: { fatigue: 1 }, tendencies: { analysis: 2, versatility: 1 } },
      { text: 'Décliner pour perfectionner ta spécialité.', result: 'Identité renforcée.', effects: { technique: 2, discipline: 2 }, resources: { fatigue: 2 }, tendencies: { specialization: 3 } },
    ],
  },
  {
    category: 'Famille', title: 'Un proche demande de l’aide',
    prompt: 'Un membre de ta famille traverse une période difficile. Tu peux intervenir directement, offrir du temps ou garder tes ressources pour la carrière.',
    choices: [
      { text: 'L’aider personnellement sans engager d’argent.', result: 'Présence essentielle.', effects: { composure: 1, resilience: 1 }, resources: { family: 6, morale: 2, fatigue: 2 }, tendencies: { familyFirst: 3 } },
      { text: 'Prendre en charge une partie de ses dépenses.', result: 'Soutien décisif.', effects: { confidence: 1 }, resources: { money: -1200, family: 8, morale: 3 }, tendencies: { familyFirst: 3 } },
      { text: 'Expliquer que tu ne peux pas intervenir maintenant.', result: 'Distance comprise.', effects: { discipline: 2 }, resources: { family: -2, morale: -2 }, tendencies: { professionalism: 1, discretion: 1 } },
    ],
  },
  {
    category: 'Personnel', title: 'Le quotidien devient public',
    prompt: 'Des inconnus te reconnaissent désormais dans des moments ordinaires. Cette attention peut nourrir ta confiance ou épuiser ton besoin de tranquillité.',
    phases: ['prime', 'veteran'],
    choices: [
      { text: 'Rester disponible tant que les échanges restent respectueux.', result: 'Proximité appréciée.', effects: { notoriety: 2, confidence: 1 }, resources: { reputation: 4, fatigue: 2 }, tendencies: { media: 2 } },
      { text: 'Fixer des limites claires avec le public.', result: 'Espace protégé.', effects: { composure: 2, discipline: 1 }, resources: { morale: 2, reputation: 1 }, tendencies: { professionalism: 2, discretion: 1 } },
      { text: 'Déléguer toutes les interactions au staff.', result: 'Bulle préservée.', effects: { discipline: 1 }, resources: { fatigue: -3, reputation: -1 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    category: 'Finances', title: 'Une marque veut utiliser ton image',
    prompt: 'Une entreprise propose une campagne courte. Le paiement est intéressant, mais le produit ne correspond pas complètement à ce que tu représentes.',
    phases: ['prime', 'veteran'],
    choices: [
      { text: 'Refuser sans frais pour protéger ton image.', result: 'Valeurs préservées.', effects: { composure: 2 }, resources: { reputation: 4, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Négocier un message plus cohérent.', result: 'Accord maîtrisé.', effects: { fightIq: 1, notoriety: 2 }, resources: { money: 4500, reputation: 2 }, tendencies: { analysis: 2, media: 1 } },
      { text: 'Accepter la campagne telle quelle.', result: 'Chèque encaissé.', effects: { notoriety: 3, confidence: 1 }, resources: { money: 8000, reputation: -3 }, tendencies: { risk: 2, media: 2 } },
    ],
  },
  {
    category: 'Personnel', title: 'Transmettre à la nouvelle génération',
    prompt: 'Un jeune du club te demande de suivre une séance avec toi. Ton expérience peut l’aider, mais ton propre temps devient précieux.',
    phases: ['veteran'],
    choices: [
      { text: 'L’accompagner pendant toute la séance.', result: 'Conseils transmis.', effects: { fightIq: 2, composure: 2 }, resources: { reputation: 4, morale: 4, fatigue: 2 }, tendencies: { familyFirst: 1, professionalism: 2 } },
      { text: 'Lui donner un plan simple à suivre seul.', result: 'Méthode partagée.', effects: { fightIq: 2, discipline: 1 }, resources: { reputation: 2 }, tendencies: { analysis: 2 } },
      { text: 'Le confier à un membre fiable du staff.', result: 'Relais organisé.', effects: { discipline: 2 }, resources: { fatigue: -2, reputation: 1 }, tendencies: { professionalism: 2 } },
    ],
  },
  {
    category: 'Santé', title: 'La récupération demande plus de temps',
    prompt: 'Les traces du dernier combat disparaissent moins vite qu’avant. Le staff propose d’adapter la charge sans remettre en cause la prochaine échéance.',
    phases: ['veteran'],
    choices: [
      { text: 'Alléger franchement la semaine.', result: 'Corps protégé.', effects: { composure: 2 }, resources: { health: 7, fatigue: -10, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Remplacer l’intensité par de la technique.', result: 'Usure limitée.', effects: { technique: 2, fightIq: 1 }, resources: { health: 3, fatigue: -5 }, tendencies: { analysis: 2 } },
      { text: 'Maintenir le programme prévu.', result: 'Charge assumée.', effects: { resilience: 2, discipline: 1 }, resources: { health: -4, fatigue: 5 }, tendencies: { toughness: 2, risk: 1 } },
    ],
  },
]

interface FreshNarrativeFocus {
  key: string
  category: CareerCategory
  title: string
  prompt: string
  choices: Omit<CareerChoice, 'id'>[]
}

const freshNarrativeFocuses: FreshNarrativeFocus[] = [
  {
    key: 'technical-detail', category: 'Sport', title: 'Un détail change le plan',
    prompt: 'Une séquence vidéo révèle un détail technique que personne dans ton équipe ne travaillait jusque-là.',
    choices: [
      { text: 'Rebâtir une partie du plan autour de ce détail.', result: 'Plan approfondi.', effects: { fightIq: 3, technique: 2 }, resources: { fatigue: 2 }, tendencies: { analysis: 3 } },
      { text: 'Tester la correction sans bouleverser les automatismes.', result: 'Ajustement mesuré.', effects: { technique: 2, defense: 2 }, resources: { morale: 1 }, tendencies: { professionalism: 2 } },
      { text: 'Garder le plan actuel et miser sur mes forces.', result: 'Identité préservée.', effects: { confidence: 2, discipline: 1 }, tendencies: { specialization: 2 } },
    ],
  },
  {
    key: 'gym-rivalry', category: 'Sport', title: 'Une rivalité naît au club',
    prompt: 'Un partenaire progresse vite et commence à comparer publiquement vos performances.',
    choices: [
      { text: 'Transformer la rivalité en séances communes exigeantes.', result: 'Émulation positive.', effects: { athleticism: 2, resilience: 2 }, resources: { fatigue: 3, morale: 2 }, tendencies: { workEthic: 3 } },
      { text: 'Lui proposer un défi technique encadré.', result: 'Hiérarchie clarifiée.', effects: { technique: 2, composure: 2 }, resources: { reputation: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Ignorer la comparaison et suivre mon programme.', result: 'Concentration intacte.', effects: { discipline: 3 }, resources: { fatigue: -2 }, tendencies: { discretion: 2 } },
    ],
  },
  {
    key: 'family-balance', category: 'Famille', title: 'Une promesse familiale revient',
    prompt: 'Un proche te rappelle une promesse faite avant que les compétitions occupent toute ta vie.',
    choices: [
      { text: 'Libérer du temps et tenir ma promesse.', result: 'Lien renforcé.', effects: { composure: 2 }, resources: { family: 7, morale: 5, fatigue: -3 }, tendencies: { familyFirst: 3 } },
      { text: 'Inviter mes proches à partager une journée du camp.', result: 'Mondes rapprochés.', effects: { popularity: 1, discipline: 1 }, resources: { family: 4, morale: 3 }, tendencies: { familyFirst: 2, professionalism: 1 } },
      { text: 'Reporter après la prochaine échéance.', result: 'Priorité au sport.', effects: { discipline: 3 }, resources: { family: -4, morale: -1 }, tendencies: { workEthic: 2 } },
    ],
  },
  {
    key: 'recovery-signal', category: 'Santé', title: 'La récupération raconte autre chose',
    prompt: 'Les données du staff sont bonnes, mais tes sensations ne suivent pas exactement les chiffres.',
    choices: [
      { text: 'Écouter mes sensations et alléger deux séances.', result: 'Fraîcheur retrouvée.', effects: { composure: 2 }, resources: { health: 5, fatigue: -8, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Faire contrôler le programme par un spécialiste.', result: 'Charge recalibrée.', effects: { fightIq: 2, discipline: 1 }, resources: { health: 3, fatigue: -4 }, tendencies: { analysis: 3 } },
      { text: 'Maintenir la charge pour tester ma résistance.', result: 'Limites repoussées.', effects: { resilience: 3, athleticism: 1 }, resources: { health: -3, fatigue: 5 }, tendencies: { toughness: 3, risk: 1 } },
    ],
  },
  {
    key: 'fan-expectations', category: 'Médias', title: 'Le public réclame une identité',
    prompt: 'Les supporters commencent à attendre une attitude précise de toi, sur scène comme en dehors.',
    choices: [
      { text: 'Assumer une personnalité plus spectaculaire.', result: 'Image affirmée.', effects: { popularity: 3, confidence: 2, notoriety: 1 }, resources: { reputation: 1 }, tendencies: { media: 3, risk: 1 } },
      { text: 'Montrer les coulisses sans jouer un personnage.', result: 'Proximité sincère.', effects: { popularity: 2, composure: 2 }, resources: { reputation: 4 }, tendencies: { professionalism: 2 } },
      { text: 'Laisser uniquement mes performances parler.', result: 'Mystère entretenu.', effects: { discipline: 2 }, resources: { reputation: 1 }, tendencies: { discretion: 3 } },
    ],
  },
  {
    key: 'staff-disagreement', category: 'Personnel', title: 'Le staff ne parle plus d’une seule voix',
    prompt: 'Deux membres importants de ton équipe défendent des orientations opposées pour la prochaine période.',
    choices: [
      { text: 'Réunir tout le monde et trancher après les avoir écoutés.', result: 'Équipe réalignée.', effects: { fightIq: 2, composure: 3 }, resources: { morale: 3 }, tendencies: { professionalism: 3, analysis: 2 } },
      { text: 'Donner la priorité au spécialiste le plus pertinent.', result: 'Responsabilité déléguée.', effects: { technique: 2, discipline: 1 }, resources: { morale: 1 }, tendencies: { specialization: 2 } },
      { text: 'Construire moi-même une solution hybride.', result: 'Autonomie gagnée.', effects: { fightIq: 3, confidence: 2 }, resources: { fatigue: 2 }, tendencies: { versatility: 3 } },
    ],
  },
  {
    key: 'unexpected-travel', category: 'Personnel', title: 'Un déplacement bouleverse la semaine',
    prompt: 'Un changement de lieu t’oblige à repenser sommeil, alimentation et entraînement en quelques heures.',
    choices: [
      { text: 'Partir tôt et reconstruire une routine sur place.', result: 'Adaptation réussie.', effects: { discipline: 2, composure: 2 }, resources: { money: -250, fatigue: -2 }, tendencies: { professionalism: 3 } },
      { text: 'Voyager léger avec seulement un membre du staff.', result: 'Équipe resserrée.', effects: { confidence: 2, resilience: 1 }, resources: { money: -100, fatigue: 1 }, tendencies: { versatility: 2 } },
      { text: 'Rester et adapter la préparation à distance.', result: 'Repères conservés.', effects: { fightIq: 2 }, resources: { fatigue: -1 }, tendencies: { analysis: 2, discretion: 1 } },
    ],
  },
  {
    key: 'future-study', category: 'Personnel', title: 'Une formation devient accessible',
    prompt: 'Un programme compatible avec ta carrière peut préparer l’après-sport, mais il demande une vraie régularité.',
    choices: [
      { text: 'M’inscrire et réserver deux créneaux chaque semaine.', result: 'Avenir préparé.', effects: { discipline: 3, fightIq: 1 }, resources: { money: -400, fatigue: 2, morale: 3 }, tendencies: { professionalism: 3 } },
      { text: 'Suivre uniquement les modules à distance.', result: 'Rythme flexible.', effects: { fightIq: 2, composure: 1 }, resources: { money: -150, fatigue: 1 }, tendencies: { analysis: 2 } },
      { text: 'Reporter sans fermer la porte.', result: 'Priorité maintenue.', effects: { confidence: 1 }, resources: { morale: 1 }, tendencies: { workEthic: 1 } },
    ],
  },
  {
    key: 'club-community', category: 'Finances', title: 'Le club lance un projet collectif',
    prompt: 'Ton club veut créer un créneau pour les jeunes du quartier et te demande un soutien adapté à tes moyens.',
    choices: [
      { text: 'Financer une partie du matériel et participer au lancement.', result: 'Projet soutenu.', effects: { popularity: 2, notoriety: 1 }, resources: { money: -600, reputation: 6, morale: 4 }, tendencies: { familyFirst: 2, professionalism: 2 } },
      { text: 'Donner du temps plutôt que de l’argent.', result: 'Présence offerte.', effects: { composure: 2, popularity: 1 }, resources: { reputation: 4, fatigue: 2 }, tendencies: { professionalism: 2 } },
      { text: 'Relayer gratuitement le projet auprès de partenaires.', result: 'Réseau mobilisé.', effects: { notoriety: 1, fightIq: 1 }, resources: { reputation: 3 }, tendencies: { media: 1, analysis: 1 } },
    ],
  },
  {
    key: 'private-life', category: 'Personnel', title: 'La vie privée attire les regards',
    prompt: 'Une information personnelle circule et plusieurs médias veulent transformer l’histoire en feuilleton.',
    choices: [
      { text: 'Répondre une fois clairement puis fermer le sujet.', result: 'Limites posées.', effects: { composure: 3, confidence: 1 }, resources: { reputation: 3, family: 2 }, tendencies: { professionalism: 2, discretion: 2 } },
      { text: 'Tourner la situation avec humour sur mes réseaux.', result: 'Pression désamorcée.', effects: { popularity: 3, notoriety: 1 }, resources: { morale: 2 }, tendencies: { media: 3 } },
      { text: 'Ne rien commenter et protéger mes proches.', result: 'Cercle protégé.', effects: { discipline: 2 }, resources: { family: 5, reputation: 1 }, tendencies: { familyFirst: 2, discretion: 3 } },
    ],
  },
  {
    key: 'training-partner', category: 'Sport', title: 'Un partenaire change la dynamique',
    prompt: 'Un nouveau partenaire possède exactement le profil qui te pose problème en compétition.',
    choices: [
      { text: 'Multiplier les séquences difficiles avec lui.', result: 'Faiblesse travaillée.', effects: { defense: 3, resilience: 2 }, resources: { fatigue: 4, health: -1 }, tendencies: { workEthic: 3 } },
      { text: 'Étudier son style avant chaque séance.', result: 'Lecture améliorée.', effects: { fightIq: 3, technique: 1 }, resources: { fatigue: 1 }, tendencies: { analysis: 3 } },
      { text: 'Alterner avec plusieurs profils pour ne pas suradapter mon jeu.', result: 'Palette préservée.', effects: { technique: 2, fightIq: 2 }, resources: { fatigue: 2 }, tendencies: { versatility: 3 } },
    ],
  },
  {
    key: 'local-reputation', category: 'Médias', title: 'La ville commence à te reconnaître',
    prompt: 'Commerçants, associations et supporters locaux te sollicitent désormais presque chaque semaine.',
    choices: [
      { text: 'Choisir une cause locale et m’y engager vraiment.', result: 'Ancrage renforcé.', effects: { popularity: 3, notoriety: 1 }, resources: { reputation: 6, morale: 3 }, tendencies: { professionalism: 2 } },
      { text: 'Organiser une rencontre publique trimestrielle.', result: 'Lien organisé.', effects: { popularity: 2, composure: 1 }, resources: { reputation: 4, fatigue: 1 }, tendencies: { media: 2 } },
      { text: 'Remercier les demandes mais préserver mon temps.', result: 'Agenda protégé.', effects: { discipline: 2 }, resources: { fatigue: -3, reputation: 1 }, tendencies: { discretion: 2 } },
    ],
  },
]

const freshNarrativePressures = [
  { key: 'compressed-calendar', label: 'Calendrier compressé', context: 'Le calendrier vient d’être raccourci et chaque journée compte davantage.' },
  { key: 'conflicting-advice', label: 'Conseils contradictoires', context: 'Ton coach, ton agent et tes proches ne défendent pas la même solution.' },
  { key: 'camera-present', label: 'Sous les caméras', context: 'Une équipe de tournage est présente et rend chaque réaction plus visible.' },
  { key: 'old-promise', label: 'Une vieille promesse', context: 'La situation réveille un engagement pris au tout début de ta carrière.' },
  { key: 'rare-window', label: 'Fenêtre très courte', context: 'L’occasion n’existera plus dans quelques jours.' },
  { key: 'public-rumour', label: 'La rumeur enfle', context: 'Une version incomplète de l’histoire circule déjà auprès du public.' },
  { key: 'new-city', label: 'Nouveaux repères', context: 'Tout se déroule dans une ville où tu ne connais encore personne.' },
  { key: 'coach-absence', label: 'Sans le coach principal', context: 'Ton entraîneur principal est absent et tu dois décider avec le reste du staff.' },
  { key: 'sponsor-watching', label: 'Un partenaire observe', context: 'Un partenaire potentiel suit discrètement ta manière de gérer la situation.' },
  { key: 'teammate-problem', label: 'Le vestiaire est concerné', context: 'Ta décision aura aussi un effet direct sur plusieurs partenaires du club.' },
  { key: 'family-call', label: 'Un appel de la famille', context: 'Un proche intervient au pire moment et ajoute une priorité personnelle.' },
  { key: 'federation-request', label: 'La fédération attend une réponse', context: 'Les responsables sportifs veulent connaître ta position avant la fin de semaine.' },
]

function normalizedNarrativeKey(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function selectFresh<T>(items: T[], startIndex: number, getKey: (item: T) => string, excluded: Set<string>): T | null {
  if (items.length === 0) return null
  for (let offset = 0; offset < items.length; offset += 1) {
    const item = items[(startIndex + offset) % items.length]
    if (!excluded.has(getKey(item))) return item
  }
  return null
}

function createGeneratedNarrative(
  styleId: string,
  phase: CareerPhase,
  year: number,
  sequenceIndex: number,
  excluded: Set<string>,
): CareerEvent {
  const styleSeed = [...styleId].reduce((total, character) => total + character.charCodeAt(0), 0)
  const combinations = freshNarrativeFocuses.flatMap((focus) => freshNarrativePressures.map((pressure) => ({ focus, pressure })))
  const startIndex = Math.abs(styleSeed * 7 + year * 11 + sequenceIndex * 13) % combinations.length
  const selected = selectFresh(combinations, startIndex, ({ focus, pressure }) => `generated:${focus.key}:${pressure.key}`, excluded)
    ?? combinations[startIndex]
  const { focus, pressure } = selected
  const narrativeKey = `generated:${focus.key}:${pressure.key}`
  return {
    id: `${phase}-fresh-${year}-${sequenceIndex}-${focus.key}-${pressure.key}`,
    narrativeKey,
    year,
    eventType: 'narrative',
    category: focus.category,
    title: `${focus.title} · ${pressure.label}`,
    prompt: `${pressure.context} ${focus.prompt}`,
    timeCost: 1,
    choices: focus.choices.map((choice, choiceIndex) => ({
      ...choice,
      id: `${phase}-fresh-${year}-${sequenceIndex}-${focus.key}-${pressure.key}-${choiceIndex + 1}`,
    })),
  }
}

export function createInterFightEvent(
  styleId: string,
  phase: CareerPhase,
  year: number,
  sequenceIndex: number,
  finances?: { money: number; notoriety: number; isProfessional: boolean; isChampion?: boolean },
  excludedNarrativeKeys: Iterable<string> = [],
): CareerEvent {
  const excluded = new Set(excludedNarrativeKeys)
  if (finances?.isChampion) {
    const championActivities = [
      {
        key: 'public-tour',
        title: 'La tournée du champion',
        prompt: '🏆 Entre deux défenses, plusieurs salles de la région veulent organiser une séance de dédicaces et un entraînement public avec leur champion.',
        choices: [
          { text: 'Faire la tournée complète et rencontrer les jeunes.', result: 'Champion proche du public.', effects: { popularity: 4, notoriety: 3, composure: 1 }, resources: { morale: 5, reputation: 5, fatigue: 2 }, tendencies: { professionalism: 2, media: 2 } },
          { text: 'Limiter la tournée à mon premier club.', result: 'Racines honorées.', effects: { discipline: 2, popularity: 2 }, resources: { family: 4, reputation: 4, fatigue: -1 }, tendencies: { familyFirst: 2, discretion: 1 } },
          { text: 'Décliner pour récupérer avant la prochaine défense.', result: 'Récupération prioritaire.', effects: { composure: 2, defense: 1 }, resources: { health: 5, fatigue: -8, morale: 2 }, tendencies: { professionalism: 2 } },
        ],
      },
      {
        key: 'elite-gyms-tour',
        title: 'Le tour des grandes salles',
        prompt: '🥊 Ton équipe propose une série de sparrings contrôlés dans des clubs reconnus. Le but est de rester actif sans défendre la ceinture trop souvent.',
        choices: [
          { text: 'Affronter des partenaires aux styles très variés.', result: 'Palette enrichie.', effects: { fightIq: 3, defense: 2, technique: 1 }, resources: { fatigue: 4, health: -1 }, tendencies: { versatility: 3, analysis: 2 } },
          { text: 'Travailler uniquement avec des spécialistes.', result: 'Détails perfectionnés.', effects: { technique: 3, discipline: 2 }, resources: { fatigue: 2 }, tendencies: { specialization: 3, workEthic: 2 } },
          { text: 'Transformer la tournée en démonstrations publiques.', result: 'Champion spectaculaire.', effects: { popularity: 4, confidence: 2 }, resources: { reputation: 3, morale: 3, fatigue: 3 }, tendencies: { media: 3, risk: 1 } },
        ],
      },
      {
        key: 'higher-league-scouts',
        title: 'Une organisation supérieure observe',
        prompt: '🤝 Des représentants d’une organisation plus prestigieuse assistent à ta saison de champion. Ils veulent discuter de la suite sans précipiter une nouvelle défense.',
        choices: [
          { text: 'Écouter leur projet et préparer une montée progressive.', result: 'Sommet préparé.', effects: { fightIq: 2, composure: 2, notoriety: 2 }, resources: { reputation: 5, fatigue: -2 }, tendencies: { professionalism: 4, analysis: 2 } },
          { text: 'Demander un combat de prestige plutôt qu’un contrat immédiat.', result: 'Affiche prestigieuse visée.', effects: { confidence: 3, popularity: 2 }, resources: { reputation: 3 }, tendencies: { risk: 2, media: 2 } },
          { text: 'Rester loyal à mon organisation actuelle cette saison.', result: 'Loyauté remarquée.', effects: { discipline: 3, composure: 1 }, resources: { reputation: 6, morale: 2 }, tendencies: { professionalism: 3 } },
        ],
      },
      {
        key: 'challenger-scouting',
        title: 'Observer les prétendants',
        prompt: '📊 Ton équipe te propose d’assister au combat entre deux prétendants afin d’étudier celui qui pourrait devenir ton prochain challenger.',
        choices: [
          { text: 'Prendre des notes avec mon entraîneur.', result: 'Lecture approfondie.', effects: { fightIq: 3, composure: 2 }, resources: { morale: 2 }, tendencies: { analysis: 4, professionalism: 2 } },
          { text: 'Commenter le combat pour la télévision.', result: 'Expertise médiatisée.', effects: { popularity: 3, notoriety: 2, fightIq: 1 }, resources: { reputation: 4, morale: 2 }, tendencies: { media: 3, analysis: 2 } },
          { text: 'Regarder discrètement depuis les tribunes.', result: 'Informations récoltées.', effects: { defense: 2, composure: 2 }, resources: { fatigue: -3 }, tendencies: { discretion: 3, analysis: 2 } },
        ],
      },
      {
        key: 'documentary-day',
        title: 'Une journée avec le champion',
        prompt: '🎥 Une équipe documentaire veut suivre ton quotidien, de la récupération matinale à la séance technique du soir.',
        choices: [
          { text: 'Montrer les coulisses sans tricher.', result: 'Public conquis.', effects: { popularity: 4, confidence: 2 }, resources: { reputation: 5, morale: 3 }, tendencies: { media: 3, professionalism: 2 } },
          { text: 'Ne filmer que le travail sportif.', result: 'Image maîtrisée.', effects: { discipline: 3, notoriety: 2 }, resources: { reputation: 3 }, tendencies: { discretion: 2, professionalism: 3 } },
          { text: 'Refuser pour protéger mon intimité.', result: 'Vie privée protégée.', effects: { composure: 3 }, resources: { family: 4, fatigue: -3 }, tendencies: { discretion: 4, familyFirst: 2 } },
        ],
      },
      {
        key: 'charity-gala',
        title: 'Le gala de la fondation',
        prompt: '🤝 Une association locale souhaite faire de toi le visage de son gala annuel et financer l’accès au sport pour les jeunes.',
        choices: [
          { text: 'Participer et offrir une séance privée.', result: 'Engagement salué.', effects: { popularity: 4, notoriety: 2 }, resources: { reputation: 7, morale: 5 }, tendencies: { familyFirst: 2, professionalism: 3 } },
          { text: 'Donner du matériel sans médiatiser le geste.', result: 'Soutien discret.', effects: { composure: 2, discipline: 2 }, resources: { reputation: 5, morale: 4 }, tendencies: { discretion: 4 } },
          { text: 'Mobiliser toute mon organisation.', result: 'Cause amplifiée.', effects: { popularity: 5, confidence: 2 }, resources: { reputation: 6, fatigue: 2 }, tendencies: { media: 3, professionalism: 2 } },
        ],
      },
      {
        key: 'sponsor-activation',
        title: 'La campagne du champion',
        prompt: '📸 Ton sponsor principal prépare une campagne mondiale et te laisse choisir la façon de présenter ton parcours de champion.',
        choices: [
          { text: 'Raconter le travail derrière la ceinture.', result: 'Champion crédible.', effects: { discipline: 2, popularity: 3 }, resources: { money: 12000, reputation: 5 }, tendencies: { professionalism: 4, media: 2 } },
          { text: 'Tourner une publicité spectaculaire.', result: 'Image spectaculaire.', effects: { confidence: 3, notoriety: 4 }, resources: { money: 18000, reputation: 2, fatigue: 2 }, tendencies: { media: 4, risk: 2 } },
          { text: 'Faire participer mon premier club.', result: 'Succès partagé.', effects: { popularity: 4, composure: 2 }, resources: { money: 9000, family: 5, reputation: 5 }, tendencies: { familyFirst: 3, professionalism: 2 } },
        ],
      },
      {
        key: 'recovery-retreat',
        title: 'La récupération du champion',
        prompt: '🧊 Le staff profite de la longue période entre deux défenses pour organiser une vraie semaine de récupération et prévenir les blessures.',
        choices: [
          { text: 'Suivre le protocole médical complet.', result: 'Corps régénéré.', effects: { resilience: 2, discipline: 2 }, resources: { health: 8, fatigue: -12, morale: 3 }, tendencies: { professionalism: 4 } },
          { text: 'Alterner repos et technique légère.', result: 'Rythme entretenu.', effects: { technique: 2, composure: 2 }, resources: { health: 5, fatigue: -8 }, tendencies: { workEthic: 2, analysis: 2 } },
          { text: 'Rentrer auprès de ma famille.', result: 'Équilibre retrouvé.', effects: { confidence: 2, composure: 2 }, resources: { family: 7, fatigue: -7, morale: 6 }, tendencies: { familyFirst: 4 } },
        ],
      },
      {
        key: 'champion-mentorship',
        title: 'Transmettre aux espoirs',
        prompt: '🥊 La fédération te confie trois jeunes espoirs pendant une journée. Ils veulent comprendre les exigences qui séparent un talent d’un champion.',
        choices: [
          { text: 'Diriger une séance technique exigeante.', result: 'Savoir transmis.', effects: { fightIq: 2, technique: 2 }, resources: { reputation: 5, morale: 4 }, tendencies: { professionalism: 3, analysis: 2 } },
          { text: 'Parler surtout des sacrifices personnels.', result: 'Paroles marquantes.', effects: { composure: 3, resilience: 2 }, resources: { reputation: 4, family: 2 }, tendencies: { familyFirst: 2, discretion: 1 } },
          { text: 'Organiser un entraînement public.', result: 'Relève inspirée.', effects: { popularity: 4, confidence: 2 }, resources: { reputation: 4, fatigue: 2 }, tendencies: { media: 2, workEthic: 2 } },
        ],
      },
      {
        key: 'contract-renegotiation',
        title: 'Renégocier en position de force',
        prompt: '📝 La ceinture change ton pouvoir de négociation. Ton équipe veut sécuriser de meilleures conditions avant la prochaine défense.',
        choices: [
          { text: 'Privilégier une meilleure bourse garantie.', result: 'Revenus sécurisés.', effects: { composure: 2, confidence: 2 }, resources: { money: 15000, reputation: 2 }, tendencies: { professionalism: 4, analysis: 2 } },
          { text: 'Négocier surtout le choix des adversaires.', result: 'Carrière contrôlée.', effects: { fightIq: 3, discipline: 2 }, resources: { reputation: 3 }, tendencies: { analysis: 4, professionalism: 2 } },
          { text: 'Demander des primes liées au spectacle.', result: 'Risque récompensé.', effects: { notoriety: 3, confidence: 3 }, resources: { money: 8000, reputation: 1 }, tendencies: { risk: 4, media: 2 } },
        ],
      },
      {
        key: 'federation-masterclass',
        title: 'La masterclass nationale',
        prompt: '🏛️ La fédération t’invite à conduire une masterclass devant les meilleurs entraîneurs du pays et les membres de l’équipe nationale.',
        choices: [
          { text: 'Détailler ma méthode tactique.', result: 'Référence technique.', effects: { fightIq: 3, technique: 2 }, resources: { reputation: 6, morale: 3 }, tendencies: { analysis: 4, professionalism: 3 } },
          { text: 'Construire la séance avec mon entraîneur historique.', result: 'Duo honoré.', effects: { discipline: 3, composure: 2 }, resources: { family: 4, reputation: 5 }, tendencies: { familyFirst: 2, professionalism: 3 } },
          { text: 'Transformer la rencontre en défi collectif.', result: 'Énergie partagée.', effects: { athleticism: 2, popularity: 3 }, resources: { morale: 5, fatigue: 2 }, tendencies: { versatility: 2, media: 2 } },
        ],
      },
    ]
    const activity = selectFresh(
      championActivities,
      (sequenceIndex + year) % championActivities.length,
      (candidate) => `champion:${candidate.key}`,
      excluded,
    )
    if (activity) {
      return {
        id: `${phase}-champion-activity-${year}-${sequenceIndex}-${styleId}`,
        narrativeKey: `champion:${activity.key}`,
        year,
        eventType: 'narrative',
        category: 'Sport',
        title: activity.title,
        prompt: activity.prompt,
        timeCost: 2,
        choices: activity.choices.map((choice, choiceIndex) => ({
          ...choice,
          id: `${phase}-champion-activity-${year}-${sequenceIndex}-choice-${choiceIndex + 1}`,
        })),
      }
    }
  }
  if (finances && sequenceIndex % 3 === 1) {
    const phaseMultiplier = phase === 'adult' ? 1 : phase === 'prime' ? 4 : 7
    const profileMultiplier = Math.max(0.45, 0.5 + finances.notoriety / 70) * (finances.isProfessional ? 1.6 : 0.65)
    const sponsorValue = Math.max(300, Math.round(1_250 * phaseMultiplier * profileMultiplier / 100) * 100)
    const wealth = getWealthBudgets(finances.money)
    const financeRemainder = sequenceIndex % 9
    const variant = financeRemainder === 1 ? 'sponsor' : financeRemainder === 4 ? 'investment' : 'lifestyle'
    if (variant === 'sponsor' && !excluded.has('financial:sponsor-campaign')) {
      return {
        id: `${phase}-interfight-sponsor-${year}-${sequenceIndex}`,
        narrativeKey: 'financial:sponsor-campaign',
        year,
        eventType: 'narrative',
        category: 'Finances',
        title: finances.notoriety >= 75 ? 'Une marque internationale appelle' : finances.notoriety >= 45 ? 'Un sponsor suit ta progression' : 'Une marque locale tente sa chance',
        prompt: `🤝 Entre deux combats, une marque te propose un partenariat adapté à ton audience actuelle. La campagne peut rapporter jusqu’à ${Math.round(sponsorValue).toLocaleString('fr-FR')} sans dépendre du résultat de ton prochain combat.`,
        timeCost: 1,
        choices: [
          { id: `${phase}-interfight-sponsor-exclusive-${year}-${sequenceIndex}`, text: 'Signer l’exclusivité et participer à toute la campagne.', result: 'Contrat sponsor.', effects: { notoriety: 3, popularity: 3 }, resources: { money: sponsorValue, reputation: 1, fatigue: 3 }, tendencies: { media: 3, professionalism: 1 } },
          { id: `${phase}-interfight-sponsor-controlled-${year}-${sequenceIndex}`, text: 'Limiter l’accord à une campagne cohérente avec mon image.', result: 'Image maîtrisée.', effects: { notoriety: 2, composure: 2 }, resources: { money: Math.round(sponsorValue * 0.62), reputation: 4, fatigue: 1 }, tendencies: { professionalism: 3, media: 1 } },
          { id: `${phase}-interfight-sponsor-refuse-${year}-${sequenceIndex}`, text: 'Refuser sans frais et rester indépendant.', result: 'Indépendance gardée.', effects: { discipline: 2, composure: 1 }, resources: { reputation: 1 }, tendencies: { discretion: 2 } },
        ],
      }
    }
    const investmentKey = `financial:career-investment:${wealth.profile.id}`
    if (variant === 'investment' && canOfferInvestment(finances.money) && !excluded.has(investmentKey)) {
      return {
        id: `${phase}-interfight-investment-${year}-${sequenceIndex}`,
        narrativeKey: investmentKey,
        year,
        eventType: 'narrative',
        category: 'Finances',
        title: wealth.profile.investmentTitle,
        prompt: `📈 Ton solde atteint ${Math.round(finances.money).toLocaleString('fr-FR')}. ${wealth.profile.investmentLead}`,
        timeCost: 1,
        choices: [
          { id: `${phase}-interfight-invest-fund-${wealth.profile.id}-${year}-${sequenceIndex}`, text: `Placer ${Math.round(wealth.investment).toLocaleString('fr-FR')} dans un portefeuille diversifié.`, result: 'Épargne investie.', effects: { discipline: 2, fightIq: 1 }, resources: { money: -wealth.investment, morale: 1 }, tendencies: { analysis: 3, professionalism: 2 } },
          { id: `${phase}-interfight-invest-business-${wealth.profile.id}-${year}-${sequenceIndex}`, text: `Investir ${Math.round(wealth.business).toLocaleString('fr-FR')} dans une entreprise liée au sport.`, result: 'Entreprise financée.', effects: { confidence: 2, notoriety: 1 }, resources: { money: -wealth.business, reputation: 2 }, tendencies: { risk: 3, media: 1 } },
          { id: `${phase}-interfight-invest-wait-${year}-${sequenceIndex}`, text: 'Ne rien investir pour le moment.', result: 'Liquidités conservées.', effects: { composure: 1 }, resources: { morale: -1 }, tendencies: { discretion: 1 } },
        ],
      }
    }
    const lifestyleKey = `financial:lifestyle:${wealth.profile.id}`
    if (variant === 'lifestyle' && canOfferLuxury(finances.money) && !excluded.has(lifestyleKey)) {
      return {
        id: `${phase}-interfight-lifestyle-${year}-${sequenceIndex}`,
        narrativeKey: lifestyleKey,
        year,
        eventType: 'narrative',
        category: 'Personnel',
        title: wealth.profile.lifestyleTitle,
        prompt: `✨ Avec ${Math.round(finances.money).toLocaleString('fr-FR')} disponibles, ${wealth.profile.lifestyleLead}`,
        timeCost: 1,
        choices: [
          { id: `${phase}-interfight-luxury-recovery-${wealth.profile.id}-${year}-${sequenceIndex}`, text: `Consacrer ${Math.round(wealth.comfort).toLocaleString('fr-FR')} au confort et à la récupération.`, result: 'Confort amélioré.', effects: { composure: 2, confidence: 1 }, resources: { money: -wealth.comfort, morale: 7, fatigue: -4, family: 3 }, tendencies: { familyFirst: 2, professionalism: 1 } },
          { id: `${phase}-interfight-luxury-public-${wealth.profile.id}-${year}-${sequenceIndex}`, text: `Dépenser ${Math.round(wealth.comfort).toLocaleString('fr-FR')} dans un achat visible et médiatisé.`, result: 'Réussite affichée.', effects: { popularity: 4, notoriety: 3, discipline: -2 }, resources: { money: -wealth.comfort, morale: 6, reputation: -1 }, tendencies: { media: 3, risk: 2 } },
          { id: `${phase}-interfight-luxury-refuse-${year}-${sequenceIndex}`, text: 'Garder le même train de vie.', result: 'Capital préservé.', effects: { discipline: 2, composure: 1 }, resources: { morale: -1 }, tendencies: { discretion: 2, professionalism: 1 } },
        ],
      }
    }
  }
  const eligibleSituations = interFightSituations.filter((situation) =>
    (!situation.phases || situation.phases.includes(phase))
    && (!situation.styles || situation.styles.includes(styleId)),
  )
  const styleSeed = [...styleId].reduce((total, character) => total + character.charCodeAt(0), 0)
  const situation = selectFresh(
    eligibleSituations,
    (sequenceIndex * 5 + year + styleSeed) % Math.max(1, eligibleSituations.length),
    (candidate) => `authored:${normalizedNarrativeKey(candidate.title)}`,
    excluded,
  )
  if (!situation) return createGeneratedNarrative(styleId, phase, year, sequenceIndex, excluded)
  const phaseLabel = phase === 'adult' ? 'La saison se construit' : phase === 'prime' ? 'Le sommet exige des choix' : 'L’expérience change les priorités'
  return {
    id: `${phase}-interfight-${year}-${sequenceIndex}-${styleId}`,
    narrativeKey: `authored:${normalizedNarrativeKey(situation.title)}`,
    year,
    eventType: 'narrative',
    category: situation.category,
    title: situation.title,
    prompt: `${phaseLabel}. ${situation.prompt}`,
    timeCost: 1,
    choices: situation.choices.map((choice, choiceIndex) => ({
      ...choice,
      id: `${phase}-interfight-${year}-${sequenceIndex}-choice-${choiceIndex + 1}`,
    })),
  }
}

export function addBreathersBeforeFightGroups(
  fights: CareerEvent[],
  styleId: string,
  phase: CareerPhase,
  year: number,
  sequenceOffset: number,
  finances?: { money: number; notoriety: number; isProfessional: boolean; isChampion?: boolean },
  narrativeMemory: Set<string> = new Set(),
): CareerEvent[] {
  const groups: CareerEvent[][] = []
  for (const fight of fights) {
    const previousGroup = groups.at(-1)
    const sameMajorFight = Boolean(
      previousGroup
      && fight.fightSequence?.id
      && previousGroup[0].fightSequence?.id === fight.fightSequence.id,
    )
    if (sameMajorFight && previousGroup) previousGroup.push(fight)
    else groups.push([fight])
  }

  return groups.flatMap((group, groupIndex) => {
    const narrative = createInterFightEvent(
      styleId,
      phase,
      year,
      sequenceOffset + groupIndex,
      finances,
      narrativeMemory,
    )
    if (narrative.narrativeKey) narrativeMemory.add(narrative.narrativeKey)
    return [narrative, ...group]
  })
}

const fightContexts = [
  { title: 'Un départ sous pression', prompt: 'L’adversaire démarre beaucoup plus vite que prévu et cherche à imposer immédiatement son rythme.' },
  { title: 'Le problème de distance', prompt: 'Son allonge et ses déplacements rendent les premières minutes difficiles à lire.' },
  { title: 'Un public hostile', prompt: 'La salle soutient massivement ton adversaire et chaque échange serré déclenche une réaction bruyante.' },
  { title: 'Le changement de garde', prompt: 'Après un début classique, ton adversaire change complètement de garde et de rythme.' },
  { title: 'Une faiblesse visible', prompt: 'Ton équipe repère une faiblesse précise, mais l’exploiter oblige à abandonner une partie du plan initial.' },
  { title: 'Le combat d’usure', prompt: 'Le rythme baisse des deux côtés et la préparation physique commence à décider de chaque séquence.' },
  { title: 'Un adversaire imprévisible', prompt: 'Les attaques arrivent sans schéma clair et empêchent de construire les automatismes habituels.' },
  { title: 'La décision se resserre', prompt: 'Le score paraît très serré et personne dans ton coin ne sait comment les juges lisent le combat.' },
  { title: 'Le jeune affamé', prompt: 'Un prospect sans complexe veut utiliser ton nom pour accélérer brutalement sa propre carrière.' },
  { title: 'Le vétéran calculateur', prompt: 'Face à toi, un combattant expérimenté ralentit volontairement chaque phase et cherche la faute.' },
  { title: 'Le plan tombe à l’eau', prompt: 'Une réaction inattendue neutralise l’arme travaillée pendant le camp et force une adaptation immédiate.' },
  { title: 'La dernière accélération', prompt: 'Le combat reste indécis avant la dernière séquence réellement capable de faire basculer le résultat.' },
]

const strikingChoices = [
  ['Casser son rythme avec le jab et les déplacements.', 'Répondre immédiatement par davantage de volume.', 'Attendre une ouverture nette pour contrer.'],
  ['Travailler le corps pour réduire sa mobilité.', 'Fermer la distance et imposer un échange dur.', 'Rester loin et gagner les touches propres.'],
  ['Changer les angles après chaque combinaison.', 'Prendre le centre et refuser de reculer.', 'Le faire manquer avant de répondre court.'],
  ['Multiplier les feintes pour retrouver la lecture.', 'Accélérer avant qu’il ne s’installe.', 'Simplifier le plan autour de la défense.'],
  ['Insister méthodiquement sur la faiblesse repérée.', 'Tout miser sur une finition immédiate.', 'Garder l’information pour la dernière reprise.'],
  ['Réduire les échanges et économiser le souffle.', 'Transformer le combat en guerre physique.', 'Augmenter progressivement le rythme sans se découvrir.'],
]

const grapplingChoices = [
  ['Contrôler les prises avant de lancer la première attaque.', 'Forcer immédiatement la projection ou le passage.', 'Le laisser engager pour renverser la position.'],
  ['Attaquer les appuis pour réduire sa mobilité.', 'Imposer une séquence physique prolongée.', 'Rester compact et gagner les avantages techniques.'],
  ['Changer de côté après chaque tentative.', 'Prendre le centre et maintenir une pression constante.', 'Attendre son engagement pour contrer.'],
  ['Multiplier les fausses attaques pour provoquer une réaction.', 'Accélérer avant qu’il ne verrouille ses prises.', 'Revenir au contrôle et protéger le score.'],
  ['Insister sur la position qui semble fragile.', 'Sacrifier le contrôle pour chercher la finition.', 'Conserver cette ouverture pour la fin.'],
  ['Ralentir et économiser les séquences explosives.', 'L’épuiser dans un combat de force.', 'Construire les points sans offrir de renversement.'],
]

const mmaChoices = [
  ['Utiliser le striking pour préparer les changements de niveau.', 'Imposer une pression complète contre la cage.', 'Observer la phase où il laisse le plus d’espace.'],
  ['Attaquer le corps et les jambes avant de lutter.', 'Fermer la distance et rendre le combat chaotique.', 'Contrôler la distance sans accepter les échanges inutiles.'],
  ['Alterner frappes et amenées au sol pour brouiller sa lecture.', 'Prendre le centre et accélérer dans toutes les phases.', 'Le faire avancer pour déclencher les contres.'],
  ['Feinter la lutte pour ouvrir les frappes.', 'Chercher une finition avant son adaptation.', 'Revenir à un plan défensif plus simple.'],
  ['Construire toute la reprise autour de sa faiblesse.', 'Prendre le risque d’une transition décisive.', 'Conserver cette option pour les dernières minutes.'],
  ['Réduire le volume et contrôler les positions.', 'Transformer le combat en épreuve physique.', 'Alterner les phases pour préserver l’énergie.'],
]

export function diversifyFightEvent(event: CareerEvent, styleId: string, sequenceIndex: number, seasonTarget: boolean): CareerEvent {
  const context = fightContexts[sequenceIndex % fightContexts.length]
  const grappling = ['bjj', 'wrestling', 'judo'].includes(styleId)
  const choicePool = styleId === 'mma' ? mmaChoices : grappling ? grapplingChoices : strikingChoices
  const choiceTexts = choicePool[sequenceIndex % choicePool.length]
  const major = seasonTarget && /ceinture|championnat|mondial|monde|finale|grand slam|masters/i.test(event.title)

  return {
    ...event,
    eventType: 'fight',
    competitionName: event.competitionName ?? event.title,
    prompt: `${context.prompt} ${event.prompt}`,
    choices: event.choices.map((choice, index) => ({
      ...choice,
      text: major ? choice.text : choiceTexts[index] ?? choice.text,
    })),
  }
}

type RoundPlan = {
  prompt: string
  choices: Array<{ text: string; effects: Partial<Record<TraitKey, number>>; focus: TraitKey[]; aggressive?: boolean }>
}

const strikingRoundPlans: RoundPlan[] = [
  {
    prompt: 'Cette reprise sert à établir la distance. Ton adversaire ferme l’axe, répond au jab et cherche à te faire déclencher trop tôt.',
    choices: [
      { text: 'Doubler le jab, sortir sur l’angle extérieur puis déclencher au corps.', effects: { technique: 2, fightIq: 1 }, focus: ['technique', 'athleticism', 'confidence'], aggressive: true },
      { text: 'Feinter l’entrée, provoquer sa réponse et mesurer précisément son contre.', effects: { fightIq: 2, composure: 1 }, focus: ['fightIq', 'composure', 'defense'] },
      { text: 'Prendre le centre derrière une garde haute et lui retirer progressivement l’espace.', effects: { discipline: 2, defense: 1 }, focus: ['discipline', 'defense', 'resilience'] },
    ],
  },
  {
    prompt: 'Son coude droit descend après chaque combinaison. Son corps est accessible, mais il attend ton entrée pour lancer son contre le plus puissant.',
    choices: [
      { text: 'Fixer la tête, attaquer le foie puis remonter immédiatement en crochet.', effects: { technique: 2, confidence: 1 }, focus: ['technique', 'athleticism', 'confidence'], aggressive: true },
      { text: 'Casser son rythme avec des demi-pas, des feintes et des attaques isolées au corps.', effects: { fightIq: 2, defense: 1 }, focus: ['fightIq', 'defense', 'technique'] },
      { text: 'Augmenter le volume seulement en fin de reprise pour gagner nettement le round.', effects: { discipline: 1, resilience: 2 }, focus: ['discipline', 'resilience', 'composure'] },
    ],
  },
]

const grapplingRoundPlans: RoundPlan[] = [
  {
    prompt: 'La reprise révèle une lutte de prises très serrée. Ton adversaire protège ses appuis et cherche à te faire porter son poids avant chaque attaque.',
    choices: [
      { text: 'Créer une réaction en hauteur puis enchaîner immédiatement sur les appuis.', effects: { grappling: 2, technique: 1 }, focus: ['grappling', 'technique', 'athleticism'], aggressive: true },
      { text: 'Gagner la prise intérieure et contrôler son bassin avant toute attaque.', effects: { fightIq: 2, grappling: 1 }, focus: ['fightIq', 'grappling', 'discipline'] },
      { text: 'Le laisser engager pour contrer sa projection et prendre la position dominante.', effects: { defense: 2, composure: 1 }, focus: ['defense', 'composure', 'grappling'] },
    ],
  },
  {
    prompt: 'Sa posture se redresse et son bras directeur reste brièvement isolé après les échanges. La finition existe, mais abandonner le contrôle serait dangereux.',
    choices: [
      { text: 'Enchaîner projection, contrôle latéral et attaque de soumission sans pause.', effects: { grappling: 2, confidence: 1 }, focus: ['grappling', 'technique', 'confidence'], aggressive: true },
      { text: 'Accumuler les contrôles et forcer une faute avant de changer de position.', effects: { fightIq: 2, discipline: 1 }, focus: ['fightIq', 'discipline', 'grappling'] },
      { text: 'Fermer les espaces, économiser les bras et protéger l’avantage technique.', effects: { defense: 2, composure: 1 }, focus: ['defense', 'composure', 'grappling'] },
    ],
  },
]

const mmaRoundPlans: RoundPlan[] = [
  {
    prompt: 'La reprise confirme son plan : pression contre la cage, sortie en crochet et changement de niveau dès que tu répliques en ligne.',
    choices: [
      { text: 'Punir son entrée avec le genou puis enchaîner au sol s’il s’effondre.', effects: { technique: 2, confidence: 1 }, focus: ['technique', 'athleticism', 'confidence'], aggressive: true },
      { text: 'Feinter le direct pour déclencher son shoot et prendre le dos à la défense.', effects: { fightIq: 2, grappling: 1 }, focus: ['fightIq', 'grappling', 'technique'] },
      { text: 'Circuler loin de la cage et marquer ses jambes avant chaque changement de niveau.', effects: { defense: 2, discipline: 1 }, focus: ['defense', 'discipline', 'athleticism'] },
    ],
  },
  {
    prompt: 'Sa respiration ralentit ses transitions. Il reste dangereux debout, mais son replacement après une défense de lutte devient prévisible.',
    choices: [
      { text: 'Combiner au corps, changer de niveau puis attaquer immédiatement la soumission.', effects: { grappling: 2, technique: 1 }, focus: ['grappling', 'technique', 'confidence'], aggressive: true },
      { text: 'Alterner low-kicks et fausses entrées pour vider progressivement sa jauge physique.', effects: { fightIq: 2, resilience: 1 }, focus: ['fightIq', 'resilience', 'technique'] },
      { text: 'Le maintenir contre la cage, contrôler les poignets et gagner le round sans s’exposer.', effects: { discipline: 2, defense: 1 }, focus: ['discipline', 'defense', 'grappling'] },
    ],
  },
]

function isMajorFight(event: CareerEvent): boolean {
  return /ceinture|championnat du monde|mondial|monde|finale|jeux|grand slam|masters|apex/i.test(event.title)
}

function getScheduledRounds(event: CareerEvent, styleId: string, isProfessional: boolean, opponentRating: number): number {
  if (!isProfessional) return 1
  const titleFight = isMajorFight(event) || /title shot|champion en titre|utc|wbc/i.test(`${event.title} ${event.prompt}`)
  if (styleId === 'mma') return titleFight ? 5 : 3
  if (styleId !== 'boxing') return titleFight ? 3 : 1
  const professionalFight = isProfessional || /professionnel|ligue privée|contrat pro/i.test(`${event.title} ${event.prompt}`)
  if (!professionalFight) return 3
  if (/ceinture internationale|championnat du monde|mondial|monde|wbc/i.test(event.title)) return 12
  if (titleFight || opponentRating >= 78) return 10
  if (opponentRating >= 70) return 8
  if (opponentRating >= 60) return 6
  return 4
}

function getEarlyFinishResult(styleId: string, focus: TraitKey[], round: number, choiceIndex: number): string {
  if (styleId === 'mma') {
    if (focus.includes('grappling')) return 'soumission !'
    return (round + choiceIndex) % 3 === 0 ? 'arrêt de l’arbitre !' : 'ko !'
  }
  if (styleId === 'boxing') return (round + choiceIndex) % 3 === 0 ? 'arrêt de l’arbitre !' : 'ko !'
  return focus.includes('grappling') ? 'soumission !' : 'arrêt technique !'
}

export function expandMajorFightRounds(event: CareerEvent, styleId: string, isProfessional = false): CareerEvent[] {
  if (event.eventType !== 'fight') return [event]
  const finalFight = event.choices.find((choice) => choice.fight)
  if (!finalFight?.fight) return [event]
  const fightSetup = finalFight.fight
  const totalRounds = getScheduledRounds(event, styleId, isProfessional, fightSetup.opponentRating)
  if (totalRounds === 1) return [event]

  const sequenceId = `fight-${event.id}`
  const purse = Math.max(0, ...event.choices.map((choice) => choice.resources?.money ?? 0))
  const finishResources: ResourceEffects = { money: purse, reputation: 6, fatigue: 16, health: -3 }

  const openingRounds = Array.from({ length: totalRounds - 1 }, (_, planIndex): CareerEvent => {
    const round = planIndex + 1
    const plan = getDisciplineRoundPlan(styleId, sequenceId, round)
    return {
      id: `${sequenceId}-round-${round}`,
      year: event.year,
      eventType: 'fight-round',
      competitionName: event.competitionName ?? event.title,
      category: 'Sport',
      title: `${event.title} · Round ${round}`,
      prompt: `🥊 Round ${round}/${totalRounds}. ${plan.prompt}`,
      timeCost: 0,
      fightSequence: { id: sequenceId, round, totalRounds },
      choices: plan.choices.map((roundChoice, choiceIndex): CareerChoice => ({
        id: `${sequenceId}-round-${round}-choice-${choiceIndex + 1}`,
        text: roundChoice.text,
        result: roundChoice.aggressive ? 'La finition est tentée.' : 'Le plan prend forme.',
        effects: roundChoice.effects,
        resources: { fatigue: roundChoice.aggressive ? 6 : 3 },
        combatApproach: roundChoice.combatApproach,
        earlyFinish: roundChoice.aggressive ? {
          chance: Math.min(0.3, 0.08 + round * 0.018),
          fight: { ...fightSetup, focus: roundChoice.focus, opponentRating: fightSetup.opponentRating + (round === 1 ? 3 : 1), forcedOutcome: true },
          result: getEarlyFinishResult(styleId, roundChoice.focus, round, choiceIndex),
          effects: { notoriety: round <= 2 ? 8 : 6, confidence: 3 },
          resources: finishResources,
          tendencies: { risk: 2, specialization: 2 },
        } : undefined,
        moneyCurrency: finalFight.moneyCurrency,
      })),
    }
  })

  const finalPlan = getDisciplineRoundPlan(styleId, sequenceId, totalRounds)

  return [
    ...openingRounds,
    {
      ...event,
      eventType: 'fight-round',
      competitionName: event.competitionName ?? event.title,
      title: `${event.title} · Round ${totalRounds}`,
      prompt: `🥊 Round ${totalRounds}/${totalRounds}. Aucun arrêt n’a départagé les deux combattants. ${finalPlan.prompt}`,
      fightSequence: { id: sequenceId, round: totalRounds, totalRounds },
      choices: finalPlan.choices.map((roundChoice, choiceIndex): CareerChoice => {
        const sourceChoice = event.choices[choiceIndex] ?? finalFight
        return {
          ...sourceChoice,
          id: `${sequenceId}-round-${totalRounds}-choice-${choiceIndex + 1}`,
          text: roundChoice.text,
          effects: { ...sourceChoice.effects, ...roundChoice.effects },
          combatApproach: roundChoice.combatApproach,
          fight: {
            ...(sourceChoice.fight ?? fightSetup),
            focus: roundChoice.focus,
          },
        }
      }),
    },
  ]
}

export function expandFightTimeline(events: CareerEvent[], styleId: string, isProfessional = false): CareerEvent[] {
  return events.flatMap((event) => {
    if (event.fightSequence) return [event]
    const fightChoices = event.choices.filter((choice) => choice.fight)
    if (fightChoices.length === 0) return [event]
    return expandMajorFightRounds({
      ...event,
      eventType: 'fight',
      choices: fightChoices,
    }, styleId, isProfessional)
  })
}

function restoreSingleFightEvent(event: CareerEvent, sequenceId: string): CareerEvent {
  const roundMarker = event.prompt.match(/Round\s+\d+\/\d+\.\s*/i)
  let prompt = roundMarker?.index === undefined
    ? event.prompt
    : event.prompt.slice(roundMarker.index + roundMarker[0].length)
  prompt = prompt.replace(/^Aucun[^.]*\.\s*/i, '')

  return {
    ...event,
    id: sequenceId.replace(/^fight-/, ''),
    eventType: 'fight',
    title: event.title.replace(/\s+\S+\s+Round\s+\d+$/i, ''),
    prompt,
    fightSequence: undefined,
  }
}

export interface FightTimelineRepair {
  events: CareerEvent[]
  eventIndex: number
  repaired: boolean
}

interface SequencedFightEvent {
  event: CareerEvent
  sourceIndex: number
}

function getFightResolver(sequence: SequencedFightEvent[]): CareerEvent {
  const directResolver = [...sequence].reverse().find(({ event }) => event.choices.some((choice) => choice.fight))?.event
  if (directResolver) return directResolver

  const earlyFinishResolver = [...sequence].reverse().find(({ event }) => event.choices.some((choice) => choice.earlyFinish))?.event
  if (!earlyFinishResolver) return sequence[sequence.length - 1].event

  return {
    ...earlyFinishResolver,
    choices: earlyFinishResolver.choices.map((choice) => choice.earlyFinish ? {
      ...choice,
      fight: { ...choice.earlyFinish.fight, forcedOutcome: undefined },
      winResult: choice.earlyFinish.result,
      effects: { ...choice.effects, ...choice.earlyFinish.effects },
      resources: { ...choice.resources, ...choice.earlyFinish.resources },
      tendencies: { ...choice.tendencies, ...choice.earlyFinish.tendencies },
      earlyFinish: undefined,
    } : choice),
  }
}

function isCompleteFightSequence(sequence: SequencedFightEvent[]): boolean {
  if (sequence.length === 0) return false
  const sorted = [...sequence].sort((left, right) =>
    (left.event.fightSequence?.round ?? 0) - (right.event.fightSequence?.round ?? 0),
  )
  const totalRounds = sorted[0].event.fightSequence?.totalRounds ?? 0
  if (totalRounds < 2 || sorted.length !== totalRounds) return false
  if (sorted.some(({ event }, index) =>
    event.fightSequence?.round !== index + 1
    || event.fightSequence.totalRounds !== totalRounds,
  )) return false
  return sorted[sorted.length - 1].event.choices.some((choice) => choice.fight)
}

export function getFightTimelineIssues(events: CareerEvent[]): string[] {
  const issues: string[] = []
  const sequences = new Map<string, SequencedFightEvent[]>()
  events.forEach((event, sourceIndex) => {
    if (!event.fightSequence) return
    const current = sequences.get(event.fightSequence.id) ?? []
    current.push({ event, sourceIndex })
    sequences.set(event.fightSequence.id, current)
  })

  for (const [sequenceId, sequence] of sequences) {
    if (!isCompleteFightSequence(sequence)) issues.push(`${sequenceId}: rounds incomplets ou sans résultat`)
    const sourceIndexes = sequence.map(({ sourceIndex }) => sourceIndex)
    const contiguous = sourceIndexes.every((sourceIndex, index) => index === 0 || sourceIndex === sourceIndexes[index - 1] + 1)
    const ordered = sequence.every(({ event }, index) => event.fightSequence?.round === index + 1)
    if (!contiguous || !ordered) issues.push(`${sequenceId}: événement narratif intercalé entre les rounds`)
  }
  return issues
}

export function repairFightTimeline(events: CareerEvent[], currentIndex: number): FightTimelineRepair {
  if (events.length === 0) return { events, eventIndex: 0, repaired: false }

  const sequences = new Map<string, SequencedFightEvent[]>()
  events.forEach((event, sourceIndex) => {
    if (!event.fightSequence) return
    const current = sequences.get(event.fightSequence.id) ?? []
    current.push({ event, sourceIndex })
    sequences.set(event.fightSequence.id, current)
  })
  if (sequences.size === 0) {
    return { events, eventIndex: Math.max(0, Math.min(currentIndex, events.length - 1)), repaired: false }
  }

  const safeCurrentIndex = Math.max(0, Math.min(currentIndex, events.length - 1))
  const currentEvent = events[safeCurrentIndex]
  let interruptedResume: { sequenceId: string; round: number } | null = null
  if (!currentEvent.fightSequence) {
    for (let previousIndex = safeCurrentIndex - 1; previousIndex >= 0; previousIndex -= 1) {
      const previousSequence = events[previousIndex].fightSequence
      if (!previousSequence) continue
      const laterRound = events.slice(safeCurrentIndex + 1).find((event) =>
        event.fightSequence?.id === previousSequence.id
        && event.fightSequence.round === previousSequence.round + 1,
      )
      if (laterRound?.fightSequence) interruptedResume = {
        sequenceId: laterRound.fightSequence.id,
        round: laterRound.fightSequence.round,
      }
      break
    }
  }

  const repairedEvents: CareerEvent[] = []
  const handledSequences = new Set<string>()
  const sourceIndexes = new Map<number, number>()
  const roundIndexes = new Map<string, number>()
  let repaired = false

  events.forEach((event, sourceIndex) => {
    const sequenceId = event.fightSequence?.id
    if (!sequenceId) {
      sourceIndexes.set(sourceIndex, repairedEvents.length)
      repairedEvents.push(event)
      return
    }
    if (handledSequences.has(sequenceId)) return
    handledSequences.add(sequenceId)

    const sequence = sequences.get(sequenceId) ?? [{ event, sourceIndex }]
    if (!isCompleteFightSequence(sequence)) {
      const collapsedIndex = repairedEvents.length
      repairedEvents.push(restoreSingleFightEvent(getFightResolver(sequence), sequenceId))
      sequence.forEach(({ sourceIndex: sequenceSourceIndex }) => sourceIndexes.set(sequenceSourceIndex, collapsedIndex))
      repaired = true
      return
    }

    const sorted = [...sequence].sort((left, right) =>
      (left.event.fightSequence?.round ?? 0) - (right.event.fightSequence?.round ?? 0),
    )
    const expectedStart = repairedEvents.length
    sorted.forEach(({ event: roundEvent, sourceIndex: roundSourceIndex }, roundIndex) => {
      const repairedIndex = repairedEvents.length
      repairedEvents.push(roundEvent)
      sourceIndexes.set(roundSourceIndex, repairedIndex)
      roundIndexes.set(`${sequenceId}:${roundIndex + 1}`, repairedIndex)
      if (roundSourceIndex !== expectedStart + roundIndex) repaired = true
    })
  })

  const repairedCurrentIndex = interruptedResume
    ? (roundIndexes.get(`${interruptedResume.sequenceId}:${interruptedResume.round}`) ?? sourceIndexes.get(safeCurrentIndex))
    : sourceIndexes.get(safeCurrentIndex)

  return {
    events: repaired ? repairedEvents : events,
    eventIndex: repairedCurrentIndex ?? Math.min(safeCurrentIndex, Math.max(0, repairedEvents.length - 1)),
    repaired,
  }
}

export function finishFightSequenceEarly(
  events: CareerEvent[],
  currentIndex: number,
  resolvingChoice: CareerChoice,
): CareerEvent[] {
  const sequence = events[currentIndex]?.fightSequence
  if (!sequence) return events

  if (sequence.round === 1) {
    return events.flatMap((event, index) => {
      if (event.fightSequence?.id !== sequence.id) return [event]
      if (index !== currentIndex) return []
      return [restoreSingleFightEvent({
        ...event,
        choices: event.choices.map((choice) => choice.id === resolvingChoice.id ? resolvingChoice : choice),
      }, sequence.id)]
    })
  }

  return events.flatMap((event, index) => {
    if (event.fightSequence?.id !== sequence.id) return [event]
    if (event.fightSequence.round > sequence.round) return []
    return [{
      ...event,
      id: index === currentIndex ? sequence.id.replace(/^fight-/, '') : event.id,
      fightSequence: { ...event.fightSequence, totalRounds: sequence.round },
      choices: index === currentIndex
        ? event.choices.map((choice) => choice.id === resolvingChoice.id ? resolvingChoice : choice)
        : event.choices,
    }]
  })
}

export function collapseAmateurFightTimeline(events: CareerEvent[], currentIndex: number): { events: CareerEvent[]; eventIndex: number } {
  const selectedEvents = new Map<string, CareerEvent>()
  for (const event of events) {
    const sequenceId = event.fightSequence?.id
    if (!sequenceId) continue
    const selected = selectedEvents.get(sequenceId)
    if (!selected || event.choices.some((choice) => choice.fight)) selectedEvents.set(sequenceId, event)
  }

  const collapsedEvents: CareerEvent[] = []
  const sequenceIndexes = new Map<string, number>()
  const sourceIndexes = new Map<number, number>()

  events.forEach((event, sourceIndex) => {
    const sequenceId = event.fightSequence?.id
    if (!sequenceId) {
      sourceIndexes.set(sourceIndex, collapsedEvents.length)
      collapsedEvents.push(event)
      return
    }

    let collapsedIndex = sequenceIndexes.get(sequenceId)
    if (collapsedIndex === undefined) {
      collapsedIndex = collapsedEvents.length
      sequenceIndexes.set(sequenceId, collapsedIndex)
      collapsedEvents.push(restoreSingleFightEvent(selectedEvents.get(sequenceId) ?? event, sequenceId))
    }
    sourceIndexes.set(sourceIndex, collapsedIndex)
  })

  const safeSourceIndex = Math.max(0, Math.min(currentIndex, Math.max(0, events.length - 1)))
  return {
    events: collapsedEvents,
    eventIndex: sourceIndexes.get(safeSourceIndex) ?? Math.min(safeSourceIndex, Math.max(0, collapsedEvents.length - 1)),
  }
}

export function getSafeTimelineResumeIndex(events: CareerEvent[], completedIndex: number): number {
  const nextIndex = completedIndex + 1
  const nextEvent = events[nextIndex]
  if (!nextEvent?.fightSequence || nextEvent.fightSequence.round === 1) return nextIndex
  const completedRound = events[completedIndex]?.fightSequence
  if (
    completedRound?.id === nextEvent.fightSequence.id
    && completedRound.round + 1 === nextEvent.fightSequence.round
  ) return nextIndex
  const orphanedSequenceId = nextEvent.fightSequence.id
  const firstEventAfterSequence = events.findIndex((event, index) =>
    index >= nextIndex && event.fightSequence?.id !== orphanedSequenceId,
  )
  return firstEventAfterSequence >= 0 ? firstEventAfterSequence : events.length
}

const campContexts = [
  'Les tests physiques révèlent un déséquilibre entre puissance et récupération.',
  'Le prochain adversaire impose un style que le club rencontre rarement.',
  'Un nouveau préparateur propose de modifier complètement la charge hebdomadaire.',
  'Le camp se déroule loin du domicile et perturbe les habitudes quotidiennes.',
  'Deux partenaires de haut niveau rejoignent temporairement la préparation.',
  'Une douleur mineure oblige le staff à choisir ce qui peut réellement être travaillé.',
  'Les données du dernier combat montrent une baisse nette dans les dernières reprises.',
  'Le coach veut supprimer plusieurs automatismes devenus trop prévisibles.',
  'La salle organise davantage de sparring, mais le risque de blessure augmente.',
  'Le calendrier raccourcit la préparation de plusieurs semaines.',
  'Le préparateur mental veut intégrer un travail quotidien avant le combat.',
  'Le poids devient plus difficile à stabiliser sans réduire la qualité des séances.',
]

const campChoiceTexts = [
  ['Corriger en priorité la faiblesse mesurée.', 'Conserver une préparation très intense.', 'Répartir la charge et préserver la récupération.'],
  ['Construire tout le camp autour du style adverse.', 'Imposer mon identité sans m’adapter.', 'Préparer plusieurs plans pour rester flexible.'],
  ['Tester entièrement la nouvelle méthode.', 'Garder le programme historique du club.', 'Adopter seulement les éléments mesurables.'],
  ['M’isoler totalement avec l’équipe sportive.', 'Maintenir les obligations personnelles à distance.', 'Raccourcir le séjour et travailler plus précisément.'],
  ['Multiplier les rounds avec les nouveaux partenaires.', 'Les utiliser seulement sur les séquences importantes.', 'Protéger la confiance avec un volume contrôlé.'],
  ['Maintenir le programme malgré la gêne.', 'Réorienter le camp vers la technique.', 'Lever le pied et arriver avec un corps frais.'],
]

export function diversifyCampEvent(event: CareerEvent, sequenceIndex: number): CareerEvent {
  const context = campContexts[sequenceIndex % campContexts.length]
  const choiceTexts = campChoiceTexts[sequenceIndex % campChoiceTexts.length]
  return {
    ...event,
    prompt: `${context} ${event.prompt}`,
    choices: event.choices.map((choice, index) => ({
      ...choice,
      text: choiceTexts[index] ?? choice.text,
    })),
  }
}
