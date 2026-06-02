'use client'

import { useState, useEffect } from 'react'
import { Submission, FormSchema, AdminNote, Priority } from '@/lib/types'
import { getWalrusBlobURL } from '@/lib/walrus'
import PriorityBadge from './PriorityBadge'
import NoteEditor from './NoteEditor'
import TagManager from './TagManager'
import { suiscanAddress } from '@/lib/suiLinks'
import { IBM_Plex_Mono, Inter } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
})

interface SubmissionModalProps {
  submission: Submission | null
  schema: FormSchema
  note: AdminNote | null
  isOpen: boolean
  onClose: () => void
  onPriorityChange: (p: Priority) => void
  onNoteChange: (note: string) => void
  onStarToggle: () => void
  onTagAdd: (tag: string) => void
  onTagRemove: (tag: string) => void
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

export default function SubmissionModal({
  submission,
  schema,
  note,
  isOpen,
  onClose,
  onPriorityChange,
  onNoteChange,
  onStarToggle,
  onTagAdd,
  onTagRemove,
}: SubmissionModalProps) {
  const [copied, setCopied] = useState(false)

  // Disable body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen || !submission) return null

  const isStarred = note?.isStarred || false
  const priority = note?.priority || 'none'
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${appUrl}/f/${schema.id}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Format full date
  const fullDate = new Date(submission.submittedAt).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[200] bg-black/88 backdrop-blur-[12px] flex items-center justify-center p-[20px] select-none"
    >
      {/* Animation classes */}
      <style>{`
        @keyframes enterUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-modal-enter {
          animation: enterUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Modal Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="background-[#06060F] bg-[#06060F] border border-white/10 rounded-[28px] w-full max-w-[640px] max-h-[85vh] flex flex-col overflow-hidden shadow-[0_60px_150px_rgba(0,0,0,0.9)] animate-modal-enter text-white focus:outline-none"
      >
        {/* Top Gradient Line */}
        <div className="h-[2px] bg-gradient-to-r from-[#6C63FF] to-[#00D4AA] w-full shrink-0" />

        {/* MODAL HEADER */}
        <div className="p-[20px] px-[28px] border-b border-white/[0.07] flex justify-between items-start shrink-0">
          <div className="flex flex-col">
            <span className={`${ibmPlexMono.className} text-[11px] tracking-[0.06em] text-white/20 mb-[8px] uppercase font-bold`}>
              {"SUBMISSION"}
            </span>
            <h2 className={`${inter.className} text-[15px] font-semibold text-white`}>
              {fullDate}
            </h2>
            <span className={`${ibmPlexMono.className} text-[11px] text-white/25 mt-[4px]`}>
              #{submission.id}
            </span>

            {submission.submitterAddress && 
             submission.submitterAddress !== 'anonymous' && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '8px',
              }}>
                <span style={{
                  fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                  fontSize: '9px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: 'rgba(255,255,255,0.2)',
                }}>
                  {`// SUBMITTER`}
                </span>
                
                <span
                  style={{
                    fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                    fontSize: '11px',
                    color: 'rgba(0,200,150,0.8)',
                    background: 'rgba(0,200,150,0.06)',
                    border: '1px solid rgba(0,200,150,0.15)',
                    borderRadius: '9999px',
                    padding: '3px 10px',
                    cursor: 'pointer',
                    letterSpacing: '0.04em',
                  }}
                  title="Click to copy full address"
                  onClick={() => {
                    navigator.clipboard.writeText(submission.submitterAddressFull || submission.submitterAddress || '')
                  }}
                >
                  {submission.submitterAddress.slice(0, 10)}
                  ...
                  {submission.submitterAddress.slice(-8)}
                </span>
                
                <a
                  href={suiscanAddress(submission.submitterAddressFull || submission.submitterAddress || '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                    fontSize: '9px',
                    color: 'rgba(255,255,255,0.2)',
                    textDecoration: 'none',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    transition: 'color 150ms ease',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.color = 'rgba(0,200,150,0.8)'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.2)'
                  }}
                >
                  VIEW ON SUI ↗
                </a>
              </div>
            )}

            {(!submission.submitterAddress || 
              submission.submitterAddress === 'anonymous') && (
              <div style={{
                marginTop: '6px',
                fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                fontSize: '10px',
                color: 'rgba(255,255,255,0.15)',
                fontStyle: 'italic',
              }}>
                No wallet connected at submission time
              </div>
            )}
          </div>

          <div className="flex items-center gap-[12px]">
            {/* Star Toggle */}
            <button
              type="button"
              onClick={onStarToggle}
              className={`text-[18px] cursor-pointer bg-transparent border-none p-0 focus:outline-none transition-all duration-150 active:scale-95 ${
                isStarred
                  ? 'text-[#F59E0B] drop-shadow-[0_0_6px_rgba(245,158,11,0.45)]'
                  : 'text-white/20 hover:text-[#F59E0B]/65'
              }`}
            >
              {isStarred ? '★' : '☆'}
            </button>

            {/* Priority Badge */}
            <PriorityBadge priority={priority} onChange={onPriorityChange} size="md" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1 hover:bg-white/[0.05] border border-white/10 rounded-lg text-white/40 hover:text-white transition-colors cursor-pointer focus:outline-none text-[12px] h-[26px] w-[26px] flex items-center justify-center font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-[28px]">
          {/* RESPONSES HEADER */}
          <div className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] text-white/20 mb-[16px] font-bold`}>
            {"RESPONSES"}
          </div>

          {/* ANSWERS LIST */}
          <div className="flex flex-col gap-[10px]">
            {schema.fields.map((field) => {
              const ans = submission.answers.find((a) => a.fieldId === field.id)
              const val = ans ? ans.value : undefined

              const hasAnswer =
                val !== undefined &&
                val !== null &&
                val !== '' &&
                (!Array.isArray(val) || val.length > 0)

              return (
                <div
                  key={field.id}
                  className="bg-white/[0.025] border border-white/[0.06] rounded-[14px] p-[16px] px-[20px]"
                >
                  {/* Field Label Row */}
                  <div className="flex justify-between items-center mb-[10px] gap-2">
                    <span className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] text-white/25 font-bold truncate`}>
                      {field.label}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/[0.04] text-[11px] uppercase tracking-[0.06em] text-white/40 border border-white/5 font-mono shrink-0">
                      {field.type.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Answer Value Rendering */}
                  {!hasAnswer ? (
                    <p className={`${inter.className} text-[13px] text-white/20 italic`}>No Answer</p>
                  ) : field.type === 'screenshot' && ans?.fileBlobId ? (
                    <div className="mt-[8px]">
                      <img
                        src={getWalrusBlobURL(ans.fileBlobId)}
                        alt={field.label}
                        className="w-full rounded-[12px] max-h-[320px] object-contain border border-white/[0.08]"
                      />
                      <span className={`${ibmPlexMono.className} text-[11px] text-white/25 block mt-2`}>
                        Blob ID: {ans.fileBlobId}
                      </span>
                    </div>
                  ) : field.type === 'video' && ans?.fileBlobId ? (
                    <div className="mt-[8px]">
                      <video
                        controls
                        src={getWalrusBlobURL(ans.fileBlobId)}
                        className="w-full rounded-[12px] max-h-[280px] bg-black border border-white/[0.08]"
                      />
                      <span className={`${ibmPlexMono.className} text-[11px] text-white/25 block mt-2`}>
                        Blob ID: {ans.fileBlobId}
                      </span>
                    </div>
                  ) : field.type === 'pdf_upload' && ans?.fileBlobId ? (
                    <div 
                      style={{
                        background: 'rgba(239, 68, 68, 0.05)',
                        border: '1px solid rgba(239, 68, 68, 0.15)',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        marginTop: '8px',
                      }}
                    >
                      <div 
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '16px',
                          flexShrink: 0
                        }}
                      >
                        📄
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p className={`${inter.className} text-[14px] font-semibold text-white truncate`}>
                          {ans.fileName || 'document.pdf'}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                          <span className={`${ibmPlexMono.className} text-[10px] text-white/30`}>
                            {ans.fileSize ? formatBytes(ans.fileSize) : '0 B'}
                          </span>
                          <span className={`${ibmPlexMono.className} text-[9px] text-[#00b4a0]`}>
                            Blob: {ans.fileBlobId.slice(0, 12)}...
                          </span>
                        </div>
                      </div>
                      <a
                        href={getWalrusBlobURL(ans.fileBlobId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${ibmPlexMono.className} text-[10px] uppercase font-bold tracking-[0.06em] border border-white/10 hover:border-white/20 px-[10px] py-[5px] rounded-full text-white/50 hover:text-white transition-colors duration-150 text-center shrink-0 decoration-none`}
                        style={{ textDecoration: 'none' }}
                      >
                        OPEN PDF ↗
                      </a>
                    </div>
                  ) : field.type === 'rich_text' ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: String(val) }}
                      className={`${inter.className} text-[14px] text-white/80 leading-[1.7] prose prose-invert max-w-none whitespace-pre-wrap`}
                    />
                  ) : field.type === 'checkbox' && Array.isArray(val) ? (
                    <div className="flex flex-wrap gap-[6px] mt-1">
                      {val.map((optId) => {
                        const opt = field.options?.find((o) => o.id === optId)
                        return (
                          <span
                            key={optId}
                            className={`${ibmPlexMono.className} border border-[rgba(120,40,200,0.3)] bg-[rgba(120,40,200,0.08)] text-[rgba(180,140,255,0.9)] px-[12px] py-[6px] rounded-full text-[12px] font-semibold`}
                          >
                            {opt ? opt.label : optId}
                          </span>
                        )
                      })}
                    </div>
                  ) : field.type === 'dropdown' ? (
                    <div className="mt-1">
                      <span
                        className={`${ibmPlexMono.className} border border-[rgba(120,40,200,0.3)] bg-[rgba(120,40,200,0.08)] text-[rgba(180,140,255,0.9)] px-[12px] py-[6px] rounded-full text-[12px] font-semibold`}
                      >
                        {field.options?.find((o) => o.id === val)?.label || String(val)}
                      </span>
                    </div>
                  ) : field.type === 'star_rating' ? (
                    <div className="flex items-center gap-[8px] mt-[4px]">
                      <div className="flex text-[#F59E0B] text-lg">
                        {Array.from({ length: field.maxRating || 5 }).map((_, starIdx) => (
                          <span key={starIdx}>
                            {starIdx + 1 <= Number(val) ? '★' : '☆'}
                          </span>
                        ))}
                      </div>
                      <span className={`${ibmPlexMono.className} text-[12px] text-white/30 ml-[8px]`}>
                        {val} out of {field.maxRating || 5}
                      </span>
                    </div>
                  ) : field.type === 'confirm' ? (
                    <div className="mt-1">
                      {val ? (
                        <span className={`${ibmPlexMono.className} border border-[#00c896]/20 bg-[#00c896]/10 text-[#00c896] px-[12px] py-[6px] rounded-full text-[11px] font-bold`}>
                          ✓ Confirmed
                        </span>
                      ) : (
                        <span className={`${ibmPlexMono.className} border border-red-500/20 bg-red-500/10 text-red-400 px-[12px] py-[6px] rounded-full text-[11px] font-bold`}>
                          ✗ Not confirmed
                        </span>
                      )}
                    </div>
                  ) : field.type === 'url' ? (
                    <a
                      href={String(val)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${inter.className} text-[14px] text-[#788CFF]/90 hover:underline flex items-center gap-1 w-max font-semibold`}
                    >
                      {String(val)} <span className="text-xs">↗</span>
                    </a>
                  ) : (
                    <p className={`${inter.className} text-[15px] text-white whitespace-pre-wrap leading-relaxed`}>
                      {String(val)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Divider */}
          <div className="h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent my-[20px]" />

          {/* ADMIN NOTES SECTION */}
          <div>
            <div className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] text-white/20 mb-[20px] font-bold`}>
              {"ADMIN NOTES"}
            </div>

            {/* Tags Manager */}
            <div className="mb-[20px]">
              <span className={`${ibmPlexMono.className} text-[11px] text-white/20 block mb-[8px] font-bold uppercase tracking-[0.06em]`}>
                Tags:
              </span>
              <TagManager
                submissionId={submission.id}
                formId={schema.id}
                tags={note?.tags || []}
                onAddTag={onTagAdd}
                onRemoveTag={onTagRemove}
              />
            </div>

            {/* Notes Manager */}
            <div className="mb-[20px]">
              <span className={`${ibmPlexMono.className} text-[11px] text-white/20 block mb-[8px] font-bold uppercase tracking-[0.06em]`}>
                Note:
              </span>
              <NoteEditor
                submissionId={submission.id}
                formId={schema.id}
                initialNote={note?.note || ''}
                onSave={onNoteChange}
                defaultEdit={true}
              />
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="p-[16px] px-[28px] border-t border-white/[0.07] flex justify-between items-center bg-[#070710] shrink-0">
          {/* Priority selector */}
          <PriorityBadge priority={priority} onChange={onPriorityChange} size="md" />

          <div className="flex gap-[10px] items-center">
            {/* Copy Link Button */}
            <button
              type="button"
              onClick={handleCopyLink}
              className={`${ibmPlexMono.className} px-[14px] py-[8px] text-[11px] font-bold uppercase tracking-[0.06em] bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-[#F0F0FF] rounded-xl transition-all cursor-pointer focus:outline-none`}
            >
              {copied ? 'Link Copied!' : 'Copy Form Link'}
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className={`${ibmPlexMono.className} px-[16px] py-[8px] text-[11px] font-bold uppercase tracking-[0.06em] bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white rounded-xl transition-all cursor-pointer focus:outline-none`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
