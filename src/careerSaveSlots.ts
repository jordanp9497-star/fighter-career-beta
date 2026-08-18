import type { FighterIdentity } from './gameData'

export type CareerSlot = 1 | 2

export const careerSlots: CareerSlot[] = [1, 2]
export const legacySetupSaveKey = 'fighter-career-setup-v2'
export const legacyProgressSaveKey = 'fighter-career-progress-v2'

const metadataKey = 'fighter-career-slot-metadata-v1'
const legacyMigrationKey = 'fighter-career-legacy-slot-migration-v1'
const careerArchivesKey = 'fighter-career-archives-v1'

interface SlotMetadata {
  updatedAt: string
}

export interface CareerSaveBundle {
  setup: unknown
  progress: unknown
  updatedAt: string
}

export interface LocalCareerSlotSummary {
  slot: CareerSlot
  fighterName: string
  careerId: string | null
  record: string | null
  updatedAt: string
}

export interface CareerArchiveDetails {
  fighterName: string
  nickname: string | null
  countryName: string
  retirementAge: number
  score: number
  legacyTitle: string
  record: string
  professionalRecord: string
  peakLeague: string
  belts: string[]
  titleDefenses: number
  fortune: number
}

export interface LocalCareerArchive extends CareerArchiveDetails {
  id: string
  careerId: string | null
  archivedAt: string
}

interface SavedSetup {
  identity?: FighterIdentity
}

interface SavedProgress {
  careerId?: string
  record?: {
    amateurWins?: number
    amateurLosses?: number
    proWins?: number
    proLosses?: number
  }
}

function getMetadata(): Partial<Record<CareerSlot, SlotMetadata>> {
  try {
    return JSON.parse(localStorage.getItem(metadataKey) ?? '{}') as Partial<Record<CareerSlot, SlotMetadata>>
  } catch {
    return {}
  }
}

function setMetadata(metadata: Partial<Record<CareerSlot, SlotMetadata>>) {
  localStorage.setItem(metadataKey, JSON.stringify(metadata))
}

export function getSlotSetupKey(slot: CareerSlot) {
  return `fighter-career-slot-${slot}-setup-v2`
}

export function getSlotProgressKey(slot: CareerSlot) {
  return `fighter-career-slot-${slot}-progress-v2`
}

export function touchLocalSlot(slot: CareerSlot, updatedAt = new Date().toISOString()) {
  setMetadata({ ...getMetadata(), [slot]: { updatedAt } })
}

export function migrateLegacyCareer(): boolean {
  if (localStorage.getItem(legacyMigrationKey) === 'done') return false
  const setup = localStorage.getItem(legacySetupSaveKey)
  const progress = localStorage.getItem(legacyProgressSaveKey)
  if (!setup || !progress || hasCompleteLocalSave(1)) {
    localStorage.setItem(legacyMigrationKey, 'done')
    return false
  }
  localStorage.setItem(getSlotSetupKey(1), setup)
  localStorage.setItem(getSlotProgressKey(1), progress)
  touchLocalSlot(1)
  localStorage.setItem(legacyMigrationKey, 'done')
  return true
}

export function loadSlotSetup<T>(slot: CareerSlot): T | null {
  try {
    const serialized = localStorage.getItem(getSlotSetupKey(slot))
    return serialized ? JSON.parse(serialized) as T : null
  } catch {
    return null
  }
}

export function hasCompleteLocalSave(slot: CareerSlot) {
  return Boolean(localStorage.getItem(getSlotSetupKey(slot)) && localStorage.getItem(getSlotProgressKey(slot)))
}

export function saveSlotSetup(slot: CareerSlot, setup: unknown) {
  localStorage.setItem(getSlotSetupKey(slot), JSON.stringify(setup))
  touchLocalSlot(slot)
}

export function deleteLocalSlot(slot: CareerSlot) {
  localStorage.removeItem(getSlotSetupKey(slot))
  localStorage.removeItem(getSlotProgressKey(slot))
  const metadata = getMetadata()
  delete metadata[slot]
  setMetadata(metadata)
}

export function getLocalCareerArchives(): LocalCareerArchive[] {
  try {
    const archives = JSON.parse(localStorage.getItem(careerArchivesKey) ?? '[]') as LocalCareerArchive[]
    return archives
      .filter((archive) => archive && typeof archive.id === 'string' && typeof archive.fighterName === 'string')
      .sort((a, b) => b.archivedAt.localeCompare(a.archivedAt))
  } catch {
    return []
  }
}

export function archiveLocalCareer(slot: CareerSlot, details: CareerArchiveDetails): LocalCareerArchive | null {
  const local = getLocalSlotSummary(slot)
  if (!local) return null
  const archivedAt = new Date().toISOString()
  const archive: LocalCareerArchive = {
    ...details,
    id: local.careerId ?? `career-archive-${archivedAt}-${slot}`,
    careerId: local.careerId,
    archivedAt,
  }
  const archives = getLocalCareerArchives().filter((entry) => entry.id !== archive.id)
  localStorage.setItem(careerArchivesKey, JSON.stringify([archive, ...archives].slice(0, 30)))
  deleteLocalSlot(slot)
  return archive
}

export function deleteLocalCareerArchive(archiveId: string) {
  const archives = getLocalCareerArchives().filter((archive) => archive.id !== archiveId)
  localStorage.setItem(careerArchivesKey, JSON.stringify(archives))
}

export function readLocalBundle(slot: CareerSlot): CareerSaveBundle | null {
  try {
    const setup = localStorage.getItem(getSlotSetupKey(slot))
    const progress = localStorage.getItem(getSlotProgressKey(slot))
    if (!setup || !progress) return null
    return {
      setup: JSON.parse(setup) as unknown,
      progress: JSON.parse(progress) as unknown,
      updatedAt: getMetadata()[slot]?.updatedAt ?? new Date(0).toISOString(),
    }
  } catch {
    return null
  }
}

export function writeLocalBundle(slot: CareerSlot, bundle: CareerSaveBundle) {
  localStorage.setItem(getSlotSetupKey(slot), JSON.stringify(bundle.setup))
  localStorage.setItem(getSlotProgressKey(slot), JSON.stringify(bundle.progress))
  touchLocalSlot(slot, bundle.updatedAt)
}

export function getLocalSlotSummary(slot: CareerSlot): LocalCareerSlotSummary | null {
  const bundle = readLocalBundle(slot)
  if (!bundle) return null
  const setup = bundle.setup as SavedSetup
  const progress = bundle.progress as SavedProgress
  const identity = setup.identity
  const record = progress.record
  const wins = (record?.amateurWins ?? 0) + (record?.proWins ?? 0)
  const losses = (record?.amateurLosses ?? 0) + (record?.proLosses ?? 0)
  return {
    slot,
    fighterName: identity ? `${identity.firstName} ${identity.lastName}`.trim() : 'Combattant sans nom',
    careerId: progress.careerId ?? null,
    record: record ? `${wins}-${losses}` : null,
    updatedAt: bundle.updatedAt,
  }
}
