"use client";

import React from "react";

// ============================================================================
// DocuForge Button Component
// ============================================================================
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  disabled,
  ...props
}: ButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center gap-1.5 font-display font-semibold transition-all rounded-lg select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

  const sizeClasses = {
    sm: "h-8 px-3.5 text-xs",
    md: "h-[38px] px-4 py-2 text-xs sm:text-sm font-bold",
    lg: "h-[46px] px-6 py-2.5 text-sm font-bold",
  }[size];

  const variantClasses = {
    primary:
      "bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white shadow-docu-subtle hover:shadow-docu-medium",
    secondary:
      "bg-white hover:bg-[#F4F4F5] active:scale-[0.98] text-[#18181B] border border-[#E4E4E7] hover:border-[#D4D4D8] shadow-docu-subtle",
    ghost:
      "bg-transparent hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B]",
    destructive:
      "bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.98] text-white shadow-docu-subtle",
  }[variant];

  return (
    <button
      disabled={disabled}
      className={`${baseClasses} ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ============================================================================
// DocuForge Card Component
// ============================================================================
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function Card({
  elevated = false,
  padding = "md",
  className = "",
  children,
  ...props
}: CardProps) {
  const padClasses = {
    none: "",
    sm: "p-3 sm:p-4",
    md: "p-4 sm:p-5",
    lg: "p-6",
  }[padding];

  const shadowClasses = elevated
    ? "shadow-docu-medium border border-[#E4E4E7]"
    : "shadow-docu-subtle border border-[#E4E4E7] hover:shadow-docu-medium";

  return (
    <div
      className={`bg-white rounded-lg transition-all duration-200 ${shadowClasses} ${padClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

// ============================================================================
// DocuForge Input Component
// ============================================================================
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = "", id, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1 w-full text-left">
      {label && (
        <label
          htmlFor={id}
          className="text-xs font-semibold text-[#52525B] font-display"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full bg-white border ${
          error ? "border-[#DC2626]" : "border-[#E4E4E7] hover:border-[#D4D4D8]"
        } focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-lg px-3 py-2 text-xs text-[#18181B] placeholder:text-[#71717A] focus:outline-none transition ${className}`}
        {...props}
      />
      {error && <span className="text-[11px] text-[#DC2626]">{error}</span>}
    </div>
  );
}

// ============================================================================
// DocuForge Segmented Control
// ============================================================================
export interface SegmentedControlProps<T extends string> {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`flex items-center bg-[#F4F4F5] border border-[#E4E4E7] p-1 rounded-lg text-xs font-semibold select-none ${className}`}
    >
      {options.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              isSelected
                ? "bg-white text-[#18181B] shadow-docu-subtle font-bold"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// DocuForge Empty State
// ============================================================================
export interface EmptyStateProps {
  message: string;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  message,
  actionText,
  onAction,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`text-center py-8 text-[#52525B] text-xs border border-dashed border-[#E4E4E7] rounded-lg p-6 bg-[#FAFAFA] flex flex-col items-center justify-center gap-2.5 ${className}`}
    >
      <span>{message}</span>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="text-[#2563EB] hover:text-[#1D4ED8] font-bold text-xs cursor-pointer hover:underline"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}

