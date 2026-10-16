'use client'

import React, { useState } from 'react'
import { TemplateId } from '../types'

interface TemplateInfo {
  id: TemplateId
  name: string
  subtitle: string
  category: 'two-column' | 'single-column'
  badge: string
  description: string
  previewColors: {
    primary: string
    secondary: string
    accent: string
    background: string
  }
}

export const TEMPLATES_CATALOG: TemplateInfo[] = [
  {
    id: 'timeline',
    name: 'Executive Timeline',
    subtitle: 'Classic 2-Column with Left Sidebar',
    category: 'two-column',
    badge: 'Executive',
    description: 'Distinctive dark slate left sidebar with contact icons, skill badges, and clear right column.',
    previewColors: {
      primary: '#384950',
      secondary: '#ffffff',
      accent: '#2563eb',
      background: '#ffffff'
    }
  },
  {
    id: 'sapphire',
    name: 'Sapphire Frame',
    subtitle: 'Framed Layout with Vibrant Contact Band',
    category: 'two-column',
    badge: 'Popular',
    description: 'Crisp blue outer page border, full-width royal blue contact banner, and balanced split columns.',
    previewColors: {
      primary: '#0284c7',
      secondary: '#0369a1',
      accent: '#38bdf8',
      background: '#ffffff'
    }
  },
  {
    id: 'monogram',
    name: 'Navy Monogram',
    subtitle: 'Executive Monogram Badge with Split Grid',
    category: 'two-column',
    badge: 'Leadership',
    description: 'Deep navy header block with framed candidate initials monogram and elegant serif styling.',
    previewColors: {
      primary: '#1e293b',
      secondary: '#334155',
      accent: '#cbd5e1',
      background: '#f8fafc'
    }
  },
  {
    id: 'split',
    name: 'Corporate Split',
    subtitle: 'Left-Rail Section Headers with Clean Dividers',
    category: 'two-column',
    badge: 'Clean Grid',
    description: 'Dedicated left-aligned column for all section titles with dotted divider lines on the right.',
    previewColors: {
      primary: '#18181b',
      secondary: '#71717a',
      accent: '#a1a1aa',
      background: '#ffffff'
    }
  },
  {
    id: 'connected',
    name: 'Connected Timeline',
    subtitle: 'Milestone Node Circles with Vertical Connector',
    category: 'two-column',
    badge: 'Visual Tech',
    description: 'Prominent candidate monogram with cyan accent line and timeline node circles linking each role.',
    previewColors: {
      primary: '#0284c7',
      secondary: '#0ea5e9',
      accent: '#38bdf8',
      background: '#ffffff'
    }
  },
  {
    id: 'nordic',
    name: 'Nordic Right-Sidebar',
    subtitle: 'Charcoal Right Sidebar for Skills & Credentials',
    category: 'two-column',
    badge: 'Modern',
    description: 'Prominent left column for career milestones, paired with a sleek dark right sidebar for credentials.',
    previewColors: {
      primary: '#27272a',
      secondary: '#3f3f46',
      accent: '#fbbf24',
      background: '#ffffff'
    }
  },
  {
    id: 'cupertino',
    name: 'Cupertino Modern',
    subtitle: 'Minimalist Single Column (Sans-Serif)',
    category: 'single-column',
    badge: 'Tech & Product',
    description: 'Clean Apple-inspired sans-serif typography, subtle divider lines, and maximum readability.',
    previewColors: {
      primary: '#111827',
      secondary: '#4b5563',
      accent: '#9ca3af',
      background: '#ffffff'
    }
  },
  {
    id: 'harvard',
    name: 'Harvard Classic',
    subtitle: 'Academic Single Column (Traditional Serif)',
    category: 'single-column',
    badge: 'ATS Classic',
    description: 'Formal academic standard with centered uppercase header, double divider rules, and clean serif text.',
    previewColors: {
      primary: '#000000',
      secondary: '#374151',
      accent: '#6b7280',
      background: '#ffffff'
    }
  },
  {
    id: 'gold',
    name: 'Oxford Gold',
    subtitle: 'Warm Golden Accent Bars & Serif Elegance',
    category: 'single-column',
    badge: 'Elegant',
    description: 'Refined warm amber-gold dividing bars, serif typography, and balanced 2-column skills grid.',
    previewColors: {
      primary: '#b45309',
      secondary: '#d97706',
      accent: '#fef3c7',
      background: '#ffffff'
    }
  },
  {
    id: 'emerald',
    name: 'Emerald Executive',
    subtitle: 'Forest Green Headings with Clean Spacing',
    category: 'single-column',
    badge: 'Corporate',
    description: 'Distinguished deep green headings, traditional corporate spacing, and high ATS compliance.',
    previewColors: {
      primary: '#065f46',
      secondary: '#047857',
      accent: '#d1fae5',
      background: '#ffffff'
    }
  },
  {
    id: 'banner',
    name: 'Modern Banner',
    subtitle: 'Full-Width Header Band with 2-Column Split',
    category: 'two-column',
    badge: 'Popular',
    description: 'Prominent full-width color header banner, horizontal contact pills, and clean dual-column layout.',
    previewColors: {
      primary: '#1e293b',
      secondary: '#334155',
      accent: '#0284c7',
      background: '#ffffff'
    }
  },
  {
    id: 'modern',
    name: 'Executive Shaded Bar',
    subtitle: 'ATS Standard with Shaded Section Header Strips',
    category: 'single-column',
    badge: 'ATS Classic',
    description: 'Sleek shaded background bars on section headers, right-aligned dates, and high recruiter readability.',
    previewColors: {
      primary: '#18181b',
      secondary: '#52525b',
      accent: '#f4f4f5',
      background: '#ffffff'
    }
  }
]

interface Props {
  isOpen: boolean
  onClose: () => void
  currentTemplateId: TemplateId
  onSelectTemplate: (id: TemplateId) => void
}

export function TemplateGalleryModal({
  isOpen,
  onClose,
  currentTemplateId,
  onSelectTemplate
}: Props) {
  const [filter, setFilter] = useState<'all' | 'two-column' | 'single-column'>('all')

  if (!isOpen) return null

  const filteredTemplates = TEMPLATES_CATALOG.filter((t) => {
    if (filter === 'all') return true
    return t.category === filter
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 md:p-8 bg-[#152747]/60 backdrop-blur-xs animate-fadeIn font-display">
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-[#DFE6F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#DFE6F0] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAF8FF] shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2855D9] shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-[#152747]">Choose Resume Template</h2>
              </div>
              <p className="text-xs text-[#526176] mt-0.5 hidden sm:block">
                Select a design from our global collection. Your resume data transfers automatically.
              </p>
            </div>
            {/* Close Button on Mobile */}
            <button
              onClick={onClose}
              className="md:hidden w-8 h-8 rounded-full border border-[#DFE6F0] hover:bg-[#F0F4F9] flex items-center justify-center text-[#526176] hover:text-[#152747] text-sm font-semibold transition cursor-pointer shrink-0"
              title="Close modal (Esc)"
            >
              ✕
            </button>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            {/* Filter buttons */}
            <div className="flex bg-[#E8EEF6] p-0.5 rounded-xl text-xs font-semibold text-[#526176] overflow-x-auto no-scrollbar max-w-full">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  filter === 'all' ? 'bg-[#152747] text-white shadow-xs font-bold' : 'hover:text-[#152747]'
                }`}
              >
                All ({TEMPLATES_CATALOG.length})
              </button>
              <button
                onClick={() => setFilter('two-column')}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  filter === 'two-column' ? 'bg-[#152747] text-white shadow-xs font-bold' : 'hover:text-[#152747]'
                }`}
              >
                Two-Column ({TEMPLATES_CATALOG.filter((t) => t.category === 'two-column').length})
              </button>
              <button
                onClick={() => setFilter('single-column')}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  filter === 'single-column' ? 'bg-[#152747] text-white shadow-xs font-bold' : 'hover:text-[#152747]'
                }`}
              >
                Single-Column ({TEMPLATES_CATALOG.filter((t) => t.category === 'single-column').length})
              </button>
            </div>

            {/* Close Button on Desktop */}
            <button
              onClick={onClose}
              className="hidden md:flex w-8 h-8 rounded-full border border-[#DFE6F0] hover:bg-[#F0F4F9] items-center justify-center text-[#526176] hover:text-[#152747] text-sm font-semibold transition cursor-pointer shrink-0"
              title="Close modal (Esc)"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Templates Grid Container */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 no-scrollbar bg-[#F5F8FC]">
          {filteredTemplates.map((template) => {
            const isActive = currentTemplateId === template.id

            return (
              <div
                key={template.id}
                onClick={() => {
                  onSelectTemplate(template.id)
                  onClose()
                }}
                className={`group cursor-pointer rounded-2xl border bg-white p-4 transition-all duration-200 flex flex-col justify-between hover:shadow-lg ${
                  isActive
                    ? 'border-[#2855D9] ring-2 ring-[#2855D9]/25 shadow-md'
                    : 'border-[#DFE6F0] hover:border-[#B9C9FF]'
                }`}
              >
                {/* Visual Thumbnail Representation */}
                <div className="w-full h-44 rounded-xl bg-[#FAF8FF] border border-[#DFE6F0] overflow-hidden relative p-2.5 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  {/* Miniature Layout Representation based on ID */}
                  {template.id === 'timeline' && (
                    <div className="w-full h-full flex rounded border border-zinc-200 overflow-hidden shadow-xs">
                      <div className="w-[30%] bg-[#384950] p-1.5 flex flex-col gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-zinc-300 self-center" />
                        <div className="h-1 bg-white/40 rounded w-full" />
                        <div className="h-0.5 bg-white/20 rounded w-4/5" />
                        <div className="h-0.5 bg-white/20 rounded w-3/4" />
                        <div className="mt-1 h-1 bg-white/40 rounded w-2/3" />
                        <div className="h-0.5 bg-white/20 rounded w-full" />
                        <div className="h-0.5 bg-white/20 rounded w-4/5" />
                      </div>
                      <div className="w-[70%] bg-white p-2 flex flex-col gap-1.5">
                        <div className="h-2 bg-zinc-800 rounded w-2/3" />
                        <div className="h-1 bg-zinc-300 rounded w-1/3 mb-1" />
                        <div className="h-1 bg-zinc-400 rounded w-full" />
                        <div className="h-0.5 bg-zinc-200 rounded w-full" />
                        <div className="h-0.5 bg-zinc-200 rounded w-5/6" />
                        <div className="h-1 bg-zinc-400 rounded w-1/2 mt-1" />
                        <div className="h-0.5 bg-zinc-200 rounded w-full" />
                      </div>
                    </div>
                  )}

                  {template.id === 'sapphire' && (
                    <div className="w-full h-full border-2 border-sky-600 rounded p-1 flex flex-col gap-1 bg-white">
                      <div className="flex justify-between items-center px-1">
                        <div className="h-2 bg-zinc-800 rounded w-1/2" />
                        <div className="w-4 h-4 rounded bg-sky-100 border border-sky-300" />
                      </div>
                      <div className="h-3.5 bg-sky-600 rounded flex items-center px-1.5 gap-2">
                        <div className="h-1 bg-white rounded w-1/3" />
                        <div className="h-1 bg-white rounded w-1/3" />
                      </div>
                      <div className="flex-1 flex gap-2 pt-1 px-1">
                        <div className="w-3/5 flex flex-col gap-1">
                          <div className="h-1.5 bg-sky-700 rounded w-3/4" />
                          <div className="h-0.5 bg-zinc-300 rounded w-full" />
                          <div className="h-0.5 bg-zinc-300 rounded w-5/6" />
                        </div>
                        <div className="w-2/5 flex flex-col gap-1 border-l border-zinc-200 pl-1.5">
                          <div className="h-1.5 bg-sky-700 rounded w-2/3" />
                          <div className="h-0.5 bg-zinc-300 rounded w-full" />
                        </div>
                      </div>
                    </div>
                  )}

                  {template.id === 'monogram' && (
                    <div className="w-full h-full flex flex-col rounded border border-zinc-200 overflow-hidden bg-white">
                      <div className="bg-[#1e293b] p-2 flex items-center justify-between text-white">
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 border border-white/60 flex items-center justify-center text-[8px] font-bold">
                            JS
                          </div>
                          <div className="h-2 bg-white rounded w-20" />
                        </div>
                        <div className="h-1 bg-white/40 rounded w-12" />
                      </div>
                      <div className="flex-1 p-2 flex gap-2">
                        <div className="w-2/3 flex flex-col gap-1">
                          <div className="h-1.5 bg-[#1e293b] rounded w-1/2" />
                          <div className="h-0.5 bg-zinc-300 rounded w-full" />
                          <div className="h-0.5 bg-zinc-300 rounded w-4/5" />
                        </div>
                        <div className="w-1/3 flex flex-col gap-1 border-l border-zinc-200 pl-1.5">
                          <div className="h-1.5 bg-zinc-600 rounded w-3/4" />
                          <div className="h-0.5 bg-zinc-300 rounded w-full" />
                        </div>
                      </div>
                    </div>
                  )}

                  {template.id === 'split' && (
                    <div className="w-full h-full p-2 flex flex-col gap-1.5 bg-white border border-zinc-200 rounded">
                      <div className="flex items-center gap-2 border-b pb-1.5">
                        <div className="w-5 h-5 rounded-full bg-zinc-200" />
                        <div className="h-2 bg-zinc-900 rounded w-1/3" />
                      </div>
                      <div className="flex gap-2 text-[6px]">
                        <div className="w-1/3 flex flex-col gap-2 font-bold text-zinc-700">
                          <div className="h-1.5 bg-zinc-800 rounded w-full" />
                          <div className="h-1.5 bg-zinc-800 rounded w-full mt-2" />
                        </div>
                        <div className="w-2/3 flex flex-col gap-1 border-l border-dashed border-zinc-300 pl-2">
                          <div className="h-1 bg-zinc-300 rounded w-full" />
                          <div className="h-0.5 bg-zinc-200 rounded w-5/6" />
                          <div className="h-1 bg-zinc-400 rounded w-1/2 mt-1" />
                          <div className="h-0.5 bg-zinc-200 rounded w-full" />
                        </div>
                      </div>
                    </div>
                  )}

                  {template.id === 'connected' && (
                    <div className="w-full h-full p-2 flex flex-col gap-1 bg-white border border-zinc-200 rounded">
                      <div className="flex items-center gap-1.5 pb-1 border-b border-sky-100">
                        <div className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center text-[7px] font-bold">
                          JS
                        </div>
                        <div className="h-2 bg-sky-700 rounded w-24" />
                      </div>
                      <div className="flex-1 flex gap-2 pt-1">
                        <div className="w-6 flex flex-col items-center">
                          <div className="w-2 h-2 rounded-full border-2 border-sky-500 bg-white" />
                          <div className="w-0.5 flex-1 bg-sky-300 my-0.5" />
                          <div className="w-2 h-2 rounded-full border-2 border-sky-500 bg-white" />
                        </div>
                        <div className="flex-1 flex flex-col gap-1">
                          <div className="h-1.5 bg-sky-800 rounded w-1/2" />
                          <div className="h-0.5 bg-zinc-300 rounded w-full" />
                          <div className="h-1.5 bg-sky-800 rounded w-2/5 mt-1.5" />
                          <div className="h-0.5 bg-zinc-300 rounded w-4/5" />
                        </div>
                      </div>
                    </div>
                  )}

                  {template.id === 'nordic' && (
                    <div className="w-full h-full flex rounded border border-zinc-200 overflow-hidden">
                      <div className="w-[68%] bg-white p-2 flex flex-col gap-1.5">
                        <div className="h-2 bg-zinc-800 rounded w-2/3" />
                        <div className="h-1 bg-zinc-400 rounded w-full mt-1" />
                        <div className="h-0.5 bg-zinc-200 rounded w-full" />
                        <div className="h-0.5 bg-zinc-200 rounded w-4/5" />
                        <div className="h-1 bg-zinc-400 rounded w-1/2 mt-1" />
                        <div className="h-0.5 bg-zinc-200 rounded w-full" />
                      </div>
                      <div className="w-[32%] bg-[#27272a] p-1.5 flex flex-col gap-1.5 text-white">
                        <div className="w-5 h-5 rounded-full bg-zinc-500 self-center" />
                        <div className="h-1 bg-zinc-400 rounded w-full" />
                        <div className="h-0.5 bg-zinc-600 rounded w-full" />
                        <div className="h-1 bg-zinc-400 rounded w-3/4 mt-1" />
                        <div className="h-0.5 bg-zinc-600 rounded w-full" />
                      </div>
                    </div>
                  )}

                  {template.id === 'cupertino' && (
                    <div className="w-full h-full p-2.5 flex flex-col gap-1.5 bg-white border border-zinc-200 rounded">
                      <div className="h-2.5 bg-zinc-900 rounded w-1/2" />
                      <div className="h-1 bg-zinc-400 rounded w-1/3 mb-1" />
                      <div className="h-px bg-zinc-200 w-full" />
                      <div className="h-1.5 bg-zinc-800 rounded w-1/4 mt-1" />
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                      <div className="h-0.5 bg-zinc-300 rounded w-5/6" />
                      <div className="h-1.5 bg-zinc-800 rounded w-1/4 mt-1" />
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                    </div>
                  )}

                  {template.id === 'harvard' && (
                    <div className="w-full h-full p-2 flex flex-col items-center gap-1 bg-white border border-zinc-200 rounded font-serif">
                      <div className="h-2 bg-zinc-900 rounded w-1/2 mt-1" />
                      <div className="h-0.5 bg-zinc-400 rounded w-2/3" />
                      <div className="w-full border-t border-b border-black py-0.5 my-1">
                        <div className="h-0.5 bg-zinc-300 rounded w-full" />
                      </div>
                      <div className="w-full flex flex-col gap-1 px-1">
                        <div className="h-1 bg-black rounded w-1/4" />
                        <div className="h-0.5 bg-zinc-300 rounded w-full" />
                        <div className="h-0.5 bg-zinc-300 rounded w-4/5" />
                      </div>
                    </div>
                  )}

                  {template.id === 'gold' && (
                    <div className="w-full h-full p-2 flex flex-col gap-1 bg-white border border-zinc-200 rounded">
                      <div className="h-2 bg-zinc-900 rounded w-1/2" />
                      <div className="h-1 bg-amber-600 rounded w-1/3" />
                      <div className="h-0.5 bg-amber-500 w-full my-0.5" />
                      <div className="h-1.5 bg-amber-700 rounded w-1/4" />
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                      <div className="h-0.5 bg-zinc-300 rounded w-5/6" />
                      <div className="flex gap-2 mt-1">
                        <div className="w-1/2 h-1 bg-amber-100 rounded" />
                        <div className="w-1/2 h-1 bg-amber-100 rounded" />
                      </div>
                    </div>
                  )}

                  {template.id === 'emerald' && (
                    <div className="w-full h-full p-2 flex flex-col gap-1 bg-white border border-zinc-200 rounded">
                      <div className="h-2 bg-emerald-950 rounded w-1/2" />
                      <div className="h-0.5 bg-emerald-700 rounded w-2/3 mb-1" />
                      <div className="h-px bg-emerald-200 w-full" />
                      <div className="h-1.5 bg-emerald-800 rounded w-1/4 mt-0.5" />
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                      <div className="h-0.5 bg-zinc-300 rounded w-4/5" />
                      <div className="h-1.5 bg-emerald-800 rounded w-1/4 mt-1" />
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                    </div>
                  )}

                  {template.id === 'banner' && (
                    <div className="w-full h-full flex flex-col rounded border border-zinc-200 overflow-hidden bg-white">
                      <div className="h-7 bg-[#1e293b] p-1.5 flex flex-col justify-center">
                        <div className="h-2 bg-white rounded w-1/2" />
                        <div className="h-0.5 bg-white/70 rounded w-1/3 mt-0.5" />
                      </div>
                      <div className="flex-1 p-1.5 grid grid-cols-12 gap-1.5">
                        <div className="col-span-4 border-r border-zinc-200 pr-1 flex flex-col gap-1">
                          <div className="h-1 bg-zinc-400 rounded w-full" />
                          <div className="h-0.5 bg-zinc-200 rounded w-full" />
                          <div className="h-0.5 bg-zinc-200 rounded w-4/5" />
                        </div>
                        <div className="col-span-8 flex flex-col gap-1">
                          <div className="h-1 bg-zinc-700 rounded w-1/3" />
                          <div className="h-0.5 bg-zinc-200 rounded w-full" />
                          <div className="h-0.5 bg-zinc-200 rounded w-5/6" />
                        </div>
                      </div>
                    </div>
                  )}

                  {template.id === 'modern' && (
                    <div className="w-full h-full p-2 flex flex-col gap-1 bg-white border border-zinc-200 rounded">
                      <div className="h-2 bg-zinc-900 rounded w-1/2 self-center" />
                      <div className="h-0.5 bg-zinc-400 rounded w-1/3 self-center mb-1" />
                      <div className="h-2 bg-zinc-100 border-y border-zinc-200 flex items-center px-1">
                        <div className="h-1 bg-zinc-700 rounded w-1/4" />
                      </div>
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                      <div className="h-0.5 bg-zinc-300 rounded w-5/6" />
                      <div className="h-2 bg-zinc-100 border-y border-zinc-200 flex items-center px-1 mt-0.5">
                        <div className="h-1 bg-zinc-700 rounded w-1/4" />
                      </div>
                      <div className="h-0.5 bg-zinc-300 rounded w-full" />
                    </div>
                  )}

                  {/* Active Badge Overlay */}
                  {isActive && (
                    <div className="absolute top-2.5 right-2.5 bg-[#2855D9] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                      <span>✓</span> Active
                    </div>
                  )}
                </div>

                {/* Card Meta Details */}
                <div className="mt-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#152747] group-hover:text-[#2855D9] transition">
                      {template.name}
                    </h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#E8EEFF] text-[#2448B8]">
                      {template.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#526176] line-clamp-1">{template.subtitle}</p>
                  <p className="text-[11px] text-[#7A899E] line-clamp-2 leading-relaxed mt-0.5">
                    {template.description}
                  </p>
                </div>

                {/* Action Button */}
                <div className="mt-3 pt-2.5 border-t border-[#DFE6F0] flex items-center justify-between">
                  <span className="text-[10px] font-medium text-[#7A899E] capitalize">
                    {template.category.replace('-', ' ')}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectTemplate(template.id)
                      onClose()
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? 'bg-[#2855D9] text-white shadow-xs'
                        : 'bg-[#F0F4F9] hover:bg-[#152747] hover:text-white text-[#152747]'
                    }`}
                  >
                    {isActive ? 'Current' : 'Use Template'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#DFE6F0] bg-white flex items-center justify-between text-xs text-[#526176]">
          <span>Click any card to immediately apply to your resume</span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#2855D9] hover:bg-[#2148BC] text-white font-bold transition shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
