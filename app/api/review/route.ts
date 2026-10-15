import { NextRequest } from 'next/server'
import { reviewResumeDocument } from '../../lib/ai'
import { ResumeData } from '../../types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { data } = (await req.json()) as { data: ResumeData }
    if (!data || !data.basics) {
      return new Response(JSON.stringify({ error: 'Valid resume data is required' }), { status: 400 })
    }

    const review = await reviewResumeDocument({ data })

    return new Response(JSON.stringify(review), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Resume review failed' }), { status: 500 })
  }
}
