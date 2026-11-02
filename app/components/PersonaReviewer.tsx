'use client'

import { useState } from 'react'
import { useStore } from '../store'
import { ReviewPersona, PersonaReviewResponse } from '../types'
const PRESET_BULLETS = [
  'Managed daily customer support requests and solved client issues.',
  'Led a cross-functional team of 6 to streamline warehouse inventory.',
  'Coordinated marketing campaigns and wrote weekly email newsletters.'
]

export function PersonaReviewer() {
  const { data, set, addXp } = useStore()
  const [selectedPersona, setSelectedPersona] = useState<ReviewPersona>('roast')
  const [bulletText, setBulletText] = useState(PRESET_BULLETS[0])
  const [isLoading, setIsLoading] = useState(false)
  const [reviewResult, setReviewResult] = useState<PersonaReviewResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [applied, setApplied] = useState(false)

  // Extract all existing bullets from current work experience to easily pick one
  const existingBullets = (data.experience || []).flatMap((e) =>
    (Array.isArray(e.highlights) ? e.highlights : []).map((h) => ({
      company: e.company,
      bullet: h
    }))
  )

  async function handleReview() {
    if (!bulletText.trim()) return
    setIsLoading(true)
    setErrorMessage(null)
    setApplied(false)

    try {
      const res = await fetch('/api/persona-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bullet: bulletText.trim(),
          persona: selectedPersona
        })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Persona review request failed.')
      }

      const data: PersonaReviewResponse = await res.json()
      setReviewResult(data)
      addXp(10, `${selectedPersona === 'roast' ? 'Tough Love Roast' : 'Hype Machine Review'}`)
    } catch (e: any) {
      setErrorMessage(e.message || 'Failed to review bullet point.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleApplyToResume() {
    if (!reviewResult) return
    const upgraded = reviewResult.improvedBullet

    // Try to replace the original bullet if it matches an existing experience highlight
    let didReplace = false
    const nextExp = data.experience.map((exp) => {
      const curHighlights = Array.isArray(exp.highlights) ? exp.highlights : []
      const idx = curHighlights.findIndex(
        (h) => h.trim() === bulletText.trim() || bulletText.includes(h) || h.includes(bulletText)
      )
      if (idx !== -1 && !didReplace) {
        didReplace = true
        const nextHighlights = [...curHighlights]
        nextHighlights[idx] = upgraded
        return { ...exp, highlights: nextHighlights }
      }
      return exp
    })

    // If no match was found, append to first experience
    if (!didReplace && nextExp.length > 0) {
      const firstHighlights = Array.isArray(nextExp[0].highlights) ? nextExp[0].highlights : []
      nextExp[0] = {
        ...nextExp[0],
        highlights: [upgraded, ...firstHighlights]
      }
    }

    set({ ...data, experience: nextExp })
    setApplied(true)
    addXp(15, 'Applied Persona Upgraded Bullet')
  }

  function handleCopy() {
    if (!reviewResult) return
    navigator.clipboard.writeText(reviewResult.improvedBullet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const isRoast = selectedPersona === 'roast'

  return (
    <div className="bg-white rounded-lg border border-[#E4E4E7] p-4 sm:p-5 shadow-docu-subtle flex flex-col gap-4">
      {/* Header Tag */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#52525B]">
            PERSONA REVIEWER
          </div>
        </div>
      </div>

      {/* Persona Toggle Segmented Switch */}
      <div className="bg-[#F4F4F5] p-1 rounded-lg flex items-center gap-1 border border-[#E4E4E7]">
        <button
          type="button"
          onClick={() => setSelectedPersona('roast')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-display transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            isRoast
              ? 'bg-[#DC2626] text-white shadow-docu-subtle'
              : 'text-[#52525B] hover:text-[#18181B]'
          }`}
        >
          <span>Tough Love (Roast)</span>
        </button>
        <button
          type="button"
          onClick={() => setSelectedPersona('boast')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-display transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            !isRoast
              ? 'bg-[#2563EB] text-white shadow-docu-subtle'
              : 'text-[#52525B] hover:text-[#18181B]'
          }`}
        >
          <span>Hype Machine (Boast)</span>
        </button>
      </div>

      {/* Description Prompt Banner */}
      <div
        className={`p-3 rounded-lg border text-xs leading-relaxed transition ${
          isRoast
            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
        }`}
      >
        <p className="text-[11px] opacity-90">
          {isRoast
            ? 'Blunt, humorous critique demanding heavier numbers, metrics, and zero fluff.'
            : 'Aggressively supportive, highlighting your achievements as an undisputed industry titan and corporate rockstar.'}
        </p>
      </div>

      {/* Quick Select from Existing Bullets or Presets */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#52525B]">Try a sample bullet point:</span>
          {existingBullets.length > 0 && (
            <select
              onChange={(e) => {
                if (e.target.value) setBulletText(e.target.value)
              }}
              defaultValue=""
              className="text-[11px] bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-2 py-0.5 text-[#18181B] cursor-pointer"
            >
              <option value="" disabled>Pick from your resume...</option>
              {existingBullets.slice(0, 6).map((b, i) => (
                <option key={i} value={b.bullet}>
                  {b.company ? `[${b.company}] ` : ''}{b.bullet.slice(0, 45)}...
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_BULLETS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setBulletText(sample)}
              className="text-[10px] bg-[#F4F4F5] hover:bg-[#F4F4F5] border border-[#E4E4E7] px-2 py-1 rounded-md text-[#52525B] hover:text-[#18181B] transition cursor-pointer text-left truncate max-w-full"
            >
              &quot;{sample}&quot;
            </button>
          ))}
        </div>
      </div>

      {/* Input Textarea */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold font-display text-[#18181B]">
          Bullet Point to Review
        </label>
        <textarea
          rows={3}
          value={bulletText}
          onChange={(e) => setBulletText(e.target.value)}
          placeholder="e.g. Managed client support operations and resolved escalations..."
          className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-3 text-xs text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition placeholder:text-[#71717A]"
        />
      </div>

      {/* Action Button */}
      <button
        type="button"
        disabled={isLoading || !bulletText.trim()}
        onClick={handleReview}
        className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed ${
          isRoast
            ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
            : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
        }`}
      >
        {isLoading ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            <span>Consulting {isRoast ? 'Tough Love' : 'Hype Machine'}...</span>
          </>
        ) : (
          <>
            <span>{isRoast ? 'Roast My Bullet Point' : 'Hype Me Up'}</span>
            <span>→</span>
          </>
        )}
      </button>

      {errorMessage && (
        <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Stylized Playful UI Output */}
      {reviewResult && (
        <div
          className={`mt-2 rounded-lg p-4 sm:p-5 border flex flex-col gap-3.5 animate-in fade-in slide-in-from-top-3 duration-300 ${
            reviewResult.persona === 'roast'
              ? 'bg-[#FEF2F2] border-[#FECACA]'
              : 'bg-[#EFF6FF] border-[#BFDBFE]'
          }`}
        >
          {/* Header & Persona Tag */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-bold font-display uppercase tracking-wider ${
                reviewResult.persona === 'roast'
                  ? 'text-[#DC2626]'
                  : 'text-[#2563EB]'
              }`}
            >
              {reviewResult.personaTag}
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold font-display text-[#18181B]">
              <span>Gains Rating:</span>
              <span className="text-[#16A34A] font-extrabold">{reviewResult.gainScore}%</span>
            </div>
          </div>

          {/* Headline & Punchline */}
          <div>
            <h4 className="text-sm font-bold font-display text-[#18181B] tracking-tight">
              {reviewResult.headline}
            </h4>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed italic">
              &quot;{reviewResult.punchline}&quot;
            </p>
          </div>

          {/* Persona Critique */}
          <div className="bg-white rounded-lg p-3 border border-[#E4E4E7] text-xs text-[#18181B] leading-relaxed">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] block mb-1 font-display">
              The Critique
            </span>
            {reviewResult.critique}
          </div>

          {/* Supercharged Improved Bullet Point */}
          <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#15803D] font-display flex items-center gap-1">
                <span>⚡</span>
                <span>Supercharged Recruiter-Ready Revision</span>
              </span>
              <span className="text-[10px] font-semibold text-[#15803D]">
                Metrics Injected ✓
              </span>
            </div>
            <p className="text-xs font-medium text-[#15803D] leading-relaxed">
              &quot;{reviewResult.improvedBullet}&quot;
            </p>
          </div>

          {/* Action Strip: Apply, Copy */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-semibold font-display text-[#18181B] transition cursor-pointer"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
            <button
              type="button"
              disabled={applied}
              onClick={handleApplyToResume}
              className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-bold font-display text-white shadow-docu-subtle transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <span>{applied ? 'Applied to Resume ✓' : 'Apply to Resume (+15 XP)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
