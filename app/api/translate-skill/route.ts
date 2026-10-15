import { NextRequest } from 'next/server'
import { translateInformalSkill } from '../../lib/ai'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { text } = body as { text?: string }

    if (!text || typeof text !== 'string' || !text.trim()) {
      return new Response(JSON.stringify({ error: 'Text content is required for skill translation.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const result = await translateInformalSkill({
      text: text.trim()
    })

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || 'Skill translation request failed.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
