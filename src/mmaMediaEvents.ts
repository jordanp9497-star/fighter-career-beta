import type { TraitScores } from './gameData'
import type { NarrativeReaction } from './fighterPersonality'

export type MmaMediaFormat = 'social' | 'television' | 'press-conference' | 'youtube' | 'amateur-buzz' | 'amateur-bad-buzz' | 'documentary'

export interface MmaMediaEventChoice {
  id: string
  title: string
  detail: string
  effects?: Partial<TraitScores>
  fatigue: number
  readiness: number
  money?: number
  buzz?: number
  rankedCallout?: boolean
  reaction?: NarrativeReaction
}

export interface MmaMediaEvent {
  eventId: string
  category: 'Média'
  mediaFormat: MmaMediaFormat
  title: string
  prompt: string
  choices: MmaMediaEventChoice[]
}

interface MmaMediaEventContext {
  decisionIndex: number
  stageIndex: number
  notoriety: number
  eventHistory: string[]
}

function formatMediaFee(amount: number) {
  return `${Math.round(amount).toLocaleString('fr-FR')} €`
}

function getMediaAppearanceFee(stageIndex: number, notoriety: number) {
  const stageBase = [150, 250, 500, 1_500, 5_000, 15_000, 45_000, 120_000, 300_000][stageIndex] ?? 1_000
  return Math.max(150, Math.round(stageBase * (.65 + notoriety / 100)))
}

export function getMmaMediaEventQuestion({ decisionIndex, stageIndex, notoriety, eventHistory }: MmaMediaEventContext): MmaMediaEvent {
  const fee = getMediaAppearanceFee(stageIndex, notoriety)
  const cycle = Math.floor(decisionIndex / 6)
  const events: Array<{ family: string; question: Omit<MmaMediaEvent, 'eventId'> }> = [
    {
      family: 'tv-live',
      question: {
        category: 'Média', mediaFormat: 'television', title: 'Le grand plateau sportif vous reçoit en direct',
        prompt: 'Le présentateur veut une déclaration forte sur votre ascension. Le direct offre une audience immense, mais aucune réponse ne pourra être coupée au montage.',
        choices: [
          { id: `media-tv-story-${cycle}`, title: 'Raconter le chemin parcouru sans jouer un rôle', detail: `Toucher un nouveau public et percevoir ${formatMediaFee(fee)}, avec une exposition maîtrisée.`, effects: { popularity: 4, notoriety: 2, composure: 1 }, fatigue: 4, readiness: 6, money: fee, buzz: 5, reaction: 'professionalism' },
          { id: `media-tv-show-${cycle}`, title: 'Transformer l’interview en véritable show', detail: `Occuper tout le plateau, encaisser ${formatMediaFee(fee)} et fabriquer plusieurs extraits viraux.`, effects: { popularity: 5, notoriety: 4, confidence: 2, discipline: -1 }, fatigue: 8, readiness: 3, money: fee, buzz: 9, reaction: 'showmanship' },
          { id: `media-tv-target-${cycle}`, title: 'Nommer le combattant que vous voulez affronter', detail: 'Faire basculer le direct vers la rivalité et assumer la pression du prochain matchmaking.', effects: { notoriety: 6, confidence: 2, composure: -1 }, fatigue: 7, readiness: 3, money: Math.round(fee * .7), buzz: 10, rankedCallout: true, reaction: 'trash-talk' },
        ],
      },
    },
    {
      family: 'press-rival',
      question: {
        category: 'Média', mediaFormat: 'press-conference', title: 'La conférence de presse devient électrique',
        prompt: 'Au moment des questions, un rival coupe votre réponse et affirme que vous évitez les vrais dangers de la division. Tous les micros se tournent vers vous.',
        choices: [
          { id: `media-press-clash-${cycle}`, title: 'Se lever et accepter le défi devant la salle', detail: 'Créer une affiche réclamée par le public et transformer ce rival en prochaine cible possible.', effects: { notoriety: 5, confidence: 3, composure: -1 }, fatigue: 8, readiness: 3, buzz: 10, rankedCallout: true, reaction: 'trash-talk' },
          { id: `media-press-calm-${cycle}`, title: 'Le démonter avec une réponse froide et technique', detail: 'Gagner le duel verbal sans perdre le contrôle de la conférence.', effects: { notoriety: 3, composure: 3, discipline: 1 }, fatigue: 3, readiness: 7, buzz: 5, reaction: 'professionalism' },
          { id: `media-press-ignore-${cycle}`, title: 'Rendre le micro et quitter la scène', detail: 'Refuser de nourrir la rivalité, au risque de laisser les images raconter une fuite.', effects: { discipline: 2, popularity: -2, confidence: -1 }, fatigue: -1, readiness: 10, buzz: -4, reaction: 'ambition' },
        ],
      },
    },
    {
      family: 'youtube-longform',
      question: {
        category: 'Média', mediaFormat: 'youtube', title: 'La plus grande chaîne YouTube MMA vous invite',
        prompt: 'Deux heures de podcast vidéo, sans attaché de presse dans la pièce. Le public veut des anecdotes, les extraits courts attendent déjà la phrase qui fera le tour des réseaux.',
        choices: [
          { id: `media-youtube-story-${cycle}`, title: 'Ouvrir les coulisses du camp et de la carrière', detail: `Livrer un entretien sincère, toucher un public jeune et gagner ${formatMediaFee(Math.round(fee * .65))}.`, effects: { popularity: 5, notoriety: 3, composure: 1 }, fatigue: 5, readiness: 5, money: Math.round(fee * .65), buzz: 8, reaction: 'showmanship' },
          { id: `media-youtube-expert-${cycle}`, title: 'Faire une masterclass d’analyse MMA', detail: 'Construire une image d’expert sans offrir de secret précis sur le prochain gameplan.', effects: { popularity: 2, notoriety: 3, discipline: 2 }, fatigue: 4, readiness: 7, money: Math.round(fee * .45), buzz: 4, reaction: 'professionalism' },
          { id: `media-youtube-hot-${cycle}`, title: 'Classer toute la division sans langue de bois', detail: 'Produire les extraits les plus regardés de la semaine, mais multiplier les ennemis et le risque de bad buzz.', effects: { notoriety: 6, confidence: 2, popularity: -1 }, fatigue: 7, readiness: 2, money: Math.round(fee * .8), buzz: -8, reaction: 'trash-talk' },
        ],
      },
    },
    {
      family: 'amateur-positive',
      question: {
        category: 'Média', mediaFormat: 'amateur-buzz', title: 'Une vidéo amateur de votre entraînement devient virale',
        prompt: 'Un spectateur a filmé votre geste envers un jeune du club après une séance. La séquence spontanée donne une image très différente du combattant vu dans la cage.',
        choices: [
          { id: `media-amateur-share-${cycle}`, title: 'Partager la vidéo avec un message pour le jeune', detail: 'Amplifier un buzz positif sans transformer le moment en opération publicitaire.', effects: { popularity: 5, notoriety: 2, composure: 1 }, fatigue: 1, readiness: 8, buzz: 9, reaction: 'loyalty' },
          { id: `media-amateur-private-${cycle}`, title: 'Remercier discrètement sans republier', detail: 'Préserver l’authenticité du moment et laisser la vidéo vivre seule.', effects: { popularity: 2, composure: 2 }, fatigue: 0, readiness: 9, buzz: 3, reaction: 'professionalism' },
          { id: `media-amateur-brand-${cycle}`, title: 'Utiliser la séquence dans votre communication', detail: 'Transformer rapidement le buzz en campagne personnelle, au risque de paraître opportuniste.', effects: { notoriety: 4, popularity: 2, discipline: -1 }, fatigue: 4, readiness: 5, buzz: 6, reaction: 'showmanship' },
        ],
      },
    },
    {
      family: 'amateur-crisis',
      question: {
        category: 'Média', mediaFormat: 'amateur-bad-buzz', title: 'Une vidéo amateur déclenche un bad buzz',
        prompt: 'Une séquence sortie de son contexte vous montre repoussant sèchement un supporter. Le clip est incomplet, mais les réactions négatives se multiplient déjà.',
        choices: [
          { id: `media-crisis-apology-${cycle}`, title: 'Présenter des excuses immédiatement en vidéo', detail: 'Reconnaître la mauvaise image et calmer la crise avant qu’elle atteigne les partenaires.', effects: { popularity: 2, composure: 2, confidence: -1 }, fatigue: 3, readiness: 6, buzz: 5, reaction: 'professionalism' },
          { id: `media-crisis-context-${cycle}`, title: 'Publier la séquence complète avec les faits', detail: 'Défendre votre version sans attaquer le supporter ni les comptes qui ont relayé le clip.', effects: { notoriety: 2, popularity: 1, discipline: 1 }, fatigue: 4, readiness: 5, buzz: 3, reaction: 'ambition' },
          { id: `media-crisis-war-${cycle}`, title: 'Insulter ceux qui relaient la vidéo', detail: 'Assumer une image clivante et nourrir volontairement la polémique.', effects: { notoriety: 6, confidence: 2, popularity: -4, discipline: -2 }, fatigue: 6, readiness: 2, buzz: -12, reaction: 'trash-talk' },
        ],
      },
    },
    {
      family: 'documentary',
      question: {
        category: 'Média', mediaFormat: 'documentary', title: 'Une plateforme prépare un documentaire sur votre carrière',
        prompt: 'La production demande un accès au vestiaire, à la famille et aux réunions du staff. Le résultat peut humaniser le parcours ou exposer ce que le camp protège habituellement.',
        choices: [
          { id: `media-doc-open-${cycle}`, title: 'Ouvrir toutes les portes pendant un mois', detail: `Recevoir ${formatMediaFee(fee * 2)} et accepter que les tensions comme les moments forts restent au montage.`, effects: { popularity: 6, notoriety: 4, composure: -1 }, fatigue: 10, readiness: 1, money: fee * 2, buzz: 10, reaction: 'showmanship' },
          { id: `media-doc-control-${cycle}`, title: 'Autoriser seulement deux journées de tournage', detail: `Protéger la préparation tout en percevant ${formatMediaFee(fee)} pour un portrait plus cadré.`, effects: { popularity: 3, notoriety: 2, discipline: 1 }, fatigue: 4, readiness: 6, money: fee, buzz: 5, reaction: 'professionalism' },
          { id: `media-doc-refuse-${cycle}`, title: 'Refuser toute caméra dans le camp', detail: 'Conserver les secrets et la tranquillité du vestiaire, sans revenu ni exposition supplémentaire.', effects: { discipline: 2, popularity: -1 }, fatigue: -1, readiness: 10, buzz: -2, reaction: 'loyalty' },
        ],
      },
    },
    {
      family: 'morning-show',
      question: {
        category: 'Média', mediaFormat: 'television', title: 'Une matinale grand public veut découvrir le MMA',
        prompt: 'Le public connaît peu votre sport. En six minutes, vous pouvez devenir un ambassadeur crédible, une personnalité populaire ou un invité trop intense pour le format.',
        choices: [
          { id: `media-morning-teach-${cycle}`, title: 'Expliquer le MMA avec pédagogie', detail: `Toucher un public nouveau et percevoir ${formatMediaFee(Math.round(fee * .55))}.`, effects: { popularity: 5, notoriety: 2, composure: 2 }, fatigue: 3, readiness: 7, money: Math.round(fee * .55), buzz: 5, reaction: 'professionalism' },
          { id: `media-morning-demo-${cycle}`, title: 'Faire participer le présentateur à une démonstration', detail: 'Créer une séquence légère et très partageable sans révéler de préparation sportive.', effects: { popularity: 6, notoriety: 3, confidence: 1 }, fatigue: 5, readiness: 5, money: Math.round(fee * .55), buzz: 9, reaction: 'showmanship' },
          { id: `media-morning-shock-${cycle}`, title: 'Promettre un KO en direct à la caméra', detail: 'Surprendre le plateau et ramener immédiatement la conversation vers le prochain combat.', effects: { notoriety: 5, confidence: 2, popularity: -1 }, fatigue: 5, readiness: 4, money: Math.round(fee * .4), buzz: 7, reaction: 'trash-talk' },
        ],
      },
    },
    {
      family: 'media-day',
      question: {
        category: 'Média', mediaFormat: 'press-conference', title: 'Le media day enchaîne vingt interviews',
        prompt: 'Les mêmes questions reviennent de journaliste en journaliste. La fatigue monte et une phrase plus sèche que les autres commence déjà à circuler.',
        choices: [
          { id: `media-day-steady-${cycle}`, title: 'Garder exactement le même discours jusqu’au bout', detail: 'Protéger l’image professionnelle malgré une journée longue et répétitive.', effects: { discipline: 2, composure: 2, popularity: 1 }, fatigue: 7, readiness: 4, money: Math.round(fee * .35), buzz: 3, reaction: 'professionalism' },
          { id: `media-day-exclusive-${cycle}`, title: 'Réserver une annonce à la dernière rédaction', detail: 'Relancer l’intérêt de la journée avec une information préparée par le manager.', effects: { notoriety: 4, popularity: 3 }, fatigue: 8, readiness: 3, money: Math.round(fee * .35), buzz: 8, reaction: 'showmanship' },
          { id: `media-day-stop-${cycle}`, title: 'Mettre fin aux interviews avant le dérapage', detail: 'Éviter une polémique mais contrarier la ligue et plusieurs journalistes.', effects: { composure: 2, popularity: -2, discipline: 1 }, fatigue: 1, readiness: 9, buzz: -3, reaction: 'ambition' },
        ],
      },
    },
  ]

  const recentMediaEvents = eventHistory.filter((eventId) => eventId.startsWith('media-variety-')).slice(-6)
  let variant = Math.abs(decisionIndex * 7 + stageIndex * 11 + recentMediaEvents.length * 3) % events.length
  for (let attempts = 0; attempts < events.length; attempts += 1) {
    const candidate = events[variant]
    if (!recentMediaEvents.some((eventId) => eventId.startsWith(`media-variety-${candidate.family}-`))) break
    variant = (variant + 1) % events.length
  }
  const selected = events[variant]
  return { ...selected.question, eventId: `media-variety-${selected.family}-${cycle}` }
}
