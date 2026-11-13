import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type PageItem =
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall: boolean; isContinuation?: boolean }
  | { type: 'education' }
  | { type: 'skills' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Split({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#18181b'
  const textColor = meta?.textColor || '#18181b'

  // Dynamic Page Packing Algorithm - Centralized safe printable budget with print clearance
  const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY
  const pages: PageItem[][] = []
  let currentPage: PageItem[] = []
  let currentHeight = 90 // Page 1 top header compact allowance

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

  // 1. Summary
  if (basics.summary) {
    const sumH = Math.min(180, 28 + Math.ceil(basics.summary.length / 95) * 18 + 8)
    pushItem({ type: 'summary' }, sumH)
  }

  // 2. Experience
  experience.forEach((exp, expIdx) => {
    const isFirstOverall = expIdx === 0
    const headerOffset = isFirstOverall ? 28 : 0
    const bulletsH = (Array.isArray(exp.highlights) ? exp.highlights : []).map((h) => getBulletHeight(h))
    const totalExpH = headerOffset + 38 + bulletsH.reduce((sum, h) => sum + h, 0) + 10
    const itemGap = currentPage.length > 0 ? 20 : 0

    if (currentHeight + itemGap + totalExpH <= PAGE_CAPACITY) {
      currentPage.push({
        type: 'experience',
        data: exp,
        isFirstOverall
      })
      currentHeight += totalExpH + itemGap
    } else {
      // Exceeds page capacity: pack as many bullets as fit on current page
      const available = PAGE_CAPACITY - (currentHeight + itemGap)
      const roleH = headerOffset + 38 + 8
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
          data: { ...exp, highlights: exp.highlights.slice(0, splitIdx) },
          isFirstOverall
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
          isFirstOverall: false,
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
          data: exp,
          isFirstOverall
        })
        currentHeight += totalExpH
      }
    }
  })

  // 3. Skills
  if (skills && skills.length > 0) {
    const skillsH = 30 + skills.reduce((acc, s) => acc + (s.items.join(', ').length > 85 ? 36 : 20), 0)
    pushItem({ type: 'skills' }, skillsH)
  }

  // 4. Education
  if (education && education.length > 0) {
    const eduH = 40 + education.length * 36
    pushItem({ type: 'education' }, eduH)
  }

  // 5. Custom Sections
  ;(customSections || []).forEach((sec) => {
    const itemsH = sec.items.reduce((sum, it) => sum + getBulletHeight(it), 0)
    const secH = 35 + itemsH + 10
    pushItem({ type: 'customSection', data: sec }, secH)
  })

  if (currentPage.length > 0) {
    pages.push(currentPage)
  }

  return (
    <div className="flex flex-col gap-8 print:gap-0 font-sans">
      {pages.map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0
        const isLastPage = pageIdx === pages.length - 1

        return (
          <div
            key={pageIdx}
            className="resume-page w-[816px] min-h-[1056px] bg-white p-12 box-border shadow-md print:shadow-none relative flex flex-col justify-between"
            style={{ breakAfter: isLastPage ? 'auto' : 'page', color: textColor }}
          >
            <div
              className={!isLastPage ? "flex flex-col justify-between" : "flex flex-col gap-6"}
              style={!isLastPage ? { minHeight: `${TEMPLATE_PAGE_CAPACITY}px` } : undefined}
            >
              {/* Header (Page 1 only) */}
              {isFirstPage && (
                <div
                  className="mb-6 pb-4 border-b-2 flex items-center justify-between"
                  style={{ borderColor: primaryColor }}
                >
                  <div>
                    <h1
                      className="text-3xl font-extrabold tracking-tight uppercase"
                      style={{ color: primaryColor }}
                    >
                      {basics.fullName}
                    </h1>
                    {basics.headline && (
                      <p className="text-sm font-semibold opacity-80 mt-1 uppercase tracking-wide">
                        {basics.headline}
                      </p>
                    )}
                    <p className="text-xs opacity-70 mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      <span>{basics.email}</span>
                      {basics.phone && <span>• {basics.phone}</span>}
                      {basics.location && <span>• {basics.location}</span>}
                      {basics.website && (
                        <span>
                          •{" "}
                          <a
                            href={basics.website.startsWith('http') ? basics.website : `https://${basics.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:opacity-100 transition"
                            style={{ color: primaryColor }}
                          >
                            {basics.websiteLabel || basics.website.replace(/^https?:\/\//, '')}
                          </a>
                        </span>
                      )}
                    </p>
                  </div>
                  {basics.photoUrl && (
                    <img
                      src={basics.photoUrl}
                      alt={basics.fullName}
                      className="w-16 h-16 rounded object-cover border border-zinc-300 shadow-xs shrink-0"
                    />
                  )}
                </div>
              )}

              {/* Split Content Rows */}
              <div className="flex flex-col gap-6">
                {pageItems.map((item, idx) => {
                  if (item.type === 'summary') {
                    return (
                      <div key={idx} className="grid grid-cols-12 gap-6">
                        <div className="col-span-3 text-xs font-bold uppercase tracking-wider pt-0.5">
                          Professional Summary
                        </div>
                        <div className="col-span-9 border-l border-zinc-200 pl-6 text-xs opacity-90 leading-relaxed text-justify">
                          {basics.summary}
                        </div>
                      </div>
                    )
                  }

                  if (item.type === 'experience') {
                    const exp = item.data
                    return (
                      <div key={idx} className="grid grid-cols-12 gap-6">
                        <div className="col-span-3 text-xs font-bold uppercase tracking-wider pt-0.5">
                          {!item.isContinuation && item.isFirstOverall ? 'Work History' : ''}
                        </div>
                        <div className="col-span-9 border-l border-zinc-200 pl-6">
                          {!item.isContinuation && (
                            <>
                              <div className="flex justify-between items-baseline mb-0.5">
                                <h3 className="text-xs font-bold">{exp.position}</h3>
                                <span className="text-[11px] font-medium opacity-70 whitespace-nowrap">
                                  {exp.startDate} – {exp.endDate}
                                </span>
                              </div>
                              <div className="text-xs font-medium opacity-80 mb-2">{exp.company}</div>
                            </>
                          )}
                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="space-y-1">
                              {exp.highlights.map((h, hIdx) => (
                                <li
                                  key={hIdx}
                                  className="text-xs opacity-90 leading-relaxed flex items-start gap-2"
                                >
                                  <span className="opacity-60 mt-0.5">•</span>
                                  <span>{h}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )
                  }

                  if (item.type === 'skills') {
                    return (
                      <div key={idx} className="grid grid-cols-12 gap-6">
                        <div className="col-span-3 text-xs font-bold uppercase tracking-wider pt-0.5">
                          Skills
                        </div>
                        <div className="col-span-9 border-l border-zinc-200 pl-6 flex flex-col gap-2">
                          {skills.map((sk, sIdx) => (
                            <div key={sIdx} className="text-xs opacity-90">
                              <span className="font-semibold">{sk.category}: </span>
                              <span>{sk.items.join(', ')}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  }

                  if (item.type === 'education') {
                    return (
                      <div key={idx} className="grid grid-cols-12 gap-6">
                        <div className="col-span-3 text-xs font-bold uppercase tracking-wider pt-0.5">
                          Education
                        </div>
                        <div className="col-span-9 border-l border-zinc-200 pl-6 flex flex-col gap-2">
                          {education.map((edu) => (
                            <div key={edu.id} className="text-xs flex justify-between items-baseline">
                              <div>
                                <span className="font-bold">{edu.degree}</span>
                                <span className="opacity-70"> — {edu.institution}</span>
                              </div>
                              <span className="text-[11px] opacity-60">{edu.endDate}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  }

                  if (item.type === 'customSection') {
                    const sec = item.data
                    return (
                      <div key={idx} className="grid grid-cols-12 gap-6">
                        <div className="col-span-3 text-xs font-bold uppercase tracking-wider pt-0.5">
                          {sec.title}
                        </div>
                        <div className="col-span-9 border-l border-zinc-200 pl-6">
                          <ul className="space-y-1">
                            {sec.items.map((it, itIdx) => (
                              <li
                                key={itIdx}
                                className="text-xs opacity-90 leading-relaxed flex items-start gap-2"
                              >
                                <span className="opacity-60 mt-0.5">•</span>
                                <span>{it}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )
                  }
                  return null
                })}
              </div>
            </div>

            {/* Footer (Configurable: Hidden by default) */}
            {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
              <div className="pt-4 border-t border-zinc-100 flex justify-between items-center text-[10px] text-zinc-400">
                <span>{meta?.footerText || ''}</span>
                {meta?.showPageNumbers && (
                  <span>Page {pageIdx + 1} of {pages.length}</span>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
