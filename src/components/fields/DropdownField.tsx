'use client'

import * as Select from '@radix-ui/react-select'
import { FormField } from '@/lib/types'

interface FieldProps {
  field: FormField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export default function DropdownField({ field, value = '', onChange, disabled }: FieldProps) {
  const options = field.options || []

  return (
    <Select.Root value={value} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger
        className="w-full flex items-center justify-between px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        <Select.Value placeholder={field.placeholder || 'Select an option'} />
        <Select.Icon className="text-zinc-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </Select.Icon>
      </Select.Trigger>
      
      <Select.Portal>
        <Select.Content className="z-[100] overflow-hidden bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl min-w-[var(--radix-select-trigger-width)]">
          <Select.Viewport className="p-1">
            {options.map((opt) => (
              <Select.Item
                key={opt.id}
                value={opt.id}
                className="relative flex items-center px-8 py-2 text-sm text-zinc-300 hover:text-white hover:bg-purple-950/60 rounded-md focus:bg-purple-950/60 focus:outline-none cursor-pointer select-none"
              >
                <Select.ItemText>{opt.label}</Select.ItemText>
                <Select.ItemIndicator className="absolute left-2 inline-flex items-center justify-center text-purple-500">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
