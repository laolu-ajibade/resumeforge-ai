'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from './store'
import { WelcomePage } from './components/WelcomePage'
import { FeedbackWidget } from './components/FeedbackWidget'
import { TemplateId } from './types'

export default function HomePage() {
  const router = useRouter()
  const { data, set } = useStore()
  const [mounted, setMounted] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const navigateToStudio = () => {
    if (typeof window !== 'undefined') {
      window.location.assign('/studio')
    } else {
      router.push('/studio')
    }
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || isParsing) return
    setIsParsing(true)
    setParseError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/parse', { method: 'POST', body: fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Parse failed' }))
        throw new Error(err.error || 'Failed to parse file')
      }
      const parsed = await res.json()
      if (parsed) {
        const nextMeta = { ...data.meta, ...(parsed.meta || {}) }
        const nextBasics = {
          ...data.basics,
          ...(parsed.basics || {}),
          photoUrl: parsed.basics?.photoUrl || data.basics?.photoUrl || ''
        }
        set({ ...data, ...parsed, basics: nextBasics, meta: nextMeta })
        navigateToStudio()
      }
    } catch (err: any) {
      console.error(err)
      setParseError(err.message || 'Failed to parse file. Please try again or paste your resume text in Studio.')
    } finally {
      setIsParsing(false)
      e.target.value = ''
    }
  }

  const hasExisting = mounted && Boolean(data?.basics?.fullName?.trim() || (data?.experience && data.experience.length > 0))
  const candidate = mounted && data?.basics?.fullName ? data.basics.fullName : ''

  return (
    <>
      <WelcomePage
        onStartBuilding={navigateToStudio}
        onViewTemplates={() => router.push('/templates')}
        onSelectTemplate={(templateId: TemplateId) => {
          set({ ...data, meta: { ...data.meta, templateId } })
          navigateToStudio()
        }}
        onImportFile={handleImportFile}
        isParsing={isParsing}
        parseError={parseError}
        hasExistingResume={hasExisting}
        candidateName={candidate}
      />
      <FeedbackWidget title="How satisfied are you with ResumeForge?" />
    </>
  )
}
