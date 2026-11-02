import type { Metadata } from 'next'
import { StudioEditor } from '../components/StudioEditor'

export const metadata: Metadata = {
  title: 'Interactive Resume Studio & ATS Auditor',
  description:
    'Real-time dual-pane resume editor with ATS keyword scoring, metric bullet optimization, and instant Letter PDF export.',
  alternates: {
    canonical: '/studio',
  },
}

export default function StudioPage() {
  return <StudioEditor />
}
