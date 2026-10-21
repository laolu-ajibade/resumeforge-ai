export const RESUME_STORAGE_KEY = "resume_builder_user_state_v1";
export const APP_VIEW_STORAGE_KEY = "resumeforge_active_view";

export type AppView = "welcome" | "editor" | "templates";

export type TemplateId =
  | "timeline"
  | "cupertino"
  | "harvard"
  | "sapphire"
  | "monogram"
  | "split"
  | "gold"
  | "emerald"
  | "connected"
  | "nordic"
  | "banner"
  | "modern";

export type ResumeData = {
  basics: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    summary: string;
    photoUrl?: string;
  };
  experience: {
    id: string;
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    highlights: string[];
    hidden?: boolean;
  }[];
  education: {
    id: string;
    institution: string;
    degree: string;
    endDate: string;
    hidden?: boolean;
  }[];
  skills: {
    category: string;
    items: string[];
    hidden?: boolean;
  }[];
  customSections?: {
    id?: string;
    title: string;
    items: string[];
    hidden?: boolean;
  }[];
  meta: {
    templateId: TemplateId;
    sidebarColor?: string;
    accentColor?: string;
    primaryColor?: string;
    textColor?: string;
    hiddenSections?: ("experience" | "education" | "skills" | string)[];
  };
};

export const TEMPLATE_DEFAULT_COLORS: Record<
  TemplateId,
  { primary: string; text: string }
> = {
  timeline: { primary: "#384950", text: "#1e293b" },
  sapphire: { primary: "#0284c7", text: "#18181b" },
  monogram: { primary: "#1e293b", text: "#1e293b" },
  split: { primary: "#18181b", text: "#18181b" },
  connected: { primary: "#0284c7", text: "#18181b" },
  nordic: { primary: "#27272a", text: "#18181b" },
  cupertino: { primary: "#2563eb", text: "#1d1d1f" },
  harvard: { primary: "#000000", text: "#000000" },
  gold: { primary: "#b45309", text: "#18181b" },
  emerald: { primary: "#065f46", text: "#18181b" },
  banner: { primary: "#1e293b", text: "#1e293b" },
  modern: { primary: "#1e293b", text: "#1e293b" },
};

export type ResumeSuggestion = {
  id: string;
  section: "basics" | "experience" | "education" | "skills";
  entityId?: string; // e.g. 'exp-1', 'edu-1'
  field?: string; // e.g. 'summary', 'headline', 'highlights'
  category: "metric" | "action-verb" | "clarity" | "conciseness" | "ats";
  title: string;
  explanation: string;
  originalText: string;
  suggestedText: string;
  applied?: boolean;
  dismissed?: boolean;
};

export type ResumeRoast = {
  headline: string;
  verdict: string;
  critique: string;
  punchline: string;
  isSolid: boolean;
};

export type AuditSummary = {
  overallScore: number;
  metricScore: number;
  clarityScore: number;
  atsScore: number;
  keyStrengths: string[];
  topPriorities: string[];
  benchmarkLabel?: string;
  roast?: ResumeRoast;
};

export type ReviewResponse = {
  audit: AuditSummary;
  suggestions: ResumeSuggestion[];
};

export type UserRank = "Lightweight" | "Middleweight" | "Heavyweight";

export type RankInfo = {
  rank: UserRank;
  label: string;
  minPercent: number;
  maxPercent: number;
  color: string;
  badgeBg: string;
  badgeText: string;
  border: string;
  icon: string;
  description: string;
  nextRank?: UserRank;
};

export const RANK_CONFIGS: Record<UserRank, RankInfo> = {
  Lightweight: {
    rank: "Lightweight",
    label: "Lightweight",
    minPercent: 0,
    maxPercent: 30,
    color: "#2855D9",
    badgeBg: "bg-[#E8EEFF]",
    badgeText: "text-[#2448B8]",
    border: "border-[#B9C9FF]",
    icon: "🏋️‍♂️",
    description:
      "Foundation phase: Building core career reps & structural basics",
    nextRank: "Middleweight",
  },
  Middleweight: {
    rank: "Middleweight",
    label: "Middleweight",
    minPercent: 31,
    maxPercent: 70,
    color: "#0D9488",
    badgeBg: "bg-[#DDF5F1]",
    badgeText: "text-[#115E59]",
    border: "border-[#99E0D6]",
    icon: "🥊",
    description:
      "Impact phase: Packing quantifiable metrics & high-powered verbs",
    nextRank: "Heavyweight",
  },
  Heavyweight: {
    rank: "Heavyweight",
    label: "Heavyweight",
    minPercent: 71,
    maxPercent: 100,
    color: "#152747",
    badgeBg: "bg-[#E8EEF6]",
    badgeText: "text-[#152747]",
    border: "border-[#C8D3E1]",
    icon: "⚡",
    description:
      "Executive elite: top tier industry authority & undeniable market power",
  },
};

export function calculateRank(progressPercent: number): UserRank {
  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
  if (clamped <= 30) return "Lightweight";
  if (clamped <= 70) return "Middleweight";
  return "Heavyweight";
}

export type ReviewPersona = "roast" | "boast";

export type PersonaReviewResponse = {
  persona: ReviewPersona;
  headline: string;
  critique: string;
  punchline: string;
  improvedBullet: string;
  metricsAdded: boolean;
  gainScore: number;
  personaTag: string;
};

export type SkillTranslationResult = {
  original: string;
  translated: string;
  metricsAdded: boolean;
  actionVerb: string;
  businessImpact: string;
  suggestedSkills: string[];
};

export type TailoredBulletDiff = {
  id: string;
  company: string;
  position: string;
  original: string;
  suggested: string;
  rationale: string;
  applied?: boolean;
};

export type JobTailorRequest = {
  resume: ResumeData;
  jobDescription: string;
  targetRole?: string;
  companyName?: string;
};

export type InterviewQuestion = {
  question: string;
  category: "technical" | "behavioral" | "situational" | "domain";
  whatTheyAreLookingFor: string;
};

export type JobTailorResult = {
  matchScoreBefore: number;
  matchScoreAfter: number;
  targetRole: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  tailoredSummary: string;
  tailoredBullets: TailoredBulletDiff[];
  suggestedSkillsToAdd: string[];
  strategicAdvice: string;
  isUpToPar?: boolean;
  upToParReasoning?: string;
  likelyInterviewQuestions?: InterviewQuestion[];
};

export const FEEDBACK_STORAGE_KEY = "resumeforge_feedback_submitted_v1";
export const FEEDBACK_SHAKE_SHOWN_KEY = "resumeforge_feedback_shaken_v1";
export const FEEDBACK_TIMER_SHAKE_SHOWN_KEY = "resumeforge_feedback_timer_shaken_v1";
export const FEEDBACK_UPDATE_COUNT_KEY = "resumeforge_feedback_update_count_v1";
export const FEEDBACK_POSITION_Y_KEY = "resumeforge_feedback_position_y_v1";

export type FeedbackRating = 1 | 2 | 3 | 4 | 5;

export type FeedbackSubmission = {
  rating: FeedbackRating;
  comment: string;
  path?: string;
  createdAt?: string;
};

export interface ISpeechRecognitionEvent extends Event {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal?: boolean;
      length: number;
    };
    length: number;
  };
}

export interface ISpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

export interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: {
      new (): ISpeechRecognition;
    };
    webkitSpeechRecognition?: {
      new (): ISpeechRecognition;
    };
  }
}
