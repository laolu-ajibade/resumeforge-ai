"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  X,
  Mail,
  Sparkles,
  Copy,
  Check,
  Loader2,
  ExternalLink,
  Download,
  Paperclip,
  AlertTriangle,
} from "lucide-react";
import { JobDescriptionToggle } from "./JobDescriptionToggle";
import { ApplicationEmailDraft, EmailProvider, ResumeData } from "../types";

const DEFAULT_EMAIL_PROVIDER: EmailProvider = "gmail";

function buildComposeUrl(
  provider: EmailProvider,
  to: string,
  subject: string,
  body: string,
): string {
  const encTo = encodeURIComponent(to.trim());
  const encSub = encodeURIComponent(subject);
  const encBody = encodeURIComponent(body);

  switch (provider) {
    case "gmail":
      return `https://mail.google.com/mail/?view=cm&fs=1&to=${encTo}&su=${encSub}&body=${encBody}`;
    case "outlook":
      return `https://outlook.live.com/mail/0/deeplink/compose?to=${encTo}&subject=${encSub}&body=${encBody}`;
    case "yahoo":
      return `https://compose.mail.yahoo.com/?to=${encTo}&subject=${encSub}&body=${encBody}`;
    case "default":
    default:
      return `mailto:${encTo}?subject=${encSub}&body=${encBody}`;
  }
}

export function SendEmailModal({
  isOpen,
  onClose,
  resume,
  coverLetterContent,
  jobDescription,
  draft,
  onUpdateDraft,
  onDownloadAttachments,
  onNotify,
}: {
  isOpen: boolean;
  onClose: () => void;
  resume: ResumeData;
  coverLetterContent?: string;
  jobDescription?: string;
  draft: ApplicationEmailDraft;
  onUpdateDraft: (updates: Partial<ApplicationEmailDraft>) => void;
  onDownloadAttachments: () => Promise<void>;
  onNotify?: (message: string) => void;
}) {
  const provider: EmailProvider = DEFAULT_EMAIL_PROVIDER;
  const { recipient, subject, body } = draft;
  const effectiveJobDescription =
    draft.jobDescription !== undefined
      ? draft.jobDescription
      : jobDescription || "";
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const variationRef = useRef(0);
  const bodyRef = useRef("");
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    bodyRef.current = body;
  }, [body]);

  const hasCoverLetter = Boolean(
    coverLetterContent && coverLetterContent.trim().length > 0,
  );

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    const currentVariation = variationRef.current;
    variationRef.current += 1;
    try {
      const res = await fetch("/api/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume,
          coverLetterContent,
          jobDescription: effectiveJobDescription,
          variation: currentVariation,
          previousBody: bodyRef.current || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res
          .json()
          .catch(() => ({ error: "Could not generate email" }));
        throw new Error(err.error || "Could not generate email");
      }
      const data = await res.json();
      const missingInfo = Array.isArray(data.missingInfo)
        ? data.missingInfo
        : [];
      const nextDraft: Partial<ApplicationEmailDraft> = {
        subject: data.subject || "",
        body: data.body || "",
        missingInfo,
      };
      if (!recipient.trim() && data.suggestedRecipient) {
        nextDraft.recipient = data.suggestedRecipient;
      }
      onUpdateDraft(nextDraft);
      if (missingInfo.length > 0) {
        onNotify?.(
          "Some job description questions need your input before sending.",
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate email",
      );
    } finally {
      setIsGenerating(false);
    }
  }, [
    resume,
    coverLetterContent,
    effectiveJobDescription,
    recipient,
    onUpdateDraft,
    onNotify,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (!bodyRef.current.trim() && !draft.subject.trim()) {
      handleGenerate();
    }
    // Only auto-draft on modal open when no draft exists yet
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleCopyBody() {
    if (!body.trim()) return;
    try {
      await navigator.clipboard.writeText(
        subject.trim() ? `Subject: ${subject}\n\n${body}` : body,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("Could not copy email text.");
    }
  }

  function handleOpenEmail() {
    setErrorMsg(null);
    const composeUrl = buildComposeUrl(provider, recipient, subject, body);
    if (provider === "default") {
      window.location.href = composeUrl;
    } else {
      window.open(composeUrl, "_blank", "noopener,noreferrer");
    }
    onNotify?.(
      hasCoverLetter
        ? "Email opened. Remember to attach your Resume and Cover Letter if needed."
        : "Email opened. Remember to attach your Resume if needed.",
    );
  }

  async function handleDownloadPdfs() {
    if (isDownloading) return;
    setIsDownloading(true);
    setErrorMsg(null);
    try {
      await onDownloadAttachments();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not download PDFs",
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-email-title"
      onMouseDown={e => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={e => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="w-full max-w-xl bg-white border border-[#E4E4E7] rounded-xl flex flex-col max-h-[94dvh] sm:max-h-[92vh] overflow-hidden"
        style={{ boxShadow: "0 20px 40px rgba(0, 0, 0, 0.12)" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#E4E4E7] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <h2
              id="send-email-title"
              className="text-sm font-bold text-[#18181B] font-display truncate"
            >
              Apply via Email
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating}
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF] flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{isGenerating ? "Drafting..." : "Regenerate"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Apply via Email modal"
              className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 flex flex-col gap-3.5">
          {errorMsg && (
            <div className="bg-red-50 text-red-700 text-xs px-3 py-2 rounded-lg border border-red-200">
              {errorMsg}
            </div>
          )}

          {/* Recipient */}
          <div className="flex flex-col gap-1 shrink-0">
            <label
              htmlFor="email-recipient"
              className="text-[11px] font-semibold text-[#52525B] uppercase tracking-wider"
            >
              To
            </label>
            <input
              id="email-recipient"
              type="email"
              value={recipient}
              onChange={e => onUpdateDraft({ recipient: e.target.value })}
              placeholder="hiring@company.com"
              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
            />
          </div>

          {/* Optional Target Job Description */}
          <JobDescriptionToggle
            id="email-job-description"
            value={effectiveJobDescription}
            onChange={value => onUpdateDraft({ jobDescription: value })}
            placeholder="Paste the job description here to tailor your email to the role..."
          />

          {/* Subject */}
          <div className="flex flex-col gap-1 shrink-0">
            <label
              htmlFor="email-subject"
              className="text-[11px] font-semibold text-[#52525B] uppercase tracking-wider"
            >
              Subject
            </label>
            <input
              id="email-subject"
              type="text"
              value={subject}
              onChange={e => onUpdateDraft({ subject: e.target.value })}
              placeholder="Application subject line..."
              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
            />
          </div>

          {/* Insufficient Info Notification for JD Rules */}
          {Array.isArray(draft.missingInfo) && draft.missingInfo.length > 0 && (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3.5 py-2.5 flex items-start justify-between gap-2.5 text-xs shrink-0"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="font-bold text-amber-950">
                    Your resume is missing details requested by this job:
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-amber-900 leading-relaxed">
                    {draft.missingInfo.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateDraft({ missingInfo: [] })}
                title="Dismiss notice"
                aria-label="Dismiss missing details notice"
                className="p-1 rounded text-amber-700 hover:bg-amber-100 hover:text-amber-950 transition shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Body */}
          <div className="flex flex-col gap-1 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="email-body"
                className="text-[11px] font-semibold text-[#52525B] uppercase tracking-wider"
              >
                Email Body
              </label>
              <button
                type="button"
                onClick={handleCopyBody}
                disabled={!body.trim()}
                className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              id="email-body"
              rows={7}
              value={body}
              onChange={e => onUpdateDraft({ body: e.target.value })}
              placeholder={
                isGenerating
                  ? "Drafting your application email..."
                  : "Write or edit your email message..."
              }
              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-3 text-xs font-medium text-[#18181B] leading-relaxed focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition resize-y"
            />
          </div>

          {/* Friendly Attachment Tip */}
          <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#1E3A8A] shrink-0">
            <Paperclip className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span className="leading-relaxed">
              Quick tip: Grab your {hasCoverLetter ? "PDFs" : "PDF"} below, then
              attach your{" "}
              <strong>Resume{hasCoverLetter ? " and Cover Letter" : ""}</strong>{" "}
              in your email window.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#E4E4E7] bg-[#FAFAFA] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownloadPdfs}
              disabled={isDownloading}
              className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-semibold text-[#18181B] transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#52525B]" />
              )}
              <span>
                {isDownloading
                  ? "Downloading..."
                  : hasCoverLetter
                    ? "Download PDFs"
                    : "Download PDF"}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="sm:hidden min-h-[44px] px-4 py-2 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-semibold text-[#18181B] transition cursor-pointer flex items-center justify-center"
            >
              Cancel
            </button>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex min-h-[40px] px-4 py-2 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-semibold text-[#18181B] transition cursor-pointer items-center justify-center"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleOpenEmail}
              disabled={isGenerating}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold font-display shadow-docu-subtle transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Email</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
