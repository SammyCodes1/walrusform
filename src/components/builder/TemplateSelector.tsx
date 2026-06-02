'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import {
  FORM_TEMPLATES,
  TEMPLATE_CATEGORIES,
  FormTemplate,
  TemplateCategory,
  searchTemplates,
  getTemplatesByCategory
} from '@/lib/formTemplates'
import WalrusNavbar from '@/components/shared/Navbar'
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

interface TemplateSelectorProps {
  onSelectTemplate: (template: FormTemplate) => void
  onStartBlank: () => void
}

function AtmosphereLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <style>{`
        .bg-grid-selector {
          background-image: linear-gradient(to right, rgba(108, 99, 255, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(108, 99, 255, 0.03) 1px, transparent 1px);
          background-size: 50px 50px;
        }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        .scanline-effect::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(to bottom, transparent, rgba(255, 255, 255, 0.05) 50%, transparent);
          opacity: 0;
          transition: opacity 250ms ease;
          pointer-events: none;
        }
        .scanline-effect:hover::before {
          opacity: 1;
          animation: scanline 2s linear infinite;
        }
      `}</style>
      <div className="absolute inset-0 bg-grid-selector opacity-40" />
      <div className="absolute top-[20%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#6C63FF] rounded-full blur-[150px] opacity-15" />
      <div className="absolute top-[60%] right-[-10%] w-[450px] h-[450px] bg-[#00D4AA] rounded-full blur-[130px] opacity-10" />
    </div>
  )
}

function StarField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number

    const handleResize = () => {
      if (typeof window !== 'undefined') {
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize)
      handleResize()
    }

    const stars: { x: number; y: number; size: number; speed: number; opacity: number }[] = []
    for (let i = 0; i < 60; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.2 + 0.3,
        speed: 0.005 + Math.random() * 0.015,
        opacity: Math.random(),
      })
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#ffffff'
      
      stars.forEach((star) => {
        star.opacity += star.speed
        if (star.opacity > 1 || star.opacity < 0) {
          star.speed = -star.speed
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, star.opacity))
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
        ctx.fill()
      })

      animationFrameId = requestAnimationFrame(draw)
    }

    draw()

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize)
      }
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />
}

export default function TemplateSelector({
  onSelectTemplate,
  onStartBlank,
}: TemplateSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [hoveredTemplate, setHoveredTemplate] = useState<string | null>(null)

  // Filtered templates
  const filteredTemplates = useMemo(() => {
    if (searchQuery.trim()) {
      return searchTemplates(searchQuery)
    }
    if (activeCategory === 'all') {
      return FORM_TEMPLATES
    }
    return getTemplatesByCategory(activeCategory)
  }, [activeCategory, searchQuery])

  // Get categories to render pills
  const categoriesList = Object.keys(TEMPLATE_CATEGORIES) as TemplateCategory[]

  return (
    <div className="bg-black min-h-screen relative text-white select-none overflow-hidden font-sans">
      {/* Background layers */}
      <AtmosphereLayer />
      <StarField />
      
      {/* Navbar wrapper */}
      <WalrusNavbar />

      {/* Main Content container */}
      <div className="relative z-10 max-w-[1100px] mx-auto px-8 py-20 md:py-28 flex flex-col">
        
        {/* PAGE HEADER */}
        <div className="mb-10 flex flex-col md:flex-row md:justify-between md:items-end gap-6">
          <div className="flex flex-col">
            <span className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.12em] text-white/20 mb-3 font-bold`}>
              {"CHOOSE A TEMPLATE"}
            </span>
            <h1 className={`${syne.className} text-white text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight`}>
              Start from a template
            </h1>
            <p className={`${inter.className} text-[15px] text-white/40 mt-2 max-w-xl`}>
              Pre-built forms ready to customize and publish in minutes.
            </p>
          </div>

          <button
            type="button"
            onClick={onStartBlank}
            className={`${ibmPlexMono.className} self-start px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.06em] bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-white rounded-full transition-all active:scale-98 cursor-pointer shrink-0`}
          >
            Start blank +
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="relative max-w-[480px] mb-7">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 text-sm pointer-events-none">
            🔍
          </span>
          <input
            type="text"
            value={searchQuery}
            placeholder="Search templates..."
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${inter.className} w-full pl-11 pr-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-full text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/20 focus:bg-white/[0.07] focus:ring-3 focus:ring-purple-500/10 transition-all`}
          />
        </div>

        {/* CATEGORY FILTER ROW */}
        <div className="flex gap-2 mb-8 flex-wrap items-center">
          {/* All category pill */}
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.06em] px-4 py-2 rounded-full cursor-pointer transition-all border ${
              activeCategory === 'all'
                ? 'border-white/30 bg-white/[0.08] text-white'
                : 'border-white/[0.08] bg-transparent text-white/35 hover:text-white/60 hover:border-white/[0.15]'
            }`}
          >
            # All ({FORM_TEMPLATES.length})
          </button>

          {/* Individual category pills */}
          {categoriesList.map((cat) => {
            const isActive = activeCategory === cat
            const count = getTemplatesByCategory(cat).length
            const catMeta = TEMPLATE_CATEGORIES[cat]

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                style={
                  isActive
                    ? {
                        borderColor: catMeta.color,
                        color: catMeta.color,
                        backgroundColor: `${catMeta.color}14`, // 8% opacity
                      }
                    : undefined
                }
                className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.06em] px-4 py-2 rounded-full cursor-pointer transition-all border ${
                  isActive
                    ? ''
                    : 'border-white/[0.08] bg-transparent text-white/35 hover:text-white/60 hover:border-white/[0.15]'
                }`}
              >
                <span className="mr-1.5">{catMeta.icon}</span>
                {catMeta.label} ({count})
              </button>
            )
          })}
        </div>

        {/* RESULTS COUNT */}
        {searchQuery.trim() !== '' && (
          <div className={`${ibmPlexMono.className} text-[10px] text-white/20 mb-4 font-bold uppercase tracking-[0.06em]`}>
            {filteredTemplates.length} templates found
          </div>
        )}

        {/* TEMPLATES GRID */}
        {filteredTemplates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((template) => {
              const catMeta = TEMPLATE_CATEGORIES[template.category]
              const isHovered = hoveredTemplate === template.id

              return (
                <div
                  key={template.id}
                  onMouseEnter={() => setHoveredTemplate(template.id)}
                  onMouseLeave={() => setHoveredTemplate(null)}
                  onClick={() => onSelectTemplate(template)}
                  className="bg-white/[0.025] border border-white/[0.07] rounded-[20px] p-6 cursor-pointer relative overflow-hidden transition-all duration-300 hover:bg-white/[0.05] hover:border-white/[0.12] hover:-translate-y-1 hover:shadow-[0_20px_60px_rgba(0,0,0,0.6)] scanline-effect"
                >
                  {/* Left Accent Bar */}
                  <div
                    style={{ backgroundColor: template.accentColor }}
                    className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-[20px]"
                  />

                  {/* Top Row with Category and Icon */}
                  <div className="flex justify-between items-start mb-4">
                    {/* Icon Box */}
                    <div
                      style={{
                        background: `${template.accentColor}1e`, // 12% opacity
                        border: `1px solid ${template.accentColor}40`, // 25% opacity
                      }}
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0"
                    >
                      {template.icon}
                    </div>

                    {/* Category Badge */}
                    <span
                      style={{
                        borderColor: `${catMeta.color}40`,
                        background: `${catMeta.color}14`,
                        color: catMeta.color,
                      }}
                      className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] border px-2 py-0.5 rounded-full font-bold`}
                    >
                      {catMeta.label}
                    </span>
                  </div>

                  {/* Template Details */}
                  <h3 className={`${syne.className} text-white text-lg font-bold tracking-tight mb-1.5 truncate`}>
                    {template.name}
                  </h3>
                  <p className={`${inter.className} text-[13px] text-white/40 leading-relaxed line-clamp-2 mb-4`}>
                    {template.description}
                  </p>

                  {/* Divider line */}
                  <div className="h-[1px] bg-white/[0.05] mb-3.5" />

                  {/* Stats Row */}
                  <div className="flex gap-4 items-center mb-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ color: `${template.accentColor}99` }}
                        className={`${ibmPlexMono.className} text-[11px] font-bold`}
                      >
                        📋
                      </span>
                      <span className={`${ibmPlexMono.className} text-[10px] text-white/35 font-bold`}>
                        {template.fieldCount} fields
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ color: `${template.accentColor}99` }}
                        className={`${ibmPlexMono.className} text-[11px] font-bold`}
                      >
                        ⏱
                      </span>
                      <span className={`${ibmPlexMono.className} text-[10px] text-white/35 font-bold`}>
                        {template.estimatedTime}
                      </span>
                    </div>
                  </div>

                  {/* Tags Row */}
                  <div className="flex flex-wrap gap-1.5">
                    {template.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className={`${ibmPlexMono.className} text-[8px] uppercase tracking-[0.06em] bg-white/[0.04] border border-white/[0.07] text-white/25 px-2 py-0.5 rounded-full`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Use template button overlay shown on hover */}
                  <div
                    style={{
                      background: `linear-gradient(to top, ${template.accentColor}26, transparent)`,
                      transform: isHovered ? 'translateY(0)' : 'translateY(100%)',
                    }}
                    className="absolute bottom-0 left-0 right-0 backdrop-blur-[4px] p-5 pt-7 transition-transform duration-300 flex items-center justify-center"
                  >
                    <button
                      type="button"
                      style={{
                        background: `${template.accentColor}33`,
                        border: `1px solid ${template.accentColor}66`,
                      }}
                      className="w-full py-2.5 rounded-full text-white text-xs font-semibold hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Use this template →
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center py-20 bg-white/[0.01] border border-white/[0.04] rounded-[24px]">
            <span className="text-4xl opacity-20 mb-4">🔍</span>
            <h3 className={`${syne.className} text-xl font-bold text-white/40`}>
              No templates found
            </h3>
            <p className={`${ibmPlexMono.className} text-[11px] text-white/20 mt-2`}>
              Try a different search or start from blank
            </p>
            <button
              type="button"
              onClick={onStartBlank}
              className={`${ibmPlexMono.className} px-6 py-2.5 mt-6 text-[10px] font-bold uppercase tracking-[0.06em] bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-white rounded-full transition-all active:scale-98 cursor-pointer`}
            >
              Start blank →
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
