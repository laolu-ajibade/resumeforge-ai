import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type PageItem =
  | { type: 'header' }
  | { type: 'summary' }
  | { type: 'skills' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isContinuation?: boolean }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Modern({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const accentBarColor = meta?.primaryColor || meta?.accentColor || '#1e293b'
  const textColor = meta?.textColor || '#18181b'

  // Dynamic Page Packing Algorithm - Centralized safe printable budget with print clearance
  const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY
  const pages: PageItem[][] = []
  let currentPage: PageItem[] = []
  let currentHeight = 0

  function getBulletHeight(text: string) {
    const len = (text || '').trim().length
    if (len === 0) return 18
    const lines = Math.max(1, Math.ceil(len / 90))
    return lines * 18 + 4
  }

  function pushItem(item: PageItem, height: number) {
    const itemGap = currentPage.length > 0 ? 20 : 0
    if (currentHeight + itemGap + height > PAGE_CAPACITY && currentPage.length > 0) {
      pages.push(currentPage)
      currentPage = []
      currentHeight = 0
    }
    const addedGap = currentPage.length > 0 ? 20 : 0
    currentPage.push(item)
    currentHeight += height + addedGap
  }

  // 1. Header (Centered Name & Contact)
  pushItem({ type: 'header' }, 85)

  // 2. Summary
  if (basics.summary) {
    const sumH = Math.min(180, 28 + Math.ceil(basics.summary.length / 95) * 18 + 8)
    pushItem({ type: 'summary' }, sumH)
  }

  // 3. Experience
  experience.forEach((exp, expIdx) => {
    const isFirstOverall = expIdx === 0
    const headerOffset = isFirstOverall ? 28 : 0
    const bulletsH = (Array.isArray(exp.highlights) ? exp.highlights : []).map((h) => getBulletHeight(h))
    const totalExpH = 38 + headerOffset + bulletsH.reduce((sum, h) => sum + h, 0) + 10
    const itemGap = currentPage.length > 0 ? 20 : 0

    if (currentHeight + itemGap + totalExpH <= PAGE_CAPACITY) {
      currentPage.push({
        type: 'experience',
        data: exp
      })
      currentHeight += totalExpH + itemGap
    } else {
      // Exceeds page capacity: pack as many bullets as fit on current page
      const available = PAGE_CAPACITY - (currentHeight + itemGap)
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
        currentPage.push({
          type: 'experience',
          data: { ...exp, highlights: exp.highlights.slice(0, splitIdx) }
        })
        currentHeight += runningH + itemGap

        pages.push(currentPage)
        currentPage = []
        currentHeight = 0

        const remainingExp = {
          ...exp,
          id: `${exp.id}-cont`,
          highlights: exp.highlights.slice(splitIdx)
        }
        const remH = remainingExp.highlights.reduce((sum, hl) => sum + getBulletHeight(hl), 0) + 8
        currentPage.push({
          type: 'experience',
          data: remainingExp,
          isContinuation: true
        })
        currentHeight += remH
      } else {
        if (currentPage.length > 0) {
          pages.push(currentPage)
          currentPage = []
          currentHeight = 0
        }
        currentPage.push({
          type: 'experience',
          data: exp
        })
        currentHeight += totalExpH
      }
    }
  })

  // 4. Skills
  if (skills && skills.length > 0) {
    const skillsH = 30 + skills.reduce((acc, s) => acc + (s.items.join(', ').length > 85 ? 36 : 20), 0)
    pushItem({ type: 'skills' }, skillsH)
  }

  // 5. Education
  if (education && education.length > 0) {
    const eduH = 45 + education.length * 36
    pushItem({ type: 'education' }, eduH)
  }

  // 6. Custom Sections
  ;(customSections || []).forEach((sec) => {
    const itemsH = sec.items.reduce((sum, it) => sum + getBulletHeight(it), 0)
    const secH = 35 + itemsH + 10
    pushItem({ type: 'customSection', data: sec }, secH)
  })

  if (currentPage.length > 0) {
    pages.push(currentPage)
  }
  if (pages.length === 0) {
    pages.push([])
  }

  const totalPages = Math.max(pages.length, 1)

  return (
    <div className="flex flex-col gap-8 print:gap-0 font-sans">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0
        const isLastPage = pageIdx === totalPages - 1

        return (
          <div
            key={pageIdx}
            className="resume-page w-[816px] min-h-[1056px] bg-white p-12 flex flex-col justify-between shadow-lg print:shadow-none box-border"
            style={{
              pageBreakAfter: isLastPage ? 'auto' : 'always',
              breakAfter: isLastPage ? 'auto' : 'page',
              color: textColor
            }}
          >
            <div
              className={!isLastPage ? "flex flex-col justify-between" : "flex flex-col gap-6"}
              style={!isLastPage ? { minHeight: `${TEMPLATE_PAGE_CAPACITY}px` } : undefined}
            >
              {pageItems.map((item, idx) => {
                if (item.type === 'header' && isFirstPage) {
                  return (
                    <header key="header" className="flex flex-col items-center text-center pb-3 border-b border-zinc-200">
                      {basics.photoUrl && (
                        <img
                          src={basics.photoUrl}
                          alt={basics.fullName}
                          className="w-16 h-16 rounded-full object-cover border-2 mb-2 shadow-xs shrink-0"
                          style={{ borderColor: accentBarColor }}
                        />
                      )}
                      <h1 className="text-3xl font-extrabold uppercase tracking-wide" style={{ color: accentBarColor }}>
                        {basics.fullName}
                      </h1>
                      {basics.headline && (
                        <p className="text-xs font-semibold tracking-wider uppercase opacity-75 mt-1">
                          {basics.headline}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-2.5 text-xs opacity-70">
                        {basics.email && <span>{basics.email}</span>}
                        {basics.phone && (
                          <>
                            <span className="opacity-40">•</span>
                            <span>{basics.phone}</span>
                          </>
                        )}
                        {basics.location && (
                          <>
                            <span className="opacity-40">•</span>
                            <span>{basics.location}</span>
                          </>
                        )}
                        {basics.website && (
                          <>
                            <span className="opacity-40">•</span>
                            <a
                              href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:opacity-100 transition"
                              style={{ color: accentBarColor }}
                            >
                              {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                            </a>
                          </>
                        )}
                      </div>
                    </header>
                  )
                }

                if (item.type === 'summary') {
                  return (
                    <section key="summary" className="flex flex-col gap-2">
                      <div
                        className="py-1 px-3 border-y flex items-center justify-between"
                        style={{ backgroundColor: `${accentBarColor}10`, borderColor: `${accentBarColor}25` }}
                      >
                        <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: accentBarColor }}>
                          Professional Summary
                        </h2>
                      </div>
                      <p className="text-xs leading-relaxed px-1 opacity-90">
                        {basics.summary}
                      </p>
                    </section>
                  )
                }

                if (item.type === 'experience') {
                  const exp = item.data
                  const isFirstOverall = !item.isContinuation && !pages.slice(0, pageIdx).some((p) => p.some((i) => i.type === 'experience')) && pageItems.findIndex((i) => i.type === 'experience') === idx

                  return (
                    <section key={exp.id} className="flex flex-col gap-2">
                      {isFirstOverall && (
                        <div
                          className="py-1 px-3 border-y flex items-center justify-between"
                          style={{ backgroundColor: `${accentBarColor}10`, borderColor: `${accentBarColor}25` }}
                        >
                          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: accentBarColor }}>
                            Work History
                          </h2>
                        </div>
                      )}
                      {!item.isContinuation && (
                        <div className="flex items-baseline justify-between gap-2 px-1">
                          <div>
                            <h3 className="text-xs font-bold">{exp.position}</h3>
                            <p className="text-xs italic opacity-75">{exp.company}</p>
                          </div>
                          <span className="text-xs font-medium opacity-60">
                            {exp.startDate} — {exp.endDate}
                          </span>
                        </div>
                      )}
                      {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                        <ul className="flex flex-col gap-1.5 pl-5 list-disc text-xs leading-relaxed opacity-90">
                          {exp.highlights.map((hl, hIdx) => (
                            <li key={hIdx} className="pl-0.5">
                              {hl}
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  )
                }

                if (item.type === 'skills') {
                  return (
                    <section key="skills" className="flex flex-col gap-2">
                      <div
                        className="py-1 px-3 border-y flex items-center justify-between"
                        style={{ backgroundColor: `${accentBarColor}10`, borderColor: `${accentBarColor}25` }}
                      >
                        <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: accentBarColor }}>
                          Skills
                        </h2>
                      </div>
                      <div className="grid grid-cols-2 gap-x-8 gap-y-2 px-1">
                        {skills.map((sk, sIdx) => (
                          <div key={sIdx} className="flex flex-col gap-1">
                            <span className="text-[11px] font-bold uppercase tracking-wide opacity-90">
                              {sk.category}
                            </span>
                            <ul className="grid grid-cols-2 gap-x-2 gap-y-1 list-disc pl-4 text-[11px] opacity-75">
                              {sk.items.map((itemStr, iIdx) => (
                                <li key={iIdx}>{itemStr}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  )
                }

                if (item.type === 'education') {
                  return (
                    <section key="education" className="flex flex-col gap-2">
                      <div
                        className="py-1 px-3 border-y flex items-center justify-between"
                        style={{ backgroundColor: `${accentBarColor}10`, borderColor: `${accentBarColor}25` }}
                      >
                        <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: accentBarColor }}>
                          Education
                        </h2>
                      </div>
                      <div className="flex flex-col gap-3 px-1">
                        {education.map((edu) => (
                          <div key={edu.id} className="flex items-baseline justify-between text-xs">
                            <div>
                              <span className="font-bold">{edu.degree}</span>
                              <span className="opacity-75"> — {edu.institution}</span>
                            </div>
                            {edu.endDate && (
                              <span className="font-medium opacity-60">{edu.endDate}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )
                }

                if (item.type === 'customSection') {
                  return (
                    <section key={`custom-${idx}`} className="flex flex-col gap-2">
                      <div
                        className="py-1 px-3 border-y flex items-center justify-between"
                        style={{ backgroundColor: `${accentBarColor}10`, borderColor: `${accentBarColor}25` }}
                      >
                        <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: accentBarColor }}>
                          {item.data.title}
                        </h2>
                      </div>
                      <ul className="flex flex-col gap-1.5 pl-5 list-disc text-xs leading-relaxed px-1 opacity-90">
                        {item.data.items.map((entry, eIdx) => (
                          <li key={eIdx}>{entry}</li>
                        ))}
                      </ul>
                    </section>
                  )
                }

                return null
              })}
            </div>

            {/* Bottom Page Footer (Configurable: Hidden by default) */}
            {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
              <footer className="pt-3 border-t border-zinc-100 flex items-center justify-between text-[10px] opacity-40">
                <span>{meta?.footerText || ''}</span>
                {meta?.showPageNumbers && (
                  <span>
                    Page {pageIdx + 1} of {totalPages}
                  </span>
                )}
              </footer>
            )}
          </div>
        )
      })}
    </div>
  )
}
