import { ResumeData } from '../types'

export function Timeline({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data
  const sidebarColor = meta?.sidebarColor || '#384950'

  // Extract initials for the avatar badge (e.g. "Akinola Olawale Hammed" -> "AO")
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

  // Determine if this is a multi-page resume (more than 1 experience + education, or long summary)
  const isMultiPage = experience.length >= 2 && (education.length > 0 || mainCustomSections.length > 0)
  const page1Exp = isMultiPage && experience.length > 2 ? experience.slice(0, 2) : experience
  const page2Exp = isMultiPage && experience.length > 2 ? experience.slice(2) : []

  return (
    <div className="flex flex-col gap-8 print:gap-0">
      {/* ================= PAGE 1 ================= */}
      <div
        className="resume-page w-[816px] min-h-[1056px] bg-white flex shadow-md print:shadow-none box-border relative overflow-hidden"
        style={{ breakAfter: isMultiPage ? 'page' : 'auto' }}
      >
        {/* Left Dark Sidebar */}
        <div
          className="w-[250px] shrink-0 p-8 flex flex-col gap-6 text-white"
          style={{ backgroundColor: sidebarColor }}
        >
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

          {/* Skills */}
          {skills && skills.length > 0 && (
            <div className="mt-2">
              <h2 className="text-xs font-bold tracking-widest uppercase text-white/90 border-b border-white/20 pb-1.5 mb-3">
                Skills
              </h2>
              <div className="space-y-3">
                {skills.map((cat, i) => (
                  <div key={i}>
                    {skills.length > 1 && (
                      <div className="text-[11px] font-semibold text-white/70 uppercase tracking-wider mb-1">
                        {cat.category}
                      </div>
                    )}
                    <ul className="text-slate-200 text-[12.5px] leading-relaxed space-y-1">
                      {cat.items.map((item, j) => (
                        <li key={j} className="flex items-start">
                          <span className="text-white/40 mr-1.5">•</span>
                          <span>{item}</span>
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
            <div key={i} className="mt-1">
              <h2 className="text-xs font-bold tracking-widest uppercase text-white/90 border-b border-white/20 pb-1.5 mb-2">
                {sec.title}
              </h2>
              <ul className="text-slate-200 text-[12.5px] leading-relaxed space-y-1">
                {sec.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Right Main Column */}
        <div className="flex-1 p-8 pl-9 flex flex-col text-slate-800">
          {/* Header */}
          <div className="mb-5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-wide text-slate-900 uppercase leading-tight">
              {basics.fullName}
            </h1>
            {basics.headline && (
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mt-0.5">
                {basics.headline}
              </p>
            )}

            {/* Contact details */}
            {(basics.phone || basics.email || basics.location) && (
              <div className="flex flex-col gap-1 mt-2.5 text-xs text-slate-600 font-medium border-b border-slate-200 pb-3">
                <div className="flex flex-wrap items-center gap-4">
                  {basics.phone && (
                    <span className="flex items-center gap-1.5">
                      <span className="text-slate-400">📞</span>
                      <span>{basics.phone}</span>
                    </span>
                  )}
                  {basics.email && (
                    <span className="flex items-center gap-1.5">
                      <span className="text-slate-400">✉</span>
                      <span>{basics.email}</span>
                    </span>
                  )}
                </div>
                {basics.location && (
                  <div className="text-slate-600 text-[11px] font-medium tracking-wide uppercase mt-0.5">
                    {basics.location}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Professional Summary */}
          {basics.summary && (
            <div className="mb-6">
              <h2 className="text-xs font-bold tracking-widest uppercase text-slate-700 border-b border-slate-200 pb-1 mb-2">
                Summary
              </h2>
              <p className="text-[12.5px] text-slate-600 leading-relaxed text-justify">
                {basics.summary}
              </p>
            </div>
          )}

          {/* Experience (Timeline Style) */}
          {page1Exp.length > 0 && (
            <div>
              <h2 className="text-xs font-bold tracking-widest uppercase text-slate-700 border-b border-slate-200 pb-1 mb-4">
                Experience
              </h2>
              <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-5">
                {page1Exp.map((exp) => (
                  <div key={exp.id || `${exp.company}-${exp.position}`} className="relative group">
                    {/* Timeline Node Circle */}
                    <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />

                    <div className="flex justify-between items-baseline mb-0.5">
                      <h3 className="font-bold text-[13.5px] text-slate-900">{exp.position}</h3>
                      <span className="text-xs font-semibold text-slate-500">
                        {exp.startDate} – {exp.endDate}
                      </span>
                    </div>

                    {exp.company && (
                      <div className="text-xs font-medium text-slate-600 mb-1.5">{exp.company}</div>
                    )}

                    {exp.highlights?.length > 0 && (
                      <ul className="list-disc ml-4 space-y-1 text-slate-600 text-[12px] leading-relaxed">
                        {exp.highlights.map((h, idx) => (
                          <li key={idx}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* If NOT multi-page, show Education directly here */}
          {!isMultiPage && education.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xs font-bold tracking-widest uppercase text-slate-700 border-b border-slate-200 pb-1 mb-4">
                Education
              </h2>
              <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-4">
                {education.map((edu) => (
                  <div key={edu.id || edu.institution} className="relative">
                    <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-bold text-[13px] text-slate-900">{edu.degree}</h3>
                      <span className="text-xs font-semibold text-slate-500">{edu.endDate}</span>
                    </div>
                    <div className="text-xs text-slate-600">{edu.institution}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= PAGE 2 (If multi-page) ================= */}
      {isMultiPage && (
        <div
          className="resume-page w-[816px] min-h-[1056px] bg-white flex shadow-md print:shadow-none box-border relative overflow-hidden"
          style={{ breakAfter: 'auto' }}
        >
          {/* Continued Left Dark Sidebar for visual balance */}
          <div
            className="w-[250px] shrink-0 p-8 flex flex-col gap-6 text-white"
            style={{ backgroundColor: sidebarColor }}
          />

          {/* Right Main Column for Page 2 */}
          <div className="flex-1 p-8 pl-9 flex flex-col text-slate-800">
            {/* Experience (Continued on Page 2 if applicable) */}
            {page2Exp.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xs font-bold tracking-widest uppercase text-slate-700 border-b border-slate-200 pb-1 mb-4">
                  Experience (Continued)
                </h2>
                <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-5">
                  {page2Exp.map((exp) => (
                    <div key={exp.id || `${exp.company}-${exp.position}`} className="relative group">
                      <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />
                      <div className="flex justify-between items-baseline mb-0.5">
                        <h3 className="font-bold text-[13.5px] text-slate-900">{exp.position}</h3>
                        <span className="text-xs font-semibold text-slate-500">
                          {exp.startDate} – {exp.endDate}
                        </span>
                      </div>
                      {exp.company && (
                        <div className="text-xs font-medium text-slate-600 mb-1.5">{exp.company}</div>
                      )}
                      {exp.highlights?.length > 0 && (
                        <ul className="list-disc ml-4 space-y-1 text-slate-600 text-[12px] leading-relaxed">
                          {exp.highlights.map((h, idx) => (
                            <li key={idx}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education (Timeline Style) */}
            {education.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xs font-bold tracking-widest uppercase text-slate-700 border-b border-slate-200 pb-1 mb-4">
                  Education
                </h2>
                <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-5">
                  {education.map((edu) => (
                    <div key={edu.id || edu.institution} className="relative">
                      <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />
                      <div className="flex justify-between items-baseline mb-0.5">
                        <h3 className="font-bold text-[13.5px] text-slate-900">{edu.degree}</h3>
                        <span className="text-xs font-semibold text-slate-500">{edu.endDate}</span>
                      </div>
                      <div className="text-xs font-medium text-slate-600">{edu.institution}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Additional Sections / Other Experience */}
            {mainCustomSections.length > 0 && (
              <div className="space-y-6">
                {mainCustomSections.map((sec, i) => (
                  <div key={i}>
                    <h2 className="text-xs font-bold tracking-widest uppercase text-slate-700 border-b border-slate-200 pb-1 mb-4">
                      {sec.title}
                    </h2>
                    <div className="relative pl-5 border-l-2 border-slate-300 ml-2 space-y-4">
                      {sec.items.map((item, j) => (
                        <div key={j} className="relative">
                          <div className="absolute -left-[27px] top-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-600 shadow-sm" />
                          <div className="text-[12.5px] text-slate-700 leading-relaxed">
                            {item}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
