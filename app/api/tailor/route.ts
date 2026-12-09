import { NextRequest } from 'next/server'
import { createSafeAiErrorResponse, tailorResumeToJobDescription } from '../../lib/ai'
import { JobTailorRequest } from '../../types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { resume, jobDescription, targetRole, companyName, fitScore } = body as JobTailorRequest

    if (!resume || typeof resume !== 'object' || !resume.basics) {
      return new Response(JSON.stringify({ error: 'Valid candidate resume data is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length < 30) {
      return new Response(
        JSON.stringify({
          error: 'Please paste a complete job description (at least 30 characters) to tailor against.'
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      )
    }

    const result = await tailorResumeToJobDescription({
      resume,
      jobDescription: jobDescription.trim(),
      targetRole: typeof targetRole === 'string' && targetRole.trim() ? targetRole.trim() : undefined,
      companyName: typeof companyName === 'string' && companyName.trim() ? companyName.trim() : undefined,
      fitScore: typeof fitScore === 'number' && Number.isFinite(fitScore) ? fitScore : undefined
    })

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: unknown) {
    return createSafeAiErrorResponse('Tailor API', err)
  }
}
