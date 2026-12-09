"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, Check, Download, Loader2, X } from "lucide-react";
import { useStore } from "../store";
import {
  JOB_FIT_MIN_THRESHOLD,
  JobFitCheckResult,
  JobTailorResult,
  TailoredBulletDiff,
} from "../types";
import { buildInterviewPrepDocumentHtml } from "../lib/interviewPrepPdf";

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
  } = useStore();

  const [step, setStep] = useState<"input" | "review">("input");
  const [jobDescription, setJobDescription] = useState("");
  const [targetRole, setTargetRole] = useState(data?.basics?.headline || "");
  const [companyName, setCompanyName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<"checking" | "tailoring" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fitCheckResult, setFitCheckResult] = useState<JobFitCheckResult | null>(null);
  const [tailorResult, setTailorResult] = useState<JobTailorResult | null>(null);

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

  async function runTailor() {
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

    setIsLoading(true);
    setLoadingStage("checking");
    setErrorMessage(null);
    setFitCheckResult(null);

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

      await runTailor();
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#18181B]/60 backdrop-blur-xs">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-white rounded-lg border border-[#E4E4E7] shadow-docu-large overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E4E7] bg-[#FAFAFA]">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] text-base font-bold">
              🎯
            </span>
            <div>
              <h2 className="text-base font-bold text-[#18181B] font-display">
                Tailor Resume to Target Job
              </h2>
              <p className="text-xs text-[#52525B]">
                {step === "input"
                  ? "Analyze any job description to naturally align your resume with core domain standards for this position and related roles in the industry."
                  : `Natural domain alignment for ${tailorResult?.targetRole || "target role"}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-3.5 bg-[#FDF2F2] border border-[#F8B4B4] rounded-lg text-xs font-medium text-[#9B1C1C] flex items-start gap-2.5">
              <span className="text-sm">⚠️</span>
              <div className="flex-1">{errorMessage}</div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-[#9B1C1C] hover:opacity-75"
              >
                ✕
              </button>
            </div>
          )}

          {step === "input" ? (
            /* STEP 1: Job Input Form */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                    Target Role / Job Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    className="w-full px-3 py-2 text-xs bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                    Company Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Stripe, Airbnb, etc."
                    className="w-full px-3 py-2 text-xs bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-[#18181B] font-display flex items-center gap-1.5">
                    Job Description Content
                    <span className="text-[11px] font-normal text-[#52525B]">(Required)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#52525B]">
                      {jobDescription.length} characters
                    </span>
                    <button
                      type="button"
                      onClick={handlePasteClipboard}
                      className="px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#D8E4FF] rounded-md transition cursor-pointer"
                    >
                      📋 Paste Clipboard
                    </button>
                  </div>
                </div>
                <textarea
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    if (fitCheckResult) setFitCheckResult(null);
                  }}
                  placeholder="Paste the full job posting here (responsibilities, required qualifications, tech stack)..."
                  rows={9}
                  className="w-full p-3 text-xs leading-relaxed bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:bg-white placeholder:text-[#52525B]/60 transition resize-y font-mono"
                />
              </div>

              {fitCheckResult && fitCheckResult.fitScore < JOB_FIT_MIN_THRESHOLD && (
                <div className="p-4 bg-[#FFF7ED] border border-[#FDBA74] rounded-lg space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-[#EA580B] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#9A3412] font-display">
                          Low Role Fit ({fitCheckResult.fitScore}% Match)
                        </div>
                        <p className="text-xs text-[#7C2D12] leading-relaxed">
                          We don&apos;t think your current resume is a strong fit for this role, so we didn&apos;t update or tweak it.
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-[#EA580B] font-display shrink-0">
                      {fitCheckResult.fitScore}%
                    </span>
                  </div>

                  {fitCheckResult.summary && (
                    <p className="text-[11px] text-[#7C2D12] leading-relaxed">
                      {fitCheckResult.summary}
                    </p>
                  )}

                  {fitCheckResult.keyGaps.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">
                        Key Gaps Found
                      </span>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#7C2D12]">
                        {fitCheckResult.keyGaps.map((gap, idx) => (
                          <li key={idx}>{gap}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setFitCheckResult(null)}
                      disabled={isLoading}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#FDBA74] bg-white hover:bg-[#FFEDD5] text-xs font-semibold text-[#9A3412] transition cursor-pointer"
                    >
                      Edit Job Description
                    </button>
                    <button
                      type="button"
                      onClick={runTailor}
                      disabled={isLoading}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#EA580B] hover:bg-[#C2410C] text-white text-xs font-bold font-display transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      {isLoading && loadingStage === "tailoring" ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Tailoring Anyway...</span>
                        </>
                      ) : (
                        <span>Analyze &amp; Tailor Anyway</span>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="p-3 bg-[#F4F4F5] border border-[#D5E2EE] rounded-lg text-xs text-[#334E68] space-y-1">
                <div className="font-bold font-display text-[#18181B] flex items-center gap-1.5">
                  <span>🛡️</span> Natural & Truth-Grounded Tailoring Guarantee
                </div>
                <p className="text-[11px] text-[#486581] leading-relaxed">
                  ResumeForge AI reframes your authentic experience to naturally match industry expectations for this role and related positions. We avoid awkward JD keyword parroting so your resume reads authentically and remains versatile across the job market.
                </p>
              </div>
            </div>
          ) : (
            /* STEP 2: Tailoring Review & Diff Cards */
            tailorResult && (
              <div className="space-y-6">
                {/* Score Progression & Strategy Header */}
                <div className="p-4 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <div className="px-3 py-1.5 bg-[#F4F4F5] border border-[#CBD5E1] rounded-lg text-center">
                          <span className="block text-[10px] uppercase font-bold text-[#64748B]">Before</span>
                          <span className="text-sm font-bold text-[#334155]">
                            {tailorResult.matchScoreBefore}%
                          </span>
                        </div>
                        <span className="text-[#94A3B8] font-bold">➔</span>
                        <div className="px-3 py-1.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg text-center">
                          <span className="block text-[10px] uppercase font-bold text-[#166534]">Target Match</span>
                          <span className="text-sm font-bold text-[#16A34A]">
                            {tailorResult.matchScoreAfter}%
                          </span>
                        </div>
                      </div>
                      <div className="hidden sm:block h-8 w-[1px] bg-[#E4E4E7]" />
                      <div className="text-xs text-[#52525B]">
                        <span className="font-bold text-[#18181B]">
                          +{tailorResult.matchScoreAfter - tailorResult.matchScoreBefore}% Market & Role Alignment
                        </span>
                        <p className="text-[11px] text-[#64748B]">
                          Elevated domain positioning without awkward keyword stuffing.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep("input")}
                      className="text-xs text-[#2563EB] hover:underline font-semibold cursor-pointer"
                    >
                      ✏️ Edit Job Description
                    </button>
                  </div>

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
                          High-probability questions tailored to this role&apos;s challenges and requirements:
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={handleCopyAllQuestions}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#D8E4FF] border border-[#BFDBFE] rounded-lg transition cursor-pointer"
                        >
                          {copiedAllQuestions ? "All Questions Copied ✓" : "Copy All Questions"}
                        </button>

                        <div className="group relative inline-flex items-center">
                          <button
                            type="button"
                            onClick={handleDownloadQuestionsPdf}
                            disabled={isExportingPdf}
                            title="Download Interview Prep Guide (PDF)"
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

                          <span className="pointer-events-none absolute bottom-full mb-1.5 right-0 whitespace-nowrap rounded bg-[#18181B] px-2 py-1 text-[10px] font-medium text-white shadow-sm transition-opacity opacity-0 group-hover:opacity-100 z-30">
                            {isExportingPdf ? "Generating PDF..." : pdfExportSuccess ? "PDF Downloaded ✓" : "Download Interview Prep Guide (PDF)"}
                          </span>
                        </div>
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
            )
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#E4E4E7] bg-[#FAFAFA]">
          {step === "input" ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-[#52525B] hover:text-[#18181B] text-center transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitTailor}
                disabled={isLoading || jobDescription.trim().length < 30}
                className={`w-full sm:w-auto px-5 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer ${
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
                    <span>🎯</span> Analyze & Tailor Resume
                  </>
                )}
              </button>
            </>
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
