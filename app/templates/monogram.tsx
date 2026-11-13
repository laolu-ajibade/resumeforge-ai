import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type MainItem =
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall?: boolean; isContinuation?: boolean }

type SidebarItem =
  | { type: 'skills'; data: ResumeData['skills'][0] }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Monogram({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#1e293b'
  const textColor = meta?.textColor || '#1e293b'

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }

  function getBulletHeight(text: string) {
    const len = (text || '').trim().length
    if (len === 0) return 16
    const lines = Math.max(1, Math.ceil(len / 88))
    return Math.round(lines * 16.5 + 2)
  }

  // Dynamic Page Packing Algorithm - Centralized safe printable budget with print clearance
  const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY

  // Main column packing
  const mainPages: MainItem[][] = []
  let currentMain: MainItem[] = []
  let mainHeight = 35 // Page 1 top header allowance

  if (basics.summary) {
    const sumH = Math.min(130, 20 + Math.ceil(basics.summary.length / 88) * 16)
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

  // Sidebar column packing
  const sidebarPages: SidebarItem[][] = []
  let currentSidebar: SidebarItem[] = []
  let sidebarHeight = 110 // Page 1 top header allowance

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
        const isFirstPage = pageIdx === 0
        const isLastPage = pageIdx === totalPages - 1
        const mainItems = mainPages[pageIdx] || []
        const sidebarItems = sidebarPages[pageIdx] || []

        return (
          <div
            key={pageIdx}
            className="resume-page w-[816px] min-h-[1056px] bg-white box-border shadow-md print:shadow-none relative flex flex-col justify-between"
            style={{ breakAfter: isLastPage ? 'auto' : 'page', color: textColor }}
          >
            <div>
              {/* Deep Navy Header Banner (Page 1 only) */}
              {isFirstPage && (
                <div
                  className="text-white px-10 py-7 flex items-center justify-between"
                  style={{ backgroundColor: primaryColor }}
                >
                  <div className="flex items-center gap-4">
                    {basics.photoUrl ? (
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName}
                        className="w-12 h-12 border-2 border-white/80 rounded object-cover shadow-sm shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 border-2 border-white/80 rounded flex items-center justify-center text-lg font-bold tracking-widest bg-white/10 shrink-0">
                        {getInitials(basics.fullName)}
                      </div>
                    )}
                    <div>
                      <h1 className="text-2xl font-serif tracking-wide italic font-medium">
                        {basics.fullName}
                      </h1>
                      {basics.headline && (
                        <p className="text-xs text-slate-300 font-sans tracking-wider uppercase mt-0.5">
                          {basics.headline}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-300 space-y-0.5 font-sans">
                    <div>{basics.email}</div>
                    {basics.phone && <div>{basics.phone}</div>}
                    {basics.location && <div>{basics.location}</div>}
                    {basics.website && (
                      <div>
                        <a
                          href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-slate-200 hover:text-white transition"
                        >
                          {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2-Column Content Area */}
              <div className="p-10 grid grid-cols-12 gap-8">
                {/* Left Main (68% - 8 cols) */}
                <div className="col-span-8 flex flex-col gap-5">
                  {mainItems.map((item, idx) => {
                    if (item.type === 'summary') {
                      return (
                        <div key={idx} className="mb-1">
                          <h2 className="font-serif font-bold italic border-b border-slate-200 pb-1 mb-2 tracking-wide text-base">
                            Professional Summary
                          </h2>
                          <p className="text-xs opacity-85 leading-relaxed text-justify font-sans">
                            {basics.summary}
                          </p>
                        </div>
                      )
                    }

                    if (item.type === 'experience') {
                      const exp = item.data
                      return (
                        <div key={idx} className="flex flex-col gap-1">
                          {!item.isContinuation && (
                            <>
                              {item.isFirstOverall && (
                                <h2 className="font-serif font-bold italic border-b border-slate-200 pb-1 mb-2 tracking-wide text-base">
                                  Work History
                                </h2>
                              )}
                              <div className="flex justify-between items-baseline">
                                <h3 className="text-xs font-bold">{exp.position}</h3>
                                <span className="text-[11px] opacity-70 font-sans whitespace-nowrap">
                                  {exp.startDate} – {exp.endDate}
                                </span>
                              </div>
                              <div className="text-xs font-semibold opacity-90 mb-1 font-serif italic">
                                {exp.company}
                              </div>
                            </>
                          )}
                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="space-y-1 font-sans">
                              {exp.highlights.map((h, hIdx) => (
                                <li
                                  key={hIdx}
                                  className="text-xs opacity-85 leading-relaxed flex items-start gap-2"
                                >
                                  <span className="font-bold mt-0.5 opacity-80">•</span>
                                  <span>{h}</span>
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

                {/* Right Sidebar (32% - 4 cols) */}
                <div className="col-span-4 flex flex-col gap-5 border-l border-slate-200 pl-6">
                  {sidebarItems.map((item, idx) => {
                    if (item.type === 'skills') {
                      const sk = item.data
                      return (
                        <div key={idx} className="flex flex-col gap-1.5">
                          <h2 className="font-serif font-bold italic border-b border-slate-200 pb-1 tracking-wide text-sm">
                            {sk.category || 'Skills'}
                          </h2>
                          <ul className="space-y-1 font-sans">
                            {sk.items.map((it, itIdx) => (
                              <li
                                key={itIdx}
                                className="text-xs opacity-85 flex items-center gap-1.5"
                              >
                                <span className="opacity-60">▪</span>
                                <span>{it}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    }

                    if (item.type === 'education') {
                      return (
                        <div key={idx} className="flex flex-col gap-2">
                          <h2 className="font-serif font-bold italic border-b border-slate-200 pb-1 tracking-wide text-sm">
                            Education
                          </h2>
                          {education.map((edu) => (
                            <div key={edu.id} className="text-xs font-sans">
                              <div className="font-bold">{edu.degree}</div>
                              <div className="font-serif italic opacity-90">{edu.institution}</div>
                              <div className="text-[11px] opacity-70">{edu.endDate}</div>
                            </div>
                          ))}
                        </div>
                      )
                    }

                    if (item.type === 'customSection') {
                      const sec = item.data
                      return (
                        <div key={idx} className="flex flex-col gap-1.5">
                          <h2 className="font-serif font-bold italic border-b border-slate-200 pb-1 tracking-wide text-sm">
                            {sec.title}
                          </h2>
                          <ul className="space-y-1 font-sans">
                            {sec.items.map((it, itIdx) => (
                              <li
                                key={itIdx}
                                className="text-xs opacity-85 flex items-start gap-1.5"
                              >
                                <span className="opacity-60 mt-0.5">▪</span>
                                <span>{it}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    }
                    return null
                  })}
                </div>
              </div>
            </div>

            {/* Subtle Footer (Configurable: Hidden by default) */}
            {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
              <div className="px-10 py-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
                <span>{meta?.footerText || ''}</span>
                {meta?.showPageNumbers && (
                  <span>Page {pageIdx + 1} of {totalPages}</span>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
