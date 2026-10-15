import { NextRequest } from 'next/server'
import { reviewPersonaBullet } from '../../lib/ai'
import { ReviewPersona } from '../../types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { bullet, persona } = body as { bullet?: string; persona?: ReviewPersona }

    if (!bullet || typeof bullet !== 'string' || !bullet.trim()) {
      return new Response(JSON.stringify({ error: 'A bullet point string is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const selectedPersona: ReviewPersona = persona === 'boast' ? 'boast' : 'roast'
    const result = await reviewPersonaBullet({
      bullet: bullet.trim(),
      persona: selectedPersona
    })

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || 'Persona review request failed.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
