'use client'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { ResumeData, ResumeSuggestion, AuditSummary, RESUME_STORAGE_KEY } from './types'

type Store = {
  data: ResumeData
  history: ResumeData[]
  suggestions: ResumeSuggestion[]
  auditSummary: AuditSummary | null
  isAuditing: boolean
  hasHydrated: boolean
  xp: number
  completedActions: string[]
  setHasHydrated: (val: boolean) => void
  set: (d: ResumeData) => void
  undo: () => void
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
    headline: 'Staff Software Engineer',
    email: 'alex.morgan@example.com',
    phone: '(555) 234-5678',
    location: 'San Francisco, CA',
    summary:
      'Versatile systems architect with 8+ years experience scaling cloud infrastructure, distributed microservices, and high-throughput data pipelines.',
    photoUrl: ''
  },
  experience: [
    {
      id: 'exp-1',
      company: 'TechFlow Systems',
      position: 'Staff Engineer',
      startDate: '2021',
      endDate: 'Present',
      highlights: [
        'Architected real-time streaming platform processing 25M+ events daily with 99.99% availability.',
        'Led migration from monolithic architecture to serverless microservices, reducing AWS spend by 32%.',
        'Mentored 12 junior and mid-level engineers across 3 distributed engineering squads.'
      ]
    },
    {
      id: 'exp-2',
      company: 'DataScale Labs',
      position: 'Senior Software Engineer',
      startDate: '2018',
      endDate: '2021',
      highlights: [
        'Built low-latency caching layer with Redis and Go, cutting API response times from 180ms to 24ms.',
        'Implemented end-to-end CI/CD automation shortening release cycles from bi-weekly to multiple daily deploys.'
      ]
    }
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'University of California, Berkeley',
      degree: 'B.S. in Computer Science & Engineering',
      endDate: '2018'
    }
  ],
  skills: [
    { category: 'Languages', items: ['TypeScript', 'Go', 'Python', 'Rust', 'SQL'] },
    { category: 'Frameworks & Tools', items: ['Next.js', 'React', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis'] }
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
    'Strong use of metrics in key achievements such as AWS spend reduction and API latency drop.',
    'Clear, chronological progression from Senior to Staff Engineer.'
  ],
  topPriorities: [
    'Quantify leadership and mentorship impact across teams.',
    'Strengthen summary statement with executive business value.'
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
      'Incorporate explicit mention of cross-functional leadership and business value to appeal to executive recruiters.',
    originalText:
      'Versatile systems architect with 8+ years experience scaling cloud infrastructure, distributed microservices, and high-throughput data pipelines.',
    suggestedText:
      'Staff Software Engineer and Systems Architect with 8+ years of expertise scaling cloud infrastructure, distributed microservices, and high-throughput data pipelines. Proven track record of leading cross-functional teams, reducing operational costs, and delivering resilient systems.'
  },
  {
    id: 'sug-2',
    section: 'experience',
    entityId: 'exp-1',
    category: 'metric',
    title: 'Quantify mentoring and team impact',
    explanation:
      'Add the scale or success metric of the engineers mentored to demonstrate leadership effectiveness.',
    originalText: 'Mentored 12 junior and mid-level engineers across 3 distributed engineering squads.',
    suggestedText:
      'Mentored and upskilled 12 junior and mid-level engineers across 3 distributed squads, resulting in a 40% reduction in onboarding time and 2 promotions to senior roles.'
  },
  {
    id: 'sug-3',
    section: 'experience',
    entityId: 'exp-2',
    category: 'action-verb',
    title: 'Enhance CI/CD bullet with impact',
    explanation:
      'Strengthen the action verb and quantify the velocity increase of the CI/CD pipeline automation.',
    originalText:
      'Implemented end-to-end CI/CD automation shortening release cycles from bi-weekly to multiple daily deploys.',
    suggestedText:
      'Architected and implemented end-to-end CI/CD automation, accelerating release cycles from bi-weekly to 10+ daily deployments while decreasing deployment failure rates by 45%.'
  }
]

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      data: initialData,
      history: [],
      suggestions: initialSuggestions,
      auditSummary: initialAuditSummary,
      isAuditing: false,
      hasHydrated: false,
      xp: 35,
      completedActions: ['Profile initialized (+15 XP)', 'Preloaded Staff Engineer Experience (+20 XP)'],

      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      resetToDefault: () =>
        set({
          data: initialData,
          history: [],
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
      data: nextData
    })),

  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state
      const previous = state.history[state.history.length - 1]
      return {
        data: previous,
        history: state.history.slice(0, -1)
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