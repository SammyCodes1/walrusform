'use client'

import { useState, useRef, useEffect } from 'react'
import { FilterState, Priority, SortOption } from '@/lib/types'
import { IBM_Plex_Mono, Inter } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '700'],
})

interface FilterBarProps {
  filter: FilterState
  onChange: (f: FilterState) => void
  totalCount: number
  filteredCount: number
}

// Priority pills colors
const PRIORITY_COLOR_PILLS: Record<Priority | 'all', { border: string; bg: string; text: string; activeBorder: string }> = {
  all: {
    border: 'rgba(255, 255, 255, 0.1)',
    bg: 'rgba(255, 255, 255, 0.02)',
    text: 'rgba(255, 255, 255, 0.5)',
    activeBorder: 'rgba(108, 99, 255, 0.45)', // purple
  },
  none: {
    border: 'rgba(255, 255, 255, 0.1)',
    bg: 'rgba(255, 255, 255, 0.02)',
    text: 'rgba(255, 255, 255, 0.45)',
    activeBorder: 'rgba(255, 255, 255, 0.3)',
  },
  low: {
    border: 'rgba(255, 255, 255, 0.1)',
    bg: 'rgba(120, 40, 200, 0.04)',
    text: 'rgba(180, 120, 255, 0.65)',
    activeBorder: 'rgba(120, 40, 200, 0.45)',
  },
  medium: {
    border: 'rgba(255, 255, 255, 0.1)',
    bg: 'rgba(245, 158, 11, 0.04)',
    text: 'rgba(245, 158, 11, 0.65)',
    activeBorder: 'rgba(245, 158, 11, 0.45)',
  },
  high: {
    border: 'rgba(255, 255, 255, 0.1)',
    bg: 'rgba(239, 68, 68, 0.04)',
    text: 'rgba(239, 68, 68, 0.65)',
    activeBorder: 'rgba(239, 68, 68, 0.45)',
  },
  done: {
    border: 'rgba(255, 255, 255, 0.1)',
    bg: 'rgba(0, 200, 150, 0.04)',
    text: 'rgba(0, 200, 150, 0.65)',
    activeBorder: 'rgba(0, 200, 150, 0.45)',
  },
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  priority_high: 'Priority (high→low)',
  priority_low: 'Priority (low→high)',
  starred: 'Starred first',
}

export default function FilterBar({
  filter,
  onChange,
  totalCount,
  filteredCount,
}: FilterBarProps) {
  const [isSortOpen, setIsSortOpen] = useState(false)
  const sortContainerRef = useRef<HTMLDivElement>(null)

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortContainerRef.current && !sortContainerRef.current.contains(event.target as Node)) {
        setIsSortOpen(false)
      }
    }
    if (isSortOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isSortOpen])

  const handleSearchChange = (val: string) => {
    onChange({ ...filter, search: val })
  }

  const handlePrioritySelect = (p: Priority | 'all') => {
    onChange({ ...filter, priority: p })
  }

  const handleStarredToggle = () => {
    const nextStarred = filter.starred === true ? 'all' : true
    onChange({ ...filter, starred: nextStarred })
  }

  const handleSortSelect = (opt: SortOption) => {
    onChange({ ...filter, sortBy: opt })
    setIsSortOpen(false)
  }

  return (
    <div className="bg-white/[0.02] border border-white/[0.06] rounded-[12px] p-[12px] px-[16px] flex items-center gap-[12px] flex-wrap mb-[20px] select-none">
      {/* SEARCH INPUT */}
      <div className="flex-1 min-w-[180px] relative">
        <span
          className={`${ibmPlexMono.className} absolute left-[12px] top-[50%] -translate-y-[50%] text-[13px] text-white/20 pointer-events-none`}
        >
          &gt;
        </span>
        <input
          type="text"
          value={filter.search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search submissions..."
          className={`${inter.className} w-full pl-[28px] pr-[12px] py-[8px] bg-white/[0.04] border border-white/[0.08] rounded-[10px] text-[#FFFFFF] text-[13px] focus:outline-none focus:border-white/20 transition-colors placeholder:text-white/20`}
        />
      </div>

      {/* PRIORITY FILTERS */}
      <div className="flex items-center gap-[4px]">
        <span
          className={`${ibmPlexMono.className} text-[11px] text-white/20 mr-[6px] font-bold uppercase tracking-[0.06em]`}
        >
          PRIORITY:
        </span>
        {(['all', 'none', 'low', 'medium', 'high', 'done'] as const).map((p) => {
          const isActive = filter.priority === p
          const opt = PRIORITY_COLOR_PILLS[p]

          let styles = {
            borderColor: 'rgba(255, 255, 255, 0.1)',
            backgroundColor: 'transparent',
            color: 'rgba(255, 255, 255, 0.35)',
          }

          if (isActive) {
            styles = {
              borderColor: opt.activeBorder,
              backgroundColor: opt.bg,
              color: opt.text.replace('0.65', '0.9'),
            }
          }

          return (
            <button
              key={p}
              type="button"
              onClick={() => handlePrioritySelect(p)}
              style={styles}
              className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] px-[10px] py-[4px] rounded-full border cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98] focus:outline-none`}
            >
              {p}
            </button>
          )
        })}
      </div>

      {/* STARRED TOGGLE */}
      <div>
        <button
          type="button"
          onClick={handleStarredToggle}
          style={{
            borderColor: filter.starred === true ? 'rgba(245,158,11,0.4)' : 'rgba(255,255,255,0.1)',
            backgroundColor: filter.starred === true ? 'rgba(245,158,11,0.08)' : 'transparent',
            color: filter.starred === true ? 'rgba(245,158,11,0.9)' : 'rgba(255,255,255,0.3)',
          }}
          className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.06em] px-[10px] py-[4px] rounded-full border cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98] focus:outline-none flex items-center gap-[4px]`}
        >
          <span>{filter.starred === true ? '★' : '☆'}</span>
          <span>Starred only</span>
        </button>
      </div>

      {/* SORT DROPDOWN */}
      <div ref={sortContainerRef} className="relative inline-block text-left">
        <button
          type="button"
          onClick={() => setIsSortOpen(!isSortOpen)}
          className={`${ibmPlexMono.className} text-[12px] uppercase tracking-[0.06em] px-[12px] py-[6px] bg-white/[0.04] border border-white/10 hover:border-white/20 hover:bg-white/[0.08] text-white/70 rounded-full cursor-pointer transition-all duration-150 active:scale-[0.98] focus:outline-none flex items-center gap-[4px]`}
        >
          <span>↕</span>
          <span>{SORT_LABELS[filter.sortBy]}</span>
        </button>

        {isSortOpen && (
          <div className="absolute top-[calc(100%+6px)] left-0 z-[100] bg-[#08080F] border border-white/10 rounded-[14px] p-[6px] shadow-[0_20px_60px_rgba(0,0,0,0.85)] min-width-[160px] w-max animate-enter-up">
            {(['newest', 'oldest', 'priority_high', 'priority_low', 'starred'] as SortOption[]).map(
              (opt) => {
                const isSelected = filter.sortBy === opt

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSortSelect(opt)}
                    className={`w-full flex items-center justify-between gap-[10px] py-[9px] px-[12px] rounded-[8px] cursor-pointer transition-all duration-100 text-left hover:bg-white/[0.06] ${
                      isSelected ? 'bg-white/[0.05]' : ''
                    }`}
                  >
                    <span
                      style={{ color: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.7)' }}
                      className={`${ibmPlexMono.className} text-[12px] uppercase tracking-[0.06em]`}
                    >
                      {SORT_LABELS[opt]}
                    </span>
                    {isSelected && (
                      <span className={`${ibmPlexMono.className} text-[10px] text-white/40 ml-2`}>
                        ✓
                      </span>
                    )}
                  </button>
                )
              }
            )}
          </div>
        )}
      </div>

      {/* RESULTS COUNT */}
      <div className="ml-auto whitespace-nowrap">
        <span className={`${ibmPlexMono.className} text-[11px] text-white/20 font-bold uppercase tracking-[0.06em]`}>
          {filteredCount} of {totalCount}
        </span>
      </div>
    </div>
  )
}
