'use client'

import { useState } from 'react'
import { FormField } from '@/lib/types'

interface FieldProps {
  field: FormField
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}

export default function StarRatingField({ field, value = 0, onChange, disabled }: FieldProps) {
  const maxRating = field.maxRating || 5
  const [hoverValue, setHoverValue] = useState<number | null>(null)

  const stars = Array.from({ length: maxRating }, (_, i) => i + 1)

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1">
        {stars.map((star) => {
          const filled = hoverValue !== null ? star <= hoverValue : star <= value
          return (
            <button
              key={star}
              type="button"
              disabled={disabled}
              onMouseEnter={() => !disabled && setHoverValue(star)}
              onMouseLeave={() => !disabled && setHoverValue(null)}
              onClick={() => !disabled && onChange(star)}
              className={`p-1 transition-transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed ${
                filled ? 'text-amber-400' : 'text-zinc-600'
              } cursor-pointer`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5} className="w-8 h-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.178-.367.68-.367.858 0l2.223 4.502 4.96.721c.404.059.566.558.273.843l-3.589 3.497 1.05 4.919c.086.402-.338.71-.698.517L12 18.067l-4.422 2.324c-.36.192-.784-.117-.698-.517l1.05-4.919-3.589-3.497c-.293-.285-.131-.784.273-.843l4.96-.721 2.223-4.502z" />
              </svg>
            </button>
          )
        })}
      </div>
      {value > 0 && (
        <span className="text-sm font-semibold text-zinc-400">
          {value} / {maxRating}
        </span>
      )}
    </div>
  )
}
