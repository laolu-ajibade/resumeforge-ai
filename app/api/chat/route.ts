import { NextRequest } from 'next/server'
import { generateResumeUpdate } from '../../lib/ai'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { data, message } = await req.json()
    if (!message) {
      return new Response(JSON.stringify({ error: 'Instruction is required' }), { status: 400 })
    }

    const updated = await generateResumeUpdate({ data, message })
    return new Response(JSON.stringify(updated), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Chat failed' }), { status: 500 })
  }
}