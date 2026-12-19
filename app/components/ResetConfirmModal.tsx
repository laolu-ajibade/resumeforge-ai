"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface ResetConfirmModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({
  isOpen,
  onCancel,
  onConfirm,
}: ResetConfirmModalProps) {
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/60 backdrop-blur-xs font-display"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      onMouseDown={e => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={e => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onCancel();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="w-full max-w-sm bg-white border border-[#E4E4E7] rounded-xl shadow-docu-large p-5"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="reset-modal-title"
            className="text-sm font-bold text-[#18181B]"
          >
            Reset resume?
          </h2>
          <button
            type="button"
            onClick={onCancel}
            title="Close"
            aria-label="Close reset confirmation"
            className="p-1 rounded-lg text-[#71717A] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-[#52525B] leading-relaxed font-sans">
          This clears your current edits and restores the default sample.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-semibold text-[#18181B] transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-bold text-white shadow-docu-subtle transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
