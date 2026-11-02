'use client'

import React, { useState, useEffect } from 'react'

interface ResumePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  templateName: string
  fullName: string
  onExport: () => void
  isExporting: boolean
  children: React.ReactNode
}

export function ResumePreviewModal({
  isOpen,
  onClose,
  templateName,
  fullName,
  onExport,
  isExporting,
  children
}: ResumePreviewModalProps) {
  const [zoomScale, setZoomScale] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth > 0) {
      const padding = window.innerWidth < 640 ? 20 : window.innerWidth < 1024 ? 40 : 64
      const available = Math.max(window.innerWidth - padding, 200)
      return Math.max(Math.min(Math.round((available / 816) * 100), 100), 25)
    }
    return 100
  })

  // Listen for Escape key to close
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Auto-fit zoom scale on open or viewport resize
  useEffect(() => {
    if (!isOpen) return
    function fitModal() {
      const viewport = document.getElementById('preview-modal-viewport')
      const width = (viewport && viewport.clientWidth > 0)
        ? viewport.clientWidth
        : (typeof window !== 'undefined' ? window.innerWidth : 816)
      const padding = width < 640 ? 20 : width < 1024 ? 40 : 64
      const availableWidth = Math.max(width - padding, 200)
      const fit = Math.min(Math.round((availableWidth / 816) * 100), 100)
      setZoomScale(Math.max(fit, 25))
    }
    fitModal()
    const timer = setTimeout(fitModal, 50)
    const timer2 = setTimeout(fitModal, 200)

    const viewport = document.getElementById('preview-modal-viewport')
    let ro: ResizeObserver | null = null
    if (viewport && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(fitModal)
      ro.observe(viewport)
    }

    window.addEventListener('resize', fitModal)
    window.addEventListener('orientationchange', fitModal)
    return () => {
      clearTimeout(timer)
      clearTimeout(timer2)
      if (ro) ro.disconnect()
      window.removeEventListener('resize', fitModal)
      window.removeEventListener('orientationchange', fitModal)
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div role="dialog" aria-modal="true" aria-label="Resume Preview" className="fixed inset-0 z-50 bg-zinc-950/85 backdrop-blur-md flex flex-col overflow-hidden animate-fadeIn">
      {/* Top Floating Action Bar */}
      <header className="h-14 bg-[#18181B] border-b border-[#27272A] px-3 sm:px-6 flex items-center justify-between shrink-0 z-10 text-white gap-2">
        {/* Left: Document Info */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className="text-xs sm:text-sm font-bold text-white tracking-tight truncate max-w-[120px] sm:max-w-none">
            {fullName || 'Resume'}
          </span>
          <span className="hidden md:inline-flex text-xs text-zinc-400 font-normal border-l border-zinc-700 pl-2.5">
            {templateName}
          </span>
        </div>

        {/* Center: Zoom Controls */}
        <div className="hidden sm:flex items-center gap-2 bg-zinc-800/90 border border-zinc-700/80 rounded-lg px-3 py-1 text-xs font-medium text-zinc-300">
          <button
            onClick={() => setZoomScale((prev) => Math.max(prev - 10, 25))}
            className="hover:text-white px-1.5 py-0.5 rounded hover:bg-zinc-700 transition cursor-pointer"
            title="Zoom Out"
          >
            −
          </button>
          <span className="text-[11px] w-9 text-center font-bold text-white">{zoomScale}%</span>
          <button
            onClick={() => setZoomScale((prev) => Math.min(prev + 10, 150))}
            className="hover:text-white px-1.5 py-0.5 rounded hover:bg-zinc-700 transition cursor-pointer"
            title="Zoom In"
          >
            +
          </button>
          <div className="w-px h-3 bg-zinc-700" />
          <button
            onClick={() => setZoomScale(100)}
            className="text-[11px] hover:text-white px-1.5 py-0.5 rounded hover:bg-zinc-700 transition cursor-pointer text-zinc-400"
          >
            100%
          </button>
          <button
            onClick={() => {
              const viewport = document.getElementById('preview-modal-viewport')
              const width = (viewport && viewport.clientWidth > 0)
                ? viewport.clientWidth
                : (typeof window !== 'undefined' ? window.innerWidth : 816)
              const padding = width < 640 ? 20 : width < 1024 ? 40 : 64
              const availableWidth = Math.max(width - padding, 200)
              const fit = Math.min(Math.round((availableWidth / 816) * 100), 100)
              setZoomScale(Math.max(fit, 25))
            }}
            className="text-[11px] hover:text-white px-1.5 py-0.5 rounded hover:bg-zinc-700 transition cursor-pointer text-zinc-400"
            title="Fit to screen"
          >
            Fit
          </button>
        </div>

        {/* Right: Print, Export & Close */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            onClick={() => window.print()}
            className="border border-zinc-700 hover:border-zinc-500 bg-zinc-800 hover:bg-zinc-700 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-200 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
            title="Print resume directly"
          >
            <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            onClick={onExport}
            disabled={isExporting}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-docu-subtle transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer font-display"
          >
            {isExporting ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            )}
            <span>{isExporting ? 'Exporting...' : 'Export PDF'}</span>
          </button>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md border border-zinc-700 hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white text-sm font-bold transition cursor-pointer ml-1"
            title="Close preview (Esc)"
          >
            ✕
          </button>
        </div>
      </header>

      {/* Main Preview Viewport */}
      <div
        id="preview-modal-viewport"
        className="flex-1 min-w-0 overflow-auto p-3 sm:p-8 flex flex-col items-center justify-start relative no-scrollbar"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        onClick={onClose}
      >
        <div
          className="flex justify-center transition-[width] duration-150 my-auto"
          style={{ width: `${Math.round(816 * (zoomScale / 100))}px` }}
        >
          <div
            className="transition-transform duration-150 origin-top shadow-2xl rounded-sm shrink-0"
            style={{
              transform: `scale(${zoomScale / 100})`,
              transformOrigin: 'top center',
              width: '816px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
