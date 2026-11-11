import { ResumeData } from '../types'

type PageItem =
  | { type: 'header' }
  | { type: 'summary' }
  | { type: 'skills' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOnPage: boolean }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Cupertino({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const primaryColor = meta?.primaryColor || meta?.accentColor || '#1d1d1f'
  const textColor = meta?.textColor || '#1d1d1f'

  // Dynamic Page Packing Algorithm
  const PAGE_CAPACITY = 820 // safe printable content height in px
  const pages: PageItem[][] = []
  let currentPage: PageItem[] = []
  let currentHeight = 0

  function pushItem(item: PageItem, height: number) {
    if (currentHeight + height > PAGE_CAPACITY && currentPage.length > 0) {
      pages.push(currentPage)
      currentPage = []
      currentHeight = 0
    }
    currentPage.push(item)
    currentHeight += height
  }

  // 1. Header (Name & Contact)
  pushItem({ type: 'header' }, 80)

  // 2. Summary
  if (basics.summary) {
    pushItem({ type: 'summary' }, 110)
  }

  // 3. Skills (placed prominently at top under summary for technical resumes)
  if (skills && skills.length > 0) {
    const skillsH = 35 + skills.length * 22
    pushItem({ type: 'skills' }, skillsH)
  }

  // 4. Experiences
  experience.forEach((exp) => {
    const highlightsCount = Array.isArray(exp.highlights) ? exp.highlights.length : 0
    const expH = 45 + highlightsCount * 22 + 15
    const isFirst = !currentPage.some((i) => i.type === 'experience')
    pushItem({ type: 'experience', data: exp, isFirstOnPage: isFirst }, expH)
  })

  // 5. Custom Sections that traditionally appear before/with education (e.g. Open Source, Projects)
  const openSourceSections = (customSections || []).filter(
    (s) => s.title.toLowerCase().includes('open source') || s.title.toLowerCase().includes('project')
  )
  openSourceSections.forEach((sec) => {
    const secH = 35 + sec.items.length * 22 + 10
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
    const secH = 35 + sec.items.length * 22 + 10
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
            className="resume-page w-[816px] min-h-[1056px] bg-white p-12 font-sans text-sm box-border shadow-md print:shadow-none relative"
            style={{ breakAfter: isLastPage ? 'auto' : 'page', color: textColor }}
          >
            {pageItems.map((item, itemIdx) => {
              if (item.type === 'header') {
                return (
                  <header key={itemIdx} className="mb-5 flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight" style={{ color: primaryColor }}>{basics.fullName}</h1>
                      <p className="opacity-70 mt-1.5 text-xs font-medium flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        {[basics.headline, basics.email, basics.phone, basics.location]
                          .filter(Boolean)
                          .map((val, idx) => (
                            <span key={idx} className="flex items-center">
                              {idx > 0 && <span className="mr-1.5">•</span>}
                              <span>{val}</span>
                            </span>
                          ))}
                        {basics.website && (
                          <span className="flex items-center">
                            {(basics.headline || basics.email || basics.phone || basics.location) && (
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
                      </p>
                    </div>
                    {basics.photoUrl && (
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName}
                        className="w-16 h-16 rounded-full object-cover border border-zinc-200 shadow-sm shrink-0"
                      />
                    )}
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
                const showSectionHeader = item.isFirstOnPage

                return (
                  <section key={itemIdx} className={showSectionHeader ? 'mb-4 border-t border-zinc-200 pt-3.5' : 'mb-4'}>
                    {showSectionHeader && (
                      <h2 className="text-xs font-semibold tracking-wider uppercase opacity-60 mb-3">
                        Experience {pages.length > 1 && pageIdx > 0 ? '(Continued)' : ''}
                      </h2>
                    )}
                    <div>
                      <div className="flex justify-between font-semibold">
                        <span>
                          {exp.position} • {exp.company}
                        </span>
                        <span className="text-xs font-normal opacity-70">
                          {exp.startDate} — {exp.endDate}
                        </span>
                      </div>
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
        )
      })}
    </div>
  )
}