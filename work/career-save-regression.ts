import { archiveLocalCareer, deleteLocalCareerArchive, getLocalCareerArchives, getLocalSlotSummary, writeLocalBundle, type CareerArchiveDetails } from '../src/careerSaveSlots'

class MemoryStorage implements Storage {
  private values = new Map<string, string>()

  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: new MemoryStorage() })

let assertions = 0
function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message)
  assertions += 1
}

const setup = { identity: { firstName: 'Amina', lastName: 'Diallo' } }
const progress = { careerId: 'career-amina', record: { amateurWins: 6, amateurLosses: 1, proWins: 18, proLosses: 4 }, phase: 'retired' }
writeLocalBundle(1, { setup, progress, updatedAt: '2026-08-18T10:00:00.000Z' })
assert(getLocalSlotSummary(1)?.fighterName === 'Amina Diallo', 'La carrière active doit exposer le nom du fighter plutôt qu’un numéro technique.')

const details: CareerArchiveDetails = {
  fighterName: 'Amina Diallo',
  nickname: 'The Lioness',
  countryName: 'France',
  retirementAge: 41,
  score: 94,
  legacyTitle: 'Combattante légendaire',
  record: '24-5',
  professionalRecord: '18-4',
  peakLeague: 'UTC · United Titan Championship',
  belts: ['Ceinture mondiale UTC'],
  titleDefenses: 3,
  fortune: 4_500_000,
}

const archive = archiveLocalCareer(1, details)
assert(archive?.fighterName === 'Amina Diallo', 'La clôture doit créer une archive nominative.')
assert(getLocalSlotSummary(1) === null, 'Archiver doit libérer la carrière active pour une nouvelle partie.')
assert(getLocalCareerArchives().length === 1, 'L’archive doit rester disponible après la clôture.')
assert(getLocalCareerArchives()[0]?.score === 94, 'La note finale doit être conservée dans les archives.')

deleteLocalCareerArchive('career-amina')
assert(getLocalCareerArchives().length === 0, 'Une archive supprimée ne doit plus apparaître dans l’historique.')

console.log(`Sauvegardes de carrière : ${assertions} assertions validées.`)
