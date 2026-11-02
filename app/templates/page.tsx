import type { Metadata } from 'next'
import { TemplatesClient } from './TemplatesClient'

export const metadata: Metadata = {
  title: '12 Curated ATS Resume Templates',
  description:
    'Browse 12 ATS-friendly single and two-column resume templates engineered with standard Letter dimensions and linear DOM source ordering.',
  alternates: {
    canonical: '/templates',
  },
}

export default function TemplatesRoute() {
  return <TemplatesClient />
}
