"use client";

import React, { useState } from "react";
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

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#152747] font-body flex flex-col">
      {/* Top Navigation */}
      <header className="h-16 bg-white border-b border-[#DFE6F0] px-3.5 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30 gap-2">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <div
            onClick={onBackToHome}
            className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group min-w-0"
            title="Return to Home"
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
        </div>

        {/* Center: Top Navigation Modes (Tablet & Desktop segmented pill) */}
        <div className="hidden md:flex items-center bg-[#F0F4F9] border border-[#DFE6F0] p-1 rounded-xl text-xs font-semibold select-none">
          <button
            onClick={onOpenStudio}
            className="px-3.5 sm:px-4 py-1.5 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer"
          >
            Studio
          </button>
          <button
            className="px-3.5 sm:px-4 py-1.5 rounded-lg bg-white text-[#152747] shadow-2xs font-bold transition cursor-default"
          >
            Templates
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onOpenStudio}
            className="bg-[#2855D9] hover:bg-[#2148BC] active:scale-[0.98] text-white px-3 sm:px-4 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span><span className="hidden xs:inline">Open </span>Studio</span>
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

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-8 py-6 sm:py-12 flex flex-col gap-8">
        {/* Header Section */}
        <div className="flex flex-col gap-2 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#152747] tracking-tight">
            Curated Resume Templates
          </h1>
          <p className="text-xs sm:text-sm text-[#526176] leading-relaxed">
            12 typography-engineered layouts designed to pass ATS screening and
            highlight executive impact. Each archetype dynamically respects
            Letter sheet boundaries.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "all"
                ? "bg-[#152747] text-white"
                : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
            }`}
          >
            All Templates ({TEMPLATES_CATALOG.length})
          </button>
          <button
            onClick={() => setActiveFilter("popular")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "popular"
                ? "bg-[#152747] text-white"
                : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
            }`}
          >
            Popular
          </button>
          <button
            onClick={() => setActiveFilter("executive")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "executive"
                ? "bg-[#152747] text-white"
                : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
            }`}
          >
            Executive & Leadership
          </button>
          <button
            onClick={() => setActiveFilter("classic")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-display transition cursor-pointer shrink-0 ${
              activeFilter === "classic"
                ? "bg-[#152747] text-white"
                : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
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
                className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs transition group hover:shadow-md ${
                  isActive
                    ? "border-[#2855D9] ring-2 ring-[#2855D9]/20"
                    : "border-[#DFE6F0] hover:border-[#B9C9FF]"
                }`}
              >
                {/* Visual Thumbnail Representation */}
                <div className="w-full h-44 rounded-xl bg-[#FAF8FF] border border-[#DFE6F0] overflow-hidden relative p-2.5 flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                  <TemplateMockup templateId={template.id} />

                  {isActive && (
                    <div className="absolute top-2.5 right-2.5 bg-[#2855D9] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 font-display">
                      <span>✓</span> Active
                    </div>
                  )}
                </div>

                {/* Meta details */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold font-display text-[#152747] group-hover:text-[#2855D9] transition">
                      {template.name}
                    </h2>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#E8EEFF] text-[#2448B8] font-display">
                      {template.badge}
                    </span>
                  </div>

                  <p className="text-[11px] font-medium text-[#526176]">
                    {template.subtitle}
                  </p>

                  <p className="text-[11px] text-[#7A899E] line-clamp-2 leading-relaxed">
                    {template.description}
                  </p>
                </div>

                {/* Primary Button */}
                <button
                  type="button"
                  onClick={() => onSelectTemplate(template.id)}
                  className="w-full bg-[#F5F8FC] hover:bg-[#2855D9] text-[#152747] hover:text-white border border-[#DFE6F0] hover:border-[#2855D9] py-2 rounded-xl text-xs font-bold font-display transition cursor-pointer text-center mt-1"
                >
                  Use Template
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Banner */}
        <div className="bg-[#152747] text-white rounded-3xl p-5 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 shadow-xs mt-4">
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <h3 className="text-base sm:text-lg font-bold font-display">
              Stop fighting formatting. Start landing interviews.
            </h3>
            <p className="text-xs text-[#C8D3E1] max-w-xl leading-relaxed">
              Load any layout into the live studio for real-time ATS scoring, metric-dense bullet rewrites, and pixel-perfect Letter PDF export.
            </p>
          </div>

          <button
            onClick={onOpenStudio}
            className="w-full sm:w-auto bg-[#2855D9] hover:bg-[#2148BC] text-white px-6 py-2.5 rounded-xl text-xs font-bold font-display shadow-xs transition shrink-0 cursor-pointer text-center"
          >
            Open Live Studio
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DFE6F0] bg-white py-6 px-4 sm:px-8 text-center text-xs text-[#526176]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="ResumeForge AI"
              className="w-5 h-5 rounded object-contain"
            />
            <span className="font-bold text-[#152747]">ResumeForge AI</span>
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
