'use client'

import { useState, useEffect } from 'react'
import { FormTemplate, TEMPLATE_CATEGORIES } from '@/lib/formTemplates'
import { Syne, IBM_Plex_Mono, Inter } from 'next/font/google'

const syne = Syne({
  subsets: ['latin'],
  weight: ['800'],
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

interface TemplatePreviewModalProps {
  template: FormTemplate | null
  isOpen: boolean
  onClose: () => void
  onUseTemplate: (template: FormTemplate) => void
}

export default function TemplatePreviewModal({
  template,
  isOpen,
  onClose,
  onUseTemplate,
}: TemplatePreviewModalProps) {
  // Disable body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen || !template) return null

  const categoryInfo = TEMPLATE_CATEGORIES[template.category]

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[200] bg-black/88 backdrop-blur-[12px] flex items-center justify-center p-[20px] select-none"
    >
      <style>{`
        @keyframes enterUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-modal-enter {
          animation: enterUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Modal Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#06060F] border border-white/10 rounded-[28px] w-full max-w-[680px] max-h-[85vh] flex flex-col overflow-hidden shadow-[0_60px_150px_rgba(0,0,0,0.9)] animate-modal-enter text-white focus:outline-none"
      >
        {/* Top Gradient Line */}
        <div className="h-[2px] bg-gradient-to-r from-[#6C63FF] to-[#00D4AA] w-full shrink-0" />

        {/* MODAL HEADER */}
        <div className="p-[20px] px-[28px] border-b border-white/[0.07] flex justify-between items-start shrink-0">
          <div className="flex items-center gap-4">
            {/* Icon box */}
            <div
              style={{
                background: `${template.accentColor}1e`, // 12% opacity
                border: `1px solid ${template.accentColor}40`, // 25% opacity
              }}
              className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0"
            >
              {template.icon}
            </div>
            
            <div className="flex flex-col">
              <span className={`${ibmPlexMono.className} text-[10px] tracking-[0.06em] text-white/20 uppercase font-bold`}>
                {"PREVIEW TEMPLATE"}
              </span>
              <h2 className={`${syne.className} text-lg font-bold text-white leading-tight`}>
                {template.name}
              </h2>
              {/* Category Badge */}
              <div className="flex mt-1">
                <span
                  style={{
                    borderColor: `${categoryInfo.color}40`,
                    background: `${categoryInfo.color}14`,
                    color: categoryInfo.color,
                  }}
                  className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] border px-2 py-0.5 rounded-full font-bold`}
                >
                  {categoryInfo.label}
                </span>
              </div>
            </div>
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/[0.05] border border-white/10 rounded-lg text-white/40 hover:text-white transition-colors cursor-pointer focus:outline-none text-[12px] h-[26px] w-[26px] flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {/* STATS ROW */}
        <div className="px-[28px] py-[16px] border-b border-white/[0.04] flex flex-wrap gap-2 shrink-0 bg-white/[0.01]">
          <div className={`${ibmPlexMono.className} text-[10px] uppercase bg-white/[0.03] border border-white/[0.06] text-white/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5`}>
            <span>📋</span> {template.fieldCount} Fields
          </div>
          <div className={`${ibmPlexMono.className} text-[10px] uppercase bg-white/[0.03] border border-white/[0.06] text-white/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5`}>
            <span>⏱</span> {template.estimatedTime} to complete
          </div>
          <div className={`${ibmPlexMono.className} text-[10px] uppercase bg-white/[0.03] border border-white/[0.06] text-white/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5`}>
            <span>🏷</span> {template.tags.length} tags
          </div>
        </div>

        {/* FIELD LIST */}
        <div className="flex-1 overflow-y-auto p-[28px] py-5">
          <div className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.12em] text-white/30 mb-3 font-bold`}>
            {"INCLUDED FIELDS"}
          </div>

          <div className="flex flex-col gap-1 max-h-[320px] pr-2 overflow-y-auto">
            {template.fields.map((field, idx) => {
              // Type icon mapping
              let typeIcon = '📝'
              let bgClass = 'rgba(255,255,255,0.05)'
              let borderClass = 'rgba(255,255,255,0.1)'
              let textCol = 'rgba(255,255,255,0.6)'

              if (['short_text', 'rich_text', 'url', 'email', 'number'].includes(field.type)) {
                typeIcon = field.type === 'rich_text' ? '📄' : field.type === 'url' ? '🔗' : field.type === 'email' ? '📧' : field.type === 'number' ? '🔢' : '📝'
                bgClass = 'rgba(255,255,255,0.05)'
                borderClass = 'rgba(255,255,255,0.08)'
                textCol = 'rgba(255,255,255,0.7)'
              } else if (field.type === 'star_rating') {
                typeIcon = '⭐'
                bgClass = 'rgba(245,158,11,0.08)'
                borderClass = 'rgba(245,158,11,0.15)'
                textCol = 'rgba(245,158,11,0.8)'
              } else if (['screenshot', 'video', 'pdf_upload'].includes(field.type)) {
                typeIcon = field.type === 'screenshot' ? '📸' : field.type === 'video' ? '🎥' : '📄'
                bgClass = 'rgba(239,68,68,0.08)'
                borderClass = 'rgba(239,68,68,0.15)'
                textCol = 'rgba(239,68,68,0.8)'
              } else if (['checkbox', 'dropdown', 'confirm'].includes(field.type)) {
                typeIcon = field.type === 'checkbox' ? '☑️' : field.type === 'dropdown' ? '▼' : '✅'
                bgClass = 'rgba(120,40,200,0.08)'
                borderClass = 'rgba(120,40,200,0.15)'
                textCol = 'rgba(120,40,200,0.8)'
              }

              return (
                <div key={idx} className="flex items-center gap-[12px] py-[10px] border-b border-white/[0.04]">
                  {/* Type icon box */}
                  <div
                    style={{
                      background: bgClass,
                      border: `1px solid ${borderClass}`,
                      color: textCol,
                    }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0"
                  >
                    {typeIcon}
                  </div>

                  {/* Field Label */}
                  <span className={`${inter.className} text-[14px] text-white font-medium truncate max-w-[280px]`}>
                    {field.label}
                  </span>

                  {/* Required indicator */}
                  {field.required && (
                    <span className={`${ibmPlexMono.className} text-[8px] uppercase tracking-[0.06em] font-bold bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 py-0.5 rounded`}>
                      required
                    </span>
                  )}

                  {/* Field Type */}
                  <span className={`${ibmPlexMono.className} text-[9px] text-white/20 uppercase tracking-[0.06em] ml-auto`}>
                    {field.type.replace('_', ' ')}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* FOOTER BUTTONS */}
        <div className="p-[20px] px-[28px] border-t border-white/[0.07] bg-white/[0.01] flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 text-zinc-400 hover:text-zinc-200 rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>
          
          <button
            type="button"
            onClick={() => onUseTemplate(template)}
            style={{
              background: template.accentColor,
            }}
            className="px-5 py-2.5 text-xs font-bold text-white rounded-xl hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center gap-1.5"
          >
            Use Template →
          </button>
        </div>
      </div>
    </div>
  )
}
