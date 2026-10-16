import { NextRequest, NextResponse } from 'next/server'
import { FeedbackSubmission } from '../../types'

export async function POST(req: NextRequest) {
  try {
    const body: FeedbackSubmission = await req.json()
    const { rating, comment = '', path = '/' } = body

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Valid rating (1-5) is required' },
        { status: 400 }
      )
    }

    const trimmedComment = typeof comment === 'string' ? comment.trim() : ''
    const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL

    if (webhookUrl) {
      const isDiscord = webhookUrl.includes('discord.com/api/webhooks')
      const isSlack = webhookUrl.includes('hooks.slack.com')

      if (isDiscord) {
        // Discord Webhook with rich embed
        const stars = '⭐'.repeat(rating)
        const embedColor =
          rating >= 4 ? 0x22c55e : rating === 3 ? 0xeab308 : 0xef4444

        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            embeds: [
              {
                title: `💬 New Feedback (${rating}/5 Stars)`,
                color: embedColor,
                fields: [
                  {
                    name: 'Rating',
                    value: `${stars} (${rating}/5)`,
                    inline: true
                  },
                  {
                    name: 'Page',
                    value: path || 'ResumeForge AI Studio',
                    inline: true
                  },
                  {
                    name: 'User Thoughts & Feedback',
                    value: trimmedComment || '_No additional comments provided._'
                  }
                ],
                footer: {
                  text: 'ResumeForge AI Feedback Engine'
                },
                timestamp: new Date().toISOString()
              }
            ]
          })
        })
      } else if (isSlack) {
        // Slack Webhook format
        const stars = '⭐'.repeat(rating)
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `💬 *New Feedback Received:* ${stars} (${rating}/5)\n>${trimmedComment || '_No comments_'}`
          })
        })
      } else {
        // Generic JSON webhook endpoint (e.g. Zapier, Make, SheetDB)
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating,
            comment: trimmedComment,
            path,
            createdAt: new Date().toISOString()
          })
        })
      }
    } else {
      // Local fallback logging when webhook is not yet configured
      console.log('📝 [Feedback Received - No FEEDBACK_WEBHOOK_URL configured]:', {
        rating,
        comment: trimmedComment,
        path,
        createdAt: new Date().toISOString()
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Thank you for your feedback!'
    })
  } catch (error: unknown) {
    console.error('Error handling feedback submission:', error)
    return NextResponse.json(
      { error: 'Failed to process feedback' },
      { status: 500 }
    )
  }
}
