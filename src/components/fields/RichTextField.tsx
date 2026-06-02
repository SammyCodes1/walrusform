'use client'

import dynamic from 'next/dynamic'
import { FormField } from '@/lib/types'
import 'react-quill-new/dist/quill.snow.css'

const ReactQuill = dynamic(() => import('react-quill-new').then((mod) => mod.default), {
  ssr: false,
  loading: () => <div className="h-[150px] bg-zinc-950 border border-zinc-800 rounded-lg animate-pulse" />,
})

interface FieldProps {
  field: FormField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export default function RichTextField({ field, value = '', onChange, disabled }: FieldProps) {
  const modules = {
    toolbar: [
      ['bold', 'italic'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['link'],
      ['clean'],
    ],
  }

  return (
    <div className="dark-quill-wrapper">
      <style dangerouslySetInnerHTML={{ __html: `
        .dark-quill-wrapper .ql-toolbar {
          background-color: #09090b !important;
          border-color: #27272a !important;
          border-top-left-radius: 0.5rem;
          border-top-right-radius: 0.5rem;
        }
        .dark-quill-wrapper .ql-container {
          background-color: #09090b !important;
          border-color: #27272a !important;
          border-bottom-left-radius: 0.5rem;
          border-bottom-right-radius: 0.5rem;
          min-height: 120px;
          color: white !important;
          font-family: inherit;
        }
        .dark-quill-wrapper .ql-editor.ql-blank::before {
          color: #71717a !important;
          font-style: normal;
        }
        .dark-quill-wrapper .ql-stroke {
          stroke: #d4d4d8 !important;
        }
        .dark-quill-wrapper .ql-fill {
          fill: #d4d4d8 !important;
        }
        .dark-quill-wrapper .ql-picker {
          color: #d4d4d8 !important;
        }
      `}} />
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        placeholder={field.placeholder || 'Type here...'}
        modules={modules}
        readOnly={disabled}
      />
    </div>
  )
}
