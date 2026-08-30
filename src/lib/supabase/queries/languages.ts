import { supabase } from '../client'
import type { LanguageRow } from '../types'

export async function getActiveLanguages(): Promise<LanguageRow[]> {
  const { data, error } = await supabase
    .from('languages')
    .select(
      'code, name, native_name, is_rtl, is_primary, is_active, sort_order',
    )
    .eq('is_active', true)
    .order('sort_order')

  if (error) {
    throw error
  }

  return (data ?? []) as LanguageRow[]
}
