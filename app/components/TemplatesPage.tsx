"use client";

import React, { useState } from "react";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { TemplateId } from "../types";
import { TEMPLATES_CATALOG, TemplateMockup } from "./TemplateGalleryModal";

interface TemplatesPageProps {
  currentTemplateId: TemplateId;
  onSelectTemplate: (templateId: TemplateId) => void;
  onBackToHome: () => void;
  onOpenStudio: () => void;
}

export function TemplatesPage({
  currentTemplateId,
  onSelectTemplate,
  onBackToHome,
  onOpenStudio,
}: TemplatesPageProps) {
  const [activeFilter, setActiveFilter] = useState<
    "all" | "popular" | "executive" | "classic"
  >("all");

  const filteredTemplates = TEMPLATES_CATALOG.filter(t => {
    if (activeFilter === "popular") {
      return ["sapphire", "banner", "cupertino"].includes(t.id);
    }
    if (activeFilter === "executive") {
      return ["timeline", "monogram", "split", "emerald", "modern"].includes(
        t.id,
      );
    }
    if (activeFilter === "classic") {
      return ["harvard", "gold", "connected", "nordic"].includes(t.id);
    }
    return true;
  });

  const handleBack = () => {
    onBackToHome();
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B] font-body flex flex-col w-full overflow-x-hidden">
      {/* Top Navigation */}
      <header className="h-16 bg-white border-b border-[#E4E4E7] px-3.5 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30 gap-2">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          {/* Mobile Back Button */}
          <button
            type="button"
            onClick={handleBack}
            className="sm:hidden p-1.5 -ml-1 text-[#18181B] hover:bg-[#F4F4F5] active:bg-[#E4E4E7] rounded-lg transition flex items-center gap-1 cursor-pointer shrink-0"
            aria-label="Back to previous page"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5 text-[#18181B]" />
            <span className="text-xs font-semibold text-[#52525B]">Back</span>
          </button>

          {/* Desktop Logo & Brand */}
          <div
            onClick={onBackToHome}
            className="hidden sm:flex items-center gap-2 cursor-pointer group min-w-0"
            title="Return to Home"
          >
            <img
              src="/logo.png"
              alt="ResumeForge AI"
              className="h-8 w-auto sm:h-9 object-contain shrink-0 group-hover:opacity-90 transition"
            />
            <span className="font-bold text-sm sm:text-base font-display tracking-tight text-[#18181B] group-hover:text-[#2563EB] transition truncate">
              ResumeForge AI
            </span>
          </div>
        </div>

        {/* Center: Top Navigation Modes (Tablet & Desktop segmented pill) */}
        <div className="hidden md:flex items-center bg-[#F4F4F5] border border-[#E4E4E7] p-1 rounded-lg text-xs font-semibold select-none">
          <a
            href="/studio"
            onClick={(e) => { e.preventDefault(); onOpenStudio(); }}
            className="px-3.5 sm:px-4 py-1.5 rounded-md text-[#52525B] hover:text-[#18181B] transition cursor-pointer"
          >
            Studio
          </a>
          <span
            className="px-3.5 sm:px-4 py-1.5 rounded-md bg-white text-[#18181B] shadow-docu-subtle font-bold transition cursor-default"
          >
            Templates
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onOpenStudio}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white px-3 sm:px-4 py-2 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span><span className="hidden xs:inline">Open </span>Studio</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-8 py-6 sm:py-12 flex flex-col gap-8">
        {/* Header Section */}
        <div className="flex flex-col gap-2 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#18181B] tracking-tight">
            Curated Resume Templates
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
            All 12 templates are engineered with linear DOM parsing order, standard Letter dimensions (816px × 1056px), and dynamic height budgeting (820px safe capacity per sheet). Single-column layouts ensure universal compatibility across all ATS screeners, while two-column formats maximize visual density for human recruiters.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "all"
                ? "bg-[#18181B] text-white"
                : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
            }`}
          >
            All Templates ({TEMPLATES_CATALOG.length})
          </button>
          <button
            onClick={() => setActiveFilter("popular")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "popular"
                ? "bg-[#18181B] text-white"
                : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
            }`}
          >
            Popular
          </button>
          <button
            onClick={() => setActiveFilter("executive")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "executive"
                ? "bg-[#18181B] text-white"
                : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
            }`}
          >
            Executive & Leadership
          </button>
          <button
            onClick={() => setActiveFilter("classic")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "classic"
                ? "bg-[#18181B] text-white"
                : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
            }`}
          >
            Academic & Classic
          </button>
        </div>

        {/* All 12 Templates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map(template => {
            const isActive = currentTemplateId === template.id;

            return (
              <div
                key={template.id}
                className={`bg-white border rounded-lg p-4 flex flex-col justify-between gap-3 shadow-docu-subtle transition group hover:shadow-docu-medium ${
                  isActive
                    ? "border-[#2563EB] ring-2 ring-[#2563EB]/20"
                    : "border-[#E4E4E7] hover:border-[#2563EB]"
                }`}
              >
                {/* Visual Thumbnail Representation */}
                <div className="w-full h-52 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] overflow-hidden relative p-2 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  <TemplateMockup templateId={template.id} />
                </div>

                {/* Meta details */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold font-display text-[#18181B] group-hover:text-[#2563EB] transition">
                      {template.name}
                    </h2>
                  </div>

                  <p className="text-[11px] font-medium text-[#52525B]">
                    {template.subtitle}
                  </p>

                  <p className="text-[11px] text-[#71717A] line-clamp-2 leading-relaxed">
                    {template.description}
                  </p>
                </div>

                {/* Primary Button */}
                <button
                  type="button"
                  onClick={() => onSelectTemplate(template.id)}
                  className="w-full bg-[#FAFAFA] hover:bg-[#2563EB] text-[#18181B] hover:text-white border border-[#E4E4E7] hover:border-[#2563EB] py-2 rounded-lg text-xs font-bold font-display transition cursor-pointer text-center mt-1"
                >
                  Use Template
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Banner */}
        <div className="bg-[#18181B] text-white rounded-lg p-5 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 shadow-docu-subtle mt-4">
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <h3 className="text-base sm:text-lg font-bold font-display">
              Pick your layout. Make your work experience impossible to ignore.
            </h3>
            <p className="text-xs text-[#A1A1AA] max-w-xl leading-relaxed">
              Bring any template into the live studio to strengthen your bullet points with measurable results, audit ATS readability, and export a clean Letter-sized PDF.
            </p>
          </div>

          <button
            onClick={onOpenStudio}
            className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-6 py-2.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition shrink-0 cursor-pointer text-center"
          >
            Start in Live Studio
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4E4E7] bg-white py-6 px-4 sm:px-8 text-center text-xs text-[#52525B]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="ResumeForge AI"
              className="h-6 w-auto sm:h-7 object-contain"
            />
            <span className="font-bold text-sm sm:text-base text-[#18181B]">ResumeForge AI</span>
          </div>
          <span>
            12 layout templates engineered for Letter pagination and ATS
            compliance.
          </span>
        </div>
      </footer>
    </div>
  );
}
