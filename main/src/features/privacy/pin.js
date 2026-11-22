import { supabase } from '../../lib/supabase'

const PIN_PATTERN = /^\d{4}$/

export const isValidPin = (pin) => PIN_PATTERN.test(pin)

export const digitsOnly = (value) => value.replace(/\D/g, '').slice(0, 4)

export async function hashPin(pin, userId) {
  const data = new TextEncoder().encode(`${userId}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function loadPinHash() {
  const { data, error } = await supabase
    .from('privacy_pins')
    .select('pin_hash')
    .maybeSingle()

  if (error) throw error
  return data?.pin_hash ?? null
}

export async function savePinHash(userId, pin) {
  const pinHash = await hashPin(pin, userId)
  const { error } = await supabase
    .from('privacy_pins')
    .upsert(
      { user_id: userId, pin_hash: pinHash, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )

  if (error) throw error
  return pinHash
}

export function friendlyPinError(error, action) {
  const message = error?.message || ''
  const missingTable = error?.code === 'PGRST205'
    || error?.code === '42P01'
    || /privacy_pins/i.test(message)

  if (missingTable) {
    return 'The privacy PIN table is not set up yet. Run main/supabase/privacy_pin.sql in the Supabase SQL editor, then refresh.'
  }

  if (action === 'save') return "Couldn't save your PIN. Try again."
  return "Couldn't check your PIN. Try again."
}
