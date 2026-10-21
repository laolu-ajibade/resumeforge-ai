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
    <div className="min-h-screen bg-[#F5F8FC] text-[#152747] font-body flex flex-col selection:bg-[#E8EEFF] selection:text-[#2855D9]">
      {/* Hidden File Input for Direct Ingestion */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md"
        className="hidden"
        onChange={onImportFile}
      />

      {/* Top Navigation */}
      <header className="h-16 bg-white border-b border-[#DFE6F0] px-3.5 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30 gap-2">
        <div
          onClick={() => {
            if (typeof window !== "undefined")
              window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group shrink-0 min-w-0"
          title="ResumeForge AI Home"
        >
          <img
            src="/logo.png"
            alt="ResumeForge AI"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain shrink-0 group-hover:opacity-90 transition"
          />
          <span className="font-bold text-xs xs:text-sm sm:text-base font-display tracking-tight text-[#152747] group-hover:text-[#2855D9] transition truncate">
            ResumeForge AI
          </span>
        </div>

        {/* Center: Top Navigation Modes (Tablet & Desktop segmented pill) */}
        <div className="hidden md:flex items-center bg-[#F0F4F9] border border-[#DFE6F0] p-1 rounded-xl text-xs font-semibold select-none">
          <button
            onClick={onStartBuilding}
            className="px-3.5 sm:px-4 py-1.5 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer"
          >
            Studio
          </button>
          <button
            onClick={onViewTemplates}
            className="px-3.5 sm:px-4 py-1.5 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer"
          >
            Templates
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {hasExistingResume && (
            <button
              onClick={onStartBuilding}
              className="text-xs font-semibold text-[#526176] hover:text-[#152747] transition px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-[#F0F4F9] hidden sm:flex items-center gap-1.5 cursor-pointer"
            >
              <span>Resume Draft</span>
            </button>
          )}
          <button
            onClick={onStartBuilding}
            className="bg-[#2855D9] hover:bg-[#2148BC] active:scale-[0.98] text-white px-3 sm:px-4 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>
              <span className="hidden xs:inline">Open </span>Studio
            </span>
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
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-8 py-6 sm:py-14 flex flex-col gap-12 sm:gap-16">
        {/* Hero Section */}
        <div className="flex flex-col gap-4 sm:gap-6 text-center items-center max-w-3xl mx-auto pt-2 sm:pt-4">
          {/* Headline & Value Proposition */}
          <div className="flex flex-col gap-2.5 sm:gap-3">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#152747] tracking-tight leading-tight">
              Forge Resumes Engineered for Modern ATS
            </h1>

            <p className="text-sm sm:text-base text-[#526176] max-w-2xl mx-auto leading-relaxed">
              Tailor your experience to any target job, eliminate fluff with
              instant ATS metric audits, and export pixel-perfect Letter PDFs in
              seconds.
            </p>
          </div>

          {/* Returning User Draft Banner (Context-aware continuity card) */}
          {hasExistingResume && (
            <div className="w-full max-w-md bg-white border border-[#DFE6F0] rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3 text-left transition hover:border-[#B9C9FF]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#DDF5F1] text-[#0D9488] border border-[#99E0D6] flex items-center justify-center shrink-0">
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
                  <div className="text-xs font-bold text-[#152747] truncate font-display">
                    {candidateName?.trim()
                      ? `${candidateName}'s Resume Draft`
                      : "Saved Resume in Progress"}
                  </div>
                  <div className="text-[11px] text-[#526176]">
                    <span>Saved locally in browser</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartBuilding}
                className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold font-display shadow-2xs transition flex items-center gap-1 shrink-0 cursor-pointer"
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
              </button>
            </div>
          )}

          {/* Hero CTAs */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1 w-full sm:w-auto">
            <button
              onClick={onStartBuilding}
              className="w-full sm:w-auto bg-[#2855D9] hover:bg-[#2148BC] active:scale-[0.98] text-white px-6 py-3 rounded-xl text-sm font-bold font-display shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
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
            </button>

            <button
              type="button"
              disabled={isParsing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto bg-white hover:bg-[#F0F4F9] text-[#152747] border border-[#DFE6F0] px-5 py-3 rounded-xl text-sm font-bold font-display transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-2xs"
            >
              {isParsing ? (
                <div className="w-4 h-4 border-2 border-[#C8D3E1] border-t-[#2855D9] rounded-full animate-spin shrink-0" />
              ) : (
                <svg
                  className="w-4 h-4 text-[#526176]"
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
                {isParsing ? "Importing Resume" : "Upload Existing Resume"}
              </span>
            </button>
          </div>

          {parseError && (
            <div className="w-full max-w-md bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3 text-xs text-[#DC2626] text-center font-medium">
              {parseError}
            </div>
          )}

          <p className="text-[11px] text-[#526176]">
            Zero sign-up required. Documents remain securely stored in your
            browser.
          </p>
        </div>

        {/* Core Capabilities Section (Vertical List) */}
        <div className="flex flex-col gap-6 max-w-3xl mx-auto w-full">
          <div className="text-center flex flex-col gap-2">
            <h2 className="text-xl sm:text-3xl font-extrabold font-display text-[#152747] tracking-tight">
              Everything you need to land top tier interviews.
            </h2>
            <p className="text-xs sm:text-sm text-[#526176] max-w-lg mx-auto">
              Built for ambitious professionals who want grounded resumes
              that pass ATS screeners and impress senior hiring managers.
            </p>
          </div>

          <div className="flex flex-col gap-3.5 pt-2">
            {/* Feature 1: Target Job Tailoring */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#B9C9FF] hover:-translate-y-0.5 transition-all duration-200 group">
              <div className="w-11 h-11 rounded-full bg-[#E8EEFF] border border-[#B9C9FF] text-[#2855D9] flex items-center justify-center shrink-0 mt-0.5">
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
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#2855D9] transition">
                  Target Job Tailoring & ATS Optimization
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Paste any target job description to pinpoint keyword gaps,
                  calculate your match score, align your summary and bullets,
                  and generate likely interview questions.
                </p>
              </div>
            </div>

            {/* Feature 2: Deep Review & Tough Love Roast */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#FFD8B0] hover:-translate-y-0.5 transition-all duration-200 group">
              <div className="w-11 h-11 rounded-full bg-[#FFF1EB] border border-[#FFD8B0] text-[#EA580B] flex items-center justify-center shrink-0 mt-0.5">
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
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#EA580B] transition">
                  Tough Love Roast & ATS Audit
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Audit your resume across metric quantifiability, structural
                  clarity, and ATS readability. Uncover 10-second rejection red
                  flags or unlock a blunt reality check to eliminate fluff.
                </p>
              </div>
            </div>

            {/* Feature 3: Real-Time Dual-Pane Studio & Voice AI */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#99E0D6] hover:-translate-y-0.5 transition-all duration-200 group">
              <div className="w-11 h-11 rounded-full bg-[#DDF5F1] border border-[#99E0D6] text-[#0D9488] flex items-center justify-center shrink-0 mt-0.5">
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
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#0D9488] transition">
                  Interactive Live Editor & Voice AI
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Watch your resume update live as you type or speak. Dictate
                  accomplishments hands-free with PCM WAV audio transcription,
                  give custom AI instructions, and refine every bullet with
                  instant undo.
                </p>
              </div>
            </div>

            {/* Feature 4: 12 Typographic Templates & PDF Export */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#C7D2FE] hover:-translate-y-0.5 transition-all duration-200 group">
              <div className="w-11 h-11 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center shrink-0 mt-0.5">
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
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#4F46E5] transition">
                  Curated Templates & Clean PDF Export
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Select from 12 modern and classic designs built for every
                  industry. Smart pagination prevents awkward page splits,
                  delivering a print-ready resume in seconds.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Stage Studio Pipeline */}
        <div className="flex flex-col gap-3.5 max-w-4xl mx-auto w-full">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#526176] font-display">
              Workflow Overview
            </h2>
            <span className="text-[11px] font-medium text-[#7A899E]">
              4-Stage Continuous Pipeline
            </span>
          </div>

          <div className="bg-white border border-[#DFE6F0] rounded-2xl shadow-2xs divide-y sm:divide-y-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 lg:divide-x divide-[#DFE6F0] overflow-hidden">
            {/* Stage 01: Ingestion */}
            <div className="p-4 sm:p-5 flex flex-col gap-2.5 group hover:bg-[#FAFBFD] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2855D9] tracking-wider">
                    01
                  </span>
                  <span className="text-[10px] font-medium text-[#7A899E] uppercase tracking-wider">
                    Ingest
                  </span>
                </div>
                <svg
                  className="w-3.5 h-3.5 text-[#C8D3E1] hidden lg:block"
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
              <h3 className="text-sm font-bold text-[#152747] font-display tracking-tight group-hover:text-[#2855D9] transition-colors">
                Input & Parse
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Start fresh or upload PDF, Word DOCX, or images for verbatim
                career history extraction.
              </p>
            </div>

            {/* Stage 02: Layout */}
            <div className="p-4 sm:p-5 flex flex-col gap-2.5 group hover:bg-[#FAFBFD] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2855D9] tracking-wider">
                    02
                  </span>
                  <span className="text-[10px] font-medium text-[#7A899E] uppercase tracking-wider">
                    Format
                  </span>
                </div>
                <svg
                  className="w-3.5 h-3.5 text-[#C8D3E1] hidden lg:block"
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
              <h3 className="text-sm font-bold text-[#152747] font-display tracking-tight group-hover:text-[#2855D9] transition-colors">
                Select Template
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Choose from 12 single and two-column layouts engineered for
                Letter pagination and ATS screeners.
              </p>
            </div>

            {/* Stage 03: Audit */}
            <div className="p-4 sm:p-5 flex flex-col gap-2.5 group hover:bg-[#FAFBFD] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2855D9] tracking-wider">
                    03
                  </span>
                  <span className="text-[10px] font-medium text-[#7A899E] uppercase tracking-wider">
                    Refine
                  </span>
                </div>
                <svg
                  className="w-3.5 h-3.5 text-[#C8D3E1] hidden lg:block"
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
              <h3 className="text-sm font-bold text-[#152747] font-display tracking-tight group-hover:text-[#2855D9] transition-colors">
                Audit & Polish
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Get real-time ATS scoring, missing metric alerts, and surgical
                1-click AI rewrite suggestions.
              </p>
            </div>

            {/* Stage 04: Compile */}
            <div className="p-4 sm:p-5 flex flex-col gap-2.5 group hover:bg-[#FAFBFD] transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2855D9] tracking-wider">
                    04
                  </span>
                  <span className="text-[10px] font-medium text-[#7A899E] uppercase tracking-wider">
                    Export
                  </span>
                </div>
              </div>
              <h3 className="text-sm font-bold text-[#152747] font-display tracking-tight group-hover:text-[#2855D9] transition-colors">
                Compile Letter PDF
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Export clean, unscaled Letter PDFs ready for submission to
                any ATS portal with zero margin drift.
              </p>
            </div>
          </div>
        </div>

        {/* Curated Templates Showcase Section */}
        <div className="flex flex-col gap-4 max-w-4xl mx-auto w-full">
          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#526176] font-display">
                Curated Templates
              </h2>
              {/* Category Filter Pills */}
              <div className="flex items-center gap-1 bg-[#F0F4F9] border border-[#DFE6F0] p-0.5 rounded-lg text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setTemplateFilter("all")}
                  className={`px-2.5 py-0.5 rounded-md transition cursor-pointer ${
                    templateFilter === "all"
                      ? "bg-white text-[#152747] shadow-2xs font-bold"
                      : "text-[#526176] hover:text-[#152747]"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateFilter("single-column")}
                  className={`px-2.5 py-0.5 rounded-md transition cursor-pointer ${
                    templateFilter === "single-column"
                      ? "bg-white text-[#152747] shadow-2xs font-bold"
                      : "text-[#526176] hover:text-[#152747]"
                  }`}
                >
                  Single-Column
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateFilter("two-column")}
                  className={`px-2.5 py-0.5 rounded-md transition cursor-pointer ${
                    templateFilter === "two-column"
                      ? "bg-white text-[#152747] shadow-2xs font-bold"
                      : "text-[#526176] hover:text-[#152747]"
                  }`}
                >
                  Two-Column
                </button>
              </div>
            </div>

            <button
              onClick={onViewTemplates}
              className="text-xs font-bold text-[#2855D9] hover:text-[#2148BC] flex items-center gap-1 cursor-pointer shrink-0"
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
            </button>
          </div>

          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pb-2 sm:pb-0">
            {showcasedTemplates.map((template, index) => (
              <div
                key={template.id}
                onClick={() => onSelectTemplate(template.id)}
                className={`${
                  index >= 4 ? "hidden sm:flex" : "flex"
                } w-[260px] xs:w-[280px] sm:w-auto shrink-0 sm:shrink snap-center bg-white border border-[#DFE6F0] hover:border-[#2855D9] rounded-2xl p-3.5 flex-col justify-between gap-3 shadow-2xs hover:shadow-xs hover:-translate-y-1 transition-all duration-300 cursor-pointer group`}
              >
                {/* Visual Thumbnail Representation with hover scale */}
                <div className="w-full h-48 rounded-xl bg-[#FAF8FF] border border-[#DFE6F0] overflow-hidden p-2 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  <TemplateMockup templateId={template.id} />
                </div>

                {/* Card Meta Details */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold font-display text-[#152747] group-hover:text-[#2855D9] transition truncate">
                      {template.name}
                    </h3>
                    <span className="text-[10px] font-medium text-[#7A899E] uppercase tracking-wider shrink-0 ml-1">
                      {template.category === "single-column"
                        ? "1-Col"
                        : "2-Col"}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#526176] line-clamp-1 leading-relaxed">
                    {template.subtitle || template.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onSelectTemplate(template.id);
                  }}
                  className="w-full bg-[#F5F8FC] group-hover:bg-[#2855D9] text-[#152747] group-hover:text-white border border-[#DFE6F0] group-hover:border-[#2855D9] py-1.5 rounded-xl text-xs font-bold font-display transition cursor-pointer text-center"
                >
                  Use Template
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Call to Action Banner */}
        <div className="bg-[#152747] text-white rounded-3xl p-5 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 shadow-xs border border-[#243555]">
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <h3 className="text-base sm:text-lg font-bold font-display">
              Ready to engineer your resume?
            </h3>
            <p className="text-xs text-[#C8D3E1]">
              Launch the live studio, pick a layout, and export your
              application-ready Letter PDF.
            </p>
          </div>

          <button
            onClick={onStartBuilding}
            className="w-full sm:w-auto bg-[#2855D9] hover:bg-[#2148BC] text-white px-6 py-2.5 rounded-xl text-xs font-bold font-display shadow-xs transition shrink-0 cursor-pointer active:scale-95 text-center"
          >
            Launch Studio
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DFE6F0] bg-white py-6 px-4 sm:px-8 text-center text-xs text-[#526176]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="ResumeForge AI"
              className="w-5 h-5 rounded object-contain"
            />
            <span className="font-bold text-[#152747]">ResumeForge AI</span>
          </div>
          <span>
            <a
              href="https://www.linkedin.com/in/olaoluwa-ajibade"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#152747] hover:underline underline-offset-2 transition-colors"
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
