'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { X } from 'lucide-react'
import { TemplateId, ResumeData } from '../types'
import { Timeline } from '../templates/timeline'
import { Sapphire } from '../templates/sapphire'
import { Monogram } from '../templates/monogram'
import { Split } from '../templates/split'
import { Connected } from '../templates/connected'
import { Nordic } from '../templates/nordic'
import { Cupertino } from '../templates/cupertino'
import { Harvard } from '../templates/harvard'
import { Gold } from '../templates/gold'
import { Emerald } from '../templates/emerald'
import { Banner } from '../templates/banner'
import { Modern } from '../templates/modern'
import { ImportedTemplate } from '../templates/imported'

interface TemplateInfo {
  id: TemplateId
  name: string
  subtitle: string
  category: 'two-column' | 'single-column'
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
    description: 'Distinctive dark slate left sidebar with contact icons, skills, and clear right column.',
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
    subtitle: 'Executive Monogram Initials with Split Grid',
    category: 'two-column',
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
    description: 'Sleek shaded background bars on section headers, right-aligned dates, and high recruiter readability.',
    previewColors: {
      primary: '#18181b',
      secondary: '#52525b',
      accent: '#f4f4f5',
      background: '#ffffff'
    }
  }
]

const TEMPLATE_COMPONENTS: Record<TemplateId, React.ComponentType<{ data: ResumeData }>> = {
  timeline: Timeline,
  sapphire: Sapphire,
  monogram: Monogram,
  split: Split,
  connected: Connected,
  nordic: Nordic,
  cupertino: Cupertino,
  harvard: Harvard,
  gold: Gold,
  emerald: Emerald,
  banner: Banner,
  modern: Modern,
  imported: ImportedTemplate
}

export const DUMMY_PREVIEW_RESUME: ResumeData = {
  basics: {
    fullName: 'Alex Morgan',
    headline: 'Senior Operations & Program Director',
    email: 'alex.morgan@example.com',
    phone: '(555) 234-5678',
    location: 'San Francisco, CA',
    summary:
      'Strategic operations and program leader with 8+ years directing cross-functional teams, streamlining enterprise workflows, and delivering multi-million-dollar operational efficiencies.',
    photoUrl: ''
  },
  experience: [
    {
      id: 'exp-1',
      company: 'Apex Global Solutions',
      position: 'Director of Operations',
      startDate: '2021',
      endDate: 'Present',
      highlights: [
        'Orchestrated enterprise workflow overhaul across 6 departments, slashing cycle times by 34% and saving $1.2M in annual OPEX.',
        'Led project management team delivering 28 client enterprise programs with a 98% on-time milestone completion rate.'
      ]
    },
    {
      id: 'exp-2',
      company: 'Vanguard Strategy Group',
      position: 'Senior Program Manager',
      startDate: '2018',
      endDate: '2021',
      highlights: [
        'Overhauled client onboarding pipeline, cutting onboarding cycle time from 45 days to 18 days with 96% CSAT.'
      ]
    }
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'UC Berkeley',
      degree: 'B.S. in Business Administration & Management',
      endDate: '2018'
    }
  ],
  skills: [
    {
      category: 'Operations & Strategy',
      items: ['Cross-Functional Leadership', 'Process Optimization', 'Program Delivery', 'P&L Budgeting']
    },
    {
      category: 'Core Competencies',
      items: ['Operational Strategy', 'Client Success', 'Change Management', 'KPI Dashboards']
    }
  ],
  customSections: [],
  meta: {
    templateId: 'cupertino'
  }
}

const TEMPLATES_WITH_PHOTO: TemplateId[] = [
  'timeline',
  'sapphire',
  'monogram',
  'split',
  'connected',
  'nordic',
  'banner'
]

export function getTemplatePreviewData(templateId: TemplateId): ResumeData {
  const t = TEMPLATES_CATALOG.find((item) => item.id === templateId)
  const hasPhoto = TEMPLATES_WITH_PHOTO.includes(templateId)

  return {
    ...DUMMY_PREVIEW_RESUME,
    basics: {
      ...DUMMY_PREVIEW_RESUME.basics,
      photoUrl: hasPhoto ? '/dummy-avatar.jpg' : ''
    },
    meta: {
      templateId,
      primaryColor: t?.previewColors.primary || '#18181b',
      sidebarColor: t?.previewColors.primary || '#384950',
      accentColor: t?.previewColors.accent || '#2563eb',
      textColor: '#1e293b'
    }
  }
}

export function TemplateMockup({ templateId }: { templateId: TemplateId }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<number>(0.38)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateScale = () => {
      if (el.clientWidth > 0) {
        setScale(el.clientWidth / 816)
      }
    }
    updateScale()
    const ro = new ResizeObserver(updateScale)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const Component = TEMPLATE_COMPONENTS[templateId] || Cupertino
  const previewData = useMemo(() => getTemplatePreviewData(templateId), [templateId])

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden relative bg-white select-none pointer-events-none rounded-lg shadow-docu-subtle border border-zinc-200/60"
    >
      <div
        style={{
          width: '816px',
          transform: `scale(${scale})`,
          transformOrigin: 'top left'
        }}
      >
        <Component data={previewData} />
      </div>
    </div>
  )
}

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

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const filteredTemplates = TEMPLATES_CATALOG.filter((t) => {
    if (filter === 'all') return true
    return t.category === filter
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 md:p-8 bg-[#18181B]/60 backdrop-blur-xs animate-fadeIn font-display">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-gallery-title"
        className="bg-white rounded-xl shadow-docu-large w-full max-w-5xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-[#E4E4E7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#E4E4E7] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAFAFA] shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="template-gallery-title" className="text-base sm:text-lg font-bold text-[#18181B]">Choose Resume Template</h2>
              <p className="text-xs text-[#52525B] mt-0.5 hidden sm:block">
                Select a design from our global collection. Your resume data transfers automatically.
              </p>
            </div>
            {/* Close Button on Mobile */}
            <button
              onClick={onClose}
              className="md:hidden w-8 h-8 rounded-md border border-[#E4E4E7] hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] hover:text-[#18181B] transition cursor-pointer shrink-0"
              title="Close modal (Esc)"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            {/* Filter buttons */}
            <div className="flex bg-[#F4F4F5] p-0.5 rounded-lg text-xs font-semibold text-[#52525B] overflow-x-auto no-scrollbar max-w-full">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  filter === 'all' ? 'bg-[#18181B] text-white shadow-docu-subtle font-bold' : 'hover:text-[#18181B]'
                }`}
              >
                All ({TEMPLATES_CATALOG.length})
              </button>
              <button
                onClick={() => setFilter('two-column')}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  filter === 'two-column' ? 'bg-[#18181B] text-white shadow-docu-subtle font-bold' : 'hover:text-[#18181B]'
                }`}
              >
                Two-Column ({TEMPLATES_CATALOG.filter((t) => t.category === 'two-column').length})
              </button>
              <button
                onClick={() => setFilter('single-column')}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  filter === 'single-column' ? 'bg-[#18181B] text-white shadow-docu-subtle font-bold' : 'hover:text-[#18181B]'
                }`}
              >
                Single-Column ({TEMPLATES_CATALOG.filter((t) => t.category === 'single-column').length})
              </button>
            </div>

            {/* Close Button on Desktop */}
            <button
              onClick={onClose}
              className="hidden md:flex w-8 h-8 rounded-md border border-[#E4E4E7] hover:bg-[#F4F4F5] items-center justify-center text-[#52525B] hover:text-[#18181B] transition cursor-pointer shrink-0"
              title="Close modal (Esc)"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Templates Grid Container */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 no-scrollbar bg-[#FAFAFA]">
          {filteredTemplates.map((template) => {
            const isActive = currentTemplateId === template.id

            return (
              <div
                key={template.id}
                onClick={() => {
                  onSelectTemplate(template.id)
                  onClose()
                }}
                className={`group cursor-pointer rounded-xl border bg-white p-4 transition-all duration-200 flex flex-col justify-between hover:shadow-docu-medium ${
                  isActive
                    ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-docu-medium'
                    : 'border-[#E4E4E7] hover:border-[#2563EB]'
                }`}
              >
                {/* Visual Thumbnail Representation */}
                <div className="w-full h-52 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] overflow-hidden relative p-2 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  <TemplateMockup templateId={template.id} />
                </div>

                {/* Card Meta Details */}
                <div className="mt-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#18181B] group-hover:text-[#2563EB] transition">
                      {template.name}
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#52525B] line-clamp-1">{template.subtitle}</p>
                  <p className="text-[11px] text-[#71717A] line-clamp-2 leading-relaxed mt-0.5">
                    {template.description}
                  </p>
                </div>

                {/* Action Button */}
                <div className="mt-3 pt-2.5 border-t border-[#E4E4E7] flex items-center justify-between">
                  <span className="text-[10px] font-medium text-[#71717A] capitalize">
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
                        ? 'bg-[#2563EB] text-white shadow-docu-subtle'
                        : 'bg-[#F4F4F5] hover:bg-[#18181B] hover:text-white text-[#18181B]'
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
        <div className="px-4 sm:px-6 py-3 border-t border-[#E4E4E7] bg-white flex items-center justify-between text-xs text-[#52525B] gap-2">
          <span className="truncate text-[11px] sm:text-xs">Click any card to apply</span>
          <button
            onClick={onClose}
            className="px-4 sm:px-5 py-1.5 sm:py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold transition shadow-docu-subtle cursor-pointer shrink-0 text-xs sm:text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
