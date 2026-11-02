'use client'

import { useState } from 'react'
import { useStore } from '../store'
import { calculateRank, RANK_CONFIGS, UserRank } from '../types'

export function XpTrackerCompact() {
  const { xp, addXp, setXp, resetXp, completedActions } = useStore()
  const [isOpen, setIsOpen] = useState(false)

  const progressPercent = Math.min(100, Math.max(0, xp || 0))
  const currentRank = calculateRank(progressPercent)
  const rankInfo = RANK_CONFIGS[currentRank]

  return (
    <div className="relative">
      {/* Compact Interactive Trigger in Navbar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#E4E4E7] px-3 py-1.5 rounded-lg transition cursor-pointer shadow-docu-subtle group"
        title="View Gamified XP Progress & Rank"
      >
        <span className="text-sm select-none">{rankInfo.icon}</span>
        <div className="flex flex-col items-start text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold font-display text-[#18181B] tracking-tight">
              {rankInfo.label}
            </span>
            <span className="text-[10px] font-bold text-[#2563EB] font-display">
              {progressPercent}%
            </span>
          </div>
          {/* Progress Bar Strip */}
          <div className="w-20 sm:w-24 h-1.5 bg-[#F4F4F5] rounded-full overflow-hidden mt-0.5">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: rankInfo.color
              }}
            />
          </div>
        </div>
        <svg
          className={`w-3 h-3 text-[#71717A] transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Modal: Full XP Engine, Tiers & Mock Action Triggers */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 top-11 z-50 w-80 sm:w-96 bg-white border border-[#E4E4E7] rounded-lg shadow-docu-large p-4 sm:p-5 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{rankInfo.icon}</span>
                <div>
                  <h4 className="text-sm font-bold font-display text-[#18181B]">
                    Career Rank: <span style={{ color: rankInfo.color }}>{rankInfo.label}</span>
                  </h4>
                  <p className="text-[11px] text-[#52525B]">{rankInfo.description}</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-[#71717A] hover:text-[#18181B] text-lg font-bold p-1 leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Big Progress Gauge */}
            <div className="bg-[#FAFAFA] rounded-lg p-3 flex flex-col gap-2 border border-[#E4E4E7]">
              <div className="flex items-center justify-between text-xs font-display">
                <span className="font-bold text-[#18181B]">Level Progress</span>
                <span className="font-bold text-[#2563EB]">{progressPercent} / 100 XP</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden p-0.5 border border-[#E4E4E7]">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundColor: rankInfo.color
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#71717A]">
                <span>0% (Lightweight)</span>
                <span>31% (Middleweight)</span>
                <span>71% (Heavyweight)</span>
              </div>
            </div>

            {/* Three Rank Tiers Status Grid */}
            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-display">
              {(['Lightweight', 'Middleweight', 'Heavyweight'] as UserRank[]).map((r) => {
                const conf = RANK_CONFIGS[r]
                const isActive = currentRank === r
                return (
                  <div
                    key={r}
                    className={`p-2 rounded-lg border transition ${
                      isActive
                        ? `${conf.badgeBg} ${conf.border} font-bold shadow-docu-subtle scale-102`
                        : 'bg-white border-[#E4E4E7] text-[#71717A] opacity-75'
                    }`}
                  >
                    <div className="text-base mb-0.5">{conf.icon}</div>
                    <div className={isActive ? conf.badgeText : 'text-[#18181B]'}>{conf.label}</div>
                    <div className="text-[9px] text-[#71717A]">
                      {conf.minPercent}-{conf.maxPercent}%
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Mock Action Triggers Section (Acceptance Criteria #1) */}
            <div className="border-t border-[#E4E4E7] pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold font-display uppercase tracking-wider text-[#18181B]">
                  Simulate / Test Rank Shifts
                </span>
                <span className="text-[10px] text-[#16A34A] font-semibold">
                  Live Engine
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => addXp(15, 'Added Experience Section')}
                  className="px-2.5 py-1.5 text-left bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] rounded-lg text-[11px] font-semibold font-display text-[#18181B] transition active:scale-98 flex items-center justify-between cursor-pointer"
                >
                  <span>+15 XP: Add Section</span>
                  <span className="text-[#16A34A] font-bold">+15</span>
                </button>
                <button
                  onClick={() => addXp(20, 'Accepted AI Suggestion')}
                  className="px-2.5 py-1.5 text-left bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] rounded-lg text-[11px] font-semibold font-display text-[#18181B] transition active:scale-98 flex items-center justify-between cursor-pointer"
                >
                  <span>+20 XP: Accept AI</span>
                  <span className="text-[#16A34A] font-bold">+20</span>
                </button>
                <button
                  onClick={() => setXp(75)}
                  className="px-2.5 py-1.5 text-left bg-[#F4F4F5] hover:bg-[#E4E4E7] border border-[#E4E4E7] rounded-lg text-[11px] font-bold font-display text-[#18181B] transition active:scale-98 flex items-center justify-between cursor-pointer"
                >
                  <span>Set 75% (Heavyweight)</span>
                  <span>⚡</span>
                </button>
                <button
                  onClick={() => setXp(20)}
                  className="px-2.5 py-1.5 text-left bg-[#E8EEFF] hover:bg-[#dce5ff] border border-[#B9C9FF] rounded-lg text-[11px] font-bold font-display text-[#2448B8] transition active:scale-98 flex items-center justify-between cursor-pointer"
                >
                  <span>Set 20% (Lightweight)</span>
                  <span>🏋️‍♂️</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => setXp(50)}
                  className="text-[10px] font-semibold text-[#16A34A] hover:underline cursor-pointer"
                >
                  Jump to Middleweight (50%)
                </button>
                <button
                  onClick={resetXp}
                  className="text-[10px] text-[#71717A] hover:text-[#BA1A1A] transition cursor-pointer"
                >
                  Reset XP (15)
                </button>
              </div>
            </div>

            {/* Action History Feed */}
            {completedActions && completedActions.length > 0 && (
              <div className="border-t border-[#E4E4E7] pt-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] block mb-1 font-display">
                  Recent Career Gains
                </span>
                <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] text-[#52525B]">
                  {completedActions.slice(0, 4).map((act, i) => (
                    <div key={i} className="flex items-center gap-1.5 truncate">
                      <span className="text-[#16A34A] text-[9px] shrink-0 font-bold">✓</span>
                      <span className="truncate">{act}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
