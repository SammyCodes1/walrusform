'use client'

import { useState, useEffect } from 'react'
import { IBM_Plex_Mono, Inter } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '700'],
})

interface NoteEditorProps {
  submissionId: string
  formId: string
  initialNote: string
  onSave: (note: string) => void
  defaultEdit?: boolean
}

export default function NoteEditor({ submissionId, formId, initialNote, onSave, defaultEdit = false }: NoteEditorProps) {
  const [isEditing, setIsEditing] = useState(defaultEdit || (!initialNote && defaultEdit))
  const [value, setValue] = useState(initialNote)
  const [isSaving, setIsSaving] = useState(false)

  // Sync state if initialNote changes externally
  useEffect(() => {
    setValue(initialNote)
  }, [initialNote])

  const handleSave = () => {
    setIsSaving(true)
    onSave(value)
    setIsSaving(false)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setValue(initialNote)
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-[12px] p-[12px]">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          rows={3}
          placeholder="Add a note about this submission..."
          style={{ fontFamily: 'var(--font-inter), sans-serif' }}
          className={`${inter.className} w-full bg-transparent border-none text-[#FFFFFF] text-[13px] leading-[1.6] resize-none focus:outline-none placeholder:text-white/[0.18] placeholder:italic`}
        />
        <div className="flex items-center gap-[8px] mt-[10px]">
          {/* Save Button */}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className={`${ibmPlexMono.className} bg-white/[0.08] border-[1.5px] border-white/25 hover:bg-white/[0.15] text-[#FFFFFF] text-[11px] font-bold uppercase tracking-[0.06em] rounded-full px-[16px] py-[6px] transition-all cursor-pointer disabled:opacity-50`}
          >
            Save
          </button>
          
          {/* Cancel Button */}
          <button
            type="button"
            onClick={handleCancel}
            className={`${ibmPlexMono.className} text-white/30 hover:text-[#FFFFFF] text-[10px] border-none bg-transparent cursor-pointer transition-colors`}
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  if (initialNote && initialNote.trim() !== '') {
    return (
      <div className="border-l-2 border-white/10 pl-[12px]">
        <p
          className={`${inter.className} text-[13px] italic text-white/45 leading-[1.6] whitespace-pre-wrap`}
        >
          {initialNote}
        </p>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] text-white/20 hover:text-[#FFFFFF] cursor-pointer mt-[4px] block transition-colors`}
        >
          EDIT ✎
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setIsEditing(true)}
      className={`${ibmPlexMono.className} text-[11px] tracking-wide text-white/15 hover:text-white/40 border-none bg-transparent cursor-pointer transition-colors text-left`}
    >
      {"add note"}
    </button>
  )
}
