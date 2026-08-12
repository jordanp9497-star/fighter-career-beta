export interface RandomState {
  seed: number
  state: number
}

let seed = Date.now() >>> 0
let state = seed

export function createCareerSeed() {
  const entropy = `${Date.now()}-${performance.now()}-${Math.random()}`
  let hash = 2166136261
  for (let index = 0; index < entropy.length; index += 1) {
    hash ^= entropy.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function initializeRandom(nextSeed = createCareerSeed()) {
  seed = nextSeed >>> 0
  state = seed
  return seed
}

export function restoreRandom(snapshot: RandomState) {
  seed = snapshot.seed >>> 0
  state = snapshot.state >>> 0
}

export function getRandomState(): RandomState {
  return { seed, state }
}

export function random() {
  state = (state + 0x6D2B79F5) >>> 0
  let mixed = state
  mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1)
  mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61)
  return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296
}
