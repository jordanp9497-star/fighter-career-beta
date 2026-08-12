export type NicknameStyle = 'striking' | 'wrestling' | 'ground' | 'defense' | 'cardio' | 'balanced'

type CombatDomains = Record<'striking' | 'wrestling' | 'ground' | 'defense' | 'cardio', number>

interface CountryNicknameProfile {
  adjective: string
  local: string[]
}

const styleNicknames: Record<NicknameStyle, string[]> = {
  striking: ['God of War', 'The Destroyer', 'The Head Hunter', 'War Machine', 'Thunder Fists', 'The Executioner'],
  wrestling: ['The Bulldozer', 'Iron Grip', 'The Takedown King', 'The Bear', 'The Chain Wrestler', 'The Avalanche'],
  ground: ['The Snake', 'The Anaconda', 'The Submission King', 'The Boa', 'The Trap Master', 'The Black Belt'],
  defense: ['The Ghost', 'The Untouchable', 'The Counter King', 'The Shadow', 'The Wall', 'The Technician'],
  cardio: ['The Relentless', 'The Endless Storm', 'The Pressure Machine', 'Iron Lungs', 'The Grinder', 'The Marathon Fighter'],
  balanced: ['The Complete Weapon', 'The Natural Born Fighter', 'The All-Rounder', 'The Apex', 'The Problem', 'The Hunter'],
}

const countryNicknames: Record<string, CountryNicknameProfile> = {
  france: { adjective: 'French', local: ['The French Warrior', 'Le Tricolore', 'The Blue Warrior', 'Le Conquérant'] },
  usa: { adjective: 'American', local: ['The American Nightmare', 'The Patriot', 'Stars and Strikes', 'The Stateside Savage'] },
  brazil: { adjective: 'Brazilian', local: ['The Brazilian Snake', 'O Predador', 'The Rio Reaper', 'The Carioca Crusher'] },
  thailand: { adjective: 'Thai', local: ['The Siam Warrior', 'Bangkok Thunder', 'The White Elephant', 'The Eight-Limb King'] },
  japan: { adjective: 'Japanese', local: ['The Shogun', 'The Rising Sun', 'The Ronin', 'Tokyo Thunder'] },
  mexico: { adjective: 'Mexican', local: ['El Guerrero', 'The Aztec Warrior', 'El Destructor', 'The Jaguar'] },
  uk: { adjective: 'British', local: ['The Lionheart', 'The Crown Crusher', 'The British Storm', 'London Calling'] },
  germany: { adjective: 'German', local: ['The Iron Eagle', 'The German Machine', 'The Rhine Reaper', 'Der Krieger'] },
  spain: { adjective: 'Spanish', local: ['El Matador', 'The Iberian Wolf', 'The Spanish Storm', 'El Conquistador'] },
  italy: { adjective: 'Italian', local: ['The Roman Wolf', 'The Gladiator', 'The Milan Mauler', 'The Azzurro'] },
  netherlands: { adjective: 'Dutch', local: ['The Dutch Destroyer', 'The Orange Storm', 'The Lowlands Lion', 'The Windmill'] },
  portugal: { adjective: 'Portuguese', local: ['The Lusitanian Lion', 'The Atlantic Storm', 'The Lisboa Hammer', 'O Guerreiro'] },
  belgium: { adjective: 'Belgian', local: ['The Belgian Bull', 'The Lowlands Cobra', 'The Brussels Bruiser', 'Black-Yellow Fury'] },
  ireland: { adjective: 'Irish', local: ['The Celtic Warrior', 'The Emerald Assassin', 'The Dublin Destroyer', 'Irish Thunder'] },
  poland: { adjective: 'Polish', local: ['Polish Power', 'The White Eagle', 'The Warsaw Wolf', 'The Baltic Hammer'] },
  croatia: { adjective: 'Croatian', local: ['The Adriatic Warrior', 'The Balkan Blade', 'The Zagreb Wolf', 'The Croatian Crusher'] },
  switzerland: { adjective: 'Swiss', local: ['Swiss Precision', 'The Alpine Assassin', 'The Helvetic Hammer', 'Mountain Clockwork'] },
  china: { adjective: 'Chinese', local: ['The Red Dragon', 'The Jade Warrior', 'The Great Wall', 'The Shaolin Storm'] },
  russia: { adjective: 'Russian', local: ['The Siberian Bear', 'The Daghestan Eagle', 'The Russian Hammer', 'The Mountain Wolf'] },
  morocco: { adjective: 'Moroccan', local: ['The Atlas Lion', 'The Desert Falcon', 'The Casablanca Cobra', 'The Moroccan Storm'] },
  algeria: { adjective: 'Algerian', local: ['The Desert Fox', 'The Atlas Wolf', 'The Casbah Crusher', 'The Algerian Warrior'] },
}

function seededIndex(seed: number, salt: number, length: number) {
  let value = (seed ^ salt) >>> 0
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
  return ((value ^ (value >>> 16)) >>> 0) % Math.max(1, length)
}

export function getNicknameStyle(domains: CombatDomains): NicknameStyle {
  const entries = Object.entries(domains) as Array<[keyof CombatDomains, number]>
  const sorted = entries.sort((a, b) => b[1] - a[1])
  if (sorted[0][1] - sorted[1][1] <= 2) return 'balanced'
  return sorted[0][0]
}

export function pickFighterNickname(countryId: string, domains: CombatDomains, seed: number) {
  const style = getNicknameStyle(domains)
  const profile = countryNicknames[countryId] ?? { adjective: 'International', local: ['The World Warrior', 'The Nomad', 'The Global Threat'] }
  const stylePool = styleNicknames[style]
  const styleChoice = stylePool[seededIndex(seed, 17, stylePool.length)]
  const noun = styleChoice.replace(/^The /, '')
  const hybridPool = [
    `The ${profile.adjective} ${noun}`,
    `${profile.adjective} ${noun}`,
    `The ${profile.adjective} Warrior`,
  ]
  const candidates = [...profile.local, ...stylePool, ...hybridPool]
  return candidates[seededIndex(seed, 43, candidates.length)]
}

export function formatFighterName(firstName: string, lastName: string, nickname?: string | null) {
  return nickname ? `${firstName} “${nickname}” ${lastName}` : `${firstName} ${lastName}`
}
