export function buildFormShareUrl(
  formId: string,
  schemaBlobId?: string | null,
  indexBlobId?: string | null
): string {
  const base = process.env.NEXT_PUBLIC_APP_URL || 
    (typeof window !== 'undefined' ? window.location.origin : '')
  
  let idxParam = indexBlobId ? `&idx=${indexBlobId}` : ''
  if (!indexBlobId && typeof window !== 'undefined') {
    const localIdx = localStorage.getItem(`wf_index_ptr_${formId}`)
    if (localIdx) idxParam = `&idx=${localIdx}`
  }
  if (schemaBlobId && schemaBlobId.length > 10) {
    return `${base}/f/${formId}?blob=${schemaBlobId}${idxParam}`
  }
  
  // Try to find blobId from localStorage as fallback
  if (typeof window !== 'undefined') {
    const direct = localStorage.getItem(`schema_blob_${formId}`)
    if (direct) return `${base}/f/${formId}?blob=${direct}${idxParam}`
    
    try {
      const idx = localStorage.getItem(`index_${formId}`)
      if (idx) {
        const parsed = JSON.parse(idx)
        if (parsed?.schemaBlobId) {
          return `${base}/f/${formId}?blob=${parsed.schemaBlobId}${idxParam}`
        }
      }
    } catch {}
  }
  
  // No blobId available — return base URL
  // This will only work in the same browser
  return `${base}/f/${formId}`
}

export function copyFormLink(
  formId: string,
  schemaBlobId?: string | null,
  indexBlobId?: string | null
): Promise<void> {
  const url = buildFormShareUrl(formId, schemaBlobId, indexBlobId)
  return navigator.clipboard.writeText(url)
}
