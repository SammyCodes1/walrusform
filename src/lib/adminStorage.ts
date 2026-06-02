import { AdminState, AdminNote, Priority, Submission, FormSchema, SubmissionMeta, FormIndex, FieldAnswer, FormField } from './types'

export function getAdminState(formId: string): AdminState {
  try {
    const raw = localStorage.getItem(`admin_state_${formId}`)
    if (!raw) return { notes: {} }
    return JSON.parse(raw)
  } catch {
    return { notes: {} }
  }
}

export function saveAdminState(formId: string, state: AdminState): void {
  try {
    localStorage.setItem(`admin_state_${formId}`, JSON.stringify(state))
  } catch (e) {
    console.error('Failed to save admin state', e)
  }
}

export function getNote(formId: string, submissionId: string): AdminNote | null {
  const state = getAdminState(formId)
  return state.notes[submissionId] || null
}

export function saveNote(formId: string, note: AdminNote): void {
  const state = getAdminState(formId)
  state.notes[note.submissionId] = note
  saveAdminState(formId, state)
}

export function deleteNote(formId: string, submissionId: string): void {
  const state = getAdminState(formId)
  delete state.notes[submissionId]
  saveAdminState(formId, state)
}

export function updatePriority(
  formId: string, 
  submissionId: string, 
  priority: Priority
): void {
  const state = getAdminState(formId)
  const existing = state.notes[submissionId]
  state.notes[submissionId] = {
    submissionId,
    formId,
    note: existing?.note || '',
    priority,
    tags: existing?.tags || [],
    isStarred: existing?.isStarred || false,
    updatedAt: new Date().toISOString(),
    createdAt: existing?.createdAt || new Date().toISOString(),
  }
  saveAdminState(formId, state)
}

export function toggleStar(formId: string, submissionId: string): void {
  const state = getAdminState(formId)
  const existing = state.notes[submissionId]
  state.notes[submissionId] = {
    submissionId,
    formId,
    note: existing?.note || '',
    priority: existing?.priority || 'none',
    tags: existing?.tags || [],
    isStarred: !existing?.isStarred,
    updatedAt: new Date().toISOString(),
    createdAt: existing?.createdAt || new Date().toISOString(),
  }
  saveAdminState(formId, state)
}

export function addTag(
  formId: string, 
  submissionId: string, 
  tag: string
): void {
  const state = getAdminState(formId)
  const existing = state.notes[submissionId]
  const tags = existing?.tags || []
  if (!tags.includes(tag)) tags.push(tag)
  state.notes[submissionId] = {
    submissionId,
    formId,
    note: existing?.note || '',
    priority: existing?.priority || 'none',
    tags,
    isStarred: existing?.isStarred || false,
    updatedAt: new Date().toISOString(),
    createdAt: existing?.createdAt || new Date().toISOString(),
  }
  saveAdminState(formId, state)
}

export function removeTag(
  formId: string, 
  submissionId: string, 
  tag: string
): void {
  const state = getAdminState(formId)
  const existing = state.notes[submissionId]
  if (!existing) return
  existing.tags = existing.tags.filter(t => t !== tag)
  existing.updatedAt = new Date().toISOString()
  saveAdminState(formId, state)
}

// ─── HELPER: Strip ALL HTML tags from a string ───────
function stripHTML(html: string): string {
  if (!html) return ''
  const text = html
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '...')
    .replace(/<\/p>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/div>/gi, ' ')
    .replace(/<\/li>/gi, '; ')
    .replace(/<\/h[1-6]>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return text
}

// ─── HELPER: Format a field answer for CSV ───────────
function formatAnswerForCSV(
  answer: FieldAnswer | undefined,
  field: FormField
): string {
  if (!answer) return ''
  if (answer.value === null || answer.value === undefined) return ''

  switch (field.type) {

    // ─── STAR RATING ──────────────────────────────────
    // Show as "10 / 10" with a space around slash
    // The space prevents Excel from reading it as a date
    case 'star_rating': {
      const rating = Number(answer.value)
      if (isNaN(rating)) return ''
      const max = field.maxRating || 5
      // Use " out of " format — Excel cannot misread this as a date
      return `${rating} out of ${max}`
    }

    // ─── CHECKBOXES ───────────────────────────────────
    // answer.value is an array of OPTION IDs or OPTION LABELS
    // We must resolve IDs back to their label text
    case 'checkbox': {
      const selectedValues = Array.isArray(answer.value)
        ? answer.value
        : [answer.value]

      if (selectedValues.length === 0) return ''

      // Try to resolve each value to its label
      const resolvedLabels = selectedValues.map((val: string) => {
        // If field has options, find the label for this ID or value
        if (field.options && field.options.length > 0) {
          // Try matching by ID first
          const byId = field.options.find(opt => opt.id === val)
          if (byId) return byId.label

          // Try matching by label directly (value IS the label)
          const byLabel = field.options.find(
            opt => opt.label.toLowerCase() === String(val).toLowerCase()
          )
          if (byLabel) return byLabel.label

          // If it's a UUID-like string, try to find any option
          // whose id starts with the same characters
          if (val.length > 20) {
            const partial = field.options.find(opt =>
              opt.id.startsWith(val.slice(0, 8))
            )
            if (partial) return partial.label
          }

          // Last resort: return the value as-is if short enough
          // to be a real label, else return "[Selected option]"
          return val.length < 50 ? val : '[Selected]'
        }

        // No options defined — return value as string
        return String(val)
      })

      // Join with "; " separator — readable in Excel cells
      return resolvedLabels.filter(Boolean).join('; ')
    }

    // ─── DROPDOWN ─────────────────────────────────────
    // answer.value might be an option ID or the label itself
    case 'dropdown': {
      const val = String(answer.value || '')
      if (!val) return ''

      // Try to resolve to label
      if (field.options && field.options.length > 0) {
        const byId = field.options.find(opt => opt.id === val)
        if (byId) return byId.label

        const byLabel = field.options.find(
          opt => opt.label.toLowerCase() === val.toLowerCase()
        )
        if (byLabel) return byLabel.label
      }

      return val
    }

    // ─── RICH TEXT ────────────────────────────────────
    // Strip all HTML — show clean plain text
    case 'rich_text': {
      const html = String(answer.value || '')
      if (!html) return ''
      return stripHTML(html)
    }

    // ─── CONFIRM (boolean) ────────────────────────────
    case 'confirm': {
      const v = answer.value
      if (v === true || v === 'true' || v === 1) return 'Yes'
      if (v === false || v === 'false' || v === 0) return 'No'
      return String(v)
    }

    // ─── FILE UPLOADS ─────────────────────────────────
    case 'screenshot':
    case 'video':
    case 'pdf_upload': {
      // Show filename + size, never the blob ID
      if (answer.fileName) {
        const size = answer.fileSize
          ? ` (${formatBytesForCSV(answer.fileSize)})`
          : ''
        return `${answer.fileName}${size}`
      }
      if (answer.fileBlobId) {
        return `[File uploaded]`
      }
      const strVal = String(answer.value || '')
      // If value looks like a UUID/blobId, hide it
      if (strVal.length > 30 && strVal.includes('-')) {
        return '[File uploaded]'
      }
      return strVal || ''
    }

    // ─── URL ──────────────────────────────────────────
    case 'url': {
      return String(answer.value || '')
    }

    // ─── NUMBER ───────────────────────────────────────
    case 'number': {
      const n = answer.value
      if (n === '' || n === null || n === undefined) return ''
      return String(n)
    }

    // ─── EMAIL, SHORT TEXT, DEFAULT ───────────────────
    default: {
      const strVal = String(answer.value || '')
      // Strip HTML just in case
      if (strVal.includes('<') && strVal.includes('>')) {
        return stripHTML(strVal)
      }
      return strVal
    }
  }
}

function formatBytesForCSV(bytes: number): string {
  if (!bytes || bytes === 0) return ''
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

// ─── HELPER: Escape a value for CSV cell ─────────────
function escapeCSVCell(value: string): string {
  if (value === null || value === undefined) return '""'
  const str = String(value)
  // Always wrap in quotes and escape internal quotes
  return '"' + str.replace(/"/g, '""') + '"'
}

// ─── MAIN EXPORT FUNCTION ────────────────────────────
export function exportToCSV(
  submissions: Submission[],
  schema: FormSchema,
  adminState: AdminState
): string {

  // ── HEADERS ──────────────────────────────────────
  const headers = [
    'Submission ID',
    'Submitter Wallet',
    'Submitted At',
    'Submitted Date',
    'Submitted Time',
    ...schema.fields.map(f => f.label),
    'Priority',
    'Starred',
    'Tags',
    'Admin Note',
  ].map(h => escapeCSVCell(h))

  // ── ROWS ─────────────────────────────────────────
  const rows = submissions.map(sub => {
    const date = new Date(sub.submittedAt)

    const coreValues = [
      sub.id,
      // Wallet address — never show "anonymous" as blob ID
      (sub.submitterAddress && sub.submitterAddress.length > 10
        ? sub.submitterAddress
        : 'anonymous'),
      sub.submittedAt,
      // Date only: May 31, 2026
      date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric'
      }),
      // Time only: 10:30 AM
      date.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
      }),
    ]

    const fieldValues = schema.fields.map(field => {
      const answer = sub.answers?.find(a => a.fieldId === field.id)
      return formatAnswerForCSV(answer, field)
    })

    const note = adminState?.notes?.[sub.id]
    const adminValues = [
      note?.priority || 'none',
      note?.isStarred ? 'Yes' : 'No',
      (note?.tags || []).join('; '),
      note?.note || '',
    ]

    return [
      ...coreValues,
      ...fieldValues,
      ...adminValues,
    ].map(v => escapeCSVCell(String(v ?? '')))
     .join(',')
  })

  // Add BOM for Excel UTF-8 support
  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
}

// Export all data as formatted JSON
export function exportToJSON(
  submissions: Submission[],
  schema: FormSchema,
  adminState: AdminState
): string {
  
  const data = submissions.map(sub => {
    
    // Build clean answers object keyed by field label
    const answers: Record<string, any> = {}
    
    schema.fields.forEach(field => {
      const answer = sub.answers?.find(a => a.fieldId === field.id)
      if (!answer) {
        answers[field.label] = null
        return
      }
      
      switch (field.type) {
        case 'rich_text':
          // Store both raw HTML and plain text
          answers[field.label] = {
            html: answer.value,
            text: stripHTML(String(answer.value || '')),
          }
          break
        
        case 'screenshot':
        case 'video':
        case 'pdf_upload':
          answers[field.label] = {
            fileName: answer.fileName || null,
            fileSize: answer.fileSize || null,
            blobId: answer.fileBlobId || null,
            walrusUrl: answer.fileBlobId 
              ? `https://aggregator.walrus-testnet.walrus.space/v1/blobs/${answer.fileBlobId}`
              : null,
          }
          break
        
        case 'checkbox':
          answers[field.label] = Array.isArray(answer.value)
            ? answer.value
            : [answer.value].filter(Boolean)
          break
        
        case 'star_rating':
          answers[field.label] = {
            rating: answer.value,
            max: field.maxRating || 5,
            formatted: `${answer.value} / ${field.maxRating || 5}`,
          }
          break
        
        case 'confirm':
          answers[field.label] = answer.value === true || 
                                  answer.value === 'true'
          break
        
        default:
          answers[field.label] = answer.value ?? null
      }
    })
    
    const note = adminState?.notes?.[sub.id]
    
    return {
      id: sub.id,
      submittedAt: sub.submittedAt,
      submittedAtFormatted: new Date(sub.submittedAt).toLocaleString(),
      submitterAddress: sub.submitterAddress || 'anonymous',
      blobId: sub.blobId,
      answers,
      admin: {
        priority: note?.priority || 'none',
        starred: note?.isStarred || false,
        tags: note?.tags || [],
        note: note?.note || '',
        lastUpdated: note?.updatedAt || null,
      },
    }
  })
  
  return JSON.stringify(
    {
      exportInfo: {
        formId: schema.id,
        formTitle: schema.title,
        exportedAt: new Date().toISOString(),
        totalSubmissions: data.length,
        fields: schema.fields.map(f => ({
          id: f.id,
          label: f.label,
          type: f.type,
          required: f.required,
        })),
      },
      submissions: data,
    },
    null,
    2
  )
}

// Trigger file download in browser
export function downloadFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { 
    type: `${mimeType};charset=utf-8;` 
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  // Clean up the object URL after 10 seconds to ensure the download has started
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export function deleteFormData(formId: string): void {
  try {
    // Remove admin state for this form
    localStorage.removeItem(`admin_state_${formId}`)
    // Remove submission index for this form
    localStorage.removeItem(`index_${formId}`)
    // Remove form cap reference
    localStorage.removeItem(`cap_${formId}`)
    // Remove from owned forms list
    const owned = getOwnedFormIds()
    const updated = owned.filter(id => id !== formId)
    localStorage.setItem('owned_form_ids', JSON.stringify(updated))
  } catch (e) {
    console.error('Failed to delete form data', e)
  }
}

export function getOwnedFormIds(): string[] {
  try {
    const raw = localStorage.getItem('owned_form_ids')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function addOwnedFormId(formId: string): void {
  try {
    const existing = getOwnedFormIds()
    if (!existing.includes(formId)) {
      existing.push(formId)
      localStorage.setItem('owned_form_ids', JSON.stringify(existing))
    }
  } catch (e) {
    console.error('Failed to save form id', e)
  }
}

// Get submission count for a form (fast, from localStorage)
export function getSubmissionCount(formId: string): number {
  try {
    // First try the dedicated count key (fastest)
    const countStr = localStorage.getItem(`count_${formId}`)
    if (countStr !== null) {
      return parseInt(countStr, 10) || 0
    }
    
    // Fallback: read the full index
    const raw = localStorage.getItem(`index_${formId}`)
    if (!raw) return 0
    const index = JSON.parse(raw)
    const count = index?.submissionBlobIds?.length || 0
    
    // Cache it for next time
    localStorage.setItem(`count_${formId}`, String(count))
    return count
  } catch {
    return 0
  }
}

// Get all submission metas for a form
export function getSubmissionMetas(formId: string): SubmissionMeta[] {
  try {
    const raw = localStorage.getItem(`index_${formId}`)
    if (!raw) return []
    const index = JSON.parse(raw)
    return index?.submissionBlobIds || []
  } catch {
    return []
  }
}

// Save form index to localStorage
export function saveFormIndex(formId: string, index: FormIndex): void {
  try {
    localStorage.setItem(`index_${formId}`, JSON.stringify(index))
    localStorage.setItem(
      `count_${formId}`,
      String(index.submissionBlobIds?.length || 0)
    )
  } catch (e) {
    console.error('Failed to save form index', e)
  }
}

// Initialize index for a newly published form
export function initFormIndex(formId: string, schemaBlobId: string): void {
  try {
    const existing = localStorage.getItem(`index_${formId}`)
    if (existing) return // don't overwrite existing data
    
    const index: FormIndex = {
      formId,
      schemaBlobId,
      submissionBlobIds: [],
      notes: [],
    }
    localStorage.setItem(`index_${formId}`, JSON.stringify(index))
    localStorage.setItem(`count_${formId}`, '0')
  } catch (e) {
    console.error('Failed to init form index', e)
  }
}

