'use client'

import { FormField, FieldOption } from '@/lib/types'
import { v4 as uuidv4 } from 'uuid'

interface FieldEditorProps {
  field: FormField
  onChange: (updated: FormField) => void
  onClose: () => void
}

export default function FieldEditor({ field, onChange, onClose }: FieldEditorProps) {
  const isWithOptions = field.type === 'dropdown' || field.type === 'checkbox'
  const isRating = field.type === 'star_rating'
  const isFile = field.type === 'screenshot' || field.type === 'video'
  const isPDF = field.type === 'pdf_upload'
  const isTextLike = field.type === 'short_text' || field.type === 'email' || field.type === 'url' || field.type === 'number'

  const handleLabelChange = (val: string) => {
    onChange({ ...field, label: val })
  }

  const handlePlaceholderChange = (val: string) => {
    onChange({ ...field, placeholder: val })
  }

  const handleHelpTextChange = (val: string) => {
    onChange({ ...field, helpText: val })
  }

  const handleRequiredChange = (val: boolean) => {
    onChange({ ...field, required: val })
  }

  const handleMaxRatingChange = (val: number) => {
    // Keep max rating within 1-10 range as requested
    const clamped = Math.max(1, Math.min(10, val))
    onChange({ ...field, maxRating: clamped })
  }

  const handleMaxFileSizeChange = (val: number) => {
    onChange({ ...field, maxFileSizeMB: val })
  }

  // File formats checkboxes helper
  const handleToggleFormat = (format: string, checked: boolean) => {
    const currentFormats = field.acceptedTypes || []
    let updatedFormats: string[]
    if (checked) {
      updatedFormats = [...currentFormats, format]
    } else {
      updatedFormats = currentFormats.filter((f) => f !== format)
    }
    onChange({ ...field, acceptedTypes: updatedFormats })
  }

  // Options CRUD
  const handleAddOption = () => {
    const newOpt: FieldOption = { id: uuidv4(), label: `Option ${(field.options?.length || 0) + 1}` }
    onChange({
      ...field,
      options: [...(field.options || []), newOpt],
    })
  }

  const handleUpdateOption = (optId: string, label: string) => {
    const updatedOptions = (field.options || []).map((o) =>
      o.id === optId ? { ...o, label } : o
    )
    onChange({ ...field, options: updatedOptions })
  }

  const handleRemoveOption = (optId: string) => {
    const updatedOptions = (field.options || []).filter((o) => o.id !== optId)
    onChange({ ...field, options: updatedOptions })
  }

  // Reorder options using up/down arrows
  const handleMoveOption = (index: number, direction: 'up' | 'down') => {
    const opts = [...(field.options || [])]
    if (direction === 'up' && index > 0) {
      const temp = opts[index]
      opts[index] = opts[index - 1]
      opts[index - 1] = temp
    } else if (direction === 'down' && index < opts.length - 1) {
      const temp = opts[index]
      opts[index] = opts[index + 1]
      opts[index + 1] = temp
    }
    onChange({ ...field, options: opts })
  }

  // Screenshot and Video Formats Lists
  const IMAGE_FORMATS = [
    { format: 'image/png', label: 'PNG' },
    { format: 'image/jpeg', label: 'JPG' },
    { format: 'image/gif', label: 'GIF' },
    { format: 'image/webp', label: 'WEBP' },
  ]

  const VIDEO_FORMATS = [
    { format: 'video/mp4', label: 'MP4' },
    { format: 'video/quicktime', label: 'MOV' },
    { format: 'video/webm', label: 'WEBM' },
  ]

  return (
    <div className="fixed right-0 top-0 bottom-0 z-50 w-80 bg-zinc-950 border-l border-zinc-800 text-white p-6 shadow-2xl transition-transform duration-300 ease-in-out translate-x-0 overflow-y-auto flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-6 shrink-0">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <span>⚙️</span> Edit Field
        </h3>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex flex-col gap-5 flex-1 pb-4">
        {/* Field Type Badge */}
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-zinc-500">Field Type</span>
          <div className="mt-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm font-semibold rounded-lg capitalize w-fit">
            {field.type.replace('_', ' ')}
          </div>
        </div>

        {/* Field Label */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-zinc-300">Field Label</label>
          <input
            type="text"
            value={field.label}
            onChange={(e) => handleLabelChange(e.target.value)}
            placeholder="e.g. Full Name"
            className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Field Placeholder (if text-like) */}
        {isTextLike && (
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-zinc-300">Placeholder Text</label>
            <input
              type="text"
              value={field.placeholder || ''}
              onChange={(e) => handlePlaceholderChange(e.target.value)}
              placeholder="e.g. Enter your name"
              className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
            />
          </div>
        )}

        {/* Field Help Text */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-zinc-300">Help / Subtext (Optional)</label>
          <input
            type="text"
            value={field.helpText || ''}
            onChange={(e) => handleHelpTextChange(e.target.value)}
            placeholder="e.g. Please enter first and last name"
            className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Required Switch */}
        <div className="flex items-center justify-between p-3 bg-zinc-900/40 border border-zinc-800/80 rounded-lg">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-zinc-300">Required Field</span>
            <span className="text-xs text-zinc-500">Must be filled to submit</span>
          </div>
          <input
            type="checkbox"
            checked={field.required}
            onChange={(e) => handleRequiredChange(e.target.checked)}
            className="w-5 h-5 accent-purple-500 rounded cursor-pointer"
          />
        </div>

        {/* Star Rating Config */}
        {isRating && (
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-zinc-300">Max Rating (1-10)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={field.maxRating || 5}
              onChange={(e) => handleMaxRatingChange(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
            />
          </div>
        )}

        {/* File Config (Screenshot/Video) */}
        {isFile && (
          <div className="flex flex-col gap-4 border-t border-zinc-800 pt-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-zinc-300">Max File Size (MB)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={field.maxFileSizeMB || 10}
                onChange={(e) => handleMaxFileSizeChange(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Formats Checkboxes */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-zinc-300">Accepted Formats</span>
              <div className="flex flex-wrap gap-x-4 gap-y-2 mt-1">
                {(field.type === 'screenshot' ? IMAGE_FORMATS : VIDEO_FORMATS).map((item) => {
                  const isChecked = (field.acceptedTypes || []).includes(item.format)
                  return (
                    <div key={item.format} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`fmt-${item.label}`}
                        checked={isChecked}
                        onChange={(e) => handleToggleFormat(item.format, e.target.checked)}
                        className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
                      />
                      <label htmlFor={`fmt-${item.label}`} className="text-xs text-zinc-300 cursor-pointer select-none">
                        {item.label}
                      </label>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* PDF Config */}
        {isPDF && (
          <div className="flex flex-col gap-4 border-t border-zinc-800 pt-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-zinc-300">Max File Size (MB)</label>
              <input
                type="number"
                min={1}
                max={50}
                value={field.maxFileSizeMB || 10}
                onChange={(e) => handleMaxFileSizeChange(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
              />
              <span style={{ color: 'rgba(255,255,255,0.18)', fontSize: '9px' }} className="font-mono mt-0.5 block">
                Respondents can upload PDFs up to this size
              </span>
            </div>

            {/* Allow Multiple Locked Toggle */}
            <div 
              style={{ opacity: 0.5 }}
              className="flex items-center justify-between p-3 bg-zinc-900/40 border border-zinc-800/80 rounded-lg select-none"
            >
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-zinc-300">Single PDF only</span>
                <span className="text-xs text-zinc-500">One file per response</span>
              </div>
              <input
                type="checkbox"
                checked={true}
                disabled={true}
                className="w-4 h-4 accent-purple-500 rounded cursor-not-allowed"
              />
            </div>
          </div>
        )}

        {/* Options Manager (for Dropdown & Checkbox) */}
        {isWithOptions && (
          <div className="flex flex-col gap-3 border-t border-zinc-800 pt-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-zinc-300">Options</label>
              <button
                type="button"
                onClick={handleAddOption}
                className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1 bg-purple-950/30 hover:bg-purple-950/60 border border-purple-900/50 px-2 py-1 rounded-md transition-all cursor-pointer"
              >
                + Add Option
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
              {(field.options || []).map((opt, index) => (
                <div key={opt.id} className="flex items-center gap-1.5">
                  {/* Up/Down Arrows */}
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveOption(index, 'up')}
                      className="p-0.5 hover:bg-zinc-800 disabled:opacity-30 rounded text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      disabled={index === (field.options || []).length - 1}
                      onClick={() => handleMoveOption(index, 'down')}
                      className="p-0.5 hover:bg-zinc-800 disabled:opacity-30 rounded text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                      </svg>
                    </button>
                  </div>

                  {/* Input Label */}
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => handleUpdateOption(opt.id, e.target.value)}
                    className="flex-1 text-sm px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  />

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(opt.id)}
                    className="p-2 hover:bg-red-950/40 border border-zinc-800 hover:border-red-900/50 text-zinc-400 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                    </svg>
                  </button>
                </div>
              ))}
              {(field.options || []).length === 0 && (
                <span className="text-xs text-zinc-500 italic">No options added yet. Click "+ Add Option" above.</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
