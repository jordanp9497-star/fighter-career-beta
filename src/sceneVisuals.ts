import type { CareerEvent } from './careerData'
import type { CareerLevel } from './careerProgression'
import bjjDojo from './assets/scenes/bjj-dojo.png'
import bjjFightNational from './assets/scenes/bjj-fight-national.png'
import boxingDefeat from './assets/scenes/boxing-defeat.png'
import boxingDefeatRegional from './assets/scenes/boxing-defeat-regional.png'
import boxingSparring from './assets/scenes/boxing-sparring.png'
import boxingWorldVictory from './assets/scenes/boxing-world-victory.png'
import coachDiscussion from './assets/scenes/coach-discussion.png'
import coachEuropeUsa from './assets/scenes/coach-europe-usa.png'
import contractAsia from './assets/scenes/contract-asia.webp'
import contractBrazil from './assets/scenes/contract-brazil.webp'
import contractRussia from './assets/scenes/contract-russia.webp'
import contractUsa from './assets/scenes/contract-usa.webp'
import eliteSchoolBrazilWrestling from './assets/scenes/elite-school-brazil-wrestling.png'
import eliteSchoolChina from './assets/scenes/elite-school-china.png'
import eliteSchoolEurope from './assets/scenes/elite-school-europe.png'
import eliteSchoolJapan from './assets/scenes/elite-school-japan.png'
import eliteSchoolLatinAmerica from './assets/scenes/elite-school-latin-america.png'
import eliteSchoolMexico from './assets/scenes/elite-school-mexico.png'
import eliteSchoolRussia from './assets/scenes/elite-school-russia.png'
import eliteSchoolUsa from './assets/scenes/elite-school-usa.png'
import fansAsia from './assets/scenes/fans-asia.png'
import galaRedCarpet from './assets/scenes/gala-red-carpet.webp'
import gymBoxingUk from './assets/scenes/gym-boxing-uk.png'
import gymBoxingUsa from './assets/scenes/gym-boxing-usa.png'
import gymMma from './assets/scenes/gym-mma.webp'
import gymMuayThailand from './assets/scenes/gym-muay-thailand.png'
import gymNeighborhoodUsa from './assets/scenes/gym-neighborhood-usa.png'
import injuryHospital from './assets/scenes/injury-hospital.png'
import injuryPhysio from './assets/scenes/injury-physio.png'
import internationalBelt from './assets/scenes/international-belt.webp'
import judoFightArena from './assets/scenes/judo-fight-arena.png'
import judoFightClose from './assets/scenes/judo-fight-close.png'
import lockerRoom from './assets/scenes/locker-room.png'
import luxuryCarAsia from './assets/scenes/luxury-car-asia.webp'
import luxuryCarEurope from './assets/scenes/luxury-car-europe.webp'
import luxuryCarUsa from './assets/scenes/luxury-car-usa.webp'
import luxuryDinner from './assets/scenes/luxury-dinner.webp'
import luxuryGalaAsia from './assets/scenes/luxury-gala-asia.png'
import luxuryNightclub from './assets/scenes/luxury-nightclub.png'
import luxuryNightlifeAsia from './assets/scenes/luxury-nightlife-asia.png'
import luxuryNightlifeWest from './assets/scenes/luxury-nightlife-west.png'
import luxurySupercar from './assets/scenes/luxury-supercar.png'
import luxuryVilla from './assets/scenes/luxury-villa.webp'
import mmaDefeatElite from './assets/scenes/mma-defeat-elite.png'
import olympicBoxingFight from './assets/scenes/olympic-boxing-fight.png'
import olympicDefeat from './assets/scenes/olympic-defeat.png'
import olympicVictory from './assets/scenes/olympic-victory.png'
import pressBoxingWorld from './assets/scenes/press-boxing-world.png'
import pressWorldAsia from './assets/scenes/press-world-asia.png'
import socialMedia from './assets/scenes/social-media.png'
import sportStudyChina from './assets/scenes/sport-study-china.png'
import sportStudyRussia from './assets/scenes/sport-study-russia.png'
import sportStudyUsa from './assets/scenes/sport-study-usa.png'
import streetGeneric from './assets/scenes/street-generic.png'
import streetUsa from './assets/scenes/street-usa.png'
import studying from './assets/scenes/studying.png'
import taekwondoDojo from './assets/scenes/taekwondo-dojo.png'
import trainingAsiaCoach from './assets/scenes/training-asia-coach.png'
import travelAirport from './assets/scenes/travel-airport.png'
import travelPrivateJet from './assets/scenes/travel-private-jet.webp'
import utcArenaVip from './assets/scenes/utc-arena-vip.png'
import utcChampionAsia from './assets/scenes/utc-champion-asia.png'
import utcChampionUsa from './assets/scenes/utc-champion-usa.png'
import utcInvitation from './assets/scenes/utc-invitation.png'
import utcVictory from './assets/scenes/utc-victory.png'
import weighInBoxingMma from './assets/scenes/weigh-in-boxing-mma.png'
import weighInMma from './assets/scenes/weigh-in-mma.png'
import youthNeighborhoodBrazil from './assets/scenes/youth-neighborhood-brazil.png'
import youthNeighborhoodCoach from './assets/scenes/youth-neighborhood-coach.png'
import youthNeighborhoodEurope from './assets/scenes/youth-neighborhood-europe.png'
import youthNeighborhoodUsa from './assets/scenes/youth-neighborhood-usa.png'
import youthRussiaCoach from './assets/scenes/youth-russia-coach.png'
import youthRussiaGym from './assets/scenes/youth-russia-gym.png'
import youthRussiaOutdoor from './assets/scenes/youth-russia-outdoor.png'

export type SceneVisualTone = 'cold' | 'dramatic' | 'warm' | 'gritty' | 'prestige'

export interface SceneVisual {
  id: string
  url: string
  tone: SceneVisualTone
  focalPoint?: string
}

export interface SceneVisualContext {
  event: CareerEvent
  styleId: string
  countryId: string
  originId: string
  adolescenceId: string
  amateurStartId: string
  careerLevel: CareerLevel
  fightWon: boolean | null
  health: number
  age: number
  money: number
  notoriety: number
  isProfessional: boolean
}

const europeanCountries = new Set([
  'france',
  'uk',
  'germany',
  'spain',
  'italy',
  'netherlands',
  'portugal',
  'belgium',
  'ireland',
  'poland',
  'croatia',
  'switzerland',
])

const asianCountries = new Set(['china', 'japan', 'thailand'])
const latinAmericanCountries = new Set(['brazil', 'mexico'])
const strikingStyles = new Set(['boxing', 'mma', 'muay-thai', 'kickboxing'])
const grapplingStyles = new Set(['bjj', 'judo', 'wrestling'])

function searchableText(context: SceneVisualContext): string {
  return `${context.event.id} ${context.event.title} ${context.event.prompt} ${context.careerLevel.id} ${context.careerLevel.title}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function visual(id: string, url: string, tone: SceneVisualTone, focalPoint = 'center'): SceneVisual {
  return { id, url, tone, focalPoint }
}

function stableIndex(key: string, length: number): number {
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = ((hash << 5) - hash + key.charCodeAt(index)) | 0
  }
  return Math.abs(hash) % length
}

function pickVisual(key: string, scenes: SceneVisual[]): SceneVisual {
  return scenes[stableIndex(key, scenes.length)]
}

function isMajorStage(text: string): boolean {
  return /olymp|jeux|mondial|monde|international|ceinture|apex|elite|grand slam|masters/.test(text)
}

function isEarlyTrainingScene(context: SceneVisualContext, text: string): boolean {
  return context.age <= 21 && /camp|prep|entrain|club|academ|dojo|debut|amateur|formation|sparring/.test(text)
}

function isStreetBackground(context: SceneVisualContext): boolean {
  return context.originId === 'popular-neighborhood' || context.adolescenceId === 'rebel'
}

function eliteSchoolVisual(context: SceneVisualContext, text: string): SceneVisual | null {
  if (context.amateurStartId !== 'elite-academy' || !isEarlyTrainingScene(context, text)) return null

  if (context.countryId === 'china') return visual('elite-school-china', eliteSchoolChina, 'prestige', 'center 52%')
  if (context.countryId === 'russia') return visual('elite-school-russia', eliteSchoolRussia, 'prestige', 'center 52%')
  if (context.countryId === 'japan') return visual('elite-school-japan', eliteSchoolJapan, 'prestige', 'center 50%')
  if (context.countryId === 'usa') return visual('elite-school-usa', eliteSchoolUsa, 'prestige', 'center 50%')
  if (context.countryId === 'brazil' && context.styleId === 'wrestling') {
    return visual('elite-school-brazil-wrestling', eliteSchoolBrazilWrestling, 'prestige', 'center 50%')
  }
  if (context.countryId === 'mexico') {
    return pickVisual(`${context.event.id}-${context.age}`, [
      visual('elite-school-mexico', eliteSchoolMexico, 'prestige', 'center 50%'),
      visual('elite-school-latin-america', eliteSchoolLatinAmerica, 'warm', 'center 50%'),
    ])
  }
  if (context.countryId === 'brazil') {
    return visual('elite-school-latin-america', eliteSchoolLatinAmerica, 'warm', 'center 50%')
  }
  if (europeanCountries.has(context.countryId)) {
    return visual('elite-school-europe', eliteSchoolEurope, 'prestige', 'center 50%')
  }
  return null
}

function youthTrainingVisual(context: SceneVisualContext, text: string): SceneVisual | null {
  if (!isEarlyTrainingScene(context, text)) return null

  if (context.countryId === 'russia' && (strikingStyles.has(context.styleId) || grapplingStyles.has(context.styleId))) {
    return pickVisual(`${context.event.id}-${context.styleId}-${context.age}`, [
      visual('youth-russia-gym', youthRussiaGym, 'gritty', 'center 50%'),
      visual('youth-russia-coach', youthRussiaCoach, 'cold', 'center 38%'),
      visual('youth-russia-outdoor', youthRussiaOutdoor, 'cold', 'center 50%'),
    ])
  }

  if (context.amateurStartId === 'neighborhood-club') {
    if (context.countryId === 'thailand' && context.styleId === 'muay-thai') {
      return visual('gym-muay-thailand', gymMuayThailand, 'warm', 'center 50%')
    }
    if (context.countryId === 'brazil') {
      return visual('youth-neighborhood-brazil', youthNeighborhoodBrazil, 'gritty', 'center 50%')
    }
    if (context.countryId === 'uk' && context.styleId === 'boxing') {
      return pickVisual(`${context.event.id}-${context.age}`, [
        visual('gym-boxing-uk', gymBoxingUk, 'gritty', 'center 48%'),
        visual('youth-neighborhood-europe', youthNeighborhoodEurope, 'gritty', 'center 50%'),
      ])
    }
    if (context.countryId === 'usa' && context.styleId === 'boxing') {
      return pickVisual(`${context.event.id}-${context.age}`, [
        visual('gym-boxing-usa', gymBoxingUsa, 'gritty', 'center 50%'),
        visual('youth-neighborhood-usa', youthNeighborhoodUsa, 'gritty', 'center 50%'),
      ])
    }
    if (context.countryId === 'usa') {
      return pickVisual(`${context.event.id}-${context.styleId}`, [
        visual('gym-neighborhood-usa', gymNeighborhoodUsa, 'gritty', 'center 50%'),
        visual('youth-neighborhood-usa', youthNeighborhoodUsa, 'gritty', 'center 50%'),
      ])
    }
    if (europeanCountries.has(context.countryId)) {
      return visual('youth-neighborhood-europe', youthNeighborhoodEurope, 'gritty', 'center 50%')
    }
    if (context.styleId === 'mma') return visual('gym-mma', gymMma, 'gritty', 'center 48%')
  }

  if (context.styleId === 'taekwondo') return visual('taekwondo-dojo', taekwondoDojo, 'warm', 'center 48%')
  if (context.styleId === 'bjj') return visual('bjj-dojo', bjjDojo, 'warm', 'center 50%')
  if (context.styleId === 'boxing' && /sparring|combat|opposition/.test(text)) {
    return visual('boxing-sparring', boxingSparring, 'warm', 'center 50%')
  }
  if (asianCountries.has(context.countryId) && strikingStyles.has(context.styleId) && /coach|mentor|entrain|camp/.test(text)) {
    return visual('training-asia-coach', trainingAsiaCoach, 'warm', 'center 38%')
  }
  if (strikingStyles.has(context.styleId) && /coach|mentor/.test(text)) {
    return visual('youth-neighborhood-coach', youthNeighborhoodCoach, 'warm', 'center 38%')
  }
  return null
}

export function getSceneVisual(context: SceneVisualContext): SceneVisual | null {
  const text = searchableText(context)
  const sceneKey = `${context.event.id}-${context.countryId}-${context.styleId}-${context.age}`
  const confirmedInjury = /silent-injury|surgery|medical-injury|injury-treatment|rehab-injury/.test(context.event.id)
    || /douleur (apparait|persistante|mineure)|articulation abimee|blessure qui ne disparait|operation pourrait|hospitalisation|seance de physio|reeducation/.test(text)

  if (confirmedInjury) {
    const seriousInjury = /surgery|operation|operer|hopital|hospitalisation|articulation abimee/.test(text)
      || context.health < 20
    return seriousInjury
      ? visual('injury-hospital', injuryHospital, 'cold', 'center 55%')
      : visual('injury-physio', injuryPhysio, 'cold', 'center 48%')
  }

  if (context.fightWon === false) {
    if (/olymp|jeux/.test(text)) return visual('olympic-defeat', olympicDefeat, 'dramatic', 'center 44%')
    if (context.styleId === 'mma' && isMajorStage(text)) {
      return visual('mma-defeat-elite', mmaDefeatElite, 'dramatic', 'center 45%')
    }
    if (context.styleId === 'boxing' && /regional|national|championnat/.test(text)) {
      return visual('boxing-defeat-regional', boxingDefeatRegional, 'dramatic', 'center 52%')
    }
    if (context.styleId === 'boxing') return visual('boxing-defeat', boxingDefeat, 'dramatic', 'center 44%')
  }

  if (context.fightWon === true) {
    if (/olymp|jeux/.test(text)) return visual('olympic-victory', olympicVictory, 'prestige', 'center 42%')
    if (context.styleId === 'mma' && isMajorStage(text)) {
      return visual('utc-victory', utcVictory, 'prestige', 'center 48%')
    }
    if (context.styleId === 'boxing' && isMajorStage(text)) {
      return visual('boxing-world-victory', boxingWorldVictory, 'prestige', 'center 46%')
    }
    if (isMajorStage(text)) return visual('international-belt', internationalBelt, 'prestige', 'center 58%')
  }

  const fightScene = /fight|combat|finale|championnat|tournoi|open|grand slam|masters/.test(text)
  if (fightScene && context.styleId === 'bjj' && /national|continental|mondial|monde|international/.test(text)) {
    return visual('bjj-fight-national', bjjFightNational, 'prestige', 'center 42%')
  }
  if (fightScene && context.styleId === 'judo') {
    return pickVisual(sceneKey, [
      visual('judo-fight-close', judoFightClose, 'dramatic', 'center 42%'),
      visual('judo-fight-arena', judoFightArena, 'prestige', 'center 42%'),
    ])
  }

  const contractScene = /contrat|contract|offre|offer|signature|signer/.test(text)
  if (contractScene) {
    if (context.countryId === 'russia' && (context.styleId === 'boxing' || context.styleId === 'mma')) {
      return visual('contract-russia', contractRussia, 'prestige', 'center 42%')
    }
    if (context.countryId === 'brazil' && ['boxing', 'mma', 'bjj'].includes(context.styleId)) {
      return visual('contract-brazil', contractBrazil, 'warm', 'center 42%')
    }
    if (context.countryId === 'usa') return visual('contract-usa', contractUsa, 'prestige', 'center 40%')
    if (asianCountries.has(context.countryId)) return visual('contract-asia', contractAsia, 'prestige', 'center 42%')
  }

  if (/pesee|balance|gestion du poids|poids devient|descente de poids/.test(text)) {
    return context.styleId === 'mma'
      ? visual('weigh-in-mma', weighInMma, 'dramatic', 'center 44%')
      : visual('weigh-in-boxing-mma', weighInBoxingMma, 'dramatic', 'center 46%')
  }

  if (/conference|presse|micro|media day/.test(text)) {
    if (context.styleId === 'boxing' && isMajorStage(text)) {
      return visual('press-boxing-world', pressBoxingWorld, 'prestige', 'center 48%')
    }
    if (asianCountries.has(context.countryId) && isMajorStage(text)) {
      return visual('press-world-asia', pressWorldAsia, 'prestige', 'center 46%')
    }
    return visual('social-media', socialMedia, 'cold', 'center 48%')
  }

  if (/fan-photo|airport-fans|jeune fan|selfie|photo avec/.test(text)) {
    return asianCountries.has(context.countryId)
      ? visual('fans-asia', fansAsia, 'warm', 'center 40%')
      : visual('social-media', socialMedia, 'warm', 'center 48%')
  }

  if (/reseaux|viral|buzz|influenceur|chaine video|youtube|publication/.test(text)) {
    return visual('social-media', socialMedia, 'cold', 'center 48%')
  }

  if (/charity-gala|gala|tapis rouge|ceremonie/.test(text)) {
    return asianCountries.has(context.countryId) && context.money >= 100_000
      ? visual('luxury-gala-asia', luxuryGalaAsia, 'prestige', 'center 46%')
      : visual('gala-red-carpet', galaRedCarpet, 'prestige', 'center 48%')
  }

  if (/nightclub|boite de nuit|club le plus en vue|plus grosse bouteille|soiree derape/.test(text)) {
    if (asianCountries.has(context.countryId)) {
      return visual('luxury-nightlife-asia', luxuryNightlifeAsia, 'warm', 'center 42%')
    }
    if (context.money >= 100_000 && (context.countryId === 'usa' || europeanCountries.has(context.countryId))) {
      return visual('luxury-nightlife-west', luxuryNightlifeWest, 'warm', 'center 42%')
    }
    return visual('luxury-nightclub', luxuryNightclub, 'dramatic', 'center 48%')
  }

  if (/restaurant|diner|repas de gala|table privee/.test(text) && context.money >= 50_000) {
    return visual('luxury-dinner', luxuryDinner, 'prestige', 'center 48%')
  }

  if (/villa|maison|logement|chez-soi|propriete/.test(text) && context.money >= 90_000) {
    return visual('luxury-villa', luxuryVilla, 'prestige', 'center 48%')
  }

  if (/voiture|bolide|supercar/.test(text) && context.money >= 45_000) {
    if (context.countryId === 'usa') return visual('luxury-car-usa', luxuryCarUsa, 'prestige', 'center 48%')
    if (europeanCountries.has(context.countryId)) {
      return visual('luxury-car-europe', luxuryCarEurope, 'prestige', 'center 48%')
    }
    if (asianCountries.has(context.countryId)) return visual('luxury-car-asia', luxuryCarAsia, 'prestige', 'center 48%')
    return visual('luxury-supercar', luxurySupercar, 'prestige', 'center 48%')
  }

  if (/jet prive|premiere classe|avion prive/.test(text) && context.money >= 250_000) {
    return visual('travel-private-jet', travelPrivateJet, 'prestige', 'center 48%')
  }
  if (/voyage|deplacement|aeroport|hotel|arrivee/.test(text)) {
    return visual('travel-airport', travelAirport, 'warm', 'center 48%')
  }

  if (/adult-mma-elite-coach|adult-mma-elite-sparring|t.a repere|champion actuel|invitation.*apex|invitation.*ultimate titan/.test(text)) {
    return visual('utc-invitation', utcInvitation, 'prestige', 'center 50%')
  }
  if (/assister|tribune|loge|invitation|spectateur/.test(text) && /apex|ultimate titan|mma/.test(text)) {
    return visual('utc-arena-vip', utcArenaVip, 'prestige', 'center 48%')
  }
  if (/prime-champion-status|defense garantit|dernier mot du champion|calendrier du roi/.test(text) && context.styleId === 'mma') {
    return asianCountries.has(context.countryId)
      ? visual('utc-champion-asia', utcChampionAsia, 'prestige', 'center 50%')
      : visual('utc-champion-usa', utcChampionUsa, 'prestige', 'center 50%')
  }

  if (/sport-etudes|sport etudes|double projet|cursus olympique|pole national/.test(text)) {
    if (context.countryId === 'usa') return visual('sport-study-usa', sportStudyUsa, 'prestige', 'center 50%')
    if (context.countryId === 'china') return visual('sport-study-china', sportStudyChina, 'prestige', 'center 50%')
    if (context.countryId === 'russia') return visual('sport-study-russia', sportStudyRussia, 'prestige', 'center 50%')
    return visual('studying', studying, 'warm', 'center 50%')
  }
  if (/etudes|etudier|scolaire|universite|diplome/.test(text)) {
    return visual('studying', studying, 'warm', 'center 50%')
  }

  if (context.styleId === 'boxing' && /olymp|jeux|mondial/.test(text)) {
    return visual('olympic-boxing-fight', olympicBoxingFight, 'prestige', 'center 42%')
  }

  if (/mentor-disagreement|discussion|equipe|game plan|strategie|reconstruction/.test(text)) {
    return visual('coach-discussion', coachDiscussion, 'cold', 'center 45%')
  }

  if (
    strikingStyles.has(context.styleId)
    && (context.countryId === 'usa' || europeanCountries.has(context.countryId))
    && /coach|mentor|sparring|nouveau depart/.test(text)
  ) {
    return visual('coach-europe-usa', coachEuropeUsa, 'warm', 'center 38%')
  }

  if (isStreetBackground(context) && /rue|bagarre|altercation|soiree|quartier|incident/.test(text)) {
    return context.countryId === 'usa'
      ? visual('street-usa', streetUsa, 'gritty', 'center 50%')
      : visual('street-generic', streetGeneric, 'gritty', 'center 50%')
  }

  if (/vestiaire|locker|recuperation|apres le combat/.test(text)) {
    return visual('locker-room', lockerRoom, 'cold', 'center 50%')
  }

  const schoolScene = eliteSchoolVisual(context, text)
  if (schoolScene) return schoolScene

  const trainingScene = youthTrainingVisual(context, text)
  if (trainingScene) return trainingScene

  if (context.isProfessional && context.notoriety >= 90 && /ceinture|champion/.test(text)) {
    return visual('international-belt', internationalBelt, 'prestige', 'center 58%')
  }

  return null
}
