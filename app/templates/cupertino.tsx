import { ResumeData, TEMPLATE_PAGE_CAPACITY } from '../types'

type PageItem =
  | { type: 'header' }
  | { type: 'summary' }
  | { type: 'skills' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOverall: boolean; isContinuation?: boolean }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Cupertino({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#1d1d1f'
  const textColor = meta?.textColor || '#1d1d1f'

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

  // 1. Header (Name & Contact)
  pushItem({ type: 'header' }, basics.headline ? 100 : 85)

  // 2. Summary
  if (basics.summary) {
    const sumH = Math.min(180, 28 + Math.ceil(basics.summary.length / 95) * 18 + 8)
    pushItem({ type: 'summary' }, sumH)
  }

  // 3. Skills (placed prominently at top under summary for technical resumes)
  if (skills && skills.length > 0) {
    const skillsH = 24 + skills.reduce((acc, s) => acc + (s.items.join(', ').length > 95 ? 36 : 18), 0) + 8
    pushItem({ type: 'skills' }, skillsH)
  }

  // 4. Experiences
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

  // 5. Custom Sections that traditionally appear before/with education (e.g. Open Source, Projects)
  const openSourceSections = (customSections || []).filter(
    (s) => s.title.toLowerCase().includes('open source') || s.title.toLowerCase().includes('project')
  )
  openSourceSections.forEach((sec) => {
    const itemsH = sec.items.reduce((sum, it) => sum + getBulletHeight(it), 0)
    const secH = 35 + itemsH + 10
    pushItem({ type: 'customSection', data: sec }, secH)
  })

  // 6. Education
  if (education && education.length > 0) {
    const eduH = 40 + education.length * 36
    pushItem({ type: 'education' }, eduH)
  }

  // 7. Remaining Custom Sections (e.g. Certifications, Awards, Languages, References)
  const remainingSections = (customSections || []).filter((s) => !openSourceSections.includes(s))
  remainingSections.forEach((sec) => {
    const itemsH = sec.items.reduce((sum, it) => sum + getBulletHeight(it), 0)
    const secH = 35 + itemsH + 10
    pushItem({ type: 'customSection', data: sec }, secH)
  })

  if (currentPage.length > 0) {
    pages.push(currentPage)
  }

  return (
    <div className="flex flex-col gap-8 print:gap-0">
      {pages.map((pageItems, pageIdx) => {
        const isLastPage = pageIdx === pages.length - 1

        return (
          <div
            key={pageIdx}
            className="resume-page w-[816px] min-h-[1056px] bg-white p-12 font-sans text-sm box-border shadow-md print:shadow-none relative flex flex-col justify-between"
            style={{ breakAfter: isLastPage ? 'auto' : 'page', color: textColor }}
          >
            <div className="flex flex-col">
              {pageItems.map((item, itemIdx) => {
              if (item.type === 'header') {
                return (
                  <header key={itemIdx} className="mb-5 flex flex-col items-center text-center gap-3">
                    {basics.photoUrl && (
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName}
                        className="w-16 h-16 rounded-full object-cover border border-zinc-200 shadow-sm shrink-0"
                      />
                    )}
                    <div className="min-w-0 w-full">
                      <h1 className="text-3xl font-bold tracking-tight" style={{ color: primaryColor }}>{basics.fullName}</h1>
                      {basics.headline && (
                        <p className="opacity-80 mt-1 text-[13px] font-medium leading-snug">
                          {basics.headline}
                        </p>
                      )}
                      <div className="opacity-70 mt-1.5 text-xs font-medium flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                        {[basics.email, basics.phone, basics.location]
                          .filter(Boolean)
                          .map((val, idx) => (
                            <span key={idx} className="flex items-center">
                              {idx > 0 && <span className="mr-1.5">•</span>}
                              <span>{val}</span>
                            </span>
                          ))}
                        {basics.website && (
                          <span className="flex items-center">
                            {(basics.email || basics.phone || basics.location) && (
                              <span className="mr-1.5">•</span>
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
                      </div>
                    </div>
                  </header>
                )
              }

              if (item.type === 'summary') {
                return (
                  <section key={itemIdx} className="mb-5 border-t border-zinc-200 pt-3.5">
                    <h2 className="text-xs font-semibold tracking-wider uppercase opacity-60 mb-2">
                      Summary
                    </h2>
                    <p className="opacity-90 leading-relaxed text-[13px] text-justify">{basics.summary}</p>
                  </section>
                )
              }

              if (item.type === 'skills') {
                return (
                  <section key={itemIdx} className="mb-5 border-t border-zinc-200 pt-3.5">
                    <h2 className="text-xs font-semibold tracking-wider uppercase opacity-60 mb-2">
                      Skills
                    </h2>
                    <div className="opacity-90 text-[13px] space-y-1">
                      {skills.map((s, idx) => (
                        <p key={idx}>
                          <b className="font-semibold">{s.category}:</b> {s.items.join(', ')}
                        </p>
                      ))}
                    </div>
                  </section>
                )
              }

              if (item.type === 'experience') {
                const exp = item.data
                const showSectionHeader = !item.isContinuation && item.isFirstOverall

                return (
                  <section key={itemIdx} className={showSectionHeader ? 'mb-4 border-t border-zinc-200 pt-3.5' : 'mb-4'}>
                    {showSectionHeader && (
                      <h2 className="text-xs font-semibold tracking-wider uppercase opacity-60 mb-3">
                        Experience
                      </h2>
                    )}
                    <div>
                      {!item.isContinuation && (
                        <div className="flex justify-between font-semibold">
                          <span>
                            {exp.position} • {exp.company}
                          </span>
                          <span className="text-xs font-normal opacity-70">
                            {exp.startDate} — {exp.endDate}
                          </span>
                        </div>
                      )}
                      {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                        <ul className="list-disc ml-4 mt-1 opacity-90 text-[13px] space-y-1">
                          {exp.highlights.map((h, hIdx) => (
                            <li key={hIdx}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                )
              }

              if (item.type === 'education') {
                return (
                  <section key={itemIdx} className="mb-5 border-t border-zinc-200 pt-3.5">
                    <h2 className="text-xs font-semibold tracking-wider uppercase opacity-60 mb-3">
                      Education
                    </h2>
                    <div className="space-y-3">
                      {education.map((ed) => (
                        <div key={ed.id || ed.institution} className="flex justify-between">
                          <span>
                            <b>{ed.institution}</b>
                            {ed.degree ? `, ${ed.degree}` : ''}
                          </span>
                          <span className="text-xs opacity-70">{ed.endDate}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )
              }

              if (item.type === 'customSection') {
                const sec = item.data
                return (
                  <section key={itemIdx} className="mb-5 border-t border-zinc-200 pt-3.5">
                    <h2 className="text-xs font-semibold tracking-wider uppercase opacity-60 mb-2">
                      {sec.title}
                    </h2>
                    <ul className="opacity-90 text-[13px] space-y-1">
                      {sec.items.map((it, idx) => (
                        <li key={idx} className="flex items-start">
                          <span className="opacity-60 mr-1.5">•</span>
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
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