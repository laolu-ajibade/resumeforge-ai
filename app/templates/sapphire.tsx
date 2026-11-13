import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type MainItem =
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall?: boolean; isContinuation?: boolean }

type SidebarItem =
  | { type: 'skills'; data: ResumeData['skills'][0] }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Sapphire({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#0284c7'
  const textColor = meta?.textColor || '#18181b'

  function getBulletHeight(text: string) {
    const len = (text || '').trim().length
    if (len === 0) return 18
    const lines = Math.max(1, Math.ceil(len / 70))
    return lines * 18 + 2
  }

  // Dynamic Page Packing Algorithm - Centralized safe printable budget with print clearance
  const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY

  // Main column packing (Work History & Summary)
  const mainPages: MainItem[][] = []
  let currentMain: MainItem[] = []
  let mainHeight = 130 // Page 1 top header allowance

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
  let sidebarHeight = 130 // Page 1 top header allowance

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
            className="resume-page w-[816px] min-h-[1056px] bg-white p-6 box-border shadow-md print:shadow-none relative"
            style={{ breakAfter: isLastPage ? 'auto' : 'page', color: textColor }}
          >
            {/* Outer Sapphire Border Frame */}
            <div
              className="w-full h-full min-h-[1008px] border-[3px] p-6 flex flex-col justify-between box-border"
              style={{ borderColor: primaryColor }}
            >
              <div>
                {/* Header (Page 1 only) */}
                {isFirstPage && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h1 className="text-3xl font-extrabold tracking-tight">
                          {basics.fullName}
                        </h1>
                        {basics.headline && (
                          <p className="text-sm font-semibold mt-0.5 tracking-wide uppercase" style={{ color: primaryColor }}>
                            {basics.headline}
                          </p>
                        )}
                      </div>
                      {basics.photoUrl && (
                        <img
                          src={basics.photoUrl}
                          alt={basics.fullName}
                          className="w-16 h-16 rounded-full object-cover border-2 shadow-sm shrink-0"
                          style={{ borderColor: primaryColor }}
                        />
                      )}
                    </div>

                    {/* Full-width Royal Blue Contact Banner */}
                    <div
                      className="text-white px-4 py-2.5 rounded flex flex-wrap items-center justify-between text-xs font-medium"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>✉</span>
                        <span>{basics.email}</span>
                      </div>
                      {basics.phone && (
                        <div className="flex items-center gap-1.5">
                          <span>☎</span>
                          <span>{basics.phone}</span>
                        </div>
                      )}
                      {basics.location && (
                        <div className="flex items-center gap-1.5">
                          <span>⚲</span>
                          <span>{basics.location}</span>
                        </div>
                      )}
                      {basics.website && (
                        <div className="flex items-center gap-1.5">
                          <span>🔗</span>
                          <a
                            href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline text-white hover:opacity-80 transition"
                          >
                            {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2-Column Content Body */}
                <div className="grid grid-cols-12 gap-6 mt-4">
                  {/* Left Column (Work History & Summary) - 7 cols */}
                  <div className="col-span-7 flex flex-col gap-4">
                    {mainItems.map((item, idx) => {
                      if (item.type === 'summary') {
                        return (
                          <div key={idx} className="mb-2">
                            <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                              <span className="w-2 h-2 shrink-0" style={{ backgroundColor: primaryColor }} />
                              Professional Summary
                            </h2>
                            <p className="text-xs opacity-90 leading-relaxed text-justify">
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
                                  <h2 className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                    <span className="w-2 h-2 shrink-0" style={{ backgroundColor: primaryColor }} />
                                    Work History
                                  </h2>
                                )}
                                <div className="flex justify-between items-baseline">
                                  <h3 className="text-xs font-bold">{exp.position}</h3>
                                  <span className="text-[11px] font-medium opacity-60 whitespace-nowrap">
                                    {exp.startDate} – {exp.endDate}
                                  </span>
                                </div>
                                <div className="text-xs font-medium mb-1" style={{ color: primaryColor }}>{exp.company}</div>
                              </>
                            )}
                            {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                              <ul className="space-y-1">
                                {exp.highlights.map((h, hIdx) => (
                                  <li
                                    key={hIdx}
                                    className="text-xs opacity-90 leading-relaxed flex items-start gap-2"
                                  >
                                    <span className="w-1.5 h-1.5 mt-1 shrink-0" style={{ backgroundColor: primaryColor }} />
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

                  {/* Right Column (Skills, Education, Custom Sections) - 5 cols */}
                  <div className="col-span-5 flex flex-col gap-4 border-l border-zinc-200 pl-5">
                    {sidebarItems.map((item, idx) => {
                      if (item.type === 'skills') {
                        const sk = item.data
                        return (
                          <div key={idx} className="flex flex-col gap-1.5">
                            <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                              <span className="w-2 h-2 shrink-0" style={{ backgroundColor: primaryColor }} />
                              {sk.category || 'Skills'}
                            </h2>
                            <ul className="space-y-1">
                              {sk.items.map((it, itIdx) => (
                                <li
                                  key={itIdx}
                                  className="text-xs opacity-90 flex items-center gap-1.5"
                                >
                                  <span className="font-bold" style={{ color: primaryColor }}>•</span>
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
                            <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                              <span className="w-2 h-2 shrink-0" style={{ backgroundColor: primaryColor }} />
                              Education
                            </h2>
                            {education.map((edu) => (
                              <div key={edu.id} className="text-xs">
                                <div className="font-bold">{edu.degree}</div>
                                <div className="font-medium" style={{ color: primaryColor }}>{edu.institution}</div>
                                <div className="text-[11px] opacity-60">{edu.endDate}</div>
                              </div>
                            ))}
                          </div>
                        )
                      }

                      if (item.type === 'customSection') {
                        const sec = item.data
                        return (
                          <div key={idx} className="flex flex-col gap-1.5">
                            <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                              <span className="w-2 h-2 shrink-0" style={{ backgroundColor: primaryColor }} />
                              {sec.title}
                            </h2>
                            <ul className="space-y-1">
                              {sec.items.map((it, itIdx) => (
                                <li
                                  key={itIdx}
                                  className="text-xs opacity-90 flex items-start gap-1.5"
                                >
                                  <span className="font-bold mt-0.5" style={{ color: primaryColor }}>•</span>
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

              {/* Bottom Subtle Bar (Configurable: Hidden by default) */}
              {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
                <div className="pt-2 border-t border-zinc-100 flex justify-between items-center text-[10px] text-zinc-400">
                  <span>{meta?.footerText || ''}</span>
                  {meta?.showPageNumbers && (
                    <span>Page {pageIdx + 1} of {totalPages}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
