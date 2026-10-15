export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <title>ResumeForge AI</title>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:ital,wght@0,300..800;1,300..800&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              tailwind = window.tailwind || {};
              tailwind.config = {
                theme: {
                  extend: {
                    colors: {
                      amberGlow: {
                        surface: '#fdf8f6',
                        surfaceDim: '#ded9d7',
                        surfaceLowest: '#ffffff',
                        surfaceLow: '#f8f3f0',
                        surfaceContainer: '#f2edeb',
                        surfaceHigh: '#ece7e5',
                        surfaceHighest: '#e6e1df',
                        onSurface: '#1d1b1a',
                        onSurfaceVariant: '#584237',
                        outline: '#8c7164',
                        outlineVariant: '#e0c0b1',
                        primary: '#9d4300',
                        primaryContainer: '#FBB85A',
                        secondary: '#E58210',
                        solarStart: '#FBB85A',
                        solarMid: '#F89C30',
                        solarEnd: '#E58210',
                      }
                    },
                    fontFamily: {
                      display: ['"Space Grotesk"', 'sans-serif'],
                      body: ['"Hanken Grotesk"', 'sans-serif']
                    }
                  }
                }
              };
            `
          }}
        />
        <script src="https://cdn.tailwindcss.com"></script>
        <style
          dangerouslySetInnerHTML={{
            __html: `
              /* Hide scrollbar for Chrome, Safari, Blink and WebKit across all elements */
              *::-webkit-scrollbar,
              ::-webkit-scrollbar,
              html::-webkit-scrollbar,
              body::-webkit-scrollbar,
              div::-webkit-scrollbar,
              .no-scrollbar::-webkit-scrollbar {
                display: none !important;
                width: 0 !important;
                height: 0 !important;
                -webkit-appearance: none !important;
                background: transparent !important;
              }
              /* Hide scrollbar for Firefox, IE and Edge */
              *,
              *::before,
              *::after,
              .no-scrollbar {
                -ms-overflow-style: none !important;
                scrollbar-width: none !important;
              }

              /* Print Media Styles for clean paper output */
              @media print {
                @page {
                  size: letter;
                  margin: 0;
                }
                body {
                  overflow: visible !important;
                  background: white !important;
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                }
                header,
                nav,
                button,
                .no-print {
                  display: none !important;
                }
                .fixed,
                #preview-modal-viewport,
                #preview-pane {
                  position: static !important;
                  background: transparent !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  overflow: visible !important;
                }
                .resume-page {
                  page-break-after: always;
                  break-after: page;
                  box-shadow: none !important;
                  margin: 0 auto !important;
                  transform: none !important;
                }
                .resume-page:last-child {
                  page-break-after: auto;
                  break-after: auto;
                }
              }

              body {
                font-family: 'Hanken Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
                background-color: #fdf8f6;
                color: #1d1b1a;
              }
              .font-display {
                font-family: 'Space Grotesk', sans-serif;
              }
              .font-body {
                font-family: 'Hanken Grotesk', sans-serif;
              }
            `
          }}
        />
      </head>
      <body className="m-0 bg-[#fdf8f6] text-[#1d1b1a] overflow-hidden font-body">{children}</body>
    </html>
  )
}