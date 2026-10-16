'use client'

import { useRouter } from 'next/navigation'
import { useStore } from '../store'
import { TemplatesPage } from '../components/TemplatesPage'
import { FeedbackWidget } from '../components/FeedbackWidget'
import { TemplateId } from '../types'

export default function TemplatesRoute() {
  const router = useRouter()
  const { data, set } = useStore()

  return (
    <>
      <TemplatesPage
        currentTemplateId={data.meta.templateId || 'cupertino'}
        onSelectTemplate={(templateId: TemplateId) => {
          set({ ...data, meta: { ...data.meta, templateId } })
          router.push('/studio')
        }}
        onBackToHome={() => router.push('/')}
        onOpenStudio={() => router.push('/studio')}
      />
      <FeedbackWidget title="How satisfied are you with ResumeForge?" />
    </>
  )
}
