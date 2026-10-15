import { NextRequest } from 'next/server'
import { transcribeAudio } from '../../lib/ai'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const arrayBuffer = await req.arrayBuffer()
    if (!arrayBuffer || arrayBuffer.byteLength < 100) {
      return new Response(JSON.stringify({ error: 'Valid audio data is required' }), { status: 400 })
    }

    const wavBytes = Buffer.from(arrayBuffer)
    const text = await transcribeAudio({ wavBytes })

    return new Response(JSON.stringify({ text }), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Audio transcription failed'
    return new Response(JSON.stringify({ error: message }), { status: 500 })
  }
}
