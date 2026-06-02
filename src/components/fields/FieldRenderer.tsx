'use client'

import { FormField } from '@/lib/types'
import ShortTextField from './ShortTextField'
import RichTextField from './RichTextField'
import DropdownField from './DropdownField'
import CheckboxField from './CheckboxField'
import StarRatingField from './StarRatingField'
import FileUploadField from './FileUploadField'
import URLField from './URLField'
import ConfirmField from './ConfirmField'
import EmailField from './EmailField'
import NumberField from './NumberField'
import PDFUploadField from './PDFUploadField'

interface FieldRendererProps {
  field: FormField
  value: any
  onChange: (value: any) => void
  error?: string
  disabled?: boolean
}

export default function FieldRenderer({ field, value, onChange, error, disabled }: FieldRendererProps) {
  const isConfirm = field.type === 'confirm'

  const renderInput = () => {
    switch (field.type) {
      case 'short_text':
        return <ShortTextField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'rich_text':
        return <RichTextField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'dropdown':
        return <DropdownField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'checkbox':
        return <CheckboxField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'star_rating':
        return <StarRatingField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'screenshot':
      case 'video':
        return <FileUploadField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'pdf_upload':
        return <PDFUploadField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'url':
        return <URLField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'confirm':
        return <ConfirmField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'email':
        return <EmailField field={field} value={value} onChange={onChange} disabled={disabled} />
      case 'number':
        return <NumberField field={field} value={value} onChange={onChange} disabled={disabled} />
      default:
        return <div className="text-red-500 font-semibold text-xs">Unsupported field type: {field.type}</div>
    }
  }

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {!isConfirm && (
        <label className="text-sm font-semibold text-zinc-300 flex items-center gap-1">
          {field.label}
          {field.required && <span className="text-red-500">*</span>}
        </label>
      )}

      {renderInput()}

      {field.helpText && (
        <span className="text-xs text-zinc-500">{field.helpText}</span>
      )}

      {error && (
        <span className="text-xs text-red-500 font-medium">{error}</span>
      )}
    </div>
  )
}
