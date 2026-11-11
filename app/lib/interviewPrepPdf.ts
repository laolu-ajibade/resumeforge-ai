import { InterviewPrepExportParams, InterviewQuestion } from '../types'

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getCategoryColor(category: InterviewQuestion['category']): { text: string; bg: string; border: string } {
  switch (category) {
    case 'technical':
      return { text: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' }
    case 'behavioral':
      return { text: '#854D0E', bg: '#FEF9C3', border: '#FDE047' }
    case 'situational':
      return { text: '#15803D', bg: '#DCFCE7', border: '#86EFAC' }
    case 'domain':
    default:
      return { text: '#6B21A8', bg: '#F3E8FF', border: '#D8B4FE' }
  }
}

function renderQuestionCard(q: InterviewQuestion, index: number): string {
  const colors = getCategoryColor(q.category)
  return `
    <div style="margin-bottom: 20px; padding: 18px 20px; background: #ffffff; border: 1px solid #E4E4E7; border-radius: 8px; page-break-inside: avoid; break-inside: avoid; box-sizing: border-box;">
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px;">
        <div style="display: flex; align-items: flex-start; gap: 10px;">
          <span style="display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; background: #F4F4F5; color: #18181B; font-size: 11px; font-weight: 700; border-radius: 4px; flex-shrink: 0;">
            ${index + 1}
          </span>
          <h3 style="margin: 0; font-size: 14px; font-weight: 700; color: #18181B; line-height: 1.4;">
            ${escapeHtml(q.question)}
          </h3>
        </div>
        <span style="display: inline-block; padding: 2px 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${colors.text}; background: ${colors.bg}; border: 1px solid ${colors.border}; border-radius: 4px; flex-shrink: 0;">
          ${escapeHtml(q.category)}
        </span>
      </div>
      <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #F4F4F5;">
        <p style="margin: 0 0 4px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #71717A;">
          What Interviewers Look For
        </p>
        <p style="margin: 0; font-size: 12px; color: #3F3F46; line-height: 1.5;">
          ${escapeHtml(q.whatTheyAreLookingFor)}
        </p>
      </div>
    </div>
  `
}

export function buildInterviewPrepDocumentHtml(params: InterviewPrepExportParams): string {
  const { questions, targetRole, companyName, candidateName } = params

  const displayRole = targetRole?.trim() || 'Target Position'
  const displayCompany = companyName?.trim() ? ` · ${escapeHtml(companyName.trim())}` : ''
  const displayCandidate = candidateName?.trim() ? escapeHtml(candidateName.trim()) : 'Candidate'
  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })

  // Chunk questions so page breaks occur cleanly:
  // Page 1 gets header + up to 3 questions. Subsequent pages get mini-header + up to 3 questions.
  const pages: InterviewQuestion[][] = []
  if (questions.length <= 3) {
    pages.push(questions)
  } else {
    pages.push(questions.slice(0, 3))
    for (let i = 3; i < questions.length; i += 3) {
      pages.push(questions.slice(i, i + 3))
    }
  }

  let overallIndex = 0

  const renderedPages = pages.map((pageQuestions, pageIdx) => {
    const isFirstPage = pageIdx === 0
    const isLastPage = pageIdx === pages.length - 1

    const headerHtml = isFirstPage
      ? `
        <div style="margin-bottom: 24px; padding-bottom: 18px; border-bottom: 2px solid #18181B;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 8px;">
            <div>
              <p style="margin: 0 0 4px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #2563EB;">
                Interview Preparation Guide
              </p>
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #18181B; line-height: 1.2;">
                ${escapeHtml(displayRole)}${displayCompany}
              </h1>
            </div>
            <div style="text-align: right;">
              <p style="margin: 0; font-size: 12px; font-weight: 600; color: #18181B;">
                ${displayCandidate}
              </p>
              <p style="margin: 2px 0 0 0; font-size: 11px; color: #71717A;">
                ${dateStr}
              </p>
            </div>
          </div>
          <p style="margin: 8px 0 0 0; font-size: 11px; color: #52525B; line-height: 1.4;">
            High-probability questions tailored to this role&apos;s technical requirements, behavioral expectations, and domain challenges.
          </p>
        </div>
      `
      : `
        <div style="margin-bottom: 20px; padding-bottom: 12px; border-bottom: 1px solid #E4E4E7; display: flex; justify-content: space-between; align-items: center;">
          <p style="margin: 0; font-size: 11px; font-weight: 600; color: #71717A;">
            ${escapeHtml(displayRole)}${displayCompany} — Interview Prep (Page ${pageIdx + 1} of ${pages.length})
          </p>
          <p style="margin: 0; font-size: 11px; color: #71717A;">
            ${displayCandidate}
          </p>
        </div>
      `

    const questionCardsHtml = pageQuestions
      .map((q) => {
        const card = renderQuestionCard(q, overallIndex)
        overallIndex++
        return card
      })
      .join('')

    // On the last page, add a clean response structure cue box
    const footerNotesHtml = isLastPage
      ? `
        <div style="margin-top: 16px; padding: 14px 16px; background: #F4F4F5; border: 1px solid #E4E4E7; border-radius: 8px; page-break-inside: avoid; break-inside: avoid;">
          <p style="margin: 0 0 4px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #18181B;">
            Structured Response Framework (STAR Method)
          </p>
          <p style="margin: 0; font-size: 11px; color: #52525B; line-height: 1.5;">
            Structure your behavioral &amp; situational answers using <strong>Situation</strong> (context), <strong>Task</strong> (your direct responsibility), <strong>Action</strong> (specific technical/leadership steps taken), and <strong>Result</strong> (quantifiable metric impact).
          </p>
        </div>
      `
      : ''

    return `
      <div class="resume-page" style="width: 816px; min-height: 1056px; padding: 44px 48px; background: #ffffff; color: #18181b; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-start;">
        ${headerHtml}
        <div style="flex: 1 1 auto;">
          ${questionCardsHtml}
          ${footerNotesHtml}
        </div>
        <div style="margin-top: auto; padding-top: 12px; border-top: 1px solid #F4F4F5; display: flex; justify-content: space-between; font-size: 10px; color: #A1A1AA;">
          <span>Generated by ResumeForge</span>
          <span>Page ${pageIdx + 1} of ${pages.length}</span>
        </div>
      </div>
    `
  })

  return renderedPages.join('')
}

