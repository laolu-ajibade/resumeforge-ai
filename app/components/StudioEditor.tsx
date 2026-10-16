'use client'

import { useStore } from '../store'
import { Cupertino } from '../templates/cupertino'
import { Harvard } from '../templates/harvard'
import { Timeline } from '../templates/timeline'
import { Sapphire } from '../templates/sapphire'
import { Monogram } from '../templates/monogram'
import { Split } from '../templates/split'
import { Gold } from '../templates/gold'
import { Emerald } from '../templates/emerald'
import { Connected } from '../templates/connected'
import { Nordic } from '../templates/nordic'
import { Banner } from '../templates/banner'
import { Modern } from '../templates/modern'
import { TemplateGalleryModal, TEMPLATES_CATALOG } from './TemplateGalleryModal'
import { ResumePreviewModal } from './ResumePreviewModal'
import { JobTailorModal } from './JobTailorModal'
import { FeedbackWidget } from './FeedbackWidget'
import { XpTrackerCompact } from './XpTracker'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  ResumeData,
  ResumeSuggestion,
  TemplateId,
  TEMPLATE_DEFAULT_COLORS,
} from '../types'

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
          stroke="#E8EEF6"
          strokeWidth="5"
          fill="transparent"
        />
        <circle
          cx="27"
          cy="27"
          r={radius}
          stroke="#2855D9"
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-xs font-bold font-display text-[#152747]">
        {score}%
      </span>
    </div>
  )
}

export function StudioEditor() {
  const {
    data,
    history,
    redoHistory,
    set,
    undo,
    redo,
    suggestions,
    auditSummary,
    isAuditing,
    resetToDefault,
    setSuggestions,
    setAuditSummary,
    setIsAuditing,
    applySuggestion,
    applyAllSuggestions,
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
  const router = useRouter()
  const [isGalleryOpen, setIsGalleryOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isTailorModalOpen, setIsTailorModalOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('preview')
  const [isEditorCollapsed, setIsEditorCollapsed] = useState(false)
  const [zoomScale, setZoomScale] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth > 0) {
      const width = window.innerWidth
      const padding = width < 640 ? 20 : width < 1024 ? 36 : 48
      const availableWidth = Math.max(width - (width < 1024 ? padding : padding + 628), 200)
      return Math.max(Math.min(Math.round((availableWidth / 816) * 100), 100), 25)
    }
    return 100
  })
  const [resumeHeight, setResumeHeight] = useState<number>(1056)
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false)
  const templateDropdownRef = useRef<HTMLDivElement>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [hasRoasted, setHasRoasted] = useState(false)
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false)
  const moreMenuRef = useRef<HTMLDivElement>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const audioChunksRef = useRef<Float32Array[]>([])

  // Dynamic Auto-save status tracking
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved')
  const isInitialMount = useRef(true)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    setSaveStatus('saving')

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    saveTimeoutRef.current = setTimeout(() => {
      setSaveStatus('saved')
    }, 600)

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    }
  }, [data])

  // Derived mobile/tablet sidebar visibility state
  const isSidebarOpen = !isEditorCollapsed && mobileTab === 'editor'

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (templateDropdownRef.current && !templateDropdownRef.current.contains(e.target as Node)) {
        setIsTemplateDropdownOpen(false)
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Auto-fit preview zoom scale based on viewport width
  const autoFitPreview = () => {
    const pane = document.getElementById('preview-pane')
    const width = (pane && pane.clientWidth > 0)
      ? pane.clientWidth
      : (typeof window !== 'undefined' ? window.innerWidth : 816)

    const isSmall = width < 640
    const isMedium = width < 1024
    const padding = isSmall ? 20 : isMedium ? 36 : 48
    const availableWidth = Math.max(width - padding, 200)
    const fit = Math.min(Math.round((availableWidth / 816) * 100), 100)
    setZoomScale(Math.max(fit, 25))
  }

  // Auto-fit preview zoom scale on viewport resize, device orientation change, or tab switch
  useEffect(() => {
    if (!mounted) return

    const updateFit = () => {
      autoFitPreview()
    }

    updateFit()
    const timer = setTimeout(updateFit, 50)
    const timer2 = setTimeout(updateFit, 200)

    const pane = document.getElementById('preview-pane')
    let ro: ResizeObserver | null = null
    if (pane && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        updateFit()
      })
      ro.observe(pane)
    }

    window.addEventListener('resize', updateFit)
    window.addEventListener('orientationchange', updateFit)

    return () => {
      clearTimeout(timer)
      clearTimeout(timer2)
      if (ro) ro.disconnect()
      window.removeEventListener('resize', updateFit)
      window.removeEventListener('orientationchange', updateFit)
    }
  }, [mounted, mobileTab, isEditorCollapsed])


  function handleSelectTab(tab: TabType) {
    setActiveTab(tab)
    if (isEditorCollapsed) setIsEditorCollapsed(false)
    if (mobileTab !== 'editor') setMobileTab('editor')
  }

  // Trigger AI Review / Audit (isRoast = true ONLY when explicitly requested via Roast button)
  async function onReview(isRoast = false) {
    setHasRoasted(isRoast)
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
      if (
        !result?.audit ||
        typeof result.audit.overallScore !== 'number' ||
        typeof result.audit.metricScore !== 'number' ||
        typeof result.audit.clarityScore !== 'number' ||
        typeof result.audit.atsScore !== 'number'
      ) {
        throw new Error('AI review failed to produce valid audit scores. Please retry.')
      }

      setAuditSummary(result.audit)
      setSuggestions(Array.isArray(result.suggestions) ? result.suggestions : [])
      setSuccessMsg(
        isRoast
          ? 'Roast ready! Brace yourself for executive feedback.'
          : `Audit complete! Generated ${result.suggestions?.length || 0} improvement suggestions.`
      )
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
        if (
          res.status === 503 ||
          err.code === 'CHROME_NOT_FOUND' ||
          err.error?.includes('Chrome') ||
          err.details?.includes('Chrome')
        ) {
          setSuccessMsg('Opening native print dialog to save as PDF...')
          setTimeout(() => {
            window.print()
            setSuccessMsg(null)
          }, 400)
          return
        }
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
      if (err.message?.includes('Chrome') || err.message?.includes('chrome')) {
        setSuccessMsg('Opening native print dialog to save as PDF...')
        setTimeout(() => {
          window.print()
          setSuccessMsg(null)
        }, 400)
      } else {
        setErrorMsg(err.message || 'Export error')
      }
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

  function toggleExperienceVisibility(id: string) {
    set({
      ...data,
      experience: data.experience.map((exp) =>
        exp.id === id ? { ...exp, hidden: !exp.hidden } : exp
      )
    })
  }

  function toggleEducationVisibility(id: string) {
    set({
      ...data,
      education: data.education.map((edu) =>
        edu.id === id ? { ...edu, hidden: !edu.hidden } : edu
      )
    })
  }

  function toggleSkillVisibility(idx: number) {
    set({
      ...data,
      skills: data.skills.map((s, i) =>
        i === idx ? { ...s, hidden: !s.hidden } : s
      )
    })
  }

  function toggleSectionVisibility(sectionKey: 'experience' | 'education' | 'skills') {
    const currentHidden = data.meta.hiddenSections || []
    const isHidden = currentHidden.includes(sectionKey)
    const nextHidden = isHidden
      ? currentHidden.filter((k) => k !== sectionKey)
      : [...currentHidden, sectionKey]
    set({
      ...data,
      meta: {
        ...data.meta,
        hiddenSections: nextHidden
      }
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

  // Filter out hidden sections and hidden items from preview and export
  const displayData = useMemo<ResumeData>(() => {
    const isExpSectionHidden = (data.meta.hiddenSections || []).includes('experience')
    const isEduSectionHidden = (data.meta.hiddenSections || []).includes('education')
    const isSkillsSectionHidden = (data.meta.hiddenSections || []).includes('skills')

    return {
      ...data,
      experience: isExpSectionHidden
        ? []
        : data.experience.filter((exp) => !exp.hidden),
      education: isEduSectionHidden
        ? []
        : data.education.filter((edu) => !edu.hidden),
      skills: isSkillsSectionHidden
        ? []
        : data.skills.filter((s) => !s.hidden),
      customSections: (data.customSections || []).filter((cs) => !cs.hidden),
    }
  }, [data])

  // Observe unscaled resume element height so the scaled wrapper fits cleanly without dead space
  useEffect(() => {
    const resumeEl = document.getElementById('resume')
    if (!resumeEl) return

    const updateHeight = () => {
      if (resumeEl.offsetHeight > 0) {
        setResumeHeight(resumeEl.offsetHeight)
      }
    }
    updateHeight()

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateHeight)
      ro.observe(resumeEl)
    }

    return () => {
      if (ro) ro.disconnect()
    }
  }, [data, displayData])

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
  const currentTemplate = data.meta.templateId || 'cupertino'
  const defaultColors = TEMPLATE_DEFAULT_COLORS[currentTemplate] || { primary: '#2855D9', text: '#152747' }
  const currentPrimaryColor = data.meta.primaryColor || data.meta.accentColor || data.meta.sidebarColor || defaultColors.primary
  const currentTextColor = data.meta.textColor || defaultColors.text

  return (
    <div className="flex flex-col h-screen h-[100dvh] bg-[#F5F8FC] text-[#152747] font-body antialiased overflow-hidden">
      {/* Top App Navbar */}
      <header className="h-16 bg-white border-b border-[#DFE6F0] px-3 sm:px-6 flex items-center justify-between shrink-0 z-30 shadow-2xs gap-2">
        {/* Left: Brand & Status */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            onClick={() => router.push('/')}
            className="flex items-center gap-2.5 cursor-pointer group"
            title="Return to Home"
          >
            <img
              src="/logo.png"
              alt="ResumeForge AI Logo"
              className="w-9 h-9 rounded-lg object-contain shrink-0 group-hover:opacity-90 transition"
            />
            <span className="font-bold text-sm sm:text-base font-display tracking-tight text-[#152747] group-hover:text-[#2855D9] transition">
              ResumeForge AI
            </span>
          </div>
          <div className="hidden sm:block">
            <XpTrackerCompact />
          </div>
        </div>

        {/* Center: Top Navigation Modes (Desktop only segmented pill) */}
        <div className="hidden lg:flex items-center bg-[#F0F4F9] border border-[#DFE6F0] p-1 rounded-xl text-xs font-semibold select-none">
          <button
            onClick={() => {
              setActiveTab("basics");
              if (isEditorCollapsed) setIsEditorCollapsed(false);
            }}
            className="px-4 py-1 rounded-lg bg-white text-[#152747] shadow-2xs font-bold transition cursor-default"
          >
            Studio
          </button>
          <button
            onClick={() => router.push('/templates')}
            className="px-4 py-1 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer"
          >
            Templates
          </button>
        </div>

        {/* Right: History, Preview & Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Dynamic Auto-save Status Indicator (Linear/Figma style) */}
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs transition-colors"
            title={saveStatus === 'saving' ? 'Saving changes locally...' : 'All changes saved to your browser'}
          >
            {saveStatus === 'saving' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#2855D9] animate-pulse shrink-0" />
                <span className="text-[11px] font-semibold text-[#526176] hidden sm:inline">Saving...</span>
              </>
            ) : (
              <>
                <svg
                  className="w-3.5 h-3.5 text-[#0D9488] shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span className="text-[11px] font-semibold text-[#0D9488] hidden sm:inline">Saved</span>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            {/* Undo / Redo / Reset buttons */}
            <div className="flex items-center bg-[#F5F8FC] border border-[#DFE6F0] rounded-lg p-0.5 text-xs text-[#526176]">
              {/* Undo icon button */}
              <button
                onClick={undo}
                disabled={history.length === 0}
                title="Undo last change"
                className="p-1.5 hover:bg-white rounded hover:text-[#152747] disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 14 4 9l5-5" />
                  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
                </svg>
              </button>

              {/* Redo icon button */}
              <button
                onClick={redo}
                disabled={redoHistory.length === 0}
                title="Redo next change"
                className="p-1.5 hover:bg-white rounded hover:text-[#152747] disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 14 5-5-5-5" />
                  <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13" />
                </svg>
              </button>

              <div className="w-px h-3.5 bg-[#DFE6F0] mx-0.5" />

              {/* Reset button */}
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      "Reset resume to default template sample? This will clear current changes.",
                    )
                  ) {
                    resetToDefault();
                    setHasRoasted(false);
                  }
                }}
                title="Reset to default template sample"
                className="px-2 py-1 hover:bg-white rounded hover:text-[#152747] transition font-medium cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Notification / Audit trigger */}
            <button
              onClick={() => setActiveTab("review")}
              className="relative p-1.5 rounded-lg border border-[#DFE6F0] bg-[#F5F8FC] hover:bg-white text-[#526176] hover:text-[#152747] transition cursor-pointer"
              title="View AI Audit recommendations"
            >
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
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {unappliedCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#2855D9] ring-2 ring-white" />
              )}
            </button>
          </div>

          {/* Quick Target Job Tailor Launcher */}
          <button
            onClick={() => setIsTailorModalOpen(true)}
            className="hidden xl:flex border border-[#2855D9]/30 hover:bg-[#E8EEFF] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold font-display text-[#2855D9] transition items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
            title="Tailor resume to a specific job description"
          >
            <span>🎯</span>
            <span>Tailor to Job</span>
          </button>

          {/* Preview Modal Trigger */}
          <button
            onClick={() => setIsPreviewOpen(true)}
            className="hidden lg:flex border border-[#C8D3E1] hover:bg-[#F5F8FC] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold font-display text-[#152747] transition items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
            title="Preview full resume distraction-free"
          >
            <svg
              className="w-3.5 h-3.5 text-[#526176]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
            <span>Preview</span>
          </button>

          {/* Export Button (Desktop only; on tablet/mobile it lives in bottom bar) */}
          <button
            onClick={onExport}
            disabled={isExporting}
            className="hidden lg:flex bg-[#2855D9] hover:bg-[#2148BC] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition disabled:opacity-50 items-center gap-1.5 cursor-pointer shrink-0"
          >
            <svg
              className="w-3.5 h-3.5 text-white/90"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            <span>{isExporting ? "Exporting..." : "Export PDF"}</span>
          </button>

          {/* User Avatar */}
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full ring-2 ring-[#DFE6F0] overflow-hidden shrink-0 bg-[#152747] flex items-center justify-center text-white text-[10px] sm:text-[11px] font-bold font-display shadow-2xs">
            {data.basics.fullName
              .split(" ")
              .map(n => n[0])
              .join("")
              .slice(0, 2) || "AM"}
          </div>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex-1 flex min-w-0 overflow-hidden relative">
        {/* Leftmost Sub-Column: Category Navigation Strip (Hidden on mobile < md) */}
        <aside
          className={`${
            isSidebarOpen ? "hidden md:flex" : "hidden lg:flex"
          } w-48 xl:w-52 shrink-0 bg-[#F5F8FC] border-r border-[#DFE6F0] flex-col justify-between p-3 pb-20 lg:pb-3 gap-1 z-10 select-none`}
        >
          <div className="flex flex-col gap-1">
            {/* Navigation Items */}
            <button
              onClick={() => handleSelectTab("basics")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "basics"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span>Basics</span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("experience")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "experience"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <span>Experience</span>
              </div>
              <div className="flex items-center gap-1">
                {(data.meta.hiddenSections || []).includes('experience') && (
                  <span title="Section Hidden" className="inline-flex">
                    <svg className="w-3.5 h-3.5 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  </span>
                )}
                <span
                  className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0 ${
                    activeTab === "experience"
                      ? "bg-[#2855D9] text-white"
                      : (data.meta.hiddenSections || []).includes('experience')
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[#DFE7F1] text-[#526176]"
                  }`}
                >
                  {data.experience.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("education")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "education"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5"
                  />
                </svg>
                <span>Education</span>
              </div>
              <div className="flex items-center gap-1">
                {(data.meta.hiddenSections || []).includes('education') && (
                  <span title="Section Hidden" className="inline-flex">
                    <svg className="w-3.5 h-3.5 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  </span>
                )}
                <span
                  className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0 ${
                    activeTab === "education"
                      ? "bg-[#2855D9] text-white"
                      : (data.meta.hiddenSections || []).includes('education')
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[#DFE7F1] text-[#526176]"
                  }`}
                >
                  {data.education.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("skills")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "skills"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span>Skills</span>
              </div>
              <div className="flex items-center gap-1">
                {(data.meta.hiddenSections || []).includes('skills') && (
                  <span title="Section Hidden" className="inline-flex">
                    <svg className="w-3.5 h-3.5 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  </span>
                )}
                <span
                  className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0 ${
                    activeTab === "skills"
                      ? "bg-[#2855D9] text-white"
                      : (data.meta.hiddenSections || []).includes('skills')
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[#DFE7F1] text-[#526176]"
                  }`}
                >
                  {data.skills.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("sections")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "sections"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                  />
                </svg>
                <span>Custom Sections</span>
              </div>
              {(data.customSections || []).length > 0 && (
                <span
                  className={`text-[11px] font-bold rounded-full px-1.5 py-0.5 ${
                    activeTab === "sections"
                      ? "bg-[#2855D9] text-white"
                      : "bg-[#DFE7F1] text-[#526176]"
                  }`}
                >
                  {(data.customSections || []).length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleSelectTab("review")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "review"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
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
                <span>AI Review</span>
              </div>
              <span
                className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0 ${
                  activeTab === "review"
                    ? "bg-[#2855D9] text-white"
                    : "bg-[#DDF5F1] text-[#0D9488]"
                }`}
              >
                {unappliedCount}
              </span>
            </button>
          </div>

          {/* Bottom Utility Links */}
          <div className="flex flex-col gap-1 pt-3 border-t border-[#DFE6F0]">
            <button
              onClick={() => handleSelectTab("import")}
              className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-medium font-display transition-all text-left cursor-pointer ${
                activeTab === "import"
                  ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                  : "text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747]"
              }`}
            >
              <svg
                className="w-4 h-4 shrink-0"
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
              <span>Import Resume</span>
            </button>

            <button
              onClick={() => {}}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-medium text-[#526176] hover:bg-[#E8EEF6] hover:text-[#152747] transition cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>Settings</span>
            </button>
          </div>
        </aside>

        {/* Center Sub-Column: Editor Form / Review Content Panel */}
        <div
          className={`${isSidebarOpen ? "flex" : "hidden lg:flex"} ${
            isEditorCollapsed
              ? "lg:hidden"
              : "w-full md:flex-1 lg:flex-initial lg:w-[420px] xl:w-[460px] 2xl:w-[480px]"
          } shrink-0 bg-white border-r border-[#DFE6F0] flex-col h-full z-10 transition-all`}
        >
          {/* Content Panel Header */}
          <div className="p-3 px-4 border-b border-[#DFE6F0] bg-white flex items-center justify-between shrink-0">
            {/* Collapse Editor Button */}
            <button
              type="button"
              onClick={() => {
                setIsEditorCollapsed(true);
                setMobileTab("preview");
                setTimeout(() => autoFitPreview(), 50);
              }}
              className="p-1.5 -ml-1.5 rounded-lg text-[#526176] hover:text-[#152747] hover:bg-[#F0F4F9] transition cursor-pointer border border-transparent hover:border-[#DFE6F0]"
              title="Collapse editor panel to expand preview"
              aria-label="Collapse editor panel"
            >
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
                  d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                />
              </svg>
            </button>

            {/* Template selector & Swatches */}
            <div className="flex items-center gap-2">
              <div ref={templateDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsTemplateDropdownOpen(prev => !prev)}
                  className="flex items-center justify-between gap-2 bg-white hover:bg-[#F5F8FC] border border-[#C8D3E1] text-xs font-semibold text-[#152747] py-1.5 pl-3 pr-2.5 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2855D9]/20 focus:border-[#2855D9] transition shadow-2xs"
                >
                  <span className="truncate max-w-[150px]">
                    {TEMPLATES_CATALOG.find(
                      t => t.id === data.meta.templateId,
                    )?.name || "Select Template"}
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 text-[#526176] transition-transform duration-150 ${
                      isTemplateDropdownOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {/* Custom Dropdown Menu */}
                {isTemplateDropdownOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-52 bg-white border border-[#C8D3E1] rounded-xl shadow-lg p-1.5 z-50 flex flex-col gap-0.5 max-h-72 overflow-y-auto no-scrollbar">
                    {TEMPLATES_CATALOG.map(t => {
                      const isSelected = data.meta.templateId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const newTmplDefaults = TEMPLATE_DEFAULT_COLORS[t.id];
                            set({
                              ...data,
                              meta: {
                                ...data.meta,
                                templateId: t.id,
                                primaryColor: newTmplDefaults?.primary || data.meta.primaryColor,
                                textColor: newTmplDefaults?.text || data.meta.textColor,
                                sidebarColor: newTmplDefaults?.primary,
                                accentColor: newTmplDefaults?.primary,
                              },
                            });
                            setIsTemplateDropdownOpen(false);
                          }}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer text-left w-full ${
                            isSelected
                              ? "bg-[#E8EEFF] text-[#2448B8] font-bold"
                              : "text-[#526176] hover:bg-[#F5F8FC] hover:text-[#152747]"
                          }`}
                        >
                          {isSelected ? (
                            <svg
                              className="w-3.5 h-3.5 text-[#2855D9] shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          ) : (
                            <div className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="w-px h-5 bg-[#C8D3E1] mx-0.5" />

              {/* Primary Color Picker (Swatch with hover tooltip only) */}
              <label
                className="w-6 h-6 rounded-md border border-[#C8D3E1] p-0.5 relative cursor-pointer shadow-2xs hover:border-[#7A899E] transition flex items-center justify-center shrink-0 overflow-hidden"
                title="Primary Color"
              >
                <span
                  className="w-full h-full rounded-[3px] block shadow-2xs pointer-events-none"
                  style={{ backgroundColor: currentPrimaryColor }}
                />
                <input
                  type="color"
                  value={currentPrimaryColor}
                  onChange={e => {
                    const newColor = e.target.value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        primaryColor: newColor,
                        accentColor: newColor,
                        sidebarColor: newColor,
                      },
                    });
                  }}
                  onInput={e => {
                    const newColor = (e.target as HTMLInputElement).value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        primaryColor: newColor,
                        accentColor: newColor,
                        sidebarColor: newColor,
                      },
                    });
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              {/* Text Color Picker (Swatch with hover tooltip only) */}
              <label
                className="w-6 h-6 rounded-md border border-[#C8D3E1] p-0.5 relative cursor-pointer shadow-2xs hover:border-[#7A899E] transition flex items-center justify-center shrink-0 overflow-hidden"
                title="Text Color"
              >
                <span
                  className="w-full h-full rounded-[3px] block shadow-2xs pointer-events-none"
                  style={{ backgroundColor: currentTextColor }}
                />
                <input
                  type="color"
                  value={currentTextColor}
                  onChange={e => {
                    const newColor = e.target.value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        textColor: newColor,
                      },
                    });
                  }}
                  onInput={e => {
                    const newColor = (e.target as HTMLInputElement).value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        textColor: newColor,
                      },
                    });
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Mobile Category Navigation Bar (Visible only on screens < md) */}
          <div className="md:hidden flex items-center gap-1.5 p-2 bg-[#F5F8FC] border-b border-[#DFE6F0] overflow-x-auto no-scrollbar shrink-0">
            <button
              onClick={() => handleSelectTab("basics")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "basics"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>Basics</span>
            </button>
            <button
              onClick={() => handleSelectTab("experience")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "experience"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>Experience</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "experience"
                    ? "bg-white/20 text-white"
                    : "bg-[#DFE7F1] text-[#526176]"
                }`}
              >
                {data.experience.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("education")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "education"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>Education</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "education"
                    ? "bg-white/20 text-white"
                    : "bg-[#DFE7F1] text-[#526176]"
                }`}
              >
                {data.education.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("skills")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "skills"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>Skills</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "skills"
                    ? "bg-white/20 text-white"
                    : "bg-[#DFE7F1] text-[#526176]"
                }`}
              >
                {data.skills.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("sections")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "sections"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>Sections</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "sections"
                    ? "bg-white/20 text-white"
                    : "bg-[#DFE7F1] text-[#526176]"
                }`}
              >
                {(data.customSections || []).length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("review")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "review"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>AI Review</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "review"
                    ? "bg-white/20 text-white"
                    : "bg-[#DFE7F1] text-[#526176]"
                }`}
              >
                {unappliedCount}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("import")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "import"
                  ? "bg-[#2855D9] text-white shadow-xs font-bold"
                  : "bg-white text-[#526176] hover:text-[#152747] border border-[#DFE6F0]"
              }`}
            >
              <span>Import</span>
            </button>
          </div>

          {/* Feedback alerts */}
          {errorMsg && (
            <div className="m-3 mb-0 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-xl border border-red-200 flex items-start justify-between">
              <span className="break-words pr-2">{errorMsg}</span>
              <button
                onClick={() => setErrorMsg(null)}
                className="font-bold hover:text-red-800 text-sm leading-none shrink-0"
              >
                ×
              </button>
            </div>
          )}
          {successMsg && (
            <div className="m-3 mb-0 bg-[#f0fdf4] text-emerald-800 text-xs px-3 py-2 rounded-xl border border-emerald-200/80 flex items-start justify-between font-medium">
              <span>{successMsg}</span>
              <button
                onClick={() => setSuccessMsg(null)}
                className="font-bold hover:text-emerald-900"
              >
                ×
              </button>
            </div>
          )}

          {/* Scrollable Tab Content Body */}
          <div
            className="flex-1 overflow-y-auto p-4 pb-24 lg:pb-4 flex flex-col gap-4 no-scrollbar"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {/* TAB 1: BASICS */}
            {activeTab === "basics" && (
              <div className="flex flex-col gap-4">
                {/* Profile Photo / Headshot */}
                <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white border border-[#DFE6F0] shadow-2xs">
                  <div className="relative shrink-0">
                    {data.basics.photoUrl ? (
                      <img
                        src={data.basics.photoUrl}
                        alt="Profile Preview"
                        className="w-14 h-14 rounded-full object-cover border-2 border-[#2855D9] shadow-xs"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-[#F5F8FC] border border-[#DFE6F0] flex items-center justify-center text-[#526176]">
                        <svg
                          className="w-6 h-6 opacity-70"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold font-display text-[#152747]">
                      Profile Photo / Picture
                    </div>
                    <p className="text-[11px] text-[#526176] truncate mt-0.5">
                      {data.basics.photoUrl
                        ? "Photo attached and active on templates"
                        : "Add an optional photo or headshot"}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <label className="text-[11px] font-semibold text-[#152747] bg-[#F5F8FC] hover:bg-[#E8EEF6] border border-[#DFE6F0] px-2.5 py-1 rounded-lg cursor-pointer transition">
                        {data.basics.photoUrl ? "Change Photo" : "Upload Photo"}
                        <input
                          type="file"
                          accept="image/*,.png,.jpg,.jpeg,.webp"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = event => {
                                if (event.target?.result) {
                                  updateBasics(
                                    "photoUrl",
                                    event.target.result as string,
                                  );
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {data.basics.photoUrl && (
                        <button
                          type="button"
                          onClick={() => updateBasics("photoUrl", "")}
                          className="text-[11px] font-semibold text-[#BA1A1A] hover:text-[#93000A] hover:bg-red-50 px-2 py-1 rounded-lg transition"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#526176] mb-1 block uppercase tracking-wider">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-2 pr-9 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                      value={data.basics.fullName}
                      onChange={e => updateBasics("fullName", e.target.value)}
                      placeholder="e.g. Alex Morgan"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#0D9488]">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#526176] mb-1 block uppercase tracking-wider">
                    Professional Headline
                  </label>
                  <input
                    className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-2 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                    value={data.basics.headline}
                    onChange={e => updateBasics("headline", e.target.value)}
                    placeholder="e.g. Senior Operations & Program Director"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#526176] mb-1 block uppercase tracking-wider">
                      Email
                    </label>
                    <input
                      type="email"
                      className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-2 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                      value={data.basics.email}
                      onChange={e => updateBasics("email", e.target.value)}
                      placeholder="alex@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#526176] mb-1 block uppercase tracking-wider">
                      Phone
                    </label>
                    <input
                      type="tel"
                      className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-2 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                      value={data.basics.phone}
                      onChange={e => updateBasics("phone", e.target.value)}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#526176] mb-1 block uppercase tracking-wider">
                    Location
                  </label>
                  <div className="relative">
                    <input
                      className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-2 pr-9 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                      value={data.basics.location}
                      onChange={e => updateBasics("location", e.target.value)}
                      placeholder="e.g. San Francisco, CA"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#526176]">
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
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#526176] mb-1 block uppercase tracking-wider">
                    Professional Summary
                  </label>
                  <textarea
                    rows={5}
                    className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl p-3 text-xs font-medium text-[#152747] leading-relaxed focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition resize-y"
                    value={data.basics.summary}
                    onChange={e => updateBasics("summary", e.target.value)}
                    placeholder="Summary of your background, core expertise, and measurable accomplishments..."
                  />
                </div>
              </div>
            )}

            {/* TAB 2: EXPERIENCE */}
            {activeTab === "experience" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#152747] uppercase tracking-wider font-display">
                      WORK HISTORY ({data.experience.length})
                    </span>
                    {(data.meta.hiddenSections || []).includes('experience') && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Section Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility('experience')}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                        (data.meta.hiddenSections || []).includes('experience')
                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          : 'bg-white text-[#526176] border-[#DFE6F0] hover:text-[#152747] hover:bg-[#F0F4F9]'
                      }`}
                      title={(data.meta.hiddenSections || []).includes('experience') ? 'Show entire Experience section on resume' : 'Hide entire Experience section from resume'}
                      aria-label={(data.meta.hiddenSections || []).includes('experience') ? 'Show entire Experience section on resume' : 'Hide entire Experience section from resume'}
                    >
                      {(data.meta.hiddenSections || []).includes('experience') ? (
                        <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={addExperience}
                      className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>+</span> Add Role
                    </button>
                  </div>
                </div>

                {data.experience.length === 0 ? (
                  <div className="text-center py-8 text-[#526176] text-xs border border-dashed border-[#DFE6F0] rounded-2xl p-6 bg-[#F5F8FC]">
                    No experience entries. Click &quot;+ Add Role&quot; above.
                  </div>
                ) : (
                  data.experience.map((exp, expIdx) => (
                    <div
                      key={exp.id || expIdx}
                      className={`border border-[#DFE6F0] rounded-2xl p-4 bg-white flex flex-col gap-3 relative shadow-2xs transition ${
                        exp.hidden ? 'opacity-60 bg-[#FAFAFA]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#F0F4F9]">
                        <div className="flex items-center gap-2 truncate max-w-[260px]">
                          <span className="text-[#526176] cursor-grab">⠿</span>
                          <span className="text-xs font-bold text-[#152747] truncate">
                            {exp.position || "Untitled"}{" "}
                            {exp.company ? `@ ${exp.company}` : ""}
                          </span>
                          {exp.hidden && (
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Hidden
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleExperienceVisibility(exp.id)}
                            className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-xs ${
                              exp.hidden
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                                : 'text-[#526176] hover:text-[#152747] hover:bg-[#F0F4F9]'
                            }`}
                            title={exp.hidden ? 'Show on resume (currently hidden)' : 'Hide from resume'}
                            aria-label={exp.hidden ? 'Show on resume (currently hidden)' : 'Hide from resume'}
                          >
                            {exp.hidden ? (
                              <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                              </svg>
                            ) : (
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExperience(exp.id)}
                            className="text-xs text-[#BA1A1A] hover:text-[#93000A] font-medium px-1.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer flex items-center gap-1"
                            title="Delete this role"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-[#526176] block mb-1 uppercase tracking-wider">
                            Position
                          </label>
                          <input
                            className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                            value={exp.position}
                            onChange={e =>
                              updateExperience(
                                exp.id,
                                "position",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#526176] block mb-1 uppercase tracking-wider">
                            Company
                          </label>
                          <input
                            className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                            value={exp.company}
                            onChange={e =>
                              updateExperience(
                                exp.id,
                                "company",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-[#526176] block mb-1 uppercase tracking-wider">
                            Start Date
                          </label>
                          <input
                            className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                            value={exp.startDate}
                            onChange={e =>
                              updateExperience(
                                exp.id,
                                "startDate",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#526176] block mb-1 uppercase tracking-wider">
                            End Date
                          </label>
                          <input
                            className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                            value={exp.endDate}
                            onChange={e =>
                              updateExperience(
                                exp.id,
                                "endDate",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                      </div>

                      {/* Highlights */}
                      <div className="flex flex-col gap-2 pt-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-[#526176] uppercase tracking-wider">
                            BULLET POINTS
                          </label>
                          <button
                            onClick={() => addHighlight(exp.id)}
                            className="text-xs text-[#2855D9] hover:text-[#2148BC] font-semibold transition cursor-pointer flex items-center gap-1"
                          >
                            <span>⊕</span> Add Bullet
                          </button>
                        </div>

                        {exp.highlights.map((h, hIdx) => (
                          <div key={hIdx} className="flex items-start gap-1.5 p-2 rounded-xl bg-[#F5F8FC] border border-[#DFE6F0]">
                            <span className="text-[#526176] cursor-grab mt-1 text-xs">⠿</span>
                            <textarea
                              rows={2}
                              className="flex-1 bg-transparent px-1 py-0.5 text-xs font-medium text-[#152747] resize-none focus:outline-none leading-relaxed transition"
                              value={h}
                              onChange={e =>
                                updateHighlight(exp.id, hIdx, e.target.value)
                              }
                            />
                            <button
                              onClick={() => deleteHighlight(exp.id, hIdx)}
                              className="text-[#526176] hover:text-[#BA1A1A] text-sm px-1 font-bold mt-0.5 transition cursor-pointer"
                              title="Delete bullet"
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

            {/* TAB 3: EDUCATION */}
            {activeTab === "education" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#152747] uppercase tracking-wider font-display">
                      Education ({data.education.length})
                    </span>
                    {(data.meta.hiddenSections || []).includes('education') && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Section Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility('education')}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                        (data.meta.hiddenSections || []).includes('education')
                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          : 'bg-white text-[#526176] border-[#DFE6F0] hover:text-[#152747] hover:bg-[#F0F4F9]'
                      }`}
                      title={(data.meta.hiddenSections || []).includes('education') ? 'Show entire Education section on resume' : 'Hide entire Education section from resume'}
                      aria-label={(data.meta.hiddenSections || []).includes('education') ? 'Show entire Education section on resume' : 'Hide entire Education section from resume'}
                    >
                      {(data.meta.hiddenSections || []).includes('education') ? (
                        <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={addEducation}
                      className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>+</span> Add Education
                    </button>
                  </div>
                </div>

                {data.education.length === 0 ? (
                  <div className="text-center py-8 text-[#526176] text-xs border border-dashed border-[#C8D3E1] rounded-2xl p-6 bg-[#F5F8FC]">
                    No education entries. Click &quot;+ Add Education&quot; above.
                  </div>
                ) : (
                  data.education.map((edu, eduIdx) => (
                    <div
                      key={edu.id || eduIdx}
                      className={`border border-[#DFE6F0] hover:border-[#B9C9FF] rounded-2xl p-4 bg-white flex flex-col gap-3 shadow-xs transition ${
                        edu.hidden ? 'opacity-60 bg-[#FAFAFA]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#F0F4F9]">
                        <div className="flex items-center gap-2 truncate max-w-[260px]">
                          <span className="text-xs font-bold font-display text-[#152747] truncate">
                            {edu.institution || "New School"}
                          </span>
                          {edu.hidden && (
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Hidden
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleEducationVisibility(edu.id)}
                            className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-xs ${
                              edu.hidden
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                                : 'text-[#526176] hover:text-[#152747] hover:bg-[#F0F4F9]'
                            }`}
                            title={edu.hidden ? 'Show on resume (currently hidden)' : 'Hide from resume'}
                            aria-label={edu.hidden ? 'Show on resume (currently hidden)' : 'Hide from resume'}
                          >
                            {edu.hidden ? (
                              <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                              </svg>
                            ) : (
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEducation(edu.id)}
                            className="text-xs text-[#526176] hover:text-[#BA1A1A] font-medium px-1.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                            title="Delete education entry"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#526176] block mb-1 font-display">
                          Institution
                        </label>
                        <input
                          className="w-full bg-white border border-[#C8D3E1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                          value={edu.institution}
                          onChange={e =>
                            updateEducation(
                              edu.id,
                              "institution",
                              e.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-[#526176] block mb-1 font-display">
                            Degree
                          </label>
                          <input
                            className="w-full bg-white border border-[#C8D3E1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                            value={edu.degree}
                            onChange={e =>
                              updateEducation(edu.id, "degree", e.target.value)
                            }
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#526176] block mb-1 font-display">
                            End Date
                          </label>
                          <input
                            className="w-full bg-white border border-[#C8D3E1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                            value={edu.endDate}
                            onChange={e =>
                              updateEducation(edu.id, "endDate", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: SKILLS */}
            {activeTab === "skills" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#152747] uppercase tracking-wider font-display">
                      Skill Groups ({data.skills.length})
                    </span>
                    {(data.meta.hiddenSections || []).includes('skills') && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Section Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility('skills')}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                        (data.meta.hiddenSections || []).includes('skills')
                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          : 'bg-white text-[#526176] border-[#DFE6F0] hover:text-[#152747] hover:bg-[#F0F4F9]'
                      }`}
                      title={(data.meta.hiddenSections || []).includes('skills') ? 'Show entire Skills section on resume' : 'Hide entire Skills section from resume'}
                      aria-label={(data.meta.hiddenSections || []).includes('skills') ? 'Show entire Skills section on resume' : 'Hide entire Skills section from resume'}
                    >
                      {(data.meta.hiddenSections || []).includes('skills') ? (
                        <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={addSkillCategory}
                      className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>+</span> Add Group
                    </button>
                  </div>
                </div>

                {data.skills.length === 0 ? (
                  <div className="text-center py-8 text-[#526176] text-xs border border-dashed border-[#C8D3E1] rounded-2xl p-6 bg-[#F5F8FC]">
                    No skills added. Click &quot;+ Add Group&quot; above.
                  </div>
                ) : (
                  data.skills.map((s, sIdx) => (
                    <div
                      key={sIdx}
                      className={`border border-[#DFE6F0] hover:border-[#B9C9FF] rounded-2xl p-4 bg-white flex flex-col gap-3 shadow-xs transition ${
                        s.hidden ? 'opacity-60 bg-[#FAFAFA]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#F0F4F9]">
                        <div className="flex items-center gap-2 truncate max-w-[260px]">
                          <span className="text-xs font-bold font-display text-[#152747] truncate">
                            {s.category || "Category"}
                          </span>
                          {s.hidden && (
                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Hidden
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleSkillVisibility(sIdx)}
                            className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-xs ${
                              s.hidden
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                                : 'text-[#526176] hover:text-[#152747] hover:bg-[#F0F4F9]'
                            }`}
                            title={s.hidden ? 'Show on resume (currently hidden)' : 'Hide from resume'}
                            aria-label={s.hidden ? 'Show on resume (currently hidden)' : 'Hide from resume'}
                          >
                            {s.hidden ? (
                              <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                              </svg>
                            ) : (
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSkillCategory(sIdx)}
                            className="text-xs text-[#526176] hover:text-[#BA1A1A] font-medium px-1.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                            title="Delete skill group"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#526176] block mb-1 font-display">
                          Category Title
                        </label>
                        <input
                          className="w-full bg-white border border-[#C8D3E1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                          value={s.category}
                          onChange={e =>
                            updateSkillCategory(sIdx, e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#526176] block mb-1 font-display">
                          Skills (comma-separated)
                        </label>
                        <input
                          className="w-full bg-white border border-[#C8D3E1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                          value={s.items.join(", ")}
                          onChange={e => updateSkillItems(sIdx, e.target.value)}
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {s.items.map((item, itemIdx) => (
                          <span
                            key={itemIdx}
                            className="bg-[#F0F4F9] border border-[#DFE6F0] text-[#152747] px-2.5 py-0.5 rounded-lg text-xs font-medium font-display"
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
            {activeTab === "sections" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#152747] uppercase tracking-wider font-display">
                    Additional Sections ({(data.customSections || []).length})
                  </span>
                  <button
                    onClick={addCustomSection}
                    className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>+</span> Add Section
                  </button>
                </div>

                {!data.customSections || data.customSections.length === 0 ? (
                  <div className="text-center py-8 text-[#526176] text-xs border border-dashed border-[#C8D3E1] rounded-2xl p-6 bg-[#F5F8FC]">
                    No additional sections added. Click &quot;+ Add Section&quot; to add Languages, References, or Certifications.
                  </div>
                ) : (
                  data.customSections.map((sec, secIdx) => (
                    <div
                      key={secIdx}
                      className="border border-[#DFE6F0] hover:border-[#B9C9FF] rounded-2xl p-4 bg-white flex flex-col gap-3 shadow-xs transition"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#F0F4F9]">
                        <input
                          className="font-bold text-xs font-display text-[#152747] bg-transparent border-b border-transparent hover:border-[#C8D3E1] focus:border-[#2855D9] focus:outline-none px-1"
                          value={sec.title}
                          placeholder="Section Title (e.g. Languages, References)"
                          onChange={e =>
                            updateCustomSectionTitle(secIdx, e.target.value)
                          }
                        />
                        <button
                          onClick={() => deleteCustomSection(secIdx)}
                          className="text-xs text-[#526176] hover:text-[#BA1A1A] font-medium px-1 py-0.5 transition cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>

                      <div className="space-y-2 mt-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-[#526176] font-display">
                            Items / Details
                          </label>
                          <button
                            onClick={() => addCustomItem(secIdx)}
                            className="text-xs text-[#2855D9] hover:text-[#2148BC] font-bold font-display transition cursor-pointer"
                          >
                            + Add Line
                          </button>
                        </div>

                        {sec.items.map((item, itemIdx) => (
                          <div
                            key={itemIdx}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              className="flex-1 bg-white border border-[#C8D3E1] rounded-xl px-3 py-1.5 text-xs font-medium text-[#152747] focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition"
                              value={item}
                              placeholder="Detail line..."
                              onChange={e =>
                                updateCustomItem(
                                  secIdx,
                                  itemIdx,
                                  e.target.value,
                                )
                              }
                            />
                            <button
                              onClick={() => deleteCustomItem(secIdx, itemIdx)}
                              className="text-[#526176] hover:text-[#BA1A1A] text-xs px-1 font-bold transition cursor-pointer"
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
            {activeTab === "review" && (
              <div className="flex flex-col gap-4">
                {/* Audit Error Notification */}
                {errorMsg && (
                  <div className="bg-[#FFF8F5] text-[#9A3412] border border-[#FFD8B0] rounded-2xl p-4 text-xs flex flex-col gap-2 shadow-xs">
                    <div className="flex items-center justify-between font-bold text-[#C2410C]">
                      <span className="flex items-center gap-1.5 font-display text-[11px] uppercase tracking-wider">
                        <svg className="w-4 h-4 text-[#EA580B]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        AI Audit Error
                      </span>
                      <button
                        onClick={() => setErrorMsg(null)}
                        className="text-[#9A3412] hover:text-[#C2410C] font-bold px-1 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="leading-relaxed text-[#152747]">{errorMsg}</p>
                    <button
                      type="button"
                      onClick={() => onReview(hasRoasted)}
                      className="self-start mt-1 bg-[#2855D9] hover:bg-[#2148BC] text-white px-3 py-1.5 rounded-lg font-bold font-display text-[11px] transition active:scale-95 cursor-pointer shadow-xs"
                    >
                      Retry Audit
                    </button>
                  </div>
                )}
                {/* Tough Love Roast Card (Only shows if Roast button was clicked) */}
                {hasRoasted &&
                  (isAuditing && !auditSummary?.roast ? (
                    <div className="bg-white rounded-2xl border border-[#DFE6F0] p-4 sm:p-5 shadow-xs flex flex-col gap-3 text-[#152747] animate-pulse">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#E8EEFF] flex items-center justify-center text-[#2855D9] shrink-0 border border-[#B9C9FF]">
                            <svg
                              className="w-3.5 h-3.5 animate-spin"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                            </svg>
                          </span>
                          <span className="text-[10px] font-bold tracking-wider uppercase font-display text-[#2855D9]">
                            TOUGH LOVE ROAST
                          </span>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full font-display bg-[#E8EEFF] text-[#2448B8] border border-[#B9C9FF]">
                          ROASTING...
                        </span>
                      </div>
                      <div>
                        <div className="h-5 bg-[#E8EEF6] rounded w-2/3 mb-2"></div>
                        <div className="h-3.5 bg-[#F0F4F9] rounded w-full mb-1.5"></div>
                        <div className="h-3.5 bg-[#F0F4F9] rounded w-4/5"></div>
                      </div>
                    </div>
                  ) : auditSummary?.roast ? (
                    <div className="bg-white rounded-2xl border border-[#DFE6F0] p-4 sm:p-5 shadow-xs flex flex-col gap-3.5 transition-all text-[#152747]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-[#E8EEFF] text-[#2855D9] border border-[#B9C9FF] text-[10px] font-bold tracking-wider uppercase font-display flex items-center gap-1.5">
                            <svg
                              className="w-3 h-3 text-[#EA580B]"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                            >
                              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                            </svg>
                            TOUGH LOVE ROAST
                          </span>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full font-display bg-[#DDF5F1] text-[#0F766E] border border-[#99E0D6]">
                          {auditSummary.roast.verdict}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base sm:text-lg font-bold font-display text-[#152747] tracking-tight leading-snug">
                          {auditSummary.roast.headline}
                        </h3>
                        <p className="text-xs text-[#526176] leading-relaxed mt-1.5 font-normal">
                          {auditSummary.roast.critique}
                        </p>
                      </div>

                      {/* Punchline Callout Box */}
                      <div className="bg-[#F5F8FC] rounded-xl p-3 sm:p-3.5 text-xs flex flex-col gap-1 border border-[#B9C9FF] shadow-2xs">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#2855D9] font-display">
                          <span className="text-xs leading-none">”</span>
                          <span>THE PUNCHLINE</span>
                        </div>
                        <p className="text-xs font-semibold text-[#152747] italic leading-relaxed">
                          &quot;{auditSummary.roast.punchline}&quot;
                        </p>
                      </div>
                    </div>
                  ) : null)}

                {/* When NO audit has run yet and not currently auditing */}
                {!auditSummary && !isAuditing && (
                  <div className="bg-white rounded-2xl border border-[#DFE6F0] p-6 text-center flex flex-col items-center gap-3.5 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-[#E8EEFF] border border-[#B9C9FF] text-[#2855D9] flex items-center justify-center">
                      <svg
                        className="w-6 h-6"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <path d="m9 15 2 2 4-4" />
                      </svg>
                    </div>
                    <div className="flex flex-col gap-1 max-w-sm">
                      <h3 className="text-base font-bold font-display text-[#152747]">
                        No AI Review Results Yet
                      </h3>
                      <p className="text-xs text-[#526176] leading-relaxed">
                        Run a fact-based ATS audit to inspect this resume for quantifiable metrics, action verb strength, and ATS parsing readiness.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onReview(false)}
                      className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-4 py-2 rounded-xl text-xs font-bold font-display flex items-center gap-2 transition active:scale-95 cursor-pointer shadow-xs"
                    >
                      <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                      </svg>
                      <span>Run AI Review</span>
                    </button>
                  </div>
                )}

                {/* While auditing without existing summary */}
                {isAuditing && !auditSummary && (
                  <div className="bg-white rounded-2xl border border-[#DFE6F0] p-6 text-center flex flex-col items-center gap-3 shadow-xs animate-pulse">
                    <div className="w-10 h-10 rounded-full bg-[#E8EEFF] text-[#2855D9] flex items-center justify-center">
                      <svg
                        className="w-5 h-5 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"
                        />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-[#152747] font-display">
                      Auditing resume against ATS standards...
                    </p>
                    <p className="text-[11px] text-[#526176]">
                      Analyzing metrics, action verbs, and structural readability.
                    </p>
                  </div>
                )}

                {/* Bento Hero Card: AI Optimization (Rendered ONLY with real auditSummary) */}
                {auditSummary && (
                  <div className="bg-white rounded-2xl border border-[#DFE6F0] p-4 sm:p-5 shadow-xs flex flex-col gap-3.5">
                    {/* Header Tag & Dynamic Target Badge */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#2855D9]">
                        AI OPTIMIZATION
                      </div>
                      <span className="bg-[#DDF5F1] text-[#0F766E] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#99E0D6] font-display flex items-center gap-1">
                        <svg
                          className="w-3 h-3 text-[#0D9488]"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        {auditSummary.benchmarkLabel ||
                          (data.basics.headline
                            ? `Target: ${data.basics.headline}`
                            : "ATS Benchmark Audit")}
                      </span>
                    </div>

                    {/* Big Metric Headline & Radial Gauge */}
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-2xl font-bold font-display text-[#152747] tracking-tight">
                            {auditSummary.atsScore}% ATS Match
                          </h3>
                        </div>
                        <p className="text-xs text-[#526176] mt-0.5">
                          {auditSummary.atsScore >= 85
                            ? "High alignment with automated recruiter and ATS filtering criteria."
                            : auditSummary.atsScore >= 70
                              ? "Moderate ATS alignment. Action verb and metric enhancements recommended."
                              : "Identified ATS gaps. Review itemized suggestions below to optimize pass rate."}
                        </p>
                      </div>
                      <RadialGauge score={auditSummary.atsScore} />
                    </div>

                    {/* 4 KPI Score Tiles */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#F0F4F9]">
                      <div className="bg-[#F0F4F9] rounded-xl p-2.5 text-center border border-[#DFE6F0]">
                        <div className="text-base font-bold font-display text-[#152747]">
                          {auditSummary.overallScore}
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#526176]">
                          OVERALL
                        </div>
                      </div>
                      <div className="bg-[#F0F4F9] rounded-xl p-2.5 text-center border border-[#DFE6F0]">
                        <div className="text-base font-bold font-display text-[#152747]">
                          {auditSummary.metricScore}%
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#526176]">
                          METRICS
                        </div>
                      </div>
                      <div className="bg-[#F0F4F9] rounded-xl p-2.5 text-center border border-[#DFE6F0]">
                        <div className="text-base font-bold font-display text-[#152747]">
                          {auditSummary.clarityScore}%
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#526176]">
                          CLARITY
                        </div>
                      </div>
                      <div className="bg-[#F0F4F9] rounded-xl p-2.5 text-center border border-[#DFE6F0]">
                        <div className="text-base font-bold font-display text-[#152747]">
                          {auditSummary.atsScore}%
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#526176]">
                          ATS
                        </div>
                      </div>
                    </div>

                    {/* Key Strengths Detected Box */}
                    {auditSummary.keyStrengths &&
                      auditSummary.keyStrengths.length > 0 && (
                        <div className="bg-[#DDF5F1]/50 border border-[#99E0D6] rounded-xl p-3 text-xs flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5 text-[#0F766E] font-bold text-[11px] uppercase tracking-wide font-display">
                            <svg
                              className="w-3.5 h-3.5 text-[#0D9488]"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            KEY STRENGTHS DETECTED
                          </div>
                          <ul className="space-y-1 text-[#115E59] text-xs pl-5 list-disc marker:text-[#0D9488]">
                            {auditSummary.keyStrengths.map((str, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {str}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Top Priorities Detected Box */}
                    {auditSummary.topPriorities &&
                      auditSummary.topPriorities.length > 0 && (
                        <div className="bg-[#FFF8F5] border border-[#FFD8B0] rounded-xl p-3 text-xs flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5 text-[#C2410C] font-bold text-[11px] uppercase tracking-wide font-display">
                            <svg
                              className="w-3.5 h-3.5 text-[#EA580B]"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                              />
                            </svg>
                            TOP ATS PRIORITIES
                          </div>
                          <ul className="space-y-1 text-[#9A3412] text-xs pl-5 list-disc marker:text-[#EA580B]">
                            {auditSummary.topPriorities.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}

                {/* Recommendations Section */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-[#526176] font-display">
                      <span>RECOMMENDATIONS ({unappliedCount} Active)</span>
                    </div>
                    {suggestions.length > 0 && (
                      <button
                        onClick={clearSuggestions}
                        className="text-[11px] text-[#526176] hover:text-[#152747] transition cursor-pointer font-medium"
                      >
                        Clear suggestions
                      </button>
                    )}
                  </div>

                  {suggestions.length === 0 && !isAuditing && (
                    <div className="text-center py-8 text-[#526176] text-xs border border-dashed border-[#C8D3E1] rounded-2xl p-6 bg-[#F5F8FC]">
                      {auditSummary
                        ? "No active recommendations. Your resume passes all audited ATS criteria!"
                        : "No recommendations yet. Click 'Run AI Review' or 'Re-score' to audit this resume."}
                    </div>
                  )}

                  {suggestions.map(sug => {
                    const isApplied = sug.applied;

                    return (
                      <div
                        key={sug.id}
                        className={`border rounded-2xl p-4 flex flex-col gap-2.5 transition shadow-xs ${
                          isApplied
                            ? "bg-[#DDF5F1]/30 border-[#99E0D6]"
                            : "bg-white border-[#DFE6F0] hover:border-[#B9C9FF]"
                        }`}
                      >
                        {/* Tags & Impact */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#E8EEF6] text-[#152747] font-display">
                              {sug.section}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#F0F4F9] text-[#526176] font-display capitalize">
                              {sug.category.replace("-", " ")}
                            </span>
                            {isApplied && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#DDF5F1] text-[#0F766E] border border-[#99E0D6]">
                                Applied ✓
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-[#0D9488] font-display flex items-center gap-0.5">
                              <span>↗</span>
                              <span>
                                {sug.category === "metric"
                                  ? "+8 pts impact"
                                  : sug.category === "clarity"
                                    ? "+6 pts impact"
                                    : "+5 pts impact"}
                              </span>
                            </span>
                            <button
                              onClick={() => dismissSuggestion(sug.id)}
                              className="text-[#7A899E] hover:text-[#BA1A1A] text-sm font-bold transition px-1"
                              title="Dismiss suggestion"
                            >
                              ×
                            </button>
                          </div>
                        </div>

                        {/* Title & Explanation */}
                        <div>
                          <h4 className="text-xs font-bold text-[#152747] font-display">
                            {sug.title}
                          </h4>
                          <p className="text-xs text-[#526176] leading-relaxed mt-1">
                            {sug.explanation}
                          </p>
                        </div>

                        {/* Before / After Diff comparison */}
                        <div className="flex flex-col gap-2 text-xs">
                          <div className="bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl p-2.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-[#7A899E] block mb-1 font-display">
                              CURRENT PHRASING
                            </span>
                            <p className="text-[#526176] text-[11px] leading-relaxed italic">
                              &quot;{sug.originalText}&quot;
                            </p>
                          </div>
                          <div className="bg-[#DDF5F1]/40 border border-[#99E0D6] rounded-xl p-2.5">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-[#0F766E] font-display flex items-center gap-1">
                                <svg className="w-3 h-3 text-[#0D9488]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                SUGGESTED REVISION
                              </span>
                              <span className="bg-[#0D9488] text-white text-[9px] font-bold px-1.5 py-0.2 rounded font-display">
                                Recommended
                              </span>
                            </div>
                            <p className="text-[#115E59] font-medium text-[11px] leading-relaxed">
                              &quot;{sug.suggestedText}&quot;
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            onClick={() => handleEditManually(sug)}
                            className="border border-[#C8D3E1] hover:bg-[#F0F4F9] text-[#152747] px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition cursor-pointer"
                          >
                            Edit Manually
                          </button>
                          <button
                            onClick={() => handleApplySuggestion(sug)}
                            disabled={isApplied}
                            className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-xs transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer active:scale-98"
                          >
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
                                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                              />
                            </svg>
                            <span>
                              {isApplied ? "Applied ✓" : "Apply with AI"}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Target Job Description Tailoring Banner / Launcher */}
                <div className="p-3.5 sm:p-4 bg-[#FAFBFD] border border-[#DFE6F0] rounded-2xl flex flex-col gap-3 mt-3 shadow-xs">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#E8EEFF] text-[#2855D9] text-base font-bold shrink-0 mt-0.5">
                      🎯
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                        <span className="text-xs font-bold text-[#152747] font-display">
                          Tailor to Target Job
                        </span>
                        <span className="text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider bg-[#DDF5F1] text-[#115E59] rounded-md whitespace-nowrap shrink-0">
                          ATS Boost
                        </span>
                      </div>
                      <p className="text-[11px] text-[#526176] leading-relaxed">
                        Paste a target job posting to bridge keyword gaps and fine-tune your resume.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTailorModalOpen(true)}
                    className="w-full py-2 px-3 text-xs font-bold text-white bg-[#2855D9] hover:bg-[#1E40AF] active:bg-[#1E3A8A] rounded-xl transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <span>Tailor Resume to Job Description</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Freeform Prompt / Chat Assistant (Bottom Docked) */}
                <div className="border border-[#DFE6F0] rounded-2xl p-3 bg-white flex flex-col gap-2 mt-2 shadow-xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-xs font-bold font-display text-[#152747]">
                      <svg
                        className="w-3.5 h-3.5 text-[#2855D9]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                        />
                      </svg>
                      Custom AI Request
                    </span>
                    {isRecording ? (
                      <span className="text-[10px] text-[#BA1A1A] font-bold flex items-center gap-1 font-display">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#BA1A1A] animate-ping" />
                        Recording voice... Click mic to transcribe
                      </span>
                    ) : isTranscribing ? (
                      <span className="text-[10px] text-[#2855D9] font-bold flex items-center gap-1 font-display">
                        <svg
                          className="w-3 h-3 animate-spin text-[#2855D9]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        >
                          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                        </svg>
                        Transcribing with AI...
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#526176]">
                        Press Enter to send request
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 flex items-center">
                      <input
                        type="text"
                        className={`w-full bg-[#F5F8FC] border rounded-xl pl-3 pr-9 py-2 text-xs font-medium text-[#152747] focus:outline-none placeholder:text-[#526176]/70 transition ${
                          isRecording
                            ? "border-[#BA1A1A] ring-2 ring-[#BA1A1A]/20"
                            : isTranscribing
                              ? "border-[#2855D9] ring-2 ring-[#2855D9]/20"
                              : "border-[#C8D3E1] focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 focus:bg-white"
                        }`}
                        placeholder={
                          isRecording
                            ? "Listening to your voice... Click mic to stop and transcribe"
                            : isTranscribing
                              ? "Transcribing audio with Gemini..."
                              : "Custom AI Request (e.g. 'Punch up leadership bullets')"
                        }
                        value={chat}
                        disabled={isChatting || isTranscribing}
                        onChange={e => setChat(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            onChat();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={toggleVoiceRecording}
                        disabled={isChatting || isTranscribing}
                        title={
                          isRecording
                            ? "Stop recording and transcribe"
                            : "Dictate with voice"
                        }
                        className={`absolute right-2 p-1.5 rounded-lg transition-all cursor-pointer ${
                          isRecording
                            ? "bg-[#BA1A1A] text-white shadow-xs animate-pulse"
                            : isTranscribing
                              ? "text-[#2855D9] cursor-wait"
                              : "text-[#526176] hover:text-[#2855D9] hover:bg-[#E8EEFF]"
                        }`}
                      >
                        {isTranscribing ? (
                          <svg
                            className="w-3.5 h-3.5 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                        ) : isRecording ? (
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <rect x="6" y="6" width="12" height="12" rx="2" />
                          </svg>
                        ) : (
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                            <line x1="12" x2="12" y1="19" y2="22" />
                          </svg>
                        )}
                      </button>
                    </div>
                    <button
                      onClick={() => onChat()}
                      disabled={
                        isChatting ||
                        isRecording ||
                        isTranscribing ||
                        !chat.trim()
                      }
                      className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-3.5 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <span>{isChatting ? "Updating..." : "Send"}</span>
                      <span>→</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#526176] px-1">
                    <span>Press Enter to send request to Gemini</span>
                    <span>Shift + Enter for new line</span>
                  </div>

                  {/* 1-Click Prompt Presets (Hardened Resume Engineering Formula) */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#DFE6F0]/70">
                    <span className="text-[10px] font-bold text-[#526176] uppercase tracking-wider font-display mr-0.5">
                      Prompts:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setChat(
                          "Rewrite my bullet points using the formula: Action Verb + Task + Measurable Result.",
                        )
                      }
                      className="text-[10px] font-medium px-2 py-0.5 bg-[#F5F8FC] hover:bg-[#E8EEFF] text-[#2855D9] border border-[#C8D3E1] hover:border-[#2855D9] rounded-md transition cursor-pointer"
                    >
                      Action + Task + Result
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setChat(
                          "Do a final polish: check for consistency in tense, eliminate any clichés or overused phrases (like 'team player' or 'hardworking'), and replace with powerful language.",
                        )
                      }
                      className="text-[10px] font-medium px-2 py-0.5 bg-[#F5F8FC] hover:bg-[#E8EEFF] text-[#2855D9] border border-[#C8D3E1] hover:border-[#2855D9] rounded-md transition cursor-pointer"
                    >
                      Final Polish & Fluff Check
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setChat(
                          "Rewrite my resume summary and skills section with authentic industry terminology so it sounds like I belong in this industry not like a generic applicant.",
                        )
                      }
                      className="text-[10px] font-medium px-2 py-0.5 bg-[#F5F8FC] hover:bg-[#E8EEFF] text-[#2855D9] border border-[#C8D3E1] hover:border-[#2855D9] rounded-md transition cursor-pointer"
                    >
                      Industry Tone Match
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: IMPORT & TOOLS */}
            {activeTab === "import" && (
              <div className="flex flex-col gap-4">
                {/* Option A: Upload File */}
                <div className="border border-[#DFE6F0] hover:border-[#B9C9FF] rounded-2xl p-5 bg-white flex flex-col gap-3 shadow-xs transition">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold font-display text-[#152747] uppercase tracking-wider">
                      Option A: Upload Document
                    </h3>
                  </div>
                  <p className="text-xs text-[#526176]">
                    Supports any resume template format. AI transcribes all
                    bullet points verbatim, auto-detects layout structure, and
                    matches theme colors (PDF, Image, Word, or TXT).
                  </p>

                  <div className="mt-1">
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md,application/pdf,image/*"
                      disabled={isParsing}
                      onChange={onUpload}
                      className="w-full text-xs text-[#526176] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-[#C8D3E1] file:text-xs file:font-semibold file:font-display file:bg-[#F0F4F9] hover:file:bg-[#DFE7F1] file:text-[#152747] cursor-pointer disabled:opacity-50 transition"
                    />
                    {isParsing && (
                      <div className="flex items-center gap-2 text-xs text-[#2855D9] mt-3 font-semibold font-display">
                        <div className="w-3.5 h-3.5 border-2 border-[#C8D3E1] border-t-[#2855D9] rounded-full animate-spin" />
                        Analyzing layout and transcribing resume verbatim into editor...
                      </div>
                    )}
                  </div>
                </div>

                {/* Option B: Direct Plain Text / Markdown Paste */}
                <div className="border border-[#DFE6F0] hover:border-[#B9C9FF] rounded-2xl p-5 bg-white flex flex-col gap-3 shadow-xs transition">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold font-display text-[#152747] uppercase tracking-wider">
                      Option B: Paste Resume Text / Markdown
                    </h3>
                  </div>
                  <p className="text-xs text-[#526176]">
                    Ideal for complex 2-column resumes or quick copy-pastes from
                    LinkedIn / Google Docs.
                  </p>

                  <textarea
                    rows={8}
                    className="w-full border border-[#C8D3E1] rounded-xl p-3 text-xs focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 font-mono leading-relaxed resize-none text-[#152747] placeholder:text-[#526176]/60 bg-white"
                    placeholder="Paste your plain text or Markdown resume here..."
                    value={pastedText}
                    disabled={isParsing}
                    onChange={e => setPastedText(e.target.value)}
                  />

                  <div className="flex justify-end">
                    <button
                      onClick={onImportPastedText}
                      disabled={isParsing || !pastedText.trim()}
                      className="bg-[#2855D9] hover:bg-[#2148BC] text-white px-4 py-2 rounded-xl text-xs font-bold font-display shadow-xs transition disabled:opacity-40 cursor-pointer"
                    >
                      {isParsing ? "Importing..." : "Import Pasted Resume"}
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
            isSidebarOpen ? "hidden lg:flex" : "flex"
          } flex-1 min-w-0 overflow-auto bg-[#F5F8FC] p-2 sm:p-6 lg:p-8 pb-24 lg:pb-8 flex flex-col items-center justify-start relative no-scrollbar select-none w-full`}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {/* Top Floating Controls Bar */}
          <div className="mb-4 sticky top-0 z-20 flex items-center justify-center gap-2">
            {/* Expand Editor Button (shown when editor is collapsed on desktop) */}
            {isEditorCollapsed && (
              <button
                type="button"
                onClick={() => {
                  setIsEditorCollapsed(false);
                  setMobileTab("editor");
                }}
                className="bg-white/95 backdrop-blur-xs border border-[#C8D3E1] hover:border-[#7A899E] rounded-full px-3 py-1 shadow-xs flex items-center gap-1.5 text-xs font-semibold text-[#152747] transition cursor-pointer hover:bg-[#F5F8FC]"
                title="Expand Editor Panel"
              >
                <svg className="w-3.5 h-3.5 text-[#2855D9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
                <span>Expand Editor</span>
              </button>
            )}

            {/* Zoom Controls Pill */}
            <div className="bg-white/95 backdrop-blur-xs border border-[#C8D3E1] rounded-full px-2.5 sm:px-3 py-1 shadow-xs flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#526176]">
              <button
                onClick={() => setZoomScale(prev => Math.max(prev - 10, 25))}
                className="hover:text-[#152747] px-1.5 py-0.5 rounded hover:bg-[#F0F4F9] transition cursor-pointer font-bold text-[#152747]"
                title="Zoom Out"
              >
                −
              </button>
              <span className="text-[11px] w-9 text-center font-bold font-display text-[#152747]">
                {zoomScale}%
              </span>
              <button
                onClick={() => setZoomScale(prev => Math.min(prev + 10, 150))}
                className="hover:text-[#152747] px-1.5 py-0.5 rounded hover:bg-[#F0F4F9] transition cursor-pointer font-bold text-[#152747]"
                title="Zoom In"
              >
                +
              </button>
              <div className="w-px h-3 bg-[#C8D3E1]" />
              <button
                onClick={autoFitPreview}
                className="text-[11px] hover:text-[#152747] px-1.5 py-0.5 rounded hover:bg-[#F0F4F9] transition cursor-pointer text-[#526176] font-medium"
                title="Fit to available preview width"
              >
                Fit
              </button>
            </div>
          </div>

          {/* Zoom Wrapper (isolates transform scale so exported #resume is always clean 1:1) */}
          <div
            className="flex justify-center transition-[width,height] duration-150 print:w-auto print:h-auto"
            style={{
              width: `${Math.round(816 * (zoomScale / 100))}px`,
              height: resumeHeight ? `${Math.round(resumeHeight * (zoomScale / 100))}px` : 'auto',
            }}
          >
            <div
              className="transition-transform duration-150 origin-top shadow-xl shadow-stone-900/10 print:shadow-none print:transform-none shrink-0"
              style={{
                transform: `scale(${zoomScale / 100})`,
                transformOrigin: 'top center',
                width: '816px',
              }}
            >
              <div id="resume" className="h-fit">
                <ActiveTemplate data={displayData} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Capsule (Desktop & Tablet: Screenshots 1, 3, 4) */}
      <div className="hidden sm:block fixed bottom-6 right-6 lg:right-10 z-30 print:hidden">
        <div className="bg-white/95 backdrop-blur-md border border-[#C8D3E1] rounded-full p-1.5 shadow-xl shadow-blue-950/10 flex items-center gap-1.5">
          {/* Quick Polish */}
          <button
            type="button"
            onClick={() => {
              if (unappliedCount === 0 || isAuditing) return;
              const appliedCount = applyAllSuggestions();
              if (appliedCount > 0) {
                setSuccessMsg(`Quick Polish applied ${appliedCount} AI recommendation${appliedCount > 1 ? "s" : ""}!`);
                setTimeout(() => setSuccessMsg(null), 3500);
              }
            }}
            disabled={unappliedCount === 0 || isAuditing}
            className={`px-3 py-1.5 rounded-full text-xs font-bold font-display flex items-center gap-1.5 transition ${
              unappliedCount > 0 && !isAuditing
                ? "bg-[#2855D9] hover:bg-[#2148BC] text-white active:scale-95 cursor-pointer shadow-xs"
                : "bg-[#DFE6F0] text-[#7A899E] cursor-not-allowed opacity-60 shadow-none"
            }`}
            title={
              unappliedCount > 0
                ? `Quick Polish: apply ${unappliedCount} pending recommendation${unappliedCount > 1 ? "s" : ""}`
                : "No pending AI recommendations to apply"
            }
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
              <path d="M5 3v4" />
              <path d="M19 17v4" />
              <path d="M3 5h4" />
              <path d="M17 19h4" />
            </svg>
            <span>Quick Polish</span>
          </button>

          {/* Roast */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("review");
              if (isEditorCollapsed) setIsEditorCollapsed(false);
              if (mobileTab !== "editor") setMobileTab("editor");
              onReview(true);
            }}
            disabled={isAuditing}
            className="hover:bg-[#FFF4DF] text-[#152747] px-2.5 py-1.5 rounded-full text-xs font-semibold font-display flex items-center gap-1.5 transition active:scale-95 cursor-pointer disabled:opacity-50"
            title="Tough Love Roast"
          >
            <svg className="w-3.5 h-3.5 text-[#EA580B]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
            <span>Roast</span>
          </button>

          {/* Re-score */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("review");
              if (isEditorCollapsed) setIsEditorCollapsed(false);
              if (mobileTab !== "editor") setMobileTab("editor");
              onReview(false);
            }}
            disabled={isAuditing}
            className="hover:bg-[#F0F4F9] text-[#152747] px-2.5 py-1.5 rounded-full text-xs font-semibold font-display flex items-center gap-1.5 transition active:scale-95 cursor-pointer disabled:opacity-50"
            title="Re-score ATS & Metrics"
          >
            <svg className={`w-3.5 h-3.5 text-[#526176] ${isAuditing ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            <span>Re-score</span>
          </button>

          {/* More options menu */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsMoreMenuOpen(prev => !prev)}
              className="hover:bg-[#F0F4F9] text-[#526176] px-2 py-1.5 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer flex items-center justify-center"
              title="More Actions"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 12h.01M12 12h.01M19 12h.01" />
              </svg>
            </button>
            {isMoreMenuOpen && (
              <div className="absolute right-0 bottom-full mb-2 w-48 bg-white border border-[#C8D3E1] rounded-xl shadow-lg p-1.5 z-50 flex flex-col gap-0.5">
                <button
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    setIsGalleryOpen(true);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#152747] hover:bg-[#F0F4F9] rounded-lg font-medium transition cursor-pointer flex items-center gap-2"
                >
                  <span>Templates Gallery</span>
                </button>
                <button
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    setIsPreviewOpen(true);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#152747] hover:bg-[#F0F4F9] rounded-lg font-medium transition cursor-pointer flex items-center gap-2"
                >
                  <span>Full-Screen Preview</span>
                </button>
                <button
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    onExport();
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#2855D9] hover:bg-[#E8EEFF] rounded-lg font-medium transition cursor-pointer flex items-center gap-2"
                >
                  <span>Export PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Bottom Navigation Bar (Screens < lg) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#DFE6F0] px-2 pt-1 pb-2 shadow-lg shadow-black/5 flex items-end justify-around select-none h-16">
        {/* Tab 1: Resume */}
        <button
          type="button"
          onClick={() => {
            setIsEditorCollapsed(true);
            setMobileTab("preview");
            setTimeout(() => autoFitPreview(), 50);
          }}
          className={`flex flex-col items-center justify-center flex-1 pb-1 transition cursor-pointer ${
            !isSidebarOpen
              ? "text-[#2855D9] font-bold"
              : "text-[#526176] hover:text-[#152747]"
          }`}
        >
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
          <span className="text-[10px] font-display mt-0.5">Resume</span>
        </button>

        {/* Tab 2: Templates */}
        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          className="flex flex-col items-center justify-center flex-1 pb-1 text-[#526176] hover:text-[#152747] transition cursor-pointer"
        >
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
              d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
            />
          </svg>
          <span className="text-[10px] font-display mt-0.5">Templates</span>
        </button>

        {/* Tab 3: Raised Center Button (Sidebar Open/Close) */}
        <div className="flex flex-col items-center justify-center flex-1 relative -top-3">
          <button
            type="button"
            onClick={() => {
              if (isSidebarOpen) {
                setIsEditorCollapsed(true);
                setMobileTab("preview");
                setTimeout(() => autoFitPreview(), 50);
              } else {
                setIsEditorCollapsed(false);
                setMobileTab("editor");
              }
            }}
            className="w-12 h-12 rounded-full bg-[#2855D9] active:bg-[#2148BC] text-white flex items-center justify-center shadow-md ring-4 ring-white transition cursor-pointer active:scale-95"
            title={
              isSidebarOpen
                ? "Close Sidebar (View Resume)"
                : "Open Sidebar (Edit Resume)"
            }
          >
            {isSidebarOpen ? (
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            )}
          </button>
          <span className="text-[10px] font-bold font-display text-[#2855D9] mt-0.5">
            {isSidebarOpen ? "Close" : "Sidebar"}
          </span>
        </div>

        {/* Tab 4: AI Roast */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("review");
            setIsEditorCollapsed(false);
            setMobileTab("editor");
            onReview(true);
          }}
          disabled={isAuditing}
          className={`flex flex-col items-center justify-center flex-1 pb-1 transition cursor-pointer ${
            isSidebarOpen && activeTab === "review"
              ? "text-[#2855D9] font-bold"
              : "text-[#526176] hover:text-[#152747]"
          }`}
        >
          <svg
            className={`w-5 h-5 ${isAuditing ? "animate-spin" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
          <span className="text-[10px] font-display mt-0.5">
            {isAuditing ? "Roasting" : "Roast"}
          </span>
        </button>

        {/* Tab 5: Export */}
        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="flex flex-col items-center justify-center flex-1 pb-1 text-[#526176] hover:text-[#152747] transition cursor-pointer disabled:opacity-50"
        >
          <svg
            className={`w-5 h-5 ${isExporting ? "animate-spin" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          <span className="text-[10px] font-display mt-0.5">
            {isExporting ? "Exporting" : "Export"}
          </span>
        </button>
      </nav>

      {/* Template Gallery Modal */}
      <TemplateGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        currentTemplateId={data.meta.templateId}
        onSelectTemplate={newTemplateId => {
          set({
            ...data,
            meta: {
              ...data.meta,
              templateId: newTemplateId,
            },
          });
          setSuccessMsg(`Template applied: ${newTemplateId}`);
          setTimeout(() => setSuccessMsg(null), 3000);
        }}
      />

      {/* Full-Screen Resume Preview Modal */}
      <ResumePreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        templateName={
          TEMPLATES_CATALOG.find(t => t.id === data.meta.templateId)?.name ||
          "Resume"
        }
        fullName={data.basics.fullName}
        onExport={onExport}
        isExporting={isExporting}
      >
        <ActiveTemplate data={displayData} />
      </ResumePreviewModal>

      {/* Target Job Tailoring Modal */}
      <JobTailorModal
        isOpen={isTailorModalOpen}
        onClose={() => setIsTailorModalOpen(false)}
      />

      {/* Floating User Feedback Widget */}
      <FeedbackWidget title="How satisfied are you with ResumeForge?" />
    </div>
  );
}
