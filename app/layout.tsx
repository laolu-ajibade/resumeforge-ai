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
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300..800;1,300..800&display=swap"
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
                      lumina: {
                        primary: '#2855D9',
                        'primary-hover': '#2148BC',
                        'primary-pressed': '#1B3D9F',
                        'primary-subtle': '#E8EEFF',
                        'primary-border': '#B9C9FF',
                        'primary-text': '#2448B8',
                        secondary: '#0D9488',
                        'secondary-hover': '#0F766E',
                        'secondary-pressed': '#115E59',
                        'secondary-subtle': '#DDF5F1',
                        'secondary-border': '#99E0D6',
                        surface: '#F5F8FC',
                        'surface-dim': '#DCE5F0',
                        'surface-bright': '#FFFFFF',
                        'surface-lowest': '#FFFFFF',
                        'surface-low': '#F0F4F9',
                        'surface-container': '#E8EEF6',
                        'surface-high': '#DFE7F1',
                        'surface-highest': '#D5E0ED',
                        'surface-card': '#FFFFFF',
                        'on-surface': '#152747',
                        'on-surface-variant': '#526176',
                        'on-background': '#152747',
                        'inverse-surface': '#152747',
                        'inverse-on-surface': '#F5F8FC',
                        outline: '#7A899E',
                        'outline-variant': '#C8D3E1',
                        'border-subtle': '#DFE6F0',
                        'border-strong': '#C7D2E1',
                        success: '#0D9488',
                        'success-bg': '#E1F6F1',
                        'success-text': '#115E59',
                        info: '#2855D9',
                        'info-bg': '#E8EEFF',
                        'info-text': '#2448B8',
                        warning: '#B86A13',
                        'warning-bg': '#FFF4DF',
                        'warning-text': '#7C4510',
                        error: '#BA1A1A',
                        'error-bg': '#FFEBE9',
                        'error-text': '#93000A',
                        background: '#faf8ff',
                        'surface-variant': '#e2e1ed'
                      }
                    },
                    fontFamily: {
                      display: ['"Plus Jakarta Sans"', 'sans-serif'],
                      body: ['"Plus Jakarta Sans"', 'sans-serif'],
                      sans: ['"Plus Jakarta Sans"', 'sans-serif']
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
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
                background-color: #f5f8fc;
                color: #152747;
              }
              .font-display {
                font-family: 'Plus Jakarta Sans', sans-serif;
              }
              .font-body {
                font-family: 'Plus Jakarta Sans', sans-serif;
              }
            `
          }}
        />
      </head>
      <body className="m-0 bg-[#f5f8fc] text-[#152747] overflow-x-hidden font-body">{children}</body>
    </html>
  )
}