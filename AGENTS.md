# AGENTS.md: Architecture Reference & Developer Rules for ResumeForge AI

> **Repository:** `resume-next`  
> **Application:** ResumeForge AI (AI-Augmented Resume Builder & Intelligence Studio)  
> **Target Framework:** Next.js 14.2 (App Router)  
> **Primary Language:** TypeScript 5.5+ (Strict Mode, Zero `any`)  
> **Styling & Design System:** Tailwind CSS (CDN-compiled for Puppeteer & Client UI) + Print Media CSS
> **Iconography:** Lucide React (`lucide-react`) for all UI icons
> **Database:** Mongoose/MongoDB (future feature)
> **State Management:** Zustand 4.5.5 with `persist` middleware (`localStorage: resume_builder_user_state_v1`, 24h TTL), 25-step undo buffer, XP gamification  
> **AI Engine:** Google Gemini 3.5 Flash Lite (`@google/genai` / REST) with multimodal vision & audio ingestion, plus OpenRouter fallback  
> **Audio & Voice Engine:** Client-side HTML5 Web Audio (`AudioContext`, `ScriptProcessorNode`, zero-dependency PCM -> WAV `encodeWAV`) + `POST /api/transcribe` bridge  
> **PDF Engine:** Puppeteer 22 (Headless Chrome PDF rendering) + `unpdf` 1.8 (Verbatim text extraction)

---

## MANDATORY: Check When Done — NEVER SKIP THIS

AFTER EVERY CODE CHANGE, WITHOUT EXCEPTION, YOU MUST:

1. **No Magic Strings for Logic / No UI Copy Constants Bloat** - define named constants, enums, or configuration maps for strings/values with semantic logic (API routes, query params, enum/status values, localStorage keys, action types, calculation thresholds). DO NOT extract standard JSX markup, UI labels, form placeholders, button text, headings, or English sentences into artificial constants dictionaries (e.g. do NOT create constants for 'Full Name', 'Cancel', 'Save', or '@'). Standard UI copy belongs directly in component JSX unless using an i18n translation system.

2. **Types & Interfaces in `app/types.ts`** — Every exported domain interface, type alias, or DTO (`ResumeData`, `ResumeSuggestion`, `AuditSummary`, `TemplateId`, `UserRank`, `ReviewPersona`, `ISpeechRecognition*`) must live in `app/types.ts`.
3. **Scan Related Files** — When modifying data models, update:
   - Types: `app/types.ts`
   - Initial State & Store Actions: `app/store.ts`
   - AI Prompts & Parsing Logic: `app/lib/ai.ts`
   - API Routes: `app/api/{parse,review,chat,export,transcribe,persona-review,translate-skill,tailor,fit-check,cover-letter,generate-email}/route.ts`
   - UI Editor & Preview: `app/page.tsx`
   - Template Catalog & Modals: `app/components/TemplateGalleryModal.tsx`, `app/templates/*.tsx`
4. **Briefly Explain Changes** — Provide a concise summary of the problem, the fix applied, and any important architectural considerations.
5. **Run Verification Suite**:
   - `npx tsc --noEmit` (Static TypeScript type checking — must pass with 0 errors).
6. **End With Completion Confirmation** — End with the exact one-line statement confirming whether anything important is missing: `"Nothing important appears to be missing."`
7. **No Automatic Git Commits or Pushes** — Never execute git commits or git pushes automatically.
8. **No Automatic Install Commands** — Never run dependency install or package-manager commands (`npm install`, `npm i`, `npm add`, `yarn add`, `pnpm add`). When a dependency is needed, stop, provide the exact command in a code block, and wait for the user to run it.
9. **Strict Zoom Scale Isolation Rule** — The preview canvas zoom scale transform (`transform: scale(...)`) MUST always remain on the outer viewport wrapper (`.transition-transform`), and NEVER directly on `<div id="resume">` or `.resume-page`. This ensures that Puppeteer's `/api/export` receives clean, unscaled 1:1 Letter (816px × 1056px) DOM.
10. **Dynamic Multi-Page Packing Discipline** — All templates must respect the ~820px safe printable height budget (`PAGE_CAPACITY = 820`) per Letter sheet to guarantee clean multi-sheet pagination and prevent cut-off text.
11. **No Unnecessary Changes & Zero Over-Engineering** — Strictly ensure no UNNECESSARY CHANGES and nitpicking or over engineering. Keep modifications tightly scoped to the explicit task, never touch unrelated working code, and avoid introducing superfluous abstractions.
12. **Strict No-Gradients Rule (Solid Colors Only)** — NEVER use color gradients (`bg-gradient-...`, `linear-gradient`, `radial-gradient`, or gradients with shadows) anywhere in the application by default. Use plain, solid colors directly and cleanly (e.g., flat Tailwind/hex solids like `bg-[#1a1614]`, `bg-[#0f172a]`, `bg-white`, `bg-[#f8f3f0]`, `bg-[#EA580B]`). Gradients and gradient shadows are strictly forbidden unless the user explicitly states to use a gradient.
13. **Strict No-Pulse Animation & No Idle Decorative Dots Rule** — NEVER use `animate-pulse` anywhere in the application design (no pulsing badges, buttons, cards, loading containers, or icons). Furthermore, NEVER use idle, useless decorative indicator dots such as `<span className="w-2 h-2 rounded-full bg-accent" />` or `rounded-full bg-accent animate-pulse` doing nothing next to titles, section headers, badges, or buttons. UI headers, badges, buttons, and sections must be clean and functional without gratuitous pulsing dots or meaningless colored circles.
14. **Strict Prohibition of Badges & Eyebrow Badges** — NO Badge (specifically a Pill Badge or Capsule Badge) or Eyebrow Badge (or Hero Pill Badge / Kicker Badge above headings) are to be included anywhere in the application UNLESS the user specifically and explicitly instructs to do so. Even if specifically instructed, you MUST explicitly warn the user and confirm before including it.
15. **Strict Need-to-Know Copywriting & No Third-Party / Vendor Mentions** — NEVER mention third-party service providers (Paystack, Resend, Cloudflare, Google SSO internal names, etc.), technical plumbing, or irrelevant geo-demographic rhetoric in user-facing UI or copy. Every caption, label, and description must be strictly on a need-to-know basis that directly assists the user without unnecessary operational clutter.
16. **Strict Standardized Iconography (`lucide-react`)** — ALWAYS use the `lucide-react` package for all UI icons across the entire application (components, modals, headers, sidebars, buttons, toolbars, feedback widgets, form controls, and print resume templates). NEVER write or embed raw, hardcoded inline `<svg>` blocks for standard UI iconography. Standard icons (e.g. `Plus`, `Trash2`, `Eye`, `EyeOff`, `ChevronRight`, `ChevronsUpDown`, `ChevronsDownUp`, `X`, `Check`, `Download`, `Printer`, `Loader2`, `Sparkles`, `ArrowRight`, `ArrowLeft`, `Mail`, `Phone`, `MapPin`, `Globe`) must be imported directly from `lucide-react`. The ONLY permitted exception is non-icon algorithmic graphics (such as dynamic radial progress rings with SVG circle geometries).
17. **Single Consistent Tooltip Pattern (Native `title` Only)** — Always use the standard native HTML `title="..."` attribute for button and icon tooltips across the entire application. NEVER add custom CSS hover tooltip overlays (`group-hover:opacity-100`) or mix native `title` with custom tooltip elements.


---

## 1. Project Purpose, Scope, and Domain Context

**ResumeForge AI** is a high-performance, real-time resume engineering studio. It bridges the gap between raw unstructured career records and high-impact, ATS-optimized, resumes.

### Core Domain Workflows

1. **Multimodal Verbatim Ingestion (`/api/parse`):** Ingests PDFs (`.pdf`), Images (`.png`, `.jpg`, `.jpeg`, `.webp` via Gemini vision API), Word documents (`.docx` via zero-dependency XML inflation), plain text (`.txt`, `.md`), and raw pasted text. Extracts complete resumes verbatim without truncating bullet points, resolves PDF/DOCX hyperlink annotations (`extractPdfLinksWithLabels` / `document.xml.rels`) to preserve header links & labels, and respects `hasUserSelectedTemplate` across re-imports.
2. **Real-Time Dual-Pane Customization & Visibility Controls:** High-density left-hand collapsible editor sidebar synchronized reactively with an 816px × 1056px Letter canvas live preview, plus `Eye`/`EyeOff` toggles (`hidePhone`, `hideLocation`, `hideWebsite`) synced across both Resume and Cover Letter.
3. **Curated Typographic Templates:** 12 curated layout templates across single-column and two-column formats with dynamic multi-page capacity packing.
4. **AI Review & Audit Hub (`/api/review`):** Audits resumes across four core dimensions (Overall, Metric Quantifiability, Structural Clarity, ATS Readability) and outputs concrete, before-and-after suggestions with surgical 1-click in-place application and deep-link **Edit Manually** navigation to the exact bullet.
5. **Role Fit Check & Job Tailoring (`/api/fit-check`, `/api/tailor`):** Runs a calibrated Role Fit % check before tailoring; pauses on `< 30%` matches with a dedicated assessment view and key gaps (with an explicit **Analyze & Tailor Anyway** override), and displays a sticky, auto-collapsing Role Fit review header on `>= 30%` matches.
6. **Cover Letter Generator (`/api/cover-letter`, `CoverLetterSheet.tsx`):** Dedicated left-rail **Cover Letter** tab generating humanized, dash-free cover letters from the resume and optional job description across `Executive`, `Concise`, and `Technical` tones, with live Letter sheet preview and PDF export.
7. **Apply via Email (`/api/generate-email`, `SendEmailModal.tsx`):** Generates headline-inspired subject lines and rotating, non-generic application email bodies (unique per Regenerate click), persists drafts in Zustand, defaults to Gmail, and separates PDF downloading from opening the compose window.
8. **Tough Love Roast (`/api/review`):** Generates satirical, humorous, and high-impact career reality checks with an executive punchline. Styled in solid `#EA580B` and gated to only appear when the user explicitly triggers a roast.
9. **Persona Reviewer (`/api/persona-review`):** Offers dual-persona single-bullet reviews ('roast' tough love vs 'boast' executive hype), rating bullet gains (`gainScore%`) and producing upgraded, metric-dense revisions.
10. **Career Jargon & Skill Translation (`/api/translate-skill`):** Translates raw, informal candidate descriptions into high-leverage executive accomplishments with action verbs, business impact, and targeted competencies.
11. **Voice Dictation & Custom AI Prompting (`/api/transcribe`):** Captures microphone audio locally via Web Audio API (`AudioContext`, `ScriptProcessorNode`), encodes it in-memory to 16-bit mono WAV, and transcribes via Gemini multimodal audio to fill the Custom AI Request prompt, completely immune to Brave/privacy network blocks.
12. **Humanized, Zero-Dash AI Output & Safe Error Handling (`app/lib/ai.ts`):** All AI generation routes enforce `HUMANIZED_NO_DASH_DIRECTIVE` + `stripDashesAndHyphens` and use `createSafeAiErrorResponse` so internal provider errors are logged server-side only.
13. **Gamification & Studio Progression (`XpTrackerCompact`):** Real-time XP tracking (0–100) and fighter weight-class ranks (`Lightweight`, `Middleweight`, `Heavyweight`) synchronized with resume actions.
14. **Headless Browser PDF Generation (`/api/export`):** Puppeteer spins up headless Chromium to compile the resume or cover letter's exact HTML into a pristine Letter-sized PDF with zero margin drift.
15. **State Durability & Undo Buffer:** Client-side persistence via Zustand `persist` (`localStorage: resume_builder_user_state_v1`, 24-hour TTL via `RESUME_STORAGE_TTL_MS`) combined with a 25-step undo history stack. *(Note: Hiring Team & Outreach UI in `StudioEditor.tsx` is temporarily commented out.)*

---

## 2. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Browser (Single-Page App Shell - app/page.tsx)"]
        TopNav["Top Navigation Bar<br/>(Brand Avatar, Status, XP Tracker, Template Picker, Palette Pickers, Undo, Preview, Export)"]
        BottomNav["Mobile/Tablet Bottom Navigation Bar<br/>(Resume, Templates, Center Sidebar Toggle, Roast, Export)"]
        Editor["Collapsible Editor Sidebar (w-full lg:w-[420px]-500px)<br/>(Basics, Experience, Education, Skills, Sections, Review, Import)"]
        Canvas["Preview Canvas (#preview-pane)<br/>(Zoom wrapper + #resume Letter 816x1056px)"]
        VoiceEngine["Web Audio PCM Recorder<br/>(encodeWAV, getUserMedia, 16kHz mono)"]
        GalleryModal["Template Gallery Modal<br/>(12 SVG mini mockups, dynamic category filtering)"]
        PreviewModal["Full-Screen Preview Modal<br/>(Escape close, print, export)"]
        ZustandStore[("Zustand Store (app/store.ts)<br/>localStorage: resume_builder_user_state_v1<br/>Undo buffer (25 steps), XP progression")]

        TopNav --> ZustandStore
        BottomNav --> ZustandStore
        Editor --> ZustandStore
        VoiceEngine --> Editor
        GalleryModal --> ZustandStore
        ZustandStore --> Canvas
        ZustandStore --> PreviewModal
    end

    subgraph Server["Next.js 14 Fullstack Server (Node.js App Router)"]
        ParseRoute["POST /api/parse<br/>(PDF, Image, Word DOCX, TXT / Raw JSON)"]
        ReviewRoute["POST /api/review<br/>(Deep-scan ATS audit & Tough Love Roast)"]
        ChatRoute["POST /api/chat<br/>(Conversational resume update)"]
        TranscribeRoute["POST /api/transcribe<br/>(Gemini multimodal audio STT)"]
        PersonaRoute["POST /api/persona-review<br/>(Roast vs Boast single-bullet improver)"]
        TranslateRoute["POST /api/translate-skill<br/>(Informal phrasing translation)"]
        ExportRoute["POST /api/export<br/>(Puppeteer PDF compilation)"]
        AICore["AI Core Coordinator (app/lib/ai.ts)<br/>Gemini 3.5 Flash Lite + OpenRouter fallback"]

        ParseRoute --> AICore
        ReviewRoute --> AICore
        ChatRoute --> AICore
        TranscribeRoute --> AICore
        PersonaRoute --> AICore
        TranslateRoute --> AICore
    end

    subgraph External["External APIs & Engines"]
        GeminiAPI["Google Gemini API<br/>(gemini-3.5-flash-lite / multimodal vision & audio)"]
        PuppeteerInstance["Puppeteer Headless Chromium<br/>(Letter 816x1056px, print styles)"]
        UnpdfEngine["unpdf Engine<br/>(Client/Server PDF text stream)"]

        AICore --> GeminiAPI
        ParseRoute --> UnpdfEngine
        ExportRoute --> PuppeteerInstance
    end

    Editor -- "Upload / Paste" --> ParseRoute
    Editor -- "Audit / Roast Request" --> ReviewRoute
    Editor -- "Custom AI Instruction" --> ChatRoute
    VoiceEngine -- "Raw WAV Audio" --> TranscribeRoute
    Editor -- "Persona Optimize" --> PersonaRoute
    Editor -- "Translate Skill" --> TranslateRoute
    TopNav -- "Export PDF (outerHTML)" --> ExportRoute
    PreviewModal -- "Export PDF (outerHTML)" --> ExportRoute
    BottomNav -- "Export PDF (outerHTML)" --> ExportRoute
```

---

## 3. Complete Codebase Directory & File Placement Map

```
resume-next/
├── .env.example                          # Environment variable template
├── .env.local                            # Local secrets (GEMINI_KEY, API_PROVIDER, OPENROUTER_API_KEY)
├── package.json                          # Scripts & dependencies (Next 14, Zustand, Puppeteer, unpdf)
├── tsconfig.json                         # TypeScript configuration (strict: true)
├── CLAUDE.md                             # AI assistant pointer to @AGENTS.md
├── README.md                             # High-level project documentation
├── AGENTS.md                             # Architecture reference & developer rules for AI agents
├── public/
│   ├── favicon.png                       # Browser tab favicon (workout avatar icon)
│   ├── logo.png                          # Navbar brand avatar (workout mini-figure)
│   └── logo-raw.png                      # High-res raw source asset
└── app/
    ├── icon.png                          # Next.js app route dynamic favicon
    ├── layout.tsx                        # Root layout: Tailwind CDN, global styles, scrollbar hiding, print CSS
    ├── page.tsx                          # Core workspace: Navbar, responsive sidebar, preview canvas, bottom nav, modals
    ├── store.ts                          # Zustand state store, localStorage persistence, undo stack, XP tracking
    ├── types.ts                          # Domain types (ResumeData, ResumeSuggestion, AuditSummary, UserRank, Speech types)
    ├── api/
    │   ├── chat/route.ts                 # POST /api/chat: Conversational AI prompt updater
    │   ├── cover-letter/route.ts         # POST /api/cover-letter: Tailored cover letter generator
    │   ├── export/route.ts               # POST /api/export: Puppeteer headless PDF generator
    │   ├── fit-check/route.ts            # POST /api/fit-check: Calibrated Resume-to-JD fit % check
    │   ├── generate-email/route.ts       # POST /api/generate-email: Rotating application email generator
    │   ├── parse/route.ts                # POST /api/parse: Multimodal file ingestion & verbatim text parsing
    │   ├── persona-review/route.ts       # POST /api/persona-review: Roast vs Boast single-bullet optimizer
    │   ├── review/route.ts               # POST /api/review: Multi-metric ATS audit & Tough Love Roast
    │   ├── tailor/route.ts               # POST /api/tailor: Honest JD tailoring & interview prep
    │   ├── transcribe/route.ts           # POST /api/transcribe: Audio WAV transcription via Gemini multimodal
    │   └── translate-skill/route.ts      # POST /api/translate-skill: Informal phrase to executive competency
    ├── components/
    │   ├── AppTour.tsx                   # Zero-dependency SVG spotlight Studio App Tour & floating card
    │   ├── CoverLetterSheet.tsx          # 816x1056 Letter cover letter preview & PDF export target
    │   ├── JobTailorModal.tsx            # 30% Fit Check gate, sticky collapsible Role Fit header, & tailoring diffs
    │   ├── PersonaReviewer.tsx           # Bullet-level Roast/Boast interactive critique & improvement card
    │   ├── ResumePreviewModal.tsx        # Distraction-free full-screen preview modal with zoom & print
    │   ├── SendEmailModal.tsx            # Apply via Email modal (Gmail default, persistent draft, PDF download)
    │   ├── SkillTranslator.tsx           # Informal jargon-to-executive bullet translator modal
    │   ├── StudioEditor.tsx              # Core studio editor, left rail, Cover Letter tab, & floating dock
    │   ├── TemplateGalleryModal.tsx      # Visual template picker with SVG miniatures & filter pills
    │   ├── WelcomePage.tsx               # Landing page, draft resume banner, & template showcase
    │   └── XpTracker.tsx                 # Gamified XP progress popover and compact rank display badge
    ├── lib/
    │   └── ai.ts                         # AI client: JSON extraction, prompt engineering, multimodal audio/vision
    └── templates/
        ├── timeline.tsx                  # Executive Timeline (2-Column, Dark Sidebar, Monogram Initials)
        ├── sapphire.tsx                  # Sapphire Frame (2-Column, Framed border, Blue contact banner)
        ├── monogram.tsx                  # Navy Monogram (2-Column, Executive initials, Split grid)
        ├── split.tsx                     # Corporate Split (2-Column, Slate grey left column)
        ├── connected.tsx                 # Connected Minimal (2-Column, Subtle line separators)
        ├── nordic.tsx                    # Nordic Minimal (2-Column, Scandinavian high-density typography)
        ├── cupertino.tsx                 # Cupertino Clean (Single-Column, Apple modern sans)
        ├── harvard.tsx                   # Harvard Classic (Single-Column, Ivy League serif)
        ├── gold.tsx                      # Golden Ratio (Single-Column, Warm amber accents)
        ├── emerald.tsx                   # Emerald Serif (Single-Column, Elegant green section headers)
        ├── banner.tsx                    # Modern Banner (2-Column, Full-width colored header band)
        └── modern.tsx                    # Executive Shaded Bar (Single-Column, Shaded header strips)
```

---

## 4. Domain Data Models & Type Contracts (`app/types.ts`)

### 4.1 Template Identifiers

```typescript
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
```

### 4.2 Canonical Resume Schema (`ResumeData`)

```typescript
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
  }[];
  education: {
    id: string;
    institution: string;
    degree: string;
    endDate: string;
  }[];
  skills: {
    category: string;
    items: string[];
  }[];
  customSections?: {
    id?: string;
    title: string;
    items: string[];
  }[];
  meta: {
    templateId: TemplateId;
    sidebarColor?: string;
    accentColor?: string;
  };
};
```

### 4.3 AI Audit, Roast & Suggestion Contracts

```typescript
export type ResumeRoast = {
  headline: string;
  verdict: string;
  critique: string;
  punchline: string;
  isSolid: boolean;
};

export type ResumeSuggestion = {
  id: string;
  section: "basics" | "experience" | "education" | "skills";
  entityId?: string; // e.g. 'exp-1', 'edu-1'
  field?: string; // e.g. 'summary', 'headline', 'highlights'
  category: "metric" | "action-verb" | "clarity" | "conciseness" | "ats";
  title: string;
  explanation: string;
  originalText: string; // Exact verbatim substring in existing resume for surgical replacement
  suggestedText: string; // Drop-in replacement string
  applied?: boolean;
  dismissed?: boolean;
};

export type AuditSummary = {
  overallScore: number; // 0 - 100
  metricScore: number; // 0 - 100
  clarityScore: number; // 0 - 100
  atsScore: number; // 0 - 100
  keyStrengths: string[];
  topPriorities: string[];
  roast?: ResumeRoast;
};

export type ReviewResponse = {
  audit: AuditSummary;
  suggestions: ResumeSuggestion[];
};
```

### 4.4 Gamification, Persona & Translation Contracts

```typescript
export type UserRank = "Lightweight" | "Middleweight" | "Heavyweight";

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
```

---

## 5. State Management & Mutation Engine (`app/store.ts`)

### 5.1 Store Architecture & Durability

- **Storage Strategy & 24h TTL:** Uses Zustand's `persist` middleware backed by `window.localStorage` with key `resume_builder_user_state_v1` and a 24-hour expiration wrapper (`RESUME_STORAGE_TTL_MS`), refreshing `expiresAt` on each save.
- **Template Stickiness (`hasUserSelectedTemplate`):** Flips to `true` when the user changes `templateId` or customizes template colors, preserving their chosen layout across subsequent resume imports.
- **Studio App Tour Persistence (`hasCompletedStudioTour` + `STUDIO_TOUR_STORAGE_KEY`):** Auto-launches the 8-step interactive Studio tour (`AppTour.tsx`) once on first visit and persists completion in Zustand and `localStorage` (`resumeforge_studio_tour_seen_v1`). When user account setup is introduced, `hasCompletedStudioTour` should be saved to the user's account record so returning users are never shown the tour again across devices.
- **Cover Letter & Email Drafts:** Persists `coverLetter` (`CoverLetterData`) and `emailDraft` (`ApplicationEmailDraft`) alongside resume state.
- **Hydration Safe Pattern:** An explicit `hasHydrated` boolean is set inside `onRehydrateStorage`. `app/page.tsx` checks `mounted` before rendering to prevent SSR hydration mismatches.
- **Undo Buffer:** Maintains up to 25 historical snapshots in `history: ResumeData[]`. Invoking `undo()` rolls back to the immediate previous state.
- **Clean Initial State:** `initialAuditSummary` does not preload fake roast data, ensuring the Tough Love Roast section remains hidden until the user explicitly requests a roast.
- **Gamification State:**
  - `xp: number` (0–100 progress).
  - `completedActions: string[]` (audit log of actions that awarded XP).
  - `addXp(amount, actionName)` triggers level progression and awards rank advances.

### 5.2 Surgical Suggestion Application (`applySuggestion`)

When a user clicks "Apply with AI" on a suggestion card, `applySuggestion(id)` executes a 5-tier fallback search to replace the text in-place:

1. **Tier 1 (Targeted Experience):** Looks up `experience[entityId]`. Searches `highlights` for substring or full match with `originalText`.
2. **Tier 2 (Experience Broad Sweep):** Scans all experience highlights across the entire document for `originalText`.
3. **Tier 3 (Basics Field Match):** If `section === 'basics'`, checks `summary` or `headline` and replaces the exact phrase with `suggestedText`.
4. **Tier 4 (Skills Array Match):** Finds and swaps matching skill tag strings in `skills[].items`.
5. **Tier 5 (Global Catch-all):** Scans all summary text and all bullet points document-wide for the substring match.

---

## 6. Curated Templates & Dynamic Multi-Page Packing

### 6.1 Template Catalog

| Template ID | Name                 | Category      | Primary Style & Structure                                                          |
| ----------- | -------------------- | ------------- | ---------------------------------------------------------------------------------- |
| `timeline`  | Executive Timeline   | Two-Column    | Dark slate sidebar (`#384950`), circular avatar monogram, timeline milestone nodes |
| `sapphire`  | Sapphire Frame       | Two-Column    | Royal blue framed border, vibrant full-width contact band, split content grid      |
| `monogram`  | Navy Monogram        | Two-Column    | Deep navy header block, prominent initials monogram, two-column split layout       |
| `split`     | Corporate Split      | Two-Column    | High-contrast slate sidebar, clean divider border, executive layout                |
| `connected` | Connected Minimal    | Two-Column    | Sleek vertical divider lines, compact skill tags, clean modern styling             |
| `nordic`    | Nordic Minimal       | Two-Column    | Scandinavian typography, muted grey left column, clean spacing                     |
| `cupertino` | Cupertino Clean      | Single-Column | Apple-inspired modern sans-serif, prominent skills pills, clean divider lines      |
| `harvard`   | Harvard Classic      | Single-Column | Ivy League academic serif layout, horizontal divider rules, standard ATS format    |
| `gold`      | Golden Ratio         | Single-Column | Warm amber/gold accent borders, high-density executive format                      |
| `emerald`   | Emerald Serif        | Single-Column | Forest green header accents, elegant serif typography, classic structure           |
| `banner`    | Modern Banner        | Two-Column    | Full-width colored header band, horizontal contact pills, clean split grid         |
| `modern`    | Executive Shaded Bar | Single-Column | Shaded horizontal background strips for section headers, corporate ATS format      |

### 6.2 Dynamic Multi-Page Capacity Packing Algorithm

Every template renders multi-page resumes as distinct Letter sheets (`w-[816px] min-h-[1056px] box-border`). To prevent awkward page splits or overflowing content, single-column templates (`cupertino`, `harvard`, `gold`, `emerald`, `modern`) implement dynamic capacity packing:

- **Printable Budget:** `PAGE_CAPACITY = 820` (pixels of safe printable content height per sheet).
- **Height Estimations:**
  - Header: `80px`
  - Summary: `110px`
  - Skills block: `35 + skills.length * 22 px`
  - Experience item: `45 + highlights.length * 22 + 15 px`
  - Education block: `40 + education.length * 36 px`
  - Custom section: `35 + items.length * 22 + 10 px`
- **Page Array Chunking:** Iterates through items and pushes to `currentPage`. When `currentHeight + nextItemHeight > PAGE_CAPACITY`, the current page is finalized and a new page is started.
- **Page Break CSS:** Each generated page container uses `.resume-page` with `breakAfter: 'page'`. The last page receives `breakAfter: 'auto'`.

---

## 7. API Route Handlers & Integration Contracts

### 7.1 `POST /api/parse`

- **Purpose:** Ingests uploaded documents or pasted text and transcribes them into structured `ResumeData`.
- **Inputs:** Multipart `FormData` with `file` (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.docx`, `.txt`, `.md`), or JSON `{ text: string }`.
- **Pipeline:** Verbatim text extraction via `unpdf` (PDFs), zero-dependency XML inflation (Word `.docx`), or Gemini vision API (images). Auto-detects template layout and sidebar/accent theme colors.

### 7.2 `POST /api/review`

- **Purpose:** Multi-metric resume audit and Tough Love Roast generation.
- **Inputs:** `{ data: ResumeData }`.
- **Outputs:** `{ audit: AuditSummary, suggestions: ResumeSuggestion[] }`.
- **Roast Object:** Returns `headline`, `verdict`, `critique`, `punchline`, and `isSolid` boolean.

### 7.3 `POST /api/chat`

- **Purpose:** Conversational resume editor for freeform natural language prompts.
- **Inputs:** `{ data: ResumeData, message: string }`.
- **Outputs:** Complete updated `ResumeData` object.

### 7.4 `POST /api/transcribe`

- **Purpose:** Transcribes spoken audio into plain text via Gemini multimodal audio processing.
- **Inputs:** Binary `audio/wav` payload in HTTP request body.
- **Pipeline:** Validates audio buffer length, encodes to Base64, and prompts Gemini `gemini-3.5-flash-lite` with `inlineData: { mimeType: 'audio/wav', data }`. Returns `{ text: string }`. Completely avoids browser speech-API privacy blocks (e.g. Brave).

### 7.5 `POST /api/persona-review`

- **Purpose:** Reviews and supercharges a single bullet point through a chosen persona.
- **Inputs:** `{ bullet: string, persona: 'roast' | 'boast' }`.
- **Outputs:** `{ persona, headline, critique, punchline, improvedBullet, metricsAdded, gainScore, personaTag }`.

### 7.6 `POST /api/translate-skill`

- **Purpose:** Translates informal phrasing into modern resume bullets and skill tags.
- **Inputs:** `{ text: string }`.
- **Outputs:** `{ original, translated, metricsAdded, actionVerb, businessImpact, suggestedSkills }`.

### 7.7 `POST /api/export`

- **Purpose:** Compiles HTML into a print-ready Letter PDF using headless Chromium (Puppeteer).
- **Inputs:** `{ html: string }` (The unscaled `outerHTML` of `#resume`).
- **Configuration:** Injects Tailwind CDN, `@page { size: letter; margin: 0; }`, and executes with `waitUntil: 'networkidle0'`.

---

## 8. UI Architecture & Responsive Layout Rules

### 8.1 Desktop, Tablet & Mobile Layout

- **Navbar:** Header housing avatar branding (`/logo.png`), autosave indicator, XP tracker badge (`XpTrackerCompact`), template selector dropdown, dynamic palette pickers, Template Gallery trigger, Undo, Reset, Full-screen Preview, and Export PDF buttons.
- **Responsive Left Sidebar:** 2-column layout with category navigation strip (`w-44 xl:w-48`) and collapsible editor panel (`w-full lg:w-[420px] xl:w-[460px] 2xl:w-[500px]`) with no visible scrollbar (`no-scrollbar`).
- **Mobile/Tablet Elevated Bottom Bar:** For screens `< lg` (1024px), a 5-tab elevated dock (`<nav className="lg:hidden fixed bottom-0 ...">`) houses:
  1. `Resume`: Switches to canvas preview.
  2. `Templates`: Opens `TemplateGalleryModal`.
  3. `Sidebar` (Center elevated circle): Toggles editor sidebar open/closed.
  4. `Roast`: Directly triggers the AI audit & roast and opens the Review tab.
  5. `Export`: Downloads the PDF letter export.

### 8.2 Tough Love Roast Card (`#EA580B` Solid Palette)

- **Visual Styling:** Container uses flat solid `bg-[#EA580B]`, `border-2 border-[#c2410c]`, white typography, and zero color gradients.
- **Punchline Box:** Inset solid white card (`bg-white text-[#1a1614]`) with `#EA580B` uppercase category tag and dark italicized quote.
- **Conditional Visibility:** Controlled by `hasRoasted` state in `app/page.tsx`. Only renders after the user has explicitly clicked a "Roast" button.

### 8.3 Voice Dictation Architecture

- **Microphone Action:** Embedded inside the right edge of the Custom AI Request text box.
- **Audio Capture:** Uses browser `AudioContext` and `getUserMedia` to record raw PCM audio.
- **Zero-Dependency WAV Encoder:** `encodeWAV()` converts Float32 PCM samples into a standard 16-bit mono WAV buffer in-memory.
- **Backend Bridge:** Posts WAV blob to `/api/transcribe`, streaming the transcribed prompt directly into `setChat()`.

### 8.4 Canvas Zoom & Export Isolation Invariant

- **Container Structure:**
  ```html
  <div id="preview-pane">
    <div className="absolute top-4 right-4 ...">...</div>
    <div style={{ transform: `scale(${zoomScale / 100})` }} className="origin-top ...">
      <div id="resume">
        <ActiveTemplate data={data} />
      </div>
    </div>
  </div>
  ```
- **CRITICAL INVARIANT:** Never put CSS scale transforms directly on `#resume` or `.resume-page`. `#resume` must remain at its natural 816px width so that `onExport()` captures unscaled 1:1 markup.

### 8.5 No `animate-pulse` & No Idle Decorative Indicator Dots Policy

- **No `animate-pulse` in UI Designs:** Never use `animate-pulse` on UI elements, loading cards, buttons, or badges. For active loading or processing states, use purposeful spinners (`animate-spin`) or clean static states.
- **No Idle Decorative Dots:** Completely eliminate meaningless decorative indicator dots (e.g., `<span className="w-2 h-2 rounded-full bg-accent" />` or `rounded-full bg-accent animate-pulse` doing nothing next to header labels or card titles). All text headers, tags, and category labels should be clean, readable, and rely on solid typography and intentional iconography rather than idle colored dots.

### 8.6 Strict Prohibition of Badges & Eyebrow Badges

- **Strict Prohibition:** NO Badge (specifically a Pill Badge or Capsule Badge) or Eyebrow Badge (or Hero Pill Badge / Kicker Badge above headings) are to be included anywhere in the application UNLESS the user specifically and explicitly instructs to do so.
- **Mandatory Warning & Confirmation:** Even if specifically instructed by the user, you MUST explicitly warn the user and confirm before including it.
- **Clean Typography Alternative:** UI components must use clean, purposeful typography, standard headings, inline text labels, or structured metadata without wrapping them in pill, capsule, or floating badge containers.

### 8.7 Standardized Iconography (`lucide-react`)

- **Exclusive Use of `lucide-react`:** Always use `lucide-react` for all UI icons across components, pages, modals, toolbars, buttons, widgets, form controls, and print resume templates.
- **No Raw Inline SVGs for UI Icons:** Never write or copy inline `<svg>` blocks for standard iconography. All standard icons (`Plus`, `Trash2`, `Eye`, `EyeOff`, `ChevronRight`, `ChevronsUpDown`, `ChevronsDownUp`, `X`, `Check`, `Download`, `Printer`, `Loader2`, `Sparkles`, `ArrowRight`, `ArrowLeft`, `Mail`, `Phone`, `MapPin`, `Globe`, etc.) must be imported directly from `lucide-react`.
- **Exceptions:** Custom SVG markup is strictly reserved for non-icon algorithmic graphics (such as SVG radial score progress rings with dynamic `strokeDasharray`/`strokeDashoffset`).

---

## 9. Verification & Quality Assurance Commands

Before finishing any task, run:

```bash
npx tsc --noEmit
```

Expected output: Exits cleanly with code 0 and zero error messages.
