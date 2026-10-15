'use client'

import { useState, useRef, useEffect } from 'react'
import { useStore } from '../store'
import { CardSocialTheme } from '../types'

interface SocialFlexCardProps {
  initialAchievement?: string
}

export function SocialFlexCard({ initialAchievement }: SocialFlexCardProps) {
  const { data, addXp } = useStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Default to the first highlight of experience or initialAchievement
  const defaultAchievement =
    initialAchievement ||
    data.experience?.[0]?.highlights?.[0] ||
    'Architected real-time streaming platform processing 25M+ events daily with 99.99% availability.'

  const [achievement, setAchievement] = useState(defaultAchievement)
  const [isRedacted, setIsRedacted] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState<CardSocialTheme>('forge')
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadSuccess, setDownloadSuccess] = useState(false)

  // Update if prop changes
  useEffect(() => {
    if (initialAchievement) {
      setAchievement(initialAchievement)
    }
  }, [initialAchievement])

  // All highlights from user's active resume to easily switch between
  const allHighlights = (data.experience || []).flatMap((e) =>
    (e.highlights || []).map((h) => ({
      company: e.company,
      text: h
    }))
  )

  // Redaction helper
  function redactText(text: string) {
    if (!isRedacted) return text
    let out = text
    // Redact company names from resume
    data.experience.forEach((e) => {
      if (e.company && e.company.length > 2) {
        const reg = new RegExp(e.company, 'gi')
        out = out.replace(reg, '[Confidential Enterprise]')
      }
    })
    // Redact dollar amounts or sensitive percentages
    out = out.replace(/\$\d+([,\.]\d+)?\s*(k|m|b|thousand|million|billion)?/gi, '[Redacted $$$]')
    return out
  }

  const displayedAchievement = redactText(achievement)
  const displayedName = data.basics.fullName || 'Candidate'
  const displayedHeadline = data.basics.headline || 'Senior Professional'

  // Helper to wrap text on canvas
  function wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number
  ) {
    const words = text.split(' ')
    let line = ''
    let curY = y

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' '
      const metrics = ctx.measureText(testLine)
      const testWidth = metrics.width
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, curY)
        line = words[n] + ' '
        curY += lineHeight
      } else {
        line = testLine
      }
    }
    ctx.fillText(line.trim(), x, curY)
    return curY
  }

  // Generate PNG via HTML5 Canvas
  async function handleDownloadImage() {
    setIsDownloading(true)
    setDownloadSuccess(false)

    try {
      const canvas = canvasRef.current || document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 630
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Could not get canvas context')

      // 1. Background Solid Fill
      let bgColor = '#18181b'
      if (selectedTheme === 'forge') {
        bgColor = '#1a1614'
      } else if (selectedTheme === 'sapphire') {
        bgColor = '#0f172a'
      } else if (selectedTheme === 'gold') {
        bgColor = '#261e12'
      } else {
        bgColor = '#18181b'
      }
      ctx.fillStyle = bgColor
      ctx.fillRect(0, 0, 1200, 630)

      // 3. Card Inner Border
      ctx.strokeStyle = selectedTheme === 'sapphire' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(251, 184, 90, 0.4)'
      ctx.lineWidth = 3
      ctx.strokeRect(30, 30, 1140, 570)

      // 4. Brand Watermark Badge (Top Right)
      ctx.fillStyle = selectedTheme === 'sapphire' ? '#38bdf8' : '#FBB85A'
      ctx.font = 'bold 16px sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText('RESUMEFORGE AI • VERIFIED ACHIEVEMENT', 1120, 80)

      // 5. Candidate Monogram Avatar
      ctx.beginPath()
      ctx.arc(100, 105, 36, 0, 2 * Math.PI)
      ctx.fillStyle = selectedTheme === 'sapphire' ? '#0284c7' : '#FBB85A'
      ctx.fill()

      // Avatar Initials
      const initials = displayedName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
      ctx.fillStyle = '#1d1b1a'
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(initials || 'RF', 100, 113)

      // 6. Candidate Name & Headline (Top Left)
      ctx.textAlign = 'left'
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 30px sans-serif'
      ctx.fillText(displayedName, 160, 98)

      ctx.fillStyle = '#a8a29e'
      ctx.font = '20px sans-serif'
      ctx.fillText(displayedHeadline, 160, 128)

      // 7. Divider Line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(70, 175)
      ctx.lineTo(1130, 175)
      ctx.stroke()

      // 8. Large Stylized Quote Marks
      ctx.fillStyle = selectedTheme === 'sapphire' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 184, 90, 0.25)'
      ctx.font = 'italic bold 90px serif'
      ctx.fillText('“', 70, 275)

      // 9. Main Achievement Highlight Text (Wrapped)
      ctx.fillStyle = '#f5f5f4'
      ctx.font = '600 32px sans-serif'
      const endY = wrapText(ctx, displayedAchievement, 130, 260, 950, 48)

      // 10. Metric Pill / Badge (Bottom Left)
      const pillY = Math.max(endY + 60, 480)
      ctx.fillStyle = selectedTheme === 'sapphire' ? 'rgba(14, 165, 233, 0.18)' : 'rgba(245, 158, 11, 0.18)'
      ctx.strokeStyle = selectedTheme === 'sapphire' ? '#38bdf8' : '#FBB85A'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(70, pillY, 360, 48, [24])
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = selectedTheme === 'sapphire' ? '#7dd3fc' : '#fde68a'
      ctx.font = 'bold 18px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(isRedacted ? '🛡️ SENSITIVE DATA REDACTED' : '⚡ HIGH IMPACT METRIC AUDITED', 250, pillY + 31)

      // 11. Footer Branding
      ctx.textAlign = 'right'
      ctx.fillStyle = '#78716c'
      ctx.font = '16px sans-serif'
      ctx.fillText('Engineered with ResumeForge AI • Share Your Gains', 1130, 560)

      // Download trigger
      const dataUrl = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `${displayedName.toLowerCase().replace(/\s+/g, '-')}-achievement-flex.png`
      a.click()

      setDownloadSuccess(true)
      addXp(15, 'Exported Social Flex Card')
      setTimeout(() => setDownloadSuccess(false), 3000)
    } catch (err: any) {
      console.error('Failed to export canvas:', err)
    } finally {
      setIsDownloading(false)
    }
  }

  // Social Share Intent Handlers
  function handleShareX() {
    const text = `Honored to share a key milestone from my engineering journey:\n\n"${displayedAchievement}"\n\nOptimized with @ResumeForgeAI #CareerGains #Leadership`
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    addXp(15, 'Shared Achievement to X')
  }

  function handleShareLinkedIn() {
    const shareUrl = 'https://resumeforge.ai'
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    addXp(15, 'Shared Achievement to LinkedIn')
  }

  return (
    <div className="bg-white rounded-2xl border border-[#ece7e5] p-4 sm:p-5 shadow-xs flex flex-col gap-4">
      {/* Header Tag */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#9d4300]">
            <span className="w-2 h-2 rounded-full bg-[#FBB85A] animate-pulse" />
            THE &quot;ONE-CLICK FLEX&quot;
          </div>
        </div>
      </div>

      <p className="text-xs text-[#584237] leading-relaxed">
        Generate an executive social card for X (Twitter) and LinkedIn to build professional authority.
      </p>

      {/* Controls Bar: Theme + Redaction Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#f8f3f0] p-2.5 rounded-xl border border-[#ece7e5]">
        {/* Theme Picker */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#584237]">Theme:</span>
          <div className="flex items-center gap-1">
            {(['forge', 'sapphire', 'gold', 'dark'] as CardSocialTheme[]).map((thm) => (
              <button
                key={thm}
                type="button"
                onClick={() => setSelectedTheme(thm)}
                className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md transition cursor-pointer capitalize ${
                  selectedTheme === thm
                    ? 'bg-[#1d1b1a] text-white shadow-2xs'
                    : 'bg-white text-[#584237] hover:bg-[#f2edeb]'
                }`}
              >
                {thm}
              </button>
            ))}
          </div>
        </div>

        {/* Sensitive Data Redaction Switch */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isRedacted}
            onChange={(e) => setIsRedacted(e.target.checked)}
            className="w-3.5 h-3.5 rounded text-[#FBB85A] focus:ring-[#FBB85A] border-[#e0c0b1]"
          />
          <span className="text-[11px] font-bold font-display text-[#1d1b1a]">
            {isRedacted ? '🛡️ Redaction Active' : 'Redact Sensitive Info'}
          </span>
        </label>
      </div>

      {/* Select Achievement Dropdown */}
      {allHighlights.length > 0 && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-[#584237]">
            Select an achievement to flex:
          </label>
          <select
            value={achievement}
            onChange={(e) => setAchievement(e.target.value)}
            className="w-full bg-[#fdf8f6] border border-[#e0c0b1] rounded-xl px-3 py-2 text-xs text-[#1d1b1a] focus:bg-white focus:outline-none focus:border-[#FBB85A] cursor-pointer"
          >
            {allHighlights.map((h, i) => (
              <option key={i} value={h.text}>
                {h.company ? `[${h.company}] ` : ''}{h.text.slice(0, 75)}...
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Visual Live Card Preview */}
      <div
        className={`relative rounded-2xl p-5 sm:p-6 border overflow-hidden transition-all ${
          selectedTheme === 'forge'
            ? 'bg-[#1a1614] border-[#e0c0b1]/30 text-white'
            : selectedTheme === 'sapphire'
            ? 'bg-[#0f172a] border-sky-600/30 text-white'
            : selectedTheme === 'gold'
            ? 'bg-[#261e12] border-amber-600/30 text-white'
            : 'bg-[#18181b] border-zinc-700 text-white'
        }`}
      >

        {/* Top Bar inside card */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FBB85A] text-[#1d1b1a] flex items-center justify-center font-bold font-display text-sm shrink-0">
              {displayedName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h4 className="text-sm font-bold font-display tracking-tight text-white">
                {displayedName}
              </h4>
              <p className="text-[11px] text-zinc-400">{displayedHeadline}</p>
            </div>
          </div>
        </div>

        {/* Achievement Quote */}
        <div className="my-3">
          <div className="text-2xl font-serif text-[#FBB85A]/40 leading-none mb-1">“</div>
          <p className="text-sm sm:text-base font-medium text-zinc-100 leading-relaxed pl-2 border-l-2 border-[#FBB85A]/50">
            {displayedAchievement}
          </p>
        </div>

        {/* Bottom Metadata in Card */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10 mt-4 text-[11px]">
          <span className="text-[#FBB85A] font-semibold flex items-center gap-1">
            <span>{isRedacted ? '🛡️ Sensitive Info Redacted' : '⚡ Top 2% Impact Metric'}</span>
          </span>
          <span className="text-zinc-500 text-[10px]">resumeforge.ai</span>
        </div>
      </div>

      {/* Hidden Canvas for High-Res PNG compilation */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Download & Social Share Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#f2edeb]">
        <button
          type="button"
          disabled={isDownloading}
          onClick={handleDownloadImage}
          className="flex-1 py-2.5 px-3 rounded-xl bg-[#FBB85A] hover:bg-[#f5a638] text-[#1d1b1a] text-xs font-bold font-display shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 disabled:opacity-50"
        >
          {isDownloading ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-[#1d1b1a]/40 border-t-[#1d1b1a] rounded-full animate-spin" />
              <span>Rendering Card...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>{downloadSuccess ? 'Downloaded PNG ✓' : 'Download PNG (+15 XP)'}</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          {/* Share on X */}
          <button
            type="button"
            onClick={handleShareX}
            className="px-3.5 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold font-display shadow-xs transition cursor-pointer flex items-center gap-1.5 active:scale-98"
            title="Share to X (Twitter)"
          >
            <span className="font-sans font-black">𝕏</span>
            <span className="hidden sm:inline">Post on X</span>
          </button>

          {/* Share on LinkedIn */}
          <button
            type="button"
            onClick={handleShareLinkedIn}
            className="px-3.5 py-2.5 rounded-xl bg-[#0077b5] hover:bg-[#006097] text-white text-xs font-bold font-display shadow-xs transition cursor-pointer flex items-center gap-1.5 active:scale-98"
            title="Share to LinkedIn"
          >
            <span className="font-bold">in</span>
            <span className="hidden sm:inline">LinkedIn</span>
          </button>
        </div>
      </div>
    </div>
  )
}
