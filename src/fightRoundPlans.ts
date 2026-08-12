import type { CombatApproach } from './careerData'
import type { TraitKey } from './gameData'

export interface RoundPlanChoice {
  text: string
  effects: Partial<Record<TraitKey, number>>
  focus: TraitKey[]
  combatApproach: CombatApproach
  aggressive?: boolean
}

export interface RoundPlan {
  prompt: string
  choices: RoundPlanChoice[]
}

type RoundRow = [prompt: string, first: string, second: string, third: string]

const approachProfiles: Record<CombatApproach, Pick<RoundPlanChoice, 'effects' | 'focus'>> = {
  power: { effects: { athleticism: 2, confidence: 1 }, focus: ['athleticism', 'technique', 'confidence'] },
  pressure: { effects: { resilience: 2, athleticism: 1 }, focus: ['resilience', 'athleticism', 'confidence'] },
  mobility: { effects: { defense: 2, technique: 1 }, focus: ['defense', 'technique', 'athleticism'] },
  counter: { effects: { fightIq: 2, defense: 1 }, focus: ['fightIq', 'defense', 'composure'] },
  scoring: { effects: { discipline: 2, technique: 1 }, focus: ['discipline', 'technique', 'fightIq'] },
  technical: { effects: { technique: 2, fightIq: 1 }, focus: ['technique', 'fightIq', 'composure'] },
  grappling: { effects: { grappling: 2, technique: 1 }, focus: ['grappling', 'technique', 'athleticism'] },
  control: { effects: { composure: 2, discipline: 1 }, focus: ['composure', 'discipline', 'grappling'] },
  balanced: { effects: { fightIq: 1, technique: 1, resilience: 1 }, focus: ['fightIq', 'technique', 'resilience'] },
}

function makePlans(rows: RoundRow[], approaches: [CombatApproach, CombatApproach, CombatApproach]): RoundPlan[] {
  return rows.map(([prompt, first, second, third]) => ({
    prompt,
    choices: [first, second, third].map((text, index) => {
      const combatApproach = approaches[index]
      return {
        text,
        combatApproach,
        ...approachProfiles[combatApproach],
        aggressive: index === 0,
      }
    }),
  }))
}

const boxingPlans = makePlans([
  ['Ton adversaire ferme l’axe et répond au jab.', 'Doubler le jab puis finir au foie.', 'Sortir sur l’angle après chaque touche.', 'Marquer avec le jab sans rester à portée.'],
  ['Son bras avant revient lentement après ses combinaisons.', 'Passer par-dessus avec le cross droit.', 'Feinter le contre pour déclencher son bras.', 'Toucher son épaule puis voler la reprise.'],
  ['Il avance derrière une garde haute très compacte.', 'Écarter les coudes avec des uppercuts au corps.', 'Pivoter autour de son pied avant.', 'Accumuler les touches sur les gants.'],
  ['Il recule en ligne droite lorsque le rythme augmente.', 'L’enfermer dans les cordes avec un crochet gauche.', 'Couper le ring sans précipiter l’échange.', 'Le pousser à la faute avec de fausses entrées.'],
  ['Son crochet gauche devient prévisible à mi-distance.', 'Plonger sous le crochet et remonter en uppercut.', 'Faire un pas de retrait puis contrer en ligne.', 'Neutraliser son bras avec le clinch.'],
  ['Il change de garde pour brouiller tes repères.', 'Attaquer immédiatement le côté ouvert.', 'Observer ses appuis avant de relancer.', 'Garder le centre et scorer au buste.'],
  ['Son travail au corps ralentit tes déplacements.', 'Répondre par une rafale pour reprendre l’initiative.', 'Casser la distance avec un pivot court.', 'Fermer les coudes et reprendre avec le jab.'],
  ['Il accélère brutalement dans les trente dernières secondes.', 'L’accueillir avec un contre puissant.', 'Le faire manquer puis tourner hors des cordes.', 'Protéger l’avance et toucher en sortie.'],
  ['Une coupure gêne sa vision du côté droit.', 'Multiplier les crochets sur son angle mort.', 'Feinter de ce côté pour ouvrir le corps.', 'Rester propre et viser la décision.'],
  ['Ses jambes perdent leur ressort mais ses mains restent dangereuses.', 'Forcer l’échange au centre du ring.', 'Le faire marcher et punir ses appuis lourds.', 'Jabber puis attacher dès qu’il charge.'],
  ['Il protège son avance en refusant tout échange.', 'Déclencher une combinaison de cinq coups.', 'Changer deux fois d’angle pour le coincer.', 'Gagner chaque séquence avec la dernière touche.'],
  ['La dernière reprise est serrée et personne ne sait qui mène.', 'Prendre le risque d’aller chercher le KO.', 'Augmenter le volume tout en restant mobile.', 'Contrôler le centre et sécuriser les points.'],
], ['power', 'mobility', 'scoring'])

const mmaPlans = makePlans([
  ['Il presse contre la cage et change de niveau après son crochet.', 'Punir son entrée avec un genou.', 'Sprawler puis chercher le dos.', 'Tourner loin de la cage et casser son rythme.'],
  ['Ses low-kicks ralentissent ton déplacement.', 'Contrer le prochain kick avec un direct puissant.', 'Saisir la jambe et l’amener au sol.', 'Changer de garde et répondre au mollet.'],
  ['Il se relève vite mais expose son cou dans la transition.', 'Enchaîner le ground-and-pound sans lui laisser d’air.', 'Prendre le dos et verrouiller l’étranglement.', 'Maintenir le contrôle contre la cage.'],
  ['Il garde une distance longue avec des kicks frontaux.', 'Traverser la distance avec une rafale.', 'Passer sous le kick pour saisir les hanches.', 'Feinter l’entrée et contrer son replacement.'],
  ['Le clinch est équilibré, mais il néglige les underhooks.', 'Frapper au corps avant la projection.', 'Gagner le double underhook et crocheter la jambe.', 'Le coller à la cage pour user ses bras.'],
  ['Il menace une guillotine à chaque changement de niveau.', 'Forcer le passage et frapper dès la sortie.', 'Attirer la guillotine puis passer en Von Flue.', 'Abandonner le shoot et travailler à distance.'],
  ['Sa respiration se dégrade après chaque scramble.', 'Imposer un nouveau scramble explosif.', 'Chaîner les tentatives jusqu’à prendre le dos.', 'Le faire travailler sous contrôle sans se découvrir.'],
  ['Le combat reste indécis avant la dernière reprise.', 'Chercher une finition spectaculaire.', 'Amener au sol et attaquer la soumission.', 'Mixer les niveaux pour sécuriser la décision.'],
], ['pressure', 'grappling', 'counter'])

const muayThaiPlans = makePlans([
  ['Il avance derrière un teep lourd au plexus.', 'Dévier le teep et répondre avec le coude.', 'Casser son appui avec un low-kick extérieur.', 'Reprendre la distance avec ton propre teep.'],
  ['Son clinch est haut mais ses côtes restent ouvertes.', 'Armer un genou sauté au corps.', 'Nager à l’intérieur et multiplier les genoux courts.', 'Casser le clinch puis marquer avec un middle.'],
  ['Il bloque les kicks sans jamais contre-attaquer.', 'Traverser sa garde avec un high-kick.', 'Feinter le middle et faucher sa jambe d’appui.', 'Accumuler les kicks au bras pour le fatiguer.'],
  ['Ses coudes deviennent dangereux à courte distance.', 'Accepter l’échange et lancer le coude retourné.', 'Le maintenir au bout du jab et du teep.', 'Entrer au clinch seulement après une feinte.'],
  ['Il charge son côté arrière avant chaque attaque.', 'Couper son élan avec un genou direct.', 'Sortir côté faible et répondre en low-kick.', 'Le faire déclencher dans le vide puis scorer.'],
  ['La dernière reprise exige une différence nette.', 'Augmenter la puissance des coudes et genoux.', 'Multiplier les angles après chaque kick.', 'Contrôler le clinch et montrer ta maîtrise.'],
], ['power', 'mobility', 'technical'])

const kickboxingPlans = makePlans([
  ['Il combine jab, cross et low-kick sans varier le rythme.', 'Casser la série avec un crochet puissant.', 'Sortir après le cross et contrer son kick.', 'Interrompre la combinaison avec un front-kick.'],
  ['Il protège très bien la tête mais oublie la ligne basse.', 'Marteler sa cuisse avant de remonter.', 'Feinter le low-kick pour toucher en high-kick.', 'Scorer au corps et rester hors de portée.'],
  ['Ses déplacements latéraux t’empêchent de cadrer.', 'Couper sa sortie avec un kick circulaire.', 'Copier son déplacement puis changer brusquement de sens.', 'Prendre le centre et l’obliger à tourner.'],
  ['Il contre systématiquement après ton deuxième coup.', 'Ajouter un troisième coup très puissant.', 'Arrêter la combinaison et punir son contre.', 'Varier les séquences d’un et de trois coups.'],
  ['Il commence à baisser les mains sous la pression.', 'Déclencher le high-kick derrière le direct.', 'Feinter haut et sortir en crochet au corps.', 'Maintenir le volume sans chercher la bagarre.'],
  ['Le score paraît serré avant la dernière minute.', 'Prendre le risque d’une rafale totale.', 'Toucher, pivoter et recommencer sans cible fixe.', 'Verrouiller la reprise avec des actions propres.'],
], ['power', 'mobility', 'scoring'])

const wrestlingPlans = makePlans([
  ['Il défend bas et garde ses hanches très loin.', 'Monter au corps puis balayer sa jambe.', 'Enchaîner single-leg et double-leg.', 'Gagner la prise intérieure avant de pousser.'],
  ['Il se relève immédiatement au bord du tapis.', 'Le ramener avec une projection amplitude.', 'Suivre sa hanche et crocheter son retour.', 'Le maintenir au sol pour accumuler le contrôle.'],
  ['Son bras droit reste exposé pendant les hand-fights.', 'Arracher le bras et lancer une tête-bras.', 'Utiliser un arm-drag pour prendre le dos.', 'Fixer le poignet et fatiguer son épaule.'],
  ['Il contre tes attaques avec un puissant sprawl.', 'Passer sous son centre de gravité malgré le risque.', 'Feinter le shoot puis attaquer en ankle-pick.', 'Le pousser hors zone et gagner la position.'],
  ['Il mène aux points et refuse désormais l’engagement.', 'Le forcer à défendre une projection décisive.', 'Multiplier les changements de niveau.', 'Contrôler le centre pour provoquer la pénalité.'],
  ['La dernière séquence peut décider du combat.', 'Tenter la projection à forte amplitude.', 'Chaîner deux attaques opposées.', 'Sécuriser le contrôle sans offrir de renversement.'],
], ['pressure', 'grappling', 'control'])

const bjjPlans = makePlans([
  ['Il garde les coudes serrés depuis ta garde fermée.', 'Ouvrir l’angle et attaquer le triangle.', 'Casser sa posture puis enchaîner bras et dos.', 'Le déséquilibrer pour prendre le dessus.'],
  ['Sa demi-garde bloque ta progression vers la montée.', 'Forcer le cross-face et écraser son genou.', 'Changer de côté avec un back-step.', 'Stabiliser la pression avant de passer.'],
  ['Il expose brièvement son dos pendant les scrambles.', 'Sauter immédiatement sur l’étranglement.', 'Placer les crochets avant d’attaquer le cou.', 'Prendre la ceinture et empêcher son retournement.'],
  ['Son leg-lock menace chaque fois que tu avances.', 'Répondre par ta propre attaque de jambe.', 'Libérer la ligne du genou puis passer en pression.', 'Rester compact et gagner la position supérieure.'],
  ['Il défend la soumission mais abandonne du terrain.', 'Changer de finition sans relâcher la prise.', 'Utiliser sa défense pour prendre la montée.', 'Conserver le contrôle et accumuler les avantages.'],
  ['Le temps manque et le score reste indécis.', 'Tenter une soumission immédiate.', 'Créer un scramble pour prendre le dos.', 'Sécuriser un dernier passage de garde.'],
], ['grappling', 'technical', 'control'])

const judoPlans = makePlans([
  ['Il verrouille ta manche forte et bloque ton entrée.', 'Briser la prise et lancer un uchi-mata.', 'Changer de direction vers ko-uchi-gari.', 'Installer ton revers avant toute attaque.'],
  ['Sa posture penche vers l’avant après chaque poussée.', 'Déclencher une projection d’épaule.', 'L’attirer puis balayer son appui avancé.', 'Le faire pénaliser en dominant les prises.'],
  ['Il évite le combat debout et cherche le sol.', 'Projeter fort avant qu’il ne se jette.', 'Contrer son entrée et retourner en immobilisation.', 'Accepter le ne-waza et contrôler proprement.'],
  ['Son côté gauche résiste à toutes tes attaques.', 'Changer brutalement pour une attaque à droite.', 'Feinter à gauche puis faucher derrière.', 'User ses bras avec un kumi-kata patient.'],
  ['Une pénalité supplémentaire pourrait décider du duel.', 'Imposer une attaque franche pour l’ippon.', 'Le pousser à reculer hors de sa zone.', 'Rester actif sans offrir de contre.'],
  ['Le golden score commence et chaque prise devient critique.', 'Entrer immédiatement sur ton mouvement favori.', 'Attendre son premier déséquilibre pour contrer.', 'Gagner la manche dominante et étouffer son attaque.'],
], ['power', 'counter', 'control'])

const taekwondoPlans = makePlans([
  ['Il protège son plastron et attend ton premier kick.', 'Déclencher un dollyo-chagi explosif à la tête.', 'Feinter le corps puis tourner hors de l’axe.', 'Marquer vite avec le pied avant.'],
  ['Sa garde ouverte laisse le flanc accessible.', 'Lancer un back-kick puissant au plastron.', 'Changer de garde avant le side-kick.', 'Accumuler les touches courtes sans risque.'],
  ['Il avance avec des doubles kicks très rapides.', 'Couper sa série avec un kick retourné.', 'Reculer d’un pas puis contrer à la tête.', 'Bloquer l’espace avec le pied avant.'],
  ['Le système électronique récompense mal tes touches légères.', 'Augmenter franchement l’impact des kicks.', 'Modifier l’angle du pied sur la cible.', 'Viser des frappes plus simples et propres.'],
  ['Il mène de peu et cherche à faire courir le temps.', 'Tenter une attaque retournée pour trois points.', 'Le presser jusqu’à la limite puis contrer.', 'Grignoter l’écart avec des touches au corps.'],
  ['La dernière minute exige un choix clair.', 'Chercher la tête sur chaque ouverture.', 'Rester mobile et punir sa poursuite.', 'Sécuriser chaque point sans faute.'],
], ['power', 'mobility', 'scoring'])

const plansByStyle: Record<string, RoundPlan[]> = {
  boxing: boxingPlans,
  mma: mmaPlans,
  'muay-thai': muayThaiPlans,
  kickboxing: kickboxingPlans,
  wrestling: wrestlingPlans,
  bjj: bjjPlans,
  judo: judoPlans,
  taekwondo: taekwondoPlans,
}

function stableHash(value: string): number {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) hash = ((hash * 31) + value.charCodeAt(index)) >>> 0
  return hash
}

export function getRoundPlanCount(styleId: string): number {
  return (plansByStyle[styleId] ?? boxingPlans).length
}

export function getDisciplineRoundPlan(styleId: string, fightId: string, round: number): RoundPlan {
  const plans = plansByStyle[styleId] ?? boxingPlans
  const startOffset = stableHash(`${styleId}:${fightId}`) % plans.length
  return plans[(startOffset + Math.max(0, round - 1)) % plans.length]
}
