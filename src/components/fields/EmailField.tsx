'use client'

import { FormField } from '@/lib/types'

interface FieldProps {
  field: FormField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export default function EmailField({ field, value = '', onChange, disabled }: FieldProps) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const isValid = value ? emailRegex.test(value) : false

  return (
    <div className="relative w-full flex items-center">
      <input
        type="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={field.placeholder || 'name@example.com'}
        className={`w-full pl-4 pr-10 py-2 bg-zinc-950 border rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
          value
            ? isValid
              ? 'border-green-500/50 focus:ring-green-500'
              : 'border-red-500/50 focus:ring-red-500'
            : 'border-zinc-800 focus:ring-purple-500'
        }`}
      />
      {value && (
        <div className="absolute right-3 flex items-center justify-center pointer-events-none">
          {isValid ? (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-green-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-red-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          )}
        </div>
      )}
    </div>
  )
}
