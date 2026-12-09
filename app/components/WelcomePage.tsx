"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Mail,
  ShieldCheck,
  Target,
  Upload,
  Zap,
} from "lucide-react";
import { TemplateId } from "../types";
import { TEMPLATES_CATALOG, TemplateMockup } from "./TemplateGalleryModal";

interface WelcomePageProps {
  onStartBuilding: () => void;
  onViewTemplates: () => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isParsing?: boolean;
  parseError?: string | null;
  hasExistingResume?: boolean;
  candidateName?: string;
}

const CURATED_TEMPLATES_PER_PAGE = 2;

const CORE_CAPABILITIES = [
  {
    id: "role-fit",
    title: "Check Role Fit & tailor without fluff",
    description:
      "Check your Role Fit percentage before making edits. Skip low-fit postings below 30%, or align your real experience to target roles without keyword stuffing.",
    icon: Target,
    iconBoxClass: "bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]",
    hoverBorderClass: "hover:border-[#2563EB]",
    hoverTextClass: "group-hover:text-[#2563EB]",
    activeBorderClass: "border-[#2563EB]",
  },
  {
    id: "cover-letters",
    title: "Cover letters & standout application emails",
    description:
      "Draft tailored cover letters and concise, human recruiter emails using your resume and optional job description, ready to open in Gmail.",
    icon: Mail,
    iconBoxClass: "bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]",
    hoverBorderClass: "hover:border-[#16A34A]",
    hoverTextClass: "group-hover:text-[#16A34A]",
    activeBorderClass: "border-[#16A34A]",
  },
  {
    id: "recruiter-feedback",
    title: "Brutal recruiter feedback before you apply",
    description:
      "Spot 10-second rejection red flags, jump straight to any bullet to edit, and upgrade weak claims into measurable outcomes.",
    icon: ShieldCheck,
    iconBoxClass: "bg-[#FFF1EB] border-[#FFD8B0] text-[#EA580B]",
    hoverBorderClass: "hover:border-[#EA580B]",
    hoverTextClass: "group-hover:text-[#EA580B]",
    activeBorderClass: "border-[#EA580B]",
  },
  {
    id: "layouts-privacy",
    title: "12 curated layouts & live privacy controls",
    description:
      "Import PDFs with links intact, hide phone, location, or website across both documents with one click, and export crisp Letter PDFs.",
    icon: FileText,
    iconBoxClass: "bg-[#F5F3FF] border-[#DDD6FE] text-[#7C3AED]",
    hoverBorderClass: "hover:border-[#7C3AED]",
    hoverTextClass: "group-hover:text-[#7C3AED]",
    activeBorderClass: "border-[#7C3AED]",
  },
] as const;

export function WelcomePage({
  onStartBuilding,
  onViewTemplates,
  onSelectTemplate,
  onImportFile,
  isParsing = false,
  parseError = null,
  hasExistingResume = false,
  candidateName = "",
}: WelcomePageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [templateFilter, setTemplateFilter] = useState<
    "all" | "single-column" | "two-column"
  >("all");
  const [templatePage, setTemplatePage] = useState(0);
  const [expandedCapabilities, setExpandedCapabilities] = useState<
    Record<string, boolean>
  >({});

  function toggleCapability(id: string) {
    setExpandedCapabilities(prev => ({ ...prev, [id]: !prev[id] }));
  }

  const showcasedTemplates = TEMPLATES_CATALOG.filter(t => {
    const isCurated = [
      "cupertino",
      "timeline",
      "harvard",
      "sapphire",
      "modern",
      "monogram",
    ].includes(t.id);
    if (!isCurated) return false;
    if (templateFilter === "all") return true;
    return t.category === templateFilter;
  });

  const totalTemplatePages = Math.max(
    1,
    Math.ceil(showcasedTemplates.length / CURATED_TEMPLATES_PER_PAGE),
  );
  const currentTemplatePage = Math.min(templatePage, totalTemplatePages - 1);
  const paginatedTemplates = showcasedTemplates.slice(
    currentTemplatePage * CURATED_TEMPLATES_PER_PAGE,
    (currentTemplatePage + 1) * CURATED_TEMPLATES_PER_PAGE,
  );

  function handleTemplateFilterChange(
    nextFilter: "all" | "single-column" | "two-column",
  ) {
    setTemplateFilter(nextFilter);
    setTemplatePage(0);
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B] font-body flex flex-col selection:bg-[#EFF6FF] selection:text-[#2563EB] w-full overflow-x-hidden">
      {/* Hidden File Input for Direct Ingestion */}
      <input
        id="welcome-file-input"
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md"
        className="hidden"
        onChange={onImportFile}
      />

      {/* Top Navigation */}
      <header className="h-16 bg-white border-b border-[#E4E4E7] px-3.5 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30 w-full min-w-0">
        <div
          onClick={() => {
            if (typeof window !== "undefined")
              window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center gap-2 cursor-pointer group shrink-0 min-w-0"
          title="ResumeForge AI Home"
        >
          <img
            src="/logo.png"
            alt="ResumeForge AI"
            className="h-8 w-auto sm:h-10 object-contain shrink-0 group-hover:opacity-90 transition"
          />
          <span className="font-bold text-sm sm:text-lg font-display tracking-tight text-[#18181B] group-hover:text-[#2563EB] transition truncate hidden sm:inline">
            ResumeForge AI
          </span>
        </div>

        {/* Center: Top Navigation Modes */}
        <div className="hidden md:flex items-center bg-[#F4F4F5] border border-[#E4E4E7] p-1 rounded-lg text-xs font-semibold select-none">
          <a
            href="/studio"
            onClick={e => {
              e.preventDefault();
              onStartBuilding();
            }}
            className="px-4 py-1.5 rounded-md text-[#52525B] hover:text-[#18181B] transition cursor-pointer"
          >
            Studio
          </a>
          <a
            href="/templates"
            onClick={e => {
              e.preventDefault();
              onViewTemplates();
            }}
            className="px-4 py-1.5 rounded-md text-[#52525B] hover:text-[#18181B] transition cursor-pointer"
          >
            Templates
          </a>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {hasExistingResume && (
            <a
              href="/studio"
              onClick={e => {
                e.preventDefault();
                onStartBuilding();
              }}
              className="text-xs font-semibold text-[#52525B] hover:text-[#18181B] transition px-3 py-1.5 rounded-lg hover:bg-[#F4F4F5] hidden sm:flex items-center gap-1.5 cursor-pointer"
            >
              <span>Resume Draft</span>
            </a>
          )}
          <a
            href="/studio"
            onClick={e => {
              e.preventDefault();
              onStartBuilding();
            }}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white px-3 sm:px-4 py-2 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span><span className="hidden xs:inline">Open </span>Studio</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-8 py-6 sm:py-16 flex flex-col gap-12 sm:gap-24 min-w-0">
        {/* Hero Section */}
        <div className="flex flex-col gap-6 sm:gap-8 text-center items-center max-w-3xl mx-auto pt-2 sm:pt-8 w-full min-w-0">
          <div className="flex flex-col gap-3 sm:gap-4 w-full min-w-0">
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-display text-[#18181B] tracking-tight leading-[1.15] break-words">
              Forge Resumes Engineered for Modern ATS
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed break-words px-1 sm:px-0">
              Most resumes get filtered out because they list passive tasks
              instead of measurable impact. ResumeForge audits your bullets,
              tailors your experience to any job description without fabricating
              claims, and exports print-perfect Letter PDFs.
            </p>
          </div>

          {/* Returning User Draft Banner */}
          {hasExistingResume && (
            <div className="w-full max-w-md bg-white border border-[#E4E4E7] rounded-lg p-3 sm:p-3.5 shadow-docu-subtle flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-left transition hover:border-[#2563EB] min-w-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 shrink-0" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#18181B] truncate font-display" title={candidateName}>
                    {candidateName?.trim()
                      ? `${candidateName}'s Resume Draft`
                      : "Saved Resume in Progress"}
                  </div>
                  <div className="text-[11px] text-[#71717A]">
                    <span>Saved locally in browser (24h)</span>
                  </div>
                </div>
              </div>
              <a
                href="/studio"
                onClick={e => {
                  e.preventDefault();
                  onStartBuilding();
                }}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center justify-center gap-1 shrink-0 cursor-pointer text-center"
              >
                <span>Continue</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Hero CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
            <a
              href="/studio"
              onClick={e => {
                e.preventDefault();
                onStartBuilding();
              }}
              className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white px-7 py-3 rounded-lg text-sm font-bold font-display shadow-docu-subtle hover:shadow-docu-medium transition flex items-center justify-center gap-2 cursor-pointer text-center"
            >
              <span>Start Building</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>

            <label
              htmlFor="welcome-file-input"
              className="w-full sm:w-auto bg-white hover:bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7] hover:border-[#D4D4D8] px-6 py-3 rounded-lg text-sm font-semibold font-display transition flex items-center justify-center gap-2 cursor-pointer shadow-docu-subtle select-none text-center"
            >
              {isParsing ? (
                <div className="w-4 h-4 border-2 border-[#E4E4E7] border-t-[#2563EB] rounded-full animate-spin shrink-0" />
              ) : (
                <Upload className="w-4 h-4 text-[#52525B] shrink-0" />
              )}
              <span>
                {isParsing ? "Importing Resume..." : "Upload Existing Resume"}
              </span>
            </label>
          </div>

          {parseError && (
            <div className="w-full max-w-md bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3 text-xs text-[#DC2626] text-center font-medium">
              {parseError}
            </div>
          )}

          <p className="text-xs text-[#71717A] text-center max-w-sm sm:max-w-none px-2">
            Zero sign-up required. Your resume stays private in your browser.
          </p>

          {/* Interactive Studio Preview Mockup Frame */}
          <div className="w-full mt-4 bg-white border border-[#E4E4E7] rounded-xl shadow-docu-medium overflow-hidden text-left min-w-0">
            {/* Window Chrome */}
            <div className="h-10 bg-[#F4F4F5] border-b border-[#E4E4E7] px-3 sm:px-4 flex items-center justify-between min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                </div>
                <span className="text-[11px] font-mono text-[#71717A] ml-1 sm:ml-2 truncate">
                  resumeforge-studio.local
                </span>
              </div>
            </div>

            {/* Studio Workspace Simulation */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[320px] bg-[#FAFAFA] min-w-0">
              {/* Left Column: Editor Controls Mockup */}
              <div className="md:col-span-5 bg-white border-b md:border-b-0 md:border-r border-[#E4E4E7] p-3 sm:p-4 flex flex-col gap-3 min-w-0">
                <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
                  <span className="text-xs font-bold font-display text-[#18181B]">
                    Editor Sections
                  </span>
                  <span className="text-[10px] font-mono font-medium text-[#16A34A] bg-[#F0FDF4] px-1.5 py-0.5 rounded border border-[#BBF7D0]">
                    ATS Score: 94/100
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="p-2.5 rounded-lg bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#18181B]">
                      Work Experience
                    </span>
                    <span className="text-[10px] text-[#52525B]">3 Roles</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#E4E4E7] flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#18181B]">
                        Senior Product Engineer
                      </span>
                      <span className="text-[10px] text-[#71717A]">
                        2022 — Present
                      </span>
                    </div>
                    <p className="text-[11px] text-[#52525B] line-clamp-2">
                      Spearheaded migration to serverless API architecture,
                      reducing p99 latency by 42% across 1.2M daily queries.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] min-w-0 flex-1">
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Tailored for Senior Staff Engineer</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#2563EB] shrink-0">
                      Match: 96%
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Letter Canvas Simulation */}
              <div className="md:col-span-7 p-3 sm:p-6 flex items-center justify-center bg-[#F4F4F5] overflow-x-auto min-w-0">
                <div className="w-full max-w-[380px] bg-white border border-[#E4E4E7] rounded shadow-docu-subtle p-4 sm:p-5 flex flex-col gap-3 min-w-0">
                  <div className="border-b border-[#E4E4E7] pb-2.5">
                    <div className="text-sm font-extrabold font-display text-[#18181B]">
                      ALEX CHEN
                    </div>
                    <div className="text-[10px] text-[#52525B] font-medium">
                      Staff Software Engineer • San Francisco, CA •
                      alex.chen@example.com
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#18181B] border-b border-[#F4F4F5] pb-0.5">
                      Experience
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-[10px] font-bold text-[#18181B]">
                        Principal Infrastructure Lead
                      </span>
                      <span className="text-[9px] text-[#71717A]">
                        2022 — Present
                      </span>
                    </div>
                    <ul className="text-[9px] text-[#52525B] list-disc ml-3 space-y-0.5">
                      <li>
                        Architected distributed event ingestion cluster
                        processing 8.4B monthly events.
                      </li>
                      <li>
                        Cut AWS egress costs by $310K/year through automated
                        zonal caching.
                      </li>
                    </ul>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#18181B] border-b border-[#F4F4F5] pb-0.5">
                      Core Competencies
                    </div>
                    <div className="text-[9px] text-[#52525B]">
                      Distributed Systems, TypeScript, Go, Kubernetes, Kafka,
                      Next.js, Cloud Architecture
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Core Capabilities Section (2x2 Grid) */}
        <div className="flex flex-col gap-8 max-w-5xl mx-auto w-full">
          <div className="text-center flex flex-col gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#18181B] tracking-tight">
              Everything you need to land top-tier interviews.
            </h2>
            <p className="text-sm text-[#52525B] max-w-xl mx-auto">
              Engineered specifically to solve the structural and content flaws
              that cause 75% of qualified resumes to be rejected.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 md:gap-5 pt-2">
            {CORE_CAPABILITIES.map(cap => {
              const Icon = cap.icon;
              const isOpen = !!expandedCapabilities[cap.id];
              return (
                <div
                  key={cap.id}
                  className={`rounded-lg bg-white border shadow-docu-subtle ${cap.hoverBorderClass} hover:shadow-docu-medium transition-all duration-200 group ${
                    isOpen
                      ? `${cap.activeBorderClass} md:border-[#E4E4E7]`
                      : "border-[#E4E4E7]"
                  }`}
                >
                  {/* Mobile clickable header trigger; static layout on md+ */}
                  <button
                    type="button"
                    onClick={() => toggleCapability(cap.id)}
                    aria-expanded={isOpen}
                    aria-controls={`capability-desc-${cap.id}`}
                    className="w-full flex items-center md:items-start gap-3.5 md:gap-4 p-4 md:p-6 text-left cursor-pointer md:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30 rounded-lg"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${cap.iconBoxClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-sm sm:text-base font-bold text-[#18181B] font-display ${cap.hoverTextClass} transition`}
                        >
                          {cap.title}
                        </h3>
                        <ChevronDown
                          className={`w-4 h-4 text-[#71717A] shrink-0 transition-transform duration-200 md:hidden ${
                            isOpen ? "rotate-180 text-[#18181B]" : ""
                          }`}
                        />
                      </div>
                      <p
                        id={`capability-desc-${cap.id}`}
                        className={`text-sm text-[#52525B] leading-relaxed ${
                          isOpen ? "block pt-1" : "hidden"
                        } md:block md:pt-0`}
                      >
                        {cap.description}
                      </p>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 Step Continuous Pipeline */}
        <div className="flex flex-col gap-4 max-w-5xl mx-auto w-full">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B] font-display">
              Workflow Overview
            </h2>
            <span className="text-xs font-mono font-medium text-[#71717A]">
              Continuous 4 Step Pipeline
            </span>
          </div>

          <div className="bg-white border border-[#E4E4E7] rounded-lg shadow-docu-subtle divide-y sm:divide-y-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 lg:divide-x divide-[#E4E4E7] overflow-hidden">
            {/* Stage 01 */}
            <div className="p-5 flex flex-col gap-2.5 group hover:bg-[#FAFAFA] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2563EB]">
                    01
                  </span>
                  <span className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">
                    Ingest
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#A1A1AA] hidden lg:block" />
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Upload or paste
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Import PDFs, Word docs, or raw text with header links intact, or
                start fresh with 24-hour local draft saving.
              </p>
            </div>

            {/* Stage 02 */}
            <div className="p-5 flex flex-col gap-2.5 group hover:bg-[#FAFAFA] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2563EB]">
                    02
                  </span>
                  <span className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">
                    Format
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#A1A1AA] hidden lg:block" />
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Choose your layout
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Select from 12 single and two-column Letter layouts, customize
                colors, and toggle contact visibility across documents.
              </p>
            </div>

            {/* Stage 03 */}
            <div className="p-5 flex flex-col gap-2.5 group hover:bg-[#FAFAFA] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2563EB]">
                    03
                  </span>
                  <span className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">
                    Refine
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#A1A1AA] hidden lg:block" />
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Check fit &amp; sharpen
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Check Role Fit %, get a Tough Love Roast, or generate a matching
                cover letter in Executive, Concise, or Technical tone.
              </p>
            </div>

            {/* Stage 04 */}
            <div className="p-5 flex flex-col gap-2.5 group hover:bg-[#FAFAFA] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2563EB]">
                    04
                  </span>
                  <span className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">
                    Apply
                  </span>
                </div>
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Export &amp; apply via email
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Download print-perfect Resume and Cover Letter PDFs and open a
                pre-drafted application email in Gmail.
              </p>
            </div>
          </div>
        </div>

        {/* Curated Templates Showcase Section */}
        <div className="flex flex-col gap-5 max-w-5xl mx-auto w-full min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B] font-display">
                Curated Templates
              </h2>
              {/* Category Filter Pills */}
              <div className="flex items-center gap-1 bg-[#F4F4F5] border border-[#E4E4E7] p-0.5 rounded-lg text-xs font-semibold overflow-x-auto no-scrollbar max-w-full">
                <button
                  type="button"
                  onClick={() => handleTemplateFilterChange("all")}
                  className={`px-3 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                    templateFilter === "all"
                      ? "bg-white text-[#18181B] shadow-docu-subtle font-bold"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => handleTemplateFilterChange("single-column")}
                  className={`px-3 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                    templateFilter === "single-column"
                      ? "bg-white text-[#18181B] shadow-docu-subtle font-bold"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Single-Column
                </button>
                <button
                  type="button"
                  onClick={() => handleTemplateFilterChange("two-column")}
                  className={`px-3 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                    templateFilter === "two-column"
                      ? "bg-white text-[#18181B] shadow-docu-subtle font-bold"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Two-Column
                </button>
              </div>
            </div>

            <a
              href="/templates"
              onClick={e => {
                e.preventDefault();
                onViewTemplates();
              }}
              className="text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <span>View All Templates</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {paginatedTemplates.map(template => (
              <div
                key={template.id}
                onClick={() => onSelectTemplate(template.id)}
                className="bg-white border border-[#E4E4E7] hover:border-[#2563EB] rounded-lg p-4 flex flex-col justify-between gap-3.5 shadow-docu-subtle hover:shadow-docu-medium hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group"
              >
                {/* Visual Thumbnail */}
                <div className="w-full h-48 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] overflow-hidden p-2 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  <TemplateMockup templateId={template.id} />
                </div>

                {/* Card Meta Details */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold font-display text-[#18181B] group-hover:text-[#2563EB] transition truncate">
                      {template.name}
                    </h3>
                    <span className="text-[10px] font-mono font-medium text-[#71717A] bg-[#F4F4F5] px-1.5 py-0.5 rounded border border-[#E4E4E7]">
                      {template.category === "single-column"
                        ? "1-Col"
                        : "2-Col"}
                    </span>
                  </div>

                  <p className="text-xs text-[#52525B] line-clamp-1 leading-relaxed">
                    {template.subtitle || template.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onSelectTemplate(template.id);
                  }}
                  className="w-full bg-[#FAFAFA] group-hover:bg-[#2563EB] text-[#18181B] group-hover:text-white border border-[#E4E4E7] group-hover:border-[#2563EB] py-2 rounded-lg text-xs font-bold font-display transition cursor-pointer text-center"
                >
                  Use Template
                </button>
              </div>
            ))}
          </div>

          {totalTemplatePages > 1 && (
            <nav
              aria-label="Curated templates pagination"
              className="flex items-center justify-between gap-3 pt-1"
            >
              <span className="text-xs font-medium text-[#52525B]">
                Showing{" "}
                <span className="font-semibold text-[#18181B]">
                  {currentTemplatePage * CURATED_TEMPLATES_PER_PAGE + 1}
                  {"–"}
                  {Math.min(
                    (currentTemplatePage + 1) * CURATED_TEMPLATES_PER_PAGE,
                    showcasedTemplates.length,
                  )}
                </span>{" "}
                of {showcasedTemplates.length}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setTemplatePage(prev => Math.max(0, prev - 1))
                  }
                  disabled={currentTemplatePage === 0}
                  title="Previous templates"
                  aria-label="Previous templates page"
                  className="h-9 px-2.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#E4E4E7] disabled:hover:text-[#18181B] transition flex items-center gap-1 cursor-pointer shadow-docu-subtle"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                <div className="flex items-center gap-1 bg-[#F4F4F5] border border-[#E4E4E7] p-0.5 rounded-lg">
                  {Array.from({ length: totalTemplatePages }, (_, idx) => {
                    const isActive = idx === currentTemplatePage;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setTemplatePage(idx)}
                        aria-label={`Page ${idx + 1}`}
                        aria-current={isActive ? "page" : undefined}
                        className={`w-8 h-8 rounded-md text-xs font-bold transition cursor-pointer ${
                          isActive
                            ? "bg-white text-[#18181B] shadow-docu-subtle"
                            : "text-[#52525B] hover:text-[#18181B]"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setTemplatePage(prev =>
                      Math.min(totalTemplatePages - 1, prev + 1),
                    )
                  }
                  disabled={currentTemplatePage >= totalTemplatePages - 1}
                  title="Next templates"
                  aria-label="Next templates page"
                  className="h-9 px-2.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:border-[#2563EB] hover:text-[#2563EB] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#E4E4E7] disabled:hover:text-[#18181B] transition flex items-center gap-1 cursor-pointer shadow-docu-subtle"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </nav>
          )}
        </div>

        {/* Bottom Call to Action Banner */}
        <div className="bg-[#18181B] text-white rounded-xl p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-docu-medium border border-[#27272A]">
          <div className="flex flex-col gap-1.5 text-center sm:text-left">
            <h3 className="text-lg sm:text-xl font-bold font-display">
              Ready to build a resume that actually lands interviews?
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-lg">
              Open the studio, refine your bullets, and export an
              application-ready PDF in minutes.
            </p>
          </div>

          <a
            href="/studio"
            onClick={e => {
              e.preventDefault();
              onStartBuilding();
            }}
            className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-7 py-3 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition shrink-0 cursor-pointer active:scale-95 text-center inline-block"
          >
            Open Studio
          </a>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4E4E7] bg-white py-8 px-4 sm:px-8 text-center text-xs text-[#52525B]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="ResumeForge AI"
              className="h-6 w-auto sm:h-7 object-contain"
            />
            <span className="font-bold text-sm sm:text-base text-[#18181B] font-display">
              ResumeForge AI
            </span>
          </div>
          <span>
            <a
              href="https://www.linkedin.com/in/olaoluwa-ajibade"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#18181B] hover:text-[#2563EB] transition-colors"
            >
              D'Maker Inc
            </a>{" "}
            • All rights reserved. Copyright © {new Date().getFullYear()}.
          </span>
        </div>
      </footer>
    </div>
  );
}
