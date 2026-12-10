"use client";

import { useState, useEffect } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Copy,
  Download,
  Loader2,
  ShieldCheck,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useStore } from "../store";
import {
  JOB_FIT_MIN_THRESHOLD,
  JobFitCheckResult,
  JobTailorResult,
  TailoredBulletDiff,
} from "../types";
import { buildInterviewPrepDocumentHtml } from "../lib/interviewPrepPdf";
import {
  ACCEPTED_JD_FILE_TYPES,
  JobDescriptionAttachButton,
  JobDescriptionUploadStatus,
  useJobDescriptionUpload,
} from "./JobDescriptionUpload";

interface JobTailorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenHiringTeam?: (context: {
    companyName: string;
    targetRole: string;
    jobDescription: string;
    appId?: string;
  }) => void;
}

export function JobTailorModal({ isOpen, onClose, onOpenHiringTeam }: JobTailorModalProps) {
  const {
    data,
    applyTailoredHeadline,
    applyTailoredSummary,
    applyTailoredBullet,
    applyTailoredSkills,
    applyAllTailored,
    saveJobApplication,
    coverLetter,
    setCoverLetter,
  } = useStore();

  const [step, setStep] = useState<"input" | "review">("input");
  const [jobDescription, setJobDescription] = useState(
    coverLetter?.jobDescription || "",
  );
  const [targetRole, setTargetRole] = useState(data?.basics?.headline || "");
  const [companyName, setCompanyName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<"checking" | "tailoring" | null>(null);
  const [isRoleFitCollapsed, setIsRoleFitCollapsed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fitCheckResult, setFitCheckResult] = useState<JobFitCheckResult | null>(null);
  const [tailorResult, setTailorResult] = useState<JobTailorResult | null>(null);

  const {
    fileInputRef: jdFileInputRef,
    isExtracting: isExtractingJd,
    attachedFileName: attachedJdFileName,
    uploadError: jdUploadError,
    isDragging: isDraggingJd,
    handleFileChange: handleJdFileChange,
    handleDragOver: handleJdDragOver,
    handleDragLeave: handleJdDragLeave,
    handleDrop: handleJdDrop,
    openFilePicker: openJdFilePicker,
    clearAttachment: clearJdAttachment,
  } = useJobDescriptionUpload(text => {
    setJobDescription(text);
    setFitCheckResult(null);
  });

  // Granular apply tracking
  const [appliedHeadline, setAppliedHeadline] = useState(false);
  const [appliedSummary, setAppliedSummary] = useState(false);
  const [appliedBullets, setAppliedBullets] = useState<Record<string, boolean>>({});
  const [appliedSkills, setAppliedSkills] = useState(false);
  const [addedSkillMap, setAddedSkillMap] = useState<Record<string, boolean>>({});
  const [allApplied, setAllApplied] = useState(false);
  const [copiedQuestionIdx, setCopiedQuestionIdx] = useState<number | null>(null);
  const [copiedAllQuestions, setCopiedAllQuestions] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfExportSuccess, setPdfExportSuccess] = useState(false);

  // Clear local JD state when store coverLetter.jobDescription is reset
  useEffect(() => {
    if (!coverLetter?.jobDescription) {
      setJobDescription("");
      setFitCheckResult(null);
      setTailorResult(null);
      setStep("input");
      clearJdAttachment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverLetter?.jobDescription]);

  // Sync targetRole default with headline when modal opens
  useEffect(() => {
    if (isOpen && !targetRole && data?.basics?.headline) {
      setTargetRole(data.basics.headline);
    }
  }, [isOpen, data?.basics?.headline, targetRole]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen && !isLoading) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  async function handlePasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setJobDescription(text);
      }
    } catch {
      // Fallback if clipboard API is blocked
    }
  }

  async function handleCopyQuestion(question: string, index: number) {
    try {
      await navigator.clipboard.writeText(question);
      setCopiedQuestionIdx(index);
      setTimeout(() => {
        setCopiedQuestionIdx((cur) => (cur === index ? null : cur));
      }, 2000);
    } catch {
      // Fallback if clipboard API is blocked
    }
  }

  async function handleCopyAllQuestions() {
    if (!tailorResult?.likelyInterviewQuestions?.length) return;
    const formatted = tailorResult.likelyInterviewQuestions
      .map(
        (q, i) =>
          `${i + 1}. [${q.category.toUpperCase()}] ${q.question}\n   What they evaluate: ${q.whatTheyAreLookingFor}`
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedAllQuestions(true);
      setTimeout(() => setCopiedAllQuestions(false), 2000);
    } catch {
      // Fallback if clipboard API is blocked
    }
  }

  async function handleDownloadQuestionsPdf() {
    if (!tailorResult?.likelyInterviewQuestions?.length || isExportingPdf) return;

    setIsExportingPdf(true);
    setPdfExportSuccess(false);

    try {
      const html = buildInterviewPrepDocumentHtml({
        questions: tailorResult.likelyInterviewQuestions,
        targetRole: targetRole || tailorResult.targetRole || data.basics.headline,
        companyName: companyName || undefined,
        candidateName: data.basics.fullName || undefined,
      });

      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Export failed" }));
        throw new Error(err.error || "Export failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeCompany = companyName ? companyName.trim().replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, "_") : "Role";
      const safeRole = (targetRole || "Interview").trim().replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, "_");
      a.download = `${safeCompany}_${safeRole}_Interview_Questions.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setPdfExportSuccess(true);
      setTimeout(() => {
        setPdfExportSuccess(false);
      }, 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to download interview questions PDF.";
      setErrorMessage(msg);
    } finally {
      setIsExportingPdf(false);
    }
  }

  async function runTailor(calibratedFitScore?: number) {
    setIsLoading(true);
    setLoadingStage("tailoring");
    setErrorMessage(null);

    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: data,
          jobDescription: jobDescription.trim(),
          targetRole: targetRole.trim() || undefined,
          companyName: companyName.trim() || undefined,
          fitScore: calibratedFitScore ?? fitCheckResult?.fitScore,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to analyze and tailor resume.");
      }

      const result: JobTailorResult = await res.json();
      setTailorResult(result);
      setAppliedHeadline(false);
      setAppliedSummary(false);
      setAppliedBullets({});
      setAppliedSkills(false);
      setAllApplied(false);
      setCopiedQuestionIdx(null);
      setCopiedAllQuestions(false);
      setIsRoleFitCollapsed(false);
      setStep("review");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Tailoring failed. Please try again.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
      setLoadingStage(null);
    }
  }

  async function handleSubmitTailor() {
    if (jobDescription.trim().length < 30) {
      setErrorMessage("Please paste a complete job description (at least 30 characters).");
      return;
    }

    setCoverLetter({ jobDescription: jobDescription.trim() });

    if (fitCheckResult) {
      await runTailor(fitCheckResult.fitScore);
      return;
    }

    setIsLoading(true);
    setLoadingStage("checking");
    setErrorMessage(null);

    try {
      const fitRes = await fetch("/api/fit-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: data,
          jobDescription: jobDescription.trim(),
        }),
      });

      if (!fitRes.ok) {
        const err = await fitRes.json().catch(() => ({}));
        throw new Error(err.error || "Could not check resume fit.");
      }

      const fitResult: JobFitCheckResult = await fitRes.json();
      setFitCheckResult(fitResult);

      if (fitResult.fitScore < JOB_FIT_MIN_THRESHOLD) {
        setIsLoading(false);
        setLoadingStage(null);
        return;
      }

      await runTailor(fitResult.fitScore);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Fit check failed. Please try again.";
      setErrorMessage(msg);
      setIsLoading(false);
      setLoadingStage(null);
    }
  }

  function handleApplyHeadline() {
    const hl = tailorResult?.tailoredHeadline || tailorResult?.targetRole;
    if (!hl) return;
    applyTailoredHeadline(hl);
    setAppliedHeadline(true);
  }

  function handleApplySummary() {
    if (!tailorResult?.tailoredSummary) return;
    applyTailoredSummary(tailorResult.tailoredSummary);
    setAppliedSummary(true);
  }

  function handleApplyBullet(bullet: TailoredBulletDiff, index: number) {
    applyTailoredBullet(bullet.id, bullet.original, bullet.suggested);
    setAppliedBullets((prev) => ({ ...prev, [`${bullet.id}-${index}`]: true }));
  }

  function isSkillAdded(skillName: string): boolean {
    if (addedSkillMap[skillName] || appliedSkills) return true;
    const lower = skillName.trim().toLowerCase();
    return data.skills.some((cat) =>
      cat.items.some((item) => item.trim().toLowerCase() === lower)
    );
  }

  function handleApplySingleSkill(skill: string) {
    if (isSkillAdded(skill)) return;
    applyTailoredSkills([skill]);
    setAddedSkillMap((prev) => ({ ...prev, [skill]: true }));
  }

  function handleApplySkills() {
    if (!tailorResult?.suggestedSkillsToAdd) return;
    const unadded = tailorResult.suggestedSkillsToAdd.filter((s) => !isSkillAdded(s));
    if (unadded.length > 0) {
      applyTailoredSkills(unadded);
    }
    const newMap: Record<string, boolean> = { ...addedSkillMap };
    tailorResult.suggestedSkillsToAdd.forEach((s) => {
      newMap[s] = true;
    });
    setAddedSkillMap(newMap);
    setAppliedSkills(true);
  }

  function handleApplyAll() {
    if (!tailorResult) return;
    applyAllTailored(tailorResult);
    setAppliedHeadline(true);
    setAppliedSummary(true);
    const allB: Record<string, boolean> = {};
    tailorResult.tailoredBullets.forEach((b, i) => {
      allB[`${b.id}-${i}`] = true;
    });
    setAppliedBullets(allB);
    const newMap: Record<string, boolean> = { ...addedSkillMap };
    tailorResult.suggestedSkillsToAdd.forEach((s) => {
      newMap[s] = true;
    });
    setAddedSkillMap(newMap);
    setAppliedSkills(true);
    setAllApplied(true);
  }

  function handleSaveAndFindHiringTeam() {
    const appId = saveJobApplication({
      companyName: companyName.trim() || "Target Company",
      targetRole: targetRole.trim() || data.basics.headline || "Target Role",
      jobDescription: jobDescription.trim(),
      tailorResult: tailorResult || undefined,
    });
    onClose();
    if (onOpenHiringTeam) {
      onOpenHiringTeam({
        companyName: companyName.trim() || "Target Company",
        targetRole: targetRole.trim() || data.basics.headline || "Target Role",
        jobDescription: jobDescription.trim(),
        appId,
      });
    }
  }

  const effectiveHeadline = tailorResult?.tailoredHeadline || tailorResult?.targetRole;
  const isHeadlineAligned = Boolean(
    effectiveHeadline &&
    effectiveHeadline.trim().toLowerCase() === (data.basics.headline || "").trim().toLowerCase()
  );

  const isSummaryAligned = Boolean(
    tailorResult?.tailoredSummary &&
    tailorResult.tailoredSummary.trim() === (data.basics.summary || "").trim()
  );

  const hasRemainingResumeChanges = Boolean(
    tailorResult &&
      !allApplied &&
      ((!isHeadlineAligned && !appliedHeadline && Boolean(effectiveHeadline)) ||
        (!isSummaryAligned && !appliedSummary && Boolean(tailorResult.tailoredSummary)) ||
        (tailorResult.tailoredBullets.length > 0 &&
          tailorResult.tailoredBullets.some((b, i) => !appliedBullets[`${b.id}-${i}`])))
  );

  const allSkillsAdded = Boolean(
    tailorResult?.suggestedSkillsToAdd &&
      tailorResult.suggestedSkillsToAdd.length > 0 &&
      tailorResult.suggestedSkillsToAdd.every((s) => isSkillAdded(s))
  );

  const isLowFitView =
    step === "input" &&
    Boolean(fitCheckResult && fitCheckResult.fitScore < JOB_FIT_MIN_THRESHOLD);

  const fitScore = fitCheckResult?.fitScore ?? 0;
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (Math.min(100, Math.max(0, fitScore)) / 100) * ringCircumference;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-[#18181B]/60 backdrop-blur-xs">
      <div
        className="relative w-full max-w-3xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col bg-white rounded-xl border border-[#E4E4E7] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{ boxShadow: "0 24px 48px rgba(24, 24, 27, 0.14)" }}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[#E4E4E7] bg-[#FAFAFA]">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex items-center justify-center w-9 h-9 rounded-xl shrink-0 ${
                isLowFitView
                  ? "bg-[#FFF7ED] text-[#EA580B] border border-[#FED7AA]"
                  : "bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]"
              }`}
            >
              {isLowFitView ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <Target className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#18181B] font-display truncate">
                {isLowFitView
                  ? "Role Fit Assessment"
                  : "Tailor Resume to Target Job"}
              </h2>
              <p className="text-xs text-[#52525B] truncate">
                {isLowFitView
                  ? `Comparing your resume against ${targetRole.trim() || "this target role"}`
                  : step === "input"
                    ? "Check role fit and align your resume with target job requirements."
                    : `Natural domain alignment for ${tailorResult?.targetRole || "target role"}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5"
          onScroll={e => {
            if (step !== "review") return;
            const top = e.currentTarget.scrollTop;
            if (top > 36 && !isRoleFitCollapsed) {
              setIsRoleFitCollapsed(true);
            } else if (top <= 8 && isRoleFitCollapsed) {
              setIsRoleFitCollapsed(false);
            }
          }}
        >
          {errorMessage && (
            <div className="p-3.5 bg-[#FDF2F2] border border-[#F8B4B4] rounded-xl text-xs font-medium text-[#9B1C1C] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div className="flex-1">{errorMessage}</div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-[#9B1C1C] hover:opacity-75 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === "input" ? (
            isLowFitView && fitCheckResult ? (
              /* STEP 1B: Dedicated Low-Fit Assessment View (Form hidden) */
              <div className="space-y-5">
                {/* Hero Fit Score Card */}
                <div className="p-5 bg-[#FFF7ED] border border-[#FED7AA] rounded-xl flex flex-col sm:flex-row items-center gap-5">
                  <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                      <circle
                        cx="40"
                        cy="40"
                        r={ringRadius}
                        stroke="#FFEDD5"
                        strokeWidth="7"
                        fill="transparent"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r={ringRadius}
                        stroke="#EA580B"
                        strokeWidth="7"
                        fill="transparent"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-lg font-extrabold text-[#9A3412] font-display leading-none">
                        {fitScore}%
                      </span>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#C2410C] mt-0.5">
                        Match
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-center sm:text-left">
                    <h3 className="text-sm sm:text-base font-bold text-[#9A3412] font-display">
                      We don&apos;t think this role is a strong fit
                    </h3>
                    <p className="text-xs text-[#7C2D12] leading-relaxed">
                      Because the match is below {JOB_FIT_MIN_THRESHOLD}%, we skipped tailoring so your resume stays authentic and focused on your actual experience.
                    </p>
                  </div>
                </div>

                {/* Fit Summary */}
                {fitCheckResult.summary && (
                  <div className="p-4 bg-white border border-[#E4E4E7] rounded-xl space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                      Assessment Summary
                    </span>
                    <p className="text-xs text-[#18181B] leading-relaxed">
                      {fitCheckResult.summary}
                    </p>
                  </div>
                )}

                {/* Key Gaps Grid */}
                {fitCheckResult.keyGaps.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] block">
                      Key Gaps Identified
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {fitCheckResult.keyGaps.map((gap, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 text-[#EA580B] shrink-0 mt-0.5" />
                          <span className="text-xs text-[#18181B] leading-snug">
                            {gap}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* STEP 1A: Clean Job Input Form */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1.5 font-display">
                      Target Role (Optional)
                    </label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Senior Operations Director"
                      className="w-full px-3.5 py-2.5 text-xs font-medium bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1.5 font-display">
                      Company Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Stripe, Airbnb"
                      className="w-full px-3.5 py-2.5 text-xs font-medium bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div
                  onDragOver={handleJdDragOver}
                  onDragLeave={handleJdDragLeave}
                  onDrop={handleJdDrop}
                  className="flex flex-col gap-2"
                >
                  <input
                    ref={jdFileInputRef}
                    type="file"
                    accept={ACCEPTED_JD_FILE_TYPES}
                    onChange={handleJdFileChange}
                    className="hidden"
                  />
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] font-display">
                      Job Description
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#71717A] tabular-nums">
                        {jobDescription.length} chars
                      </span>
                      <JobDescriptionAttachButton
                        isExtracting={isExtractingJd}
                        onClick={openJdFilePicker}
                      />
                      <button
                        type="button"
                        onClick={handlePasteClipboard}
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition cursor-pointer flex items-center gap-1.5"
                      >
                        <ClipboardPaste className="w-3.5 h-3.5" />
                        <span>Paste</span>
                      </button>
                    </div>
                  </div>

                  <JobDescriptionUploadStatus
                    attachedFileName={attachedJdFileName}
                    uploadError={jdUploadError}
                    onClear={clearJdAttachment}
                  />

                  <textarea
                    value={jobDescription}
                    onChange={(e) => {
                      setJobDescription(e.target.value);
                      if (fitCheckResult) setFitCheckResult(null);
                    }}
                    placeholder={
                      isDraggingJd
                        ? "Drop PDF, DOC/DOCX, TXT, or image here..."
                        : "Paste the full job posting here or attach a PDF, DOC/DOCX, TXT, or screenshot..."
                    }
                    rows={9}
                    className={`w-full p-3.5 text-xs leading-relaxed border rounded-xl text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:bg-white placeholder:text-[#71717A] transition resize-y ${
                      isDraggingJd
                        ? "bg-[#EFF6FF] border-dashed border-[#2563EB]"
                        : "bg-[#FAFAFA] border-[#E4E4E7]"
                    }`}
                  />
                </div>

                <div className="px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-[11px] text-[#52525B] flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span>
                    We check role fit first and only reframe your authentic experience—no fabricated skills or keyword stuffing.
                  </span>
                </div>
              </div>
            )
          ) : (
            /* STEP 2: Tailoring Review & Diff Cards */
            tailorResult && (() => {
              const beforeScore = tailorResult.matchScoreBefore;
              const afterScore = tailorResult.matchScoreAfter;
              return (
              <div className="space-y-6">
                {/* Collapsible Sticky Role Fit Header */}
                <div className="sticky top-0 z-10 p-3.5 sm:p-4 bg-[#FAFAFA]/95 backdrop-blur-xs border border-[#E4E4E7] rounded-xl shadow-docu-subtle space-y-3">
                  {/* Compact Header Bar (Always Visible) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRoleFitCollapsed(prev => !prev)}
                      aria-expanded={!isRoleFitCollapsed}
                      className="flex items-center gap-2 text-left cursor-pointer group min-w-0"
                    >
                      <span className="p-1 rounded-md bg-white border border-[#E4E4E7] text-[#52525B] group-hover:text-[#18181B] transition shrink-0">
                        {isRoleFitCollapsed ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronUp className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <span className="text-xs font-bold text-[#18181B] font-display">
                        Role Fit
                      </span>
                      {isRoleFitCollapsed && (
                        <span className="text-xs font-semibold text-[#52525B] truncate">
                          {beforeScore}% →{" "}
                          <span className="text-[#16A34A] font-bold">
                            {afterScore}%
                          </span>{" "}
                          (+{afterScore - beforeScore}%)
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setStep("input")}
                      className="text-xs text-[#2563EB] hover:underline font-semibold cursor-pointer shrink-0"
                    >
                      Edit Job Description
                    </button>
                  </div>

                  {!isRoleFitCollapsed && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <div className="px-3 py-1.5 bg-[#F4F4F5] border border-[#CBD5E1] rounded-lg text-center">
                              <span className="block text-[10px] uppercase font-bold text-[#64748B]">
                                Role Fit
                              </span>
                              <span className="text-sm font-bold text-[#334155]">
                                {beforeScore}%
                              </span>
                            </div>
                            <span className="text-[#94A3B8] font-bold">➔</span>
                            <div className="px-3 py-1.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-center">
                              <span className="block text-[10px] uppercase font-bold text-[#166534]">Target Match</span>
                              <span className="text-sm font-bold text-[#16A34A]">
                                {afterScore}%
                              </span>
                            </div>
                          </div>
                          <div className="hidden sm:block h-8 w-[1px] bg-[#E4E4E7]" />
                          <div className="text-xs text-[#52525B]">
                            <span className="font-bold text-[#18181B]">
                              +{afterScore - beforeScore}% Market &amp; Role Alignment
                            </span>
                            <p className="text-[11px] text-[#64748B]">
                              Elevated domain positioning without awkward keyword stuffing.
                            </p>
                          </div>
                        </div>
                      </div>

                      {fitCheckResult && (fitCheckResult.summary || fitCheckResult.keyGaps.length > 0) && (
                        <div className="p-3 bg-white border border-[#E4E4E7] rounded-lg text-xs text-[#18181B] space-y-2">
                          {fitCheckResult.summary && (
                            <p className="text-[11px] text-[#3F3F46] leading-relaxed">
                              <span className="font-bold text-[#18181B]">Fit Review: </span>
                              {fitCheckResult.summary}
                            </p>
                          )}
                          {fitCheckResult.keyGaps.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="font-semibold text-[#52525B]">Key Gaps:</span>
                              {fitCheckResult.keyGaps.map((gap, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded bg-[#FFF7ED] border border-[#FED7AA] text-[#9A3412]"
                                >
                                  {gap}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {tailorResult.strategicAdvice && (
                        <div className="p-3 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg text-xs text-[#1E3A8A] flex items-start gap-2">
                          <span className="text-sm">💡</span>
                          <div>
                            <span className="font-bold">Interview Strategy: </span>
                            {tailorResult.strategicAdvice}
                          </div>
                        </div>
                      )}

                      {tailorResult.isUpToPar && (
                        <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-xs text-[#166534] space-y-0.5">
                          <div className="font-bold flex items-center gap-1.5 font-display text-[#14532D]">
                            <span>✓</span> Resume Already Up to Par
                          </div>
                          <p className="text-[11px] text-[#15803D] leading-relaxed">
                            {tailorResult.upToParReasoning ||
                              "Your authentic career background already strongly aligns with this job posting. We avoided unnecessary rewrites or artificial inflation."}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Keyword Gap Breakdown */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#18181B] uppercase tracking-wide font-display">
                    ATS Keyword Analysis
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 bg-white border border-[#E4E4E7] rounded-lg">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#166534] mb-2 font-display">
                        <span>✓</span> Matched in Your Resume ({tailorResult.matchedKeywords.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {tailorResult.matchedKeywords.length > 0 ? (
                          tailorResult.matchedKeywords.map((kw) => (
                            <span
                              key={kw}
                              className="px-2 py-0.5 text-[11px] font-medium bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] rounded-md"
                            >
                              {kw}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-[#64748B] italic">No exact matches yet</span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-[#E4E4E7] rounded-lg">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400E] mb-2 font-display">
                        <span>⚠️</span> Unmatched Skill Gaps ({tailorResult.missingKeywords.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {tailorResult.missingKeywords.length > 0 ? (
                          tailorResult.missingKeywords.map((kw) => (
                            <span
                              key={kw}
                              className="px-2 py-0.5 text-[11px] font-medium bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] rounded-md"
                              title="Mentioned in JD but not found in your resume"
                            >
                              {kw}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-[#16A34A] font-medium">
                            Full coverage! No major gaps detected.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tailored Professional Headline */}
                {effectiveHeadline && (
                  <div className="p-4 bg-white border border-[#E4E4E7] rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#18181B] font-display">
                        Tailored Professional Headline
                      </h4>
                      {isHeadlineAligned ? (
                        <span className="px-2.5 py-1 text-xs font-semibold bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] rounded-lg">
                          Already Aligned ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyHeadline}
                          disabled={appliedHeadline}
                          className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
                            appliedHeadline
                              ? "bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]"
                              : "bg-[#2563EB] text-white hover:bg-[#1E40AF]"
                          }`}
                        >
                          {appliedHeadline ? "Applied ✓" : "Apply Headline"}
                        </button>
                      )}
                    </div>

                    {isHeadlineAligned ? (
                      <p className="text-[11px] text-[#52525B] leading-relaxed">
                        Your existing professional headline already aligns with this target position.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                        <div className="p-3 bg-[#FAFAFA] border border-[#E2E8F0] rounded-lg">
                          <span className="block text-[10px] uppercase font-bold text-[#64748B] mb-1">
                            Current Headline
                          </span>
                          <p className="text-[#475569] leading-relaxed text-[11px]">
                            {data.basics.headline || "No headline currently set."}
                          </p>
                        </div>
                        <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg">
                          <span className="block text-[10px] uppercase font-bold text-[#166534] mb-1">
                            Target Tailored Headline
                          </span>
                          <p className="text-[#15803D] leading-relaxed text-[11px] font-medium">
                            {effectiveHeadline}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Tailored Professional Summary */}
                {tailorResult.tailoredSummary && (
                  <div className="p-4 bg-white border border-[#E4E4E7] rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#18181B] font-display">
                        Tailored Professional Summary
                      </h4>
                      {isSummaryAligned ? (
                        <span className="px-2.5 py-1 text-xs font-semibold bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] rounded-lg">
                          Already Aligned ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplySummary}
                          disabled={appliedSummary}
                          className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
                            appliedSummary
                              ? "bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]"
                              : "bg-[#2563EB] text-white hover:bg-[#1E40AF]"
                          }`}
                        >
                          {appliedSummary ? "Applied ✓" : "Apply Summary"}
                        </button>
                      )}
                    </div>

                    {isSummaryAligned ? (
                      <p className="text-[11px] text-[#52525B] leading-relaxed">
                        Your existing summary already closely matches the target job responsibilities. No edits were needed to avoid unnecessary alterations.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                        <div className="p-3 bg-[#FAFAFA] border border-[#E2E8F0] rounded-lg">
                          <span className="block text-[10px] uppercase font-bold text-[#64748B] mb-1">
                            Current Summary
                          </span>
                          <p className="text-[#475569] leading-relaxed text-[11px]">
                            {data.basics.summary || "No summary currently set."}
                          </p>
                        </div>
                        <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg">
                          <span className="block text-[10px] uppercase font-bold text-[#166534] mb-1">
                            Target Tailored Summary
                          </span>
                          <p className="text-[#15803D] leading-relaxed text-[11px] font-medium">
                            {tailorResult.tailoredSummary}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Tailored Experience Highlights */}
                {tailorResult.tailoredBullets.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#18181B] uppercase tracking-wide font-display">
                        Refined Experience Highlights ({tailorResult.tailoredBullets.length})
                      </h4>
                    </div>

                    <div className="space-y-3">
                      {tailorResult.tailoredBullets.map((bullet, idx) => {
                        const isApplied = Boolean(appliedBullets[`${bullet.id}-${idx}`]);
                        return (
                          <div
                            key={`${bullet.id}-${idx}`}
                            className="p-4 bg-white border border-[#E4E4E7] rounded-lg space-y-2.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#18181B] font-display">
                                {bullet.company} — <span className="font-normal text-[#52525B]">{bullet.position}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleApplyBullet(bullet, idx)}
                                disabled={isApplied}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
                                  isApplied
                                    ? "bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]"
                                    : "bg-[#2563EB] text-white hover:bg-[#1E40AF]"
                                }`}
                              >
                                {isApplied ? "Applied ✓" : "Apply to Role"}
                              </button>
                            </div>

                            <div className="space-y-2 text-xs">
                              <div className="p-2.5 bg-[#FAFAFA] border border-[#E2E8F0] rounded-lg text-[11px] text-[#64748B]">
                                <span className="font-bold text-[#475569] block mb-0.5">Original:</span>
                                {bullet.original}
                              </div>
                              <div className="p-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-[11px] text-[#15803D] font-medium">
                                <span className="font-bold text-[#166534] block mb-0.5">Tailored Version:</span>
                                {bullet.suggested}
                              </div>
                            </div>

                            {bullet.rationale && (
                              <p className="text-[11px] text-[#52525B] italic">
                                💡 {bullet.rationale}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-white border border-[#E4E4E7] rounded-lg space-y-1">
                    <h4 className="text-xs font-bold text-[#18181B] uppercase tracking-wide font-display">
                      Experience Highlights
                    </h4>
                    <p className="text-[11px] text-[#52525B] leading-relaxed">
                      Your existing achievements and metrics already closely match the target job responsibilities. No edits were needed to avoid unnecessary alterations.
                    </p>
                  </div>
                )}

                {/* Suggested Skills to Add */}
                {tailorResult.suggestedSkillsToAdd.length > 0 && (
                  <div className="p-4 bg-white border border-[#E4E4E7] rounded-lg space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#18181B] font-display">
                        Target Core Competencies
                      </h4>
                      <button
                        type="button"
                        onClick={handleApplySkills}
                        disabled={appliedSkills || allSkillsAdded}
                        className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
                          appliedSkills || allSkillsAdded
                            ? "bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]"
                            : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                        }`}
                      >
                        {appliedSkills || allSkillsAdded ? "Added to Skills ✓" : "Add All to Skills"}
                      </button>
                    </div>

                    <p className="text-[11px] text-[#52525B]">
                      Recommended skills from the job description aligned with your career background:
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {tailorResult.suggestedSkillsToAdd.map((skill) => {
                        const isAdded = isSkillAdded(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => handleApplySingleSkill(skill)}
                            disabled={isAdded}
                            title={isAdded ? `"${skill}" is already added to skills` : `Click to add "${skill}" to skills`}
                            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition flex items-center gap-1.5 ${
                              isAdded
                                ? "bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] cursor-default"
                                : "bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] border border-[#BFDBFE] cursor-pointer"
                            }`}
                          >
                            <span>{isAdded ? "✓" : "+"}</span>
                            <span>{skill}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Likely Interview Questions */}
                {tailorResult.likelyInterviewQuestions && tailorResult.likelyInterviewQuestions.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-[#18181B] uppercase tracking-wide font-display">
                          Likely Interview Questions ({tailorResult.likelyInterviewQuestions.length})
                        </h4>
                        <p className="text-[11px] text-[#52525B]">
                          Questions likely to come up based on this role&apos;s key requirements.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={handleCopyAllQuestions}
                          title={copiedAllQuestions ? "Copied!" : "Copy All Questions"}
                          aria-label={copiedAllQuestions ? "All questions copied" : "Copy all questions"}
                          className="p-1.5 text-[#2563EB] hover:text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#D8E4FF] border border-[#BFDBFE] rounded-lg transition cursor-pointer flex items-center justify-center h-[26px] w-[26px]"
                        >
                          {copiedAllQuestions ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleDownloadQuestionsPdf}
                          disabled={isExportingPdf}
                          title={isExportingPdf ? "Generating PDF..." : pdfExportSuccess ? "PDF Downloaded!" : "Download Interview Prep Guide (PDF)"}
                          aria-label="Download Interview Prep Guide as PDF"
                          className="p-1.5 text-[#52525B] hover:text-[#18181B] bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center h-[26px] w-[26px]"
                        >
                          {isExportingPdf ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                          ) : pdfExportSuccess ? (
                            <Check className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={2.5} />
                          ) : (
                            <Download className="w-3.5 h-3.5" strokeWidth={2} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {tailorResult.likelyInterviewQuestions.map((q, idx) => {
                        const isCopied = copiedQuestionIdx === idx;
                        const categoryColor =
                          q.category === "technical"
                            ? "text-[#2563EB] bg-[#EFF6FF] border-[#CBD5E1]"
                            : q.category === "behavioral"
                            ? "text-[#854D0E] bg-[#FEF9C3] border-[#FDE047]"
                            : q.category === "situational"
                            ? "text-[#15803D] bg-[#DCFCE7] border-[#86EFAC]"
                            : "text-[#6B21A8] bg-[#F3E8FF] border-[#D8B4FE]";

                        return (
                          <div
                            key={idx}
                            className="p-3.5 bg-white border border-[#E4E4E7] rounded-lg space-y-2"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5">
                                <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#F4F4F5] text-[#18181B] text-[11px] font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <p className="text-xs font-bold text-[#18181B] leading-snug">
                                  {q.question}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <span
                                  className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${categoryColor}`}
                                >
                                  {q.category}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyQuestion(q.question, idx)}
                                  className="px-2 py-0.5 text-[11px] font-semibold text-[#52525B] hover:text-[#18181B] bg-[#F4F4F5] hover:bg-[#E2E8F0] rounded border border-[#E4E4E7] transition cursor-pointer"
                                  title="Copy question text"
                                >
                                  {isCopied ? "Copied ✓" : "Copy"}
                                </button>
                              </div>
                            </div>

                            {q.whatTheyAreLookingFor && (
                              <div className="ml-7 p-2.5 bg-[#FAFAFA] border border-[#E8EEF5] rounded-lg text-[11px] text-[#475569] leading-relaxed">
                                <span className="font-semibold text-[#18181B]">What they evaluate: </span>
                                {q.whatTheyAreLookingFor}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              );
            })()
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#E4E4E7] bg-[#FAFAFA]">
          {step === "input" ? (
            isLowFitView ? (
              <>
                <button
                  type="button"
                  onClick={() => setFitCheckResult(null)}
                  disabled={isLoading}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-semibold text-[#18181B] flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Job Description</span>
                </button>
                <button
                  type="button"
                  onClick={() => runTailor()}
                  disabled={isLoading}
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-xl bg-[#EA580B] hover:bg-[#C2410C] text-white text-xs font-bold font-display shadow-docu-subtle transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isLoading && loadingStage === "tailoring" ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Tailoring Anyway...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-white" />
                      <span>Analyze &amp; Tailor Anyway</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isLoading}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 text-xs font-semibold text-[#52525B] hover:text-[#18181B] text-center transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitTailor}
                  disabled={isLoading || jobDescription.trim().length < 30}
                  className={`w-full sm:w-auto min-h-[42px] px-5 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                    isLoading || jobDescription.trim().length < 30
                      ? "bg-[#C8D3E1] text-white cursor-not-allowed"
                      : "bg-[#2563EB] text-white hover:bg-[#1E40AF] shadow-docu-subtle"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      {loadingStage === "checking"
                        ? "Checking Resume Fit..."
                        : "Analyzing & Tailoring..."}
                    </>
                  ) : (
                    <>
                      <Target className="w-3.5 h-3.5 text-white" />
                      <span>Analyze &amp; Tailor Resume</span>
                    </>
                  )}
                </button>
              </>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep("input")}
                className="w-full sm:w-auto px-3.5 py-2 text-xs font-semibold text-[#52525B] hover:text-[#18181B] text-center transition cursor-pointer"
              >
                Back to Job Input
              </button>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {hasRemainingResumeChanges ? (
                  <button
                    type="button"
                    onClick={handleApplyAll}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-bold rounded-lg transition text-center cursor-pointer bg-[#2563EB] text-white hover:bg-[#1E40AF]"
                  >
                    Apply All Remaining Changes
                  </button>
                ) : (
                  <div className="px-3 py-1.5 bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5">
                    <span>✓</span> {allApplied ? "All Changes Applied" : "Resume Already Up to Par"}
                  </div>
                )}
                {onOpenHiringTeam && (
                  <button
                    type="button"
                    onClick={handleSaveAndFindHiringTeam}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-bold rounded-lg transition text-center cursor-pointer bg-[#2563EB] text-white hover:bg-[#1D4ED8] flex items-center justify-center gap-1.5"
                  >
                    <span>👥</span>
                    <span>Save & Find Hiring Team →</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2 text-xs font-bold bg-[#18181B] text-white hover:bg-[#27272A] rounded-lg text-center transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
