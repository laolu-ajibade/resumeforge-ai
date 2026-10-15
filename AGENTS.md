# AGENTS.md: Architecture Reference & Developer Rules for ResumeForge AI

> **Repository:** `resume-next`  
> **Application:** ResumeForge AI (AI-Augmented Resume Builder & Intelligence Studio)  
> **Target Framework:** Next.js 14.2 (App Router)  
> **Primary Language:** TypeScript 5.5+ (Strict Mode, Zero `any`)  
> **Styling & Design System:** Tailwind CSS (CDN-compiled for Puppeteer & Client UI) + Print Media CSS
> **Database:** Mongooose/MongoDB (future feature)
> **State Management:** Zustand 4.5.5 with `persist` middleware (`localStorage`)  
> **AI Engine:** Google Gemini 3.5 Flash Lite (`@google/genai` / REST) with OpenRouter fallback  
> **PDF Engine:** Puppeteer 22 (Headless Chrome PDF rendering) + `unpdf` 1.8 (Verbatim text extraction)  

---

## MANDATORY: Check When Done — NEVER SKIP THIS
AFTER EVERY CODE CHANGE, WITHOUT EXCEPTION, YOU MUST:
1. **No Magic Strings Allowed** — Keep shared constants, template IDs, and storage keys defined in `app/types.ts` or localized configuration maps.
2. **Types & Interfaces in `app/types.ts`** — Every exported domain interface, type alias, or DTO (`ResumeData`, `ResumeSuggestion`, `AuditSummary`, `TemplateId`) must live in `app/types.ts`.
3. **Scan Related Files** — When modifying data models, update:
   - Types: `app/types.ts`
   - Initial State & Store Actions: `app/store.ts`
   - AI Prompts & Parsing Logic: `app/lib/ai.ts`
   - API Routes: `app/api/{parse,review,chat,export}/route.ts`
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
12. **Strict No-Gradients Rule (Solid Colors Only)** — NEVER use color gradients (`bg-gradient-...`, `linear-gradient`, `radial-gradient`, or gradients with shadows) anywhere in the application by default. Use plain, solid colors directly and cleanly (e.g., flat Tailwind/hex solids like `bg-[#1a1614]`, `bg-[#0f172a]`, `bg-white`, `bg-[#f8f3f0]`). Gradients and gradient shadows are strictly forbidden unless the user explicitly states to use a gradient.

---

## 1. Project Purpose, Scope, and Domain Context

**ResumeForge AI** is a high-performance, real-time resume engineering studio. It bridges the gap between raw unstructured career records and high-impact, ATS-optimized, executive-grade resumes.

### Core Domain Workflows
1. **Multimodal Verbatim Ingestion (`/api/parse`):** Ingests PDFs (`.pdf`), Images (`.png`, `.jpg`, `.jpeg`, `.webp` via Gemini vision API), Word documents (`.docx` via zero-dependency XML inflation), plain text (`.txt`, `.md`), and raw pasted text. Extracts complete resumes verbatim without truncating bullet points, auto-detecting layout archetypes across all 12 templates and extracting sidebar/accent theme colors.
2. **Real-Time Dual-Pane Customization:** High-density left-hand collapsible editor sidebar (`app/page.tsx`) synchronized reactively with an 816px × 1056px Letter canvas live preview.
3. **Curated Typographic Templates:** 12 curated layout archetypes across single-column and two-column formats with dynamic multi-page capacity packing.
4. **AI Review & Audit Hub (`/api/review`):** Audits resumes across four core dimensions (Overall, Metric Quantifiability, Structural Clarity, ATS Readability) and outputs concrete, before-and-after suggestions with surgical 1-click in-place application.
5. **Headless Browser PDF Generation (`/api/export`):** Puppeteer spins up headless Chromium to compile the resume's exact HTML into a pristine Letter-sized PDF with zero margin drift.
6. **State Durability & Undo Buffer:** Client-side persistence via Zustand `persist` (`localStorage: resume_builder_user_state_v1`) combined with a 25-step undo history stack.

---

## 2. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Browser (Single-Page App Shell - app/page.tsx)"]
        TopNav["Top Navigation Bar<br/>(Brand Logo, Status, Template Picker, Palette Pickers, Undo, Preview, Export)"]
        Editor["Collapsible Editor Sidebar (w-full lg:w-[480px]-560px)<br/>(Basics, Experience, Education, Skills, Sections, Review, Import)"]
        Canvas["Preview Canvas (#preview-pane)<br/>(Zoom wrapper + #resume Letter 816x1056px)"]
        GalleryModal["Template Gallery Modal<br/>(12 SVG mini mockups, dynamic category filtering)"]
        PreviewModal["Full-Screen Preview Modal<br/>(Escape close, print, export)"]
        ZustandStore[("Zustand Store (app/store.ts)<br/>localStorage: resume_builder_user_state_v1<br/>Undo buffer (25 steps)")]

        TopNav --> ZustandStore
        Editor --> ZustandStore
        GalleryModal --> ZustandStore
        ZustandStore --> Canvas
        ZustandStore --> PreviewModal
    end

    subgraph Server["Next.js 14 Fullstack Server (Node.js App Router)"]
        ParseRoute["POST /api/parse<br/>(PDF, Image, Word DOCX, TXT / Raw JSON)"]
        ReviewRoute["POST /api/review<br/>(Deep-scan ATS audit)"]
        ChatRoute["POST /api/chat<br/>(Conversational resume update)"]
        ExportRoute["POST /api/export<br/>(Puppeteer PDF compilation)"]
        AICore["AI Core Coordinator (app/lib/ai.ts)<br/>Gemini 3.5 Flash Lite + OpenRouter fallback"]

        ParseRoute --> AICore
        ReviewRoute --> AICore
        ChatRoute --> AICore
    end

    subgraph External["External APIs & Engines"]
        GeminiAPI["Google Gemini API<br/>(gemini-3.5-flash-lite / multimodal vision)"]
        PuppeteerInstance["Puppeteer Headless Chromium<br/>(Letter 816x1056px, print styles)"]
        UnpdfEngine["unpdf Engine<br/>(Client/Server PDF text stream)"]

        AICore --> GeminiAPI
        ParseRoute --> UnpdfEngine
        ExportRoute --> PuppeteerInstance
    end

    Editor -- "Upload / Paste" --> ParseRoute
    Editor -- "Audit Request" --> ReviewRoute
    Editor -- "AI Instruction" --> ChatRoute
    TopNav -- "Export PDF (outerHTML)" --> ExportRoute
    PreviewModal -- "Export PDF (outerHTML)" --> ExportRoute
```

---

## 3. Complete Codebase Directory & File Placement Map

```
resume-next/
├── .env.example                          # Environment variable template
├── .env.local                            # Local secrets (GEMINI_KEY, API_PROVIDER)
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
    ├── page.tsx                          # Core workspace: Navbar, responsive sidebar, preview canvas, modals
    ├── store.ts                          # Zustand state store, localStorage persistence, undo stack, matchers
    ├── types.ts                          # Domain types (ResumeData, ResumeSuggestion, AuditSummary, TemplateId)
    ├── api/
    │   ├── chat/route.ts                 # POST /api/chat: Conversational AI prompt updater
    │   ├── export/route.ts               # POST /api/export: Puppeteer headless PDF generator
    │   ├── parse/route.ts                # POST /api/parse: Multimodal file ingestion & verbatim text parsing
    │   └── review/route.ts               # POST /api/review: Multi-metric ATS audit & surgical suggestions
    ├── components/
    │   ├── ResumePreviewModal.tsx        # Distraction-free full-screen preview modal with zoom & print
    │   └── TemplateGalleryModal.tsx      # Visual template picker with SVG miniatures & filter pills
    ├── lib/
    │   └── ai.ts                         # AI client: JSON extraction, prompt engineering, Gemini/OpenRouter router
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
```

### 4.2 Canonical Resume Schema (`ResumeData`)
```typescript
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
```

### 4.3 AI Audit & Suggestion Contracts
```typescript
export type ResumeSuggestion = {
  id: string
  section: 'basics' | 'experience' | 'education' | 'skills'
  entityId?: string // e.g. 'exp-1', 'edu-1'
  field?: string // e.g. 'summary', 'headline', 'highlights'
  category: 'metric' | 'action-verb' | 'clarity' | 'conciseness' | 'ats'
  title: string
  explanation: string
  originalText: string // Exact verbatim substring in existing resume for surgical replacement
  suggestedText: string // Drop-in replacement string
  applied?: boolean
  dismissed?: boolean
}

export type AuditSummary = {
  overallScore: number // 0 - 100
  metricScore: number // 0 - 100
  clarityScore: number // 0 - 100
  atsScore: number // 0 - 100
  keyStrengths: string[]
  topPriorities: string[]
}

export type ReviewResponse = {
  audit: AuditSummary
  suggestions: ResumeSuggestion[]
}
```

---

## 5. State Management & The Mutation Engine (`app/store.ts`)

### 5.1 Store Architecture & Durability
- **Storage Strategy:** Uses Zustand's `persist` middleware backed by `window.localStorage` with key `resume_builder_user_state_v1`.
- **Hydration Safe Pattern:** An explicit `hasHydrated` boolean is set inside `onRehydrateStorage`. `app/page.tsx` checks `mounted` before rendering to prevent SSR hydration mismatches.
- **Undo Buffer:** Maintains up to 25 historical snapshots in `history: ResumeData[]`. Invoking `undo()` rolls back to the immediate previous state.

### 5.2 Surgical Suggestion Application (`applySuggestion`)
When a user clicks "Apply with AI" on a suggestion card, `applySuggestion(id)` executes a 5-tier fallback search to replace the text in-place:
1. **Tier 1 (Targeted Experience):** Looks up `experience[entityId]`. Searches `highlights` for substring or full match with `originalText`.
2. **Tier 2 (Experience Broad Sweep):** Scans all experience highlights across the entire document for `originalText`.
3. **Tier 3 (Basics Field Match):** If `section === 'basics'`, checks `summary` or `headline` and replaces the exact phrase with `suggestedText`.
4. **Tier 4 (Skills Array Match):** Finds and swaps matching skill tag strings in `skills[].items`.
5. **Tier 5 (Global Catch-all):** Scans all summary text and all bullet points document-wide for the substring match.
If a match is found, the replacement is recorded into the undo history stack and `applied: true` is set on the suggestion.

---

## 6. Curated Templates & Dynamic Multi-Page Packing

### 6.1 Template Catalog

| Template ID | Name | Category | Primary Style & Structure |
|---|---|---|---|
| `timeline` | Executive Timeline | Two-Column | Dark slate sidebar (`#384950`), circular avatar monogram, timeline milestone nodes |
| `sapphire` | Sapphire Frame | Two-Column | Royal blue framed border, vibrant full-width contact band, split content grid |
| `monogram` | Navy Monogram | Two-Column | Deep navy header block, prominent initials monogram, two-column split layout |
| `split` | Corporate Split | Two-Column | High-contrast slate sidebar, clean divider border, executive layout |
| `connected` | Connected Minimal | Two-Column | Sleek vertical divider lines, compact skill tags, clean modern styling |
| `nordic` | Nordic Minimal | Two-Column | Scandinavian typography, muted grey left column, clean spacing |
| `cupertino` | Cupertino Clean | Single-Column | Apple-inspired modern sans-serif, prominent skills pills, clean divider lines |
| `harvard` | Harvard Classic | Single-Column | Ivy League academic serif layout, horizontal divider rules, standard ATS format |
| `gold` | Golden Ratio | Single-Column | Warm amber/gold accent borders, high-density executive format |
| `emerald` | Emerald Serif | Single-Column | Forest green header accents, elegant serif typography, classic structure |
| `banner` | Modern Banner | Two-Column | Full-width colored header band, horizontal contact pills, clean split grid |
| `modern` | Executive Shaded Bar | Single-Column | Shaded horizontal background strips for section headers, corporate ATS format |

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
- **Inputs:**
  - Multipart `FormData` containing a `file` (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.docx`, `.txt`, `.md`), or
  - JSON payload `{ text: string }`.
- **Extraction Pipeline:**
  1. **PDFs:** `unpdf` extracts raw text stream from binary buffer; raw bytes passed to Gemini `application/pdf`. Fallback regex parses raw PostScript string tokens `\(([^()]{2,})\)Tj`.
  2. **Images (`.png`, `.jpg`, `.jpeg`, `.webp`):** Passed directly to Gemini multimodal vision API via base64 `inlineData` (`image/png`, `image/jpeg`, `image/webp`).
  3. **Word Documents (`.docx`):** High-performance zero-dependency text extraction from `word/document.xml` using Node's built-in `zlib.inflateRawSync`.
  4. **Text / Markdown (`.txt`, `.md`):** Decoded as UTF-8 string.
  5. **Prompt Engine:** Prompts Gemini with strict instructions to extract **verbatim text without paraphrasing or rewriting**, auto-detect the template archetype across all 12 templates, detect `sidebarColor` and `accentColor` hex values, and assign stable IDs (`exp-1`, `edu-1`).
  6. **Data Normalization:** Validates and normalizes `meta.templateId`, provides fallback `'Candidate'` name if unstated, and structures all sections safely.

### 7.2 `POST /api/review`
- **Purpose:** Multi-metric resume audit and surgical suggestion generation.
- **Inputs:** `{ data: ResumeData }`.
- **Output:** `{ audit: AuditSummary, suggestions: ResumeSuggestion[] }`.
- **Quality Requirements:**
  - `originalText` in suggestions must be an exact verbatim substring in the existing resume.
  - Scores must be integers between 0 and 100.
  - Categories must be one of: `'metric'`, `'action-verb'`, `'clarity'`, `'conciseness'`, `'ats'`.

### 7.3 `POST /api/chat`
- **Purpose:** Conversational resume editor for freeform natural language prompts (e.g. "Make my summary sound more executive", "Add Docker to my DevOps skills").
- **Inputs:** `{ data: ResumeData, message: string }`.
- **Output:** Complete updated `ResumeData` object.

### 7.4 `POST /api/export`
- **Purpose:** Compiles HTML into a print-ready Letter PDF using headless Chrome.
- **Inputs:** `{ html: string }` (The `outerHTML` of `#resume`).
- **Puppeteer Execution:**
  - Injects full HTML envelope with Tailwind CDN (`https://cdn.tailwindcss.com`).
  - Embeds `@page { size: letter; margin: 0; }` and `.resume-page { page-break-after: always; min-height: 1056px; }`.
  - Configures viewport, renders with `waitUntil: 'networkidle0'`, and returns `pdfBuffer` as `application/pdf`.

---

## 8. UI Architecture & Responsive Layout Rules

### 8.1 Desktop & Mobile Layout
- **Navbar:** Full-width header (`h-14`) housing branding avatar (`/logo.png`), autosave status, template selector dropdown, dynamic palette pickers (`sidebarColor` for Timeline, `accentColor` for Modern Banner), Template Gallery trigger, Undo, Reset, Full-screen Preview, and Export PDF buttons.
- **Responsive Left Sidebar:** 2-column layout with category navigation strip (`w-44 xl:w-48`) and collapsible editor panel (`w-full lg:w-[420px] xl:w-[460px] 2xl:w-[500px]`) with no visible scrollbar (`no-scrollbar`).
- **Collapsible Editor Panel:** Desktop collapse toggle (`«`) allows full preview canvas expansion. Clicking any category tab on the rail automatically expands the editor.
- **Sidebar Tabs:** `basics`, `experience`, `education`, `skills`, `sections`, `review`, `import`.
- **Mobile Segmented Toggle:** For screens under `lg` (1024px), a segmented button switches between `[ Editor | Preview ]`.

### 8.2 Canvas Zoom & Export Isolation
- **Container Structure:**
  ```html
  <div id="preview-pane">
    <!-- Floating Zoom Pill (-, +, Fit, %) -->
    <div className="absolute top-4 right-4 ...">...</div>

    <!-- Zoom Wrapper with Scale Transform -->
    <div style={{ transform: `scale(${zoomScale / 100})` }} className="origin-top ...">
      <!-- Unscaled Resume Root -->
      <div id="resume">
        <ActiveTemplate data={data} />
      </div>
    </div>
  </div>
  ```
- **CRITICAL INVARIANT:** Never put CSS scale transforms directly on `#resume`. `#resume` must remain at its natural 816px width so that `onExport()` captures unscaled 1:1 markup.

### 8.3 Modals
- **`TemplateGalleryModal`:** Filterable modal displaying 12 SVG miniature previews with dynamic category counts: "All (12)", "Two-Column (7)", and "Single-Column (5)".
- **`ResumePreviewModal`:** Fullscreen modal with Escape key listener, zoom controls, native `window.print()` button, and `Export PDF` button.

---

## 9. Developer Recipes & Extension Guide

### How to Add a New Resume Template
1. Create `app/templates/{new-template}.tsx`.
2. Accept `{ data: ResumeData }` as props.
3. Use the dynamic multi-page packing pattern or multi-sheet container with `w-[816px] min-h-[1056px]` and `.resume-page`.
4. Add the template ID to `TemplateId` union in `app/types.ts`.
5. Add the metadata and SVG miniature to `TEMPLATES_CATALOG` in `app/components/TemplateGalleryModal.tsx`.
6. Import and register the component in `TEMPLATE_COMPONENTS` in `app/page.tsx`.
7. Verify static types with `npx tsc --noEmit`.

### How to Add a New Resume Field
1. Update `ResumeData` in `app/types.ts`.
2. Update `initialData` in `app/store.ts`.
3. Add form inputs to the corresponding tab in `app/page.tsx`.
4. Update the template renderers in `app/templates/*.tsx` to display the field.
5. Update prompt instructions in `app/lib/ai.ts` to transcribe and audit the field.
6. Verify with `npx tsc --noEmit`.

---

## 10. Verification & Quality Assurance Commands

Before finishing any task, run:
```bash
npx tsc --noEmit
```
Expected output: Exits cleanly with code 0 and zero error messages.