"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  ResumeData,
  TemplateId,
  ResumeSuggestion,
  AuditSummary,
  JobTailorResult,
  JobApplication,
  OutreachContact,
  OutreachStatus,
  CoverLetterData,
  ApplicationEmailDraft,
  RESUME_STORAGE_KEY,
  RESUME_STORAGE_TTL_MS,
  sanitizeResumeData,
} from "./types";

type Store = {
  data: ResumeData;
  history: ResumeData[];
  redoHistory: ResumeData[];
  suggestions: ResumeSuggestion[];
  auditSummary: AuditSummary | null;
  isAuditing: boolean;
  hasHydrated: boolean;
  xp: number;
  completedActions: string[];
  jobApplications: JobApplication[];
  outreachContacts: OutreachContact[];
  activeJobApplicationId: string | null;
  hasUserSelectedTemplate: boolean;
  hasCompletedStudioTour: boolean;
  setHasCompletedStudioTour: (completed: boolean) => void;
  selectTemplate: (
    templateId: TemplateId,
    colors?: {
      primaryColor?: string;
      textColor?: string;
      sidebarColor?: string;
      accentColor?: string;
    },
  ) => void;
  coverLetter: CoverLetterData;
  setCoverLetter: (updates: Partial<CoverLetterData>) => void;
  emailDraft: ApplicationEmailDraft;
  setEmailDraft: (updates: Partial<ApplicationEmailDraft>) => void;
  setHasHydrated: (val: boolean) => void;
  set: (d: ResumeData) => void;
  loadNewResume: (newResume: Partial<ResumeData>) => void;
  undo: () => void;
  redo: () => void;
  setSuggestions: (suggestions: ResumeSuggestion[]) => void;
  setAuditSummary: (summary: AuditSummary | null) => void;
  setIsAuditing: (isAuditing: boolean) => void;
  applySuggestion: (id: string) => boolean;
  applyAllSuggestions: () => number;
  dismissSuggestion: (id: string) => void;
  clearSuggestions: () => void;
  resetToDefault: () => void;
  addXp: (amount: number, actionName?: string) => void;
  setXp: (xp: number) => void;
  resetXp: () => void;
  applyTailoredHeadline: (headline: string) => void;
  applyTailoredSummary: (summary: string) => void;
  applyTailoredBullet: (
    expId: string,
    originalText: string,
    suggestedText: string,
  ) => boolean;
  applyTailoredSkills: (skills: string[]) => number;
  applyAllTailored: (result: JobTailorResult) => void;
  saveJobApplication: (
    app: Omit<JobApplication, "id" | "createdAt" | "updatedAt">,
  ) => string;
  updateJobApplication: (id: string, updates: Partial<JobApplication>) => void;
  deleteJobApplication: (id: string) => void;
  setActiveJobApplicationId: (id: string | null) => void;
  addOutreachContact: (
    contact: Omit<OutreachContact, "id" | "dateDiscovered">,
  ) => string;
  updateOutreachContact: (
    id: string,
    updates: Partial<OutreachContact>,
  ) => void;
  deleteOutreachContact: (id: string) => void;
  updateOutreachStatus: (id: string, status: OutreachStatus) => void;
};

function applySingleSuggestion(
  nextData: ResumeData,
  sug: ResumeSuggestion,
): boolean {
  let applied = false;
  const { section, entityId, originalText, suggestedText, field } = sug;

  // 1. Target Experience highlights
  if (section === "experience") {
    const exp = nextData.experience.find(e => e.id === entityId);
    if (exp) {
      if (!Array.isArray(exp.highlights)) exp.highlights = [];
      const hIdx = exp.highlights.findIndex(
        h => h.includes(originalText) || originalText.includes(h),
      );
      if (hIdx !== -1) {
        exp.highlights[hIdx] = suggestedText;
        applied = true;
      } else if (
        field &&
        field !== "startDate" &&
        field !== "endDate" &&
        (exp as any)[field]
      ) {
        (exp as any)[field] = suggestedText;
        applied = true;
      }
    }

    // Fallback: search across all experiences
    if (!applied) {
      for (const item of nextData.experience) {
        if (!Array.isArray(item.highlights)) item.highlights = [];
        const hIdx = item.highlights.findIndex(
          h =>
            h.trim() === originalText.trim() ||
            h.includes(originalText) ||
            originalText.includes(h),
        );
        if (hIdx !== -1) {
          item.highlights[hIdx] = suggestedText;
          applied = true;
          break;
        }
      }
    }
  }

  // 2. Target Basics (Summary, Headline, etc.)
  if (section === "basics") {
    if (field && field in nextData.basics) {
      (nextData.basics as any)[field] = suggestedText;
      applied = true;
    } else if (nextData.basics.summary.includes(originalText)) {
      nextData.basics.summary = nextData.basics.summary.replace(
        originalText,
        suggestedText,
      );
      applied = true;
    } else if (
      originalText.includes(nextData.basics.summary) &&
      nextData.basics.summary.length > 10
    ) {
      nextData.basics.summary = suggestedText;
      applied = true;
    } else if (nextData.basics.headline.includes(originalText)) {
      nextData.basics.headline = suggestedText;
      applied = true;
    }
  }

  // 3. Target Education
  if (section === "education") {
    const edu = nextData.education.find(e => e.id === entityId);
    if (edu && field && field !== "endDate" && (edu as any)[field]) {
      (edu as any)[field] = suggestedText;
      applied = true;
    }
  }

  // 4. Target Skills
  if (section === "skills") {
    for (const s of nextData.skills) {
      const itemIdx = s.items.findIndex(
        item =>
          item.trim() === originalText.trim() || originalText.includes(item),
      );
      if (itemIdx !== -1) {
        s.items[itemIdx] = suggestedText;
        applied = true;
        break;
      }
    }
  }

  // 5. Fallback: search anywhere in summary or experience highlights
  if (!applied) {
    if (nextData.basics.summary.includes(originalText)) {
      nextData.basics.summary = nextData.basics.summary.replace(
        originalText,
        suggestedText,
      );
      applied = true;
    } else {
      for (const exp of nextData.experience) {
        if (!Array.isArray(exp.highlights)) exp.highlights = [];
        const hIdx = exp.highlights.findIndex(
          h =>
            h.trim() === originalText.trim() ||
            h.includes(originalText) ||
            originalText.includes(h),
        );
        if (hIdx !== -1) {
          exp.highlights[hIdx] = suggestedText;
          applied = true;
          break;
        }
      }
    }
  }

  return applied;
}

const SKILL_DOMAIN_RULES: {
  skillPattern: RegExp;
  categoryPattern: RegExp;
  fallbackCategory: string;
}[] = [
  {
    skillPattern:
      /(patient care|clinical|nursing|hipaa|emr|ehr|triage|care plan|medication|phlebotomy|rehabilitation|diagnosis|therap|medical|healthcare|safeguarding|vital signs|infection control|cpr|bls|acls)/i,
    categoryPattern: /clinical|healthcare|medical|care|nursing|patient/i,
    fallbackCategory: "Clinical & Care Skills",
  },
  {
    skillPattern:
      /(accounting|gaap|ifrs|financial modeling|forecasting|budgeting|p&l|reconciliation|tax|audit|payroll|quickbooks|sap|erp|valuation|underwriting|treasury|bookkeeping|accounts payable|accounts receivable|billing|invoicing)/i,
    categoryPattern: /financ|account|audit|budget|tax|commercial/i,
    fallbackCategory: "Finance & Accounting",
  },
  {
    skillPattern:
      /(sales|crm|salesforce|hubspot|lead generation|negotiation|account management|cold calling|b2b|b2c|seo|sem|content marketing|copywriting|social media|campaign|brand|market research|conversion|revenue|quota|merchandising)/i,
    categoryPattern:
      /sales|marketing|growth|business development|commercial|client/i,
    fallbackCategory: "Sales & Marketing",
  },
  {
    skillPattern:
      /(supply chain|logistics|procurement|inventory|warehouse|lean|six sigma|vendor|fulfillment|fleet|dispatch|distribution|manufacturing|quality assurance|iso|scheduling|resource planning|operations|sla)/i,
    categoryPattern:
      /operation|supply chain|logistic|procurement|manufactur|quality/i,
    fallbackCategory: "Operations & Logistics",
  },
  {
    skillPattern:
      /(recruit|talent acquisition|onboarding|hris|workday|employee relations|performance management|compensation|benefits|training|curriculum|coaching|facilitation|instructional|teaching|classroom|mentoring)/i,
    categoryPattern:
      /hr|human resource|people|talent|training|education|teaching/i,
    fallbackCategory: "People & Training",
  },
  {
    skillPattern:
      /(legal|contract|compliance|regulatory|gdpr|governance|policy|litigation|due diligence|risk assessment|kyc|aml|licensing|arbitration)/i,
    categoryPattern: /legal|compliance|governance|risk|regulatory|policy/i,
    fallbackCategory: "Legal & Compliance",
  },
  {
    skillPattern:
      /^(javascript|typescript|python|java|php|c\+\+|c#|ruby|golang|go|rust|swift|kotlin|sql|html|css|sass|scala|r|dart|shell|bash|perl|english|spanish|french|german|mandarin|arabic|portuguese)$/i,
    categoryPattern: /language|programming|coding/i,
    fallbackCategory: "Languages",
  },
  {
    skillPattern:
      /(framework|library|react|next\.js|vue|angular|laravel|django|flask|fastapi|express|node\.js|spring|rails|svelte|tailwind|redux|graphql|rest|api)/i,
    categoryPattern: /framework|librar|technolog|frontend|backend|stack/i,
    fallbackCategory: "Frameworks & Libraries",
  },
  {
    skillPattern:
      /(database|sql|nosql|mysql|postgresql|postgres|mongodb|redis|elasticsearch|sqlite|dynamodb|oracle|cassandra|firebase|supabase|snowflake|bigquery)/i,
    categoryPattern: /database|data\s*store|data\b/i,
    fallbackCategory: "Databases & Data",
  },
  {
    skillPattern:
      /(cloud|devops|docker|kubernetes|ci\/cd|pipeline|terraform|jenkins|git|aws|gcp|azure|ansible|linux|helm|monitoring|observability|prometheus|grafana|datadog)/i,
    categoryPattern: /cloud|devops|infra|tool|platform/i,
    fallbackCategory: "Cloud & DevOps",
  },
  {
    skillPattern:
      /(design|figma|ui|ux|wireframe|prototyp|product|user research|accessibility|wcag|adobe|photoshop|illustrator|indesign)/i,
    categoryPattern: /design|ux|ui|product|creative/i,
    fallbackCategory: "Design & Product",
  },
  {
    skillPattern:
      /(agile|scrum|kanban|leadership|management|strategy|stakeholder|cross-functional|kpi|program|project|change management)/i,
    categoryPattern:
      /competenc|leadership|management|methodolog|practice|strategy|operation/i,
    fallbackCategory: "Core Competencies",
  },
];

function insertSkillIntoBestCategory(
  skills: { category: string; items: string[] }[],
  skillToAdd: string,
): void {
  const trimmed = skillToAdd.trim();
  if (!trimmed) return;

  const lower = trimmed.toLowerCase();
  const alreadyExists = skills.some(c =>
    c.items.some(item => item.trim().toLowerCase() === lower),
  );
  if (alreadyExists) return;

  // 1. Direct domain match against candidate's existing categories
  const matchedRule = SKILL_DOMAIN_RULES.find(rule =>
    rule.skillPattern.test(lower),
  );
  let targetCat = matchedRule
    ? skills.findIndex(c => matchedRule.categoryPattern.test(c.category))
    : -1;

  // 2. Fallback only to a broad, relevant non-catch-all category (never "Other"/"Others")
  if (targetCat === -1) {
    targetCat = skills.findIndex(
      c =>
        !/other|language|programming|coding|database/i.test(c.category) &&
        /core competenc|technical skill|expertise|skills/i.test(c.category),
    );
  }

  // 3. Append to matched relevant category, or create a specific meaningful category
  if (targetCat !== -1) {
    skills[targetCat].items.push(trimmed);
  } else {
    const newCategory = matchedRule
      ? matchedRule.fallbackCategory
      : "Core Competencies";
    skills.push({ category: newCategory, items: [trimmed] });
  }
}

const initialData: ResumeData = {
  basics: {
    fullName: "Alex Morgan",
    headline: "Senior Operations & Program Director",
    email: "alex.morgan@example.com",
    phone: "(555) 234-5678",
    location: "San Francisco, CA",
    summary:
      "Strategic operations and program leader with 8+ years of experience directing cross-functional initiatives, streamlining enterprise workflows, and delivering multi-million-dollar operational efficiencies.",
    photoUrl: "",
    website: "https://alexmorgan.dev",
    websiteLabel: "Website",
  },
  experience: [
    {
      id: "exp-1",
      company: "Apex Global Solutions",
      position: "Director of Operations",
      startDate: "2021",
      endDate: "Present",
      highlights: [
        "Redesigned workflow across 6 departments, cutting cycle times by 34% and saving $1.2M in annual operating expenses.",
        "Led cross-functional project management team delivering 28 client enterprise programs with a 98% on-time milestone completion rate.",
        "Mentored and upskilled 14 project managers and team leads across 3 distributed regional offices, boosting retention by 25%.",
      ],
    },
    {
      id: "exp-2",
      company: "Vanguard Strategy Group",
      position: "Senior Program Manager",
      startDate: "2018",
      endDate: "2021",
      highlights: [
        "Overhauled client onboarding pipeline, cutting onboarding cycle time from 45 days to 18 days and raising customer satisfaction (CSAT) to 96%.",
        "Led vendor negotiations across 18 enterprise partners, reducing procurement overhead by 28% while improving service level agreements.",
      ],
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "University of California, Berkeley",
      degree: "B.S. in Business Administration & Management",
      endDate: "2018",
    },
  ],
  skills: [
    {
      category: "Operations & Strategy",
      items: [
        "Cross-Functional Leadership",
        "Process Optimization",
        "Program Management",
        "Budgeting & P&L",
        "Vendor Negotiation",
      ],
    },
    {
      category: "Core Competencies",
      items: [
        "Operational Strategy",
        "Client Success & Retention",
        "Change Management",
        "KPI Dashboards",
        "Risk Assessment",
      ],
    },
  ],
  customSections: [],
  meta: {
    templateId: "cupertino",
    showPageNumbers: false,
    footerText: "",
  },
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      data: initialData,
      history: [],
      redoHistory: [],
      suggestions: [],
      auditSummary: null,
      isAuditing: false,
      hasHydrated: false,
      xp: 35,
      completedActions: [
        "Profile initialized (+15 XP)",
        "Preloaded Director Experience (+20 XP)",
      ],
      jobApplications: [],
      outreachContacts: [],
      activeJobApplicationId: null,
      hasUserSelectedTemplate: false,
      hasCompletedStudioTour: false,
      setHasCompletedStudioTour: completed =>
        set({ hasCompletedStudioTour: completed }),
      coverLetter: {
        jobDescription: "",
        tone: "executive",
        content: "",
      },
      setCoverLetter: updates =>
        set(state => ({
          coverLetter: {
            ...state.coverLetter,
            ...updates,
          },
        })),
      emailDraft: {
        recipient: "",
        subject: "",
        body: "",
      },
      setEmailDraft: updates =>
        set(state => ({
          emailDraft: {
            ...state.emailDraft,
            ...updates,
          },
        })),

      setHasHydrated: hasHydrated => set({ hasHydrated }),
      resetToDefault: () =>
        set({
          data: initialData,
          history: [],
          redoHistory: [],
          suggestions: [],
          auditSummary: null,
          hasUserSelectedTemplate: false,
      hasCompletedStudioTour: false,
      setHasCompletedStudioTour: completed =>
        set({ hasCompletedStudioTour: completed }),
          xp: 35,
          completedActions: ["Profile reset to defaults"],
          jobApplications: [],
          outreachContacts: [],
          activeJobApplicationId: null,
          coverLetter: {
            jobDescription: "",
            tone: "executive",
            content: "",
          },
          emailDraft: {
            recipient: "",
            subject: "",
            body: "",
            jobDescription: undefined,
            missingInfo: [],
          },
        }),

      addXp: (amount: number, actionName?: string) =>
        set(state => {
          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + amount));
          const nextActions = actionName
            ? [
                `${actionName} (+${amount} XP)`,
                ...(state.completedActions || []).slice(0, 19),
              ]
            : state.completedActions || [];
          return { xp: nextXp, completedActions: nextActions };
        }),

      setXp: (xp: number) =>
        set(() => ({ xp: Math.min(100, Math.max(0, Math.round(xp))) })),

      resetXp: () =>
        set(() => ({
          xp: 15,
          completedActions: ["Reset career progression to Lightweight (15 XP)"],
        })),

      set: nextData =>
        set(state => {
          const sanitized = sanitizeResumeData(nextData, state.data);
          const metaCustomized =
            sanitized.meta.templateId !== state.data.meta.templateId ||
            sanitized.meta.primaryColor !== state.data.meta.primaryColor ||
            sanitized.meta.accentColor !== state.data.meta.accentColor ||
            sanitized.meta.sidebarColor !== state.data.meta.sidebarColor ||
            sanitized.meta.textColor !== state.data.meta.textColor;
          return {
            history: [...state.history.slice(-25), state.data],
            redoHistory: [],
            data: sanitized,
            hasUserSelectedTemplate:
              state.hasUserSelectedTemplate || metaCustomized,
          };
        }),

      selectTemplate: (templateId, colors) =>
        set(state => ({
          history: [...state.history.slice(-25), state.data],
          redoHistory: [],
          data: {
            ...state.data,
            meta: {
              ...state.data.meta,
              templateId,
              ...(colors?.primaryColor !== undefined
                ? { primaryColor: colors.primaryColor }
                : {}),
              ...(colors?.textColor !== undefined
                ? { textColor: colors.textColor }
                : {}),
              ...(colors?.sidebarColor !== undefined
                ? { sidebarColor: colors.sidebarColor }
                : {}),
              ...(colors?.accentColor !== undefined
                ? { accentColor: colors.accentColor }
                : {}),
            },
          },
          hasUserSelectedTemplate: true,
        })),

      loadNewResume: newResume =>
        set(() => {
          const cleanResume = sanitizeResumeData(newResume);
          if (!cleanResume.basics.fullName?.trim()) {
            cleanResume.basics.fullName = "Candidate";
          }

          return {
            data: cleanResume,
            hasUserSelectedTemplate: false,
      hasCompletedStudioTour: false,
      setHasCompletedStudioTour: completed =>
        set({ hasCompletedStudioTour: completed }),
            history: [],
            redoHistory: [],
            suggestions: [],
            auditSummary: null,
            isAuditing: false,
            jobApplications: [],
            outreachContacts: [],
            activeJobApplicationId: null,
            xp: 25,
            completedActions: ["New resume imported (+25 XP)"],
          };
        }),

      undo: () =>
        set(state => {
          if (state.history.length === 0) return state;
          const previous = state.history[state.history.length - 1];
          return {
            data: sanitizeResumeData(previous, state.data),
            history: state.history.slice(0, -1),
            redoHistory: [...state.redoHistory.slice(-25), state.data],
          };
        }),

      redo: () =>
        set(state => {
          if (state.redoHistory.length === 0) return state;
          const next = state.redoHistory[state.redoHistory.length - 1];
          return {
            data: sanitizeResumeData(next, state.data),
            redoHistory: state.redoHistory.slice(0, -1),
            history: [...state.history.slice(-25), state.data],
          };
        }),

      setSuggestions: suggestions => set({ suggestions }),
      setAuditSummary: auditSummary => set({ auditSummary }),
      setIsAuditing: isAuditing => set({ isAuditing }),

      clearSuggestions: () => set({ suggestions: [], auditSummary: null }),

      dismissSuggestion: id =>
        set(state => ({
          suggestions: state.suggestions.filter(s => s.id !== id),
        })),

      applySuggestion: id => {
        let applied = false;
        set(state => {
          const sug = state.suggestions.find(s => s.id === id);
          if (!sug || sug.applied) return state;

          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          applied = applySingleSuggestion(nextData, sug);

          const nextSuggestions = state.suggestions.map(s =>
            s.id === id ? { ...s, applied: true } : s,
          );

          if (applied) {
            const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 15));
            const nextActions = [
              `Applied AI suggestion: ${sug.title} (+15 XP)`,
              ...(state.completedActions || []).slice(0, 19),
            ];
            return {
              data: nextData,
              history: [...state.history.slice(-25), state.data],
              redoHistory: [],
              suggestions: nextSuggestions,
              xp: nextXp,
              completedActions: nextActions,
            };
          }

          return { suggestions: nextSuggestions };
        });

        return applied;
      },

      applyAllSuggestions: () => {
        let appliedCount = 0;
        set(state => {
          const unapplied = state.suggestions.filter(
            s => !s.applied && !s.dismissed,
          );
          if (unapplied.length === 0) return state;

          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          const appliedIds = new Set<string>();

          for (const sug of unapplied) {
            const ok = applySingleSuggestion(nextData, sug);
            if (ok) {
              appliedIds.add(sug.id);
              appliedCount++;
            }
          }

          const nextSuggestions = state.suggestions.map(s =>
            appliedIds.has(s.id) ? { ...s, applied: true } : s,
          );

          if (appliedCount > 0) {
            const xpGained = Math.min(35, appliedCount * 10);
            const nextXp = Math.min(
              100,
              Math.max(0, (state.xp || 0) + xpGained),
            );
            const nextActions = [
              `Quick Polish: applied ${appliedCount} AI recommendation${appliedCount > 1 ? "s" : ""} (+${xpGained} XP)`,
              ...(state.completedActions || []).slice(0, 19),
            ];
            return {
              data: nextData,
              history: [...state.history.slice(-25), state.data],
              redoHistory: [],
              suggestions: nextSuggestions,
              xp: nextXp,
              completedActions: nextActions,
            };
          }

          return { suggestions: nextSuggestions };
        });

        return appliedCount;
      },

      applyTailoredHeadline: (headline: string) => {
        set(state => {
          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          nextData.basics.headline = headline.trim();
          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 10));
          const nextActions = [
            "Applied Tailored Headline (+10 XP)",
            ...(state.completedActions || []).slice(0, 19),
          ];
          return {
            data: nextData,
            history: [...state.history.slice(-25), state.data],
            redoHistory: [],
            xp: nextXp,
            completedActions: nextActions,
          };
        });
      },

      applyTailoredSummary: (summary: string) => {
        set(state => {
          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          nextData.basics.summary = summary;
          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 10));
          const nextActions = [
            "Applied Tailored Summary (+10 XP)",
            ...(state.completedActions || []).slice(0, 19),
          ];
          return {
            data: nextData,
            history: [...state.history.slice(-25), state.data],
            redoHistory: [],
            xp: nextXp,
            completedActions: nextActions,
          };
        });
      },

      applyTailoredBullet: (
        expId: string,
        originalText: string,
        suggestedText: string,
      ) => {
        let applied = false;
        set(state => {
          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          const exp = nextData.experience.find(e => e.id === expId);
          if (exp) {
            if (!Array.isArray(exp.highlights)) exp.highlights = [];
            const idx = exp.highlights.findIndex(
              h =>
                h.trim() === originalText.trim() ||
                h.includes(originalText) ||
                originalText.includes(h),
            );
            if (idx !== -1) {
              exp.highlights[idx] = suggestedText;
              applied = true;
            }
          }
          if (!applied) {
            for (const item of nextData.experience) {
              if (!Array.isArray(item.highlights)) item.highlights = [];
              const idx = item.highlights.findIndex(
                h =>
                  h.trim() === originalText.trim() ||
                  h.includes(originalText) ||
                  originalText.includes(h),
              );
              if (idx !== -1) {
                item.highlights[idx] = suggestedText;
                applied = true;
                break;
              }
            }
          }

          if (applied) {
            const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 10));
            const nextActions = [
              "Applied Tailored Experience Highlight (+10 XP)",
              ...(state.completedActions || []).slice(0, 19),
            ];
            return {
              data: nextData,
              history: [...state.history.slice(-25), state.data],
              redoHistory: [],
              xp: nextXp,
              completedActions: nextActions,
            };
          }
          return state;
        });
        return applied;
      },

      applyTailoredSkills: (skillsToAdd: string[]) => {
        let addedCount = 0;
        set(state => {
          if (!skillsToAdd || skillsToAdd.length === 0) return state;
          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          const existingSkills = new Set<string>();
          nextData.skills.forEach(cat =>
            cat.items.forEach(item => existingSkills.add(item.toLowerCase())),
          );

          const newItems = skillsToAdd.filter(
            s => s.trim() && !existingSkills.has(s.trim().toLowerCase()),
          );
          if (newItems.length === 0) return state;

          for (const item of newItems) {
            insertSkillIntoBestCategory(nextData.skills, item);
          }
          addedCount = newItems.length;

          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 10));
          const nextActions = [
            `Added ${addedCount} Target Skill${addedCount > 1 ? "s" : ""} (+10 XP)`,
            ...(state.completedActions || []).slice(0, 19),
          ];
          return {
            data: nextData,
            history: [...state.history.slice(-25), state.data],
            redoHistory: [],
            xp: nextXp,
            completedActions: nextActions,
          };
        });
        return addedCount;
      },

      applyAllTailored: (result: JobTailorResult) => {
        set(state => {
          const nextData: ResumeData = JSON.parse(JSON.stringify(state.data));
          let modifications = 0;

          const newHeadline =
            result.tailoredHeadline?.trim() ||
            (result.targetRole?.trim() &&
            result.targetRole.trim().toLowerCase() !== "target role"
              ? result.targetRole.trim()
              : null);

          if (newHeadline && newHeadline !== nextData.basics.headline) {
            nextData.basics.headline = newHeadline;
            modifications++;
          }

          if (result.tailoredSummary && result.tailoredSummary.trim()) {
            nextData.basics.summary = result.tailoredSummary.trim();
            modifications++;
          }

          if (Array.isArray(result.tailoredBullets)) {
            for (const b of result.tailoredBullets) {
              let appliedBullet = false;
              const exp = nextData.experience.find(e => e.id === b.id);
              if (exp) {
                if (!Array.isArray(exp.highlights)) exp.highlights = [];
                const idx = exp.highlights.findIndex(
                  h =>
                    h.trim() === b.original.trim() ||
                    h.includes(b.original) ||
                    b.original.includes(h),
                );
                if (idx !== -1) {
                  exp.highlights[idx] = b.suggested;
                  appliedBullet = true;
                  modifications++;
                }
              }
              if (!appliedBullet) {
                for (const item of nextData.experience) {
                  if (!Array.isArray(item.highlights)) item.highlights = [];
                  const idx = item.highlights.findIndex(
                    h =>
                      h.trim() === b.original.trim() ||
                      h.includes(b.original) ||
                      b.original.includes(h),
                  );
                  if (idx !== -1) {
                    item.highlights[idx] = b.suggested;
                    modifications++;
                    break;
                  }
                }
              }
            }
          }

          if (
            Array.isArray(result.suggestedSkillsToAdd) &&
            result.suggestedSkillsToAdd.length > 0
          ) {
            const existingSkills = new Set<string>();
            nextData.skills.forEach(cat =>
              cat.items.forEach(item => existingSkills.add(item.toLowerCase())),
            );
            const newItems = result.suggestedSkillsToAdd.filter(
              s => s.trim() && !existingSkills.has(s.trim().toLowerCase()),
            );
            if (newItems.length > 0) {
              for (const item of newItems) {
                insertSkillIntoBestCategory(nextData.skills, item);
              }
              modifications += newItems.length;
            }
          }

          if (modifications > 0) {
            const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 20));
            const nextActions = [
              "Target Job Tailoring Applied (+20 XP)",
              ...(state.completedActions || []).slice(0, 19),
            ];
            return {
              data: nextData,
              history: [...state.history.slice(-25), state.data],
              redoHistory: [],
              xp: nextXp,
              completedActions: nextActions,
            };
          }

          return state;
        });
      },

      saveJobApplication: appData => {
        let createdId = "";
        set(state => {
          const now = new Date().toISOString();
          const existing = state.jobApplications.find(
            a =>
              a.companyName.trim().toLowerCase() ===
                appData.companyName.trim().toLowerCase() &&
              a.targetRole.trim().toLowerCase() ===
                appData.targetRole.trim().toLowerCase(),
          );

          let nextApps: JobApplication[];
          if (existing) {
            createdId = existing.id;
            nextApps = state.jobApplications.map(a =>
              a.id === existing.id ? { ...a, ...appData, updatedAt: now } : a,
            );
          } else {
            createdId = `app-${Date.now()}`;
            const newApp: JobApplication = {
              ...appData,
              id: createdId,
              createdAt: now,
              updatedAt: now,
            };
            nextApps = [newApp, ...state.jobApplications];
          }

          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 15));
          const nextActions = [
            `Saved Job Application: ${appData.targetRole} at ${appData.companyName} (+15 XP)`,
            ...(state.completedActions || []).slice(0, 19),
          ];

          return {
            jobApplications: nextApps,
            activeJobApplicationId: createdId,
            xp: nextXp,
            completedActions: nextActions,
          };
        });
        return createdId;
      },

      updateJobApplication: (id, updates) =>
        set(state => ({
          jobApplications: state.jobApplications.map(a =>
            a.id === id
              ? { ...a, ...updates, updatedAt: new Date().toISOString() }
              : a,
          ),
        })),

      deleteJobApplication: id =>
        set(state => ({
          jobApplications: state.jobApplications.filter(a => a.id !== id),
          outreachContacts: state.outreachContacts.filter(
            c => c.jobApplicationId !== id,
          ),
          activeJobApplicationId:
            state.activeJobApplicationId === id
              ? null
              : state.activeJobApplicationId,
        })),

      setActiveJobApplicationId: id => set({ activeJobApplicationId: id }),

      addOutreachContact: contactData => {
        let contactId = "";
        set(state => {
          const now = new Date().toISOString();
          contactId = `contact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const newContact: OutreachContact = {
            ...contactData,
            id: contactId,
            dateDiscovered: now,
          };

          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + 10));
          const nextActions = [
            `Added Hiring Contact: ${contactData.fullName} (${contactData.currentTitle}) (+10 XP)`,
            ...(state.completedActions || []).slice(0, 19),
          ];

          return {
            outreachContacts: [newContact, ...state.outreachContacts],
            xp: nextXp,
            completedActions: nextActions,
          };
        });
        return contactId;
      },

      updateOutreachContact: (id, updates) =>
        set(state => ({
          outreachContacts: state.outreachContacts.map(c =>
            c.id === id
              ? {
                  ...c,
                  ...updates,
                  lastInteractionDate: new Date().toISOString(),
                }
              : c,
          ),
        })),

      deleteOutreachContact: id =>
        set(state => ({
          outreachContacts: state.outreachContacts.filter(c => c.id !== id),
        })),

      updateOutreachStatus: (id, status) =>
        set(state => {
          const now = new Date().toISOString();
          const contact = state.outreachContacts.find(c => c.id === id);
          if (!contact) return state;

          let dateContacted = contact.dateContacted;
          if (status === "contacted" && !dateContacted) {
            dateContacted = now;
          }

          let bonusXp = 0;
          let actionText = "";
          if (status === "contacted" && contact.status !== "contacted") {
            bonusXp = 15;
            actionText = `Sent outreach to ${contact.fullName} (+15 XP)`;
          } else if (status === "replied" && contact.status !== "replied") {
            bonusXp = 25;
            actionText = `Received response from ${contact.fullName} (+25 XP)`;
          }

          const nextXp = Math.min(100, Math.max(0, (state.xp || 0) + bonusXp));
          const nextActions = actionText
            ? [actionText, ...(state.completedActions || []).slice(0, 19)]
            : state.completedActions;

          return {
            outreachContacts: state.outreachContacts.map(c =>
              c.id === id
                ? {
                    ...c,
                    status,
                    dateContacted,
                    lastInteractionDate: now,
                  }
                : c,
            ),
            xp: nextXp,
            completedActions: nextActions,
          };
        }),
    }),
    {
      name: RESUME_STORAGE_KEY,
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return {
          getItem: (name: string) => {
            try {
              const raw = window.localStorage.getItem(name);
              if (!raw) return null;
              const parsed: unknown = JSON.parse(raw);
              if (
                parsed &&
                typeof parsed === "object" &&
                "expiresAt" in parsed &&
                "value" in parsed &&
                typeof (parsed as { expiresAt: unknown }).expiresAt ===
                  "number" &&
                typeof (parsed as { value: unknown }).value === "string"
              ) {
                const entry = parsed as { expiresAt: number; value: string };
                if (Date.now() > entry.expiresAt) {
                  window.localStorage.removeItem(name);
                  return null;
                }
                return entry.value;
              }
              return raw;
            } catch {
              return null;
            }
          },
          setItem: (name: string, value: string) => {
            try {
              const payload = JSON.stringify({
                value,
                expiresAt: Date.now() + RESUME_STORAGE_TTL_MS,
              });
              window.localStorage.setItem(name, payload);
            } catch (err) {
              console.error("Failed to persist resume state", err);
            }
          },
          removeItem: (name: string) => {
            try {
              window.localStorage.removeItem(name);
            } catch (err) {
              console.error("Failed to remove resume state", err);
            }
          },
        };
      }),
      onRehydrateStorage: () => state => {
        if (state?.data) {
          state.data = sanitizeResumeData(state.data);
        }
        if (state && !Array.isArray(state.jobApplications)) {
          state.jobApplications = [];
        }
        if (state && !Array.isArray(state.outreachContacts)) {
          state.outreachContacts = [];
        }
        if (state && !Array.isArray(state.history)) {
          state.history = [];
        }
        if (state && !Array.isArray(state.redoHistory)) {
          state.redoHistory = [];
        }
        if (state && !Array.isArray(state.suggestions)) {
          state.suggestions = [];
        }
        if (state?.data?.basics?.headline === "Staff Software Engineer") {
          state.resetToDefault();
        }
        if (
          state?.auditSummary?.keyStrengths?.[0]?.includes("34% cycle time") ||
          (state?.suggestions?.[0]?.id === "sug-1" &&
            state?.suggestions?.[0]?.originalText?.includes(
              "Strategic operations and program leader",
            ))
        ) {
          state.clearSuggestions();
        }
        if (state && !state.coverLetter) {
          state.coverLetter = {
            jobDescription: "",
            tone: "executive",
            content: "",
          };
        }
        if (state && !state.emailDraft) {
          state.emailDraft = {
            recipient: "",
            subject: "",
            body: "",
          };
        }
        state?.setHasHydrated(true);
      },
      partialize: state => ({
        data: state.data,
        suggestions: state.suggestions,
        auditSummary: state.auditSummary,
        xp: state.xp,
        completedActions: state.completedActions,
        jobApplications: state.jobApplications,
        outreachContacts: state.outreachContacts,
        activeJobApplicationId: state.activeJobApplicationId,
        hasUserSelectedTemplate: state.hasUserSelectedTemplate,
        hasCompletedStudioTour: state.hasCompletedStudioTour,
        coverLetter: state.coverLetter,
        emailDraft: state.emailDraft,
      }),
    },
  ),
);
