"use client";

import React, { useRef, useState } from "react";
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

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B] font-body flex flex-col selection:bg-[#EFF6FF] selection:text-[#2563EB]">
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
      <header className="h-16 bg-white border-b border-[#E4E4E7] px-4 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30">
        <div
          onClick={() => {
            if (typeof window !== "undefined")
              window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center gap-2 cursor-pointer group shrink-0"
          title="ResumeForge AI Home"
        >
          <img
            src="/logo.png"
            alt="ResumeForge AI"
            className="h-9 w-auto sm:h-10 object-contain shrink-0 group-hover:opacity-90 transition"
          />
          <span className="font-bold text-base sm:text-lg font-display tracking-tight text-[#18181B] group-hover:text-[#2563EB] transition">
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
        <div className="flex items-center gap-3 shrink-0">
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
            className="bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white px-4 py-2 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>Open Studio</span>
            <svg
              className="w-3.5 h-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </a>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-16 flex flex-col gap-16 sm:gap-24">
        {/* Hero Section */}
        <div className="flex flex-col gap-8 text-center items-center max-w-3xl mx-auto pt-4 sm:pt-8">
          <div className="flex flex-col gap-4">
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold font-display text-[#18181B] tracking-tight leading-[1.12]">
              Forge Resumes Engineered for Modern ATS
            </h1>
            <p className="text-base sm:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed">
              Most resumes get filtered out because they list passive tasks
              instead of measurable impact. ResumeForge audits your bullets,
              tailors your experience to any job description without fabricating
              claims, and exports print-perfect Letter PDFs.
            </p>
          </div>

          {/* Returning User Draft Banner */}
          {hasExistingResume && (
            <div className="w-full max-w-md bg-white border border-[#E4E4E7] rounded-lg p-3.5 shadow-docu-subtle flex items-center justify-between gap-3 text-left transition hover:border-[#2563EB]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0] flex items-center justify-center shrink-0">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#18181B] truncate font-display">
                    {candidateName?.trim()
                      ? `${candidateName}'s Resume Draft`
                      : "Saved Resume in Progress"}
                  </div>
                  <div className="text-[11px] text-[#71717A]">
                    <span>Saved locally in browser</span>
                  </div>
                </div>
              </div>
              <a
                href="/studio"
                onClick={e => {
                  e.preventDefault();
                  onStartBuilding();
                }}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>Continue</span>
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
            </div>
          )}

          {/* Hero CTAs */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <a
              href="/studio"
              onClick={e => {
                e.preventDefault();
                onStartBuilding();
              }}
              className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white px-7 py-3 rounded-lg text-sm font-bold font-display shadow-docu-subtle hover:shadow-docu-medium transition flex items-center justify-center gap-2 cursor-pointer text-center"
            >
              <span>Start Building</span>
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </a>

            <label
              htmlFor="welcome-file-input"
              className="w-full sm:w-auto bg-white hover:bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7] hover:border-[#D4D4D8] px-6 py-3 rounded-lg text-sm font-semibold font-display transition flex items-center justify-center gap-2 cursor-pointer shadow-docu-subtle select-none"
            >
              {isParsing ? (
                <div className="w-4 h-4 border-2 border-[#E4E4E7] border-t-[#2563EB] rounded-full animate-spin shrink-0" />
              ) : (
                <svg
                  className="w-4 h-4 text-[#52525B]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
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

          <p className="text-xs text-[#71717A]">
            Zero sign-up required. Your resume stays private in your browser.
          </p>

          {/* Interactive Studio Preview Mockup Frame */}
          <div className="w-full mt-4 bg-white border border-[#E4E4E7] rounded-xl shadow-docu-medium overflow-hidden text-left">
            {/* Window Chrome */}
            <div className="h-10 bg-[#F4F4F5] border-b border-[#E4E4E7] px-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#E4E4E7]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#E4E4E7]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#E4E4E7]" />
                <span className="text-[11px] font-mono text-[#71717A] ml-2">
                  resumeforge-studio.local
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-[#52525B]">
                <span className="hidden sm:inline">Letter (816 × 1056)</span>
                <span className="text-[#2563EB] font-bold">100% Zoom</span>
              </div>
            </div>

            {/* Studio Workspace Simulation */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[320px] bg-[#FAFAFA]">
              {/* Left Column: Editor Controls Mockup */}
              <div className="md:col-span-5 bg-white border-b md:border-b-0 md:border-r border-[#E4E4E7] p-4 flex flex-col gap-3">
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
                  <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                      <span>Tailored for Senior Staff Engineer</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#2563EB]">
                      Match: 96%
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Letter Canvas Simulation */}
              <div className="md:col-span-7 p-4 sm:p-6 flex items-center justify-center bg-[#F4F4F5]">
                <div className="w-full max-w-[380px] bg-white border border-[#E4E4E7] rounded shadow-docu-subtle p-5 flex flex-col gap-3">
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            {/* Feature 1: Target Job Tailoring */}
            <div className="flex items-start gap-4 p-6 rounded-lg bg-white border border-[#E4E4E7] shadow-docu-subtle hover:border-[#2563EB] hover:shadow-docu-medium transition-all duration-200 group">
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <circle cx="12" cy="12" r="6" strokeWidth="2" />
                  <circle cx="12" cy="12" r="2" strokeWidth="2" />
                </svg>
              </div>
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#18181B] font-display group-hover:text-[#2563EB] transition">
                  Tailor to any job posting in seconds
                </h3>
                <p className="text-sm text-[#52525B] leading-relaxed">
                  Paste a job description to pinpoint missing keywords,
                  calculate your match score, and align your bullets to what
                  recruiters are actually screening for.
                </p>
              </div>
            </div>

            {/* Feature 2: Tough Love Roast */}
            <div className="flex items-start gap-4 p-6 rounded-lg bg-white border border-[#E4E4E7] shadow-docu-subtle hover:border-[#EA580B] hover:shadow-docu-medium transition-all duration-200 group">
              <div className="w-10 h-10 rounded-lg bg-[#FFF1EB] border border-[#FFD8B0] text-[#EA580B] flex items-center justify-center shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#18181B] font-display group-hover:text-[#EA580B] transition">
                  Brutal recruiter feedback before you apply
                </h3>
                <p className="text-sm text-[#52525B] leading-relaxed">
                  Spot 10 second rejection red flags and eliminate vague fluff
                  with concrete, metric-backed bullet upgrades.
                </p>
              </div>
            </div>

            {/* Feature 3: Real-Time Dual-Pane Studio */}
            <div className="flex items-start gap-4 p-6 rounded-lg bg-white border border-[#E4E4E7] shadow-docu-subtle hover:border-[#7C3AED] hover:shadow-docu-medium transition-all duration-200 group">
              <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] flex items-center justify-center shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#18181B] font-display group-hover:text-[#7C3AED] transition">
                  Real-time editor with instant visual feedback
                </h3>
                <p className="text-sm text-[#52525B] leading-relaxed">
                  Edit on the left, watch the Letter canvas update on the right.
                  Dictate accomplishments hands-free, issue custom AI
                  instructions, and roll back any edit with 25-step undo.
                </p>
              </div>
            </div>

            {/* Feature 4: Curated Layouts & PDF */}
            <div className="flex items-start gap-4 p-6 rounded-lg bg-white border border-[#E4E4E7] shadow-docu-subtle hover:border-[#7C3AED] hover:shadow-docu-medium transition-all duration-200 group">
              <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] flex items-center justify-center shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#18181B] font-display group-hover:text-[#7C3AED] transition">
                  12 curated layouts with zero page-split clipping
                </h3>
                <p className="text-sm text-[#52525B] leading-relaxed">
                  Clean single and two-column formats built to ATS standards.
                  Dynamic page packing guarantees bullet points never get sliced
                  awkwardly across page breaks.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Stage Continuous Pipeline */}
        <div className="flex flex-col gap-4 max-w-5xl mx-auto w-full">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B] font-display">
              Workflow Overview
            </h2>
            <span className="text-xs font-mono font-medium text-[#71717A]">
              Continuous 4-Stage Pipeline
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
                <svg
                  className="w-3.5 h-3.5 text-[#A1A1AA] hidden lg:block"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Upload or paste
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Ingest existing PDFs, Word docs, or raw text. Every role and
                bullet point is extracted verbatim with zero truncation.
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
                <svg
                  className="w-3.5 h-3.5 text-[#A1A1AA] hidden lg:block"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Choose your layout
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Select from 12 single and two-column layouts engineered for
                standard Letter dimensions and machine parsers.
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
                <svg
                  className="w-3.5 h-3.5 text-[#A1A1AA] hidden lg:block"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Audit and sharpen
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Score your ATS readiness, add measurable business outcomes, and
                apply surgical 1-click rewrites.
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
                    Export
                  </span>
                </div>
              </div>
              <h3 className="text-sm font-bold text-[#18181B] font-display tracking-tight group-hover:text-[#2563EB] transition-colors">
                Compile clean PDF
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Generate unscaled Letter PDFs via headless Chromium with zero
                margin drift, watermarks, or paywalls.
              </p>
            </div>
          </div>
        </div>

        {/* Curated Templates Showcase Section */}
        <div className="flex flex-col gap-5 max-w-5xl mx-auto w-full">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525B] font-display">
                Curated Templates
              </h2>
              {/* Category Filter Pills */}
              <div className="flex items-center gap-1 bg-[#F4F4F5] border border-[#E4E4E7] p-0.5 rounded-lg text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTemplateFilter("all")}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
                    templateFilter === "all"
                      ? "bg-white text-[#18181B] shadow-docu-subtle font-bold"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateFilter("single-column")}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
                    templateFilter === "single-column"
                      ? "bg-white text-[#18181B] shadow-docu-subtle font-bold"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Single-Column
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateFilter("two-column")}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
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
              className="text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View All Templates</span>
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {showcasedTemplates.map(template => (
              <div
                key={template.id}
                onClick={() => onSelectTemplate(template.id)}
                className="bg-white border border-[#E4E4E7] hover:border-[#2563EB] rounded-lg p-4 flex flex-col justify-between gap-3.5 shadow-docu-subtle hover:shadow-docu-medium transition-all duration-200 cursor-pointer group"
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
        </div>

        {/* Bottom Call to Action Banner */}
        <div className="bg-[#18181B] text-white rounded-xl p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-docu-medium border border-[#27272A]">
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
