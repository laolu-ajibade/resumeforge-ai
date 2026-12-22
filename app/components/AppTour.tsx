"use client";

import React, { useEffect, useState, useCallback, useId, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileText,
  Flame,
  LucideIcon,
  Mail,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  X,
} from "lucide-react";
import { AppTourPlacement, AppTourStep } from "../types";

type AppTourProps = {
  isOpen: boolean;
  steps: AppTourStep[];
  currentStep: number;
  onStepChange: (nextStep: number) => void;
  onClose: (completed: boolean) => void;
  onBeforeStep?: (step: AppTourStep) => void;
};

type RectBox = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type StepTheme = {
  accentHex: string;
  accentHoverHex: string;
  buttonShadowHex: string;
  softBgClass: string;
  softBorderClass: string;
  iconColorClass: string;
  ringGlowRgba: string;
  Icon: LucideIcon;
};

const STEP_THEMES: Record<string, StepTheme> = {
  import: {
    accentHex: "#2563EB",
    accentHoverHex: "#1D4ED8",
    buttonShadowHex: "#1E40AF",
    softBgClass: "bg-[#EFF6FF]",
    softBorderClass: "border-[#BFDBFE]",
    iconColorClass: "text-[#2563EB]",
    ringGlowRgba: "rgba(37, 99, 235, 0.22)",
    Icon: Upload,
  },
  roast: {
    accentHex: "#EA580B",
    accentHoverHex: "#C2410C",
    buttonShadowHex: "#9A3412",
    softBgClass: "bg-[#FFF7ED]",
    softBorderClass: "border-[#FED7AA]",
    iconColorClass: "text-[#EA580B]",
    ringGlowRgba: "rgba(234, 88, 11, 0.24)",
    Icon: Flame,
  },
  "review-audit": {
    accentHex: "#16A34A",
    accentHoverHex: "#15803D",
    buttonShadowHex: "#166534",
    softBgClass: "bg-[#F0FDF4]",
    softBorderClass: "border-[#BBF7D0]",
    iconColorClass: "text-[#16A34A]",
    ringGlowRgba: "rgba(22, 163, 74, 0.22)",
    Icon: ShieldCheck,
  },
  "review-ai-chat": {
    accentHex: "#7C3AED",
    accentHoverHex: "#6D28D9",
    buttonShadowHex: "#5B21B6",
    softBgClass: "bg-[#F5F3FF]",
    softBorderClass: "border-[#DDD6FE]",
    iconColorClass: "text-[#7C3AED]",
    ringGlowRgba: "rgba(124, 58, 237, 0.22)",
    Icon: Mic,
  },
  "job-tailor": {
    accentHex: "#2563EB",
    accentHoverHex: "#1D4ED8",
    buttonShadowHex: "#1E40AF",
    softBgClass: "bg-[#EFF6FF]",
    softBorderClass: "border-[#BFDBFE]",
    iconColorClass: "text-[#2563EB]",
    ringGlowRgba: "rgba(37, 99, 235, 0.22)",
    Icon: Target,
  },
  "cover-letter": {
    accentHex: "#7C3AED",
    accentHoverHex: "#6D28D9",
    buttonShadowHex: "#5B21B6",
    softBgClass: "bg-[#F5F3FF]",
    softBorderClass: "border-[#DDD6FE]",
    iconColorClass: "text-[#7C3AED]",
    ringGlowRgba: "rgba(124, 58, 237, 0.22)",
    Icon: FileText,
  },
  "apply-email": {
    accentHex: "#2563EB",
    accentHoverHex: "#1D4ED8",
    buttonShadowHex: "#1E40AF",
    softBgClass: "bg-[#EFF6FF]",
    softBorderClass: "border-[#BFDBFE]",
    iconColorClass: "text-[#2563EB]",
    ringGlowRgba: "rgba(37, 99, 235, 0.22)",
    Icon: Mail,
  },
  "export-pdf": {
    accentHex: "#16A34A",
    accentHoverHex: "#15803D",
    buttonShadowHex: "#166534",
    softBgClass: "bg-[#F0FDF4]",
    softBorderClass: "border-[#BBF7D0]",
    iconColorClass: "text-[#16A34A]",
    ringGlowRgba: "rgba(22, 163, 74, 0.22)",
    Icon: Download,
  },
};

const DEFAULT_THEME: StepTheme = {
  accentHex: "#2563EB",
  accentHoverHex: "#1D4ED8",
  buttonShadowHex: "#1E40AF",
  softBgClass: "bg-[#EFF6FF]",
  softBorderClass: "border-[#BFDBFE]",
  iconColorClass: "text-[#2563EB]",
  ringGlowRgba: "rgba(37, 99, 235, 0.22)",
  Icon: Compass,
};

const SPOTLIGHT_PADDING = 8;
const CARD_GAP = 16;
const VIEWPORT_MARGIN = 16;
const MOBILE_BREAKPOINT = 768;

function isElementVisible(el: HTMLElement | null): el is HTMLElement {
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findTargetElement(step: AppTourStep): HTMLElement | null {
  const primary = document.querySelector<HTMLElement>(
    `[data-tour="${step.target}"]`,
  );
  if (isElementVisible(primary)) return primary;
  if (step.fallbackTarget) {
    const fallback = document.querySelector<HTMLElement>(
      `[data-tour="${step.fallbackTarget}"]`,
    );
    if (isElementVisible(fallback)) return fallback;
  }
  return null;
}

function computeCardStyle(
  rect: RectBox | null,
  cardWidth: number,
  cardHeight: number,
  placement: AppTourPlacement,
  isMobile: boolean,
): React.CSSProperties {
  if (isMobile) {
    return {
      position: "fixed",
      left: "12px",
      right: "12px",
      bottom: "80px",
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (!rect || placement === "center") {
    return {
      position: "fixed",
      top: `${Math.max(VIEWPORT_MARGIN, (vh - cardHeight) / 2)}px`,
      left: `${Math.max(VIEWPORT_MARGIN, (vw - cardWidth) / 2)}px`,
      width: `${cardWidth}px`,
    };
  }

  const padded: RectBox = {
    top: rect.top - SPOTLIGHT_PADDING,
    left: rect.left - SPOTLIGHT_PADDING,
    width: rect.width + SPOTLIGHT_PADDING * 2,
    height: rect.height + SPOTLIGHT_PADDING * 2,
  };

  const candidates: Record<
    Exclude<AppTourPlacement, "center">,
    { top: number; left: number; fits: boolean }
  > = {
    right: {
      top: padded.top,
      left: padded.left + padded.width + CARD_GAP,
      fits:
        padded.left + padded.width + CARD_GAP + cardWidth <=
        vw - VIEWPORT_MARGIN,
    },
    left: {
      top: padded.top,
      left: padded.left - CARD_GAP - cardWidth,
      fits: padded.left - CARD_GAP - cardWidth >= VIEWPORT_MARGIN,
    },
    bottom: {
      top: padded.top + padded.height + CARD_GAP,
      left: padded.left,
      fits:
        padded.top + padded.height + CARD_GAP + cardHeight <=
        vh - VIEWPORT_MARGIN,
    },
    top: {
      top: padded.top - CARD_GAP - cardHeight,
      left: padded.left,
      fits: padded.top - CARD_GAP - cardHeight >= VIEWPORT_MARGIN,
    },
  };

  const order: Exclude<AppTourPlacement, "center">[] = [
    placement,
    "right",
    "bottom",
    "left",
    "top",
  ];
  const chosenKey = order.find(dir => candidates[dir].fits) || placement;
  const chosen = candidates[chosenKey];

  const clampedLeft = Math.min(
    Math.max(chosen.left, VIEWPORT_MARGIN),
    vw - cardWidth - VIEWPORT_MARGIN,
  );
  const clampedTop = Math.min(
    Math.max(chosen.top, VIEWPORT_MARGIN),
    vh - cardHeight - VIEWPORT_MARGIN,
  );

  return {
    position: "fixed",
    top: `${Math.round(clampedTop)}px`,
    left: `${Math.round(clampedLeft)}px`,
    width: `${cardWidth}px`,
  };
}

export function AppTour({
  isOpen,
  steps,
  currentStep,
  onStepChange,
  onClose,
  onBeforeStep,
}: AppTourProps) {
  const maskId = useId();
  const titleId = useId();
  const descId = useId();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 356, height: 240 });

  const step = steps[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;
  const theme = (step && STEP_THEMES[step.id]) || DEFAULT_THEME;
  const StepIcon = theme.Icon;

  const measureTarget = useCallback(() => {
    if (!isOpen || !step) return;
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);

    const el = findTargetElement(step);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [isOpen, step]);

  // Run tab/scroll orchestration whenever step changes
  useEffect(() => {
    if (!isOpen || !step) return;

    onBeforeStep?.(step);

    const scrollAndMeasure = () => {
      const el = findTargetElement(step);
      if (el) {
        el.scrollIntoView({
          behavior: "auto",
          block: "nearest",
          inline: "nearest",
        });
      }
      measureTarget();
    };

    const rafId = window.requestAnimationFrame(() => {
      scrollAndMeasure();
    });
    const settleTimer = window.setTimeout(scrollAndMeasure, 120);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
    };
  }, [isOpen, step, onBeforeStep, measureTarget]);

  // Keep spotlight aligned on resize/scroll
  useEffect(() => {
    if (!isOpen) return;
    const handleSync = () => measureTarget();
    window.addEventListener("resize", handleSync);
    window.addEventListener("scroll", handleSync, true);
    return () => {
      window.removeEventListener("resize", handleSync);
      window.removeEventListener("scroll", handleSync, true);
    };
  }, [isOpen, measureTarget]);

  // Measure card dimensions for accurate viewport clamping
  useEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setCardSize({ width: 356, height: r.height });
    }
  }, [isOpen, currentStep, targetRect]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose(false);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        if (isLast) {
          onClose(true);
        } else {
          onStepChange(currentStep + 1);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (!isFirst) {
          onStepChange(currentStep - 1);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentStep, isFirst, isLast, onClose, onStepChange]);

  if (!isOpen || !step) return null;

  const cardStyle = computeCardStyle(
    targetRect,
    cardSize.width,
    cardSize.height,
    step.placement || "right",
    isMobile,
  );

  const spotlightTop = targetRect
    ? Math.max(0, targetRect.top - SPOTLIGHT_PADDING)
    : 0;
  const spotlightLeft = targetRect
    ? Math.max(0, targetRect.left - SPOTLIGHT_PADDING)
    : 0;
  const spotlightWidth = targetRect
    ? targetRect.width + SPOTLIGHT_PADDING * 2
    : 0;
  const spotlightHeight = targetRect
    ? targetRect.height + SPOTLIGHT_PADDING * 2
    : 0;

  return (
    <div
      className="fixed inset-0 z-[70] pointer-events-auto print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      {/* Dimmed SVG Backdrop with Rounded Spotlight Cutout */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={spotlightLeft}
                y={spotlightTop}
                width={spotlightWidth}
                height={spotlightHeight}
                rx="14"
                fill="black"
                className="transition-all duration-300 ease-out motion-reduce:transition-none"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(24, 24, 27, 0.58)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Precision Spotlight Frame with Theme Accent */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none rounded-[14px] border-2 transition-all duration-300 ease-out motion-reduce:transition-none"
          style={{
            top: `${spotlightTop}px`,
            left: `${spotlightLeft}px`,
            width: `${spotlightWidth}px`,
            height: `${spotlightHeight}px`,
            borderColor: theme.accentHex,
            boxShadow: `0 0 0 4px ${theme.ringGlowRgba}`,
          }}
        />
      )}

      {/* Weightless Floating Card with Tactile Controls */}
      <div
        ref={cardRef}
        style={{
          ...cardStyle,
          boxShadow: "0 24px 48px rgba(24, 24, 27, 0.22)",
        }}
        className="bg-white/95 backdrop-blur-md border border-[#E4E4E7] rounded-2xl overflow-hidden transition-all duration-300 ease-out motion-reduce:transition-none z-[75]"
      >
        {/* Solid Top Accent Strip */}
        <div
          className="w-full h-1.5 transition-colors duration-200 motion-reduce:transition-none"
          style={{ backgroundColor: theme.accentHex }}
        />

        <div className="p-4 sm:p-5 flex flex-col gap-3.5">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl border ${theme.softBgClass} ${theme.softBorderClass} flex items-center justify-center shrink-0 shadow-docu-subtle`}
              >
                <StepIcon
                  className={`w-5 h-5 ${theme.iconColorClass}`}
                  strokeWidth={2.2}
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] font-display">
                  Step {currentStep + 1} of {steps.length}
                </p>
                <h3
                  id={titleId}
                  className="text-sm sm:text-[15px] font-extrabold font-display text-[#18181B] leading-snug tracking-tight"
                >
                  {step.title}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onClose(false)}
              title="Close tour"
              aria-label="Close tour"
              className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Description */}
          <p
            id={descId}
            className="text-xs sm:text-[13px] text-[#52525B] leading-relaxed"
          >
            {step.description}
          </p>

          {/* Interactive Segmented Step Bar */}
          <div
            className="grid gap-1.5 pt-0.5"
            style={{
              gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
            }}
            aria-label="Tour progress"
          >
            {steps.map((s, idx) => {
              const isCompleted = idx < currentStep;
              const isCurrent = idx === currentStep;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onStepChange(idx)}
                  title={`Jump to ${s.title}`}
                  aria-label={`Go to step ${idx + 1}: ${s.title}`}
                  className="h-1.5 rounded-sm transition-all duration-200 motion-reduce:transition-none cursor-pointer"
                  style={{
                    backgroundColor: isCurrent
                      ? theme.accentHex
                      : isCompleted
                        ? "#18181B"
                        : "#E4E4E7",
                  }}
                />
              );
            })}
          </div>

          {/* Tactile Footer Controls */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onClose(false)}
                title="Skip tour"
                className="text-xs font-semibold text-[#52525B] hover:text-[#18181B] px-2 py-1.5 rounded-lg hover:bg-[#F4F4F5] transition cursor-pointer"
              >
                Skip
              </button>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-[#71717A] select-none">
                <span>←/→</span>
                <span>Esc</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => onStepChange(currentStep - 1)}
                  title="Previous step"
                  className="px-3 py-1.5 rounded-xl border border-[#D4D4D8] bg-white hover:bg-[#FAFAFA] text-xs font-bold font-display text-[#18181B] shadow-[0_2px_0_#D4D4D8] active:translate-y-[1px] active:shadow-[0_1px_0_#D4D4D8] transition-all flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  isLast ? onClose(true) : onStepChange(currentStep + 1)
                }
                title={isLast ? "Finish tour" : "Next step"}
                style={{
                  backgroundColor: theme.accentHex,
                  boxShadow: `0 3px 0 ${theme.buttonShadowHex}`,
                }}
                className="px-4 py-1.5 rounded-xl text-white text-xs font-extrabold font-display active:translate-y-[2px] transition-all flex items-center gap-1.5 cursor-pointer hover:opacity-95"
              >
                {isLast ? (
                  <>
                    <span>Let&apos;s Build</span>
                  </>
                ) : (
                  <>
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
