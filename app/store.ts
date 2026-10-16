'use client'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { ResumeData, ResumeSuggestion, AuditSummary, RESUME_STORAGE_KEY } from './types'

type Store = {
  data: ResumeData
  history: ResumeData[]
  redoHistory: ResumeData[]
  suggestions: ResumeSuggestion[]
  auditSummary: AuditSummary | null
  isAuditing: boolean
  hasHydrated: boolean
  xp: number
  completedActions: string[]
  setHasHydrated: (val: boolean) => void
  set: (d: ResumeData) => void
  undo: () => void
  redo: () => void
  setSuggestions: (suggestions: ResumeSuggestion[]) => void
  setAuditSummary: (summary: AuditSummary | null) => void
  setIsAuditing: (isAuditing: boolean) => void
  applySuggestion: (id: string) => boolean
  dismissSuggestion: (id: string) => void
  clearSuggestions: () => void
  resetToDefault: () => void
  addXp: (amount: number, actionName?: string) => void
  setXp: (xp: number) => void
  resetXp: () => void
}

const initialData: ResumeData = {
  basics: {
    fullName: 'Alex Morgan',
    headline: 'Senior Operations & Program Director',
    email: 'alex.morgan@example.com',
    phone: '(555) 234-5678',
    location: 'San Francisco, CA',
    summary:
      'Strategic operations and program leader with 8+ years of experience directing cross-functional initiatives, streamlining enterprise workflows, and delivering multi-million-dollar operational efficiencies.',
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
        'Orchestrated enterprise workflow overhaul across 6 departments, slashing cycle times by 34% and saving $1.2M in annual operating expenses.',
        'Led cross-functional project management team delivering 28 client enterprise programs with a 98% on-time milestone completion rate.',
        'Mentored and upskilled 14 project managers and team leads across 3 distributed regional offices, boosting retention by 25%.'
      ]
    },
    {
      id: 'exp-2',
      company: 'Vanguard Strategy Group',
      position: 'Senior Program Manager',
      startDate: '2018',
      endDate: '2021',
      highlights: [
        'Overhauled client onboarding pipeline, cutting onboarding cycle time from 45 days to 18 days and elevating customer satisfaction (CSAT) to 96%.',
        'Spearheaded vendor negotiation strategy across 18 enterprise partners, reducing procurement overhead by 28% while improving service level agreements.'
      ]
    }
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'University of California, Berkeley',
      degree: 'B.S. in Business Administration & Management',
      endDate: '2018'
    }
  ],
  skills: [
    { category: 'Operations & Strategy', items: ['Cross-Functional Leadership', 'Process Optimization', 'Program Management', 'Budgeting & P&L', 'Vendor Negotiation'] },
    { category: 'Core Competencies', items: ['Operational Strategy', 'Client Success & Retention', 'Change Management', 'KPI Dashboards', 'Risk Assessment'] }
  ],
  customSections: [],
  meta: {
    templateId: 'cupertino'
  }
}

const initialAuditSummary: AuditSummary = {
  overallScore: 85,
  metricScore: 80,
  clarityScore: 90,
  atsScore: 92,
  keyStrengths: [
    'Strong use of quantifiable metrics in key achievements such as $1.2M operating expense reduction and 34% cycle time improvement.',
    'Clear, chronological progression from Senior Program Manager to Director of Operations.'
  ],
  topPriorities: [
    'Quantify executive leadership scale and cross-departmental impact across teams.',
    'Strengthen executive summary statement with top-line enterprise business value.'
  ]
}

const initialSuggestions: ResumeSuggestion[] = [
  {
    id: 'sug-1',
    section: 'basics',
    field: 'summary',
    category: 'clarity',
    title: 'Elevate summary impact',
    explanation:
      'Incorporate explicit mention of cross-functional executive leadership and multi-million dollar business value to appeal to senior recruiters.',
    originalText:
      'Strategic operations and program leader with 8+ years of experience directing cross-functional initiatives, streamlining enterprise workflows, and delivering multi-million-dollar operational efficiencies.',
    suggestedText:
      'Senior Operations & Program Director with 8+ years of experience driving enterprise workflow transformations, managing cross-functional initiatives, and delivering $1.2M+ in operating efficiencies. Proven track record of scaling teams, renegotiating vendor partnerships, and achieving 98% on-time milestone delivery.'
  },
  {
    id: 'sug-2',
    section: 'experience',
    entityId: 'exp-1',
    category: 'metric',
    title: 'Quantify mentoring and team leadership impact',
    explanation:
      'Add the scale and career progression metrics of team members mentored to highlight leadership effectiveness.',
    originalText: 'Mentored and upskilled 14 project managers and team leads across 3 distributed regional offices, boosting retention by 25%.',
    suggestedText:
      'Mentored and upskilled 14 project managers and team leads across 3 distributed regional offices, reducing onboarding ramp time by 40% and facilitating 4 promotions to senior management.'
  },
  {
    id: 'sug-3',
    section: 'experience',
    entityId: 'exp-2',
    category: 'action-verb',
    title: 'Enhance client onboarding bullet with active verbs and impact',
    explanation:
      'Strengthen the opening verb and highlight long-term customer lifetime value.',
    originalText:
      'Overhauled client onboarding pipeline, cutting onboarding cycle time from 45 days to 18 days and elevating customer satisfaction (CSAT) to 96%.',
    suggestedText:
      'Architected and streamlined end-to-end client onboarding pipeline, compressing cycle time from 45 days to 18 days while boosting 90-day client retention to 96%.'
  }
]

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      data: initialData,
      history: [],
      redoHistory: [],
      suggestions: initialSuggestions,
      auditSummary: initialAuditSummary,
      isAuditing: false,
      hasHydrated: false,
      xp: 35,
      completedActions: ['Profile initialized (+15 XP)', 'Preloaded Director Experience (+20 XP)'],

      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      resetToDefault: () =>
        set({
          data: initialData,
          history: [],
          redoHistory: [],
          suggestions: initialSuggestions,
          auditSummary: initialAuditSummary,
          xp: 35,
          completedActions: ['Profile reset to defaults']
        }),

      addXp: (amount: number, actionName?: string) =>
        set((state) => {
          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + amount))
          const nextActions = actionName
            ? [`${actionName} (+${amount} XP)`, ...(state.completedActions || []).slice(0, 19)]
            : (state.completedActions || [])
          return { xp: nextXp, completedActions: nextActions }
        }),

      setXp: (xp: number) =>
        set(() => ({ xp: Math.min(100, Math.max(0, Math.round(xp))) })),

      resetXp: () =>
        set(() => ({ xp: 15, completedActions: ['Reset career progression to Lightweight (15 XP)'] })),

  set: (nextData) =>
    set((state) => ({
      history: [...state.history.slice(-25), state.data],
      redoHistory: [],
      data: nextData
    })),

  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state
      const previous = state.history[state.history.length - 1]
      return {
        data: previous,
        history: state.history.slice(0, -1),
        redoHistory: [...state.redoHistory.slice(-25), state.data]
      }
    }),

  redo: () =>
    set((state) => {
      if (state.redoHistory.length === 0) return state
      const next = state.redoHistory[state.redoHistory.length - 1]
      return {
        data: next,
        redoHistory: state.redoHistory.slice(0, -1),
        history: [...state.history.slice(-25), state.data]
      }
    }),

  setSuggestions: (suggestions) => set({ suggestions }),
  setAuditSummary: (auditSummary) => set({ auditSummary }),
  setIsAuditing: (isAuditing) => set({ isAuditing }),

  clearSuggestions: () => set({ suggestions: [], auditSummary: null }),

  dismissSuggestion: (id) =>
    set((state) => ({
      suggestions: state.suggestions.filter((s) => s.id !== id)
    })),

  applySuggestion: (id) => {
    let applied = false
    set((state) => {
      const sug = state.suggestions.find((s) => s.id === id)
      if (!sug || sug.applied) return state

      const { section, entityId, originalText, suggestedText, field } = sug
      const nextData: ResumeData = JSON.parse(JSON.stringify(state.data))

      // 1. Target Experience highlights
      if (section === 'experience') {
        const exp = nextData.experience.find((e) => e.id === entityId)
        if (exp) {
          const hIdx = exp.highlights.findIndex(
            (h) => h.includes(originalText) || originalText.includes(h)
          )
          if (hIdx !== -1) {
            exp.highlights[hIdx] = suggestedText
            applied = true
          } else if (field && (exp as any)[field]) {
            ;(exp as any)[field] = suggestedText
            applied = true
          }
        }

        // Fallback: search across all experiences
        if (!applied) {
          for (const item of nextData.experience) {
            const hIdx = item.highlights.findIndex(
              (h) => h.trim() === originalText.trim() || h.includes(originalText) || originalText.includes(h)
            )
            if (hIdx !== -1) {
              item.highlights[hIdx] = suggestedText
              applied = true
              break
            }
          }
        }
      }

      // 2. Target Basics (Summary, Headline, etc.)
      if (section === 'basics') {
        if (field && field in nextData.basics) {
          ;(nextData.basics as any)[field] = suggestedText
          applied = true
        } else if (nextData.basics.summary.includes(originalText)) {
          nextData.basics.summary = nextData.basics.summary.replace(originalText, suggestedText)
          applied = true
        } else if (originalText.includes(nextData.basics.summary) && nextData.basics.summary.length > 10) {
          nextData.basics.summary = suggestedText
          applied = true
        } else if (nextData.basics.headline.includes(originalText)) {
          nextData.basics.headline = suggestedText
          applied = true
        }
      }

      // 3. Target Education
      if (section === 'education') {
        const edu = nextData.education.find((e) => e.id === entityId)
        if (edu && field && (edu as any)[field]) {
          ;(edu as any)[field] = suggestedText
          applied = true
        }
      }

      // 4. Target Skills
      if (section === 'skills') {
        for (const s of nextData.skills) {
          const itemIdx = s.items.findIndex(
            (item) => item.trim() === originalText.trim() || originalText.includes(item)
          )
          if (itemIdx !== -1) {
            s.items[itemIdx] = suggestedText
            applied = true
            break
          }
        }
      }

      // 5. Fallback: search anywhere in summary or experience highlights
      if (!applied) {
        if (nextData.basics.summary.includes(originalText)) {
          nextData.basics.summary = nextData.basics.summary.replace(originalText, suggestedText)
          applied = true
        } else {
          for (const exp of nextData.experience) {
            const hIdx = exp.highlights.findIndex(
              (h) => h.trim() === originalText.trim() || h.includes(originalText) || originalText.includes(h)
            )
            if (hIdx !== -1) {
              exp.highlights[hIdx] = suggestedText
              applied = true
              break
            }
          }
        }
      }

      const nextSuggestions = state.suggestions.map((s) =>
        s.id === id ? { ...s, applied: true } : s
      )

      if (applied) {
        const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 15))
        const nextActions = [`Applied AI suggestion: ${sug.title} (+15 XP)`, ...(state.completedActions || []).slice(0, 19)]
        return {
          data: nextData,
          history: [...state.history.slice(-25), state.data],
          suggestions: nextSuggestions,
          xp: nextXp,
          completedActions: nextActions
        }
      }

      return { suggestions: nextSuggestions }
    })

    return applied
  }
  }),
  {
    name: RESUME_STORAGE_KEY,
    storage: createJSONStorage(() =>
      typeof window !== 'undefined'
        ? window.localStorage
        : {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {}
          }
    ),
    onRehydrateStorage: () => (state) => {
      if (state?.data?.basics?.headline === 'Staff Software Engineer') {
        state.resetToDefault()
      }
      state?.setHasHydrated(true)
    },
    partialize: (state) => ({
      data: state.data,
      suggestions: state.suggestions,
      auditSummary: state.auditSummary,
      xp: state.xp,
      completedActions: state.completedActions
    })
  }
)
)