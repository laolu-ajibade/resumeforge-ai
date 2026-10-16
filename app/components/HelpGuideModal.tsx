'use client'

import React, { useEffect } from 'react'

interface HelpGuideModalProps {
  isOpen: boolean
  onClose: () => void
}

export function HelpGuideModal({ isOpen, onClose }: HelpGuideModalProps) {
  // Listen for Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-[#DFE6F0] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-[#DFE6F0] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E8EEFF] border border-[#B9C9FF] text-[#2855D9] flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold font-display text-[#152747]">
                  Help & Quick Guide
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8EEFF] text-[#2855D9] border border-[#B9C9FF] uppercase tracking-wider font-display">
                  30s Briefing
                </span>
              </div>
              <p className="text-xs text-[#526176] mt-0.5">
                How ResumeForge AI transforms raw experience into executive,
                ATS-optimized resumes.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#DFE6F0] hover:bg-[#F0F4F9] flex items-center justify-center text-[#526176] hover:text-[#152747] text-sm font-semibold transition cursor-pointer shrink-0"
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6 bg-[#F5F8FC]">
          {/* Mission / Purpose Banner */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DFE6F0] shadow-xs flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2855D9] font-display">
              <span>APPLICATION PURPOSE</span>
            </div>
            <p className="text-xs sm:text-sm text-[#152747] leading-relaxed font-medium">
              <strong className="text-[#2855D9]">ResumeForge AI</strong> is a
              resume editor designed to eliminate ATS rejection and career
              fluff. It bridges raw career history with ATS-tailored typography,
              100% fact-grounded AI auditing, and flawless headless PDF
              compilation.
            </p>
          </div>

          {/* 4-Step Workflow Grid */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#526176] font-display mb-3">
              THE 4-STEP WORKFLOW
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Step 1 */}
              <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] text-[#2855D9] font-bold text-xs flex items-center justify-center font-display border border-[#B9C9FF]">
                    1
                  </span>
                  <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                    Input or Ingest
                  </h3>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Start fresh or click{" "}
                  <strong className="text-[#152747]">Import</strong> to upload
                  existing PDF, Word DOCX, or image resumes. The parser extracts
                  content verbatim with zero hallucination.
                </p>
              </div>

              {/* Step 2 */}
              <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] text-[#2855D9] font-bold text-xs flex items-center justify-center font-display border border-[#B9C9FF]">
                    2
                  </span>
                  <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                    Pick a Curated Layout
                  </h3>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Choose from{" "}
                  <strong className="text-[#152747]">
                    12 typographic archetypes
                  </strong>{" "}
                  in single or two-column layouts. Resumes dynamically pack onto
                  Letter sheets without awkward page splits.
                </p>
              </div>

              {/* Step 3 */}
              <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#DDF5F1] text-[#0D9488] font-bold text-xs flex items-center justify-center font-display border border-[#99E0D6]">
                    3
                  </span>
                  <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                    Audit & Polish with AI
                  </h3>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Run a real-time{" "}
                  <strong className="text-[#152747]">ATS Audit</strong>{" "}
                  (Overall, Metrics, Clarity, ATS Match). Apply surgical 1-click
                  suggestions or trigger a humorous{" "}
                  <strong className="text-[#152747]">Tough Love Roast</strong>.
                </p>
              </div>

              {/* Step 4 */}
              <div className="bg-white rounded-2xl p-4 border border-[#DFE6F0] shadow-2xs flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#DDF5F1] text-[#0D9488] font-bold text-xs flex items-center justify-center font-display border border-[#99E0D6]">
                    4
                  </span>
                  <h3 className="text-xs font-bold text-[#152747] font-display uppercase tracking-wide">
                    Preview & Export PDF
                  </h3>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">
                  Review your live Letter preview with auto-fit zoom, then click{" "}
                  <strong className="text-[#152747]">Export PDF</strong> to
                  compile a 1:1 headless Chromium Letter document ready for
                  applications.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Cheatsheet of Key Controls */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#526176] font-display mb-3">
              CONTROLS & SHORTCUTS CHEATSHEET
            </div>
            <div className="bg-white rounded-2xl border border-[#DFE6F0] p-4 shadow-xs divide-y divide-[#F0F4F9] text-xs">
              <div className="py-2.5 first:pt-0 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="bg-[#2855D9] text-white font-bold px-2.5 py-1 rounded-lg text-[11px] font-display shrink-0">
                    Export PDF
                  </span>
                  <span className="text-[#526176]">Top navigation bar</span>
                </div>
                <span className="text-[#152747] font-medium text-right">
                  Compiles exact unscaled Letter DOM into print-ready PDF via
                  headless Chrome.
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="bg-[#F0F4F9] text-[#152747] border border-[#DFE6F0] font-bold px-2 py-1 rounded-lg text-[11px] font-display shrink-0">
                    Quick Polish
                  </span>
                  <span className="text-[#526176]">Preview dock & Review</span>
                </div>
                <span className="text-[#152747] font-medium text-right">
                  Applies all actionable metric/verb improvements with an
                  instant undo backup.
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="bg-[#F5F8FC] border border-[#DFE6F0] text-[#526176] font-bold px-2 py-0.5 rounded text-[11px] shrink-0 font-mono">
                    ↺ ↻
                  </span>
                  <span className="text-[#526176]">Undo / Redo</span>
                </div>
                <span className="text-[#152747] font-medium text-right">
                  25-step undo history buffer. Roll back any change with zero
                  data loss.
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-[#0D9488] font-bold text-[11px] flex items-center gap-1 shrink-0 font-display">
                    ✓ Saved
                  </span>
                  <span className="text-[#526176]">Top toolbar</span>
                </div>
                <span className="text-[#152747] font-medium text-right">
                  Automatic live local persistence to your browser storage on
                  every keystroke.
                </span>
              </div>

              <div className="py-2.5 last:pb-0 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="bg-[#EA580B] text-white font-bold px-2 py-0.5 rounded text-[11px] font-display shrink-0">
                    Roast Me
                  </span>
                  <span className="text-[#526176]">Bottom / Preview dock</span>
                </div>
                <span className="text-[#152747] font-medium text-right">
                  A humorous reality check pointing out vague claims, missing
                  metrics, and buzzwords.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-[#DFE6F0] bg-white flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#526176]">
            Press{" "}
            <kbd className="px-1.5 py-0.5 bg-[#F0F4F9] border border-[#DFE6F0] rounded text-[10px] font-mono text-[#152747]">
              Esc
            </kbd>{" "}
            anytime to close
          </span>
          <button
            onClick={onClose}
            className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-5 py-2 rounded-xl text-xs font-bold font-display transition active:scale-95 cursor-pointer shadow-xs"
          >
            Got it, Let&apos;s Build
          </button>
        </div>
      </div>
    </div>
  );
}
