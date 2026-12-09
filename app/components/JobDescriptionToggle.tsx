"use client";

import React, { useState } from "react";
import { Briefcase, Check, ChevronDown, ChevronUp } from "lucide-react";

type JobDescriptionToggleProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

/** Collapsible optional job description field shared by Cover Letter and Apply via Email. */
export function JobDescriptionToggle({
  id,
  value,
  onChange,
  placeholder,
}: JobDescriptionToggleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hasValue = Boolean(value.trim());
  const panelId = `${id}-panel`;

  return (
    <div className="border border-[#E4E4E7] rounded-lg bg-[#FAFAFA] shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className={`w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F4F4F5] transition cursor-pointer ${
          isOpen ? "rounded-t-lg" : "rounded-lg"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Briefcase className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
          <span className="text-xs font-semibold text-[#18181B] truncate">
            {hasValue
              ? "Target Job Description"
              : "Add Job Description (Optional)"}
          </span>
          {hasValue && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] shrink-0">
              <Check className="w-3 h-3" />
              Added
            </span>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-[#52525B] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#52525B] shrink-0" />
        )}
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="px-3 pb-3 pt-2 border-t border-[#E4E4E7] bg-white rounded-b-lg flex flex-col gap-2"
        >
          <label htmlFor={id} className="sr-only">
            Target Job Description
          </label>
          <textarea
            id={id}
            rows={4}
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-2.5 text-xs font-medium text-[#18181B] leading-relaxed focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition resize-y"
          />
        </div>
      )}
    </div>
  );
}
