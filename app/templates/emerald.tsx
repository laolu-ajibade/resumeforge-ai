import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type PageItem =
  | { type: 'header' }
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall: boolean; isContinuation?: boolean }
  | { type: 'skills' }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Emerald({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#065f46'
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

  // 1. Header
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

  // 4. Skills
  if (skills && skills.length > 0) {
    const skillsH = 30 + skills.reduce((acc, s) => acc + (s.items.join(', ').length > 85 ? 36 : 20), 0)
    pushItem({ type: 'skills' }, skillsH)
  }

  // 5. Education
  if (education && education.length > 0) {
    const eduH = 40 + education.length * 36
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

  return (
    <div className="flex flex-col gap-8 print:gap-0 font-serif">
      {pages.map((pageItems, pageIdx) => {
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
              {pageItems.map((item, idx) => {
                if (item.type === 'header') {
                  return (
                    <div key={idx} className="text-center mb-6">
                      {basics.photoUrl && (
                        <img
                          src={basics.photoUrl}
                          alt={basics.fullName}
                          className="w-16 h-16 rounded-full object-cover border-2 mx-auto mb-2 shadow-xs shrink-0"
                          style={{ borderColor: primaryColor }}
                        />
                      )}
                      <h1 className="text-3xl font-medium tracking-wide uppercase" style={{ color: primaryColor }}>
                        {basics.fullName}
                      </h1>
                      <div className="w-16 h-0.5 mx-auto my-2" style={{ backgroundColor: primaryColor }} />
                      <p className="text-xs font-sans opacity-75 flex flex-wrap justify-center items-center gap-x-1.5 gap-y-0.5">
                        {[basics.location, basics.phone, basics.email]
                          .filter(Boolean)
                          .map((val, i) => (
                            <span key={i} className="flex items-center">
                              {i > 0 && <span className="mr-1.5">|</span>}
                              <span>{val}</span>
                            </span>
                          ))}
                        {basics.website && (
                          <span className="flex items-center">
                            {(basics.location || basics.phone || basics.email) && (
                              <span className="mr-1.5">|</span>
                            )}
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
                      {basics.headline && (
                        <p className="text-xs font-semibold uppercase tracking-wider mt-1 font-sans opacity-90" style={{ color: primaryColor }}>
                          {basics.headline}
                        </p>
                      )}
                    </div>
                  )
                }

                if (item.type === 'summary') {
                  return (
                    <div key={idx} className="mb-5">
                      <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5 pb-0.5 border-b" style={{ color: primaryColor, borderColor: `${primaryColor}30` }}>
                        Professional Summary
                      </h2>
                      <p className="text-xs leading-relaxed font-sans text-justify opacity-90">
                        {basics.summary}
                      </p>
                    </div>
                  )
                }

                if (item.type === 'experience') {
                  const exp = item.data
                  return (
                    <div key={idx} className="mb-4">
                      {!item.isContinuation && (
                        <>
                          {item.isFirstOverall && (
                            <h2 className="text-xs font-bold uppercase tracking-wider mb-2 pb-0.5 border-b" style={{ color: primaryColor, borderColor: `${primaryColor}30` }}>
                              Work History
                            </h2>
                          )}
                          <div className="flex justify-between items-baseline">
                            <h3 className="text-xs font-bold">{exp.position}</h3>
                            <span className="text-[11px] font-sans whitespace-nowrap opacity-60">
                              {exp.startDate} – {exp.endDate}
                            </span>
                          </div>
                          <div className="text-xs italic mb-1 font-medium" style={{ color: primaryColor }}>{exp.company}</div>
                        </>
                      )}
                      {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                        <ul className="space-y-1 font-sans">
                          {exp.highlights.map((h, hIdx) => (
                            <li
                              key={hIdx}
                              className="text-xs leading-relaxed flex items-start gap-2 opacity-90"
                            >
                              <span className="mt-0.5" style={{ color: primaryColor }}>•</span>
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                }

                if (item.type === 'skills') {
                  return (
                    <div key={idx} className="mb-5">
                      <h2 className="text-xs font-bold uppercase tracking-wider mb-2 pb-0.5 border-b" style={{ color: primaryColor, borderColor: `${primaryColor}30` }}>
                        Skills
                      </h2>
                      <div className="flex flex-col gap-2 font-sans">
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
                    <div key={idx} className="mb-5">
                      <h2 className="text-xs font-bold uppercase tracking-wider mb-2 pb-0.5 border-b" style={{ color: primaryColor, borderColor: `${primaryColor}30` }}>
                        Education
                      </h2>
                      <div className="space-y-2 font-sans">
                        {education.map((edu) => (
                          <div key={edu.id} className="text-xs flex justify-between items-baseline">
                            <div>
                              <span className="font-bold">{edu.degree}</span>
                              <span className="opacity-75"> — {edu.institution}</span>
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
                    <div key={idx} className="mb-5">
                      <h2 className="text-xs font-bold uppercase tracking-wider mb-2 pb-0.5 border-b" style={{ color: primaryColor, borderColor: `${primaryColor}30` }}>
                        {sec.title}
                      </h2>
                      <ul className="space-y-1 font-sans">
                        {sec.items.map((it, itIdx) => (
                          <li
                            key={itIdx}
                            className="text-xs leading-relaxed flex items-start gap-2 opacity-90"
                          >
                            <span className="mt-0.5" style={{ color: primaryColor }}>•</span>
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

            {/* Footer (Configurable: Hidden by default) */}
            {(meta?.showPageNumbers || meta?.footerText?.trim()) && (
              <div className="pt-4 border-t border-zinc-100 flex justify-between items-center text-[10px] opacity-50 font-sans">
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
