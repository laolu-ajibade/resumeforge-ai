import React from "react";
import { ChevronsUpDown, ChevronsDownUp } from "lucide-react";
import { ToggleAllButtonProps } from "../types";

/**
 * Single icon-only toggle button for expanding/collapsing all cards in a section.
 * Represents the action it will perform (Expand all / Minimize all) with clean native tooltip.
 */
export function ToggleAllButton({
  allCollapsed,
  onToggle,
  itemLabel,
  className = "",
}: ToggleAllButtonProps) {
  const label = allCollapsed
    ? itemLabel
      ? `Expand all ${itemLabel}`
      : "Expand all"
    : itemLabel
    ? `Minimize all ${itemLabel}`
    : "Minimize all";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={!allCollapsed}
      title={label}
      className={`w-7 h-7 rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] ${className}`}
    >
      {allCollapsed ? (
        <ChevronsUpDown size={18} strokeWidth={2} className="shrink-0" />
      ) : (
        <ChevronsDownUp size={18} strokeWidth={2} className="shrink-0" />
      )}
    </button>
  );
}
