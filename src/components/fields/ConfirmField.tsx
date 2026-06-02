'use client'

import * as Checkbox from '@radix-ui/react-checkbox'
import { FormField } from '@/lib/types'

interface FieldProps {
  field: FormField
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}

export default function ConfirmField({ field, value = false, onChange, disabled }: FieldProps) {
  return (
    <div className="flex items-center gap-3">
      <Checkbox.Root
        id={`confirm-${field.id}`}
        checked={value}
        onCheckedChange={(checked) => onChange(!!checked)}
        disabled={disabled}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        <Checkbox.Indicator className="text-purple-500">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label
        htmlFor={`confirm-${field.id}`}
        className="text-sm font-medium text-zinc-300 select-none cursor-pointer disabled:opacity-50"
      >
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    </div>
  )
}
