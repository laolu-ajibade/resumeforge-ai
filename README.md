# ResumeForge AI

A modern, AI-augmented resume builder built with **Next.js 14 (App Router)**, **TypeScript**, **Zustand**, and **Tailwind CSS**. Featuring real-time side-by-side editing, curated typographic templates, Gemini-powered content refinement, automatic document parsing, and pixel-perfect PDF export via Puppeteer.

---

## Features

- **Live Dual-Pane Editor**: Edit basics, headline, and summary with instant visual feedback on an 8.5" × 11" Letter page layout.
- **Curated Templates**:
  - **Executive Timeline (2-Column)**: Professional dual-column layout featuring a customizable dark sidebar, initials monogram badge, and vertical timeline milestone nodes.
  - **Cupertino (Sans)**: Sleek, contemporary minimalist single-column design.
  - **Harvard (Serif)**: Traditional, ATS-friendly Ivy League serif layout.
- **True Multi-Page Visual Rendering**: Supports 1-page, 2-page, and multi-page resumes as distinct A4/Letter sheets with clean page breaks.
- **Multimodal Resume Parser & Ingestion**: Upload multi-column or single-column `.pdf` and `.txt` files. AI parses all bullet points and details verbatim with zero mangling and auto-detects layout styles and theme colors.
- **Comprehensive Section Editing**: Full manual editing controls across all sections—Basics, Experience, Education, Skills, and Additional Sections (Languages, References, Certifications, Other Experience).
- **AI Review Hub**: On-demand resume audit providing quality scores (Overall, Metrics, Clarity, ATS) and itemized before/after cards with 1-click surgical replacement.
- **Pixel-Perfect PDF Export**: Headless Chrome rendering via **Puppeteer** with CSS print-break rules producing pristine, multi-page printable PDFs.
- **Undo / State History**: State management powered by **Zustand** tracking up to 25 historical edits.

---

## Tech Stack

| Layer                       | Technology                                                                    |
| --------------------------- | ----------------------------------------------------------------------------- |
| **Framework**               | [Next.js 14](https://nextjs.org/) (App Router)                                |
| **Frontend**                | [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| **Styling**                 | [Tailwind CSS](https://tailwindcss.com/)                                      |
| **State Management**        | [Zustand](https://github.com/pmndrs/zustand)                                  |
| **AI Engine**               | [Google Gemini 3.5 Flash Lite](https://ai.google.dev/) / OpenRouter           |
| **PDF Extraction & Export** | [unpdf](https://github.com/unjs/unpdf), [Puppeteer](https://pptr.dev/)        |

---

## Project Structure

```text
resume-next/
├── app/
│   ├── api/
│   │   ├── chat/route.ts        # Conversational resume editor
│   │   ├── export/route.ts      # Puppeteer headless multi-page PDF generation
│   │   ├── parse/route.ts       # Verbatim multimodal document & paste parser
│   │   └── review/route.ts      # Resume audit & structured suggestions
│   ├── lib/
│   │   └── ai.ts                # AI client with provider cascade & timeouts
│   ├── templates/
│   │   ├── timeline.tsx         # 2-column executive timeline template
│   │   ├── cupertino.tsx        # Modern sans-serif template
│   │   └── harvard.tsx          # Academic & corporate serif template
│   ├── layout.tsx               # Root document layout with Tailwind script
│   ├── page.tsx                 # Split-screen editor and live preview UI
│   ├── store.ts                 # Zustand store, sample data, and undo buffer
│   └── types.ts                 # TypeScript type definitions for resume schema
├── .env.example                 # Example environment variables
├── package.json                 # Project scripts and dependencies
└── tsconfig.json                # TypeScript compiler configuration
```

---

## Getting Started

### Prerequisites

- **Node.js**: `v18.17.0` or later (Node 20+ recommended)
- **npm** (or `pnpm` / `yarn`)
- **Google Gemini API Key**: Obtain a key from [Google AI Studio](https://aistudio.google.com/).

### 1. Clone & Install Dependencies

```bash
cd resume-next
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file:

```env
# AI Provider: "gemini" | "openrouter"
API_PROVIDER=gemini

# Google Gemini (Free tier available on AI Studio)
GEMINI_KEY=your_gemini_api_key_here
GEMINI_TEXT_MODEL="gemini-3.5-flash-lite"
GEMINI_VISION_MODEL="gemini-3.5-flash-lite"

# OpenRouter (Optional backup)
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_TEXT_MODEL="openrouter/free"
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
npm run build
npm start
```

---

## Usage Guide

### 1. Ingesting an Existing Resume

- Go to the **Import** tab.
- **Option A (File Upload)**: Choose your `.pdf` or `.txt` resume. Multimodal Gemini extracts every role, company, date, degree, and bullet point verbatim, and automatically detects if your resume uses the 2-column timeline layout.
- **Option B (Paste)**: Paste plain text or Markdown directly to transcribe it into structured sections.

### 2. Editing Resume Sections

Use the left sidebar tabs to edit:

- **Basics**: Name, Headline, Email, Phone, Location, and Summary.
- **Experience**: Reorder, add, or delete roles, adjust start/end dates, and manage bullet points.
- **Education**: Manage schools, degrees, and dates.
- **Skills**: Manage categories and comma-separated tags.
- **Sections**: Add or edit additional sections (Languages, References, Certifications, Other Experience).

### 3. AI Review & Audit Hub

- Switch to the **AI Review** tab and click **Audit Resume**.
- Inspect your overall score breakdown (Metrics, Clarity, ATS readability).
- Review actionable suggestion cards with Before/After diffs and click **Apply with AI** to surgically update specific bullets, or refine them manually.

### 4. Template Selection & PDF Export

- Choose between **Executive Timeline (2-Column)**, **Cupertino (Sans)**, and **Harvard (Serif)**.
- If using Timeline, use the color picker in the top toolbar to adjust the sidebar hue.
- Click **Export PDF** to download a high-resolution, print-ready multi-page PDF.

---

## TODO

- **Email Provider Preference in Profile Settings**: Move the email provider selection out of the Apply via Email modal into user Profile Settings once user profiles are implemented. Default to **Gmail** until the user sets a different preferred provider in their profile.
- **Hiring Team & Outreach (Temporarily Disabled)**: The Hiring Team discovery, LinkedIn/Google X-ray search, and outreach generation UI in `StudioEditor.tsx` (`HiringTeamDiscoveryModal`) is commented out for now. Re-enable when ready to revisit outreach workflows.

---

## License

This project is open source and available under the [MIT License](LICENSE).
