'use client'

import { useState, useEffect, useRef } from 'react'
import { Priority } from '@/lib/types'
import { IBM_Plex_Mono } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

// Priority configurations
const PRIORITY_CONFIGS: Record<Priority, { dot: string; label: string; bg: string; border: string; text: string }> = {
  none: {
    dot: 'rgba(255, 255, 255, 0.2)',
    label: 'None',
    bg: 'rgba(255, 255, 255, 0.02)',
    border: 'rgba(255, 255, 255, 0.1)',
    text: 'rgba(255, 255, 255, 0.45)',
  },
  low: {
    dot: 'rgba(120, 40, 200, 0.9)',
    label: 'Low',
    bg: 'rgba(120, 40, 200, 0.08)',
    border: 'rgba(120, 40, 200, 0.25)',
    text: 'rgba(180, 120, 255, 0.9)',
  },
  medium: {
    dot: 'rgba(245, 158, 11, 0.9)',
    label: 'Medium',
    bg: 'rgba(245, 158, 11, 0.08)',
    border: 'rgba(245, 158, 11, 0.25)',
    text: 'rgba(245, 158, 11, 0.9)',
  },
  high: {
    dot: 'rgba(239, 68, 68, 0.9)',
    label: 'High',
    bg: 'rgba(239, 68, 68, 0.08)',
    border: 'rgba(239, 68, 68, 0.25)',
    text: 'rgba(239, 68, 68, 0.9)',
  },
  done: {
    dot: 'rgba(0, 200, 150, 0.9)',
    label: 'Done',
    bg: 'rgba(0, 200, 150, 0.08)',
    border: 'rgba(0, 200, 150, 0.25)',
    text: 'rgba(0, 200, 150, 0.9)',
  },
}

interface PriorityBadgeProps {
  priority: Priority
  onChange: (p: Priority) => void
  size?: 'sm' | 'md'
}

export default function PriorityBadge({ priority = 'none', onChange, size = 'sm' }: PriorityBadgeProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const config = PRIORITY_CONFIGS[priority] || PRIORITY_CONFIGS.none

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleSelect = (p: Priority) => {
    onChange(p)
    setIsOpen(false)
  }

  const badgePadding = size === 'sm' ? 'py-[3px] px-[8px]' : 'py-[5px] px-[12px]'

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <style>{`
        @keyframes pulseRing {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.6); }
          70% { box-shadow: 0 0 0 5px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
        .animate-pulse-ring {
          animation: pulseRing 2s infinite;
        }
        @keyframes enterUp {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-enter-up {
          animation: enterUp 0.15s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Badge Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          borderColor: config.border,
          backgroundColor: config.bg,
          color: config.text,
        }}
        className={`${ibmPlexMono.className} ${badgePadding} flex items-center gap-[6px] text-[11px] uppercase tracking-[0.06em] rounded-full border cursor-pointer transition-all duration-150 hover:brightness-110 hover:border-white/20 active:scale-[0.98] focus:outline-none`}
      >
        {/* Left Dot */}
        <span
          style={{ backgroundColor: config.dot }}
          className={`w-[6px] h-[6px] rounded-full shrink-0 ${
            priority === 'high' ? 'animate-pulse-ring' : ''
          }`}
        />
        {/* Label */}
        <span>{config.label}</span>
      </button>

      {/* Dropdown Options */}
      {isOpen && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-[100] bg-[#08080F] border border-white/10 rounded-[14px] p-[6px] shadow-[0_20px_60px_rgba(0,0,0,0.85)] min-width-[140px] w-max animate-enter-up">
          {(['none', 'low', 'medium', 'high', 'done'] as Priority[]).map((p) => {
            const optConfig = PRIORITY_CONFIGS[p]
            const isSelected = p === priority

            return (
              <button
                key={p}
                type="button"
                onClick={() => handleSelect(p)}
                className={`w-full flex items-center justify-between gap-[10px] py-[9px] px-[12px] rounded-[8px] cursor-pointer transition-all duration-100 text-left hover:bg-white/[0.06] ${
                  isSelected ? 'bg-white/[0.05]' : ''
                }`}
              >
                <div className="flex items-center gap-[8px]">
                  {/* Option Dot */}
                  <span
                    style={{ backgroundColor: optConfig.dot }}
                    className="w-[8px] h-[8px] rounded-full shrink-0"
                  />
                  {/* Option Label */}
                  <span
                    style={{ color: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.7)' }}
                    className={`${ibmPlexMono.className} text-[12px] uppercase tracking-[0.06em]`}
                  >
                    {optConfig.label}
                  </span>
                </div>

                {/* Selection indicator checkmark */}
                {isSelected && (
                  <span className={`${ibmPlexMono.className} text-[10px] text-white/40 ml-2`}>
                    ✓
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
