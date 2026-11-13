import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type MainItem =
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall?: boolean; isContinuation?: boolean }

type SidebarItem =
  | { type: 'contact' }
  | { type: 'skills'; data: ResumeData['skills'][0] }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Nordic({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.sidebarColor || '#27272a'
  const textColor = meta?.textColor || '#18181b'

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
  let mainHeight = 25 // Page 1 top header allowance

  if (basics.summary) {
    const sumH = Math.min(130, 20 + Math.ceil(basics.summary.length / 88) * 16)
    currentMain.push({ type: 'summary' })
    mainHeight += sumH
  }

  experience.forEach((exp, expIdx) => {
    const isFirstOverall = expIdx === 0
    const headerOffset = isFirstOverall ? 28 : 0
    const bulletsH = (Array.isArray(exp.highlights) ? exp.highlights : []).map((h) => getBulletHeight(h))
    const totalExpH = 38 + headerOffset + bulletsH.reduce((sum, h) => sum + h, 0) + 8
    const itemGap = currentMain.length > 0 ? 16 : 0

    if (mainHeight + itemGap + totalExpH <= PAGE_CAPACITY) {
      currentMain.push({ type: 'experience', data: exp, isFirstOverall })
      mainHeight += totalExpH + itemGap
    } else {
      // Exceeds page capacity: pack as many bullets as fit on current page
      const available = PAGE_CAPACITY - (mainHeight + itemGap)
      const roleH = 38 + headerOffset + 8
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
  let sidebarHeight = 0

  // Contact on Page 1
  currentSidebar.push({ type: 'contact' })
  sidebarHeight += 120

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
            className="resume-page w-[816px] min-h-[1056px] bg-white flex shadow-md print:shadow-none box-border relative overflow-hidden"
            style={{ breakAfter: isLastPage ? 'auto' : 'page' }}
          >
            {/* Left Main Column (68% - 555px) */}
            <div className="w-[555px] p-10 flex flex-col justify-between" style={{ color: textColor }}>
              <div>
                {/* Header (Page 1 only) */}
                {isFirstPage && (
                  <div className="mb-6 pb-4 border-b border-zinc-200">
                    <h1 className="text-3xl font-extrabold tracking-tight">
                      {basics.fullName}
                    </h1>
                    {basics.headline && (
                      <p className="text-sm font-semibold mt-1 uppercase tracking-wide opacity-80">
                        {basics.headline}
                      </p>
                    )}
                  </div>
                )}

                {/* Main Content */}
                <div className="flex flex-col gap-4">
                  {mainItems.map((item, idx) => {
                    if (item.type === 'summary') {
                      return (
                        <div key={idx} className="mb-2">
                          <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5 border-b border-zinc-200 pb-1">
                            Professional Summary
                          </h2>
                          <p className="text-xs leading-relaxed text-justify opacity-90">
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
                                <h2 className="text-xs font-bold uppercase tracking-wider mb-2 border-b border-zinc-200 pb-1">
                                  Work History
                                </h2>
                              )}
                              <div className="flex justify-between items-baseline">
                                <h3 className="text-xs font-bold">{exp.position}</h3>
                                <span className="text-[11px] font-medium opacity-60 whitespace-nowrap">
                                  {exp.startDate} – {exp.endDate}
                                </span>
                              </div>
                              <div className="text-xs font-medium opacity-75 mb-1">{exp.company}</div>
                            </>
                          )}
                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="space-y-1">
                              {exp.highlights.map((h, hIdx) => (
                                <li
                                  key={hIdx}
                                  className="text-xs leading-relaxed flex items-start gap-2 opacity-90"
                                >
                                  <span className="opacity-40 mt-0.5">•</span>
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
              </div>

              {/* Left Column Footer (Configurable: Hidden by default) */}
              {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
                <div className="pt-3 border-t border-zinc-100 flex justify-between text-[10px] opacity-50 font-sans">
                  <span>{meta?.footerText || ''}</span>
                  {meta?.showPageNumbers && (
                    <span>Page {pageIdx + 1} of {totalPages}</span>
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar (32% - 261px) */}
            <div className="w-[261px] text-white p-7 flex flex-col justify-between" style={{ backgroundColor: primaryColor }}>
              <div className="flex flex-col gap-5">
                {isFirstPage && (
                  basics.photoUrl ? (
                    <img
                      src={basics.photoUrl}
                      alt={basics.fullName}
                      className="w-16 h-16 rounded-full border-2 border-zinc-500 object-cover self-center shadow shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-zinc-700 border-2 border-zinc-500 flex items-center justify-center text-xl font-bold self-center shadow shrink-0">
                      {getInitials(basics.fullName)}
                    </div>
                  )
                )}

                {sidebarItems.map((item, idx) => {
                  if (item.type === 'contact') {
                    return (
                      <div key={idx} className="space-y-2 pb-3 border-b border-zinc-700/80 text-xs">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                          Contact
                        </div>
                        <div className="flex items-center gap-2 text-zinc-300">
                          <span className="text-zinc-400">✉</span>
                          <span className="truncate">{basics.email}</span>
                        </div>
                        {basics.phone && (
                          <div className="flex items-center gap-2 text-zinc-300">
                            <span className="text-zinc-400">☎</span>
                            <span>{basics.phone}</span>
                          </div>
                        )}
                        {basics.location && (
                          <div className="flex items-center gap-2 text-zinc-300">
                            <span className="text-zinc-400">⚲</span>
                            <span>{basics.location}</span>
                          </div>
                        )}
                        {basics.website && (
                          <div className="flex items-center gap-2 text-zinc-300">
                            <span className="text-zinc-400">🔗</span>
                            <a
                              href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-zinc-200 hover:text-white transition truncate"
                            >
                              {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                            </a>
                          </div>
                        )}
                      </div>
                    )
                  }

                  if (item.type === 'education') {
                    return (
                      <div key={idx} className="space-y-2 pb-3 border-b border-zinc-700/80">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                          Education
                        </div>
                        {education.map((edu) => (
                          <div key={edu.id} className="text-xs">
                            <div className="font-semibold text-white">{edu.degree}</div>
                            <div className="text-zinc-400">{edu.institution}</div>
                            <div className="text-[11px] text-zinc-500">{edu.endDate}</div>
                          </div>
                        ))}
                      </div>
                    )
                  }

                  if (item.type === 'customSection') {
                    const sec = item.data
                    return (
                      <div key={idx} className="space-y-2 pb-3 border-b border-zinc-700/80">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                          {sec.title}
                        </div>
                        <ul className="space-y-1">
                          {sec.items.map((it, itIdx) => (
                            <li key={itIdx} className="text-xs text-zinc-300 flex items-start gap-1.5">
                              <span className="text-zinc-500">•</span>
                              <span>{it}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  }

                  if (item.type === 'skills') {
                    const sk = item.data
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                          {sk.category || 'Skills'}
                        </div>
                        <ul className="space-y-1">
                          {sk.items.map((it, itIdx) => (
                            <li key={itIdx} className="text-xs text-zinc-300 flex items-center gap-1.5">
                              <span className="text-zinc-500">•</span>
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
        )
      })}
    </div>
  )
}
