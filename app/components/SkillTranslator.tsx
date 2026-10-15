'use client'

import { useState } from 'react'
import { useStore } from '../store'
import { SkillTranslationResult } from '../types'

interface SkillTranslatorProps {
  onFlexBullet?: (bullet: string) => void
}

const PRESET_JARGON = [
  'fixed the server',
  'helped customers with bugs',
  'wrote some react components',
  'argued with product managers and made checkout faster'
]

export function SkillTranslator({ onFlexBullet }: SkillTranslatorProps) {
  const { data, set, addXp } = useStore()
  const [jargonInput, setJargonInput] = useState(PRESET_JARGON[0])
  const [isLoading, setIsLoading] = useState(false)
  const [translationResult, setTranslationResult] = useState<SkillTranslationResult | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [addedToExperience, setAddedToExperience] = useState(false)
  const [skillsAdded, setSkillsAdded] = useState(false)

  async function handleTranslate() {
    if (!jargonInput.trim()) return
    setIsLoading(true)
    setErrorMessage(null)
    setAddedToExperience(false)
    setSkillsAdded(false)

    try {
      const res = await fetch('/api/translate-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: jargonInput.trim() })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to translate skill.')
      }

      const result: SkillTranslationResult = await res.json()
      setTranslationResult(result)
      addXp(10, 'Translated Raw Jargon')
    } catch (e: any) {
      setErrorMessage(e.message || 'Translation failed.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleAddToExperience() {
    if (!translationResult || data.experience.length === 0) return
    const bullet = translationResult.translated

    const nextExp = [...data.experience]
    nextExp[0] = {
      ...nextExp[0],
      highlights: [bullet, ...nextExp[0].highlights]
    }

    set({ ...data, experience: nextExp })
    setAddedToExperience(true)
    addXp(15, 'Added Translated Bullet to Experience')
  }

  function handleAddSkills() {
    if (!translationResult || !translationResult.suggestedSkills) return
    const newItems = translationResult.suggestedSkills

    const nextSkills = [...data.skills]
    if (nextSkills.length > 0) {
      const existing = new Set(nextSkills[0].items.map((s) => s.toLowerCase()))
      const toAdd = newItems.filter((item) => !existing.has(item.toLowerCase()))
      nextSkills[0] = {
        ...nextSkills[0],
        items: [...nextSkills[0].items, ...toAdd]
      }
    } else {
      nextSkills.push({
        category: 'Technical Skills',
        items: newItems
      })
    }

    set({ ...data, skills: nextSkills })
    setSkillsAdded(true)
    addXp(10, 'Imported AI Suggested Skills')
  }

  function handleCopy() {
    if (!translationResult) return
    navigator.clipboard.writeText(translationResult.translated)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white rounded-2xl border border-[#ece7e5] p-4 sm:p-5 shadow-xs flex flex-col gap-4">
      {/* Header Tag */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#9d4300]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            AI SKILL TRANSLATION
          </div>
        </div>
      </div>

      <p className="text-xs text-[#584237] leading-relaxed">
        Type raw informal thoughts, casual jargon, or quick task notes. The AI translates it into an executive-grade, metrics-driven bullet point.
      </p>

      {/* Preset Chips */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold text-[#8c7164]">Try informal examples:</span>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_JARGON.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setJargonInput(sample)}
              className="text-[10px] bg-[#f8f3f0] hover:bg-[#f2edeb] border border-[#e0c0b1] px-2.5 py-1 rounded-md text-[#584237] hover:text-[#1d1b1a] transition cursor-pointer text-left truncate"
            >
              &quot;{sample}&quot;
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold font-display text-[#1d1b1a]">
          Raw Informal Jargon
        </label>
        <div className="relative">
          <input
            type="text"
            value={jargonInput}
            onChange={(e) => setJargonInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleTranslate()
              }
            }}
            placeholder="e.g. fixed the server, cleaned up messy sql queries..."
            className="w-full bg-[#fdf8f6] border border-[#e0c0b1] rounded-xl px-3.5 py-2.5 text-xs text-[#1d1b1a] focus:bg-white focus:outline-none focus:border-[#FBB85A] focus:ring-2 focus:ring-[#FBB85A]/20 transition placeholder:text-[#8c7164]/60 pr-24"
          />
          <button
            type="button"
            disabled={isLoading || !jargonInput.trim()}
            onClick={handleTranslate}
            className="absolute right-1.5 top-1.5 bottom-1.5 bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] px-3 rounded-lg text-xs font-bold font-display shadow-2xs transition disabled:opacity-50 cursor-pointer flex items-center gap-1 active:scale-98"
          >
            {isLoading ? (
              <div className="w-3.5 h-3.5 border-2 border-[#1d1b1a]/40 border-t-[#1d1b1a] rounded-full animate-spin" />
            ) : (
              <span>Translate →</span>
            )}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Translated Result Card */}
      {translationResult && (
        <div className="mt-1 rounded-2xl p-4 sm:p-5 border border-emerald-200 bg-[#f0fdf4] flex flex-col gap-3.5 animate-in fade-in slide-in-from-top-3 duration-300">
          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-display">
              Recruiter-Ready
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-display">
              Action Verb: {translationResult.actionVerb}
            </span>
            {translationResult.metricsAdded && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-display">
                Metrics Added ✓
              </span>
            )}
          </div>

          {/* Original vs Translated Comparison */}
          <div className="flex flex-col gap-2">
            <div className="text-[11px] text-[#8c7164] bg-[#f8f3f0] px-3 py-1.5 rounded-lg border border-[#ece7e5]">
              <span className="font-semibold text-[#584237]">Original: </span>
              <span className="italic">&quot;{translationResult.original}&quot;</span>
            </div>

            <div className="bg-white rounded-xl p-3 border border-emerald-300 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block mb-1 font-display">
                High-Impact Translated Bullet
              </span>
              <p className="text-xs font-medium text-emerald-950 leading-relaxed">
                &quot;{translationResult.translated}&quot;
              </p>
            </div>
          </div>

          {/* Business Impact & Suggested Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="bg-[#f8f3f0] p-2.5 rounded-xl border border-[#ece7e5]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c7164] block mb-0.5 font-display">
                Business Impact
              </span>
              <span className="font-bold text-[#1d1b1a] text-xs">
                {translationResult.businessImpact}
              </span>
            </div>

            <div className="bg-[#f8f3f0] p-2.5 rounded-xl border border-[#ece7e5]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c7164] font-display">
                  Identified Skills
                </span>
                <button
                  type="button"
                  disabled={skillsAdded}
                  onClick={handleAddSkills}
                  className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer disabled:opacity-50"
                >
                  {skillsAdded ? 'Added ✓' : '+ Add to Resume'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {translationResult.suggestedSkills.map((sk, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-medium bg-white px-1.5 py-0.5 rounded border border-[#e0c0b1] text-[#1d1b1a]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-[#f2edeb]">
            {onFlexBullet && (
              <button
                type="button"
                onClick={() => onFlexBullet(translationResult.translated)}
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
              disabled={addedToExperience}
              onClick={handleAddToExperience}
              className="px-3.5 py-1.5 rounded-lg bg-[#FBB85A] hover:bg-[#f5a638] text-xs font-bold font-display text-[#1d1b1a] shadow-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1"
            >
              <span>{addedToExperience ? 'Added to Resume ✓' : 'Add to Experience (+15 XP)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
