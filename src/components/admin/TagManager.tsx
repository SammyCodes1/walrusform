'use client'

import { useState, useRef, useEffect } from 'react'
import { IBM_Plex_Mono } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

interface TagManagerProps {
  submissionId: string
  formId: string
  tags: string[]
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
}

export default function TagManager({
  submissionId,
  formId,
  tags = [],
  onAddTag,
  onRemoveTag,
}: TagManagerProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleAdd = () => {
    const trimmed = inputValue.trim()
    if (trimmed) {
      onAddTag(trimmed)
    }
    setInputValue('')
    setIsAdding(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAdd()
    } else if (e.key === 'Escape') {
      setInputValue('')
      setIsAdding(false)
    }
  }

  // Handle focus when isAdding changes
  useEffect(() => {
    if (isAdding && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isAdding])

  return (
    <div className="flex flex-wrap gap-[6px] items-center">
      {/* Existing Tags */}
      {tags.map((tag) => (
        <span
          key={tag}
          className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] bg-white/[0.05] border border-white/10 text-white/50 px-[8px] py-[3px] rounded-full flex items-center gap-[5px]`}
        >
          <span>{tag}</span>
          <button
            type="button"
            onClick={() => onRemoveTag(tag)}
            className="text-white/30 hover:text-red-500/80 cursor-pointer text-[10px] transition-colors bg-transparent border-none p-0 focus:outline-none"
          >
            ×
          </button>
        </span>
      ))}

      {/* Add Tag Button / Input */}
      {isAdding ? (
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleAdd}
          placeholder="New tag..."
          className={`${ibmPlexMono.className} bg-white/[0.06] border border-white/20 text-[#FFFFFF] rounded-full px-[10px] py-[3px] text-[10px] w-[80px] focus:outline-none focus:border-white/40 transition-colors`}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className={`${ibmPlexMono.className} text-[11px] text-white/20 hover:text-white/50 border border-dashed border-white/10 hover:border-white/20 bg-transparent px-[8px] py-[3px] rounded-full cursor-pointer transition-colors focus:outline-none`}
        >
          + tag
        </button>
      )}
    </div>
  )
}
