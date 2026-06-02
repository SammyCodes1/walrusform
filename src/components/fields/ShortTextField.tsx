import { FormField } from '@/lib/types'

interface FieldProps {
  field: FormField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export default function ShortTextField({ field, value = '', onChange, disabled }: FieldProps) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      placeholder={field.placeholder}
      className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
    />
  )
}
