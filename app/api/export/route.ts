import { NextRequest } from 'next/server'
import puppeteer from 'puppeteer'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  let browser
  try {
    const { html } = await req.json()
    if (!html) {
      return new Response(JSON.stringify({ error: 'HTML content required' }), { status: 400 })
    }

    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=medium']
    })

    const page = await browser.newPage()

    // Wrap the resume outerHTML in a full document with Tailwind CDN to compile all utility styles
    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page {
      size: letter;
      margin: 0;
    }
    body {
      margin: 0;
      padding: 0;
      background: white;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .resume-page {
      page-break-after: always;
      break-after: page;
      min-height: 1056px;
      box-shadow: none !important;
    }
    .resume-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>`

    await page.setContent(fullHtml, { waitUntil: 'networkidle0' })

    const pdfBuffer = await page.pdf({
      format: 'Letter',
      printBackground: true,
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