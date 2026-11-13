import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type MainSectionItem =
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isContinuation?: boolean }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Timeline({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const sidebarColor = meta?.primaryColor || meta?.sidebarColor || meta?.accentColor || '#384950'
  const textColor = meta?.textColor || '#1e293b'

  // Extract initials for the avatar badge (e.g. "Alex Morgan" -> "AO")
  const initials = basics.fullName
    ? basics.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join('')
    : 'CV'

  // Separate sidebar sections (Languages, References) from main content sections
  const sidebarCustomSections = (customSections || []).filter((s) => {
    const t = s.title.toLowerCase()
    return t.includes('language') || t.includes('reference')
  })

  const mainCustomSections = (customSections || []).filter((s) => {
    const t = s.title.toLowerCase()
    return !t.includes('language') && !t.includes('reference')
  })

  // Dynamic capacity packing for Right Main Column - Centralized safe printable budget with print clearance
  const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY
  const mainPages: MainSectionItem[][] = []
  let currentMain: MainSectionItem[] = []
  let currentMainHeight = 130 // Page 1 top header allowance

  function getBulletHeight(text: string) {
    const len = (text || '').trim().length
    if (len === 0) return 18
    const lines = Math.max(1, Math.ceil(len / 70))
    return lines * 18 + 4
  }

  // 1. Summary
  if (basics.summary) {
    const sumH = Math.min(180, 45 + Math.ceil(basics.summary.length / 75) * 18)
    currentMain.push({ type: 'summary' })
    currentMainHeight += sumH
  }

  // 2. Experience items
  experience.forEach((exp, expIdx) => {
    const isFirstOverall = expIdx === 0
    const headerOffset = isFirstOverall ? 35 : 0
    const bulletsH = (Array.isArray(exp.highlights) ? exp.highlights : []).map((h) => getBulletHeight(h))
    const totalExpH = headerOffset + 45 + bulletsH.reduce((sum, h) => sum + h, 0) + 12
    const itemGap = currentMain.length > 0 ? 20 : 0

    if (currentMainHeight + itemGap + totalExpH <= PAGE_CAPACITY) {
      currentMain.push({ type: 'experience', data: exp })
      currentMainHeight += totalExpH + itemGap
    } else {
      // Exceeds page capacity: pack as many bullets as fit on current page
      const available = PAGE_CAPACITY - (currentMainHeight + itemGap)
      const roleH = headerOffset + 45 + 8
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
          data: { ...exp, highlights: exp.highlights.slice(0, splitIdx) }
        })
        currentMainHeight += runningH + itemGap

        mainPages.push(currentMain)
        currentMain = []
        currentMainHeight = 0

        const remainingExp = {
          ...exp,
          id: `${exp.id}-cont`,
          highlights: exp.highlights.slice(splitIdx)
        }
        const remH = remainingExp.highlights.reduce((sum, hl) => sum + getBulletHeight(hl), 0) + 8
        currentMain.push({
          type: 'experience',
          data: remainingExp,
          isContinuation: true
        })
        currentMainHeight += remH
      } else {
        if (currentMain.length > 0) {
          mainPages.push(currentMain)
          currentMain = []
          currentMainHeight = 0
        }
        currentMain.push({ type: 'experience', data: exp })
        currentMainHeight += totalExpH
      }
    }
  })

  // 3. Education block
  if (education && education.length > 0) {
    const eduH = 40 + education.length * 42
    if (currentMainHeight + eduH > PAGE_CAPACITY && currentMain.length > 0) {
      mainPages.push(currentMain)
      currentMain = []
      currentMainHeight = 0
    }
    currentMain.push({ type: 'education' })
    currentMainHeight += eduH
  }

  // 4. Main custom sections
  mainCustomSections.forEach((sec) => {
    const itemsH = sec.items.reduce((sum, it) => sum + getBulletHeight(it), 0)
    const secH = 35 + itemsH + 10
    if (currentMainHeight + secH > PAGE_CAPACITY && currentMain.length > 0) {
      mainPages.push(currentMain)
      currentMain = []
      currentMainHeight = 0
    }
    currentMain.push({ type: 'customSection', data: sec })
    currentMainHeight += secH
  })

  if (currentMain.length > 0) {
    mainPages.push(currentMain)
  }

  const totalPages = Math.max(mainPages.length, 1)

  return (
    <div className="flex flex-col gap-8 print:gap-0">
      {mainPages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0
        const isLastPage = pageIdx === totalPages - 1

        const hasSummary = pageItems.some((i) => i.type === 'summary')
        const expItemsOnPage = pageItems.filter(
          (i): i is Extract<MainSectionItem, { type: 'experience' }> => i.type === 'experience'
        )
        const hasEducation = pageItems.some((i) => i.type === 'education')
        const customSecsOnPage = pageItems.filter(
          (i): i is { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] } =>
            i.type === 'customSection'
        )

        return (
          <div
            key={pageIdx}
            className="resume-page w-[816px] min-h-[1056px] bg-white flex shadow-md print:shadow-none box-border relative overflow-hidden"
            style={{ breakAfter: isLastPage ? 'auto' : 'page' }}
          >
            {/* Left Dark Sidebar */}
            <div
              className="w-[250px] shrink-0 p-8 flex flex-col gap-6 text-white"
              style={{ backgroundColor: sidebarColor }}
            >
              {isFirstPage ? (
                <>
                  {/* Circular Photo / Monogram Badge */}
                  <div className="flex justify-center pt-2">
                    {basics.photoUrl ? (
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName}
                        className="w-24 h-24 rounded-full border-2 border-white/40 object-cover shadow-inner"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-full border-2 border-white/30 flex items-center justify-center text-3xl font-light tracking-wider bg-white/10 text-white shadow-inner">
                        {initials}
                      </div>
                    )}
                  </div>

                  {/* Skills Section with Generous Category Spacing */}
                  {skills && skills.length > 0 && (
                    <div className="mt-2">
                      <h2 className="text-xs font-bold tracking-widest uppercase text-white/90 border-b border-white/20 pb-1.5 mb-4">
                        Skills
                      </h2>
                      <div className="space-y-6">
                        {skills.map((cat, i) => (
                          <div key={i} className="flex flex-col gap-2">
                            {skills.length > 1 && (
                              <div className="text-[11.5px] font-bold text-white/85 uppercase tracking-wider pb-1 border-b border-white/10">
                                {cat.category}
                              </div>
                            )}
                            <ul className="text-slate-200 text-[12.5px] leading-relaxed space-y-1.5">
                              {cat.items.map((item, j) => (
                                <li key={j} className="flex items-start">
                                  <span className="text-white/40 mr-2 text-[10px] select-none">•</span>
                                  <span className="leading-snug">{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sidebar Custom Sections (Languages, References) */}
                  {sidebarCustomSections.map((sec, i) => (
                    <div key={i} className="mt-2">
                      <h2 className="text-xs font-bold tracking-widest uppercase text-white/90 border-b border-white/20 pb-1.5 mb-3">
                        {sec.title}
                      </h2>
                      <ul className="text-slate-200 text-[12.5px] leading-relaxed space-y-1.5">
                        {sec.items.map((item, j) => (
                          <li key={j} className="flex items-start">
                            <span className="text-white/40 mr-2 text-[10px] select-none">•</span>
                            <span className="leading-snug">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </>
              ) : null}
            </div>

            {/* Right Main Column */}
            <div className="flex-1 p-8 pl-9 flex flex-col justify-between" style={{ color: textColor }}>
              <div className="flex flex-col">
              {/* Header (First page only) */}
              {isFirstPage && (
                <div className="mb-5">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-wide uppercase leading-tight">
                    {basics.fullName}
                  </h1>
                  {basics.headline && (
                    <p className="text-xs font-semibold tracking-wider opacity-70 uppercase mt-0.5">
                      {basics.headline}
                    </p>
                  )}

                  {/* Contact details */}
                  {(basics.phone || basics.email || basics.location || basics.website) && (
                    <div className="flex flex-col gap-1 mt-2.5 text-xs opacity-80 font-medium border-b border-slate-200 pb-3">
                      <div className="flex flex-wrap items-center gap-4">
                        {basics.phone && (
                          <span className="flex items-center gap-1.5">
                            <span className="opacity-60">📞</span>
                            <span>{basics.phone}</span>
                          </span>
                        )}
                        {basics.email && (
                          <span className="flex items-center gap-1.5">
                            <span className="opacity-60">✉</span>
                            <span>{basics.email}</span>
                          </span>
                        )}
                        {basics.website && (
                          <span className="flex items-center gap-1.5">
                            <span className="opacity-60">🔗</span>
                            <a
                              href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:opacity-100 transition"
                            >
                              {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                            </a>
                          </span>
                        )}
                      </div>
                      {basics.location && (
                        <div className="text-[11px] font-medium tracking-wide uppercase mt-0.5 opacity-80">
                          {basics.location}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Professional Summary */}
              {hasSummary && basics.summary && (
                <div className="mb-6">
                  <h2 className="text-xs font-bold tracking-widest uppercase border-b border-slate-200 pb-1 mb-2">
                    Summary
                  </h2>
                  <p className="text-[12.5px] opacity-85 leading-relaxed text-justify">
                    {basics.summary}
                  </p>
                </div>
              )}

              {/* Experience (Timeline Style) */}
              {expItemsOnPage.length > 0 && (
                <div className="mb-6">
                  {pageIdx === mainPages.findIndex((p) => p.some((i) => i.type === 'experience')) && (
                    <h2 className="text-xs font-bold tracking-widest uppercase border-b border-slate-200 pb-1 mb-4">
                      Experience
                    </h2>
                  )}
                  <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-5">
                    {expItemsOnPage.map((item) => {
                      const exp = item.data
                      return (
                        <div key={exp.id || `${exp.company}-${exp.position}`} className="relative group">
                          {!item.isContinuation && (
                            <>
                              {/* Timeline Node Circle */}
                              <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />

                              <div className="flex justify-between items-baseline mb-0.5">
                                <h3 className="font-bold text-[13.5px]">{exp.position}</h3>
                                <span className="text-xs font-semibold opacity-70">
                                  {exp.startDate} – {exp.endDate}
                                </span>
                              </div>

                              {exp.company && (
                                <div className="text-xs font-medium opacity-80 mb-1.5">{exp.company}</div>
                              )}
                            </>
                          )}

                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="list-disc ml-4 space-y-1 opacity-85 text-[12px] leading-relaxed">
                              {exp.highlights.map((h, idx) => (
                                <li key={idx}>{h}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Education (Timeline Style) */}
              {hasEducation && education && education.length > 0 && (
                <div className="mt-2 mb-6">
                  <h2 className="text-xs font-bold tracking-widest uppercase border-b border-slate-200 pb-1 mb-4">
                    Education
                  </h2>
                  <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-4">
                    {education.map((edu) => (
                      <div key={edu.id || edu.institution} className="relative">
                        <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />
                        <div className="flex justify-between items-baseline">
                          <h3 className="font-bold text-[13px]">{edu.degree}</h3>
                          <span className="text-xs font-semibold opacity-70">{edu.endDate}</span>
                        </div>
                        <div className="text-xs opacity-80">{edu.institution}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Custom Sections */}
              {customSecsOnPage.map((item, idx) => {
                const sec = item.data
                return (
                  <div key={sec.id || idx} className="mt-2 mb-6">
                    <h2 className="text-xs font-bold tracking-widest uppercase border-b border-slate-200 pb-1 mb-4">
                      {sec.title}
                    </h2>
                    <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-4">
                      {sec.items.map((line, j) => (
                        <div key={j} className="relative">
                          <div className="absolute -left-[27px] top-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />
                          <div className="text-[12.5px] opacity-90 leading-relaxed">{line}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
              </div>

              {/* Footer (Configurable: Hidden by default) */}
              {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
                <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] opacity-50 mt-4 font-sans">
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
