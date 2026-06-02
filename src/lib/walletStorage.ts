import { FormSchema } from './types'

// ─── KEY BUILDERS ─────────────────────────────────────

// All keys for a wallet are namespaced under its address
// so multiple wallets can use the same browser safely

function walletKey(address: string, suffix: string): string {
  // Normalize address to lowercase
  const addr = address.toLowerCase().trim()
  return `wf_${addr}_${suffix}`
}

// ─── WALLET REGISTRY ──────────────────────────────────
// Tracks which wallets have ever used this browser
// So we can restore data when any known wallet connects

export function registerWallet(address: string): void {
  try {
    const addr = address.toLowerCase().trim()
    const raw = localStorage.getItem('wf_known_wallets')
    const known: string[] = raw ? JSON.parse(raw) : []
    if (!known.includes(addr)) {
      known.push(addr)
      localStorage.setItem('wf_known_wallets', JSON.stringify(known))
    }
  } catch (e) {
    console.error('Failed to register wallet', e)
  }
}

export function getKnownWallets(): string[] {
  try {
    const raw = localStorage.getItem('wf_known_wallets')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

// ─── FORM REGISTRY PER WALLET ─────────────────────────

export type WalletFormRecord = {
  formId: string
  title: string
  description: string
  schemaBlobId: string
  accentColor: string
  isPublished: boolean
  createdAt: string
  updatedAt: string
  fieldCount: number
  submitButtonText: string
  successMessage: string
  walletAddress: string
  capObjectId?: string         // Sui FormCap object ID
  packageId?: string           // contract package ID used
  transactionDigest?: string   // mint transaction digest
}

// Save a form record tied to a wallet address
export function saveFormRecord(
  walletAddress: string,
  record: WalletFormRecord
): void {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const key = walletKey(addr, 'forms')
    
    const existing = getFormRecords(addr)
    const index = existing.findIndex(f => f.formId === record.formId)
    
    if (index >= 0) {
      existing[index] = { ...record, updatedAt: new Date().toISOString() }
    } else {
      existing.push(record)
    }
    
    localStorage.setItem(key, JSON.stringify(existing))
    
    // Also register this wallet as known
    registerWallet(addr)
    
  } catch (e) {
    console.error('Failed to save form record', e)
  }
}

// Get all forms owned by a wallet address
export function getFormRecords(walletAddress: string): WalletFormRecord[] {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const key = walletKey(addr, 'forms')
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

// Get a single form record
export function getFormRecord(
  walletAddress: string,
  formId: string
): WalletFormRecord | null {
  try {
    const records = getFormRecords(walletAddress)
    return records.find(r => r.formId === formId) || null
  } catch {
    return null
  }
}

// Delete a form record from a wallet
export function deleteFormRecord(
  walletAddress: string,
  formId: string
): void {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const key = walletKey(addr, 'forms')
    const existing = getFormRecords(addr)
    const updated = existing.filter(f => f.formId !== formId)
    localStorage.setItem(key, JSON.stringify(updated))
    
    // Also clean up associated data
    localStorage.removeItem(`index_${formId}`)
    localStorage.removeItem(`count_${formId}`)
    localStorage.removeItem(`admin_state_${formId}`)
    localStorage.removeItem(`cap_${formId}`)
    localStorage.removeItem(`index_blobid_${formId}`)
    
  } catch (e) {
    console.error('Failed to delete form record', e)
  }
}

// Update just the published status
export function updateFormPublishStatus(
  walletAddress: string,
  formId: string,
  isPublished: boolean
): void {
  try {
    const record = getFormRecord(walletAddress, formId)
    if (!record) return
    saveFormRecord(walletAddress, {
      ...record,
      isPublished,
      updatedAt: new Date().toISOString(),
    })
  } catch (e) {
    console.error('Failed to update publish status', e)
  }
}

// ─── CAP OBJECT STORAGE ───────────────────────────────
// Stores the Sui FormCap object ID for each form
// Needed to update the on-chain index later

export function saveFormCap(
  walletAddress: string,
  formId: string,
  capObjectId: string
): void {
  try {
    const addr = walletAddress.toLowerCase().trim()
    
    // Store in wallet-keyed storage
    const caps = getFormCaps(addr)
    caps[formId] = capObjectId
    localStorage.setItem(walletKey(addr, 'caps'), JSON.stringify(caps))
    
    // Also store in legacy key for backwards compatibility
    localStorage.setItem(`cap_${formId}`, capObjectId)
    
  } catch (e) {
    console.error('Failed to save form cap', e)
  }
}

export function getFormCap(
  walletAddress: string,
  formId: string
): string | null {
  try {
    const addr = walletAddress.toLowerCase().trim()
    
    // Try wallet-keyed storage first
    const caps = getFormCaps(addr)
    if (caps[formId]) return caps[formId]
    
    // Fallback to legacy key
    return localStorage.getItem(`cap_${formId}`)
    
  } catch {
    return null
  }
}

export function getFormCaps(walletAddress: string): Record<string, string> {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const raw = localStorage.getItem(walletKey(addr, 'caps'))
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

// ─── SCHEMA CACHE ─────────────────────────────────────
// Cache fetched schemas to avoid re-fetching from Walrus
// on every dashboard load

export function cacheFormSchema(
  walletAddress: string,
  formId: string,
  schema: FormSchema
): void {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const key = walletKey(addr, `schema_${formId}`)
    localStorage.setItem(key, JSON.stringify({
      schema,
      cachedAt: new Date().toISOString(),
    }))
  } catch (e) {
    console.error('Failed to cache schema', e)
  }
}

export function getCachedSchema(
  walletAddress: string,
  formId: string
): FormSchema | null {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const key = walletKey(addr, `schema_${formId}`)
    const raw = localStorage.getItem(key)
    if (!raw) return null
    
    const { schema, cachedAt } = JSON.parse(raw)
    
    // Cache is valid for 24 hours
    const ageMs = Date.now() - new Date(cachedAt).getTime()
    if (ageMs > 24 * 60 * 60 * 1000) return null
    
    return schema
  } catch {
    return null
  }
}

// ─── LAST CONNECTED WALLET ────────────────────────────
// Tracks the most recently connected wallet
// Used to pre-load data before wallet connection confirms

export function saveLastConnectedWallet(address: string): void {
  try {
    localStorage.setItem('wf_last_wallet', address.toLowerCase().trim())
  } catch (e) {
    console.error('Failed to save last wallet', e)
  }
}

export function getLastConnectedWallet(): string | null {
  try {
    return localStorage.getItem('wf_last_wallet')
  } catch {
    return null
  }
}

// ─── MIGRATION ────────────────────────────────────────
// Migrates old non-wallet-keyed data to the new format
// Run once when a wallet connects

export function migrateOldData(walletAddress: string): void {
  try {
    const addr = walletAddress.toLowerCase().trim()
    
    // Check if migration already done for this wallet
    const migrationKey = `wf_migrated_${addr}`
    if (localStorage.getItem(migrationKey)) return
    
    // Look for old-format owned_form_ids
    const oldIds = localStorage.getItem('owned_form_ids')
    if (!oldIds) {
      localStorage.setItem(migrationKey, 'true')
      return
    }
    
    const formIds: string[] = JSON.parse(oldIds)
    if (formIds.length === 0) {
      localStorage.setItem(migrationKey, 'true')
      return
    }
    
    console.log(`Migrating ${formIds.length} forms to wallet ${addr}`)
    
    formIds.forEach(formId => {
      // Check if this form is already registered to this wallet
      const existing = getFormRecord(addr, formId)
      if (existing) return
      
      // Try to reconstruct a minimal record from old data
      const capObjectId = localStorage.getItem(`cap_${formId}`)
      const indexRaw = localStorage.getItem(`index_${formId}`)
      const index = indexRaw ? JSON.parse(indexRaw) : null
      
      const record: WalletFormRecord = {
        formId,
        title: 'Recovered Form',
        description: '',
        schemaBlobId: index?.schemaBlobId || '',
        accentColor: 'rgba(120,40,200,0.8)',
        isPublished: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        fieldCount: 0,
        submitButtonText: 'Submit',
        successMessage: 'Thank you!',
        walletAddress: addr,
        capObjectId: capObjectId || undefined,
      }
      
      saveFormRecord(addr, record)
    })
    
    // Save caps
    formIds.forEach(formId => {
      const cap = localStorage.getItem(`cap_${formId}`)
      if (cap) saveFormCap(addr, formId, cap)
    })
    
    localStorage.setItem(migrationKey, 'true')
    console.log('Migration complete')
    
  } catch (e) {
    console.error('Migration failed', e)
  }
}

// ─── STATS ────────────────────────────────────────────

export type WalletStats = {
  totalForms: number
  publishedForms: number
  totalSubmissions: number
}

export function getWalletStats(walletAddress: string): WalletStats {
  try {
    const addr = walletAddress.toLowerCase().trim()
    const records = getFormRecords(addr)
    
    let totalSubmissions = 0
    records.forEach(r => {
      const count = localStorage.getItem(`count_${r.formId}`)
      totalSubmissions += count ? parseInt(count, 10) : 0
    })
    
    return {
      totalForms: records.length,
      publishedForms: records.filter(r => r.isPublished).length,
      totalSubmissions,
    }
  } catch {
    return { totalForms: 0, publishedForms: 0, totalSubmissions: 0 }
  }
}
