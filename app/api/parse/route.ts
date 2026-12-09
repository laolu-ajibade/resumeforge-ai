import { NextRequest } from 'next/server'
import { createSafeAiErrorResponse, parseResumeDocument } from '../../lib/ai'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || ''

    // If client sent raw JSON text
    if (contentType.includes('application/json')) {
      const { text } = await req.json()
      if (!text || typeof text !== 'string') {
        return new Response(JSON.stringify({ error: 'Text content required' }), { status: 400 })
      }

      const parsed = await parseResumeDocument({
        textSnippet: text.trim()
      })

      return new Response(JSON.stringify(parsed), {
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Otherwise, handle multipart form data file upload
    const form = await req.formData()
    const file = form.get('file') as File | null
    if (!file) {
      return new Response(JSON.stringify({ error: 'No file provided' }), { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const fileName = (file.name || '').toLowerCase()
    const fileType = (file.type || '').toLowerCase()

    const isPdf = fileType === 'application/pdf' || fileName.endsWith('.pdf')
    const isImage = fileType.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(fileName)
    const isDocx = fileName.endsWith('.docx') || fileType.includes('wordprocessingml')

    let imageMime = 'image/png'
    if (isImage) {
      if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileType.includes('jpeg')) {
        imageMime = 'image/jpeg'
      } else if (fileName.endsWith('.webp') || fileType.includes('webp')) {
        imageMime = 'image/webp'
      }
    }

    let textSnippet = ''
    if (!isPdf && !isImage && !isDocx) {
      textSnippet = buffer.toString('utf-8').slice(0, 30000)
    }

    const parsed = await parseResumeDocument({
      bytes: buffer,
      isPdf,
      isImage,
      imageMime,
      isDocx,
      textSnippet
    })

    return new Response(JSON.stringify(parsed), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('Could not extract readable resume text')) {
      return new Response(JSON.stringify({ error: msg }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }
    return createSafeAiErrorResponse('Parse API', err)
  }
}