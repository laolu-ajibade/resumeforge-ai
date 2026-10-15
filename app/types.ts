export const RESUME_STORAGE_KEY = 'resume_builder_user_state_v1'

export type TemplateId =
  | 'timeline'
  | 'cupertino'
  | 'harvard'
  | 'sapphire'
  | 'monogram'
  | 'split'
  | 'gold'
  | 'emerald'
  | 'connected'
  | 'nordic'
  | 'banner'
  | 'modern'

export type ResumeData = {
  basics: {
    fullName: string
    headline: string
    email: string
    phone: string
    location: string
    summary: string
    photoUrl?: string
  }
  experience: {
    id: string
    company: string
    position: string
    startDate: string
    endDate: string
    highlights: string[]
  }[]
  education: {
    id: string
    institution: string
    degree: string
    endDate: string
  }[]
  skills: {
    category: string
    items: string[]
  }[]
  customSections?: {
    id?: string
    title: string
    items: string[]
  }[]
  meta: {
    templateId: TemplateId
    sidebarColor?: string
    accentColor?: string
  }
}

export type ResumeSuggestion = {
  id: string
  section: 'basics' | 'experience' | 'education' | 'skills'
  entityId?: string // e.g. 'exp-1', 'edu-1'
  field?: string // e.g. 'summary', 'headline', 'highlights'
  category: 'metric' | 'action-verb' | 'clarity' | 'conciseness' | 'ats'
  title: string
  explanation: string
  originalText: string
  suggestedText: string
  applied?: boolean
  dismissed?: boolean
}

export type ResumeRoast = {
  headline: string
  verdict: string
  critique: string
  punchline: string
  isSolid: boolean
}

export type AuditSummary = {
  overallScore: number
  metricScore: number
  clarityScore: number
  atsScore: number
  keyStrengths: string[]
  topPriorities: string[]
  roast?: ResumeRoast
}

export type ReviewResponse = {
  audit: AuditSummary
  suggestions: ResumeSuggestion[]
}

export type UserRank = 'Lightweight' | 'Middleweight' | 'Heavyweight'

export type RankInfo = {
  rank: UserRank
  label: string
  minPercent: number
  maxPercent: number
  color: string
  badgeBg: string
  badgeText: string
  border: string
  icon: string
  description: string
  nextRank?: UserRank
}

export const RANK_CONFIGS: Record<UserRank, RankInfo> = {
  Lightweight: {
    rank: 'Lightweight',
    label: 'Lightweight',
    minPercent: 0,
    maxPercent: 30,
    color: '#b45309',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-900',
    border: 'border-amber-300',
    icon: '🏋️‍♂️',
    description: 'Foundation phase: Building core career reps & structural basics',
    nextRank: 'Middleweight'
  },
  Middleweight: {
    rank: 'Middleweight',
    label: 'Middleweight',
    minPercent: 31,
    maxPercent: 70,
    color: '#d97706',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-950',
    border: 'border-orange-300',
    icon: '🥊',
    description: 'Impact phase: Packing quantifiable metrics & high-powered verbs',
    nextRank: 'Heavyweight'
  },
  Heavyweight: {
    rank: 'Heavyweight',
    label: 'Heavyweight',
    minPercent: 71,
    maxPercent: 100,
    color: '#059669',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-950',
    border: 'border-emerald-300',
    icon: '⚡',
    description: 'Executive elite: top-tier industry authority & undeniable market power'
  }
}

export function calculateRank(progressPercent: number): UserRank {
  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)))
  if (clamped <= 30) return 'Lightweight'
  if (clamped <= 70) return 'Middleweight'
  return 'Heavyweight'
}

export type ReviewPersona = 'roast' | 'boast'

export type PersonaReviewResponse = {
  persona: ReviewPersona
  headline: string
  critique: string
  punchline: string
  improvedBullet: string
  metricsAdded: boolean
  gainScore: number
  personaTag: string
}

export type SkillTranslationResult = {
  original: string
  translated: string
  metricsAdded: boolean
  actionVerb: string
  businessImpact: string
  suggestedSkills: string[]
}

export interface ISpeechRecognitionEvent extends Event {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string
      }
      isFinal?: boolean
      length: number
    }
    length: number
  }
}

export interface ISpeechRecognitionErrorEvent extends Event {
  error: string
  message?: string
}

export interface ISpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null
  onresult: ((event: ISpeechRecognitionEvent) => void) | null
}

declare global {
  interface Window {
    SpeechRecognition?: {
      new (): ISpeechRecognition
    }
    webkitSpeechRecognition?: {
      new (): ISpeechRecognition
    }
  }
}