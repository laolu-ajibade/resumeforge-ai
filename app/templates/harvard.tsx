import { ResumeData } from '../types'

type PageItem =
  | { type: 'header' }
  | { type: 'summary' }
  | { type: 'skills' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOnPage: boolean; isContinuation?: boolean }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Harvard({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#000000'
  const textColor = meta?.textColor || '#000000'

  // Dynamic Page Packing Algorithm
  const PAGE_CAPACITY = 860
  const pages: PageItem[][] = []
  let currentPage: PageItem[] = []
  let currentHeight = 0

  function getBulletHeight(text: string) {
    const len = (text || '').trim().length
    if (len === 0) return 18
    const lines = Math.max(1, Math.ceil(len / 95))
    return lines * 18 + 2
  }

  function pushItem(item: PageItem, height: number) {
    if (currentHeight + height > PAGE_CAPACITY && currentPage.length > 0) {
      pages.push(currentPage)
      currentPage = []
      currentHeight = 0
    }
    currentPage.push(item)
    currentHeight += height
  }

  // 1. Header (Centered Name & Contact)
  pushItem({ type: 'header' }, 75)

  // 2. Summary
  if (basics.summary) {
    const sumH = Math.min(180, 28 + Math.ceil(basics.summary.length / 100) * 18 + 8)
    pushItem({ type: 'summary' }, sumH)
  }

  // 3. Skills & Interests
  if (skills && skills.length > 0) {
    const skillsH = 24 + skills.reduce((acc, s) => acc + (s.items.join(', ').length > 95 ? 36 : 18), 0) + 8
    pushItem({ type: 'skills' }, skillsH)
  }

  // 4. Experiences
  experience.forEach((exp) => {
    const highlightsH = Array.isArray(exp.highlights)
      ? exp.highlights.reduce((sum, h) => sum + getBulletHeight(h), 0)
      : 0
    const isFirst = !currentPage.some((i) => i.type === 'experience')
    const headerOffset = isFirst ? 28 : 0
    const expH = headerOffset + 35 + highlightsH + 10
    if (currentHeight + expH > PAGE_CAPACITY && currentPage.length > 0) {
      const available = PAGE_CAPACITY - currentHeight
      let splitIdx = 0
      let runningH = headerOffset + 35 + 8
      if (available >= 70 && Array.isArray(exp.highlights) && exp.highlights.length >= 2) {
        for (let i = 0; i < exp.highlights.length; i++) {
          const bH = getBulletHeight(exp.highlights[i])
          if (runningH + bH <= available) {
            runningH += bH
            splitIdx = i + 1
          } else {
            break
          }
        }
      }

      if (splitIdx === exp.highlights.length) {
        currentPage.push({
          type: 'experience',
          data: exp,
          isFirstOnPage: isFirst
        })
        currentHeight += runningH
        return
      }

      if (splitIdx >= 1 && (exp.highlights.length - splitIdx) >= 1) {
        currentPage.push({
          type: 'experience',
          data: { ...exp, highlights: exp.highlights.slice(0, splitIdx) },
          isFirstOnPage: isFirst
        })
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
          isFirstOnPage: false,
          isContinuation: true
        })
        currentHeight += remH
        return
      }
    }
    pushItem({ type: 'experience', data: exp, isFirstOnPage: isFirst }, expH)
  })

  // 5. Custom Sections (e.g. Open Source, Projects)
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
    const eduH = 40 + education.length * 35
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
            className="resume-page w-[816px] min-h-[1056px] bg-white p-12 font-serif text-[13px] leading-normal box-border shadow-md print:shadow-none relative flex flex-col justify-between"
            style={{ breakAfter: isLastPage ? 'auto' : 'page', color: textColor }}
          >
            <div>
              {pageItems.map((item, itemIdx) => {
              if (item.type === 'header') {
                return (
                  <header key={itemIdx} className="text-center pb-3 mb-4 border-b" style={{ borderColor: primaryColor }}>
                    {basics.photoUrl && (
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName}
                        className="w-16 h-16 rounded-full object-cover border mx-auto mb-2.5 shadow-xs shrink-0"
                        style={{ borderColor: primaryColor }}
                      />
                    )}
                    <h1 className="text-2xl font-bold uppercase tracking-wider" style={{ color: primaryColor }}>{basics.fullName}</h1>
                    {basics.headline && <p className="italic text-sm mt-0.5 opacity-80">{basics.headline}</p>}
                    <p className="text-xs mt-1 flex flex-wrap justify-center items-center gap-x-1.5 gap-y-0.5">
                      {[basics.email, basics.phone, basics.location]
                        .filter(Boolean)
                        .map((val, idx) => (
                          <span key={idx} className="flex items-center">
                            {idx > 0 && <span className="mr-1.5">|</span>}
                            <span>{val}</span>
                          </span>
                        ))}
                      {basics.website && (
                        <span className="flex items-center">
                          {(basics.email || basics.phone || basics.location) && (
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
                  </header>
                )
              }

              if (item.type === 'summary') {
                return (
                  <section key={itemIdx} className="mb-4">
                    <h2 className="text-xs font-bold uppercase border-b pb-0.5 mb-1.5 tracking-wider" style={{ borderColor: `${primaryColor}60` }}>
                      Professional Summary
                    </h2>
                    <p className="text-justify leading-relaxed opacity-90">{basics.summary}</p>
                  </section>
                )
              }

              if (item.type === 'skills') {
                return (
                  <section key={itemIdx} className="mb-4">
                    <h2 className="text-xs font-bold uppercase border-b pb-0.5 mb-1.5 tracking-wider" style={{ borderColor: `${primaryColor}60` }}>
                      Skills & Expertise
                    </h2>
                    <div className="space-y-0.5 opacity-90">
                      {skills.map((s, idx) => (
                        <div key={idx}>
                          <b>{s.category}:</b> {s.items.join(', ')}
                        </div>
                      ))}
                    </div>
                  </section>
                )
              }

              if (item.type === 'experience') {
                const exp = item.data
                const showSectionHeader = !item.isContinuation && item.isFirstOnPage

                return (
                  <section key={itemIdx} className={showSectionHeader ? 'mb-4 mt-2' : 'mb-3'}>
                    {showSectionHeader && (
                      <h2 className="text-xs font-bold uppercase border-b pb-0.5 mb-2 tracking-wider" style={{ borderColor: `${primaryColor}60` }}>
                        Experience
                      </h2>
                    )}
                    <div>
                      {!item.isContinuation && (
                        <>
                          <div className="flex justify-between font-bold">
                            <span>{exp.company}</span>
                            <span className="font-normal text-xs opacity-75">
                              {exp.startDate} — {exp.endDate}
                            </span>
                          </div>
                          <div className="italic text-xs opacity-80">{exp.position}</div>
                        </>
                      )}
                      {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                        <ul className="list-disc ml-5 mt-1 space-y-0.5 opacity-90">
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
                  <section key={itemIdx} className="mb-4 mt-2">
                    <h2 className="text-xs font-bold uppercase border-b pb-0.5 mb-2 tracking-wider" style={{ borderColor: `${primaryColor}60` }}>
                      Education
                    </h2>
                    <div className="space-y-2 opacity-90">
                      {education.map((ed) => (
                        <div key={ed.id || ed.institution} className="flex justify-between">
                          <div>
                            <b>{ed.institution}</b>
                            {ed.degree ? ` — ${ed.degree}` : ''}
                          </div>
                          <div className="text-xs opacity-75">{ed.endDate}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                )
              }

              if (item.type === 'customSection') {
                const sec = item.data
                return (
                  <section key={itemIdx} className="mb-4 mt-2">
                    <h2 className="text-xs font-bold uppercase border-b pb-0.5 mb-1.5 tracking-wider" style={{ borderColor: `${primaryColor}60` }}>
                      {sec.title}
                    </h2>
                    <ul className="list-disc ml-5 space-y-0.5 opacity-90">
                      {sec.items.map((it, idx) => (
                        <li key={idx}>{it}</li>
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
              <div className="pt-4 border-t border-zinc-200 flex justify-between items-center text-[10px] opacity-50 font-sans">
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