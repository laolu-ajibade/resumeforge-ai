import { NextRequest } from 'next/server'
import { createSafeAiErrorResponse, generateResumeUpdate } from '../../lib/ai'

export const dynamic = 'force-dynamic'

const DATE_EDIT_INTENT_REGEX =
  /\b(change|edit|update|modify|replace|set|fix|correct|adjust|shift|extend|shorten|remove|delete|clear)\b[^.\n]{0,60}\b(dates?|start\s*date|end\s*date|timeline|employment\s*dates?|graduation\s*dates?|tenure|duration)\b|\b(start\s*date|end\s*date|employment\s*dates?|graduation\s*dates?)\b[^.\n]{0,40}\b(to|from|into)\b/i

export async function POST(req: NextRequest) {
  try {
    const { data, message } = await req.json()
    if (!message) {
      return new Response(JSON.stringify({ error: 'Instruction is required' }), { status: 400 })
    }

    if (DATE_EDIT_INTENT_REGEX.test(String(message))) {
      return new Response(
        JSON.stringify({
          error: 'Experience and education dates can only be edited manually.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const updated = await generateResumeUpdate({ data, message })
    return new Response(JSON.stringify(updated), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: unknown) {
    return createSafeAiErrorResponse('Chat API', err)
  }
}