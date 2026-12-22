export const RESUME_STORAGE_KEY = "resume_builder_user_state_v1";
export const RESUME_STORAGE_TTL_MS = 24 * 60 * 60 * 1000;
export const APP_VIEW_STORAGE_KEY = "resumeforge_active_view";

/**
 * Global Standard Printable Page Capacity & Content Height Budget (Letter format: 816px × 1056px)
 * Modifying TEMPLATE_PAGE_CAPACITY updates the content threshold and bottom clearance across all 12 templates simultaneously.
 */
export const TEMPLATE_PAGE_CAPACITY = 960;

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
  | "modern"
  | "imported";

export type ImportedLayoutType =
  | "single-column"
  | "two-column-left-sidebar"
  | "two-column-right-sidebar"
  | "top-banner-single-column"
  | "top-banner-two-column";

export type ImportedLayoutSection =
  | "contact"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "customSections";

export type ImportedLayoutSpec = {
  layoutType: ImportedLayoutType;
  sidebarWidthPct: number;
  sidebarSections: ImportedLayoutSection[];
  header: {
    alignment: "left" | "center" | "split";
    bannerBgColor?: string;
    bannerTextColor?: string;
    nameSizePx: number;
    nameUppercase?: boolean;
    showMonogram?: boolean;
    contactLayout: "inline-row" | "stacked";
  };
  typography: {
    fontFamily: "sans" | "serif" | "mono" | "humanist";
    baseFontSizePx: number;
  };
  colors: {
    pageBg: string;
    sidebarBg?: string;
    sidebarText?: string;
    primaryColor: string;
    textColor: string;
    mutedColor: string;
    dividerColor: string;
  };
  sectionHeadingStyle:
    | "underline"
    | "full-rule"
    | "shaded-bar"
    | "shaded-bar-top-border"
    | "left-accent"
    | "uppercase-plain";
  experienceDatePosition: "right-aligned" | "below-title";
  experienceHeaderLayout?:
    | "company-bold-position-italic"
    | "position-bold-company-italic"
    | "position-company-inline";
  skillsLayout?: "inline-comma" | "two-col-bullets" | "list";
  contactSeparator?: "dot" | "pipe" | "icons";
  sectionOrder?: string[];
};

export type ResumeData = {
  basics: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    summary: string;
    photoUrl?: string;
    website?: string;
    websiteLabel?: string;
    hidePhone?: boolean;
    hideLocation?: boolean;
    hideWebsite?: boolean;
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
    showPageNumbers?: boolean;
    footerText?: string;
    importedLayout?: ImportedLayoutSpec;
    importedHtml?: string;
    importedCss?: string;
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
  imported: { primary: "#1e293b", text: "#18181b" },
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
    color: "#2563EB",
    badgeBg: "bg-[#EFF6FF]",
    badgeText: "text-[#2563EB]",
    border: "border-[#BFDBFE]",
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
    color: "#16A34A",
    badgeBg: "bg-[#F0FDF4]",
    badgeText: "text-[#166534]",
    border: "border-[#BBF7D0]",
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
    color: "#18181B",
    badgeBg: "bg-[#F4F4F5]",
    badgeText: "text-[#18181B]",
    border: "border-[#E4E4E7]",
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
  fitScore?: number;
};

export type InterviewQuestion = {
  question: string;
  category: "technical" | "behavioral" | "situational" | "domain";
  whatTheyAreLookingFor: string;
};

export type InterviewPrepExportParams = {
  questions: InterviewQuestion[];
  targetRole?: string;
  companyName?: string;
  candidateName?: string;
};

export type JobTailorResult = {
  matchScoreBefore: number;
  matchScoreAfter: number;
  targetRole: string;
  tailoredHeadline?: string;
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

export const JOB_APPLICATIONS_STORAGE_KEY = "resumeforge_job_applications_v1";
export const OUTREACH_CONTACTS_STORAGE_KEY = "resumeforge_outreach_contacts_v1";

export type OutreachStatus =
  | "discovered"
  | "reviewed"
  | "ready"
  | "contacted"
  | "awaiting_response"
  | "replied"
  | "followup_needed"
  | "not_interested";

export const OUTREACH_STATUS_LABELS: Record<OutreachStatus, string> = {
  discovered: "Discovered",
  reviewed: "Reviewed",
  ready: "Ready to Contact",
  contacted: "Contacted",
  awaiting_response: "Awaiting Response",
  replied: "Replied",
  followup_needed: "Follow-up Needed",
  not_interested: "Not Interested",
};

export type EmailProvenance =
  | "public"
  | "provider_verified"
  | "pattern_inferred";

export const EMAIL_PROVENANCE_LABELS: Record<EmailProvenance, string> = {
  public: "Publicly Available",
  provider_verified: "Provider Verified",
  pattern_inferred: "Pattern Inferred (Unverified)",
};

export type PersonaCategory = "recruiter" | "hiring_manager" | "leadership";

export const PERSONA_CATEGORY_LABELS: Record<PersonaCategory, string> = {
  recruiter: "Recruiter / Talent Acquisition",
  hiring_manager: "Direct Hiring Manager",
  leadership: "Department Leadership",
};

export type HiringPersona = {
  id: string;
  category: PersonaCategory;
  categoryLabel: string;
  recommendedPriority: number;
  whyRelevant: string;
  suggestedTitles: string[];
  googleXrayQuery: string;
  linkedInSearchUrl: string;
  outreachStrategy: string;
};

export type HiringPersonaMatrixRequest = {
  companyName: string;
  targetRole: string;
  jobDescription?: string;
  department?: string;
  companySize?: "startup" | "midsize" | "enterprise";
};

export type HiringPersonaMatrixResponse = {
  companyName: string;
  targetRole: string;
  companySizeCategory: "startup" | "midsize" | "enterprise";
  resolvedDomain?: string;
  emailPatternSuggestion?: string;
  personas: HiringPersona[];
};

export type OutreachChannel =
  | "email"
  | "linkedin_note"
  | "linkedin_dm"
  | "followup_email";

export type OutreachMessageSet = {
  subjectLine?: string;
  emailBody: string;
  linkedInConnectionNote: string;
  linkedInDirectMessage: string;
  followUpEmail: string;
  keyTalkingPoints: string[];
};

export type OutreachGenerateRequest = {
  candidateResume: ResumeData;
  jobDescription: string;
  companyName: string;
  targetRole: string;
  contact: {
    fullName: string;
    currentTitle: string;
    personaCategory: PersonaCategory;
  };
};

export type OutreachContact = {
  id: string;
  jobApplicationId: string;
  fullName: string;
  currentTitle: string;
  company: string;
  personaCategory: PersonaCategory;
  linkedInUrl?: string;
  email?: string;
  emailProvenance: EmailProvenance;
  status: OutreachStatus;
  dateDiscovered: string;
  dateContacted?: string;
  lastInteractionDate?: string;
  followUpDate?: string;
  notes: string;
  savedMessages?: OutreachMessageSet;
};

export type JobApplication = {
  id: string;
  companyName: string;
  targetRole: string;
  jobDescription: string;
  companyDomain?: string;
  createdAt: string;
  updatedAt: string;
  tailorResult?: JobTailorResult;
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

export function sanitizeHighlights(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        return String(
          (item as any).text ||
            (item as any).bullet ||
            (item as any).content ||
            Object.values(item)[0] ||
            ''
        );
      }
      return String(item ?? '');
    });
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.includes('\n')) {
      return trimmed
        .split(/\r?\n/)
        .map((s) => s.trim().replace(/^[-•*]\s*/, ''));
    }
    return [trimmed.replace(/^[-•*]\s*/, '')];
  }
  if (val && typeof val === 'object') {
    return Object.values(val)
      .map((v) => (typeof v === 'string' ? v : String(v ?? '')));
  }
  return [];
}

/**
 * Normalizes skill categories and deduplicates skill items across all sections
 * so no skill is repeated between categories and empty groups are removed.
 */
export function sanitizeSkillCategories(
  rawSkills: unknown[],
): ResumeData['skills'] {
  const seenSkills = new Set<string>();
  const normalized: ResumeData['skills'] = [];

  for (let i = 0; i < rawSkills.length; i++) {
    const sk = rawSkills[i];
    const skObj =
      sk && typeof sk === 'object' ? (sk as Record<string, unknown>) : null;
    const category =
      typeof sk === 'string'
        ? 'Skills'
        : String(skObj?.category || `Category ${i + 1}`).trim();
    const rawItems: string[] =
      typeof sk === 'string'
        ? [sk]
        : Array.isArray(skObj?.items)
        ? skObj.items.map((item: unknown) =>
            typeof item === 'string' ? item : String(item || ''),
          )
        : typeof skObj?.items === 'string'
        ? skObj.items.split(/[,•\n]/).map((item: string) => item.trim())
        : [];

    const uniqueItems: string[] = [];
    for (const rawItem of rawItems) {
      const trimmed = rawItem.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seenSkills.has(key)) continue;
      seenSkills.add(key);
      uniqueItems.push(trimmed);
    }

    if (uniqueItems.length === 0) continue;

    normalized.push({
      category,
      items: uniqueItems,
      hidden: Boolean(skObj?.hidden),
    });
  }

  return normalized;
}

export function sanitizeResumeData(raw: any, fallback?: ResumeData): ResumeData {
  if (!raw || typeof raw !== 'object') {
    return (
      fallback || {
        basics: {
          fullName: '',
          headline: '',
          email: '',
          phone: '',
          location: '',
          summary: '',
          photoUrl: ''
        },
        experience: [],
        education: [],
        skills: [],
        customSections: [],
        meta: { templateId: 'cupertino' }
      }
    );
  }

  const basics = raw.basics || {};
  const rawExperience = Array.isArray(raw.experience)
    ? raw.experience
    : raw.experience && typeof raw.experience === 'object'
    ? Object.values(raw.experience)
    : [];

  const rawEducation = Array.isArray(raw.education)
    ? raw.education
    : raw.education && typeof raw.education === 'object'
    ? Object.values(raw.education)
    : [];

  const rawSkills = Array.isArray(raw.skills)
    ? raw.skills
    : raw.skills && typeof raw.skills === 'object'
    ? Object.values(raw.skills)
    : [];

  const rawCustom = Array.isArray(raw.customSections)
    ? raw.customSections
    : raw.customSections && typeof raw.customSections === 'object'
    ? Object.values(raw.customSections)
    : [];

  return {
    basics: {
      fullName: String(basics.fullName || fallback?.basics?.fullName || '').trim(),
      headline: String(basics.headline || fallback?.basics?.headline || '').trim(),
      email: String(basics.email || fallback?.basics?.email || '').trim(),
      phone: String(basics.phone || fallback?.basics?.phone || '').trim(),
      location: String(basics.location || fallback?.basics?.location || '').trim(),
      summary: String(basics.summary || fallback?.basics?.summary || '').trim(),
      photoUrl:
        typeof basics.photoUrl === 'string'
          ? basics.photoUrl
          : fallback?.basics?.photoUrl || '',
      website:
        typeof basics.website === 'string'
          ? basics.website.trim()
          : fallback?.basics?.website || undefined,
      websiteLabel:
        typeof basics.websiteLabel === 'string'
          ? basics.websiteLabel.trim()
          : fallback?.basics?.websiteLabel || undefined,
      hidePhone:
        typeof basics.hidePhone === 'boolean'
          ? basics.hidePhone
          : Boolean(fallback?.basics?.hidePhone),
      hideLocation:
        typeof basics.hideLocation === 'boolean'
          ? basics.hideLocation
          : Boolean(fallback?.basics?.hideLocation),
      hideWebsite:
        typeof basics.hideWebsite === 'boolean'
          ? basics.hideWebsite
          : Boolean(fallback?.basics?.hideWebsite)
    },
    experience: rawExperience.map((exp: any, i: number) => ({
      id: String(exp?.id || `exp-${i + 1}`),
      company: String(exp?.company || '').trim(),
      position: String(exp?.position || '').trim(),
      startDate: String(exp?.startDate || '').trim(),
      endDate: String(exp?.endDate || '').trim(),
      highlights: sanitizeHighlights(exp?.highlights),
      hidden: Boolean(exp?.hidden)
    })),
    education: rawEducation.map((edu: any, i: number) => ({
      id: String(edu?.id || `edu-${i + 1}`),
      institution: String(edu?.institution || '').trim(),
      degree: String(edu?.degree || '').trim(),
      endDate: String(edu?.endDate || '').trim(),
      hidden: Boolean(edu?.hidden)
    })),
    skills: sanitizeSkillCategories(rawSkills),
    customSections: rawCustom.map((sec: any, i: number) => ({
      id: String(sec?.id || `custom-${i + 1}`),
      title: String(sec?.title || `Section ${i + 1}`).trim(),
      items: Array.isArray(sec?.items)
        ? sec.items.map((item: any) => (typeof item === 'string' ? item : String(item || '')))
        : typeof sec?.items === 'string'
        ? sec.items.split(/\r?\n/).map((item: string) => item.trim())
        : [],
      hidden: Boolean(sec?.hidden)
    })),
    meta: {
      templateId: (raw.meta?.templateId || fallback?.meta?.templateId || 'cupertino') as TemplateId,
      sidebarColor: raw.meta?.sidebarColor || fallback?.meta?.sidebarColor,
      accentColor: raw.meta?.accentColor || fallback?.meta?.accentColor,
      primaryColor: raw.meta?.primaryColor || fallback?.meta?.primaryColor,
      textColor: raw.meta?.textColor || fallback?.meta?.textColor,
      hiddenSections: Array.isArray(raw.meta?.hiddenSections)
        ? raw.meta.hiddenSections
        : fallback?.meta?.hiddenSections || [],
      showPageNumbers:
        typeof raw.meta?.showPageNumbers === 'boolean'
          ? raw.meta.showPageNumbers
          : fallback?.meta?.showPageNumbers ?? false,
      footerText:
        typeof raw.meta?.footerText === 'string'
          ? raw.meta.footerText
          : fallback?.meta?.footerText ?? '',
      importedLayout: raw.meta?.importedLayout || fallback?.meta?.importedLayout,
      importedHtml:
        typeof raw.meta?.importedHtml === 'string'
          ? raw.meta.importedHtml
          : fallback?.meta?.importedHtml,
      importedCss:
        typeof raw.meta?.importedCss === 'string'
          ? raw.meta.importedCss
          : fallback?.meta?.importedCss,
    }
  };
}

export interface ToggleAllButtonProps {
  /** Whether all items in this section are currently collapsed */
  allCollapsed: boolean;
  /** Callback fired when the toggle button is clicked */
  onToggle: () => void;
  /** Optional noun for items in this section (e.g. "roles", "skills") */
  itemLabel?: string;
  /** Optional custom class name */
  className?: string;
}

export type CoverLetterTone = "executive" | "concise" | "technical";

export type CoverLetterData = {
  jobDescription: string;
  tone: CoverLetterTone;
  content: string;
  updatedAt?: string;
};

export type CoverLetterRequest = {
  resume: ResumeData;
  jobDescription?: string;
  tone: CoverLetterTone;
};

export const EMAIL_PROVIDER_STORAGE_KEY = "resumeforge_email_provider";

export type EmailProvider = "gmail" | "outlook" | "yahoo" | "default";

export type ApplicationEmailRequest = {
  resume: ResumeData;
  coverLetterContent?: string;
  jobDescription?: string;
  variation?: number;
  previousBody?: string;
};

export type ApplicationEmailResponse = {
  subject: string;
  body: string;
  missingInfo?: string[];
  suggestedRecipient?: string;
};

export type ApplicationEmailDraft = {
  recipient: string;
  subject: string;
  body: string;
  jobDescription?: string;
  missingInfo?: string[];
};

export const JOB_FIT_MIN_THRESHOLD = 30;

export type JobFitCheckResult = {
  fitScore: number;
  isGoodFit: boolean;
  summary: string;
  keyGaps: string[];
};

export const STUDIO_TOUR_STORAGE_KEY = "resumeforge_studio_tour_seen_v1";

export type AppTourPlacement = "top" | "bottom" | "left" | "right" | "center";

export type AppTourStep = {
  id: string;
  target: string;
  fallbackTarget?: string;
  title: string;
  description: string;
  placement?: AppTourPlacement;
  requiresTab?: "basics" | "review" | "import" | "coverLetter";
  requiresMobileTab?: "editor" | "preview";
};

