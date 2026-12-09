'use client'

import React, { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, Loader2, MessageSquareMore, Star, X } from 'lucide-react'
import {
  FeedbackRating,
  FEEDBACK_STORAGE_KEY,
  FEEDBACK_SHAKE_SHOWN_KEY,
  FEEDBACK_TIMER_SHAKE_SHOWN_KEY,
  FEEDBACK_UPDATE_COUNT_KEY,
  FEEDBACK_POSITION_Y_KEY
} from '../types'
import { useStore } from '../store'

interface FeedbackWidgetProps {
  title?: string
}

// Upper boundary below header (header is h-16 = 64px)
const HEADER_MIN_Y = 76
// Lower boundary padding from viewport bottom
const VIEWPORT_BOTTOM_PADDING = 68

export function FeedbackWidget({
  title = 'How satisfied are you with your experience?'
}: FeedbackWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [rating, setRating] = useState<FeedbackRating | 0>(0)
  const [hoverRating, setHoverRating] = useState<number>(0)
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isShaking, setIsShaking] = useState(false)

  // Movable vertical position (Y-axis only)
  const [posY, setPosY] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const isDraggingRef = useRef(false)
  const hasMovedRef = useRef(false)
  const pointerStartYRef = useRef(0)
  const buttonStartYRef = useRef(0)
  const lastYRef = useRef<number>(0)

  const data = useStore((state) => state.data)
  const prevDataStrRef = useRef<string | null>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Initialize and clamp Y position on client
  useEffect(() => {
    if (typeof window === 'undefined') return

    const maxY = window.innerHeight - VIEWPORT_BOTTOM_PADDING
    const savedY = localStorage.getItem(FEEDBACK_POSITION_Y_KEY)

    if (savedY) {
      const parsed = parseFloat(savedY)
      if (!isNaN(parsed)) {
        setPosY(Math.max(HEADER_MIN_Y, Math.min(maxY, parsed)))
      } else {
        setPosY(Math.max(HEADER_MIN_Y, window.innerHeight - 130))
      }
    } else {
      setPosY(Math.max(HEADER_MIN_Y, window.innerHeight - 130))
    }

    const handleResize = () => {
      setPosY((prev) => {
        if (prev === null) return window.innerHeight - 130
        const currentMaxY = window.innerHeight - VIEWPORT_BOTTOM_PADDING
        return Math.max(HEADER_MIN_Y, Math.min(currentMaxY, prev))
      })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // 2-minute timer shake for new users (fires once per lifetime)
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (localStorage.getItem(FEEDBACK_TIMER_SHAKE_SHOWN_KEY) === 'true') return

    const timer = setTimeout(() => {
      setIsShaking(true)
      localStorage.setItem(FEEDBACK_TIMER_SHAKE_SHOWN_KEY, 'true')
      setTimeout(() => {
        setIsShaking(false)
      }, 3000)
    }, 120_000)

    return () => clearTimeout(timer)
  }, [])

  // Track 2 resume updates for new users to trigger a single gentle shake
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Check if user already saw the shake in the past
    const hasAlreadyShaken = localStorage.getItem(FEEDBACK_SHAKE_SHOWN_KEY) === 'true'
    if (hasAlreadyShaken) return

    const currentStr = JSON.stringify(data)

    // First load / baseline hydration
    if (prevDataStrRef.current === null) {
      prevDataStrRef.current = currentStr
      return
    }

    // Only count if data actually mutated
    if (prevDataStrRef.current !== currentStr) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }

      // Debounce so rapid typing inside a single field batches as 1 update
      debounceTimerRef.current = setTimeout(() => {
        prevDataStrRef.current = currentStr
        const rawCount = localStorage.getItem(FEEDBACK_UPDATE_COUNT_KEY)
        const currentCount = parseInt(rawCount || '0', 10) + 1
        localStorage.setItem(FEEDBACK_UPDATE_COUNT_KEY, String(currentCount))

        if (currentCount >= 2) {
          // Trigger the single shake for new user
          setIsShaking(true)
          localStorage.setItem(FEEDBACK_SHAKE_SHOWN_KEY, 'true')

          // Stop shaking after animation completes (2000ms)
          setTimeout(() => {
            setIsShaking(false)
          }, 2000)
        }
      }, 700)
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [data])

  // Drag handlers (strictly vertical up/down between header and bottom)
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    isDraggingRef.current = true
    hasMovedRef.current = false
    pointerStartYRef.current = e.clientY
    buttonStartYRef.current = posY ?? (typeof window !== 'undefined' ? window.innerHeight - 130 : 500)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggingRef.current) return
    const deltaY = e.clientY - pointerStartYRef.current

    if (Math.abs(deltaY) > 4) {
      hasMovedRef.current = true
      setIsDragging(true)
    }

    if (hasMovedRef.current && typeof window !== 'undefined') {
      const nextY = buttonStartYRef.current + deltaY
      const maxY = window.innerHeight - VIEWPORT_BOTTOM_PADDING
      const clampedY = Math.max(HEADER_MIN_Y, Math.min(maxY, nextY))
      lastYRef.current = clampedY
      setPosY(clampedY)
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    setIsDragging(false)

    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}

    if (hasMovedRef.current) {
      // Save user's custom vertical position
      const finalY = lastYRef.current || posY
      if (typeof window !== 'undefined' && finalY !== null) {
        localStorage.setItem(FEEDBACK_POSITION_Y_KEY, String(finalY))
      }
    } else {
      // Clean click without dragging
      handleOpen()
    }
  }

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    isDraggingRef.current = false
    setIsDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
  }

  // Reset widget when opened/closed
  const handleOpen = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(FEEDBACK_SHAKE_SHOWN_KEY, 'true')
    }
    setIsShaking(false)
    setIsOpen(true)
    setStep(1)
    setRating(0)
    setHoverRating(0)
    setComment('')
    setErrorMsg(null)
  }

  const handleClose = () => {
    setIsOpen(false)
    setStep(1)
  }

  const handleNext = () => {
    if (rating === 0) {
      setErrorMsg('Please select a star rating to continue.')
      return
    }
    setErrorMsg(null)
    setStep(2)
  }

  const handleBack = () => {
    setErrorMsg(null)
    setStep(1)
  }

  const handleSubmit = async () => {
    if (rating === 0) return
    setIsSubmitting(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comment,
          path: typeof window !== 'undefined' ? window.location.pathname : '/'
        })
      })

      if (!res.ok) {
        throw new Error('Failed to submit feedback')
      }

      setStep(3)
      if (typeof window !== 'undefined') {
        localStorage.setItem(FEEDBACK_STORAGE_KEY, new Date().toISOString())
        localStorage.setItem(FEEDBACK_SHAKE_SHOWN_KEY, 'true')
        localStorage.setItem(FEEDBACK_TIMER_SHAKE_SHOWN_KEY, 'true')
      }

      // Auto dismiss after 2.5 seconds
      setTimeout(() => {
        setIsOpen(false)
        setStep(1)
        setRating(0)
        setComment('')
      }, 2500)
    } catch {
      setErrorMsg('Could not send feedback. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Calculate modal card top position anchored to the button's Y position
  const currentY = posY ?? (typeof window !== 'undefined' ? window.innerHeight - 130 : 500)
  const windowH = typeof window !== 'undefined' ? window.innerHeight : 800
  const modalTop = Math.max(HEADER_MIN_Y, Math.min(windowH - 380, currentY - 140))

  return (
    <>
      <style>{`
        @keyframes feedback-gentle-shake {
          0%, 100% { transform: translateY(0) scale(1); }
          10% { transform: translateY(-10px) scale(1.06); }
          20% { transform: translateY(6px) scale(0.96); }
          30% { transform: translateY(-8px) scale(1.04); }
          40% { transform: translateY(4px) scale(0.98); }
          50% { transform: translateY(-6px) scale(1.02); }
          60% { transform: translateY(3px) scale(0.99); }
          70% { transform: translateY(-4px) scale(1.01); }
          80% { transform: translateY(2px) scale(1); }
          90% { transform: translateY(-1px) scale(1); }
        }
        .animate-feedback-shake {
          animation: feedback-gentle-shake 2s ease-in-out;
        }
      `}</style>

      {/* Standalone Draggable Chat Trigger Button - Movable vertically (up/down only) */}
      {!isOpen && posY !== null && (
        <button
          id="feedback-floating-btn"
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          aria-label="Give Feedback (Drag up or down to reposition)"
          style={{ top: `${posY}px` }}
          className={`dock-btn-vibrate fixed right-4 sm:right-6 lg:right-8 z-40 bg-[#2563EB] hover:bg-[#1D4ED8] text-white border border-[#1D4ED8] w-11 h-11 rounded-full flex items-center justify-center shadow-[0_3px_0_#1E40AF] active:translate-y-[2px] active:shadow-[0_1px_0_#1E40AF] touch-none select-none transition-all ${
            isDragging
              ? 'cursor-grabbing scale-105 ring-2 ring-[#BFDBFE]'
              : 'cursor-ns-resize'
          } ${
            isShaking ? 'animate-feedback-shake ring-2 ring-[#BFDBFE]' : ''
          }`}
          title="Share Feedback (Drag up or down to move)"
        >
          <MessageSquareMore className="w-5 h-5 pointer-events-none" />
        </button>
      )}

      {/* Floating Modal / Popover Card anchored cleanly to the button's vertical position */}
      {isOpen && (
        <div
          style={{ top: `${modalTop}px` }}
          className="fixed right-4 sm:right-6 lg:right-8 z-50 w-[360px] max-w-[calc(100vw-2rem)] bg-[#18181b] border border-[#27272a] rounded-lg shadow-2xl p-4 sm:p-6 text-white animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          {/* STEP 1: Star Rating */}
          {step === 1 && (
            <div className="flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-6">
                <h3 className="text-xl font-bold text-white tracking-tight leading-snug">
                  {title}
                </h3>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close feedback modal"
                  className="w-7 h-7 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-neutral-400 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 5-Star Row */}
              <div className="flex items-center justify-start gap-2.5 mb-7">
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const isFilled = (hoverRating || rating) >= starVal
                  return (
                    <button
                      key={starVal}
                      type="button"
                      onMouseEnter={() => setHoverRating(starVal)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => {
                        setRating(starVal as FeedbackRating)
                        setErrorMsg(null)
                      }}
                      className="p-1 text-neutral-400 hover:text-amber-400 transition-transform hover:scale-110 focus:outline-none"
                      aria-label={`Rate ${starVal} out of 5 stars`}
                    >
                      <Star
                        className={`w-9 h-9 transition-colors ${
                          isFilled
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-[#52525b] fill-none'
                        }`}
                        strokeWidth={1.5}
                      />
                    </button>
                  )
                })}
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-400 mb-3">{errorMsg}</p>
              )}

              {/* Next Button */}
              <button
                type="button"
                onClick={handleNext}
                className={`w-full py-3.5 px-4 rounded-lg font-medium text-base flex items-center justify-center gap-2 transition-all ${
                  rating > 0
                    ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white active:scale-[0.98]'
                    : 'bg-[#2563EB] opacity-60 text-white cursor-pointer'
                }`}
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: Written Feedback */}
          {step === 2 && (
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Back to rating"
                  className="w-7 h-7 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close feedback modal"
                  className="w-7 h-7 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-lg font-bold text-white tracking-tight leading-snug mb-3">
                Please share any additional thoughts or feedback with us.
              </h3>

              <div className="mb-4">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What did you like or what can we improve?"
                  rows={4}
                  className="w-full bg-[#18181b] border border-[#3f3f46] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-lg p-3 text-sm text-white placeholder-neutral-500 resize-none outline-none transition-colors"
                  autoFocus
                />
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-400 mb-3">{errorMsg}</p>
              )}

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-lg font-medium text-base bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <span>Submit</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* STEP 3: Thank You Confirmation */}
          {step === 3 && (
            <div className="py-8 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-[#16A34A] text-white flex items-center justify-center mb-3 shadow-md">
                <Check className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">Thank you!</h4>
              <p className="text-xs text-neutral-400">
                Your feedback helps us continuously improve.
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
