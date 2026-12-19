import { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function buildResumeForgeKeywords(meta: unknown): string {
  if (!meta || typeof meta !== 'object') return ''
  const m = meta as Record<string, unknown>
  const templateId = typeof m.templateId === 'string' ? m.templateId.trim() : ''
  if (!templateId) return ''

  const parts = [`template=${templateId}`]
  const colorMap: Array<[string, unknown]> = [
    ['primary', m.primaryColor],
    ['text', m.textColor],
    ['sidebar', m.sidebarColor],
    ['accent', m.accentColor],
  ]
  for (const [key, val] of colorMap) {
    if (typeof val === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
      parts.push(`${key}=${val.trim()}`)
    }
  }
  return `resumeforge:v1:${parts.join(';')}`
}

export async function POST(req: NextRequest) {
  let browser
  try {
    const { html, meta } = await req.json()
    if (!html) {
      return new Response(JSON.stringify({ error: 'HTML content required' }), { status: 400 })
    }
    const keywordsTag = buildResumeForgeKeywords(meta)

    const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)

    if (isProduction) {
      try {
        // Attempt to launch via @sparticuz/chromium + puppeteer-core on serverless
        // @ts-ignore - dynamically imported for serverless environment
        const chromiumModule = await import('@sparticuz/chromium')
        const chromium: any = chromiumModule.default || chromiumModule
        // @ts-ignore - dynamically imported
        const puppeteerCoreModule = await import('puppeteer-core')
        const puppeteerCore: any = puppeteerCoreModule.default || puppeteerCoreModule

        const execPath = typeof chromium.executablePath === 'function'
          ? await chromium.executablePath()
          : undefined

        browser = await puppeteerCore.launch({
          args: chromium.args ? [...chromium.args] : ['--no-sandbox', '--disable-setuid-sandbox'],
          defaultViewport: chromium.defaultViewport || { width: 1280, height: 800 },
          executablePath: execPath,
          headless: true,
        })
      } catch (prodErr: any) {
        console.warn('Serverless chromium launch failed, attempting standard puppeteer fallback:', prodErr.message)
        try {
          // @ts-ignore
          const puppeteerModule = await import('puppeteer')
          const puppeteer = puppeteerModule.default || puppeteerModule
          browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=medium']
          })
        } catch (fallbackErr: any) {
          return new Response(
            JSON.stringify({
              error: 'Serverless Chrome is not installed on this cloud host.',
              code: 'CHROME_NOT_FOUND',
              details: prodErr.message || fallbackErr.message
            }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          )
        }
      }
    } else {
      // Local development environment
      // @ts-ignore
      const puppeteerModule = await import('puppeteer')
      const puppeteer = puppeteerModule.default || puppeteerModule
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=medium']
      })
    }

    const page = await browser.newPage()

    // Wrap the resume outerHTML in a full document with Tailwind CDN to compile all utility styles
    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  ${keywordsTag ? `<title>${keywordsTag.replace(/[<"]/g, '')}</title>\n  <meta name="keywords" content="${keywordsTag.replace(/"/g, '')}">` : ''}
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page {
      size: 8.5in 11in;
      margin: 0;
    }
    *, *::before, *::after {
      box-sizing: border-box !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: white !important;
      width: 8.5in !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    /* Prevent flex gap and flex fragmentation bugs in Chromium */
    #resume, #resume > div {
      display: block !important;
      gap: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 8.5in !important;
    }
    .resume-page {
      width: 8.5in !important;
      height: 11in !important;
      max-height: 11in !important;
      min-height: 11in !important;
      box-sizing: border-box !important;
      page-break-before: auto !important;
      page-break-after: always !important;
      break-after: page !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      margin: 0 !important;
      overflow: hidden !important;
      box-shadow: none !important;
      position: relative !important;
    }
    .resume-page:last-child {
      page-break-after: avoid !important;
      break-after: avoid !important;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>`

    await page.setViewport({ width: 816, height: 1056, deviceScaleFactor: 2 })
    await page.setContent(fullHtml, { waitUntil: 'networkidle0' })
    await page.emulateMediaType('print')
    await page.evaluateHandle('document.fonts.ready')

    const pdfBuffer = await page.pdf({
      format: 'Letter',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 }
    })

    return new Response(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename=resume.pdf'
      }
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Export failed' }), { status: 500 })
  } finally {
    if (browser) {
      await browser.close()
    }
  }
}