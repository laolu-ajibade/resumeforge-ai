'use client'

import { useState } from 'react'
import { useStore } from '../store'
import { ReviewPersona, PersonaReviewResponse } from '../types'

interface PersonaReviewerProps {
  onFlexBullet?: (bullet: string) => void
}

const PRESET_BULLETS = [
  'Worked on the backend API and fixed bugs.',
  'Managed a team of 4 engineers and did weekly standups.',
  'Built user interface for the payment checkout flow.'
]

export function PersonaReviewer({ onFlexBullet }: PersonaReviewerProps) {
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
    (e.highlights || []).map((h) => ({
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
      const idx = exp.highlights.findIndex(
        (h) => h.trim() === bulletText.trim() || bulletText.includes(h) || h.includes(bulletText)
      )
      if (idx !== -1 && !didReplace) {
        didReplace = true
        const nextHighlights = [...exp.highlights]
        nextHighlights[idx] = upgraded
        return { ...exp, highlights: nextHighlights }
      }
      return exp
    })

    // If no match was found, append to first experience
    if (!didReplace && nextExp.length > 0) {
      nextExp[0] = {
        ...nextExp[0],
        highlights: [upgraded, ...nextExp[0].highlights]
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
    <div className="bg-white rounded-2xl border border-[#ece7e5] p-4 sm:p-5 shadow-xs flex flex-col gap-4">
      {/* Header Tag */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#9d4300]">
            PERSONA REVIEWER
          </div>
        </div>
      </div>

      {/* Persona Toggle Segmented Switch */}
      <div className="bg-[#f8f3f0] p-1 rounded-xl flex items-center gap-1 border border-[#e0c0b1]/50">
        <button
          type="button"
          onClick={() => setSelectedPersona('roast')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-display transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            isRoast
              ? 'bg-red-500 text-white shadow-xs scale-101'
              : 'text-[#584237] hover:text-[#1d1b1a]'
          }`}
        >
          <span>Tough Love (Roast)</span>
        </button>
        <button
          type="button"
          onClick={() => setSelectedPersona('boast')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-display transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            !isRoast
              ? 'bg-amber-500 text-white shadow-xs scale-101'
              : 'text-[#584237] hover:text-[#1d1b1a]'
          }`}
        >
          <span>Hype Machine (Boast)</span>
        </button>
      </div>

      {/* Description Prompt Banner */}
      <div
        className={`p-3 rounded-xl border text-xs leading-relaxed transition ${
          isRoast
            ? 'bg-red-50/70 border-red-200 text-red-950'
            : 'bg-amber-50/70 border-amber-200 text-amber-950'
        }`}
      >
        {/* <span className="font-bold font-display block mb-0.5">
          {isRoast
            ? 'Tough Love Prompt Active'
            : 'Hype Machine Prompt Active'}
        </span> */}
        <p className="text-[11px] opacity-90">
          {isRoast
            ? 'Blunt, humorous critique demanding heavier numbers, metrics, and zero fluff.'
            : 'Aggressively supportive, highlighting your achievements as an undisputed industry titan and corporate rockstar.'}
        </p>
      </div>

      {/* Quick Select from Existing Bullets or Presets */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#584237]">Try a sample bullet point:</span>
          {existingBullets.length > 0 && (
            <select
              onChange={(e) => {
                if (e.target.value) setBulletText(e.target.value)
              }}
              defaultValue=""
              className="text-[11px] bg-[#f8f3f0] border border-[#e0c0b1] rounded-lg px-2 py-0.5 text-[#1d1b1a] cursor-pointer"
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
              className="text-[10px] bg-[#f8f3f0] hover:bg-[#f2edeb] border border-[#e0c0b1] px-2 py-1 rounded-md text-[#584237] hover:text-[#1d1b1a] transition cursor-pointer text-left truncate max-w-full"
            >
              &quot;{sample}&quot;
            </button>
          ))}
        </div>
      </div>

      {/* Input Textarea */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold font-display text-[#1d1b1a]">
          Bullet Point to Review
        </label>
        <textarea
          rows={3}
          value={bulletText}
          onChange={(e) => setBulletText(e.target.value)}
          placeholder="e.g. Worked on the backend API and fixed bugs..."
          className="w-full bg-[#fdf8f6] border border-[#e0c0b1] rounded-xl p-3 text-xs text-[#1d1b1a] focus:bg-white focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/20 transition placeholder:text-[#8c7164]/60"
        />
      </div>

      {/* Action Button */}
      <button
        type="button"
        disabled={isLoading || !bulletText.trim()}
        onClick={handleReview}
        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold font-display shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed ${
          isRoast
            ? 'bg-red-600 hover:bg-red-700 text-white'
            : 'bg-amber-500 hover:bg-amber-600 text-white'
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
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Stylized Playful UI Output */}
      {reviewResult && (
        <div
          className={`mt-2 rounded-2xl p-4 sm:p-5 border flex flex-col gap-3.5 animate-in fade-in slide-in-from-top-3 duration-300 ${
            reviewResult.persona === 'roast'
              ? 'bg-[#fff5f5] border-red-200'
              : 'bg-[#fffbeb] border-amber-200'
          }`}
        >
          {/* Header & Persona Badge */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-bold font-display px-2.5 py-1 rounded-full border ${
                reviewResult.persona === 'roast'
                  ? 'bg-red-100 text-red-900 border-red-300'
                  : 'bg-amber-100 text-amber-950 border-amber-300'
              }`}
            >
              {reviewResult.personaTag}
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold font-display text-[#1d1b1a]">
              <span>Gains Rating:</span>
              <span className="text-emerald-700 font-extrabold">{reviewResult.gainScore}%</span>
            </div>
          </div>

          {/* Headline & Punchline */}
          <div>
            <h4 className="text-sm font-bold font-display text-[#1d1b1a] tracking-tight">
              {reviewResult.headline}
            </h4>
            <p className="text-xs text-[#584237] mt-1 leading-relaxed italic">
              &quot;{reviewResult.punchline}&quot;
            </p>
          </div>

          {/* Persona Critique */}
          <div className="bg-white/80 rounded-xl p-3 border border-[#ece7e5] text-xs text-[#1d1b1a] leading-relaxed">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c7164] block mb-1 font-display">
              The Critique
            </span>
            {reviewResult.critique}
          </div>

          {/* Supercharged Improved Bullet Point */}
          <div className="bg-emerald-50/90 border border-emerald-300 rounded-xl p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 font-display flex items-center gap-1">
                <span>⚡</span>
                <span>Supercharged Recruiter-Ready Revision</span>
              </span>
              <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                Metrics Injected ✓
              </span>
            </div>
            <p className="text-xs font-medium text-emerald-950 leading-relaxed">
              &quot;{reviewResult.improvedBullet}&quot;
            </p>
          </div>

          {/* Action Strip: Apply, Copy, Flex */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {onFlexBullet && (
              <button
                type="button"
                onClick={() => onFlexBullet(reviewResult.improvedBullet)}
                className="px-3 py-1.5 rounded-lg border border-[#e0c0b1] bg-white hover:bg-[#f8f3f0] text-xs font-semibold font-display text-[#1d1b1a] transition cursor-pointer flex items-center gap-1"
              >
                <span>🌟</span>
                <span>Flex This</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-[#e0c0b1] bg-white hover:bg-[#f8f3f0] text-xs font-semibold font-display text-[#1d1b1a] transition cursor-pointer"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
            <button
              type="button"
              disabled={applied}
              onClick={handleApplyToResume}
              className="px-3.5 py-1.5 rounded-lg bg-[#FBB85A] hover:bg-[#f5a638] text-xs font-bold font-display text-[#1d1b1a] shadow-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <span>{applied ? 'Applied to Resume ✓' : 'Apply to Resume (+15 XP)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
