'use client'

import { Submission, FormSchema, AdminNote, Priority } from '@/lib/types'
import { getWalrusBlobURL } from '@/lib/walrus'
import PriorityBadge from './PriorityBadge'
import NoteEditor from './NoteEditor'
import TagManager from './TagManager'
import { IBM_Plex_Mono, Inter } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
})

// Priority border colors
const PRIORITY_ACCENT_COLORS: Record<Priority, string> = {
  none: 'rgba(255, 255, 255, 0.08)',
  low: 'rgba(120, 40, 200, 0.7)',
  medium: 'rgba(245, 158, 11, 0.7)',
  high: 'rgba(239, 68, 68, 0.8)',
  done: 'rgba(0, 200, 150, 0.7)',
}

interface SubmissionCardProps {
  submission: Submission
  schema: FormSchema
  note: AdminNote | null
  onPriorityChange: (p: Priority) => void
  onNoteChange: (note: string) => void
  onStarToggle: () => void
  onTagAdd: (tag: string) => void
  onTagRemove: (tag: string) => void
  onViewFull: () => void
}

function formatDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function SubmissionCard({
  submission,
  schema,
  note,
  onPriorityChange,
  onNoteChange,
  onStarToggle,
  onTagAdd,
  onTagRemove,
  onViewFull,
}: SubmissionCardProps) {
  const priority = note?.priority || 'none'
  const isStarred = note?.isStarred || false
  const accentColor = PRIORITY_ACCENT_COLORS[priority]

  const getFieldLabel = (fieldId: string) => {
    const f = schema.fields.find((field) => field.id === fieldId)
    return f ? f.label : 'Field'
  }

  // Filter preview answers (excluding files and empty values)
  const previewAnswers = submission.answers
    .filter((ans) => {
      const isFile = ans.fieldType === 'screenshot' || ans.fieldType === 'video'
      const isEmpty =
        ans.value === undefined ||
        ans.value === null ||
        ans.value === '' ||
        (Array.isArray(ans.value) && ans.value.length === 0)
      return !isFile && !isEmpty
    })
    .slice(0, 3)

  // Filter file uploads
  const fileAnswers = submission.answers.filter(
    (ans) => (ans.fieldType === 'screenshot' || ans.fieldType === 'video') && ans.fileBlobId
  )

  return (
    <div className="bg-[#12121A] border border-white/5 rounded-[16px] p-[20px] flex flex-col gap-[14px] shadow-xl hover:border-white/10 hover:shadow-2xl transition-all duration-200 relative overflow-hidden group/card cursor-default select-none">
      {/* Left accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-[4px] transition-colors duration-200"
        style={{ backgroundColor: accentColor }}
      />

      {/* TOP ROW */}
      <div className="flex items-center justify-between pl-[4px]">
        {/* Relative Date */}
        <span className={`${ibmPlexMono.className} text-[11px] text-white/30 font-medium`}>
          {formatDate(submission.submittedAt)}
        </span>

        <div className="flex items-center gap-[10px]">
          {/* Star Button */}
          <button
            type="button"
            onClick={onStarToggle}
            className={`text-[16px] cursor-pointer bg-transparent border-none p-0 focus:outline-none transition-all duration-150 active:scale-95 ${
              isStarred
                ? 'text-[#F59E0B] drop-shadow-[0_0_6px_rgba(245,158,11,0.45)]'
                : 'text-white/20 hover:text-[#F59E0B]/65'
            }`}
          >
            {isStarred ? '★' : '☆'}
          </button>

          {/* Priority Pill Selector */}
          <PriorityBadge priority={priority} onChange={onPriorityChange} size="sm" />
        </div>
      </div>

      {/* ANSWER PREVIEWS */}
      <div className="flex flex-col gap-[8px] pl-[4px]">
        {previewAnswers.map((ans) => {
          const rawLabel = getFieldLabel(ans.fieldId)
          const truncatedLabel =
            rawLabel.length > 8 ? rawLabel.substring(0, 7) + '…' : rawLabel

          let displayVal = String(ans.value)
          const field = schema.fields.find((f) => f.id === ans.fieldId)

          if (ans.fieldType === 'checkbox' && Array.isArray(ans.value)) {
            const labels = ans.value.map((vId) => {
              const opt = field?.options?.find((o) => o.id === vId)
              return opt ? opt.label : vId
            })
            displayVal = labels.join(' · ')
          } else if (ans.fieldType === 'confirm') {
            displayVal = ans.value ? '✓ Confirmed' : '✗ Not confirmed'
          } else if (ans.fieldType === 'star_rating') {
            const max = field?.maxRating || 5
            displayVal = `★ ${ans.value}/${max}`
          } else if (ans.fieldType === 'rich_text') {
            // Strip HTML elements for clean text preview
            displayVal = displayVal.replace(/<[^>]*>/g, '')
          } else if (ans.fieldType === 'pdf_upload') {
            displayVal = ans.fileName || 'document.pdf'
          }

          return (
            <div key={ans.fieldId} className="flex gap-[8px] items-baseline">
              {/* Field Label */}
              <span
                title={rawLabel}
                className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] text-white/20 w-[56px] shrink-0 truncate`}
              >
                {truncatedLabel}
              </span>
              {/* Value */}
              {ans.fieldType === 'pdf_upload' ? (
                <span
                  title={displayVal}
                  className={`${inter.className} text-[13px] flex-1 truncate`}
                  style={{ color: 'rgba(239, 68, 68, 0.7)' }}
                >
                  📄 {displayVal}
                </span>
              ) : (
                <span
                  title={displayVal}
                  className={`${inter.className} text-[13px] text-white/60 flex-1 truncate`}
                >
                  {displayVal || <span className="text-white/10 italic">Empty</span>}
                </span>
              )}
            </div>
          )
        })}

        {/* File upload strip */}
        {fileAnswers.length > 0 && (
          <div className="flex gap-[6px] mt-[4px] flex-wrap">
            {fileAnswers.map((ans) => {
              const isImg = ans.fieldType === 'screenshot'
              const url = getWalrusBlobURL(ans.fileBlobId || '')

              return (
                <div
                  key={ans.fieldId}
                  title={`${getFieldLabel(ans.fieldId)}: ${ans.fileName || 'Asset'}`}
                  className="w-[40px] h-[40px] rounded-lg border border-white/5 overflow-hidden relative shrink-0 bg-white/[0.02]"
                >
                  {isImg ? (
                    <img src={url} alt="Screenshot attachment" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm bg-white/[0.03] text-white/40">
                      🎥
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="h-[1px] bg-white/[0.05] my-[4px]" />

      {/* TAGS ROW */}
      <div className="pl-[4px]">
        <TagManager
          submissionId={submission.id}
          formId={schema.id}
          tags={note?.tags || []}
          onAddTag={onTagAdd}
          onRemoveTag={onTagRemove}
        />
      </div>

      {/* NOTE EDITOR */}
      <div className="pl-[4px]">
        <NoteEditor
          submissionId={submission.id}
          formId={schema.id}
          initialNote={note?.note || ''}
          onSave={onNoteChange}
        />
      </div>

      {/* BOTTOM ROW */}
      <div className="flex justify-between items-center mt-[4px] pl-[4px]">
        {/* Short ID */}
        <span className={`${ibmPlexMono.className} text-[11px] text-white/15`}>
          #{submission.id.slice(0, 8)}
        </span>

        {/* View Full Button */}
        <button
          type="button"
          onClick={onViewFull}
          className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] text-white/30 hover:text-white group/btn flex items-center gap-[4px] cursor-pointer bg-transparent border-none p-0 focus:outline-none transition-colors duration-150`}
        >
          <span>View Full</span>
          <span className="transition-transform duration-150 group-hover/btn:translate-x-[3px]">
            →
          </span>
        </button>
      </div>
    </div>
  )
}
