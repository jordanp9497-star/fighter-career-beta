import { careerEvents, dedupeCareerEvents, type CareerCategory, type CareerChoice, type CareerEvent, type ResourceEffects, type TendencyEffects } from './careerData'
import type { ChoiceItem, Country, FightingStyle, TraitEffects, TraitKey } from './gameData'
import type { PhysicalProfile } from './physicalData'
import { getCompetitionLocale } from './competitionLocale'
import { createCombatArchetypeEvent } from './combatStyles'
import { random } from './random'

export interface CareerBackground {
  country: Country
  style: FightingStyle
  homeCity: string
  residenceCountryId?: string
  residenceCountryName?: string
  residenceCity?: string
  origin: ChoiceItem
  adolescence: ChoiceItem
  entourage: ChoiceItem
  amateurStart: ChoiceItem
  physical: PhysicalProfile
}

export function isStreetFightBackground(background: CareerBackground): boolean {
  return background.adolescence.id === 'rebel'
    && background.entourage.id === 'neighborhood-circle'
    && background.amateurStart.id === 'neighborhood-club'
}

const venueTemplates: Record<string, (city: string) => string> = {
  france: (city) => `palais des sports de ${city}`,
  usa: (city) => `${city} Amateur Fight Center`,
  brazil: (city) => `ginásio municipal de ${city}`,
  thailand: (city) => `${city} Boxing Stadium`,
  japan: (city) => `gymnase municipal de ${city}`,
  mexico: (city) => `Arena de ${city}`,
  uk: (city) => `${city} Sports Hall`,
  germany: (city) => `Sporthalle de ${city}`,
  spain: (city) => `palacio de deportes de ${city}`,
  italy: (city) => `palazzetto dello sport de ${city}`,
  netherlands: (city) => `sporthal de ${city}`,
  portugal: (city) => `pavilhão municipal de ${city}`,
  belgium: (city) => `hall omnisports de ${city}`,
  ireland: (city) => `${city} Community Sports Hall`,
  poland: (city) => `hala sportowa de ${city}`,
  croatia: (city) => `sportska dvorana de ${city}`,
  switzerland: (city) => `centre sportif de ${city}`,
  china: (city) => `centre sportif provincial de ${city}`,
  russia: (city) => `palais des sports de ${city}`,
  morocco: (city) => `complexe sportif de ${city}`,
  algeria: (city) => `salle omnisports de ${city}`,
}

const competitionLabels: Record<string, string> = {
  mma: 'Open amateur de MMA',
  boxing: 'tournoi amateur de boxe anglaise',
  'muay-thai': 'gala amateur de Muay-thaï',
  kickboxing: 'coupe régionale de pied-poing',
  wrestling: 'championnat régional de lutte',
  bjj: 'Open de jiu-jitsu brésilien',
  judo: 'tournoi régional de judo',
  taekwondo: 'coupe régionale de taekwondo',
}

interface YouthGalaPlan {
  id: string
  text: string
  result: string
  focus: TraitKey[]
  approach: NonNullable<CareerChoice['combatApproach']>
  effects: TraitEffects
  tendencies: TendencyEffects
  bonus?: number
}

const youthGalaPlans: Record<string, YouthGalaPlan[]> = {
  mma: [
    { id: 'striking-pressure', text: 'Fermer la distance et imposer un gros volume en striking.', result: 'Pression constante.', focus: ['athleticism', 'technique', 'confidence'], approach: 'pressure', effects: { athleticism: 2, confidence: 1 }, tendencies: { risk: 1, toughness: 1 } },
    { id: 'takedown-control', text: 'Casser son rythme avec une amenée au sol puis contrôler la position.', result: 'Sol maîtrisé.', focus: ['grappling', 'fightIq', 'discipline'], approach: 'grappling', effects: { grappling: 2, fightIq: 1 }, tendencies: { analysis: 1, professionalism: 1 }, bonus: 1 },
    { id: 'distance-counter', text: 'Garder la distance et contrer chacune de ses entrées.', result: 'Distance tenue.', focus: ['defense', 'composure', 'technique'], approach: 'counter', effects: { defense: 2, composure: 1 }, tendencies: { analysis: 2 } },
  ],
  boxing: [
    { id: 'jab-body', text: 'Installer le jab puis travailler durement au corps.', result: 'Corps ciblé.', focus: ['technique', 'athleticism', 'confidence'], approach: 'pressure', effects: { technique: 2, confidence: 1 }, tendencies: { toughness: 1, workEthic: 1 } },
    { id: 'angles-counter', text: 'Sortir des axes et le punir lorsqu’il se découvre.', result: 'Angles trouvés.', focus: ['defense', 'fightIq', 'composure'], approach: 'counter', effects: { defense: 2, fightIq: 1 }, tendencies: { analysis: 2 }, bonus: 1 },
    { id: 'round-scoring', text: 'Gagner chaque reprise au volume sans forcer l’échange.', result: 'Points accumulés.', focus: ['discipline', 'technique', 'composure'], approach: 'scoring', effects: { discipline: 2, composure: 1 }, tendencies: { professionalism: 1, discretion: 1 } },
  ],
  'muay-thai': [
    { id: 'teep-low-kick', text: 'Casser sa marche avec le teep et les low kicks.', result: 'Distance cassée.', focus: ['technique', 'fightIq', 'defense'], approach: 'technical', effects: { technique: 2, fightIq: 1 }, tendencies: { analysis: 1, workEthic: 1 }, bonus: 1 },
    { id: 'clinch-knees', text: 'Entrer au clinch et l’user avec les genoux.', result: 'Clinch imposé.', focus: ['athleticism', 'resilience', 'technique'], approach: 'pressure', effects: { athleticism: 2, resilience: 1 }, tendencies: { toughness: 2 } },
    { id: 'elbow-counter', text: 'Le laisser avancer puis déclencher les coudes en contre.', result: 'Contres tranchants.', focus: ['composure', 'technique', 'confidence'], approach: 'counter', effects: { composure: 2, confidence: 1 }, tendencies: { risk: 1, analysis: 1 } },
  ],
  kickboxing: [
    { id: 'combination-pressure', text: 'Enchaîner poings-pieds pour le maintenir sous pression.', result: 'Combinaisons lancées.', focus: ['technique', 'athleticism', 'confidence'], approach: 'pressure', effects: { technique: 2, athleticism: 1 }, tendencies: { workEthic: 1, toughness: 1 } },
    { id: 'kick-distance', text: 'Contrôler la distance avec les kicks et les déplacements.', result: 'Distance contrôlée.', focus: ['defense', 'technique', 'fightIq'], approach: 'mobility', effects: { defense: 2, fightIq: 1 }, tendencies: { analysis: 1, professionalism: 1 }, bonus: 1 },
    { id: 'counter-scoring', text: 'Le faire rater puis marquer nettement chaque contre.', result: 'Contres marqués.', focus: ['composure', 'fightIq', 'discipline'], approach: 'counter', effects: { composure: 2, discipline: 1 }, tendencies: { discretion: 1, analysis: 1 } },
  ],
  wrestling: [
    { id: 'chain-takedowns', text: 'Enchaîner les attaques de jambes sans lui laisser de répit.', result: 'Chaîne lancée.', focus: ['grappling', 'athleticism', 'resilience'], approach: 'pressure', effects: { grappling: 2, athleticism: 1 }, tendencies: { toughness: 1, workEthic: 1 } },
    { id: 'upper-body-throw', text: 'Gagner les saisies puis chercher la projection du haut du corps.', result: 'Saisies gagnées.', focus: ['technique', 'fightIq', 'grappling'], approach: 'technical', effects: { technique: 2, fightIq: 1 }, tendencies: { analysis: 2 }, bonus: 1 },
    { id: 'mat-control', text: 'Sécuriser les positions et accumuler le contrôle au tapis.', result: 'Contrôle installé.', focus: ['discipline', 'grappling', 'composure'], approach: 'control', effects: { discipline: 2, composure: 1 }, tendencies: { professionalism: 1, discretion: 1 } },
  ],
  bjj: [
    { id: 'guard-sweep', text: 'L’attirer dans ta garde puis construire un balayage.', result: 'Garde active.', focus: ['grappling', 'fightIq', 'technique'], approach: 'grappling', effects: { grappling: 2, fightIq: 1 }, tendencies: { analysis: 2 }, bonus: 1 },
    { id: 'passing-pressure', text: 'Passer sa garde avec une pression constante.', result: 'Passage engagé.', focus: ['grappling', 'athleticism', 'resilience'], approach: 'pressure', effects: { grappling: 2, resilience: 1 }, tendencies: { toughness: 1, workEthic: 1 } },
    { id: 'points-control', text: 'Sécuriser chaque position et construire l’avantage aux points.', result: 'Positions sécurisées.', focus: ['discipline', 'composure', 'fightIq'], approach: 'control', effects: { discipline: 2, composure: 1 }, tendencies: { professionalism: 1, discretion: 1 } },
  ],
  judo: [
    { id: 'grip-kuzushi', text: 'Dominer la garde et provoquer le déséquilibre avant d’attaquer.', result: 'Kuzushi créé.', focus: ['technique', 'fightIq', 'grappling'], approach: 'technical', effects: { technique: 2, fightIq: 1 }, tendencies: { analysis: 2 }, bonus: 1 },
    { id: 'throw-counter', text: 'Le laisser engager puis retourner sa propre attaque.', result: 'Contre préparé.', focus: ['composure', 'defense', 'technique'], approach: 'counter', effects: { composure: 2, defense: 1 }, tendencies: { analysis: 1, discretion: 1 } },
    { id: 'attack-rhythm', text: 'Multiplier les attaques pour lui imposer ton rythme.', result: 'Rythme imposé.', focus: ['athleticism', 'confidence', 'resilience'], approach: 'pressure', effects: { athleticism: 2, confidence: 1 }, tendencies: { toughness: 1, workEthic: 1 } },
  ],
  taekwondo: [
    { id: 'kick-distance', text: 'Garder la longue distance et varier les coups de pied.', result: 'Distance maîtrisée.', focus: ['technique', 'defense', 'athleticism'], approach: 'mobility', effects: { technique: 2, defense: 1 }, tendencies: { analysis: 1, professionalism: 1 }, bonus: 1 },
    { id: 'timing-counter', text: 'Attendre son déclenchement pour marquer en contre.', result: 'Timing trouvé.', focus: ['fightIq', 'composure', 'defense'], approach: 'counter', effects: { fightIq: 2, composure: 1 }, tendencies: { analysis: 2 } },
    { id: 'scoring-volume', text: 'Multiplier les touches rapides pour prendre l’avantage.', result: 'Touches accumulées.', focus: ['athleticism', 'discipline', 'technique'], approach: 'scoring', effects: { athleticism: 2, discipline: 1 }, tendencies: { workEthic: 1, professionalism: 1 } },
  ],
}

function createYouthGalaChoices(style: FightingStyle, opponent: string): CareerChoice[] {
  const plans = youthGalaPlans[style.id] ?? youthGalaPlans.mma
  return plans.map((plan, index) => ({
    id: `youth-gala-${style.id}-${plan.id}`,
    text: plan.text,
    result: plan.result,
    effects: plan.effects,
    resources: { reputation: index === 0 ? 3 : 2, fatigue: index === 0 ? 12 : 9, health: index === 0 ? -2 : -1 },
    tendencies: plan.tendencies,
    combatApproach: plan.approach,
    fight: {
      opponent,
      opponentRating: 55,
      focus: plan.focus,
      bonus: plan.bonus,
      volatility: 0.06,
    },
  }))
}

interface ScenarioSpec {
  title: string
  prompt: string
  commit: string
  balance: string
  refuse: string
  commitResult?: string
  balanceResult?: string
  refuseResult?: string
  commitResources?: ResourceEffects
  balanceResources?: ResourceEffects
  refuseResources?: ResourceEffects
}

const countryScenarios: Record<string, ScenarioSpec> = {
  france: { title: 'Le pôle régional', prompt: 'Un responsable régional vient observer ton club et propose une journée de détection loin de chez toi.', commit: 'Tout organiser pour participer.', balance: 'Demander une autre date au responsable.', refuse: 'Rester auprès du club pour cette fois.' },
  usa: { title: 'Le tournoi hors de l’État', prompt: 'Un tournoi réputé peut te donner de la visibilité, mais le voyage et l’inscription sont entièrement à ta charge.', commit: 'Investir toutes mes économies dans le voyage.', balance: 'Chercher une collecte et des soutiens locaux.', refuse: 'Construire d’abord un palmarès à Orlando.' },
  brazil: { title: 'La sélection de l’autre côté du pays', prompt: 'Une grande équipe organise une détection à plusieurs centaines de kilomètres et ne prend en charge aucun déplacement.', commit: 'Faire le voyage malgré le coût.', balance: 'Envoyer mes combats et demander une présélection.', refuse: 'Continuer à me faire un nom dans ma région.' },
  thailand: { title: 'Le camp des adultes', prompt: 'Une salle reconnue propose de t’intégrer temporairement à un camp où le rythme et les exigences sont ceux des professionnels.', commit: 'Accepter le camp complet.', balance: 'Participer seulement aux séances techniques.', refuse: 'Rester dans mon environnement habituel.' },
  japan: { title: 'Le choix du collectif', prompt: 'Le club scolaire exige que tu représentes exclusivement son équipe pendant toute la saison.', commit: 'Accepter la discipline du groupe.', balance: 'Négocier quelques entraînements extérieurs.', refuse: 'Préserver mon indépendance sportive.' },
  mexico: { title: 'L’affiche du promoteur local', prompt: 'Un promoteur veut te placer sur une affiche populaire face à un adversaire plus expérimenté.', commit: 'Accepter le défi et la visibilité.', balance: 'Demander un adversaire de mon niveau.', refuse: 'Refuser ce raccourci.' },
  uk: { title: 'La tournée des clubs', prompt: 'Une série de rencontres interclubs permettrait de combattre souvent dans plusieurs villes du pays.', commit: 'Participer à toute la tournée.', balance: 'Choisir seulement les étapes importantes.', refuse: 'Rester sur le circuit local.' },
  germany: { title: 'La licence du grand club', prompt: 'Un club mieux structuré te propose une licence, mais exige une présence rigoureuse et de longs déplacements.', commit: 'Rejoindre le grand club.', balance: 'Partager la saison entre les deux structures.', refuse: 'Rester fidèle au club local.' },
  spain: { title: 'Le circuit des régions', prompt: 'Pour être remarqué, il faudrait enchaîner plusieurs compétitions loin de ta ville avec très peu de moyens.', commit: 'Suivre tout le circuit.', balance: 'Sélectionner deux compétitions majeures.', refuse: 'Développer ma réputation localement.' },
  italy: { title: 'Le stage fédéral', prompt: 'La fédération organise un stage très codifié où les places en sélection se jouent parfois sur une seule séance.', commit: 'Me conformer entièrement au programme.', balance: 'Montrer aussi ce qui rend mon style différent.', refuse: 'Continuer avec les méthodes de mon club.' },
  netherlands: { title: 'La salle sans rounds faciles', prompt: 'Une salle réputée accepte de te tester, mais les jeunes y travaillent déjà avec des adultes aguerris.', commit: 'Accepter tous les rounds proposés.', balance: 'Demander une intégration progressive.', refuse: 'Attendre d’être mieux préparé.' },
  portugal: { title: 'La frontière sportive', prompt: 'Ton circuit offre peu d’adversaires. Un club propose de t’emmener régulièrement combattre en Espagne.', commit: 'M’engager sur le circuit étranger.', balance: 'Faire quelques déplacements ciblés.', refuse: 'Aider d’abord la scène locale à grandir.' },
  belgium: { title: 'Le choix du circuit voisin', prompt: 'Trois clubs te proposent des compétitions différentes en France, aux Pays-Bas et en Allemagne.', commit: 'Multiplier les circuits et les règles.', balance: 'Choisir le circuit le plus proche de mon style.', refuse: 'Rester sur les compétitions belges.' },
  ireland: { title: 'Le poids du club', prompt: 'Ton club veut te confier une place importante dans une rencontre face à une équipe rivale historique.', commit: 'Porter les couleurs du club sans hésiter.', balance: 'Accepter avec une préparation adaptée.', refuse: 'Refuser que la rivalité décide pour moi.' },
  poland: { title: 'Le camp national d’hiver', prompt: 'Un camp réputé pour sa dureté promet de tester ceux qui visent vraiment le haut niveau.', commit: 'Suivre le camp jusqu’au bout.', balance: 'Adapter la charge avec prudence.', refuse: 'Préparer la saison autrement.' },
  croatia: { title: 'Combattre au-delà des frontières', prompt: 'Le manque d’adversaires impose un choix : voyager très tôt ou attendre que le circuit local se développe.', commit: 'Chercher immédiatement des combats à l’étranger.', balance: 'Alterner compétitions locales et étrangères.', refuse: 'Grandir avec le circuit national.' },
  switzerland: { title: 'Le prix de la préparation', prompt: 'Une préparation de qualité est accessible, mais son coût absorberait plusieurs mois de revenus.', commit: 'Payer pour les meilleures conditions.', balance: 'Construire un programme plus économique.', refuse: 'Conserver mes ressources pour les compétitions.' },
  china: { title: 'L’école sportive provinciale', prompt: 'Une école sportive propose un encadrement complet, mais contrôlerait presque tout ton emploi du temps.', commit: 'Entrer dans le système provincial.', balance: 'Demander une période d’essai.', refuse: 'Rester dans une salle indépendante.' },
  russia: { title: 'Le centre régional de lutte', prompt: 'Un centre reconnu propose un entraînement très exigeant loin de ta famille et de tes habitudes.', commit: 'Rejoindre le centre immédiatement.', balance: 'Partager mon temps avec mon club actuel.', refuse: 'Rester dans ma ville cette saison.' },
  morocco: { title: 'La chance de combattre en Europe', prompt: 'Un contact propose une compétition en Europe, mais le voyage, les papiers et les frais reposent sur ta famille.', commit: 'Accepter cette chance coûte que coûte.', balance: 'Chercher d’abord un soutien financier.', refuse: 'Continuer à construire mon parcours au Maroc.' },
  algeria: { title: 'Le tournoi de la diaspora', prompt: 'Un club français suit le tournoi d’Alger et remarque ton potentiel. Avant de parler d’installation, il te propose un premier stage de détection à Marseille.', commit: 'Accepter le stage et me confronter à ce nouveau niveau.', balance: 'Demander au club de suivre encore mes prochains combats.', refuse: 'Continuer à progresser sur le circuit algérien.' },
}

const styleScenarios: Record<string, ScenarioSpec> = {
  mma: { title: 'Le premier vrai sparring MMA', prompt: 'Un partenaire transforme chaque transition en menace et révèle les trous entre tes disciplines.', commit: 'Rester dans le rythme jusqu’au bout.', balance: 'Ralentir pour comprendre chaque transition.', refuse: 'Revenir travailler séparément chaque domaine.' },
  boxing: { title: 'Le choix du noble art', prompt: 'Un entraîneur te propose de modifier ta garde pour viser le circuit national, au risque de perdre tes automatismes.', commit: 'Adopter entièrement cette nouvelle école.', balance: 'Mélanger cette méthode avec mon style naturel.', refuse: 'Conserver ma boxe actuelle.' },
  'muay-thai': { title: 'Le passage aux règles complètes', prompt: 'Le club veut désormais t’exposer aux coudes et au clinch prolongé contre des pratiquants plus expérimentés.', commit: 'Entrer immédiatement dans les règles complètes.', balance: 'Ajouter les nouvelles armes progressivement.', refuse: 'Rester encore sur un format plus limité.' },
  kickboxing: { title: 'Changer de règles', prompt: 'Une compétition importante utilise un règlement différent de celui que tu maîtrises habituellement.', commit: 'Adapter tout mon style au règlement.', balance: 'Conserver mes forces et ajuster le minimum.', refuse: 'Attendre une compétition plus adaptée.' },
  wrestling: { title: 'La catégorie supérieure', prompt: 'Le tournoi offre peu d’adversaires dans ta catégorie, mais un tableau très relevé existe juste au-dessus.', commit: 'Monter de catégorie pour combattre.', balance: 'Attendre la pesée avant de décider.', refuse: 'Rester strictement dans ma catégorie.' },
  bjj: { title: 'La division ouverte', prompt: 'On te propose d’entrer dans une division sans limite de poids après ton tournoi habituel.', commit: 'Affronter les gabarits supérieurs.', balance: 'Décider selon mon état après le premier tableau.', refuse: 'Me concentrer sur ma catégorie.' },
  judo: { title: 'Gagner des points ou apprendre', prompt: 'Le calendrier oppose un tournoi rapportant des points à un stage technique avec des champions expérimentés.', commit: 'Choisir le tournoi et les points.', balance: 'Tenter de participer aux deux.', refuse: 'Privilégier le stage technique.' },
  taekwondo: { title: 'Entre points et puissance', prompt: 'Deux entraîneurs te proposent des directions opposées : optimiser le règlement olympique ou développer un style plus complet.', commit: 'Me consacrer au système olympique.', balance: 'Travailler les deux approches.', refuse: 'Explorer une transition vers le pied-poing.' },
}

const originScenarios: Record<string, ScenarioSpec> = {
  'classic-training': { title: 'Les limites de la formation classique', prompt: 'Ton club suit une méthode sûre, mais tu vois des adversaires progresser avec des approches plus modernes.', commit: 'Faire confiance au programme du club.', balance: 'Ajouter discrètement de nouvelles méthodes.', refuse: 'Demander une refonte complète de ma préparation.' },
  'pro-child': { title: 'Le poids du nom', prompt: 'Un organisateur utilise la carrière de ton parent pour promouvoir ton prochain combat.', commit: 'Assumer publiquement cet héritage.', balance: 'Accepter sans centrer la promotion sur ma famille.', refuse: 'Refuser d’utiliser ce nom.' },
  'popular-neighborhood': { title: 'Le héros du quartier', prompt: 'Des plus jeunes commencent à venir te regarder et attendent de toi un comportement exemplaire.', commit: 'Prendre du temps pour les accompagner.', balance: 'Les inviter seulement à certaines séances.', refuse: 'Me concentrer uniquement sur ma carrière.' },
  'academic-prodigy': { title: 'Le prodige doit confirmer', prompt: 'Après des années de domination scolaire, une première compétition adulte remet ton statut en question.', commit: 'Chercher immédiatement les meilleurs adversaires.', balance: 'Monter progressivement de niveau.', refuse: 'Protéger encore mon statut amateur.' },
  'late-reveal': { title: 'Rattraper le temps perdu', prompt: 'Ton entourage veut accélérer ta progression pour compenser les années où personne ne t’avait remarqué.', commit: 'Multiplier les compétitions.', balance: 'Choisir seulement les défis formateurs.', refuse: 'Refuser de courir après le temps.' },
}

const adolescenceScenarios: Record<string, ScenarioSpec> = {
  'model-student': { title: 'La première règle enfreinte', prompt: 'Un entraînement essentiel tombe pendant une obligation scolaire que tu as toujours respectée.', commit: 'Manquer exceptionnellement les cours.', balance: 'Chercher un accord avec les deux responsables.', refuse: 'Respecter mon engagement scolaire.' },
  obsessive: { title: 'La défaite des autres', prompt: 'Un partenaire gagne une place que tu pensais mériter et ton obsession commence à contaminer la salle.', commit: 'Le défier ouvertement.', balance: 'Transformer la jalousie en travail.', refuse: 'Prendre de la distance quelques jours.' },
  observer: { title: 'Prendre la parole', prompt: 'Le groupe attend que quelqu’un exprime un désaccord avec la préparation proposée.', commit: 'Dire clairement ce que j’ai observé.', balance: 'En parler seulement à un proche.', refuse: 'Continuer à observer en silence.' },
  rebel: { title: 'La provocation dehors', prompt: 'Une provocation éclate à la sortie d’un événement. Répondre pourrait détruire les progrès accomplis à la salle.', commit: 'Partir malgré les insultes.', balance: 'Calmer la situation sans reculer.', refuse: 'Répondre à la provocation.' },
  'natural-leader': { title: 'Porter le groupe', prompt: 'Deux jeunes du club se disputent avant une compétition et chacun attend que tu prennes parti.', commit: 'Intervenir et imposer une solution.', balance: 'Les obliger à se parler directement.', refuse: 'Refuser ce rôle de médiateur.' },
  'balanced-life': { title: 'L’équilibre menacé', prompt: 'Tes amis organisent un voyage exactement pendant un camp important.', commit: 'Choisir le camp sans hésiter.', balance: 'Rejoindre mes amis après une partie du camp.', refuse: 'Préserver cette expérience personnelle.' },
}

const externalScenarios: Record<string, ScenarioSpec> = {
  'model-student': { title: 'L’examen décisif', prompt: 'Un examen important est déplacé au lendemain d’une compétition. Ton établissement refuse toute seconde session.', commit: 'Passer l’examen puis rejoindre la compétition.', balance: 'Demander au club de modifier mon engagement.', refuse: 'Manquer l’examen pour combattre.', commitResult: 'Tu enchaînes l’examen et le déplacement sans véritable repos. Les deux engagements sont respectés, au prix d’une fatigue inhabituelle.', balanceResult: 'Le club accepte de modifier une partie de ton programme, mais attend que cette exception ne devienne pas une habitude.', refuseResult: 'Tu choisis la compétition. L’absence scolaire déclenche immédiatement une discussion sérieuse avec ta famille et ton établissement.' },
  obsessive: { title: 'La soirée qui dérape', prompt: 'Lors d’une soirée, un inconnu reconnaît ton visage et cherche à prouver que tu n’es pas aussi fort que ta réputation.', commit: 'Ignorer totalement la provocation.', balance: 'Répondre verbalement sans approcher.', refuse: 'Accepter de lui donner une leçon.', commitResult: 'Tu quittes la soirée sans répondre. La frustration reste présente, mais aucune image ne pourra atteindre ta carrière.', balanceResult: 'L’échange verbal attire les regards avant que tes amis ne séparent le groupe. Quelques téléphones ont déjà commencé à filmer.', refuseResult: 'La confrontation tourne court, mais utiliser ton entraînement hors compétition place désormais ton club dans une situation difficile.' },
  observer: { title: 'Un partenaire humilié', prompt: 'Tu vois un jeune partenaire subir des humiliations répétées à la salle. Personne ne semble vouloir intervenir.', commit: 'Prendre publiquement sa défense.', balance: 'En parler discrètement au responsable.', refuse: 'Observer encore avant d’agir.', commitResult: 'Ton intervention met fin à la scène, mais crée une tension directe avec plusieurs anciens du groupe.', balanceResult: 'Le responsable promet d’intervenir sans révéler ton rôle. Le jeune partenaire ignore encore qui a parlé pour lui.', refuseResult: 'Tu ne fais rien cette fois. Les détails de la scène restent pourtant difficiles à oublier pendant les entraînements suivants.' },
  rebel: {
    title: 'La bagarre en soirée',
    prompt: 'Une bagarre éclate pendant une soirée. Un ami est impliqué et tout le monde sait désormais que tu pratiques un sport de combat.',
    commit: 'M’interposer sans porter un seul coup.',
    balance: 'Éloigner mes proches et appeler la sécurité.',
    refuse: 'Entrer dans la bagarre pour défendre mon ami.',
    commitResult: 'Tu encaisses les provocations et sépares les personnes impliquées sans utiliser ton entraînement contre elles.',
    balanceResult: 'Tu fais sortir tes proches avant que la situation ne devienne incontrôlable. Certains parlent de prudence, d’autres de fuite.',
    refuseResult: 'La bagarre s’arrête rapidement, mais plusieurs téléphones ont filmé la scène. Ton club risque d’en subir les conséquences.',
  },
  'natural-leader': { title: 'Le coéquipier en crise', prompt: 'Un partenaire veut abandonner le sport après une humiliation. Il t’appelle quelques heures avant ton propre entraînement.', commit: 'Annuler ma séance pour rester avec lui.', balance: 'L’emmener à la salle et parler après.', refuse: 'Lui rappeler que chacun doit gérer ses échecs.', commitResult: 'Tu manques ta séance, mais ton partenaire accepte de revenir au club le lendemain.', balanceResult: 'Il t’accompagne à la salle et retrouve progressivement sa place dans le groupe sans interrompre ta préparation.', refuseResult: 'Tu protèges ton entraînement. Ton partenaire ne répond plus aux messages du groupe pendant plusieurs jours.' },
  'balanced-life': { title: 'Le voyage des amis', prompt: 'Tes amis préparent un voyage important pour votre groupe, exactement pendant un stage qui pourrait changer ta saison.', commit: 'Choisir le stage sportif.', balance: 'Partager mon temps entre les deux.', refuse: 'Partir avec mes amis.', commitResult: 'Tu restes au stage pendant que les photos du voyage remplissent ton téléphone. Sportivement, la semaine est excellente.', balanceResult: 'Tu participes à une partie du stage puis rejoins tes amis, sans être totalement présent dans l’un ou l’autre moment.', refuseResult: 'Tu pars avec tes amis et retrouves une vie normale pendant quelques jours. Le club confie cependant ta place à un autre jeune.' },
}

const sponsorThreads: Record<string, string> = {
  'classic-training': 'Le sponsor insiste sur ton image de jeune formé patiemment dans un club traditionnel.',
  'pro-child': 'La marque veut utiliser le nom et les images de ton parent dans toute la campagne.',
  'popular-neighborhood': 'Il s’agit d’un commerce de ton quartier, soutenu par des gens qui te connaissent depuis l’enfance.',
  'academic-prodigy': 'La marque veut raconter ton parcours de prodige repéré dans les compétitions scolaires.',
  'late-reveal': 'Le sponsor présente ton histoire comme celle de celui que personne n’avait vu venir.',
}

const relationshipThreads: Record<string, string> = {
  'model-student': 'Cette personne apprécie ta stabilité, mais comprend mal pourquoi le sport bouleverse désormais ton organisation.',
  obsessive: 'Elle admire ton ambition tout en craignant que rien ne puisse exister à côté de la compétition.',
  observer: 'Ton silence l’intrigue, mais rend parfois tes intentions difficiles à comprendre.',
  rebel: 'Elle connaît les histoires de ton passé et observe la manière dont la salle canalise désormais tes conflits.',
  'natural-leader': 'Elle découvre que beaucoup de personnes comptent déjà sur toi.',
  'balanced-life': 'Votre relation semble compatible avec l’équilibre que tu essaies encore de préserver.',
}

const injuryThreads: Record<string, string> = {
  'specialist-school': 'L’académie craint surtout qu’une interruption te fasse perdre ta place dans son groupe compétition.',
  'mma-mentor': 'Ton mentor pense pouvoir adapter le camp, mais refuse que tu lui caches quoi que ce soit.',
  'national-school': 'Le staff médical national peut intervenir, avec le risque que la sélection apprenne ton état.',
  'neighborhood-club': 'Le club ne possède pas de véritable équipe médicale et chacun donne un avis différent.',
  'elite-academy': 'L’académie dispose de spécialistes, mais une longue absence pourrait coûter ta place.',
  'independent-gym': 'Dans la salle indépendante, la décision finale repose presque entièrement sur toi.',
}

const rivalryThreads: Record<string, string> = {
  'supportive-family': 'Ta famille te demande de ne pas laisser cette rivalité gâcher les sacrifices consentis pour ton parcours.',
  'demanding-parent': 'Ton parent et ta fratrie considèrent cette provocation comme un test que tu n’as pas le droit de perdre.',
  'quiet-family': 'Tes proches restent silencieux, mais suivent chaque message publié sur cette rivalité.',
  'competitive-siblings': 'Ta fratrie transforme immédiatement cette histoire en nouveau défi familial.',
  'sacrificing-family': 'Tes proches craignent que cette rivalité mette en danger tout ce qu’ils ont investi dans ton parcours.',
  'neighborhood-circle': 'Tes amis veulent répondre eux-mêmes et la situation menace de dépasser le cadre sportif.',
}

const entourageScenarios: Record<string, ScenarioSpec> = {
  'supportive-family': { title: 'Le sacrifice du foyer', prompt: 'Tes proches veulent financer un déplacement important en renonçant à une dépense du foyer.', commit: 'Accepter leur aide et les intégrer au projet.', balance: 'Financer une partie moi-même.', refuse: 'Refuser qu’ils se sacrifient davantage.' },
  'demanding-parent': { title: 'Jamais assez bien', prompt: 'Après une bonne performance, ton parent te compare encore aux réussites de ta fratrie.', commit: 'Utiliser cette rivalité pour travailler davantage.', balance: 'Transformer la compétition en soutien mutuel.', refuse: 'Poser des limites claires aux comparaisons.' },
  'quiet-family': { title: 'Le silence des proches', prompt: 'Ta famille te soutient sans poser de questions, mais tu ignores ce qu’elle pense réellement de tes risques.', commit: 'Ouvrir une vraie discussion.', balance: 'Demander seulement leur avis sur les grandes décisions.', refuse: 'Préserver cette distance confortable.' },
  'competitive-siblings': { title: 'La rivalité familiale', prompt: 'Un membre de ta fratrie réussit brillamment dans son propre domaine et la comparaison devient permanente.', commit: 'Utiliser cette rivalité pour travailler davantage.', balance: 'Transformer la compétition en soutien mutuel.', refuse: 'Refuser désormais toute comparaison.' },
  'sacrificing-family': { title: 'Le sacrifice de trop', prompt: 'Ta famille veut financer un déplacement en renonçant à une dépense importante du foyer.', commit: 'Accepter leur sacrifice.', balance: 'Trouver une partie de l’argent moi-même.', refuse: 'Renoncer à la compétition.' },
  'neighborhood-circle': { title: 'La seconde famille', prompt: 'Tes amis veulent t’accompagner partout, mais leur comportement commence à inquiéter les organisateurs.', commit: 'Les défendre publiquement.', balance: 'Fixer des règles strictes.', refuse: 'Les éloigner des compétitions.' },
}

const amateurScenarios: Record<string, ScenarioSpec> = {
  'specialist-school': { title: 'La concurrence de l’académie', prompt: 'Le groupe compétition réduira bientôt son effectif et chaque sparring ressemble désormais à un examen.', commit: 'Dominer les séances pour sécuriser ma place.', balance: 'Progresser sans transformer mes partenaires en ennemis.', refuse: 'Refuser cette pression permanente.' },
  'mma-mentor': { title: 'La confiance du mentor', prompt: 'Ton mentor veut te faire débuter en MMA plus tôt que prévu contre un adversaire polyvalent.', commit: 'Suivre son jugement.', balance: 'Demander un combat supplémentaire dans ma discipline.', refuse: 'Reporter mes débuts en MMA.' },
  'national-school': { title: 'La place en sélection', prompt: 'Une seule place se libère dans le groupe national et la concurrence divise les partenaires d’entraînement.', commit: 'Traiter chaque séance comme une sélection.', balance: 'Rester compétitif sans briser le groupe.', refuse: 'Privilégier ma progression à long terme.' },
  'neighborhood-club': { title: 'Le club manque d’argent', prompt: 'La salle risque de renoncer à une compétition faute de moyens pour déplacer toute l’équipe.', commit: 'Puiser largement dans mes économies pour aider le groupe.', balance: 'Faire un petit don et organiser une collecte locale.', refuse: 'Financer uniquement mon propre déplacement.', commitResources: { money: -250, family: 4, reputation: 3, fatigue: 3 }, balanceResources: { money: -60, morale: 2, reputation: 2 }, refuseResources: { money: -40, reputation: -1, family: -2 } },
  'elite-academy': { title: 'La concurrence interne', prompt: 'L’académie écartera bientôt plusieurs jeunes et chaque sparring ressemble désormais à un examen.', commit: 'Dominer les séances pour sécuriser ma place.', balance: 'Progresser sans transformer les partenaires en ennemis.', refuse: 'Chercher une structure moins impitoyable.' },
  'independent-gym': { title: 'Choisir sans doctrine', prompt: 'Trois entraîneurs de la salle te donnent des conseils contradictoires pour la prochaine compétition.', commit: 'Construire moi-même une méthode hybride.', balance: 'Choisir temporairement un responsable principal.', refuse: 'Suivre uniquement mon instinct.' },
}

function strongestTraits(item: ChoiceItem): [TraitKey, TraitKey] {
  const entries = Object.entries(item.effects)
    .filter(([, value]) => (value ?? 0) > 0)
    .sort(([, first], [, second]) => (second ?? 0) - (first ?? 0))
    .map(([key]) => key as TraitKey)

  return [entries[0] ?? 'resilience', entries[1] ?? 'discipline']
}

function personalizedEvent(
  id: string,
  year: 1 | 2,
  category: CareerCategory,
  item: ChoiceItem,
  spec: ScenarioSpec,
  tendencies: [TendencyEffects, TendencyEffects, TendencyEffects],
  timeCost = 1,
): CareerEvent {
  const [focus, secondary] = strongestTraits(item)
  const commitEffects = { [focus]: 3, [secondary]: 1 } as TraitEffects
  const balanceEffects = { [focus]: 1, fightIq: 2, composure: 1 } as TraitEffects
  const refuseEffects = { confidence: 2, resilience: 1, [secondary]: -1 } as TraitEffects

  return {
    id,
    year,
    category,
    title: spec.title,
    prompt: spec.prompt,
    timeCost,
    choices: [
      { id: `${id}-commit`, text: spec.commit, result: spec.commitResult ?? 'Tu assumes pleinement cette direction. Elle commence à modifier la manière dont les autres perçoivent ton parcours.', effects: commitEffects, resources: spec.commitResources ?? { fatigue: 4, reputation: 2 }, tendencies: tendencies[0] },
      { id: `${id}-balance`, text: spec.balance, result: spec.balanceResult ?? 'Tu cherches une voie intermédiaire. Le résultat est moins spectaculaire, mais laisse davantage de portes ouvertes.', effects: balanceEffects, resources: spec.balanceResources ?? { morale: 2, reputation: 1 }, tendencies: tendencies[1] },
      { id: `${id}-refuse`, text: spec.refuse, result: spec.refuseResult ?? 'Tu refuses que cette opportunité définisse seule ton avenir. Certaines portes se ferment, d’autres restent à construire.', effects: refuseEffects, resources: spec.refuseResources ?? { reputation: -1, family: 1 }, tendencies: tendencies[2] },
    ],
  }
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)]
}

function shuffled<T>(items: T[]): T[] {
  return [...items].sort(() => random() - 0.5)
}

function randomFighterNames(country: Country, count: number): string[] {
  const combinations = country.firstNames.flatMap((firstName) =>
    country.lastNames.map((lastName) => `${firstName} ${lastName}`),
  )
  return shuffled(combinations).slice(0, count)
}

function createStreetFightEvent(
  number: number,
  opponent: string,
  location: string,
  opponentRating: number,
): CareerEvent {
  return {
    id: `street-fight-${number}`,
    year: number <= 2 ? 1 : 2,
    category: 'Sport',
    eventType: 'fight',
    competitionName: 'Circuit clandestin',
    title: number === 1 ? 'Le premier cercle' : number === 2 ? 'La réputation traverse le quartier' : 'Le combat qui attire les regards',
    prompt: number === 1
      ? `🥊 Dans ${location}, les téléphones forment un cercle autour de toi. ${opponent} enlève sa veste et s'avance. Aucun arbitre, aucune reprise : le combat s'arrêtera quand l'un de vous ne pourra plus continuer.`
      : number === 2
        ? `🩸 La vidéo du premier affrontement a circulé. ${opponent}, plus expérimenté, vient défendre sa réputation dans ${location}. La foule veut du sang, mais une blessure sérieuse pourrait briser ta trajectoire.`
        : `🔥 Plusieurs centaines de personnes entourent ${location}. ${opponent} est le nom le plus redouté du circuit clandestin. Au fond de la foule, un homme en costume observe sans filmer.`,
    timeCost: 2,
    choices: [
      {
        id: `street-fight-${number}-pressure`,
        text: 'Lui imposer une pression brutale et ne jamais reculer.',
        result: 'La foule se resserre à chaque échange.',
        fight: { opponent, opponentRating, focus: ['athleticism', 'resilience', 'confidence'], bonus: 1, volatility: 0.2 },
        combatApproach: 'pressure',
        effects: { athleticism: 2, resilience: 1 },
        resources: { health: -4, fatigue: 9 },
        tendencies: { toughness: 2, risk: 2, infamy: 1 },
        winEffects: { notoriety: 5 + number, popularity: 2 },
        lossEffects: { notoriety: 2 + number, resilience: 2 },
        winResources: { reputation: 4 + number, morale: 5 },
        lossResources: { health: -6, reputation: 1, morale: -4 },
        winResult: `Victoire sauvage : ${opponent} s'effondre et la vidéo envahit les téléphones du quartier.`,
        lossResult: `Défaite sanglante : ${opponent} l'emporte, mais personne n'oublie que tu as refusé d'abandonner.`,
      },
      {
        id: `street-fight-${number}-smart`,
        text: 'Rester lucide, le faire rater puis frapper au moment juste.',
        result: 'Tu refuses de confondre courage et précipitation.',
        fight: { opponent, opponentRating, focus: ['defense', 'fightIq', 'composure'], bonus: 3, volatility: 0.12 },
        combatApproach: 'counter',
        effects: { defense: 2, fightIq: 2, composure: 1 },
        resources: { health: -2, fatigue: 6 },
        tendencies: { analysis: 2, professionalism: 1 },
        winEffects: { notoriety: 3 + number, popularity: 1 },
        lossEffects: { notoriety: 1 + number, resilience: 1 },
        winResources: { reputation: 3 + number, morale: 4 },
        lossResources: { health: -4, morale: -3 },
        winResult: `Victoire maîtrisée : tu neutralises ${opponent} sans te laisser aspirer par le chaos.`,
        lossResult: `Défaite : ton plan était juste, mais ${opponent} a fini par imposer la violence de l'affrontement.`,
      },
      {
        id: `street-fight-${number}-spectacle`,
        text: 'Chercher le geste spectaculaire qui fera exploser la vidéo.',
        result: 'Toute la foule lève son téléphone.',
        fight: { opponent, opponentRating, focus: ['technique', 'confidence', 'athleticism'], bonus: -1, volatility: 0.42 },
        combatApproach: 'power',
        effects: { technique: 1, confidence: 2 },
        resources: { health: -5, fatigue: 10 },
        tendencies: { media: 2, risk: 3, infamy: 2 },
        winEffects: { notoriety: 8 + number, popularity: 4 },
        lossEffects: { notoriety: 4 + number, resilience: 1 },
        winResources: { reputation: 5 + number, morale: 7 },
        lossResources: { health: -8, reputation: -2, morale: -6 },
        winResult: `KO viral : ${opponent} tombe net et ton nom sort brutalement du quartier.`,
        lossResult: `Le geste échoue et ${opponent} te punit. La séquence devient virale, mais pas pour la raison espérée.`,
      },
    ],
  }
}

function buildStreetFightCareerEvents(background: CareerBackground): CareerEvent[] {
  const [firstOpponent, secondOpponent, lastOpponent, cageOpponent] = randomFighterNames(background.country, 4)
  const locations = shuffled([
    `un parking souterrain de ${background.homeCity}`,
    `l'arrière-cour d'un entrepôt de ${background.homeCity}`,
    `un terrain grillagé à la périphérie de ${background.homeCity}`,
  ])

  return [
    {
      id: 'street-code',
      year: 1,
      category: 'Personnel',
      title: 'Une autre école du combat',
      prompt: `Le Petit club de quartier ferme tôt et manque de matériel. La bande te parle d'affrontements clandestins où personne ne demande de licence. Ce n'est pas un cursus amateur : ici, la réputation se gagne devant les téléphones et le béton.`,
      timeCost: 1,
      choices: [
        { id: 'street-code-fearless', text: 'Accepter ce monde et promettre de ne jamais reculer.', result: 'Le quartier comprend que tu es prêt à mettre ton nom en jeu.', effects: { confidence: 3, resilience: 2, discipline: -1 }, resources: { reputation: 3, family: -3 }, tendencies: { risk: 3, toughness: 2, infamy: 1 } },
        { id: 'street-code-calculated', text: 'Accepter, mais étudier chaque adversaire avant de combattre.', result: 'Tu entres dans ce monde sans lui abandonner toute ta lucidité.', effects: { fightIq: 3, composure: 2, confidence: 1 }, resources: { reputation: 1, family: -1 }, tendencies: { analysis: 2, risk: 1 } },
        { id: 'street-code-camera', text: 'Accepter seulement si les combats peuvent faire connaître ton nom.', result: 'Dès le départ, tu comprends que les images peuvent valoir autant que les coups.', effects: { popularity: 3, notoriety: 2, confidence: 1 }, resources: { reputation: -1 }, tendencies: { media: 3, risk: 2, infamy: 1 } },
      ],
    },
    createCombatArchetypeEvent(background.style),
    createStreetFightEvent(1, firstOpponent, locations[0], 48),
    {
      id: 'street-video-circulates',
      year: 1,
      category: 'Médias',
      title: 'La vidéo sort du quartier',
      prompt: 'Le montage du combat circule sans ton accord. On distingue ton visage, ton club et les cris de la foule. Tu peux subir cette exposition ou commencer à la contrôler.',
      timeCost: 1,
      choices: [
        { id: 'street-video-own-it', text: 'Partager la vidéo et revendiquer le combat.', result: `Ton nom se diffuse vite, avec toute la controverse qui l'accompagne.`, effects: { notoriety: 6, popularity: 3, discipline: -1 }, resources: { reputation: -3, family: -2 }, tendencies: { media: 3, infamy: 2, risk: 1 } },
        { id: 'street-video-training', text: 'Répondre avec des images de travail au club.', result: 'La violence attire les regards ; ton sérieux commence à retenir leur attention.', effects: { notoriety: 3, discipline: 2, technique: 1 }, resources: { reputation: 2, fatigue: 3 }, tendencies: { media: 1, professionalism: 2 } },
        { id: 'street-video-silence', text: 'Ne rien publier et laisser la rumeur grandir.', result: `Ton silence rend le récit plus mystérieux, mais tu n'en contrôles pas la version.`, effects: { notoriety: 2, composure: 2 }, resources: { reputation: -1 }, tendencies: { discretion: 2, infamy: 1 } },
      ],
    },
    createStreetFightEvent(2, secondOpponent, locations[1], 52),
    {
      id: 'street-body-warning',
      year: 2,
      category: 'Santé',
      title: `Le corps présente l'addition`,
      prompt: 'Une arcade reste gonflée et tes côtes tirent à chaque inspiration. Le prochain affrontement est déjà annoncé, mais personne autour de toi ne possède de diplôme médical.',
      timeCost: 1,
      choices: [
        { id: 'street-body-doctor', text: 'Payer un médecin et repousser les séances dures.', result: `Tu perds un peu d'élan, mais tu protèges la suite de ton histoire.`, effects: { discipline: 2, fightIq: 1 }, resources: { money: -180, health: 12, fatigue: -8, reputation: -1 }, tendencies: { professionalism: 3, analysis: 1 } },
        { id: 'street-body-club', text: 'Faire confiance au coach du petit club et alléger une semaine.', result: 'Les douleurs diminuent sans disparaître complètement.', effects: { resilience: 2 }, resources: { money: -35, health: 6, fatigue: -4 }, tendencies: { toughness: 1, familyFirst: 1 } },
        { id: 'street-body-hide', text: `Cacher la douleur pour ne pas perdre l'affiche.`, result: 'Ta réputation monte, mais ton corps entre abîmé dans la suite.', effects: { confidence: 2, discipline: -2 }, resources: { health: -5, fatigue: 5, reputation: 3 }, tendencies: { risk: 3, toughness: 2 } },
      ],
    },
    createStreetFightEvent(3, lastOpponent, locations[2], 56),
    {
      id: 'street-agent-scout',
      year: 2,
      category: 'Sport',
      title: `L'homme au fond de la foule`,
      prompt: `Un agent curieux des combats de rue vous a repéré lors de votre dernier combat. Il aimerait vous voir à l'œuvre dans une vraie cage. Il organise une audition privée face à ${cageOpponent}, un jeune combattant passé par le circuit amateur.`,
      timeCost: 1,
      choices: [
        { id: 'street-agent-immediate', text: 'Accepter immédiatement et compter sur son instinct.', result: `L'agent apprécie ton audace, mais la cage possède des règles que le béton ignore.`, effects: { confidence: 2, notoriety: 2 }, resources: { morale: 4, fatigue: 4 }, tendencies: { risk: 2, toughness: 1 }, fightPreparation: 1 },
        { id: 'street-agent-prepare', text: 'Demander six semaines pour apprendre les règles et la défense de lutte.', result: 'Pour la première fois, ton talent clandestin reçoit une véritable structure.', effects: { grappling: 3, defense: 2, fightIq: 2 }, resources: { money: -120, fatigue: 10, reputation: 2 }, tendencies: { professionalism: 3, analysis: 2 }, fightPreparation: 7 },
        { id: 'street-agent-negotiate', text: `Exiger que le club et la bande soient associés à l'opportunité.`, result: `L'agent accepte, à condition que tu prouves que ton entourage ne contrôlera pas ta carrière.`, effects: { popularity: 2, composure: 1 }, resources: { family: 5, reputation: -1, fatigue: 5 }, tendencies: { familyFirst: 3, media: 1 }, fightPreparation: 3 },
      ],
    },
    {
      id: 'street-cage-audition',
      year: 2,
      category: 'Sport',
      eventType: 'fight',
      competitionName: 'Audition professionnelle privée',
      title: 'Prouver sa valeur dans une vraie cage',
      prompt: `La porte de la cage se referme. Cette fois, un arbitre, des gants réglementaires et des rounds existent. ${cageOpponent} sait lutter, gérer la distance et exploiter les erreurs que les combats de rue pardonnaient.`,
      timeCost: 2,
      choices: [
        { id: 'street-cage-pressure', text: 'Transformer la cage en piège et imposer la pression du quartier.', result: 'Tu cherches à rendre ce cadre nouveau aussi inconfortable que tes anciens combats.', fight: { opponent: cageOpponent, opponentRating: 58, focus: ['athleticism', 'resilience', 'confidence'], bonus: 1, volatility: 0.22 }, combatApproach: 'pressure', effects: { athleticism: 2, resilience: 1 }, resources: { fatigue: 9 }, tendencies: { toughness: 2, risk: 1 }, winEffects: { notoriety: 7, popularity: 3 }, lossEffects: { notoriety: 2, fightIq: 2 }, winResult: `Victoire : l'agent voit un combattant capable de transférer sa violence dans un cadre professionnel.`, lossResult: `Défaite : les règles ont révélé tes lacunes, mais l'agent a également vu un potentiel brut rare.` },
        { id: 'street-cage-wrestling', text: 'Rester discipliné, défendre les amenées au sol et gagner les positions.', result: 'Tu montres que tu peux apprendre autre chose que le chaos.', fight: { opponent: cageOpponent, opponentRating: 58, focus: ['grappling', 'defense', 'fightIq'], bonus: 4, volatility: 0.12 }, combatApproach: 'control', effects: { grappling: 2, defense: 2, fightIq: 1 }, resources: { fatigue: 7 }, tendencies: { analysis: 2, professionalism: 2 }, winEffects: { notoriety: 5, discipline: 2 }, lossEffects: { notoriety: 1, resilience: 2 }, winResult: `Victoire tactique : l'agent comprend que tu n'es plus seulement un combattant de rue.`, lossResult: `Défaite serrée : ta discipline surprend l'agent, qui envisage un contrat de développement.` },
        { id: 'street-cage-finish', text: `Chercher un finish spectaculaire pour forcer l'agent à sortir le contrat.`, result: `Tu mises tout sur l'image que laissera cette audition.`, fight: { opponent: cageOpponent, opponentRating: 58, focus: ['technique', 'confidence', 'athleticism'], bonus: 0, volatility: 0.38 }, combatApproach: 'power', effects: { technique: 2, confidence: 2 }, resources: { health: -3, fatigue: 10 }, tendencies: { media: 2, risk: 3, infamy: 1 }, winEffects: { notoriety: 10, popularity: 4 }, lossEffects: { notoriety: 3, resilience: 1 }, winResult: `Finish spectaculaire : avant même l'ouverture de la cage, l'agent sait qu'il vous fera signer.`, lossResult: `Le finish n'arrive pas et tu perds l'audition. Ton audace lui donne néanmoins envie de tenter un pari.` },
      ],
    },
    {
      id: 'street-first-pro-contract',
      year: 2,
      category: 'Finances',
      title: 'Le premier contrat professionnel',
      prompt: `Après l'audition, l'agent revient avec une offre de cinq combats chez Hexa Combat. Le salaire de départ reste modeste, mais ce contrat transforme officiellement votre trajectoire clandestine en carrière professionnelle.`,
      timeCost: 1,
      choices: [
        { id: 'street-contract-sign', text: 'Signer les cinq combats et entrer immédiatement chez les professionnels.', result: 'Le stylo touche le papier : votre prochain combat comptera dans un palmarès professionnel.', effects: { discipline: 3, notoriety: 4, confidence: 3 }, resources: { money: 1200, reputation: 6, family: 3 }, tendencies: { professionalism: 3, workEthic: 2 }, startsProfessionalCareer: true, activatesContract: true, opensMmaPath: true, newStyleId: 'mma', newCareerLevelId: 'mma-small-promotion', newPath: 'Hexa Combat · contrat professionnel de 5 combats' },
        { id: 'street-contract-negotiate', text: 'Négocier un meilleur salaire contre une clause de résultat stricte.', result: `L'agent obtient davantage, mais deux défaites pourraient désormais fermer la porte très vite.`, effects: { notoriety: 5, confidence: 3, discipline: 1 }, resources: { money: 2200, reputation: 4, family: 2 }, tendencies: { risk: 2, media: 1, professionalism: 2 }, startsProfessionalCareer: true, activatesContract: true, opensMmaPath: true, newStyleId: 'mma', newCareerLevelId: 'mma-small-promotion', newPath: 'Hexa Combat · contrat professionnel à clause de résultat' },
        { id: 'street-contract-refuse', text: `Refuser : vous voulez d'abord devenir un vrai combattant amateur.`, result: `L'agent respecte la décision et promet de revenir après plusieurs combats officiels.`, effects: { discipline: 3, fightIq: 2, notoriety: -2 }, resources: { reputation: 2, family: 2 }, tendencies: { analysis: 2, professionalism: 2 }, opensMmaPath: true, newStyleId: 'mma', newCareerLevelId: 'mma-amateur-local', newPath: 'Reconstruction amateur MMA · licence officielle' },
      ],
    },
  ]
}

function localizeFightEvent(
  event: CareerEvent,
  city: string,
  venue: string,
  opponent: string,
  title: string,
  prompt: string,
  participationCost: number,
  exceptionalPrize = false,
): CareerEvent {
  return {
    ...event,
    title,
    prompt,
    choices: event.choices.map((choice) => ({
      ...choice,
      result: `${choice.result} Le public de ${city} réagit à chaque échange.`,
      resources: choice.fight
        ? { ...choice.resources, money: (choice.resources?.money ?? 0) - participationCost }
        : choice.resources,
      fight: choice.fight ? {
        ...choice.fight,
        opponent: `${opponent} · ${venue}`,
        prizeChance: exceptionalPrize ? 0.12 : undefined,
        prizeMoney: exceptionalPrize ? 200 : undefined,
      } : undefined,
    })),
  }
}

const registrationCosts: Record<string, number> = {
  mma: 45,
  boxing: 20,
  'muay-thai': 30,
  kickboxing: 35,
  wrestling: 15,
  bjj: 80,
  judo: 20,
  taekwondo: 25,
}

const complementarySports: Record<string, [string, string]> = {
  mma: ['Boxe anglaise', 'Jiu-jitsu brésilien'],
  boxing: ['Jiu-jitsu brésilien', 'Lutte'],
  'muay-thai': ['Lutte', 'Jiu-jitsu brésilien'],
  kickboxing: ['Jiu-jitsu brésilien', 'Lutte'],
  wrestling: ['Boxe anglaise', 'Muay-thaï'],
  bjj: ['Boxe anglaise', 'Lutte'],
  judo: ['Boxe anglaise', 'Jiu-jitsu brésilien'],
  taekwondo: ['Lutte', 'Jiu-jitsu brésilien'],
}

function createTrainingCamp(background: CareerBackground): CareerEvent {
  const category = background.physical.weightClass.title
  return {
    id: 'first-training-camp',
    year: 1,
    category: 'Sport',
    title: 'Le premier vrai camp',
    prompt: `🥊 Quatre semaines avant la compétition, le coach organise un camp pour ta catégorie ${category}. À ${Math.round(background.physical.naturalWeightKg)} kg au naturel, tu dois aussi rejoindre la limite des ${Math.round(background.physical.competitionWeightKg)} kg sans arriver vidé.`,
    timeCost: 0,
    choices: [
      { id: 'camp-technique', text: `Payer des séances techniques individuelles de ${background.style.shortName}.`, result: 'Le coach corrige des détails invisibles jusque-là, mais ces séances entament sérieusement tes économies.', effects: { technique: 3, fightIq: 2 }, resources: { money: -120, fatigue: 6 }, tendencies: { analysis: 1, workEthic: 1 } },
      { id: 'camp-conditioning', text: 'Suivre le programme collectif de cardio et de préparation physique.', result: 'Les répétitions sont ingrates, mais ton corps tient mieux lorsque les séances s’allongent.', effects: { athleticism: 3, resilience: 2 }, resources: { money: -45, fatigue: 12 }, tendencies: { toughness: 1, workEthic: 2 } },
      { id: 'camp-simulation', text: 'Multiplier les simulations de combat avec les partenaires du club.', result: 'Les rounds durs te rapprochent de la réalité, au prix de quelques douleurs avant le jour du combat.', effects: { defense: 2, composure: 2, fightIq: 1 }, resources: { money: -25, health: -3, fatigue: 9 }, tendencies: { professionalism: 1, risk: 1 } },
    ],
  }
}

function createPhysicalPreparation(background: CareerBackground): CareerEvent {
  return {
    id: 'regional-physical-prep',
    year: 2,
    category: 'Sport',
    title: 'Six semaines pour être prêt',
    prompt: `🏋️ Le championnat régional approche. Le préparateur veut construire un cycle adapté à tes ${background.physical.heightCm} cm et à la catégorie ${background.physical.weightClass.title}. Tu ne peux pas tout travailler avec la même intensité.`,
    timeCost: 0,
    choices: [
      { id: 'prep-cardio', text: 'Prioriser le cardio spécifique et la répétition des efforts.', result: 'Les séances deviennent longues et méthodiques. Tu récupères mieux entre les séquences intenses.', effects: { athleticism: 2, resilience: 3, discipline: 1 }, resources: { money: -90, fatigue: 10 }, tendencies: { workEthic: 2 } },
      { id: 'prep-power', text: 'Développer la force et l’explosivité avec un préparateur.', result: 'Tu gagnes en puissance, mais la charge lourde oblige le club à surveiller ta récupération.', effects: { athleticism: 4, confidence: 1 }, resources: { money: -160, fatigue: 14, health: -2 }, tendencies: { toughness: 1, risk: 1 } },
      { id: 'prep-weight', text: 'Miser sur la récupération, la mobilité et une descente de poids progressive.', result: 'La préparation paraît moins spectaculaire, mais la balance ne devient pas un combat supplémentaire.', effects: { discipline: 3, composure: 2, defense: 1 }, resources: { money: -70, health: 4, fatigue: -5 }, tendencies: { professionalism: 2, analysis: 1 } },
    ],
  }
}

export function createCrossTrainingEvent(background: CareerBackground, attempt = 1): CareerEvent {
  const [firstSport, secondSport] = complementarySports[background.style.id] ?? ['Jiu-jitsu brésilien', 'Boxe anglaise']
  const withArticle = (sport: string) => `${sport === 'Jiu-jitsu brésilien' ? 'le' : 'la'} ${sport}`

  return {
    id: `cross-training-offer-${attempt}`,
    year: 2,
    category: 'Sport',
    title: 'Élargir son arsenal',
    prompt: `🔀 Ton emploi du temps permet d’ajouter deux séances hebdomadaires à côté du ${background.style.shortName}. Cette seconde discipline ralentira ta spécialisation, mais pourrait préparer une future transition vers le MMA.`,
    timeCost: 0,
    choices: [
      {
        id: 'cross-train-first',
        text: `Commencer ${withArticle(firstSport)}.`,
        result: 'Nouvel apprentissage.',
        effects: { fightIq: 4, defense: 3, technique: -1 },
        resources: { money: -110, fatigue: 12, morale: 2 },
        tendencies: { versatility: 6, analysis: 2 },
        secondarySport: firstSport,
        opensMmaPath: true,
      },
      {
        id: 'cross-train-second',
        text: `Commencer ${withArticle(secondSport)}.`,
        result: 'Nouvel apprentissage.',
        effects: { athleticism: 3, fightIq: 3, technique: -1 },
        resources: { money: -90, fatigue: 14, health: -2 },
        tendencies: { versatility: 6, toughness: 1 },
        secondarySport: secondSport,
        opensMmaPath: true,
      },
      {
        id: 'stay-specialized',
        text: `Rester exclusivement en ${background.style.shortName}.`,
        result: 'Spécialisation maintenue.',
        effects: { technique: 4, discipline: 2, fightIq: 1 },
        resources: { fatigue: -3, morale: 1 },
        tendencies: { specialization: 5, workEthic: 1 },
      },
    ],
  }
}

function createMediaBreakthroughEvent(background: CareerBackground): CareerEvent {
  return {
    id: 'media-breakthrough',
    year: 2,
    category: 'Médias',
    title: 'Les regards se tournent',
    prompt: `🎙️ Avant le championnat régional de ${background.style.shortName}, un média local te propose une première vraie exposition. Cette séquence peut faire connaître ton nom bien au-delà de tes résultats sportifs.`,
    timeCost: 0,
    choices: [
      {
        id: 'press-trash-talk',
        text: 'Provoquer directement les favoris pendant la conférence.',
        result: 'Provocation virale.',
        effects: { notoriety: 14, popularity: 5, confidence: 3, composure: -2 },
        resources: { reputation: -4, morale: 3 },
        tendencies: { media: 4, risk: 3, infamy: 3 },
      },
      {
        id: 'planned-bad-buzz',
        text: 'Créer volontairement une polémique sur les réseaux.',
        result: 'Bad buzz.',
        effects: { notoriety: 18, popularity: 3, discipline: -3, composure: -2 },
        resources: { reputation: -8, family: -4, morale: -2 },
        tendencies: { media: 5, risk: 4, infamy: 5 },
      },
      {
        id: 'charity-action',
        text: 'Organiser une action caritative avec une association locale.',
        result: 'Buzz positif.',
        effects: { notoriety: 10, popularity: 6, composure: 2 },
        resources: { money: -140, reputation: 7, family: 4, fatigue: 3 },
        tendencies: { media: 2, professionalism: 2, familyFirst: 1 },
      },
      {
        id: 'training-content',
        text: 'Montrer régulièrement les coulisses de l’entraînement.',
        result: 'Audience croissante.',
        effects: { notoriety: 8, popularity: 4, discipline: 1 },
        resources: { reputation: 3, fatigue: 5 },
        tendencies: { media: 3, workEthic: 1 },
      },
    ],
  }
}

export function buildCareerEvents(background: CareerBackground): CareerEvent[] {
  if (isStreetFightBackground(background)) return buildStreetFightCareerEvents(background)

  const events: CareerEvent[] = careerEvents.map((event) => ({
    ...event,
    choices: event.choices.map((choice) => ({ ...choice, fight: choice.fight ? { ...choice.fight } : undefined })),
    winChoices: event.winChoices?.map((choice) => ({ ...choice })),
    lossChoices: event.lossChoices?.map((choice) => ({ ...choice })),
  }))

  const availableCities = shuffled(background.country.cities.filter((city) => city !== background.homeCity))
  const firstCity = availableCities[0] ?? background.country.cities[0]
  const shortNoticeCity = availableCities[1] ?? availableCities[0] ?? background.country.cities[0]
  const regionalCity = availableCities[2] ?? availableCities[0] ?? background.country.cities[0]
  const venueFor = venueTemplates[background.country.id] ?? ((city: string) => `centre sportif de ${city}`)
  const competition = competitionLabels[background.style.id] ?? `compétition de ${background.style.shortName}`
  const locale = getCompetitionLocale(background.country, background.style)
  const registrationCost = registrationCosts[background.style.id] ?? 30
  const [firstOpponent, secondOpponent, regionalOpponent] = randomFighterNames(background.country, 3)

  events[0] = personalizedEvent('country-story', 1, 'Personnel', background.country, countryScenarios[background.country.id], [{ risk: 1, professionalism: 1 }, { analysis: 1 }, { familyFirst: 1, specialization: 1 }])
  events[0] = { ...events[0], prompt: `${events[0].prompt} À ${background.homeCity}, cette décision devient rapidement le sujet principal du club et de ta famille.` }
  events[2] = personalizedEvent('style-story', 1, 'Sport', background.style, styleScenarios[background.style.id], [{ specialization: 2, risk: 1 }, { analysis: 1, versatility: 1 }, { professionalism: 1 }], 2)
  events[3] = personalizedEvent('origin-story', 1, 'Personnel', background.origin, originScenarios[background.origin.id], [{ workEthic: 2 }, { analysis: 1, professionalism: 1 }, { risk: 1, familyFirst: 1 }])
  events[4] = localizeFightEvent(
    events[4],
    firstCity,
    venueFor(firstCity),
    firstOpponent,
    `${locale.regionalChampionship} — ${firstCity}`,
    `La première étape du ${locale.regionalChampionship} se déroule au ${venueFor(firstCity)}. Face à ${firstOpponent}, le rythme est plus élevé que tout ce que tu avais connu à ${background.homeCity}.`,
    registrationCost + 30,
  )
  events[6] = personalizedEvent('adolescence-story', 1, 'Personnel', background.adolescence, adolescenceScenarios[background.adolescence.id], [{ workEthic: 1, risk: 1 }, { analysis: 1, professionalism: 1 }, { familyFirst: 1 }], 2)
  events[7] = localizeFightEvent(
    events[7],
    shortNoticeCity,
    venueFor(shortNoticeCity),
    secondOpponent,
    `${competition} à ${shortNoticeCity}`,
    `${secondOpponent} impose son rythme dès le début au ${venueFor(shortNoticeCity)}. Quel plan de ${background.style.shortName} adoptes-tu ?`,
    0,
  )
  events[7] = { ...events[7], choices: createYouthGalaChoices(background.style, `${secondOpponent} · ${venueFor(shortNoticeCity)}`) }
  events[8] = personalizedEvent(
    'external-story',
    2,
    'Personnel',
    background.adolescence,
    externalScenarios[background.adolescence.id],
    [{ professionalism: 1, familyFirst: 1 }, { analysis: 1, discretion: 1 }, { risk: 2 }],
    2,
  )
  events[9] = personalizedEvent('entourage-story', 2, 'Famille', background.entourage, entourageScenarios[background.entourage.id], [{ familyFirst: 2 }, { professionalism: 1, familyFirst: 1 }, { specialization: 1 }], 2)
  events[10] = { ...events[10], prompt: `${events[10].prompt} ${sponsorThreads[background.origin.id]}` }
  events[11] = { ...events[11], prompt: `${events[11].prompt} ${relationshipThreads[background.adolescence.id]}` }
  events[12] = { ...events[12], prompt: `${events[12].prompt} ${injuryThreads[background.amateurStart.id]}` }
  events[13] = localizeFightEvent(
    events[13],
    regionalCity,
    venueFor(regionalCity),
    regionalOpponent,
    `Qualifications · ${locale.nationalChampionship} — ${regionalCity}`,
    `Les qualifications du ${locale.nationalChampionship} se disputent au ${venueFor(regionalCity)}. ${regionalOpponent} fait partie des favoris et plusieurs combats peuvent s’enchaîner dans la journée.`,
    registrationCost + 100,
    true,
  )
  events[14] = { ...events[14], prompt: `${events[14].prompt} ${rivalryThreads[background.entourage.id]}` }
  events[15] = personalizedEvent('amateur-story', 2, 'Sport', background.amateurStart, amateurScenarios[background.amateurStart.id], [{ specialization: 2, workEthic: 1 }, { versatility: 1, analysis: 1 }, { risk: 1 }])

  const firstYearStories = shuffled([...events.slice(0, 4), events[6]])
  const secondYearStories = shuffled([
    events[8],
    events[9],
    events[10],
    events[11],
    events[12],
    createCrossTrainingEvent(background),
    createMediaBreakthroughEvent(background),
  ])
  const closingStories = shuffled([events[14], events[15], ...secondYearStories.slice(3)])
  const rareYouthCamp = random() < 0.45
    ? (random() < 0.5 ? createTrainingCamp(background) : createPhysicalPreparation(background))
    : null
  const orderedEvents = [
    firstYearStories[0],
    firstYearStories[1],
    createCombatArchetypeEvent(background.style),
    events[4],
    firstYearStories[2],
    ...(rareYouthCamp ? [rareYouthCamp] : []),
    events[7],
    secondYearStories[0],
    secondYearStories[1],
    events[13],
    closingStories[0],
  ]
  const usedIds = new Set<string>()

  return dedupeCareerEvents(orderedEvents.filter((event) => {
    if (usedIds.has(event.id)) return false
    usedIds.add(event.id)
    return true
  }))
}
