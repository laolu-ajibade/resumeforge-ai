"use client";

import React, { useRef } from "react";
import { TemplateId } from "../types";
import { TEMPLATES_CATALOG, TemplateMockup } from "./TemplateGalleryModal";

interface WelcomePageProps {
  onStartBuilding: () => void;
  onViewTemplates: () => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isParsing?: boolean;
  hasExistingResume?: boolean;
  candidateName?: string;
}

export function WelcomePage({
  onStartBuilding,
  onViewTemplates,
  onSelectTemplate,
  onImportFile,
  isParsing = false,
  hasExistingResume = false,
  candidateName = "",
}: WelcomePageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Curated showcase templates (2 two-column, 2 single-column)
  const featuredTemplates = TEMPLATES_CATALOG.filter(t =>
    ["cupertino", "timeline", "harvard", "sapphire"].includes(t.id),
  );

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#152747] font-body flex flex-col">
      {/* Hidden File Input for Direct Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md"
        className="hidden"
        onChange={onImportFile}
      />

      {/* Top Navigation */}
      <header className="h-16 bg-white border-b border-[#DFE6F0] px-4 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30">
        <div
          onClick={() => {
            if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center gap-2.5 cursor-pointer group"
          title="ResumeForge AI Home"
        >
          <img
            src="/logo.png"
            alt="ResumeForge AI"
            className="w-9 h-9 rounded-lg object-contain shrink-0 group-hover:opacity-90 transition"
          />
          <span className="font-bold text-sm sm:text-base font-display tracking-tight text-[#152747] group-hover:text-[#2855D9] transition">
            ResumeForge AI
          </span>
        </div>

        {/* Center: Top Navigation Modes (Desktop only segmented pill) */}
        <div className="hidden lg:flex items-center bg-[#F0F4F9] border border-[#DFE6F0] p-1 rounded-xl text-xs font-semibold select-none">
          <button
            onClick={onStartBuilding}
            className="px-4 py-1 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer"
          >
            Studio
          </button>
          <button
            onClick={onViewTemplates}
            className="px-4 py-1 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer"
          >
            Templates
          </button>
        </div>

        <div className="flex items-center gap-3">
          {hasExistingResume && (
            <button
              onClick={onStartBuilding}
              className="text-xs font-semibold text-[#526176] hover:text-[#152747] transition px-3 py-1.5 rounded-lg hover:bg-[#F0F4F9] hidden sm:block cursor-pointer"
            >
              Resume Draft
            </button>
          )}
          <button
            onClick={onStartBuilding}
            className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-4 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Studio</span>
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
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-14 flex flex-col gap-12">

        {/* Hero Title & Value Proposition */}
        <div className="flex flex-col gap-4 text-center items-center max-w-3xl mx-auto pt-2 sm:pt-4">
          <h1 className="text-2xl sm:text-4xl font-extrabold font-display text-[#152747] tracking-tight leading-tight">
            Forge Resumes Engineered for Modern ATS
          </h1>

          <p className="text-sm sm:text-base text-[#526176] max-w-2xl leading-relaxed">
            Real-time dual-pane editor with 12 curated typographic layouts,
            instant metric audits, and pixel-perfect Letter PDF export.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-3 w-full sm:w-auto">
            <button
              onClick={onStartBuilding}
              className="w-full sm:w-auto bg-[#2855D9] hover:bg-[#2148BC] text-white px-6 py-3 rounded-xl text-sm font-bold font-display shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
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
              className="w-full sm:w-auto bg-white hover:bg-[#F0F4F9] text-[#152747] border border-[#DFE6F0] px-5 py-3 rounded-xl text-sm font-bold font-display transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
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
              <span>
                {isParsing ? "Importing..." : "Upload Existing Resume"}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-[#526176] pt-1">
            Zero sign-up required. Documents remain securely stored in your
            browser.
          </p>
        </div>

        {/* Core Capabilities Section (Feature Highlights) */}
        <div className="flex flex-col gap-6 max-w-3xl mx-auto w-full pt-2 sm:pt-4">
          <div className="text-center flex flex-col gap-2">
            <h2 className="text-xl sm:text-3xl font-extrabold font-display text-[#152747] tracking-tight">
              Everything you need to land top-tier interviews.
            </h2>
            <p className="text-xs sm:text-sm text-[#526176] max-w-lg mx-auto">
              Built for ambitious professionals who want truth-grounded resumes that pass ATS screeners and impress senior hiring managers.
            </p>
          </div>

          <div className="flex flex-col gap-3.5 pt-2">
            {/* Feature 1: Target Job Tailoring */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#B9C9FF] transition group">
              <div className="w-11 h-11 rounded-full bg-[#E8EEFF] border border-[#B9C9FF] text-[#2855D9] flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <circle cx="12" cy="12" r="6" strokeWidth="2" />
                  <circle cx="12" cy="12" r="2" strokeWidth="2" />
                </svg>
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#2855D9] transition">
                  Target Job Tailoring & ATS Optimization
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Paste any target job description to pinpoint keyword gaps, calculate your match score, and surgically align your summary and bullets without fabricating fake credentials.
                </p>
              </div>
            </div>

            {/* Feature 2: Deep Review & Tough Love Roast */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#B9C9FF] transition group">
              <div className="w-11 h-11 rounded-full bg-[#FFF1EB] border border-[#FFD8B0] text-[#EA580B] flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#2855D9] transition">
                  Tough Love Roast
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Audit your resume across metric quantifiability, structural clarity, and ATS readability. Uncover 10-second rejection red flags or unlock a blunt, gym-themed reality check to eliminate fluff.
                </p>
              </div>
            </div>

            {/* Feature 3: Real-Time Dual-Pane Studio */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#B9C9FF] transition group">
              <div className="w-11 h-11 rounded-full bg-[#DDF5F1] border border-[#99E0D6] text-[#0D9488] flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#2855D9] transition">
                  Interactive Live Editor & Voice AI
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Watch your resume update live as you type or speak. Dictate accomplishments hands-free, give custom AI instructions, and refine every bullet with instant undo.
                </p>
              </div>
            </div>

            {/* Feature 4: 12 Typographic Templates & PDF Export */}
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs hover:border-[#B9C9FF] transition group">
              <div className="w-11 h-11 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <h3 className="text-sm font-bold text-[#152747] font-display group-hover:text-[#2855D9] transition">
                  Curated Templates & Clean PDF Export
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Select from 12 modern and classic designs built for every industry. Smart pagination prevents awkward page splits, delivering a print-ready resume in seconds.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Process */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#526176] font-display">
              Workflow Overview
            </h2>
            <span className="text-[11px] text-[#526176]">4 Simple Steps</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] text-[#2855D9] font-bold text-xs flex items-center justify-center font-display border border-[#B9C9FF]">
                1
              </span>
              <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                Input
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Start fresh or upload PDF, Word DOCX, or image files for
                verbatim text extraction.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] text-[#2855D9] font-bold text-xs flex items-center justify-center font-display border border-[#B9C9FF]">
                2
              </span>
              <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                Select Template
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Choose from 12 curated templates optimized for different career
                paths.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] text-[#2855D9] font-bold text-xs flex items-center justify-center font-display border border-[#B9C9FF]">
                3
              </span>
              <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                Audit & Polish
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Get real-time ATS scoring, missing metric detection, and
                AI-powered rewrite suggestions to optimize your content.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] text-[#2855D9] font-bold text-xs flex items-center justify-center font-display border border-[#B9C9FF]">
                4
              </span>
              <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                Compile Letter PDF
              </h3>
              <p className="text-xs text-[#526176] leading-relaxed">
                Export clean, unscaled Letter PDFs ready for submission to any
                ATS portal.
              </p>
            </div>
          </div>
        </div>

        {/* Featured Template Templates */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#526176] font-display">
              Curated Templates
            </h2>
            <button
              onClick={onViewTemplates}
              className="text-xs font-bold text-[#2855D9] hover:text-[#2148BC] flex items-center gap-1 cursor-pointer"
            >
              <span>View More</span>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredTemplates.map(template => (
              <div
                key={template.id}
                onClick={() => onSelectTemplate(template.id)}
                className="bg-white border border-[#DFE6F0] hover:border-[#2855D9] rounded-2xl p-3 flex flex-col justify-between gap-3 shadow-2xs hover:shadow-xs transition cursor-pointer group"
              >
                {/* Visual Thumbnail Representation */}
                <div className="w-full h-32 rounded-xl bg-[#FAF8FF] border border-[#DFE6F0] overflow-hidden p-2 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  <TemplateMockup templateId={template.id} />
                </div>

                {/* Card Meta Details */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold font-display text-[#152747] group-hover:text-[#2855D9] transition truncate">
                      {template.name}
                    </h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#E8EEFF] text-[#2448B8] font-display shrink-0 ml-1">
                      {template.badge}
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

        {/* Bottom Call to Action */}
        <div className="bg-[#152747] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xs">
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <h3 className="text-lg font-bold font-display">
              Ready to engineer your resume?
            </h3>
            <p className="text-xs text-[#C8D3E1]">
              Launch the live studio, pick a layout, and export your
              application-ready PDF.
            </p>
          </div>

          <button
            onClick={onStartBuilding}
            className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-6 py-2.5 rounded-xl text-xs font-bold font-display shadow-xs transition shrink-0 cursor-pointer"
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
            Made with ❤️ by D'Maker Inc. <br /> All rights reserved. Copyright ©{" "}
            {new Date().getFullYear()}.
          </span>
        </div>
      </footer>
    </div>
  );
}
