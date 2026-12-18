'use client'

import { useRouter } from 'next/navigation'
import { useStore } from '../store'
import { TemplatesPage } from '../components/TemplatesPage'
import { FeedbackWidget } from '../components/FeedbackWidget'
import { TemplateId } from '../types'

export function TemplatesClient() {
  const router = useRouter()
  const { data, selectTemplate } = useStore()

  return (
    <>
      <TemplatesPage
        currentTemplateId={data.meta.templateId || 'cupertino'}
        onSelectTemplate={(templateId: TemplateId) => {
          selectTemplate(templateId)
          router.push('/studio')
        }}
        onBackToHome={() => router.push('/')}
        onOpenStudio={() => router.push('/studio')}
      />
      <FeedbackWidget title="How satisfied are you with ResumeForge?" />
    </>
  )
}

