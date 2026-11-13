import { Mail, Phone, MapPin, Globe } from 'lucide-react'
import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type MainItem =
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall?: boolean; isContinuation?: boolean }

type SidebarItem =
  | { type: 'skills'; data: ResumeData['skills'][0] }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Banner({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const bannerColor = meta?.primaryColor || meta?.accentColor || '#1e293b'
  const textColor = meta?.textColor || '#27272a'

  function getBulletHeight(text: string) {
    const len = (text || '').trim().length
    if (len === 0) return 18
    const lines = Math.max(1, Math.ceil(len / 70))
    return lines * 18 + 2
  }

  // Dynamic Page Packing Algorithm - Centralized safe printable budget with print clearance
  const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY

  // Main column packing (Summary & Experience)
  const mainPages: MainItem[][] = []
  let currentMain: MainItem[] = []
  let mainHeight = 150 // Page 1 top banner allowance

  if (basics.summary) {
    const sumH = Math.min(180, 45 + Math.ceil(basics.summary.length / 75) * 18)
    currentMain.push({ type: 'summary' })
    mainHeight += sumH
  }

  experience.forEach((exp, expIdx) => {
    const isFirstOverall = expIdx === 0
    const headerOffset = isFirstOverall ? 28 : 0
    const bulletsH = (Array.isArray(exp.highlights) ? exp.highlights : []).map((h) => getBulletHeight(h))
    const totalExpH = 45 + headerOffset + bulletsH.reduce((sum, h) => sum + h, 0) + 12
    const itemGap = currentMain.length > 0 ? 20 : 0

    if (mainHeight + itemGap + totalExpH <= PAGE_CAPACITY) {
      currentMain.push({ type: 'experience', data: exp, isFirstOverall })
      mainHeight += totalExpH + itemGap
    } else {
      // Exceeds page capacity: pack as many bullets as fit on current page
      const available = PAGE_CAPACITY - (mainHeight + itemGap)
      const roleH = 45 + headerOffset + 8
      let splitIdx = 0
      let runningH = roleH

      if (Array.isArray(exp.highlights)) {
        for (let i = 0; i < exp.highlights.length; i++) {
          if (runningH + bulletsH[i] <= available) {
            runningH += bulletsH[i]
            splitIdx = i + 1
          } else {
            break
          }
        }
      }

      if (splitIdx > 0 && splitIdx < exp.highlights.length) {
        currentMain.push({
          type: 'experience',
          data: { ...exp, highlights: exp.highlights.slice(0, splitIdx) },
          isFirstOverall
        })
        mainHeight += runningH + itemGap

        mainPages.push(currentMain)
        currentMain = []
        mainHeight = 0

        const remainingExp = {
          ...exp,
          id: `${exp.id}-cont`,
          highlights: exp.highlights.slice(splitIdx)
        }
        const remH = remainingExp.highlights.reduce((sum, hl) => sum + getBulletHeight(hl), 0) + 8
        currentMain.push({
          type: 'experience',
          data: remainingExp,
          isFirstOverall: false,
          isContinuation: true
        })
        mainHeight += remH
      } else {
        if (currentMain.length > 0) {
          mainPages.push(currentMain)
          currentMain = []
          mainHeight = 0
        }
        currentMain.push({ type: 'experience', data: exp, isFirstOverall: false })
        mainHeight += totalExpH
      }
    }
  })

  if (currentMain.length > 0) {
    mainPages.push(currentMain)
  }

  // Sidebar column packing (Skills, Education, Custom Sections)
  const sidebarPages: SidebarItem[][] = []
  let currentSidebar: SidebarItem[] = []
  let sidebarHeight = 150 // Page 1 top banner allowance

  ;(skills || []).forEach((sk) => {
    const h = 28 + Math.ceil(sk.items.length / 3.5) * 26
    if (sidebarHeight + h > PAGE_CAPACITY && currentSidebar.length > 0) {
      sidebarPages.push(currentSidebar)
      currentSidebar = []
      sidebarHeight = 0
    }
    currentSidebar.push({ type: 'skills', data: sk })
    sidebarHeight += h
  })

  if (education && education.length > 0) {
    const h = 35 + education.length * 36
    if (sidebarHeight + h > PAGE_CAPACITY && currentSidebar.length > 0) {
      sidebarPages.push(currentSidebar)
      currentSidebar = []
      sidebarHeight = 0
    }
    currentSidebar.push({ type: 'education' })
    sidebarHeight += h
  }

  ;(customSections || []).forEach((sec) => {
    const h = 35 + sec.items.length * 22 + 10
    if (sidebarHeight + h > PAGE_CAPACITY && currentSidebar.length > 0) {
      sidebarPages.push(currentSidebar)
      currentSidebar = []
      sidebarHeight = 0
    }
    currentSidebar.push({ type: 'customSection', data: sec })
    sidebarHeight += h
  })

  if (currentSidebar.length > 0) {
    sidebarPages.push(currentSidebar)
  }

  const totalPages = Math.max(mainPages.length, sidebarPages.length, 1)

  return (
    <div className="flex flex-col gap-8 print:gap-0 font-sans">
      {Array.from({ length: totalPages }).map((_, pageIdx) => {
        const pageMain = mainPages[pageIdx] || []
        const pageSidebar = sidebarPages[pageIdx] || []
        const isFirstPage = pageIdx === 0
        const isLastPage = pageIdx === totalPages - 1

        return (
          <div
            key={pageIdx}
            className="resume-page w-[816px] min-h-[1056px] bg-white flex flex-col justify-between shadow-lg print:shadow-none box-border"
            style={{
              pageBreakAfter: isLastPage ? 'auto' : 'always',
              breakAfter: isLastPage ? 'auto' : 'page',
              color: textColor
            }}
          >
            <div>
              {/* Full-width Top Header Banner on first page only */}
              {isFirstPage && (
                <div
                  className="px-10 py-8 text-white flex flex-col gap-3 transition-colors"
                  style={{ backgroundColor: bannerColor }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl font-extrabold uppercase tracking-wide text-white">
                        {basics.fullName || 'Your Name'}
                      </h1>
                      {basics.headline && (
                        <p className="text-sm font-semibold tracking-wider uppercase text-white/85 mt-1">
                          {basics.headline}
                        </p>
                      )}
                    </div>
                    {basics.photoUrl && (
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName}
                        className="w-16 h-16 rounded-full object-cover border-2 border-white/60 shadow-md shrink-0"
                      />
                    )}
                  </div>

                  {/* Horizontal Contact Pills */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 border-t border-white/20 text-xs text-white/90 font-medium">
                    {basics.email && (
                      <span className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        {basics.email}
                      </span>
                    )}
                    {basics.phone && (
                      <span className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        {basics.phone}
                      </span>
                    )}
                    {basics.location && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        {basics.location}
                      </span>
                    )}
                    {basics.website && (
                      <span className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        <a
                          href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-white hover:opacity-80 transition"
                        >
                          {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                        </a>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 2-Column Content Grid */}
              <div className="p-10 grid grid-cols-12 gap-8">
                {/* Left Column (Width: 4 cols) - Skills, Education, Custom Sections */}
                <div className="col-span-4 flex flex-col gap-6 border-r border-zinc-200 pr-6">
                  {pageSidebar.map((item, idx) => {
                    if (item.type === 'skills') {
                      return (
                        <div key={`skill-${idx}`} className="flex flex-col gap-2">
                          <h2
                            className="text-xs font-bold uppercase tracking-wider pb-1 border-b"
                            style={{ color: bannerColor, borderColor: '#e4e4e7' }}
                          >
                            {item.data.category}
                          </h2>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {item.data.items.map((skill, sIdx) => (
                              <span
                                key={sIdx}
                                className="px-2 py-0.5 bg-zinc-100 text-zinc-700 text-[11px] rounded font-medium border border-zinc-200"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )
                    }

                    if (item.type === 'education') {
                      return (
                        <div key="edu" className="flex flex-col gap-2.5">
                          <h2
                            className="text-xs font-bold uppercase tracking-wider pb-1 border-b"
                            style={{ color: bannerColor, borderColor: '#e4e4e7' }}
                          >
                            Education
                          </h2>
                          <div className="flex flex-col gap-3 pt-1">
                            {education.map((edu) => (
                              <div key={edu.id} className="flex flex-col">
                                <span className="text-xs font-bold leading-tight">
                                  {edu.degree}
                                </span>
                                <span className="text-[11px] opacity-75 mt-0.5">
                                  {edu.institution}
                                </span>
                                {edu.endDate && (
                                  <span className="text-[10px] opacity-60 font-medium">
                                    {edu.endDate}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    }

                    if (item.type === 'customSection') {
                      return (
                        <div key={`custom-${idx}`} className="flex flex-col gap-2">
                          <h2
                            className="text-xs font-bold uppercase tracking-wider pb-1 border-b"
                            style={{ color: bannerColor, borderColor: '#e4e4e7' }}
                          >
                            {item.data.title}
                          </h2>
                          <ul className="flex flex-col gap-1.5 pt-1">
                            {item.data.items.map((entry, eIdx) => (
                              <li key={eIdx} className="text-[11px] opacity-80 flex items-start gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1 shrink-0" />
                                <span>{entry}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    }

                    return null
                  })}
                </div>

                {/* Right Column (Width: 8 cols) - Professional Summary & Work History */}
                <div className="col-span-8 flex flex-col gap-5 pl-2">
                  {pageMain.map((item, idx) => {
                    if (item.type === 'summary') {
                      return (
                        <div key="summary" className="flex flex-col gap-1.5">
                          <h2
                            className="text-xs font-bold uppercase tracking-wider pb-1 border-b"
                            style={{ color: bannerColor, borderColor: '#e4e4e7' }}
                          >
                            Professional Summary
                          </h2>
                          <p className="text-xs opacity-90 leading-relaxed pt-1">
                            {basics.summary}
                          </p>
                        </div>
                      )
                    }

                    if (item.type === 'experience') {
                      const exp = item.data
                      return (
                        <div key={exp.id} className="flex flex-col gap-2">
                          {!item.isContinuation && (
                            <>
                              {item.isFirstOverall && (
                                <h2
                                  className="text-xs font-bold uppercase tracking-wider pb-1 border-b"
                                  style={{ color: bannerColor, borderColor: '#e4e4e7' }}
                                >
                                  Work History
                                </h2>
                              )}
                              <div className="flex items-baseline justify-between gap-2 mt-1">
                                <div>
                                  <h3 className="text-xs font-bold">{exp.position}</h3>
                                  <p className="text-xs font-medium opacity-80">{exp.company}</p>
                                </div>
                                <span className="text-[11px] opacity-70 font-medium shrink-0">
                                  {exp.startDate} — {exp.endDate}
                                </span>
                              </div>
                            </>
                          )}

                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="flex flex-col gap-1.5 mt-1 pl-1">
                              {exp.highlights.map((hl, hIdx) => (
                                <li key={hIdx} className="text-xs opacity-85 leading-relaxed flex items-start gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-1.5 shrink-0" />
                                  <span>{hl}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )
                    }

                    return null
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Page Footer (Configurable: Hidden by default) */}
            {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
              <div className="px-10 py-3 border-t border-zinc-100 flex items-center justify-between text-[10px] text-zinc-400">
                <span>{meta?.footerText || ''}</span>
                {meta?.showPageNumbers && (
                  <span>
                    Page {pageIdx + 1} of {totalPages}
                  </span>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
