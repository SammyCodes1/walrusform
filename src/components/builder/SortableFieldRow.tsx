'use client'

import React from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { FormField } from '@/lib/types'

interface SortableFieldRowProps {
  field: FormField
  onLabelChange: (label: string) => void
  onRequiredChange: (req: boolean) => void
  onEdit: () => void
  onDelete: () => void
  isSelected: boolean
}

export default function SortableFieldRow({
  field,
  onLabelChange,
  onRequiredChange,
  onEdit,
  onDelete,
  isSelected,
}: SortableFieldRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center justify-between p-4 bg-zinc-950 border rounded-xl transition-all ${
        isDragging
          ? 'border-purple-500 shadow-lg scale-[1.02] z-50 bg-zinc-900'
          : isSelected
          ? 'border-purple-500 bg-zinc-900/40 shadow'
          : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="p-1 cursor-grab active:cursor-grabbing text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </div>

        {/* Label (inline editable) */}
        <div className="flex-1 min-w-0 pr-4">
          <input
            type="text"
            value={field.label}
            onChange={(e) => onLabelChange(e.target.value)}
            className="w-full text-sm font-semibold bg-transparent border-b border-transparent hover:border-zinc-800 focus:border-purple-500 focus:outline-none py-0.5 text-white transition-all"
            placeholder="Field Label"
          />
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] font-bold tracking-wider uppercase bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-400">
              {field.type.replace('_', ' ')}
            </span>
            {field.required && (
              <span className="text-[10px] font-bold text-red-400 bg-red-950/20 border border-red-900/20 px-2 py-0.5 rounded">
                Required
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Required toggle */}
        <div className="flex items-center gap-1.5 mr-2">
          <span className="text-xs text-zinc-500 font-medium select-none">Req</span>
          <input
            type="checkbox"
            checked={field.required}
            onChange={(e) => onRequiredChange(e.target.checked)}
            className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
          />
        </div>

        {/* Edit Button */}
        <button
          type="button"
          onClick={onEdit}
          className="p-2 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4.5 h-4.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.83 18.29a.45.45 0 0 1-.16.1.904.904 0 0 1-.417.037l-3.37-.348a.45.45 0 0 1-.393-.404l-.347-3.37a.904.904 0 0 1 .037-.417.45.45 0 0 1 .1-.16l12.722-12.722zM16.862 4.487 19.547 7.172" />
          </svg>
        </button>

        {/* Delete Button */}
        <button
          type="button"
          onClick={() => {
            if (confirm('Are you sure you want to delete this field?')) {
              onDelete()
            }
          }}
          className="p-2 hover:bg-red-950/40 border border-zinc-800 hover:border-red-900/50 text-zinc-400 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4.5 h-4.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
          </svg>
        </button>
      </div>
    </div>
  )
}
