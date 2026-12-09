import type { Metadata, Viewport } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://resumeforge.ajibadde.space").replace(/\/$/, "");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#FAFAFA",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ResumeForge AI — Resumes Engineered for the 10-Second Screen",
    template: "%s | ResumeForge AI",
  },
  description:
    "Most resumes get filtered out because they list passive tasks instead of measurable impact. ResumeForge audits your bullets, tailors your experience to any job description without fabricating claims, and exports print-perfect Letter PDFs.",
  keywords: [
    "ATS resume builder",
    "free resume builder",
    "AI resume editor",
    "ATS-optimized resume templates",
    "tailor resume to job description",
    "quantifiable resume bullets",
    "executive resume templates",
    "tech resume builder",
    "private resume builder",
    "Letter PDF export",
  ],
  authors: [{ name: "ResumeForge AI" }],
  creator: "ResumeForge AI",
  publisher: "ResumeForge AI",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "ResumeForge AI",
    title: "ResumeForge AI — Resumes Engineered for the 10-Second Screen",
    description:
      "Audits your bullets, tailors your experience to any job description without fabricating claims, and exports print-perfect Letter PDFs for free.",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "ResumeForge AI Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "ResumeForge AI — Resumes Engineered for the 10-Second Screen",
    description:
      "Build ATS-optimized, metric-dense resumes with 1-click surgical rewrites and free Letter PDF export.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ResumeForge",
  },
  icons: {
    icon: "/favicon.png",
    apple: "/icon-192.png",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "ResumeForge AI",
      url: siteUrl,
      logo: `${siteUrl}/logo.png`,
      founder: {
        "@type": "Person",
        name: "Olaoluwa Ajibade",
        sameAs: "https://www.linkedin.com/in/olaoluwa-ajibade",
      },
    },
    {
      "@type": "WebApplication",
      "@id": `${siteUrl}/#app`,
      name: "ResumeForge AI",
      url: siteUrl,
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
      description:
        "Local-first ATS resume builder and intelligence studio that audits bullets for quantifiable outcomes, tailors experience to target job postings without hallucination, and compiles Letter PDFs for free.",
      applicationCategory: "BusinessApplication",
      operatingSystem: "All modern browsers",
      browserRequirements: "Requires JavaScript. Requires HTML5.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "ATS Keyword & Gap Optimization",
        "Truth-Anchored Metric Bullet Rewriting",
        "12 Curated Single & Two-Column Layouts",
        "Dynamic Letter Multi-Page Capacity Packing",
        "Local-First Private Browser Storage",
        "Free Headless Chromium Letter PDF Export",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${siteUrl}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Is ResumeForge AI completely free to use and export?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. ResumeForge AI is 100% free with unlimited Letter-sized PDF exports. There are no subscription paywalls, watermarks, or credit card requirements.",
          },
        },
        {
          "@type": "Question",
          name: "How does ResumeForge AI tailor resumes to job descriptions without lying?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "ResumeForge AI enforces a strict zero-fabrication constraint. When you input a job posting, it identifies missing keywords, calculates your match score, and restructures your existing truthful experience into high-impact metric formulas ([Action Verb] + [Context] + [Measurable Outcome]) without inventing fake jobs, degrees, or false claims.",
          },
        },
        {
          "@type": "Question",
          name: "Are ResumeForge AI templates compatible with Applicant Tracking Systems (ATS)?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. All 12 templates use clean, semantic HTML source ordering. Both single-column and two-column formats ensure ATS parsers read personal details, summary, experience, education, and skills in standard linear sequence without text-scrambling.",
          },
        },
        {
          "@type": "Question",
          name: "Is my resume data stored securely and privately?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "ResumeForge AI operates local-first. Your resume draft is saved directly in your browser localStorage (resume_builder_user_state_v1). No personal career records or candidate files are stored in remote database profiles.",
          },
        },
        {
          "@type": "Question",
          name: "How does ResumeForge AI prevent awkward page splits across multi-page resumes?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "ResumeForge AI implements dynamic capacity packing with an 820px safe printable height budget per Letter sheet. It calculates section height estimates in real time to prevent bullet points or section headers from being awkwardly clipped across page boundaries.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,500;0,600;0,700;0,800;1,500;1,700&display=swap"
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
                      docuforge: {
                        primary: '#2563EB',
                        'primary-hover': '#1D4ED8',
                        'primary-subtle': '#EFF6FF',
                        secondary: '#7C3AED',
                        'secondary-hover': '#6D28D9',
                        'secondary-subtle': '#F5F3FF',
                        tertiary: '#6B7280',
                        background: '#FAFAFA',
                        surface: '#FFFFFF',
                        success: '#16A34A',
                        'success-subtle': '#F0FDF4',
                        warning: '#CA8A04',
                        'warning-subtle': '#FFFBEB',
                        error: '#DC2626',
                        'error-hover': '#B91C1C',
                        'error-subtle': '#FEF2F2',
                        border: '#E4E4E7',
                        'border-subtle': '#F4F4F5',
                        'border-hover': '#D4D4D8',
                        text: '#18181B',
                        'text-muted': '#52525B',
                        'text-subtle': '#71717A',
                      }
                    },
                    fontFamily: {
                      display: ['"Plus Jakarta Sans"', 'sans-serif'],
                      sans: ['"Inter"', 'sans-serif'],
                      body: ['"Inter"', 'sans-serif'],
                      mono: ['"Fira Code"', 'monospace']
                    },
                    boxShadow: {
                      'docu-subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
                      'docu-medium': '0 4px 12px 0 rgba(0, 0, 0, 0.06)',
                      'docu-large': '0 12px 32px 0 rgba(0, 0, 0, 0.10)',
                      'docu-code': 'inset 0 0 0 1px #E4E4E7'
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
              :root {
                --color-bg: #FAFAFA;
                --color-surface: #FFFFFF;
                --color-border: #E4E4E7;
                --color-border-subtle: #F4F4F5;
                --color-primary: #2563EB;
                --color-primary-hover: #1D4ED8;
                --color-primary-subtle: #EFF6FF;
                --color-text-main: #18181B;
                --color-text-muted: #52525B;
                --color-text-subtle: #71717A;
              }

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

              /* DocuForge Shared Component Classes */
              @keyframes dock-wiggle {
                0%, 100% { transform: translateY(0) rotate(0deg); }
                20% { transform: translateY(-1px) rotate(-2deg); }
                45% { transform: translateY(-1px) rotate(2deg); }
                70% { transform: translateY(-1px) rotate(-1.5deg); }
                85% { transform: translateY(0) rotate(1deg); }
              }
              @media (hover: hover) and (pointer: fine) {
                .dock-btn-vibrate:hover:not(:disabled) {
                  animation: dock-wiggle 0.35s ease-in-out;
                }
              }
              @media (prefers-reduced-motion: reduce) {
                .dock-btn-vibrate:hover:not(:disabled) {
                  animation: none;
                }
              }

              .docu-btn-primary {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 0.375rem;
                background-color: #2563EB;
                color: #FFFFFF;
                font-family: "Plus Jakarta Sans", sans-serif;
                font-weight: 700;
                border-radius: 0.5rem;
                box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.04);
                transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
              }
              .docu-btn-primary:hover:not(:disabled) {
                background-color: #1D4ED8;
                box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.06);
              }
              .docu-btn-primary:active:not(:disabled) {
                transform: scale(0.98);
              }
              .docu-btn-primary:disabled {
                opacity: 0.4;
                cursor: not-allowed;
              }

              .docu-btn-secondary {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 0.375rem;
                background-color: #FFFFFF;
                color: #18181B;
                border: 1px solid #E4E4E7;
                font-family: "Plus Jakarta Sans", sans-serif;
                font-weight: 600;
                border-radius: 0.5rem;
                box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.04);
                transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
              }
              .docu-btn-secondary:hover:not(:disabled) {
                background-color: #F4F4F5;
                border-color: #D4D4D8;
              }
              .docu-btn-secondary:active:not(:disabled) {
                transform: scale(0.98);
              }
              .docu-btn-secondary:disabled {
                opacity: 0.4;
                cursor: not-allowed;
              }

              .docu-btn-ghost {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 0.375rem;
                background-color: transparent;
                color: #52525B;
                font-family: "Plus Jakarta Sans", sans-serif;
                font-weight: 600;
                border-radius: 0.5rem;
                transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
              }
              .docu-btn-ghost:hover:not(:disabled) {
                background-color: #F4F4F5;
                color: #18181B;
              }

              .docu-btn-destructive {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 0.375rem;
                background-color: #DC2626;
                color: #FFFFFF;
                font-family: "Plus Jakarta Sans", sans-serif;
                font-weight: 700;
                border-radius: 0.5rem;
                transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
              }
              .docu-btn-destructive:hover:not(:disabled) {
                background-color: #B91C1C;
              }

              .docu-card {
                background-color: #FFFFFF;
                border: 1px solid #E4E4E7;
                border-radius: 0.5rem;
                box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.04);
                transition: box-shadow 200ms ease, border-color 200ms ease;
              }
              .docu-card:hover {
                box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.06);
              }

              .docu-input {
                width: 100%;
                background-color: #FFFFFF;
                border: 1px solid #E4E4E7;
                border-radius: 0.5rem;
                padding: 0.5rem 0.75rem;
                font-size: 0.75rem;
                color: #18181B;
                transition: border-color 150ms ease, box-shadow 150ms ease;
              }
              .docu-input:hover {
                border-color: #D4D4D8;
              }
              .docu-input:focus {
                outline: none;
                border-color: #2563EB;
                box-shadow: 0 0 0 1px #2563EB;
              }
              .docu-input::placeholder {
                color: #71717A;
              }

              .docu-empty-state {
                text-align: center;
                padding: 2rem 1.5rem;
                color: #52525B;
                font-size: 0.75rem;
                border: 1px dashed #E4E4E7;
                border-radius: 0.5rem;
                background-color: #FAFAFA;
              }

              /* Print Media Styles for clean paper output */
              @media print {
                @page {
                  size: 8.5in 11in;
                  margin: 0;
                }
                body {
                  overflow: visible !important;
                  background: white !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                header,
                nav,
                aside,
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
                #preview-pane .transition-transform {
                  transform: none !important;
                  width: auto !important;
                  margin: 0 !important;
                  box-shadow: none !important;
                }
                #resume,
                #resume > div {
                  display: block !important;
                  gap: 0 !important;
                  margin: 0 !important;
                  padding: 0 !important;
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
                  box-shadow: none !important;
                  margin: 0 auto !important;
                  overflow: hidden !important;
                  transform: none !important;
                }
                .resume-page:last-child {
                  page-break-after: avoid !important;
                  break-after: avoid !important;
                }
              }

              body {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
                background-color: #FAFAFA;
                color: #18181B;
              }
              .font-display {
                font-family: 'Plus Jakarta Sans', sans-serif;
              }
              .font-body {
                font-family: 'Inter', sans-serif;
              }
              .font-mono {
                font-family: 'Fira Code', monospace;
              }
            `
          }}
        />
      </head>
      <body className="m-0 bg-[#FAFAFA] text-[#18181B] overflow-x-hidden font-body">{children}</body>
    </html>
  )
}