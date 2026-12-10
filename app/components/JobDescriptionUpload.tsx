"use client";

import React, { useRef, useState } from "react";
import { FileText, Loader2, Paperclip, X } from "lucide-react";

export const ACCEPTED_JD_FILE_TYPES =
  ".pdf,.doc,.docx,.txt,.md,image/png,image/jpeg,image/webp";

export function useJobDescriptionUpload(onExtracted: (text: string) => void) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  async function processFile(file: File) {
    setIsExtracting(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/extract-jd", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.text) {
        throw new Error(
          data?.error || "Could not extract job description from this file.",
        );
      }
      onExtracted(data.text);
      setAttachedFileName(data.fileName || file.name);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Could not extract job description from this file.",
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    processFile(file);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    if (!isExtracting) setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    if (isExtracting) return;
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function clearAttachment() {
    setAttachedFileName(null);
    setUploadError(null);
  }

  return {
    fileInputRef,
    isExtracting,
    attachedFileName,
    uploadError,
    isDragging,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    openFilePicker,
    clearAttachment,
  };
}

export function JobDescriptionAttachButton({
  isExtracting,
  onClick,
  compact = false,
}: {
  isExtracting: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isExtracting}
      title="Attach job description (PDF, DOC/DOCX, TXT, or Image)"
      aria-label="Attach job description file"
      className={`${
        compact ? "px-2 py-1" : "px-2.5 py-1"
      } text-[11px] font-semibold text-[#18181B] bg-[#F4F4F5] hover:bg-[#E4E4E7] border border-[#E4E4E7] rounded-lg transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shrink-0`}
    >
      {isExtracting ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
      ) : (
        <Paperclip className="w-3.5 h-3.5 text-[#52525B]" />
      )}
      <span>{isExtracting ? "Extracting..." : "Attach File"}</span>
    </button>
  );
}

export function JobDescriptionUploadStatus({
  attachedFileName,
  uploadError,
  onClear,
}: {
  attachedFileName: string | null;
  uploadError: string | null;
  onClear: () => void;
}) {
  if (!attachedFileName && !uploadError) return null;

  return (
    <div className="flex flex-col gap-1.5">
      {uploadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700"
        >
          <span className="min-w-0 break-words">{uploadError}</span>
          <button
            type="button"
            onClick={onClear}
            aria-label="Dismiss upload error"
            className="p-0.5 rounded text-red-600 hover:bg-red-100 shrink-0 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      {attachedFileName && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] text-[#1E3A8A]">
          <div className="flex items-center gap-1.5 min-w-0">
            <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <span className="font-semibold truncate">{attachedFileName}</span>
            <span className="text-[#2563EB] shrink-0">Loaded</span>
          </div>
          <button
            type="button"
            onClick={onClear}
            title="Clear attachment indicator"
            aria-label="Clear attachment indicator"
            className="p-0.5 rounded text-[#2563EB] hover:bg-[#DBEAFE] shrink-0 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
