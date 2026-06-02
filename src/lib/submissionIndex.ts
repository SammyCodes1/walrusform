// This file is browser-only. Never import in server components.
import { uploadJSONToWalrus, fetchJSONFromWalrus } from './walrus'

export type SubmissionPointer = {
  submissionId: string
  blobId: string
  submittedAt: string
  formId: string
}

export type FormSubmissionIndex = {
  formId: string
  schemaBlobId: string
  version: number
  updatedAt: string
  submissions: SubmissionPointer[]
}

// ─── LOCAL POINTER KEY ───────────────────────────────
// This key stores the LATEST Walrus blob ID of the index
// It is the bridge between localStorage and Walrus

function indexPointerKey(formId: string): string {
  return `wf_index_ptr_${formId}`
}

function indexCacheKey(formId: string): string {
  return `wf_index_cache_${formId}`
}

// ─── READ INDEX ──────────────────────────────────────

import { getFormFromRegistry } from './sui'

export async function readSubmissionIndex(
  formId: string
): Promise<FormSubmissionIndex> {
  
  // Step 1: Get the latest index blobId from localStorage
  let indexBlobId = localStorage.getItem(indexPointerKey(formId))
  
  if (!indexBlobId) {
    // Try to get from blockchain registry
    try {
      const registryData = await getFormFromRegistry(formId)
      if (registryData && registryData.indexBlobId) {
        indexBlobId = registryData.indexBlobId
        localStorage.setItem(indexPointerKey(formId), indexBlobId)
      }
    } catch (e) {
      console.warn("Failed to fetch registry data for index", e)
    }
  }

  if (!indexBlobId) {
    // No index yet — return empty
    return {
      formId,
      schemaBlobId: localStorage.getItem(`schema_blob_${formId}`) || '',
      version: 0,
      updatedAt: new Date().toISOString(),
      submissions: [],
    }
  }
  
  // Step 2: Fetch index from Walrus
  try {
    const index = await fetchJSONFromWalrus(indexBlobId)
    if (index && Array.isArray(index.submissions)) {
      // Cache it locally
      localStorage.setItem(indexCacheKey(formId), JSON.stringify(index))
      return index
    }
  } catch (err) {
    console.warn('Failed to fetch index from Walrus:', err)
  }
  
  // Step 3: Fallback to local cache
  try {
    const cached = localStorage.getItem(indexCacheKey(formId))
    if (cached) {
      return JSON.parse(cached)
    }
  } catch {}
  
  // Step 4: Fallback to old format
  try {
    const oldIndex = localStorage.getItem(`index_${formId}`)
    if (oldIndex) {
      const parsed = JSON.parse(oldIndex)
      const oldSubs = parsed?.submissionBlobIds || []
      return {
        formId,
        schemaBlobId: parsed?.schemaBlobId || '',
        version: 1,
        updatedAt: new Date().toISOString(),
        submissions: oldSubs.map((s: any) => ({
          submissionId: s.submissionId || s.id,
          blobId: s.blobId,
          submittedAt: s.submittedAt,
          formId,
        })),
      }
    }
  } catch {}
  
  return {
    formId,
    schemaBlobId: '',
    version: 0,
    updatedAt: new Date().toISOString(),
    submissions: [],
  }
}

// ─── WRITE INDEX ─────────────────────────────────────

export async function addSubmissionToIndex(
  formId: string,
  pointer: SubmissionPointer
): Promise<string> {
  
  // Read current index
  const current = await readSubmissionIndex(formId)
  
  // Add new submission
  const updated: FormSubmissionIndex = {
    ...current,
    version: (current.version || 0) + 1,
    updatedAt: new Date().toISOString(),
    submissions: [...current.submissions, pointer],
  }
  
  // Upload new index to Walrus
  const newIndexBlobId = await uploadJSONToWalrus(updated)
  
  // Save the new index blobId as the pointer
  localStorage.setItem(indexPointerKey(formId), newIndexBlobId)
  
  // Cache the full index locally
  localStorage.setItem(indexCacheKey(formId), JSON.stringify(updated))
  
  // Update count
  localStorage.setItem(`count_${formId}`, String(updated.submissions.length))
  
  // Old format compat
  localStorage.setItem(`index_${formId}`, JSON.stringify({
    formId,
    schemaBlobId: updated.schemaBlobId,
    submissionBlobIds: updated.submissions,
  }))
  
  console.log(`✅ Index updated on Walrus: ${newIndexBlobId}`)
  console.log(`✅ Total submissions: ${updated.submissions.length}`)
  
  // Broadcast to other tabs
  try {
    window.dispatchEvent(new CustomEvent('wf:new_submission', {
      detail: {
        formId,
        count: updated.submissions.length,
        indexBlobId: newIndexBlobId,
      }
    }))
  } catch {}
  
  try {
    const bc = new BroadcastChannel('wf_submissions')
    bc.postMessage({
      type: 'NEW_SUBMISSION',
      formId,
      count: updated.submissions.length,
      indexBlobId: newIndexBlobId,
    })
    setTimeout(() => bc.close(), 500)
  } catch {}
  
  return newIndexBlobId
}

// ─── INITIALIZE INDEX ON PUBLISH ─────────────────────

export async function initializeSubmissionIndex(
  formId: string,
  schemaBlobId: string
): Promise<string> {
  
  const index: FormSubmissionIndex = {
    formId,
    schemaBlobId,
    version: 1,
    updatedAt: new Date().toISOString(),
    submissions: [],
  }
  
  const indexBlobId = await uploadJSONToWalrus(index)
  
  // Save pointer
  localStorage.setItem(indexPointerKey(formId), indexBlobId)
  localStorage.setItem(indexCacheKey(formId), JSON.stringify(index))
  localStorage.setItem(`count_${formId}`, '0')
  
  console.log(`✅ Index initialized: ${indexBlobId}`)
  return indexBlobId
}

// ─── GET INDEX BLOB ID ────────────────────────────────

export function getIndexBlobId(formId: string): string | null {
  return localStorage.getItem(indexPointerKey(formId))
}

export function saveIndexBlobId(formId: string, blobId: string): void {
  localStorage.setItem(indexPointerKey(formId), blobId)
}
