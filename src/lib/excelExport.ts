import * as XLSX from 'xlsx'
import { Submission, FormSchema, FormField, FieldAnswer } from './types'
import { AdminState } from './adminStorage'

// ─── STRIP HTML ──────────────────────────────────────
function stripHTML(html: string): string {
  if (!html) return ''
  return html
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '...')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n• ')
    .replace(/<li>/gi, '• ')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function formatBytes(bytes: number): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

// ─── FORMAT ANSWER ───────────────────────────────────
function formatAnswer(
  answer: FieldAnswer | undefined,
  field: FormField
): string {
  if (!answer) return ''
  if (answer.value === null || answer.value === undefined) return ''

  switch (field.type) {

    case 'star_rating': {
      const rating = Number(answer.value)
      if (isNaN(rating)) return ''
      const max = field.maxRating || 5
      // Build a visual star string
      const filled = '★'.repeat(rating)
      const empty = '☆'.repeat(max - rating)
      return `${filled}${empty}  ${rating} out of ${max}`
    }

    case 'checkbox': {
      const selected = Array.isArray(answer.value)
        ? answer.value
        : [answer.value]

      if (selected.length === 0) return ''

      const labels = selected.map((val: string) => {
        if (field.options && field.options.length > 0) {
          const byId = field.options.find(o => o.id === val)
          if (byId) return `• ${byId.label}`
          const byLabel = field.options.find(
            o => o.label.toLowerCase() === String(val).toLowerCase()
          )
          if (byLabel) return `• ${byLabel.label}`
          return val.length < 60 ? `• ${val}` : '• [Selected]'
        }
        return `• ${String(val)}`
      })

      // Each checkbox on its own line
      return labels.filter(Boolean).join('\n')
    }

    case 'dropdown': {
      const val = String(answer.value || '')
      if (!val) return ''
      if (field.options && field.options.length > 0) {
        const byId = field.options.find(o => o.id === val)
        if (byId) return byId.label
        const byLabel = field.options.find(
          o => o.label.toLowerCase() === val.toLowerCase()
        )
        if (byLabel) return byLabel.label
      }
      return val
    }

    case 'rich_text': {
      return stripHTML(String(answer.value || ''))
    }

    case 'confirm': {
      const v = answer.value
      return (v === true || v === 'true' || v === 1)
        ? '✓ Yes'
        : '✗ No'
    }

    case 'screenshot':
    case 'video':
    case 'pdf_upload': {
      if (answer.fileName) {
        const size = answer.fileSize ? ` (${formatBytes(answer.fileSize)})` : ''
        return `📎 ${answer.fileName}${size}`
      }
      if (answer.fileBlobId) return '[File uploaded to Walrus]'
      const str = String(answer.value || '')
      return str.length > 30 && str.includes('-')
        ? '[File uploaded]'
        : str
    }

    case 'url':
      return String(answer.value || '')

    case 'number':
      const n = answer.value
      return (n === '' || n === null || n === undefined) ? '' : String(n)

    default: {
      const str = String(answer.value || '')
      return str.includes('<') ? stripHTML(str) : str
    }
  }
}

// ─── MAIN EXPORT FUNCTION ────────────────────────────
export function exportToExcel(
  submissions: Submission[],
  schema: FormSchema,
  adminState: AdminState,
  filename?: string
): void {

  // ── Build rows ──────────────────────────────────────

  // Header row
  const headerRow = [
    'Submission ID',
    'Submitter Wallet',
    'Submitted Date',
    'Submitted Time',
    ...schema.fields.map(f => f.label),
    'Priority',
    'Starred',
    'Tags',
    'Admin Note',
  ]

  // Data rows
  const dataRows = submissions.map(sub => {
    const date = new Date(sub.submittedAt)

    const wallet = sub.submitterAddress &&
      sub.submitterAddress.length > 10 &&
      sub.submitterAddress !== 'anonymous'
        ? sub.submitterAddress
        : 'anonymous'

    const core = [
      sub.id,
      wallet,
      date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
      }),
      date.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
      }),
    ]

    const answers = schema.fields.map(field => {
      const answer = sub.answers?.find(a => a.fieldId === field.id)
      return formatAnswer(answer, field)
    })

    const note = adminState?.notes?.[sub.id]
    const admin = [
      note?.priority || 'none',
      note?.isStarred ? 'Yes' : 'No',
      (note?.tags || []).join(', '),
      note?.note || '',
    ]

    return [...core, ...answers, ...admin]
  })

  // ── Create worksheet ────────────────────────────────
  const wsData = [headerRow, ...dataRows]
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // ── Column widths ───────────────────────────────────
  // Calculate optimal width for each column
  const colWidths = headerRow.map((header, colIndex) => {
    // Start with header length
    let maxLen = header.length + 4

    // Check each data row
    dataRows.forEach(row => {
      const cellVal = String(row[colIndex] || '')
      // For multi-line content use the longest line
      const longestLine = cellVal.split('\n').reduce(
        (max, line) => Math.max(max, line.length),
        0
      )
      maxLen = Math.max(maxLen, longestLine)
    })

    // Apply min/max constraints per column type
    if (header === 'Submission ID') return { wch: 38 }
    if (header === 'Submitter Wallet') return { wch: 48 }
    if (header === 'Submitted Date') return { wch: 20 }
    if (header === 'Submitted Time') return { wch: 14 }
    if (header === 'Priority') return { wch: 12 }
    if (header === 'Starred') return { wch: 10 }
    if (header === 'Tags') return { wch: 20 }
    if (header === 'Admin Note') return { wch: 40 }

    // For form fields: min 25, max 60 chars wide
    return { wch: Math.min(Math.max(maxLen + 2, 25), 60) }
  })

  ws['!cols'] = colWidths

  // ── Row heights ──────────────────────────────────────
  // Header row: taller
  // Data rows: auto based on line count
  const rowHeights = [
    { hpt: 28 }, // header row height (28pt)
    ...dataRows.map(row => {
      // Find max line count across all cells in this row
      const maxLines = row.reduce((max, cell) => {
        const lines = String(cell || '').split('\n').length
        return Math.max(max, lines)
      }, 1)
      // 16pt per line minimum, more for multi-line
      return { hpt: Math.max(20, maxLines * 16) }
    })
  ]
  ws['!rows'] = rowHeights

  // ── Cell styles ──────────────────────────────────────
  // xlsx doesn't natively support styles in the free version
  // Use the built-in format for wrap text via cell metadata

  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const cellAddr = XLSX.utils.encode_cell({ r: R, c: C })
      if (!ws[cellAddr]) continue

      if (!ws[cellAddr].s) ws[cellAddr].s = {}

      // Enable text wrap for ALL cells
      ws[cellAddr].s.alignment = {
        wrapText: true,
        vertical: 'top',
        horizontal: R === 0 ? 'center' : 'left',
      }

      // Header row styling
      if (R === 0) {
        ws[cellAddr].s.font = {
          bold: true,
          sz: 11,
          color: { rgb: 'FFFFFF' },
        }
        ws[cellAddr].s.fill = {
          fgColor: { rgb: '1A0A2E' }, // dark purple
          patternType: 'solid',
        }
        ws[cellAddr].s.border = {
          bottom: { style: 'medium', color: { rgb: '6C63FF' } },
        }
      } else {
        // Data rows
        ws[cellAddr].s.font = { sz: 10 }

        // Alternate row colors for readability
        if (R % 2 === 0) {
          ws[cellAddr].s.fill = {
            fgColor: { rgb: '0A0A14' },
            patternType: 'solid',
          }
        } else {
          ws[cellAddr].s.fill = {
            fgColor: { rgb: '0F0F1A' },
            patternType: 'solid',
          }
        }

        // Special styling for specific columns
        const header = headerRow[C]

        // Priority column — color by value
        if (header === 'Priority') {
          const val = String(ws[cellAddr].v || '').toLowerCase()
          if (val === 'high') {
            ws[cellAddr].s.font = { sz: 10, bold: true, color: { rgb: 'EF4444' } }
          } else if (val === 'medium') {
            ws[cellAddr].s.font = { sz: 10, color: { rgb: 'F59E0B' } }
          } else if (val === 'done') {
            ws[cellAddr].s.font = { sz: 10, color: { rgb: '00C9A7' } }
          } else if (val === 'low') {
            ws[cellAddr].s.font = { sz: 10, color: { rgb: '818CF8' } }
          }
        }

        // Starred column
        if (header === 'Starred' && ws[cellAddr].v === 'Yes') {
          ws[cellAddr].s.font = { sz: 10, bold: true, color: { rgb: 'F59E0B' } }
          ws[cellAddr].v = '★ Yes'
        }

        // Wallet column — monospace style hint
        if (header === 'Submitter Wallet' && ws[cellAddr].v !== 'anonymous') {
          ws[cellAddr].s.font = { sz: 9, color: { rgb: '00C9A7' } }
        }
      }
    }
  }

  // ── Freeze header row ────────────────────────────────
  ws['!freeze'] = { xSplit: 0, ySplit: 1 }

  // ── Auto-filter on header row ────────────────────────
  ws['!autofilter'] = { ref: ws['!ref'] || 'A1' }

  // ── Create workbook ──────────────────────────────────
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Submissions')

  // ── Add metadata sheet ───────────────────────────────
  const metaData = [
    ['Form Title', schema.title],
    ['Form ID', schema.id],
    ['Total Submissions', submissions.length],
    ['Exported At', new Date().toLocaleString()],
    ['Fields Count', schema.fields.length],
  ]
  const metaWs = XLSX.utils.aoa_to_sheet(metaData)
  metaWs['!cols'] = [{ wch: 20 }, { wch: 50 }]
  XLSX.utils.book_append_sheet(wb, metaWs, 'Form Info')

  // ── Download ─────────────────────────────────────────
  const safeTitle = (schema.title || 'submissions')
    .replace(/[^a-z0-9]/gi, '_')
    .toLowerCase()
    .slice(0, 30)

  const date = new Date().toISOString().split('T')[0]
  const outputFilename = filename || `${safeTitle}_${date}.xlsx`

  XLSX.writeFile(wb, outputFilename)
}

// ─── KEEP CSV AS BACKUP ──────────────────────────────
export function exportToCSVSimple(
  submissions: Submission[],
  schema: FormSchema,
  adminState: AdminState
): string {
  const headers = [
    'Submission ID',
    'Submitter Wallet',
    'Submitted Date',
    'Submitted Time',
    ...schema.fields.map(f => f.label),
    'Priority',
    'Starred',
    'Tags',
    'Admin Note',
  ]

  const rows = submissions.map(sub => {
    const date = new Date(sub.submittedAt)
    const wallet = sub.submitterAddress?.length > 10 &&
      sub.submitterAddress !== 'anonymous'
        ? sub.submitterAddress : 'anonymous'

    const core = [
      sub.id, wallet,
      date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
      }),
      date.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
      }),
    ]

    const answers = schema.fields.map(field => {
      const answer = sub.answers?.find(a => a.fieldId === field.id)
      return formatAnswer(answer, field)
    })

    const note = adminState?.notes?.[sub.id]
    const admin = [
      note?.priority || 'none',
      note?.isStarred ? 'Yes' : 'No',
      (note?.tags || []).join(', '),
      note?.note || '',
    ]

    return [...core, ...answers, ...admin]
      .map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"')
      .join(',')
  })

  return '\uFEFF' + [
    headers.map(h => `"${h}"`).join(','),
    ...rows
  ].join('\r\n')
}
