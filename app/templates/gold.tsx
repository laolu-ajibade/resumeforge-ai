import { ResumeData } from '../types'

type PageItem =
  | { type: 'header' }
  | { type: 'summary' }
  | { type: 'experience'; data: ResumeData['experience'][0]; isFirstOnPage: boolean }
  | { type: 'skills' }
  | { type: 'education' }
  | { type: 'customSection'; data: NonNullable<ResumeData['customSections']>[0] }

export function Gold({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections } = data

  const PAGE_CAPACITY = 820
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

  // 1. Header
  pushItem({ type: 'header' }, 85)

  // 2. Summary
  if (basics.summary) {
    pushItem({ type: 'summary' }, 110)
  }

  // 3. Experience
  experience.forEach((exp) => {
    const expH = 45 + (exp.highlights?.length || 0) * 22 + 15
    const isFirst = !currentPage.some((i) => i.type === 'experience')
    pushItem({ type: 'experience', data: exp, isFirstOnPage: isFirst }, expH)
  })

  // 4. Skills
  if (skills && skills.length > 0) {
    const skillsH = 35 + Math.ceil(skills.length / 2) * 36
    pushItem({ type: 'skills' }, skillsH)
  }

  // 5. Education
  if (education && education.length > 0) {
    const eduH = 40 + education.length * 36
    pushItem({ type: 'education' }, eduH)
  }

  // 6. Custom Sections
  ;(customSections || []).forEach((sec) => {
    const secH = 35 + sec.items.length * 22 + 10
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
            className="resume-page w-[816px] min-h-[1056px] bg-white p-12 text-zinc-900 box-border shadow-md print:shadow-none relative flex flex-col justify-between"
            style={{ breakAfter: isLastPage ? 'auto' : 'page' }}
          >
            <div>
              {pageItems.map((item, idx) => {
                if (item.type === 'header') {
                  return (
                    <div key={idx} className="text-center mb-6">
                      {basics.photoUrl && (
                        <img
                          src={basics.photoUrl}
                          alt={basics.fullName}
                          className="w-16 h-16 rounded-full object-cover border-2 border-[#b45309] mx-auto mb-2 shadow-xs shrink-0"
                        />
                      )}
                      <h1 className="text-3xl font-medium tracking-wide text-[#b45309] uppercase">
                        {basics.fullName}
                      </h1>
                      <div className="w-full border-t border-[#b45309] my-2" />
                      <p className="text-xs text-zinc-600 font-sans tracking-wide">
                        {[basics.location, basics.phone, basics.email].filter(Boolean).join('  •  ')}
                      </p>
                      {basics.headline && (
                        <p className="text-xs font-semibold text-zinc-800 uppercase tracking-wider mt-1 font-sans">
                          {basics.headline}
                        </p>
                      )}
                    </div>
                  )
                }

                if (item.type === 'summary') {
                  return (
                    <div key={idx} className="mb-5">
                      <h2 className="text-xs font-bold text-[#b45309] uppercase tracking-wider mb-1.5 pb-0.5 border-b border-[#fde68a]">
                        Professional Summary
                      </h2>
                      <p className="text-xs text-zinc-700 leading-relaxed font-sans text-justify">
                        {basics.summary}
                      </p>
                    </div>
                  )
                }

                if (item.type === 'experience') {
                  const exp = item.data
                  return (
                    <div key={idx} className="mb-4">
                      {item.isFirstOnPage && (
                        <h2 className="text-xs font-bold text-[#b45309] uppercase tracking-wider mb-2 pb-0.5 border-b border-[#fde68a]">
                          Work History
                        </h2>
                      )}
                      <div className="flex justify-between items-baseline">
                        <h3 className="text-xs font-bold text-zinc-900">{exp.position}</h3>
                        <span className="text-[11px] text-zinc-500 font-sans whitespace-nowrap">
                          {exp.startDate} – {exp.endDate}
                        </span>
                      </div>
                      <div className="text-xs italic text-[#b45309] mb-1 font-medium">{exp.company}</div>
                      {exp.highlights && exp.highlights.length > 0 && (
                        <ul className="space-y-1 font-sans">
                          {exp.highlights.map((h, hIdx) => (
                            <li
                              key={hIdx}
                              className="text-xs text-zinc-700 leading-relaxed flex items-start gap-2"
                            >
                              <span className="text-[#b45309] mt-0.5">•</span>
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
                      <h2 className="text-xs font-bold text-[#b45309] uppercase tracking-wider mb-2 pb-0.5 border-b border-[#fde68a]">
                        Skills
                      </h2>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2 font-sans">
                        {skills.map((sk, sIdx) => (
                          <div key={sIdx} className="text-xs text-zinc-700">
                            <span className="font-semibold text-zinc-900">{sk.category}: </span>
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
                      <h2 className="text-xs font-bold text-[#b45309] uppercase tracking-wider mb-2 pb-0.5 border-b border-[#fde68a]">
                        Education
                      </h2>
                      <div className="space-y-2 font-sans">
                        {education.map((edu) => (
                          <div key={edu.id} className="text-xs flex justify-between items-baseline">
                            <div>
                              <span className="font-bold text-zinc-900">{edu.degree}</span>
                              <span className="text-zinc-600"> — {edu.institution}</span>
                            </div>
                            <span className="text-[11px] text-zinc-400">{edu.endDate}</span>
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
                      <h2 className="text-xs font-bold text-[#b45309] uppercase tracking-wider mb-2 pb-0.5 border-b border-[#fde68a]">
                        {sec.title}
                      </h2>
                      <ul className="space-y-1 font-sans">
                        {sec.items.map((it, itIdx) => (
                          <li
                            key={itIdx}
                            className="text-xs text-zinc-700 leading-relaxed flex items-start gap-2"
                          >
                            <span className="text-[#b45309] mt-0.5">•</span>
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

            {/* Footer */}
            <div className="pt-4 border-t border-zinc-100 flex justify-between items-center text-[10px] text-zinc-400 font-sans">
              <span>{basics.email}</span>
              <span>Page {pageIdx + 1} of {pages.length}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
