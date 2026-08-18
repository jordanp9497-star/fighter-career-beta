import type { User } from '@supabase/supabase-js'
import type { CareerSaveBundle, CareerSlot, LocalCareerSlotSummary } from './careerSaveSlots'
import { supabase } from './supabase'

export interface CloudCareerSave {
  id: string
  user_id: string
  slot: CareerSlot
  save_version: number
  career_id: string | null
  fighter_name: string
  summary: Record<string, unknown>
  payload: CareerSaveBundle
  created_at: string
  updated_at: string
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase n’est pas configuré.')
  return supabase
}

export async function listCloudCareerSaves(): Promise<CloudCareerSave[]> {
  const { data, error } = await requireSupabase()
    .from('career_saves')
    .select('*')
    .order('slot')
  if (error) throw error
  return (data ?? []) as CloudCareerSave[]
}

export async function uploadCareerSave(user: User, local: LocalCareerSlotSummary, bundle: CareerSaveBundle) {
  const { data, error } = await requireSupabase()
    .from('career_saves')
    .upsert({
      user_id: user.id,
      slot: local.slot,
      save_version: 2,
      career_id: local.careerId,
      fighter_name: local.fighterName,
      summary: { record: local.record },
      payload: bundle,
    }, { onConflict: 'user_id,slot' })
    .select()
    .single()
  if (error) throw error
  return data as CloudCareerSave
}

export async function deleteCloudCareerSave(slot: CareerSlot) {
  const { error } = await requireSupabase().from('career_saves').delete().eq('slot', slot)
  if (error) throw error
}
