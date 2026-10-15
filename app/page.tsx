'use client'

import { useStore } from './store'
import { Cupertino } from './templates/cupertino'
import { Harvard } from './templates/harvard'
import { Timeline } from './templates/timeline'
import { Sapphire } from './templates/sapphire'
import { Monogram } from './templates/monogram'
import { Split } from './templates/split'
import { Gold } from './templates/gold'
import { Emerald } from './templates/emerald'
import { Connected } from './templates/connected'
import { Nordic } from './templates/nordic'
import { Banner } from './templates/banner'
import { Modern } from './templates/modern'
import { TemplateGalleryModal, TEMPLATES_CATALOG } from './components/TemplateGalleryModal'
import { ResumePreviewModal } from './components/ResumePreviewModal'
import { XpTrackerCompact } from './components/XpTracker'
import { useState, useEffect, useRef } from 'react'
import {
  ResumeData,
  ResumeSuggestion,
  TemplateId
} from './types'

function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, samples.length * 2, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

type TabType = 'basics' | 'experience' | 'education' | 'skills' | 'sections' | 'review' | 'import'

const TEMPLATE_COMPONENTS: Record<TemplateId, React.ComponentType<{ data: ResumeData }>> = {
  timeline: Timeline,
  sapphire: Sapphire,
  monogram: Monogram,
  split: Split,
  connected: Connected,
  nordic: Nordic,
  cupertino: Cupertino,
  harvard: Harvard,
  gold: Gold,
  emerald: Emerald,
  banner: Banner,
  modern: Modern
}

function RadialGauge({ score }: { score: number }) {
  const radius = 22
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (Math.min(Math.max(score, 0), 100) / 100) * circumference

  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 54 54">
        <circle
          cx="27"
          cy="27"
          r={radius}
          stroke="#f2edeb"
          strokeWidth="5"
          fill="transparent"
        />
        <circle
          cx="27"
          cy="27"
          r={radius}
          stroke="#F89C30"
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-xs font-bold font-display text-[#1d1b1a]">
        {score}%
      </span>
    </div>
  )
}

export default function Page() {
  const {
    data,
    history,
    set,
    undo,
    suggestions,
    auditSummary,
    isAuditing,
    resetToDefault,
    setSuggestions,
    setAuditSummary,
    setIsAuditing,
    applySuggestion,
    dismissSuggestion,
    clearSuggestions
  } = useStore()

  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  const [activeTab, setActiveTab] = useState<TabType>('basics')
  const [chat, setChat] = useState('')
  const [pastedText, setPastedText] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const [isChatting, setIsChatting] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [isGalleryOpen, setIsGalleryOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('preview')
  const [zoomScale, setZoomScale] = useState<number>(100)
  const [isEditorCollapsed, setIsEditorCollapsed] = useState(false)
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false)
  const templateDropdownRef = useRef<HTMLDivElement>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [hasRoasted, setHasRoasted] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const audioChunksRef = useRef<Float32Array[]>([])

  // Derived mobile/tablet sidebar visibility state
  const isSidebarOpen = !isEditorCollapsed && mobileTab === 'editor'

  // Close template dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (templateDropdownRef.current && !templateDropdownRef.current.contains(e.target as Node)) {
        setIsTemplateDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Auto-fit preview zoom scale based on viewport width
  const autoFitPreview = () => {
    const pane = document.getElementById('preview-pane')
    if (pane && pane.clientWidth > 0) {
      const padding = pane.clientWidth < 640 ? 24 : 48
      const fit = Math.min(Math.round(((pane.clientWidth - padding) / 816) * 100), 100)
      setZoomScale(Math.max(fit, 30))
    }
  }

  // Auto-fit preview zoom scale on viewport resize or when switching to preview
  useEffect(() => {
    autoFitPreview()
    window.addEventListener('resize', autoFitPreview)
    return () => window.removeEventListener('resize', autoFitPreview)
  }, [mobileTab, isEditorCollapsed])

  function handleSelectTab(tab: TabType) {
    setActiveTab(tab)
    if (isEditorCollapsed) setIsEditorCollapsed(false)
    if (mobileTab !== 'editor') setMobileTab('editor')
  }

  // Trigger AI Review / Audit
  async function onReview() {
    setHasRoasted(true)
    setIsAuditing(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Audit failed' }))
        throw new Error(err.error || 'Failed to audit resume')
      }

      const result = await res.json()
      setAuditSummary(result.audit || null)
      setSuggestions(result.suggestions || [])
      setSuccessMsg(`Audit complete! Generated ${result.suggestions?.length || 0} improvement suggestions.`)
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (err: any) {
      setErrorMsg(err.message || 'Audit error')
    } finally {
      setIsAuditing(false)
    }
  }

  // Apply Suggestion with AI
  function handleApplySuggestion(sug: ResumeSuggestion) {
    const ok = applySuggestion(sug.id)
    if (ok) {
      setSuccessMsg(`Applied: "${sug.title}"`)
      setTimeout(() => setSuccessMsg(null), 3000)
    } else {
      setErrorMsg(`Could not automatically locate the target text. Click "Edit in Form" to update manually.`)
      setTimeout(() => setErrorMsg(null), 4000)
    }
  }

  // Deep-link to Edit Manually
  function handleEditManually(sug: ResumeSuggestion) {
    if (sug.section === 'experience') setActiveTab('experience')
    else if (sug.section === 'education') setActiveTab('education')
    else if (sug.section === 'skills') setActiveTab('skills')
    else setActiveTab('basics')
  }

  // Freeform Chat Handler
  async function onChat(promptMessage?: string) {
    const msg = (promptMessage || chat).trim()
    if (!msg || isChatting) return
    setIsChatting(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, message: msg })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'AI request failed' }))
        throw new Error(err.error || 'AI request failed')
      }

      const updated = await res.json()
      set({ ...updated, meta: data.meta })
      setChat('')
      setSuccessMsg('Resume updated by AI!')
      setTimeout(() => setSuccessMsg(null), 3500)
    } catch (err: any) {
      setErrorMsg(err.message || 'Chat error')
    } finally {
      setIsChatting(false)
    }
  }

  // Voice Recording & AI Transcription
  async function toggleVoiceRecording() {
    if (isRecording) {
      setIsRecording(false)

      if (processorRef.current) {
        try { processorRef.current.disconnect() } catch {}
      }
      if (audioContextRef.current) {
        try { audioContextRef.current.close() } catch {}
      }
      if (mediaStreamRef.current) {
        try { mediaStreamRef.current.getTracks().forEach((t) => t.stop()) } catch {}
      }

      const chunks = audioChunksRef.current
      if (!chunks || chunks.length === 0) return

      const totalLength = chunks.reduce((acc, c) => acc + c.length, 0)
      if (totalLength < 3000) {
        setErrorMsg('Audio clip too short. Please speak your instruction and click to transcribe.')
        setTimeout(() => setErrorMsg(null), 3500)
        return
      }

      const merged = new Float32Array(totalLength)
      let offset = 0
      for (const chunk of chunks) {
        merged.set(chunk, offset)
        offset += chunk.length
      }

      const sampleRate = audioContextRef.current?.sampleRate || 16000
      const wavBlob = encodeWAV(merged, sampleRate)

      setIsTranscribing(true)
      setErrorMsg(null)
      try {
        const res = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'audio/wav' },
          body: wavBlob
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Transcription failed' }))
          throw new Error(err.error || 'Failed to transcribe audio')
        }

        const json = await res.json()
        if (json.text && json.text.trim()) {
          setChat(json.text.trim())
          setSuccessMsg(`Dictated: "${json.text.trim()}"`)
          setTimeout(() => setSuccessMsg(null), 3000)
        } else {
          setErrorMsg('No speech detected. Please speak clearly into your microphone.')
          setTimeout(() => setErrorMsg(null), 3500)
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Transcription error'
        setErrorMsg(msg)
        setTimeout(() => setErrorMsg(null), 4000)
      } finally {
        setIsTranscribing(false)
      }
      return
    }

    if (!navigator?.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone access is not supported on this browser.')
      setTimeout(() => setErrorMsg(null), 4000)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream

      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const audioCtx = new AudioContextClass()
      audioContextRef.current = audioCtx

      const source = audioCtx.createMediaStreamSource(stream)
      const processor = audioCtx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      audioChunksRef.current = []

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0)
        audioChunksRef.current.push(new Float32Array(inputData))
      }

      source.connect(processor)
      processor.connect(audioCtx.destination)

      setIsRecording(true)
      setErrorMsg(null)
    } catch (err: unknown) {
      setIsRecording(false)
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('Permission') || msg.includes('NotAllowed') || msg.includes('Permission denied')) {
        setErrorMsg('Microphone access denied. Please click the lock or camera icon in your address bar to allow microphone permissions.')
      } else {
        setErrorMsg('Could not start microphone: ' + msg)
      }
      setTimeout(() => setErrorMsg(null), 4000)
    }
  }

  // Cleanup media stream on unmount
  useEffect(() => {
    return () => {
      if (processorRef.current) {
        try { processorRef.current.disconnect() } catch {}
      }
      if (audioContextRef.current) {
        try { audioContextRef.current.close() } catch {}
      }
      if (mediaStreamRef.current) {
        try { mediaStreamRef.current.getTracks().forEach((t) => t.stop()) } catch {}
      }
    }
  }, [])

  // PDF Export
  async function onExport() {
    const el = document.getElementById('resume')
    if (!el || isExporting) return
    setIsExporting(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: el.outerHTML })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Export failed' }))
        throw new Error(err.error || 'Export failed')
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const safeName = data.basics.fullName.trim().replace(/\s+/g, '_') || 'Resume'
      a.download = `${safeName}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err: any) {
      setErrorMsg(err.message || 'Export error')
    } finally {
      setIsExporting(false)
    }
  }

  // File Upload Ingestion
  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || isParsing) return
    setIsParsing(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/parse', { method: 'POST', body: fd })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Parse failed' }))
        throw new Error(err.error || 'Failed to parse file')
      }

      const parsed = await res.json()
      const hasContent =
        Boolean(parsed?.basics?.fullName?.trim()) ||
        Boolean(parsed?.experience?.length) ||
        Boolean(parsed?.education?.length) ||
        Boolean(parsed?.skills?.length)

      if (!parsed || !parsed.basics || !hasContent) {
        throw new Error(
          'Could not extract readable resume sections from this file. Please ensure it contains readable text or images, or paste text directly.'
        )
      }
      if (!parsed.basics.fullName?.trim()) {
        parsed.basics.fullName = 'Candidate'
      }
      clearSuggestions()
      setHasRoasted(false)
      const nextMeta = { ...data.meta, ...(parsed.meta || {}) }
      const nextBasics = {
        ...data.basics,
        ...(parsed.basics || {}),
        photoUrl: parsed.basics?.photoUrl || data.basics?.photoUrl || ''
      }
      set({ ...data, ...parsed, basics: nextBasics, meta: nextMeta })
      setActiveTab('basics')
      setSuccessMsg(`Resume imported! Auto-detected layout "${nextMeta.templateId}".`)
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (err: any) {
      setErrorMsg(err.message || 'Parse error')
    } finally {
      setIsParsing(false)
      e.target.value = ''
    }
  }

  // Plain Text / Markdown Paste Ingestion Fallback
  async function onImportPastedText() {
    if (!pastedText.trim() || isParsing) return
    setIsParsing(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: pastedText.trim() })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Import failed' }))
        throw new Error(err.error || 'Failed to import pasted text')
      }

      const parsed = await res.json()
      if (!parsed || !parsed.basics) {
        throw new Error('Failed to parse resume text. Please check the text format.')
      }
      if (!parsed.basics.fullName?.trim()) {
        parsed.basics.fullName = 'Candidate'
      }
      clearSuggestions()
      setHasRoasted(false)
      const nextMeta = { ...data.meta, ...(parsed.meta || {}) }
      const nextBasics = {
        ...data.basics,
        ...(parsed.basics || {}),
        photoUrl: parsed.basics?.photoUrl || data.basics?.photoUrl || ''
      }
      set({ ...data, ...parsed, basics: nextBasics, meta: nextMeta })
      setPastedText('')
      setActiveTab('basics')
      setSuccessMsg(`Resume imported! Auto-detected layout "${nextMeta.templateId}".`)
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (err: any) {
      setErrorMsg(err.message || 'Import error')
    } finally {
      setIsParsing(false)
    }
  }

  // Manual Section Updaters
  function updateBasics(field: keyof typeof data.basics, value: string) {
    set({
      ...data,
      basics: {
        ...data.basics,
        [field]: value
      }
    })
  }

  function updateExperience(id: string, field: string, value: any) {
    set({
      ...data,
      experience: data.experience.map((exp) => (exp.id === id ? { ...exp, [field]: value } : exp))
    })
  }

  function addExperience() {
    const newId = `exp-${Date.now()}`
    set({
      ...data,
      experience: [
        {
          id: newId,
          company: 'New Company',
          position: 'Role Title',
          startDate: '2023',
          endDate: 'Present',
          highlights: ['Accomplished project milestone resulting in measurable team impact.']
        },
        ...data.experience
      ]
    })
  }

  function deleteExperience(id: string) {
    set({
      ...data,
      experience: data.experience.filter((exp) => exp.id !== id)
    })
  }

  function addHighlight(expId: string) {
    set({
      ...data,
      experience: data.experience.map((exp) =>
        exp.id === expId ? { ...exp, highlights: [...exp.highlights, ''] } : exp
      )
    })
  }

  function updateHighlight(expId: string, idx: number, value: string) {
    set({
      ...data,
      experience: data.experience.map((exp) => {
        if (exp.id !== expId) return exp
        const next = [...exp.highlights]
        next[idx] = value
        return { ...exp, highlights: next }
      })
    })
  }

  function deleteHighlight(expId: string, idx: number) {
    set({
      ...data,
      experience: data.experience.map((exp) => {
        if (exp.id !== expId) return exp
        return { ...exp, highlights: exp.highlights.filter((_, i) => i !== idx) }
      })
    })
  }

  function updateEducation(id: string, field: string, value: string) {
    set({
      ...data,
      education: data.education.map((edu) => (edu.id === id ? { ...edu, [field]: value } : edu))
    })
  }

  function addEducation() {
    const newId = `edu-${Date.now()}`
    set({
      ...data,
      education: [
        {
          id: newId,
          institution: 'University Name',
          degree: 'B.S. in Business Administration',
          endDate: '2022'
        },
        ...data.education
      ]
    })
  }

  function deleteEducation(id: string) {
    set({
      ...data,
      education: data.education.filter((edu) => edu.id !== id)
    })
  }

  function updateSkillCategory(idx: number, category: string) {
    const next = [...data.skills]
    next[idx] = { ...next[idx], category }
    set({ ...data, skills: next })
  }

  function updateSkillItems(idx: number, rawString: string) {
    const items = rawString
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const next = [...data.skills]
    next[idx] = { ...next[idx], items }
    set({ ...data, skills: next })
  }

  function addSkillCategory() {
    set({
      ...data,
      skills: [...data.skills, { category: 'Key Competencies', items: ['Project Management', 'Client Relations', 'Process Improvement'] }]
    })
  }

  function deleteSkillCategory(idx: number) {
    set({
      ...data,
      skills: data.skills.filter((_, i) => i !== idx)
    })
  }

  function addCustomSection() {
    const newId = `sec-${Date.now()}`
    set({
      ...data,
      customSections: [
        ...(data.customSections || []),
        { id: newId, title: 'New Section', items: ['Item detail here'] }
      ]
    })
  }

  function updateCustomSectionTitle(idx: number, title: string) {
    const next = [...(data.customSections || [])]
    if (!next[idx]) return
    next[idx] = { ...next[idx], title }
    set({ ...data, customSections: next })
  }

  function deleteCustomSection(idx: number) {
    const next = [...(data.customSections || [])]
    next.splice(idx, 1)
    set({ ...data, customSections: next })
  }

  function addCustomItem(secIdx: number) {
    const next = [...(data.customSections || [])]
    if (!next[secIdx]) return
    next[secIdx] = { ...next[secIdx], items: [...next[secIdx].items, ''] }
    set({ ...data, customSections: next })
  }

  function updateCustomItem(secIdx: number, itemIdx: number, value: string) {
    const next = [...(data.customSections || [])]
    if (!next[secIdx]) return
    const nextItems = [...next[secIdx].items]
    nextItems[itemIdx] = value
    next[secIdx] = { ...next[secIdx], items: nextItems }
    set({ ...data, customSections: next })
  }

  function deleteCustomItem(secIdx: number, itemIdx: number) {
    const next = [...(data.customSections || [])]
    if (!next[secIdx]) return
    next[secIdx] = {
      ...next[secIdx],
      items: next[secIdx].items.filter((_, i) => i !== itemIdx)
    }
    set({ ...data, customSections: next })
  }

  const unappliedCount = suggestions.filter((s) => !s.applied && !s.dismissed).length

  if (!mounted) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5F5F7]">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/logo.png"
            alt="ResumeForge AI"
            className="w-20 h-20 object-contain"
          />
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-800 rounded-full animate-spin" />
            <span className="text-xs font-medium text-zinc-500">Loading ResumeForge AI...</span>
          </div>
        </div>
      </div>
    )
  }

  const ActiveTemplate = TEMPLATE_COMPONENTS[data.meta.templateId] || Cupertino

  return (
    <div className="flex flex-col h-screen bg-[#fdf8f6] text-[#1d1b1a] font-body antialiased overflow-hidden">
      {/* Top App Navbar */}
      <header className="h-14 bg-white border-b border-[#e0c0b1]/60 px-3 sm:px-6 flex items-center justify-between shrink-0 z-30 shadow-2xs gap-2">
        {/* Left: Brand & Status */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="ResumeForge AI Logo"
              className="w-9 h-9 sm:w-11 sm:h-11 object-contain shrink-0"
            />
            <div className="flex items-center gap-2">
              <h1 className="text-xs sm:text-sm font-bold font-display tracking-tight text-[#1d1b1a] hidden xs:inline">
                ResumeForge AI
              </h1>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-[#f0fdf4] px-2.5 py-0.5 rounded-full border border-emerald-200/80">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Saved
          </span>
          <div className="hidden sm:block">
            <XpTrackerCompact />
          </div>
        </div>

        {/* Center: Top Navigation Modes (Desktop only) */}
        <div className="hidden lg:flex items-center gap-8 text-xs font-semibold font-display">
          <button
            onClick={() => {
              setActiveTab('basics')
              if (isEditorCollapsed) setIsEditorCollapsed(false)
            }}
            className="text-[#9d4300] border-b-2 border-[#FBB85A] pb-1 font-bold transition flex items-center gap-1.5"
          >
            <span>Studio Workspace</span>
          </button>
          <button
            onClick={() => setIsGalleryOpen(true)}
            className="text-[#584237] hover:text-[#1d1b1a] pb-1 transition cursor-pointer flex items-center gap-1.5"
          >
            <span>Templates</span>
          </button>
        </div>

        {/* Right: History, Preview & Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">

          <div className="hidden sm:flex items-center gap-1.5">
            {/* Undo button */}
            <div className="flex items-center bg-[#f8f3f0] border border-[#e0c0b1]/70 rounded-lg p-0.5 text-xs text-[#584237]">
              <button
                onClick={undo}
                disabled={history.length === 0}
                title="Undo last change"
                className="px-2 py-1 hover:bg-white rounded hover:text-[#1d1b1a] disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium"
              >
                <span>↺</span>
                <span className="hidden md:inline">Undo</span>
                {history.length > 0 && <span className="text-[10px] text-[#8c7164]">({history.length})</span>}
              </button>
              <div className="w-px h-3 bg-[#e0c0b1]/60 mx-0.5" />
              <button
                onClick={() => {
                  if (window.confirm('Reset resume to default template sample? This will clear current changes.')) {
                    resetToDefault()
                    setHasRoasted(false)
                  }
                }}
                title="Reset to default template sample"
                className="px-2 py-1 hover:bg-white rounded hover:text-[#1d1b1a] transition font-medium"
              >
                Reset
              </button>
            </div>

            {/* Notification / Audit trigger */}
            <button
              onClick={() => setActiveTab('review')}
              className="relative p-1.5 rounded-lg border border-[#e0c0b1]/70 bg-[#f8f3f0] hover:bg-white text-[#584237] hover:text-[#1d1b1a] transition cursor-pointer"
              title="View AI Audit recommendations"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unappliedCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FBB85A] ring-2 ring-white" />
              )}
            </button>
          </div>

          {/* Preview Modal Trigger */}
          <button
            onClick={() => setIsPreviewOpen(true)}
            className="hidden lg:flex border border-[#e0c0b1]/80 hover:bg-[#f8f3f0] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold font-display text-[#1d1b1a] transition items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
            title="Preview full resume distraction-free"
          >
            <svg className="w-3.5 h-3.5 text-[#8c7164]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>Preview</span>
          </button>

          {/* Export Button (Desktop only; on tablet/mobile it lives in bottom bar) */}
          <button
            onClick={onExport}
            disabled={isExporting}
            className="hidden lg:flex bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition disabled:opacity-50 items-center gap-1.5 cursor-pointer shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>{isExporting ? 'Exporting...' : 'Export PDF'}</span>
          </button>

          {/* User Avatar */}
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full ring-2 ring-[#e0c0b1] overflow-hidden shrink-0 bg-[#32302f] flex items-center justify-center text-white text-[10px] sm:text-[11px] font-bold font-display shadow-2xs">
            {data.basics.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'AM'}
          </div>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Leftmost Sub-Column: Category Navigation Strip (Hidden on mobile < md) */}
        <aside
          className={`${
            isSidebarOpen ? 'hidden md:flex' : 'hidden lg:flex'
          } w-44 xl:w-48 shrink-0 bg-white border-r border-[#ece7e5] flex-col justify-between p-3 pb-20 lg:pb-3 gap-1 z-10 select-none`}
        >
          <div className="flex flex-col gap-1">
            {/* Navigation Items */}
            <button
              onClick={() => handleSelectTab('basics')}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === 'basics'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs'
                  : 'text-[#584237] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Basics</span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab('experience')}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === 'experience'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs'
                  : 'text-[#584237] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>Experience</span>
              </div>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  activeTab === 'experience' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
                }`}
              >
                {data.experience.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('education')}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === 'education'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs'
                  : 'text-[#584237] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5" />
                </svg>
                <span>Education</span>
              </div>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  activeTab === 'education' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
                }`}
              >
                {data.education.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('skills')}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === 'skills'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs'
                  : 'text-[#584237] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>Skills</span>
              </div>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  activeTab === 'skills' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
                }`}
              >
                {data.skills.length}
              </span>
            </button>

            <button
              onClick={() => handleSelectTab('sections')}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === 'sections'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs'
                  : 'text-[#584237] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                <span>Custom Sections</span>
              </div>
              {(data.customSections || []).length > 0 && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                    activeTab === 'sections' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
                  }`}
                >
                  {(data.customSections || []).length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleSelectTab('review')}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs'
                  : 'text-[#584237] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>AI Review</span>
              </div>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  activeTab === 'review'
                    ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]'
                    : 'bg-[#FBB85A]/20 text-[#9d4300]'
                }`}
              >
                {unappliedCount > 0 ? unappliedCount : 'NEW'}
              </span>
            </button>
          </div>

          {/* Import / Ingest Button at bottom */}
          <button
            onClick={() => handleSelectTab('import')}
            className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-medium font-display transition-all text-left cursor-pointer ${
              activeTab === 'import'
                ? 'bg-[#f2edeb] text-[#1d1b1a] font-bold border border-[#e0c0b1]'
                : 'text-[#8c7164] hover:bg-[#f8f3f0] hover:text-[#1d1b1a]'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span>Import Resume</span>
          </button>
        </aside>

        {/* Center Sub-Column: Editor Form / Review Content Panel */}
        <div
          className={`${
            isSidebarOpen ? 'flex' : 'hidden lg:flex'
          } ${
            isEditorCollapsed ? 'lg:hidden' : 'w-full md:flex-1 lg:flex-initial lg:w-[420px] xl:w-[460px] 2xl:w-[480px]'
          } shrink-0 bg-white border-r border-[#ece7e5] flex-col h-full z-10 transition-all`}
        >
          {/* Content Panel Header */}
          {activeTab === 'review' ? (
            <div className="p-4 border-b border-[#ece7e5] bg-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    setIsEditorCollapsed(true)
                    setMobileTab('preview')
                    setTimeout(() => autoFitPreview(), 50)
                  }}
                  className="p-1.5 rounded-lg text-[#8c7164] hover:text-[#1d1b1a] hover:bg-[#f8f3f0] transition cursor-pointer border border-transparent hover:border-[#e0c0b1]"
                  title="Collapse editor panel"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                  </svg>
                </button>
              </div>
              <button
                onClick={onReview}
                disabled={isAuditing}
                className="bg-[#1d1b1a] hover:bg-[#382d28] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <svg className={`w-3.5 h-3.5 text-[#FBB85A] ${isAuditing ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" fill="#FBB85A" stroke="#FBB85A" />
                </svg>
                <span>{isAuditing ? 'Roasting...' : 'Roast'}</span>
              </button>
            </div>
          ) : (
            <div className="p-3 px-4 border-b border-[#ece7e5] bg-white flex items-center justify-between shrink-0">
              {/* Collapse Editor Button */}
              <button
                onClick={() => {
                  setIsEditorCollapsed(true)
                  setMobileTab('preview')
                  setTimeout(() => autoFitPreview(), 50)
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#584237] hover:text-[#1d1b1a] py-1 px-2 rounded-lg hover:bg-[#f8f3f0] transition cursor-pointer border border-transparent hover:border-[#e0c0b1]"
                title="Collapse editor panel to expand preview"
              >
                <svg className="w-3.5 h-3.5 text-[#8c7164]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                </svg>
              </button>

              {/* Template selector */}
              <div className="flex items-center gap-1.5">
                <div ref={templateDropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsTemplateDropdownOpen((prev) => !prev)}
                    className="flex items-center justify-between gap-2 bg-[#fdf8f6] hover:bg-[#f8f3f0] border border-[#e0c0b1] text-xs font-semibold text-[#1d1b1a] py-1.5 pl-3 pr-2.5 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FBB85A]/25 focus:border-[#FBB85A] transition shadow-2xs"
                  >
                    <span className="truncate max-w-[150px]">
                      {TEMPLATES_CATALOG.find((t) => t.id === data.meta.templateId)?.name || 'Select Template'}
                    </span>
                    <svg
                      className={`w-3.5 h-3.5 text-[#8c7164] transition-transform duration-150 ${
                        isTemplateDropdownOpen ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Custom Dropdown Menu */}
                  {isTemplateDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-52 bg-white border border-[#e0c0b1] rounded-xl shadow-lg p-1.5 z-50 flex flex-col gap-0.5 max-h-72 overflow-y-auto no-scrollbar">
                      {TEMPLATES_CATALOG.map((t) => {
                        const isSelected = data.meta.templateId === t.id
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              set({
                                ...data,
                                meta: {
                                  ...data.meta,
                                  templateId: t.id
                                }
                              })
                              setIsTemplateDropdownOpen(false)
                            }}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer text-left w-full ${
                              isSelected
                                ? 'bg-[#f8f3f0] text-[#1d1b1a] font-bold'
                                : 'text-[#584237] hover:bg-[#fdf8f6] hover:text-[#1d1b1a]'
                            }`}
                          >
                            {isSelected ? (
                              <svg className="w-3.5 h-3.5 text-[#FBB85A] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <div className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span className="truncate">{t.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                {data.meta.templateId === 'timeline' && (
                  <div className="flex items-center pl-1 border-l border-[#e0c0b1]" title="Custom Sidebar Color">
                    <input
                      type="color"
                      value={data.meta.sidebarColor || '#384950'}
                      onChange={(e) =>
                        set({
                          ...data,
                          meta: { ...data.meta, sidebarColor: e.target.value }
                        })
                      }
                      className="w-5 h-5 rounded cursor-pointer border border-[#e0c0b1] p-0"
                    />
                  </div>
                )}
                {data.meta.templateId === 'banner' && (
                  <div className="flex items-center pl-1 border-l border-[#e0c0b1]" title="Custom Banner Color">
                    <input
                      type="color"
                      value={data.meta.accentColor || '#1e293b'}
                      onChange={(e) =>
                        set({
                          ...data,
                          meta: { ...data.meta, accentColor: e.target.value }
                        })
                      }
                      className="w-5 h-5 rounded cursor-pointer border border-[#e0c0b1] p-0"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile Category Navigation Bar (Visible only on screens < md) */}
          <div className="md:hidden flex items-center gap-1.5 p-2 bg-[#fdf8f6] border-b border-[#ece7e5] overflow-x-auto no-scrollbar shrink-0">
            <button
              onClick={() => handleSelectTab('basics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'basics'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>Basics</span>
            </button>
            <button
              onClick={() => handleSelectTab('experience')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'experience'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>Experience</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                activeTab === 'experience' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
              }`}>
                {data.experience.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab('education')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'education'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>Education</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                activeTab === 'education' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
              }`}>
                {data.education.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab('skills')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'skills'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>Skills</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                activeTab === 'skills' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
              }`}>
                {data.skills.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab('sections')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'sections'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>Sections</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                activeTab === 'sections' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
              }`}>
                {(data.customSections || []).length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab('review')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'review'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>AI Review</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                activeTab === 'review' ? 'bg-[#1d1b1a]/15 text-[#1d1b1a]' : 'bg-[#f2edeb] text-[#8c7164]'
              }`}>
                {unappliedCount}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab('import')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'import'
                  ? 'bg-[#FBB85A] text-[#1d1b1a] shadow-xs font-bold'
                  : 'bg-white text-[#584237] hover:text-[#1d1b1a] border border-[#ece7e5]'
              }`}
            >
              <span>Import</span>
            </button>
          </div>

          {/* Feedback alerts */}
          {errorMsg && (
            <div className="m-3 mb-0 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-xl border border-red-200 flex items-start justify-between">
              <span className="truncate pr-1">{errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="font-bold hover:text-red-800">
                ×
              </button>
            </div>
          )}
          {successMsg && (
            <div className="m-3 mb-0 bg-[#f0fdf4] text-emerald-800 text-xs px-3 py-2 rounded-xl border border-emerald-200/80 flex items-start justify-between font-medium">
              <span>{successMsg}</span>
              <button onClick={() => setSuccessMsg(null)} className="font-bold hover:text-emerald-900">
                ×
              </button>
            </div>
          )}

          {/* Scrollable Tab Content Body */}
          <div
            className="flex-1 overflow-y-auto p-4 pb-24 lg:pb-4 flex flex-col gap-4 no-scrollbar"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {/* TAB 1: BASICS */}
            {activeTab === 'basics' && (
              <div className="flex flex-col gap-4">
                {/* Profile Photo / Headshot */}
                <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white border border-[#e0c0b1] shadow-2xs">
                  <div className="relative shrink-0">
                    {data.basics.photoUrl ? (
                      <img
                        src={data.basics.photoUrl}
                        alt="Profile Preview"
                        className="w-14 h-14 rounded-full object-cover border-2 border-[#FBB85A] shadow-xs"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-[#f8f3f0] border border-[#e0c0b1] flex items-center justify-center text-[#8c7164]">
                        <svg className="w-6 h-6 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold font-display text-[#1d1b1a]">Profile Photo / Picture</div>
                    <p className="text-[11px] text-[#584237] truncate mt-0.5">
                      {data.basics.photoUrl ? 'Photo attached and active on templates' : 'Add an optional photo or headshot'}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <label className="text-[11px] font-semibold text-[#1d1b1a] bg-[#f8f3f0] hover:bg-[#f2edeb] border border-[#e0c0b1] px-2.5 py-1 rounded-lg cursor-pointer transition">
                        {data.basics.photoUrl ? 'Change Photo' : 'Upload Photo'}
                        <input
                          type="file"
                          accept="image/*,.png,.jpg,.jpeg,.webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              const reader = new FileReader()
                              reader.onload = (event) => {
                                if (event.target?.result) {
                                  updateBasics('photoUrl', event.target.result as string)
                                }
                              }
                              reader.readAsDataURL(file)
                            }
                          }}
                        />
                      </label>
                      {data.basics.photoUrl && (
                        <button
                          type="button"
                          onClick={() => updateBasics('photoUrl', '')}
                          className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1d1b1a] mb-1.5 block font-display">Full Name</label>
                  <div className="relative">
                    <input
                      className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-2 pr-9 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                      value={data.basics.fullName}
                      onChange={(e) => updateBasics('fullName', e.target.value)}
                      placeholder="e.g. Alex Morgan"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#FBB85A]">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1d1b1a] mb-1.5 block font-display">Professional Headline</label>
                  <input
                    className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-2 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                    value={data.basics.headline}
                    onChange={(e) => updateBasics('headline', e.target.value)}
                    placeholder="e.g. Operations Director, Marketing Lead, Project Manager"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#1d1b1a] mb-1.5 block font-display">Email</label>
                    <input
                      type="email"
                      className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-2 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                      value={data.basics.email}
                      onChange={(e) => updateBasics('email', e.target.value)}
                      placeholder="alex@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1d1b1a] mb-1.5 block font-display">Phone</label>
                    <input
                      type="tel"
                      className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-2 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                      value={data.basics.phone}
                      onChange={(e) => updateBasics('phone', e.target.value)}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1d1b1a] mb-1.5 block font-display">Location</label>
                  <div className="relative">
                    <input
                      className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-2 pr-9 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                      value={data.basics.location}
                      onChange={(e) => updateBasics('location', e.target.value)}
                      placeholder="e.g. San Francisco, CA"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#FBB85A]">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1d1b1a] mb-1.5 block font-display">Professional Summary</label>
                  <textarea
                    rows={5}
                    className="w-full bg-white border border-[#e0c0b1] rounded-xl p-3 text-xs font-medium text-[#1d1b1a] leading-relaxed focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition resize-y"
                    value={data.basics.summary}
                    onChange={(e) => updateBasics('summary', e.target.value)}
                    placeholder="Summary of your background, core expertise, and measurable accomplishments..."
                  />
                </div>
              </div>
            )}

          {/* TAB 2: EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1d1b1a] uppercase tracking-wider font-display">
                  Work History ({data.experience.length})
                </span>
                <button
                  onClick={addExperience}
                  className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                >
                  <span>+</span> Add Role
                </button>
              </div>

              {data.experience.length === 0 ? (
                <div className="text-center py-8 text-[#8c7164] text-xs border border-dashed border-[#e0c0b1] rounded-2xl p-6 bg-[#fdf8f6]">
                  No experience entries. Click &quot;+ Add Role&quot; above.
                </div>
              ) : (
                data.experience.map((exp, expIdx) => (
                  <div
                    key={exp.id || expIdx}
                    className="border border-[#ece7e5] hover:border-[#e0c0b1] rounded-2xl p-4 bg-white flex flex-col gap-3 relative shadow-xs transition"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#f2edeb]">
                      <span className="text-xs font-bold font-display text-[#1d1b1a] truncate max-w-[280px]">
                        {exp.position || 'Untitled'} {exp.company ? `@ ${exp.company}` : ''}
                      </span>
                      <button
                        onClick={() => deleteExperience(exp.id)}
                        className="text-xs text-[#8c7164] hover:text-red-600 font-medium px-1 py-0.5 transition cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">Position</label>
                        <input
                          className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                          value={exp.position}
                          onChange={(e) => updateExperience(exp.id, 'position', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">Company</label>
                        <input
                          className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                          value={exp.company}
                          onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">Start Date</label>
                        <input
                          className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                          value={exp.startDate}
                          onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">End Date</label>
                        <input
                          className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                          value={exp.endDate}
                          onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Highlights */}
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-[#584237] font-display">Bullet Points</label>
                        <button
                          onClick={() => addHighlight(exp.id)}
                          className="text-xs text-[#9d4300] hover:text-[#FBB85A] font-bold font-display transition cursor-pointer"
                        >
                          + Add Bullet
                        </button>
                      </div>

                      {exp.highlights.map((h, hIdx) => (
                        <div key={hIdx} className="flex items-start gap-1.5">
                          <textarea
                            rows={2}
                            className="flex-1 bg-white border border-[#e0c0b1] rounded-xl px-3 py-2 text-xs font-medium text-[#1d1b1a] resize-none focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 leading-relaxed transition"
                            value={h}
                            onChange={(e) => updateHighlight(exp.id, hIdx, e.target.value)}
                          />
                          <button
                            onClick={() => deleteHighlight(exp.id, hIdx)}
                            className="text-[#8c7164] hover:text-red-500 text-sm px-1 font-bold mt-1 transition cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: EDUCATION */}
          {activeTab === 'education' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1d1b1a] uppercase tracking-wider font-display">
                  Education ({data.education.length})
                </span>
                <button
                  onClick={addEducation}
                  className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                >
                  <span>+</span> Add Education
                </button>
              </div>

              {data.education.length === 0 ? (
                <div className="text-center py-8 text-[#8c7164] text-xs border border-dashed border-[#e0c0b1] rounded-2xl p-6 bg-[#fdf8f6]">
                  No education entries. Click &quot;+ Add Education&quot; above.
                </div>
              ) : (
                data.education.map((edu, eduIdx) => (
                  <div
                    key={edu.id || eduIdx}
                    className="border border-[#ece7e5] hover:border-[#e0c0b1] rounded-2xl p-4 bg-white flex flex-col gap-3 shadow-xs transition"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#f2edeb]">
                      <span className="text-xs font-bold font-display text-[#1d1b1a] truncate max-w-[280px]">
                        {edu.institution || 'New School'}
                      </span>
                      <button
                        onClick={() => deleteEducation(edu.id)}
                        className="text-xs text-[#8c7164] hover:text-red-600 font-medium px-1 py-0.5 transition cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">Institution</label>
                      <input
                        className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                        value={edu.institution}
                        onChange={(e) => updateEducation(edu.id, 'institution', e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">Degree</label>
                        <input
                          className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                          value={edu.degree}
                          onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">End Date</label>
                        <input
                          className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                          value={edu.endDate}
                          onChange={(e) => updateEducation(edu.id, 'endDate', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: SKILLS */}
          {activeTab === 'skills' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1d1b1a] uppercase tracking-wider font-display">
                  Skill Groups ({data.skills.length})
                </span>
                <button
                  onClick={addSkillCategory}
                  className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                >
                  <span>+</span> Add Group
                </button>
              </div>

              {data.skills.length === 0 ? (
                <div className="text-center py-8 text-[#8c7164] text-xs border border-dashed border-[#e0c0b1] rounded-2xl p-6 bg-[#fdf8f6]">
                  No skills added. Click &quot;+ Add Group&quot; above.
                </div>
              ) : (
                data.skills.map((s, sIdx) => (
                  <div
                    key={sIdx}
                    className="border border-[#ece7e5] hover:border-[#e0c0b1] rounded-2xl p-4 bg-white flex flex-col gap-3 shadow-xs transition"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#f2edeb]">
                      <span className="text-xs font-bold font-display text-[#1d1b1a]">{s.category || 'Category'}</span>
                      <button
                        onClick={() => deleteSkillCategory(sIdx)}
                        className="text-xs text-[#8c7164] hover:text-red-600 font-medium px-1 py-0.5 transition cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">Category Title</label>
                      <input
                        className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                        value={s.category}
                        onChange={(e) => updateSkillCategory(sIdx, e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#584237] block mb-1 font-display">
                        Skills (comma-separated)
                      </label>
                      <input
                        className="w-full bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                        value={s.items.join(', ')}
                        onChange={(e) => updateSkillItems(sIdx, e.target.value)}
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {s.items.map((item, itemIdx) => (
                        <span
                          key={itemIdx}
                          className="bg-[#f8f3f0] border border-[#e0c0b1] text-[#584237] px-2.5 py-0.5 rounded-lg text-xs font-medium font-display"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4.5: CUSTOM SECTIONS */}
          {activeTab === 'sections' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1d1b1a] uppercase tracking-wider font-display">
                  Additional Sections ({(data.customSections || []).length})
                </span>
                <button
                  onClick={addCustomSection}
                  className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                >
                  <span>+</span> Add Section
                </button>
              </div>

              {(!data.customSections || data.customSections.length === 0) ? (
                <div className="text-center py-8 text-[#8c7164] text-xs border border-dashed border-[#e0c0b1] rounded-2xl p-6 bg-[#fdf8f6]">
                  No additional sections added. Click &quot;+ Add Section&quot; to add Languages, References, or Certifications.
                </div>
              ) : (
                data.customSections.map((sec, secIdx) => (
                  <div
                    key={secIdx}
                    className="border border-[#ece7e5] hover:border-[#e0c0b1] rounded-2xl p-4 bg-white flex flex-col gap-3 shadow-xs transition"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#f2edeb]">
                      <input
                        className="font-bold text-xs font-display text-[#1d1b1a] bg-transparent border-b border-transparent hover:border-[#e0c0b1] focus:border-[#FBB85A] focus:outline-none px-1"
                        value={sec.title}
                        placeholder="Section Title (e.g. Languages, References)"
                        onChange={(e) => updateCustomSectionTitle(secIdx, e.target.value)}
                      />
                      <button
                        onClick={() => deleteCustomSection(secIdx)}
                        className="text-xs text-[#8c7164] hover:text-red-600 font-medium px-1 py-0.5 transition cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>

                    <div className="space-y-2 mt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-[#584237] font-display">Items / Details</label>
                        <button
                          onClick={() => addCustomItem(secIdx)}
                          className="text-xs text-[#9d4300] hover:text-[#FBB85A] font-bold font-display transition cursor-pointer"
                        >
                          + Add Line
                        </button>
                      </div>

                      {sec.items.map((item, itemIdx) => (
                        <div key={itemIdx} className="flex items-center gap-1.5">
                          <input
                            className="flex-1 bg-white border border-[#e0c0b1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#1d1b1a] focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 transition"
                            value={item}
                            placeholder="Detail line..."
                            onChange={(e) => updateCustomItem(secIdx, itemIdx, e.target.value)}
                          />
                          <button
                            onClick={() => deleteCustomItem(secIdx, itemIdx)}
                            className="text-[#8c7164] hover:text-red-500 text-xs px-1 font-bold transition cursor-pointer"
                            title="Remove line"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: AI REVIEW & ROAST */}
          {activeTab === 'review' && (
            <div className="flex flex-col gap-4">
              {/* Tough Love Roast Card (Only shows if Roast button was clicked) */}
              {hasRoasted && (
                isAuditing && !auditSummary?.roast ? (
                  <div className="bg-[#EA580B] rounded-2xl border-2 border-[#c2410c] p-4 sm:p-5 shadow-lg shadow-orange-950/15 flex flex-col gap-3 text-white animate-pulse">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-white shrink-0 border border-white/30">
                          <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                        </span>
                        <span className="text-[10px] font-bold tracking-wider uppercase font-display text-white">
                          TOUGH LOVE ROAST
                        </span>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full font-display bg-white/20 text-white border border-white/40">
                        ROASTING...
                      </span>
                    </div>
                    <div>
                      <div className="h-5 bg-white/30 rounded w-2/3 mb-2"></div>
                      <div className="h-3.5 bg-white/20 rounded w-full mb-1.5"></div>
                      <div className="h-3.5 bg-white/20 rounded w-4/5"></div>
                    </div>
                  </div>
                ) : auditSummary?.roast ? (
                  <div className="bg-[#EA580B] rounded-2xl border-2 border-[#c2410c] p-4 sm:p-5 shadow-lg shadow-orange-950/15 flex flex-col gap-3.5 transition-all text-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-white shrink-0 border border-white/30">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" fill="white" stroke="white" />
                          </svg>
                        </span>
                        <span className="text-[10px] font-bold tracking-wider uppercase font-display text-white">
                          TOUGH LOVE ROAST
                        </span>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full font-display border ${
                        auditSummary.roast.isSolid
                          ? 'bg-white text-[#EA580B] border-white'
                          : 'bg-white/20 text-white border-white/40'
                      }`}>
                        {auditSummary.roast.verdict}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-bold font-display text-white tracking-tight leading-snug">
                        {auditSummary.roast.headline}
                      </h3>
                      <p className="text-xs text-white/95 leading-relaxed mt-1.5 font-normal">
                        {auditSummary.roast.critique}
                      </p>
                    </div>

                    {/* Punchline Callout Box */}
                    <div className="bg-white rounded-xl p-3 sm:p-3.5 text-xs flex flex-col gap-1 border border-white/40 shadow-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#EA580B] font-display">
                        The Punchline
                      </span>
                      <p className="text-xs font-semibold text-[#1a1614] italic leading-relaxed">
                        &quot;{auditSummary.roast.punchline}&quot;
                      </p>
                    </div>
                  </div>
                ) : null
              )}
              {/* Bento Hero Card: AI Optimization */}
              <div className="bg-white rounded-2xl border border-[#ece7e5] p-4 sm:p-5 shadow-xs flex flex-col gap-3.5">
                {/* Header Tag & Top 2% Badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#9d4300]">
                    AI OPTIMIZATION
                  </div>
                  <span className="bg-[#f0fdf4] text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full border border-emerald-200/80 font-display">
                    Top 2%
                  </span>
                </div>

                {/* Big Metric Headline & Radial Gauge */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-bold font-display text-[#1d1b1a] tracking-tight">
                        {auditSummary ? `${auditSummary.atsScore}% ATS Match` : '98% ATS Match'}
                      </h3>
                    </div>
                    <p className="text-xs text-[#584237] mt-0.5">
                      Optimized for top recruiter & executive filtering criteria
                    </p>
                  </div>
                  <RadialGauge score={auditSummary ? auditSummary.atsScore : 98} />
                </div>

                {/* 4 KPI Score Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#f2edeb]">
                  <div className="bg-[#f8f3f0] rounded-xl p-2.5 text-center">
                    <div className="text-base font-bold font-display text-[#1d1b1a]">
                      {auditSummary ? auditSummary.overallScore : 85}
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-[#8c7164]">OVERALL</div>
                  </div>
                  <div className="bg-[#f8f3f0] rounded-xl p-2.5 text-center">
                    <div className="text-base font-bold font-display text-[#1d1b1a]">
                      {auditSummary ? `${auditSummary.metricScore}%` : '80%'}
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-[#8c7164]">METRICS</div>
                  </div>
                  <div className="bg-[#f8f3f0] rounded-xl p-2.5 text-center">
                    <div className="text-base font-bold font-display text-[#1d1b1a]">
                      {auditSummary ? `${auditSummary.clarityScore}%` : '90%'}
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-[#8c7164]">CLARITY</div>
                  </div>
                  <div className="bg-[#f8f3f0] rounded-xl p-2.5 text-center">
                    <div className="text-base font-bold font-display text-[#1d1b1a]">
                      {auditSummary ? `${auditSummary.atsScore}%` : '92%'}
                    </div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-[#8c7164]">ATS</div>
                  </div>
                </div>

                {/* Key Strengths Detected Box */}
                <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-3 text-xs flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-[11px] uppercase tracking-wide font-display">
                    <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    KEY STRENGTHS DETECTED
                  </div>
                  <ul className="space-y-1 text-emerald-950 text-xs pl-5 list-disc marker:text-emerald-500">
                    {(auditSummary?.keyStrengths && auditSummary.keyStrengths.length > 0
                      ? auditSummary.keyStrengths
                      : [
                          'Strong use of quantifiable metrics in key achievements such as cost reduction and efficiency gains.',
                          'Clear, chronological career progression with demonstrated leadership growth.'
                        ]
                    ).map((str, idx) => (
                      <li key={idx} className="leading-relaxed">{str}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Recommendations Section */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-[#584237] font-display">
                    <span>RECOMMENDATIONS ({unappliedCount})</span>
                  </div>
                  {suggestions.length > 0 && (
                    <button
                      onClick={clearSuggestions}
                      className="text-[11px] text-[#8c7164] hover:text-[#1d1b1a] transition cursor-pointer"
                    >
                      Clear suggestions
                    </button>
                  )}
                </div>

                {suggestions.length === 0 && !isAuditing && (
                  <div className="text-center py-8 text-[#8c7164] text-xs border border-dashed border-[#e0c0b1] rounded-2xl p-6 bg-[#fdf8f6]">
                    Click &quot;Re-Audit&quot; above to inspect your resume for improvements, quantifiable metrics, and ATS strength.
                  </div>
                )}

                {suggestions.map((sug) => {
                  const isApplied = sug.applied

                  return (
                    <div
                      key={sug.id}
                      className={`border rounded-2xl p-4 flex flex-col gap-2.5 transition shadow-xs ${
                        isApplied ? 'bg-[#f0fdf4]/50 border-emerald-300' : 'bg-white border-[#ece7e5] hover:border-[#e0c0b1]'
                      }`}
                    >
                      {/* Tags & Impact */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#f2edeb] text-[#584237] font-display">
                            {sug.section}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#f8f3f0] text-[#584237] font-display capitalize">
                            {sug.category.replace('-', ' ')}
                          </span>
                          {isApplied && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Applied ✓
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-emerald-700 font-display flex items-center gap-0.5">
                            <span>↗</span>
                            <span>
                              {sug.category === 'metric'
                                ? '+8 pts impact'
                                : sug.category === 'clarity'
                                ? '+6 pts impact'
                                : '+5 pts impact'}
                            </span>
                          </span>
                          <button
                            onClick={() => dismissSuggestion(sug.id)}
                            className="text-[#8c7164] hover:text-red-500 text-sm font-bold transition px-1"
                            title="Dismiss suggestion"
                          >
                            ×
                          </button>
                        </div>
                      </div>

                      {/* Title & Explanation */}
                      <div>
                        <h4 className="text-xs font-bold text-[#1d1b1a] font-display">{sug.title}</h4>
                        <p className="text-xs text-[#584237] leading-relaxed mt-1">{sug.explanation}</p>
                      </div>

                      {/* Before / After Diff comparison */}
                      <div className="flex flex-col gap-2 text-xs">
                        <div className="bg-[#f8f3f0] border border-[#e6e1df] rounded-xl p-2.5">
                          <p className="text-[#584237]/80 text-[11px] leading-relaxed italic">
                            &quot;{sug.originalText}&quot;
                          </p>
                        </div>
                        <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-2.5">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-800 block mb-1 font-display">
                            SUGGESTED REVISION
                          </span>
                          <p className="text-emerald-950 font-medium text-[11px] leading-relaxed">
                            &quot;{sug.suggestedText}&quot;
                          </p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          onClick={() => handleEditManually(sug)}
                          className="border border-[#e0c0b1] hover:bg-[#f8f3f0] text-[#1d1b1a] px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition cursor-pointer"
                        >
                          Edit Manually
                        </button>
                        <button
                          onClick={() => handleApplySuggestion(sug)}
                          disabled={isApplied}
                          className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer active:scale-98"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                          </svg>
                          <span>{isApplied ? 'Applied ✓' : 'Apply with AI'}</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Freeform Prompt / Chat Assistant (Bottom Docked) */}
              <div className="border border-[#e0c0b1] rounded-2xl p-3 bg-[#f8f3f0] flex flex-col gap-2 mt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-xs font-bold font-display text-[#1d1b1a]">
                    <svg className="w-3.5 h-3.5 text-[#FBB85A]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    Custom AI Request
                  </span>
                  {isRecording ? (
                    <span className="text-[10px] text-[#ea580c] font-bold flex items-center gap-1 font-display">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-ping" />
                      Recording voice... Click mic to transcribe
                    </span>
                  ) : isTranscribing ? (
                    <span className="text-[10px] text-[#9d4300] font-bold flex items-center gap-1 font-display">
                      <svg className="w-3 h-3 animate-spin text-[#ea580c]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                      </svg>
                      Transcribing with AI...
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#8c7164]">Press Enter to send</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 flex items-center">
                    <input
                      type="text"
                      className={`w-full bg-white border rounded-xl pl-3 pr-9 py-2 text-xs font-medium text-[#1d1b1a] focus:outline-none placeholder:text-[#8c7164]/60 transition ${
                        isRecording
                          ? 'border-[#ea580c] ring-2 ring-[#ea580c]/25'
                          : isTranscribing
                          ? 'border-[#FBB85A] ring-2 ring-[#FBB85A]/25'
                          : 'border-[#e0c0b1] focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25'
                      }`}
                      placeholder={
                        isRecording
                          ? 'Listening to your voice... Click mic to stop and transcribe'
                          : isTranscribing
                          ? 'Transcribing audio with Gemini...'
                          : 'e.g. Target this resume for an Operations Director or Senior Project Manager position'
                      }
                      value={chat}
                      disabled={isChatting || isTranscribing}
                      onChange={(e) => setChat(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          onChat()
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={toggleVoiceRecording}
                      disabled={isChatting || isTranscribing}
                      title={isRecording ? 'Stop recording and transcribe' : 'Dictate with voice'}
                      className={`absolute right-2 p-1.5 rounded-lg transition-all cursor-pointer ${
                        isRecording
                          ? 'bg-[#ea580c] text-white shadow-xs animate-pulse'
                          : isTranscribing
                          ? 'text-[#ea580c] cursor-wait'
                          : 'text-[#8c7164] hover:text-[#ea580c] hover:bg-[#f8f3f0]'
                      }`}
                    >
                      {isTranscribing ? (
                        <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                        </svg>
                      ) : isRecording ? (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="6" width="12" height="12" rx="2" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" x2="12" y1="19" y2="22" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <button
                    onClick={() => onChat()}
                    disabled={isChatting || isRecording || isTranscribing || !chat.trim()}
                    className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3.5 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>{isChatting ? 'Updating...' : 'Submit'}</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: IMPORT & TOOLS */}
          {activeTab === 'import' && (
            <div className="flex flex-col gap-4">
              {/* Option A: Upload File */}
              <div className="border border-[#ece7e5] hover:border-[#e0c0b1] rounded-2xl p-5 bg-white flex flex-col gap-3 shadow-xs transition">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FBB85A]" />
                  <h3 className="text-xs font-bold font-display text-[#1d1b1a] uppercase tracking-wider">
                    Option A: Upload Document (PDF, Image, Word, or TXT)
                  </h3>
                </div>
                <p className="text-xs text-[#584237]">
                  Supports any resume template format. AI transcribes all bullet points verbatim, auto-detects layout structure, and matches theme colors.
                </p>

                <div className="mt-1">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md,application/pdf,image/*"
                    disabled={isParsing}
                    onChange={onUpload}
                    className="w-full text-xs text-[#584237] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-[#e0c0b1] file:text-xs file:font-semibold file:font-display file:bg-[#f8f3f0] hover:file:bg-[#f2edeb] cursor-pointer disabled:opacity-50 transition"
                  />
                  {isParsing && (
                    <div className="flex items-center gap-2 text-xs text-[#9d4300] mt-3 font-semibold font-display">
                      <div className="w-3.5 h-3.5 border-2 border-[#e0c0b1] border-t-[#FBB85A] rounded-full animate-spin" />
                      Analyzing layout and transcribing resume verbatim into editor...
                    </div>
                  )}
                </div>
              </div>

              {/* Option B: Direct Plain Text / Markdown Paste */}
              <div className="border border-[#ece7e5] hover:border-[#e0c0b1] rounded-2xl p-5 bg-white flex flex-col gap-3 shadow-xs transition">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <h3 className="text-xs font-bold font-display text-[#1d1b1a] uppercase tracking-wider">
                    Option B: Paste Resume Text / Markdown
                  </h3>
                </div>
                <p className="text-xs text-[#584237]">
                  Ideal for complex 2-column resumes or quick copy-pastes from LinkedIn / Google Docs.
                </p>

                <textarea
                  rows={8}
                  className="w-full border border-[#e0c0b1] rounded-xl p-3 text-xs focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/25 font-mono leading-relaxed resize-none text-[#1d1b1a]"
                  placeholder="Paste your plain text or Markdown resume here..."
                  value={pastedText}
                  disabled={isParsing}
                  onChange={(e) => setPastedText(e.target.value)}
                />

                <div className="flex justify-end">
                  <button
                    onClick={onImportPastedText}
                    disabled={isParsing || !pastedText.trim()}
                    className="bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-4 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition disabled:opacity-40 cursor-pointer"
                  >
                    {isParsing ? 'Importing...' : 'Import Pasted Resume'}
                  </button>
                </div>
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Right Panel: Live Resume Preview */}
        <div
          id="preview-pane"
          className={`${
            isSidebarOpen ? 'hidden lg:flex' : 'flex'
          } flex-1 overflow-auto bg-[#f8f3f0] p-2 sm:p-6 lg:p-8 pb-24 lg:pb-8 flex flex-col items-center justify-start relative no-scrollbar select-none w-full`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Top Floating Controls Bar */}
          <div className="mb-4 sticky top-0 z-20 flex items-center justify-center">
            {/* Zoom Controls Pill */}
            <div className="bg-white/95 backdrop-blur-xs border border-[#e0c0b1] rounded-full px-2.5 sm:px-3 py-1 shadow-xs flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#584237]">
              <button
                onClick={() => setZoomScale((prev) => Math.max(prev - 10, 30))}
                className="hover:text-[#1d1b1a] px-1.5 py-0.5 rounded hover:bg-[#f8f3f0] transition cursor-pointer font-bold"
                title="Zoom Out"
              >
                −
              </button>
              <span className="text-[11px] w-9 text-center font-bold font-display text-[#1d1b1a]">{zoomScale}%</span>
              <button
                onClick={() => setZoomScale((prev) => Math.min(prev + 10, 150))}
                className="hover:text-[#1d1b1a] px-1.5 py-0.5 rounded hover:bg-[#f8f3f0] transition cursor-pointer font-bold"
                title="Zoom In"
              >
                +
              </button>
              <div className="w-px h-3 bg-[#e0c0b1]/60" />
              <button
                onClick={autoFitPreview}
                className="text-[11px] hover:text-[#1d1b1a] px-1.5 py-0.5 rounded hover:bg-[#f8f3f0] transition cursor-pointer text-[#8c7164] font-medium"
                title="Fit to available preview width"
              >
                Fit
              </button>
            </div>
          </div>

          {/* Zoom Wrapper (isolates transform scale so exported #resume is always clean 1:1) */}
          <div
            className="transition-transform duration-150 origin-top shadow-xl shadow-stone-900/10 print:shadow-none"
            style={{ transform: `scale(${zoomScale / 100})` }}
          >
            <div id="resume" className="h-fit">
              <ActiveTemplate data={data} />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Bottom Navigation Bar (Screens < lg) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#ece7e5] px-2 pt-1 pb-2 shadow-lg shadow-black/5 flex items-end justify-around select-none h-16">
        {/* Tab 1: Resume */}
        <button
          type="button"
          onClick={() => {
            setIsEditorCollapsed(true)
            setMobileTab('preview')
            setTimeout(() => autoFitPreview(), 50)
          }}
          className={`flex flex-col items-center justify-center flex-1 pb-1 transition cursor-pointer ${
            !isSidebarOpen ? 'text-[#ea580c] font-bold' : 'text-[#8c7164] hover:text-[#1d1b1a]'
          }`}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="text-[10px] font-display mt-0.5">Resume</span>
        </button>

        {/* Tab 2: Templates */}
        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          className="flex flex-col items-center justify-center flex-1 pb-1 text-[#8c7164] hover:text-[#1d1b1a] transition cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
          </svg>
          <span className="text-[10px] font-display mt-0.5">Templates</span>
        </button>

        {/* Tab 3: Raised Center Button (Sidebar Open/Close) */}
        <div className="flex flex-col items-center justify-center flex-1 relative -top-3">
          <button
            type="button"
            onClick={() => {
              if (isSidebarOpen) {
                setIsEditorCollapsed(true)
                setMobileTab('preview')
                setTimeout(() => autoFitPreview(), 50)
              } else {
                setIsEditorCollapsed(false)
                setMobileTab('editor')
              }
            }}
            className="w-12 h-12 rounded-full bg-[#ea580c] active:bg-[#c2410c] text-white flex items-center justify-center shadow-md ring-4 ring-white transition cursor-pointer active:scale-95"
            title={isSidebarOpen ? 'Close Sidebar (View Resume)' : 'Open Sidebar (Edit Resume)'}
          >
            {isSidebarOpen ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
            )}
          </button>
          <span className="text-[10px] font-bold font-display text-[#ea580c] mt-0.5">
            {isSidebarOpen ? 'Close' : 'Sidebar'}
          </span>
        </div>

        {/* Tab 4: AI Roast */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('review')
            setIsEditorCollapsed(false)
            setMobileTab('editor')
            onReview()
          }}
          disabled={isAuditing}
          className={`flex flex-col items-center justify-center flex-1 pb-1 transition cursor-pointer ${
            isSidebarOpen && activeTab === 'review' ? 'text-[#ea580c] font-bold' : 'text-[#8c7164] hover:text-[#1d1b1a]'
          }`}
        >
          <svg className={`w-5 h-5 ${isAuditing ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
          <span className="text-[10px] font-display mt-0.5">{isAuditing ? 'Roasting' : 'Roast'}</span>
        </button>

        {/* Tab 5: Export */}
        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="flex flex-col items-center justify-center flex-1 pb-1 text-[#8c7164] hover:text-[#1d1b1a] transition cursor-pointer disabled:opacity-50"
        >
          <svg className={`w-5 h-5 ${isExporting ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span className="text-[10px] font-display mt-0.5">{isExporting ? 'Exporting' : 'Export'}</span>
        </button>
      </nav>

      {/* Floating Roast Button (Desktop only: screens >= lg) */}
      <div className="hidden lg:block fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 print:hidden">
        <button
          type="button"
          onClick={() => {
            setActiveTab('review')
            if (isEditorCollapsed) setIsEditorCollapsed(false)
            if (mobileTab !== 'editor') setMobileTab('editor')
            onReview()
          }}
          disabled={isAuditing}
          className="group flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#1d1b1a] hover:bg-[#382d28] text-white text-[11px] sm:text-xs font-bold font-display shadow-lg shadow-black/20 hover:shadow-black/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          title="Roast My Resume (Tough Love Review)"
        >
          {/* Stylized Flame Badge SVG (Flat vector solid fire/ember, no gradients, no emoji) */}
          <span className="w-5 h-5 rounded-full bg-[#382d28] flex items-center justify-center text-[#FBB85A] group-hover:text-[#f5a638] transition">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" fill="#FBB85A" stroke="#FBB85A" />
            </svg>
          </span>
          <span className="tracking-wide">
            {isAuditing ? 'Roasting...' : 'Roast'}
          </span>
        </button>
      </div>

      {/* Template Gallery Modal */}
      <TemplateGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        currentTemplateId={data.meta.templateId}
        onSelectTemplate={(newTemplateId) => {
          set({
            ...data,
            meta: {
              ...data.meta,
              templateId: newTemplateId
            }
          })
          setSuccessMsg(`Template applied: ${newTemplateId}`)
          setTimeout(() => setSuccessMsg(null), 3000)
        }}
      />

      {/* Full-Screen Resume Preview Modal */}
      <ResumePreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        templateName={TEMPLATES_CATALOG.find((t) => t.id === data.meta.templateId)?.name || 'Resume'}
        fullName={data.basics.fullName}
        onExport={onExport}
        isExporting={isExporting}
      >
        <ActiveTemplate data={data} />
      </ResumePreviewModal>
    </div>
  )
}
