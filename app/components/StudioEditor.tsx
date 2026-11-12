"use client";

import { useStore } from "../store";
import { Cupertino } from "../templates/cupertino";
import { Harvard } from "../templates/harvard";
import { Timeline } from "../templates/timeline";
import { Sapphire } from "../templates/sapphire";
import { Monogram } from "../templates/monogram";
import { Split } from "../templates/split";
import { Gold } from "../templates/gold";
import { Emerald } from "../templates/emerald";
import { Connected } from "../templates/connected";
import { Nordic } from "../templates/nordic";
import { Banner } from "../templates/banner";
import { Modern } from "../templates/modern";
import {
  TemplateGalleryModal,
  TEMPLATES_CATALOG,
} from "./TemplateGalleryModal";
import { ResumePreviewModal } from "./ResumePreviewModal";
import { JobTailorModal } from "./JobTailorModal";
import { HiringTeamDiscoveryModal } from "./HiringTeamDiscoveryModal";
import { FeedbackWidget } from "./FeedbackWidget";
import { XpTrackerCompact } from "./XpTracker";
import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ResumeData,
  ResumeSuggestion,
  TemplateId,
  TEMPLATE_DEFAULT_COLORS,
} from "../types";

function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

type TabType =
  | "basics"
  | "experience"
  | "education"
  | "skills"
  | "sections"
  | "review"
  | "import";

const TEMPLATE_COMPONENTS: Record<
  TemplateId,
  React.ComponentType<{ data: ResumeData }>
> = {
  timeline: Timeline,
  sapphire: Sapphire,
  monogram: Monogram,
  split: Split,
  connected: Connected,
  nordic: Nordic,
  cupertino: Cupertino,
  harvard: Harvard,
  gold: Gold,
  emerald: Emerald,
  banner: Banner,
  modern: Modern,
};

function RadialGauge({ score }: { score: number }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset =
    circumference - (Math.min(Math.max(score, 0), 100) / 100) * circumference;

  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 54 54">
        <circle
          cx="27"
          cy="27"
          r={radius}
          stroke="#F4F4F5"
          strokeWidth="5"
          fill="transparent"
        />
        <circle
          cx="27"
          cy="27"
          r={radius}
          stroke="#2563EB"
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-xs font-bold font-display text-[#18181B]">
        {score}%
      </span>
    </div>
  );
}

export function StudioEditor() {
  const {
    data,
    history,
    redoHistory,
    set,
    undo,
    redo,
    suggestions,
    auditSummary,
    isAuditing,
    resetToDefault,
    setSuggestions,
    setAuditSummary,
    setIsAuditing,
    applySuggestion,
    applyAllSuggestions,
    dismissSuggestion,
    clearSuggestions,
    loadNewResume,
  } = useStore();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [activeTab, setActiveTab] = useState<TabType>("basics");
  const [chat, setChat] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [isChatting, setIsChatting] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const router = useRouter();
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isTailorModalOpen, setIsTailorModalOpen] = useState(false);
  const [isHiringTeamModalOpen, setIsHiringTeamModalOpen] = useState(false);
  const [hiringTeamContext, setHiringTeamContext] = useState<{
    companyName: string;
    targetRole: string;
    jobDescription: string;
    appId?: string;
  }>({
    companyName: "",
    targetRole: "",
    jobDescription: "",
  });
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("preview");
  const [isEditorCollapsed, setIsEditorCollapsed] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(() => {
    if (typeof window !== "undefined" && window.innerWidth > 0) {
      const width = window.innerWidth;
      const padding = width < 640 ? 20 : width < 1024 ? 36 : 48;
      const availableWidth = Math.max(
        width - (width < 1024 ? padding : padding + 628),
        200,
      );
      return Math.max(
        Math.min(Math.round((availableWidth / 816) * 100), 100),
        25,
      );
    }
    return 100;
  });
  const [resumeHeight, setResumeHeight] = useState<number>(1056);
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false);
  const templateDropdownRef = useRef<HTMLDivElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [hasRoasted, setHasRoasted] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioChunksRef = useRef<Float32Array[]>([]);

  // Dynamic Auto-save status tracking
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");
  const isInitialMount = useRef(true);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Experience & bullet drag-and-drop state
  const [draggedBullet, setDraggedBullet] = useState<{
    expId: string;
    index: number;
  } | null>(null);
  const [dragOverBullet, setDragOverBullet] = useState<{
    expId: string;
    index: number;
  } | null>(null);
  const [draggableBulletKey, setDraggableBulletKey] = useState<string | null>(
    null,
  );

  // Skills interactive tag manager state
  const [newSkillDrafts, setNewSkillDrafts] = useState<Record<number, string>>({});
  const [editingSkill, setEditingSkill] = useState<{
    catIdx: number;
    itemIdx: number;
  } | null>(null);
  const [editingSkillText, setEditingSkillText] = useState<string>("");

  // Experience minimize/accordion state (map of role id to boolean)
  const [collapsedExpIds, setCollapsedExpIds] = useState<Record<string, boolean>>({});

  // Skills minimize/accordion state (map of category index to boolean)
  const [collapsedSkillIds, setCollapsedSkillIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    setSaveStatus("saving");

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      setSaveStatus("saved");
    }, 600);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [data]);

  // Derived mobile/tablet sidebar visibility state
  const isSidebarOpen = !isEditorCollapsed && mobileTab === "editor";

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        templateDropdownRef.current &&
        !templateDropdownRef.current.contains(e.target as Node)
      ) {
        setIsTemplateDropdownOpen(false);
      }
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setIsMoreMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-fit preview zoom scale based on viewport width
  const autoFitPreview = () => {
    const pane = document.getElementById("preview-pane");
    const width =
      pane && pane.clientWidth > 0
        ? pane.clientWidth
        : typeof window !== "undefined"
          ? window.innerWidth
          : 816;

    const isSmall = width < 640;
    const isMedium = width < 1024;
    const padding = isSmall ? 20 : isMedium ? 36 : 48;
    const availableWidth = Math.max(width - padding, 200);
    const fit = Math.min(Math.round((availableWidth / 816) * 100), 100);
    setZoomScale(Math.max(fit, 25));
  };

  // Auto-fit preview zoom scale on viewport resize, device orientation change, or tab switch
  useEffect(() => {
    if (!mounted) return;

    const updateFit = () => {
      autoFitPreview();
    };

    updateFit();
    const timer = setTimeout(updateFit, 50);
    const timer2 = setTimeout(updateFit, 200);

    const pane = document.getElementById("preview-pane");
    let ro: ResizeObserver | null = null;
    if (pane && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        updateFit();
      });
      ro.observe(pane);
    }

    window.addEventListener("resize", updateFit);
    window.addEventListener("orientationchange", updateFit);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateFit);
      window.removeEventListener("orientationchange", updateFit);
    };
  }, [mounted, mobileTab, isEditorCollapsed]);

  function handleSelectTab(tab: TabType) {
    setActiveTab(tab);
    if (isEditorCollapsed) setIsEditorCollapsed(false);
    if (mobileTab !== "editor") setMobileTab("editor");
  }

  // Trigger AI Review / Audit (isRoast = true ONLY when explicitly requested via Roast button)
  async function onReview(isRoast = false) {
    setHasRoasted(isRoast);
    setIsAuditing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Audit failed" }));
        throw new Error(err.error || "Failed to audit resume");
      }

      const result = await res.json();
      if (
        !result?.audit ||
        typeof result.audit.overallScore !== "number" ||
        typeof result.audit.metricScore !== "number" ||
        typeof result.audit.clarityScore !== "number" ||
        typeof result.audit.atsScore !== "number"
      ) {
        throw new Error(
          "AI review failed to produce valid audit scores. Please retry.",
        );
      }

      setAuditSummary(result.audit);
      setSuggestions(
        Array.isArray(result.suggestions) ? result.suggestions : [],
      );
      setSuccessMsg(
        isRoast
          ? "Roast ready! Brace yourself for executive feedback."
          : `Audit complete! Generated ${result.suggestions?.length || 0} improvement suggestions.`,
      );
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Audit error");
    } finally {
      setIsAuditing(false);
    }
  }

  // Apply Suggestion with AI
  function handleApplySuggestion(sug: ResumeSuggestion) {
    const ok = applySuggestion(sug.id);
    if (ok) {
      setSuccessMsg(`Applied: "${sug.title}"`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg(
        `Could not automatically locate the target text. Click "Edit in Form" to update manually.`,
      );
      setTimeout(() => setErrorMsg(null), 4000);
    }
  }

  // Deep-link to Edit Manually
  function handleEditManually(sug: ResumeSuggestion) {
    if (sug.section === "experience") setActiveTab("experience");
    else if (sug.section === "education") setActiveTab("education");
    else if (sug.section === "skills") setActiveTab("skills");
    else setActiveTab("basics");
  }

  // Freeform Chat Handler
  async function onChat(promptMessage?: string) {
    const msg = (promptMessage || chat).trim();
    if (!msg || isChatting) return;
    setIsChatting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, message: msg }),
      });

      if (!res.ok) {
        const err = await res
          .json()
          .catch(() => ({ error: "AI request failed" }));
        throw new Error(err.error || "AI request failed");
      }

      const updated = await res.json();
      set({ ...updated, meta: data.meta });
      setChat("");
      setSuccessMsg("Resume updated by AI!");
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      setErrorMsg(err.message || "Chat error");
    } finally {
      setIsChatting(false);
    }
  }

  // Voice Recording & AI Transcription
  async function toggleVoiceRecording() {
    if (isRecording) {
      setIsRecording(false);

      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
        } catch {}
      }
      if (audioContextRef.current) {
        try {
          audioContextRef.current.close();
        } catch {}
      }
      if (mediaStreamRef.current) {
        try {
          mediaStreamRef.current.getTracks().forEach(t => t.stop());
        } catch {}
      }

      const chunks = audioChunksRef.current;
      if (!chunks || chunks.length === 0) return;

      const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
      if (totalLength < 3000) {
        setErrorMsg(
          "Audio clip too short. Please speak your instruction and click to transcribe.",
        );
        setTimeout(() => setErrorMsg(null), 3500);
        return;
      }

      const merged = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }

      const sampleRate = audioContextRef.current?.sampleRate || 16000;
      const wavBlob = encodeWAV(merged, sampleRate);

      setIsTranscribing(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "audio/wav" },
          body: wavBlob,
        });

        if (!res.ok) {
          const err = await res
            .json()
            .catch(() => ({ error: "Transcription failed" }));
          throw new Error(err.error || "Failed to transcribe audio");
        }

        const json = await res.json();
        if (json.text && json.text.trim()) {
          setChat(json.text.trim());
          setSuccessMsg(`Dictated: "${json.text.trim()}"`);
          setTimeout(() => setSuccessMsg(null), 3000);
        } else {
          setErrorMsg(
            "No speech detected. Please speak clearly into your microphone.",
          );
          setTimeout(() => setErrorMsg(null), 3500);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Transcription error";
        setErrorMsg(msg);
        setTimeout(() => setErrorMsg(null), 4000);
      } finally {
        setIsTranscribing(false);
      }
      return;
    }

    if (!navigator?.mediaDevices?.getUserMedia) {
      setErrorMsg("Microphone access is not supported on this browser.");
      setTimeout(() => setErrorMsg(null), 4000);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      audioChunksRef.current = [];

      processor.onaudioprocess = e => {
        const inputData = e.inputBuffer.getChannelData(0);
        audioChunksRef.current.push(new Float32Array(inputData));
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);

      setIsRecording(true);
      setErrorMsg(null);
    } catch (err: unknown) {
      setIsRecording(false);
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes("Permission") ||
        msg.includes("NotAllowed") ||
        msg.includes("Permission denied")
      ) {
        setErrorMsg(
          "Microphone access denied. Please click the lock or camera icon in your address bar to allow microphone permissions.",
        );
      } else {
        setErrorMsg("Could not start microphone: " + msg);
      }
      setTimeout(() => setErrorMsg(null), 4000);
    }
  }

  // Cleanup media stream on unmount
  useEffect(() => {
    return () => {
      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
        } catch {}
      }
      if (audioContextRef.current) {
        try {
          audioContextRef.current.close();
        } catch {}
      }
      if (mediaStreamRef.current) {
        try {
          mediaStreamRef.current.getTracks().forEach(t => t.stop());
        } catch {}
      }
    };
  }, []);

  // PDF Export
  async function onExport() {
    const el = document.getElementById("resume");
    if (!el || isExporting) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: el.outerHTML }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Export failed" }));
        if (
          res.status === 503 ||
          err.code === "CHROME_NOT_FOUND" ||
          err.error?.includes("Chrome") ||
          err.details?.includes("Chrome")
        ) {
          setSuccessMsg("Opening native print dialog to save as PDF...");
          setTimeout(() => {
            window.print();
            setSuccessMsg(null);
          }, 400);
          return;
        }
        throw new Error(err.error || "Export failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName =
        data.basics.fullName.trim().replace(/\s+/g, "_") || "Resume";
      a.download = `${safeName}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      if (err.message?.includes("Chrome") || err.message?.includes("chrome")) {
        setSuccessMsg("Opening native print dialog to save as PDF...");
        setTimeout(() => {
          window.print();
          setSuccessMsg(null);
        }, 400);
      } else {
        setErrorMsg(err.message || "Export error");
      }
    } finally {
      setIsExporting(false);
    }
  }

  // File Upload Ingestion
  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || isParsing) return;
    setIsParsing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse", { method: "POST", body: fd });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Parse failed" }));
        throw new Error(err.error || "Failed to parse file");
      }

      const parsed = await res.json();
      const hasContent =
        Boolean(parsed?.basics?.fullName?.trim()) ||
        Boolean(parsed?.experience?.length) ||
        Boolean(parsed?.education?.length) ||
        Boolean(parsed?.skills?.length);

      if (!parsed || !parsed.basics || !hasContent) {
        throw new Error(
          "Could not extract readable resume sections from this file. Please ensure it contains readable text or images, or paste text directly.",
        );
      }
      if (!parsed.basics.fullName?.trim()) {
        parsed.basics.fullName = "Candidate";
      }
      setHasRoasted(false);
      loadNewResume(parsed);
      setActiveTab("basics");
      const templateName = parsed?.meta?.templateId || "cupertino";
      setSuccessMsg(`New resume imported! Layout set to "${templateName}".`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Parse error");
    } finally {
      setIsParsing(false);
      e.target.value = "";
    }
  }

  // Plain Text / Markdown Paste Ingestion Fallback
  async function onImportPastedText() {
    if (!pastedText.trim() || isParsing) return;
    setIsParsing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pastedText.trim() }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Import failed" }));
        throw new Error(err.error || "Failed to import pasted text");
      }

      const parsed = await res.json();
      if (!parsed || !parsed.basics) {
        throw new Error(
          "Failed to parse resume text. Please check the text format.",
        );
      }
      if (!parsed.basics.fullName?.trim()) {
        parsed.basics.fullName = "Candidate";
      }
      setHasRoasted(false);
      loadNewResume(parsed);
      setPastedText("");
      setActiveTab("basics");
      const templateName = parsed?.meta?.templateId || "cupertino";
      setSuccessMsg(`New resume imported! Layout set to "${templateName}".`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Import error");
    } finally {
      setIsParsing(false);
    }
  }

  // Manual Section Updaters
  function updateBasics(field: keyof typeof data.basics, value: string) {
    set({
      ...data,
      basics: {
        ...data.basics,
        [field]: value,
      },
    });
  }

  function updateExperience(id: string, field: string, value: any) {
    set({
      ...data,
      experience: data.experience.map(exp =>
        exp.id === id ? { ...exp, [field]: value } : exp,
      ),
    });
  }

  function addExperience() {
    const newId = `exp-${Date.now()}`;
    set({
      ...data,
      experience: [
        {
          id: newId,
          company: "New Company",
          position: "Role Title",
          startDate: "2023",
          endDate: "Present",
          highlights: [
            "Accomplished project milestone resulting in measurable team impact.",
          ],
        },
        ...data.experience,
      ],
    });
    setCollapsedExpIds(prev => ({ ...prev, [newId]: false }));
  }

  function deleteExperience(id: string) {
    set({
      ...data,
      experience: data.experience.filter(exp => exp.id !== id),
    });
    setCollapsedExpIds(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function toggleExperienceCollapse(id: string) {
    setCollapsedExpIds(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleAllExperienceCollapse() {
    const areAnyExpanded = data.experience.some(exp => !collapsedExpIds[exp.id]);
    if (areAnyExpanded) {
      const all: Record<string, boolean> = {};
      data.experience.forEach(exp => {
        all[exp.id] = true;
      });
      setCollapsedExpIds(all);
    } else {
      setCollapsedExpIds({});
    }
  }

  function addHighlight(expId: string) {
    set({
      ...data,
      experience: data.experience.map(exp => {
        if (exp.id !== expId) return exp;
        const cur = Array.isArray(exp.highlights) ? exp.highlights : [];
        return { ...exp, highlights: [...cur, ""] };
      }),
    });
  }

  function updateHighlight(expId: string, idx: number, value: string) {
    set({
      ...data,
      experience: data.experience.map(exp => {
        if (exp.id !== expId) return exp;
        const next = [...(Array.isArray(exp.highlights) ? exp.highlights : [])];
        next[idx] = value;
        return { ...exp, highlights: next };
      }),
    });
  }

  function deleteHighlight(expId: string, idx: number) {
    set({
      ...data,
      experience: data.experience.map(exp => {
        if (exp.id !== expId) return exp;
        const cur = Array.isArray(exp.highlights) ? exp.highlights : [];
        return { ...exp, highlights: cur.filter((_, i) => i !== idx) };
      }),
    });
  }

  function reorderHighlights(
    expId: string,
    fromIndex: number,
    toIndex: number,
  ) {
    if (fromIndex === toIndex) return;
    set({
      ...data,
      experience: data.experience.map(exp => {
        if (exp.id !== expId) return exp;
        const cur = [...(Array.isArray(exp.highlights) ? exp.highlights : [])];
        if (
          fromIndex < 0 ||
          fromIndex >= cur.length ||
          toIndex < 0 ||
          toIndex >= cur.length
        )
          return exp;
        const [moved] = cur.splice(fromIndex, 1);
        cur.splice(toIndex, 0, moved);
        return { ...exp, highlights: cur };
      }),
    });
  }

  function reorderExperience(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    const cur = [...data.experience];
    if (
      fromIndex < 0 ||
      fromIndex >= cur.length ||
      toIndex < 0 ||
      toIndex >= cur.length
    )
      return;
    const [moved] = cur.splice(fromIndex, 1);
    cur.splice(toIndex, 0, moved);
    set({
      ...data,
      experience: cur,
    });
  }

  function updateEducation(id: string, field: string, value: string) {
    set({
      ...data,
      education: data.education.map(edu =>
        edu.id === id ? { ...edu, [field]: value } : edu,
      ),
    });
  }

  function addEducation() {
    const newId = `edu-${Date.now()}`;
    set({
      ...data,
      education: [
        {
          id: newId,
          institution: "University Name",
          degree: "B.S. in Business Administration",
          endDate: "2022",
        },
        ...data.education,
      ],
    });
  }

  function deleteEducation(id: string) {
    set({
      ...data,
      education: data.education.filter(edu => edu.id !== id),
    });
  }

  function updateSkillCategory(idx: number, category: string) {
    const next = [...data.skills];
    next[idx] = { ...next[idx], category };
    set({ ...data, skills: next });
  }

  function addSkillItem(catIdx: number, itemText: string) {
    const trimmed = itemText.trim();
    if (!trimmed) return;
    // Split only by newlines if multi-line text is pasted, preserving all commas verbatim
    const lines = trimmed.includes("\n")
      ? trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      : [trimmed];
    const next = [...data.skills];
    const curItems = Array.isArray(next[catIdx].items) ? [...next[catIdx].items] : [];
    next[catIdx] = { ...next[catIdx], items: [...curItems, ...lines] };
    set({ ...data, skills: next });
  }

  function updateSingleSkillItem(catIdx: number, itemIdx: number, value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    const next = [...data.skills];
    const curItems = Array.isArray(next[catIdx].items) ? [...next[catIdx].items] : [];
    curItems[itemIdx] = trimmed;
    next[catIdx] = { ...next[catIdx], items: curItems };
    set({ ...data, skills: next });
  }

  function removeSkillItem(catIdx: number, itemIdx: number) {
    const next = [...data.skills];
    const curItems = Array.isArray(next[catIdx].items) ? [...next[catIdx].items] : [];
    next[catIdx] = { ...next[catIdx], items: curItems.filter((_, i) => i !== itemIdx) };
    set({ ...data, skills: next });
  }

  function addSkillCategory() {
    const newIdx = data.skills.length;
    set({
      ...data,
      skills: [
        ...data.skills,
        {
          category: "Key Competencies",
          items: [
            "Project Management",
            "Client Relations",
            "Process Improvement",
          ],
        },
      ],
    });
    setCollapsedSkillIds(prev => ({ ...prev, [newIdx]: false }));
  }

  function deleteSkillCategory(idx: number) {
    set({
      ...data,
      skills: data.skills.filter((_, i) => i !== idx),
    });
    setCollapsedSkillIds(prev => {
      const next: Record<number, boolean> = {};
      Object.entries(prev).forEach(([key, val]) => {
        const num = Number(key);
        if (num < idx) next[num] = val;
        else if (num > idx) next[num - 1] = val;
      });
      return next;
    });
  }

  function toggleSkillCollapse(idx: number) {
    setCollapsedSkillIds(prev => ({ ...prev, [idx]: !prev[idx] }));
  }

  function toggleAllSkillsCollapse() {
    const areAnyExpanded = data.skills.some((_, idx) => !collapsedSkillIds[idx]);
    if (areAnyExpanded) {
      const all: Record<number, boolean> = {};
      data.skills.forEach((_, idx) => {
        all[idx] = true;
      });
      setCollapsedSkillIds(all);
    } else {
      setCollapsedSkillIds({});
    }
  }

  function toggleExperienceVisibility(id: string) {
    set({
      ...data,
      experience: data.experience.map(exp =>
        exp.id === id ? { ...exp, hidden: !exp.hidden } : exp,
      ),
    });
  }

  function toggleEducationVisibility(id: string) {
    set({
      ...data,
      education: data.education.map(edu =>
        edu.id === id ? { ...edu, hidden: !edu.hidden } : edu,
      ),
    });
  }

  function toggleSkillVisibility(idx: number) {
    set({
      ...data,
      skills: data.skills.map((s, i) =>
        i === idx ? { ...s, hidden: !s.hidden } : s,
      ),
    });
  }

  function toggleSectionVisibility(
    sectionKey: "experience" | "education" | "skills",
  ) {
    const currentHidden = data.meta.hiddenSections || [];
    const isHidden = currentHidden.includes(sectionKey);
    const nextHidden = isHidden
      ? currentHidden.filter(k => k !== sectionKey)
      : [...currentHidden, sectionKey];
    set({
      ...data,
      meta: {
        ...data.meta,
        hiddenSections: nextHidden,
      },
    });
  }

  function addCustomSection() {
    const newId = `sec-${Date.now()}`;
    set({
      ...data,
      customSections: [
        ...(data.customSections || []),
        { id: newId, title: "New Section", items: ["Item detail here"] },
      ],
    });
  }

  function updateCustomSectionTitle(idx: number, title: string) {
    const next = [...(data.customSections || [])];
    if (!next[idx]) return;
    next[idx] = { ...next[idx], title };
    set({ ...data, customSections: next });
  }

  function deleteCustomSection(idx: number) {
    const next = [...(data.customSections || [])];
    next.splice(idx, 1);
    set({ ...data, customSections: next });
  }

  function addCustomItem(secIdx: number) {
    const next = [...(data.customSections || [])];
    if (!next[secIdx]) return;
    next[secIdx] = { ...next[secIdx], items: [...next[secIdx].items, ""] };
    set({ ...data, customSections: next });
  }

  function updateCustomItem(secIdx: number, itemIdx: number, value: string) {
    const next = [...(data.customSections || [])];
    if (!next[secIdx]) return;
    const nextItems = [...next[secIdx].items];
    nextItems[itemIdx] = value;
    next[secIdx] = { ...next[secIdx], items: nextItems };
    set({ ...data, customSections: next });
  }

  function deleteCustomItem(secIdx: number, itemIdx: number) {
    const next = [...(data.customSections || [])];
    if (!next[secIdx]) return;
    next[secIdx] = {
      ...next[secIdx],
      items: next[secIdx].items.filter((_, i) => i !== itemIdx),
    };
    set({ ...data, customSections: next });
  }

  // Filter out hidden sections and hidden items from preview and export
  const displayData = useMemo<ResumeData>(() => {
    const isExpSectionHidden = (data.meta.hiddenSections || []).includes(
      "experience",
    );
    const isEduSectionHidden = (data.meta.hiddenSections || []).includes(
      "education",
    );
    const isSkillsSectionHidden = (data.meta.hiddenSections || []).includes(
      "skills",
    );

    return {
      ...data,
      experience: isExpSectionHidden
        ? []
        : data.experience.filter(exp => !exp.hidden),
      education: isEduSectionHidden
        ? []
        : data.education.filter(edu => !edu.hidden),
      skills: isSkillsSectionHidden ? [] : data.skills.filter(s => !s.hidden),
      customSections: (data.customSections || []).filter(cs => !cs.hidden),
    };
  }, [data]);

  // Observe unscaled resume element height so the scaled wrapper fits cleanly without dead space
  useEffect(() => {
    const resumeEl = document.getElementById("resume");
    if (!resumeEl) return;

    const updateHeight = () => {
      if (resumeEl.offsetHeight > 0) {
        setResumeHeight(resumeEl.offsetHeight);
      }
    };
    updateHeight();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateHeight);
      ro.observe(resumeEl);
    }

    return () => {
      if (ro) ro.disconnect();
    };
  }, [data, displayData]);

  const unappliedCount = suggestions.filter(
    s => !s.applied && !s.dismissed,
  ).length;

  if (!mounted) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FAFAFA]">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/logo.png"
            alt="ResumeForge AI"
            className="h-24 w-auto object-contain"
          />
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-800 rounded-full animate-spin" />
            <span className="text-xs font-medium text-zinc-500">
              Loading ResumeForge AI...
            </span>
          </div>
        </div>
      </div>
    );
  }

  const ActiveTemplate = TEMPLATE_COMPONENTS[data.meta.templateId] || Cupertino;
  const currentTemplate = data.meta.templateId || "cupertino";
  const defaultColors = TEMPLATE_DEFAULT_COLORS[currentTemplate] || {
    primary: "#2563EB",
    text: "#18181B",
  };
  const currentPrimaryColor =
    data.meta.primaryColor ||
    data.meta.accentColor ||
    data.meta.sidebarColor ||
    defaultColors.primary;
  const currentTextColor = data.meta.textColor || defaultColors.text;

  return (
    <div className="flex flex-col h-screen h-[100dvh] bg-[#FAFAFA] text-[#18181B] font-body antialiased overflow-hidden">
      {/* Top App Navbar */}
      <header className="h-16 bg-white border-b border-[#E4E4E7] px-3 sm:px-6 flex items-center justify-between shrink-0 z-30 shadow-docu-subtle gap-2">
        {/* Left: Brand & Status */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <div
            onClick={() => router.push("/")}
            className="flex items-center gap-2 cursor-pointer group min-w-0"
            title="Return to Home"
          >
            <img
              src="/logo.png"
              alt="ResumeForge AI Logo"
              className="h-8 w-auto sm:h-9 object-contain shrink-0 group-hover:opacity-90 transition"
            />
            <span className="font-bold text-sm sm:text-base font-display tracking-tight text-[#18181B] group-hover:text-[#2563EB] transition truncate">
              ResumeForge AI
            </span>
          </div>
          <div className="hidden sm:block shrink-0">
            <XpTrackerCompact />
          </div>
        </div>

        {/* Center: Top Navigation Modes (Tablet & Desktop segmented pill) */}
        <div className="hidden md:flex items-center bg-[#F4F4F5] border border-[#E4E4E7] p-1 rounded-lg text-xs font-semibold select-none">
          <button
            onClick={() => {
              setActiveTab("basics");
              if (isEditorCollapsed) setIsEditorCollapsed(false);
            }}
            className="px-3.5 sm:px-4 py-1 rounded-lg bg-white text-[#18181B] shadow-docu-subtle font-bold transition cursor-default"
          >
            Studio
          </button>
          <button
            onClick={() => router.push("/templates")}
            className="px-3.5 sm:px-4 py-1 rounded-lg text-[#52525B] hover:text-[#18181B] transition cursor-pointer"
          >
            Templates
          </button>
        </div>

        {/* Right: History, Preview & Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Dynamic Auto-save Status Indicator (Linear/Figma style) */}
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs transition-colors"
            title={
              saveStatus === "saving"
                ? "Saving changes locally..."
                : "All changes saved to your browser"
            }
          >
            {saveStatus === "saving" ? (
              <>
                <svg
                  className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                </svg>
                <span className="text-[11px] font-semibold text-[#52525B] hidden sm:inline">
                  Saving...
                </span>
              </>
            ) : (
              <>
                <svg
                  className="w-3.5 h-3.5 text-[#16A34A] shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span className="text-[11px] font-semibold text-[#16A34A] hidden sm:inline">
                  Saved
                </span>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            {/* Undo / Redo / Reset buttons */}
            <div className="flex items-center bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-0.5 text-xs text-[#52525B]">
              {/* Undo icon button */}
              <button
                onClick={undo}
                disabled={history.length === 0}
                title="Undo last change"
                className="p-1.5 hover:bg-white rounded hover:text-[#18181B] disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 14 4 9l5-5" />
                  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
                </svg>
              </button>

              {/* Redo icon button */}
              <button
                onClick={redo}
                disabled={redoHistory.length === 0}
                title="Redo next change"
                className="p-1.5 hover:bg-white rounded hover:text-[#18181B] disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 14 5-5-5-5" />
                  <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13" />
                </svg>
              </button>

              <div className="w-px h-3.5 bg-[#E4E4E7] mx-0.5" />

              {/* Reset button */}
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      "Reset resume to default template sample? This will clear current changes.",
                    )
                  ) {
                    resetToDefault();
                    setHasRoasted(false);
                  }
                }}
                title="Reset to default template sample"
                className="px-2 py-1 hover:bg-white rounded hover:text-[#18181B] transition font-medium cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Notification Icon */}
            <div
              className="relative p-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] select-none cursor-default"
              title="Notifications"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
            </div>
          </div>

          {/* Preview Modal Trigger */}
          <button
            onClick={() => setIsPreviewOpen(true)}
            className="hidden lg:flex border border-[#E4E4E7] hover:bg-[#FAFAFA] bg-white px-3 py-1.5 rounded-lg text-xs font-semibold font-display text-[#18181B] transition items-center gap-1.5 shadow-docu-subtle cursor-pointer shrink-0"
            title="Preview full resume distraction-free"
          >
            <svg
              className="w-3.5 h-3.5 text-[#52525B]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
            <span>Preview</span>
          </button>

          {/* Export Button (Desktop only; on tablet/mobile it lives in bottom bar) */}
          <button
            onClick={onExport}
            disabled={isExporting}
            className="hidden lg:flex bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition disabled:opacity-50 items-center gap-1.5 cursor-pointer shrink-0"
          >
            {isExporting ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
            ) : (
              <svg
                className="w-3.5 h-3.5 text-white/90"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
            )}
            <span>{isExporting ? "Exporting..." : "Export PDF"}</span>
          </button>

          {/* User Avatar */}
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full ring-2 ring-[#E4E4E7] overflow-hidden shrink-0 bg-[#18181B] flex items-center justify-center text-white text-[10px] sm:text-[11px] font-bold font-display shadow-docu-subtle">
            {data.basics.fullName
              .split(" ")
              .map(n => n[0])
              .join("")
              .slice(0, 2) || "AM"}
          </div>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex-1 flex min-w-0 overflow-hidden relative">
        {/* Leftmost Sub-Column: Category Navigation Strip (Hidden on mobile < md) */}
        <aside
          className={`${
            isSidebarOpen ? "hidden md:flex" : "hidden lg:flex"
          } w-48 xl:w-52 shrink-0 bg-[#FAFAFA] border-r border-[#E4E4E7] flex-col justify-between p-3 pb-20 lg:pb-3 gap-1 z-10 select-none`}
        >
          <div className="flex flex-col gap-1">
            {/* Navigation Items */}
            <button
              onClick={() => handleSelectTab("basics")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "basics"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span>Basics</span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("experience")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "experience"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <span>Experience</span>
              </div>
              <div className="flex items-center gap-1">
                {(data.meta.hiddenSections || []).includes("experience") && (
                  <span title="Section Hidden" className="inline-flex">
                    <svg
                      className="w-3.5 h-3.5 text-amber-600 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                      />
                    </svg>
                  </span>
                )}
                <span
                  className={`text-[11px] font-bold ${
                    activeTab === "experience"
                      ? "text-[#2563EB]"
                      : (data.meta.hiddenSections || []).includes("experience")
                        ? "text-amber-700"
                        : "text-[#71717A]"
                  }`}
                >
                  {data.experience.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("education")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "education"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5"
                  />
                </svg>
                <span>Education</span>
              </div>
              <div className="flex items-center gap-1">
                {(data.meta.hiddenSections || []).includes("education") && (
                  <span title="Section Hidden" className="inline-flex">
                    <svg
                      className="w-3.5 h-3.5 text-amber-600 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                      />
                    </svg>
                  </span>
                )}
                <span
                  className={`text-[11px] font-bold ${
                    activeTab === "education"
                      ? "text-[#2563EB]"
                      : (data.meta.hiddenSections || []).includes("education")
                        ? "text-amber-700"
                        : "text-[#71717A]"
                  }`}
                >
                  {data.education.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("skills")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "skills"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span>Skills</span>
              </div>
              <div className="flex items-center gap-1">
                {(data.meta.hiddenSections || []).includes("skills") && (
                  <span title="Section Hidden" className="inline-flex">
                    <svg
                      className="w-3.5 h-3.5 text-amber-600 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                      />
                    </svg>
                  </span>
                )}
                <span
                  className={`text-[11px] font-bold ${
                    activeTab === "skills"
                      ? "text-[#2563EB]"
                      : (data.meta.hiddenSections || []).includes("skills")
                        ? "text-amber-700"
                        : "text-[#71717A]"
                  }`}
                >
                  {data.skills.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => handleSelectTab("sections")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "sections"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                  />
                </svg>
                <span>Custom Sections</span>
              </div>
              {(data.customSections || []).length > 0 && (
                <span
                  className={`text-[11px] font-bold ${
                    activeTab === "sections"
                      ? "text-[#2563EB]"
                      : "text-[#71717A]"
                  }`}
                >
                  {(data.customSections || []).length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleSelectTab("review")}
              className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold font-display transition-all text-left cursor-pointer ${
                activeTab === "review"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                <span>AI Review</span>
              </div>
              <span
                className={`text-[11px] font-bold ${
                  activeTab === "review" ? "text-[#2563EB]" : "text-[#16A34A]"
                }`}
              >
                {unappliedCount}
              </span>
            </button>
          </div>

          {/* Bottom Utility Links */}
          <div className="flex flex-col gap-1 pt-3 border-t border-[#E4E4E7]">
            <button
              onClick={() => handleSelectTab("import")}
              className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs font-medium font-display transition-all text-left cursor-pointer ${
                activeTab === "import"
                  ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              <span>Import Resume</span>
            </button>

            <button
              onClick={() => {}}
              className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B] transition cursor-pointer"
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span>Settings</span>
            </button>
          </div>
        </aside>

        {/* Center Sub-Column: Editor Form / Review Content Panel */}
        <div
          className={`${isSidebarOpen ? "flex" : "hidden lg:flex"} ${
            isEditorCollapsed
              ? "lg:hidden"
              : "w-full md:flex-1 lg:flex-initial lg:w-[420px] xl:w-[460px] 2xl:w-[480px]"
          } shrink-0 bg-white border-r border-[#E4E4E7] flex-col h-full z-10 transition-all`}
        >
          {/* Content Panel Header */}
          <div className="p-3 px-4 border-b border-[#E4E4E7] bg-white flex items-center justify-between shrink-0">
            {/* Collapse Editor Button */}
            <button
              type="button"
              onClick={() => {
                setIsEditorCollapsed(true);
                setMobileTab("preview");
                setTimeout(() => autoFitPreview(), 50);
              }}
              className="p-1.5 -ml-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer border border-transparent hover:border-[#E4E4E7]"
              title="Collapse editor panel to expand preview"
              aria-label="Collapse editor panel"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                />
              </svg>
            </button>

            {/* Template selector & Swatches */}
            <div className="flex items-center gap-2">
              <div ref={templateDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsTemplateDropdownOpen(prev => !prev)}
                  className="flex items-center justify-between gap-2 bg-white hover:bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-semibold text-[#18181B] py-1.5 pl-3 pr-2.5 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition shadow-docu-subtle"
                >
                  <span className="truncate max-w-[150px]">
                    {TEMPLATES_CATALOG.find(t => t.id === data.meta.templateId)
                      ?.name || "Select Template"}
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 text-[#52525B] transition-transform duration-150 ${
                      isTemplateDropdownOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {/* Custom Dropdown Menu */}
                {isTemplateDropdownOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-52 bg-white border border-[#E4E4E7] rounded-lg shadow-lg p-1.5 z-50 flex flex-col gap-0.5 max-h-72 overflow-y-auto no-scrollbar">
                    {TEMPLATES_CATALOG.map(t => {
                      const isSelected = data.meta.templateId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const newTmplDefaults =
                              TEMPLATE_DEFAULT_COLORS[t.id];
                            set({
                              ...data,
                              meta: {
                                ...data.meta,
                                templateId: t.id,
                                primaryColor:
                                  newTmplDefaults?.primary ||
                                  data.meta.primaryColor,
                                textColor:
                                  newTmplDefaults?.text || data.meta.textColor,
                                sidebarColor: newTmplDefaults?.primary,
                                accentColor: newTmplDefaults?.primary,
                              },
                            });
                            setIsTemplateDropdownOpen(false);
                          }}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer text-left w-full ${
                            isSelected
                              ? "bg-[#EFF6FF] text-[#2563EB] font-bold"
                              : "text-[#52525B] hover:bg-[#FAFAFA] hover:text-[#18181B]"
                          }`}
                        >
                          {isSelected ? (
                            <svg
                              className="w-3.5 h-3.5 text-[#2563EB] shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          ) : (
                            <div className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="w-px h-5 bg-[#E4E4E7] mx-0.5" />

              {/* Primary Color Picker (Swatch with hover tooltip only) */}
              <label
                className="w-6 h-6 rounded-md border border-[#E4E4E7] p-0.5 relative cursor-pointer shadow-docu-subtle hover:border-[#71717A] transition flex items-center justify-center shrink-0 overflow-hidden"
                title="Primary Color"
              >
                <span
                  className="w-full h-full rounded-[3px] block shadow-docu-subtle pointer-events-none"
                  style={{ backgroundColor: currentPrimaryColor }}
                />
                <input
                  type="color"
                  value={currentPrimaryColor}
                  onChange={e => {
                    const newColor = e.target.value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        primaryColor: newColor,
                        accentColor: newColor,
                        sidebarColor: newColor,
                      },
                    });
                  }}
                  onInput={e => {
                    const newColor = (e.target as HTMLInputElement).value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        primaryColor: newColor,
                        accentColor: newColor,
                        sidebarColor: newColor,
                      },
                    });
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              {/* Text Color Picker (Swatch with hover tooltip only) */}
              <label
                className="w-6 h-6 rounded-md border border-[#E4E4E7] p-0.5 relative cursor-pointer shadow-docu-subtle hover:border-[#71717A] transition flex items-center justify-center shrink-0 overflow-hidden"
                title="Text Color"
              >
                <span
                  className="w-full h-full rounded-[3px] block shadow-docu-subtle pointer-events-none"
                  style={{ backgroundColor: currentTextColor }}
                />
                <input
                  type="color"
                  value={currentTextColor}
                  onChange={e => {
                    const newColor = e.target.value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        textColor: newColor,
                      },
                    });
                  }}
                  onInput={e => {
                    const newColor = (e.target as HTMLInputElement).value;
                    set({
                      ...data,
                      meta: {
                        ...data.meta,
                        textColor: newColor,
                      },
                    });
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              {/* Reset Color Button */}
              <button
                type="button"
                onClick={() => {
                  const defaults = TEMPLATE_DEFAULT_COLORS[currentTemplate] || {
                    primary: "#2563EB",
                    text: "#18181B",
                  };
                  set({
                    ...data,
                    meta: {
                      ...data.meta,
                      primaryColor: defaults.primary,
                      accentColor: defaults.primary,
                      sidebarColor: defaults.primary,
                      textColor: defaults.text,
                    },
                  });
                }}
                title="Reset template colors to default"
                aria-label="Reset template colors to default"
                className="w-6 h-6 rounded-md border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B] flex items-center justify-center shrink-0 shadow-docu-subtle transition cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            </div>
          </div>

          {/* Mobile Category Navigation Bar (Visible only on screens < md) */}
          <div className="md:hidden flex items-center gap-1.5 p-2 bg-[#FAFAFA] border-b border-[#E4E4E7] overflow-x-auto no-scrollbar shrink-0">
            <button
              onClick={() => handleSelectTab("basics")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "basics"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>Basics</span>
            </button>
            <button
              onClick={() => handleSelectTab("experience")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "experience"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>Experience</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "experience"
                    ? "bg-white/20 text-white"
                    : "bg-[#E4E4E7] text-[#52525B]"
                }`}
              >
                {data.experience.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("education")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "education"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>Education</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "education"
                    ? "bg-white/20 text-white"
                    : "bg-[#E4E4E7] text-[#52525B]"
                }`}
              >
                {data.education.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("skills")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "skills"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>Skills</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "skills"
                    ? "bg-white/20 text-white"
                    : "bg-[#E4E4E7] text-[#52525B]"
                }`}
              >
                {data.skills.length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("sections")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "sections"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>Sections</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "sections"
                    ? "bg-white/20 text-white"
                    : "bg-[#E4E4E7] text-[#52525B]"
                }`}
              >
                {(data.customSections || []).length}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("review")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "review"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>AI Review</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                  activeTab === "review"
                    ? "bg-white/20 text-white"
                    : "bg-[#E4E4E7] text-[#52525B]"
                }`}
              >
                {unappliedCount}
              </span>
            </button>
            <button
              onClick={() => handleSelectTab("import")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-display whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "import"
                  ? "bg-[#2563EB] text-white shadow-docu-subtle font-bold"
                  : "bg-white text-[#52525B] hover:text-[#18181B] border border-[#E4E4E7]"
              }`}
            >
              <span>Import</span>
            </button>
          </div>

          {/* Feedback alerts */}
          {errorMsg && (
            <div className="m-3 mb-0 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg border border-red-200 flex items-start justify-between">
              <span className="break-words pr-2">{errorMsg}</span>
              <button
                onClick={() => setErrorMsg(null)}
                className="font-bold hover:text-red-800 text-sm leading-none shrink-0"
              >
                ×
              </button>
            </div>
          )}
          {successMsg && (
            <div className="m-3 mb-0 bg-[#f0fdf4] text-emerald-800 text-xs px-3 py-2 rounded-lg border border-emerald-200/80 flex items-start justify-between font-medium">
              <span>{successMsg}</span>
              <button
                onClick={() => setSuccessMsg(null)}
                className="font-bold hover:text-emerald-900"
              >
                ×
              </button>
            </div>
          )}

          {/* Scrollable Tab Content Body */}
          <div
            className="flex-1 overflow-y-auto p-4 pb-24 lg:pb-4 flex flex-col gap-4 no-scrollbar"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {/* TAB 1: BASICS */}
            {activeTab === "basics" && (
              <div className="flex flex-col gap-4">
                {/* Profile Photo / Headshot */}
                <div className="flex items-center gap-3.5 p-3 rounded-lg bg-white border border-[#E4E4E7] shadow-docu-subtle">
                  <div className="relative shrink-0">
                    {data.basics.photoUrl ? (
                      <img
                        src={data.basics.photoUrl}
                        alt="Profile Preview"
                        className="w-14 h-14 rounded-full object-cover border-2 border-[#2563EB] shadow-docu-subtle"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-center text-[#52525B]">
                        <svg
                          className="w-6 h-6 opacity-70"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold font-display text-[#18181B]">
                      Profile Photo / Picture
                    </div>
                    <p className="text-[11px] text-[#52525B] truncate mt-0.5">
                      {data.basics.photoUrl
                        ? "Photo attached and active on templates"
                        : "Add an optional photo or headshot"}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <label className="text-[11px] font-semibold text-[#18181B] bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#E4E4E7] px-2.5 py-1 rounded-lg cursor-pointer transition">
                        {data.basics.photoUrl ? "Change Photo" : "Upload Photo"}
                        <input
                          type="file"
                          accept="image/*,.png,.jpg,.jpeg,.webp"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = event => {
                                if (event.target?.result) {
                                  updateBasics(
                                    "photoUrl",
                                    event.target.result as string,
                                  );
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {data.basics.photoUrl && (
                        <button
                          type="button"
                          onClick={() => updateBasics("photoUrl", "")}
                          className="p-1.5 rounded-lg text-[#DC2626] hover:text-[#B91C1C] hover:bg-rose-50 transition cursor-pointer flex items-center justify-center"
                          title="Remove photo"
                          aria-label="Remove photo"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 pr-9 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                      value={data.basics.fullName}
                      onChange={e => updateBasics("fullName", e.target.value)}
                      placeholder="e.g. Alex Morgan"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#16A34A]">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                    Professional Headline
                  </label>
                  <input
                    className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                    value={data.basics.headline}
                    onChange={e => updateBasics("headline", e.target.value)}
                    placeholder="e.g. Senior Operations & Program Director"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                      Email
                    </label>
                    <input
                      type="email"
                      className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                      value={data.basics.email}
                      onChange={e => updateBasics("email", e.target.value)}
                      placeholder="alex@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                      Phone
                    </label>
                    <input
                      type="tel"
                      className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                      value={data.basics.phone}
                      onChange={e => updateBasics("phone", e.target.value)}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                    Location
                  </label>
                  <div className="relative">
                    <input
                      className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 pr-9 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                      value={data.basics.location}
                      onChange={e => updateBasics("location", e.target.value)}
                      placeholder="e.g. San Francisco, CA"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#52525B]">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                      Link Label / Name
                    </label>
                    <input
                      className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                      value={data.basics.websiteLabel || ""}
                      onChange={e =>
                        updateBasics("websiteLabel", e.target.value)
                      }
                      placeholder="e.g. Website, View Projects, Portfolio"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                      Website / Project URL
                    </label>
                    <div className="relative">
                      <input
                        type="url"
                        className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-2 pr-9 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                        value={data.basics.website || ""}
                        onChange={e => updateBasics("website", e.target.value)}
                        placeholder="e.g. https://alexmorgan.dev"
                      />
                      {data.basics.website && (
                        <a
                          href={
                            data.basics.website.startsWith("http")
                              ? data.basics.website
                              : `https://${data.basics.website}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open link in new tab"
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#52525B] hover:text-[#2563EB] transition"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                            />
                          </svg>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#52525B] mb-1 block uppercase tracking-wider">
                    Professional Summary
                  </label>
                  <textarea
                    rows={5}
                    className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-3 text-xs font-medium text-[#18181B] leading-relaxed focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition resize-y"
                    value={data.basics.summary}
                    onChange={e => updateBasics("summary", e.target.value)}
                    placeholder="Summary of your background, core expertise, and measurable accomplishments..."
                  />
                </div>
              </div>
            )}

            {/* TAB 2: EXPERIENCE */}
            {activeTab === "experience" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider font-display">
                      WORK HISTORY ({data.experience.length})
                    </span>
                    {(data.meta.hiddenSections || []).includes(
                      "experience",
                    ) && (
                      <span className="text-[10px] font-semibold text-amber-700 italic">
                        (Section Hidden)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility("experience")}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                        (data.meta.hiddenSections || []).includes("experience")
                          ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                          : "bg-white text-[#52525B] border-[#E4E4E7] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                      title={
                        (data.meta.hiddenSections || []).includes("experience")
                          ? "Show entire Experience section on resume"
                          : "Hide entire Experience section from resume"
                      }
                      aria-label={
                        (data.meta.hiddenSections || []).includes("experience")
                          ? "Show entire Experience section on resume"
                          : "Hide entire Experience section from resume"
                      }
                    >
                      {(data.meta.hiddenSections || []).includes(
                        "experience",
                      ) ? (
                        <svg
                          className="w-3.5 h-3.5 text-amber-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      )}
                    </button>
                    {data.experience.length > 1 && (
                      <button
                        type="button"
                        onClick={toggleAllExperienceCollapse}
                        className="border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B] px-2.5 py-1.5 rounded-lg text-xs font-semibold font-display transition cursor-pointer"
                        title={
                          data.experience.some(exp => !collapsedExpIds[exp.id])
                            ? "Minimize all roles"
                            : "Expand all roles"
                        }
                      >
                        {data.experience.some(exp => !collapsedExpIds[exp.id])
                          ? "Minimize All"
                          : "Expand All"}
                      </button>
                    )}
                    <button
                      onClick={addExperience}
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>+</span> Add Role
                    </button>
                  </div>
                </div>

                {data.experience.length === 0 ? (
                  <div className="text-center py-8 text-[#52525B] text-xs border border-dashed border-[#E4E4E7] rounded-lg p-6 bg-[#FAFAFA]">
                    No experience entries. Click &quot;+ Add Role&quot; above.
                  </div>
                ) : (
                  data.experience.map((exp, expIdx) => {
                    const isCollapsed = !!collapsedExpIds[exp.id];
                    return (
                      <div
                        key={exp.id || expIdx}
                        className={`border border-[#E4E4E7] rounded-lg bg-white relative shadow-docu-subtle transition ${
                          isCollapsed ? "p-3" : "p-4 flex flex-col gap-3"
                        } ${exp.hidden ? "opacity-60 bg-[#FAFAFA]" : ""}`}
                      >
                        <div
                          className={`flex items-center justify-between gap-2 ${
                            isCollapsed ? "" : "pb-2 border-b border-[#F4F4F5]"
                          }`}
                        >
                          <div
                            onClick={() => toggleExperienceCollapse(exp.id)}
                            className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer group"
                            title={
                              isCollapsed
                                ? "Click to expand role"
                                : "Click to minimize role"
                            }
                          >
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                toggleExperienceCollapse(exp.id);
                              }}
                              className="p-1 rounded text-[#52525B] group-hover:text-[#2563EB] group-hover:bg-[#F4F4F5] transition shrink-0"
                              title={
                                isCollapsed ? "Expand role" : "Minimize role"
                              }
                              aria-label={
                                isCollapsed ? "Expand role" : "Minimize role"
                              }
                            >
                              <svg
                                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                  isCollapsed ? "-rotate-90" : ""
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 9l-7 7-7-7"
                                />
                              </svg>
                            </button>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5 truncate">
                                <span className="text-xs font-bold text-[#18181B] group-hover:text-[#2563EB] transition truncate">
                                  {exp.position || "Untitled Position"}{" "}
                                  {exp.company ? `@ ${exp.company}` : ""}
                                </span>
                                {exp.hidden && (
                                  <span className="text-[10px] font-semibold text-amber-700 italic shrink-0">
                                    (Hidden)
                                  </span>
                                )}
                              </div>
                              {isCollapsed && (
                                <span className="text-[10px] text-[#71717A] truncate">
                                  {[exp.startDate, exp.endDate]
                                    .filter(Boolean)
                                    .join(" – ") || "No dates"}{" "}
                                  • {(exp.highlights || []).length}{" "}
                                  {(exp.highlights || []).length === 1
                                    ? "bullet"
                                    : "bullets"}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={expIdx === 0}
                              onMouseDown={e => e.stopPropagation()}
                              onClick={() => reorderExperience(expIdx, expIdx - 1)}
                              className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer"
                              title={expIdx === 0 ? "Top position" : "Move position up"}
                              aria-label="Move position up"
                            >
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 15l7-7 7 7"
                                />
                              </svg>
                            </button>
                            <button
                              type="button"
                              disabled={expIdx === data.experience.length - 1}
                              onMouseDown={e => e.stopPropagation()}
                              onClick={() => reorderExperience(expIdx, expIdx + 1)}
                              className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer"
                              title={
                                expIdx === data.experience.length - 1
                                  ? "Bottom position"
                                  : "Move position down"
                              }
                              aria-label="Move position down"
                            >
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 9l-7 7-7-7"
                                />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleExperienceVisibility(exp.id)}
                              className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-xs ${
                                exp.hidden
                                  ? "text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200"
                                  : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                              }`}
                              title={
                                exp.hidden
                                  ? "Show on resume (currently hidden)"
                                  : "Hide from resume"
                              }
                              aria-label={
                                exp.hidden
                                  ? "Show on resume (currently hidden)"
                                  : "Hide from resume"
                              }
                            >
                              {exp.hidden ? (
                                <svg
                                  className="w-3.5 h-3.5 text-amber-600"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                  />
                                </svg>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteExperience(exp.id)}
                              className="p-1.5 rounded-lg text-[#DC2626] hover:text-[#B91C1C] hover:bg-rose-50 transition cursor-pointer flex items-center justify-center"
                              title="Delete this role"
                              aria-label="Delete this role"
                            >
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="flex flex-col gap-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[11px] font-semibold text-[#52525B] block mb-1 uppercase tracking-wider">
                              Position
                            </label>
                            <input
                              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                              value={exp.position}
                              onChange={e =>
                                updateExperience(
                                  exp.id,
                                  "position",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-[#52525B] block mb-1 uppercase tracking-wider">
                              Company
                            </label>
                            <input
                              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                              value={exp.company}
                              onChange={e =>
                                updateExperience(
                                  exp.id,
                                  "company",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[11px] font-semibold text-[#52525B] block mb-1 uppercase tracking-wider">
                              Start Date
                            </label>
                            <input
                              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                              value={exp.startDate}
                              onChange={e =>
                                updateExperience(
                                  exp.id,
                                  "startDate",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-[#52525B] block mb-1 uppercase tracking-wider">
                              End Date
                            </label>
                            <input
                              className="w-full bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                              value={exp.endDate}
                              onChange={e =>
                                updateExperience(
                                  exp.id,
                                  "endDate",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                        </div>

                        {/* Highlights */}
                        <div className="flex flex-col gap-2 pt-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-[#52525B] uppercase tracking-wider">
                              BULLET POINTS
                            </label>
                            <button
                              type="button"
                              onClick={() => addHighlight(exp.id)}
                              className="text-xs text-[#2563EB] hover:text-[#1D4ED8] font-semibold transition cursor-pointer flex items-center gap-1"
                            >
                              <span>⊕</span> Add Bullet
                            </button>
                          </div>

                          {(Array.isArray(exp.highlights)
                            ? exp.highlights
                            : []
                          ).map((h, hIdx) => {
                            const bulletKey = `${exp.id}-${hIdx}`;
                            const isDragging =
                              draggedBullet?.expId === exp.id &&
                              draggedBullet?.index === hIdx;
                            const isDragOver =
                              dragOverBullet?.expId === exp.id &&
                              dragOverBullet?.index === hIdx &&
                              draggedBullet?.index !== hIdx;

                            return (
                              <div
                                key={hIdx}
                                draggable={draggableBulletKey === bulletKey}
                                onDragStart={e => {
                                  e.dataTransfer.setData(
                                    "text/plain",
                                    `${exp.id}:${hIdx}`,
                                  );
                                  e.dataTransfer.effectAllowed = "move";
                                  setDraggedBullet({
                                    expId: exp.id,
                                    index: hIdx,
                                  });
                                }}
                                onDragOver={e => {
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = "move";
                                  if (
                                    draggedBullet?.expId === exp.id &&
                                    dragOverBullet?.index !== hIdx
                                  ) {
                                    setDragOverBullet({
                                      expId: exp.id,
                                      index: hIdx,
                                    });
                                  }
                                }}
                                onDrop={e => {
                                  e.preventDefault();
                                  if (
                                    draggedBullet &&
                                    draggedBullet.expId === exp.id
                                  ) {
                                    reorderHighlights(
                                      exp.id,
                                      draggedBullet.index,
                                      hIdx,
                                    );
                                  }
                                  setDraggedBullet(null);
                                  setDragOverBullet(null);
                                  setDraggableBulletKey(null);
                                }}
                                onDragEnd={() => {
                                  setDraggedBullet(null);
                                  setDragOverBullet(null);
                                  setDraggableBulletKey(null);
                                }}
                                className={`flex items-start gap-1.5 p-2 rounded-xl border transition ${
                                  isDragging
                                    ? "opacity-40 border-dashed border-[#2563EB] bg-[#EFF6FF]"
                                    : isDragOver
                                      ? "border-[#2563EB] bg-[#EFF6FF] ring-2 ring-[#2563EB]"
                                      : "bg-[#FAFAFA] border-[#E4E4E7]"
                                }`}
                              >
                                <span
                                  className="text-[#52525B] hover:text-[#18181B] cursor-grab active:cursor-grabbing mt-1 text-xs select-none px-0.5"
                                  onMouseEnter={() =>
                                    setDraggableBulletKey(bulletKey)
                                  }
                                  onMouseLeave={() => {
                                    if (!draggedBullet)
                                      setDraggableBulletKey(null);
                                  }}
                                  onMouseDown={() =>
                                    setDraggableBulletKey(bulletKey)
                                  }
                                  title="Drag to reorder bullet"
                                >
                                  ⠿
                                </span>
                                <textarea
                                  rows={2}
                                  className="flex-1 bg-transparent px-1 py-0.5 text-xs font-medium text-[#18181B] resize-none focus:outline-none leading-relaxed transition"
                                  value={h}
                                  onMouseDown={e => e.stopPropagation()}
                                  onChange={e =>
                                    updateHighlight(
                                      exp.id,
                                      hIdx,
                                      e.target.value,
                                    )
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() => deleteHighlight(exp.id, hIdx)}
                                  onMouseDown={e => e.stopPropagation()}
                                  className="text-[#52525B] hover:text-[#DC2626] text-sm px-1 font-bold mt-0.5 transition cursor-pointer"
                                  title="Delete bullet"
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
                  )}
              </div>
            )}

            {/* TAB 3: EDUCATION */}
            {activeTab === "education" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider font-display">
                      Education ({data.education.length})
                    </span>
                    {(data.meta.hiddenSections || []).includes("education") && (
                      <span className="text-[10px] font-semibold text-amber-700 italic">
                        (Section Hidden)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility("education")}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                        (data.meta.hiddenSections || []).includes("education")
                          ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                          : "bg-white text-[#52525B] border-[#E4E4E7] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                      title={
                        (data.meta.hiddenSections || []).includes("education")
                          ? "Show entire Education section on resume"
                          : "Hide entire Education section from resume"
                      }
                      aria-label={
                        (data.meta.hiddenSections || []).includes("education")
                          ? "Show entire Education section on resume"
                          : "Hide entire Education section from resume"
                      }
                    >
                      {(data.meta.hiddenSections || []).includes(
                        "education",
                      ) ? (
                        <svg
                          className="w-3.5 h-3.5 text-amber-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={addEducation}
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>+</span> Add Education
                    </button>
                  </div>
                </div>

                {data.education.length === 0 ? (
                  <div className="text-center py-8 text-[#52525B] text-xs border border-dashed border-[#E4E4E7] rounded-lg p-6 bg-[#FAFAFA]">
                    No education entries. Click &quot;+ Add Education&quot;
                    above.
                  </div>
                ) : (
                  data.education.map((edu, eduIdx) => (
                    <div
                      key={edu.id || eduIdx}
                      className={`border border-[#E4E4E7] hover:border-[#2563EB] rounded-lg p-4 bg-white flex flex-col gap-3 shadow-docu-subtle transition ${
                        edu.hidden ? "opacity-60 bg-[#FAFAFA]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
                        <div className="flex items-center gap-2 truncate max-w-[260px]">
                          <span className="text-xs font-bold font-display text-[#18181B] truncate">
                            {edu.institution || "New School"}
                          </span>
                          {edu.hidden && (
                            <span className="text-[10px] font-semibold text-amber-700 italic">
                              (Hidden)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleEducationVisibility(edu.id)}
                            className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-xs ${
                              edu.hidden
                                ? "text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200"
                                : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                            }`}
                            title={
                              edu.hidden
                                ? "Show on resume (currently hidden)"
                                : "Hide from resume"
                            }
                            aria-label={
                              edu.hidden
                                ? "Show on resume (currently hidden)"
                                : "Hide from resume"
                            }
                          >
                            {edu.hidden ? (
                              <svg
                                className="w-3.5 h-3.5 text-amber-600"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                                />
                              </svg>
                            ) : (
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                />
                              </svg>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEducation(edu.id)}
                            className="p-1.5 rounded-lg text-[#DC2626] hover:text-[#B91C1C] hover:bg-rose-50 transition cursor-pointer flex items-center justify-center"
                            title="Delete education entry"
                            aria-label="Delete education entry"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#52525B] block mb-1 font-display">
                          Institution
                        </label>
                        <input
                          className="w-full bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                          value={edu.institution}
                          onChange={e =>
                            updateEducation(
                              edu.id,
                              "institution",
                              e.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-[#52525B] block mb-1 font-display">
                            Degree
                          </label>
                          <input
                            className="w-full bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                            value={edu.degree}
                            onChange={e =>
                              updateEducation(edu.id, "degree", e.target.value)
                            }
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-[#52525B] block mb-1 font-display">
                            End Date
                          </label>
                          <input
                            className="w-full bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                            value={edu.endDate}
                            onChange={e =>
                              updateEducation(edu.id, "endDate", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: SKILLS */}
            {activeTab === "skills" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider font-display">
                      Skill Groups ({data.skills.length})
                    </span>
                    {(data.meta.hiddenSections || []).includes("skills") && (
                      <span className="text-[10px] font-semibold text-amber-700 italic">
                        (Section Hidden)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility("skills")}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                        (data.meta.hiddenSections || []).includes("skills")
                          ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                          : "bg-white text-[#52525B] border-[#E4E4E7] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                      title={
                        (data.meta.hiddenSections || []).includes("skills")
                          ? "Show entire Skills section on resume"
                          : "Hide entire Skills section from resume"
                      }
                      aria-label={
                        (data.meta.hiddenSections || []).includes("skills")
                          ? "Show entire Skills section on resume"
                          : "Hide entire Skills section from resume"
                      }
                    >
                      {(data.meta.hiddenSections || []).includes("skills") ? (
                        <svg
                          className="w-3.5 h-3.5 text-amber-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      )}
                    </button>
                    {data.skills.length > 1 && (
                      <button
                        type="button"
                        onClick={toggleAllSkillsCollapse}
                        className="border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#18181B] px-2.5 py-1.5 rounded-lg text-xs font-semibold font-display transition cursor-pointer"
                        title={
                          data.skills.some((_, idx) => !collapsedSkillIds[idx])
                            ? "Minimize all skills"
                            : "Expand all skills"
                        }
                      >
                        {data.skills.some((_, idx) => !collapsedSkillIds[idx])
                          ? "Minimize All"
                          : "Expand All"}
                      </button>
                    )}
                    <button
                      onClick={addSkillCategory}
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>+</span> Add Group
                    </button>
                  </div>
                </div>

                {data.skills.length === 0 ? (
                  <div className="text-center py-8 text-[#52525B] text-xs border border-dashed border-[#E4E4E7] rounded-lg p-6 bg-[#FAFAFA]">
                    No skills added. Click &quot;+ Add Group&quot; above.
                  </div>
                ) : (
                  data.skills.map((s, sIdx) => {
                    const isCollapsed = !!collapsedSkillIds[sIdx];
                    return (
                      <div
                        key={sIdx}
                        className={`border border-[#E4E4E7] rounded-lg bg-white relative shadow-docu-subtle transition ${
                          isCollapsed ? "p-3" : "p-4 flex flex-col gap-3"
                        } ${s.hidden ? "opacity-60 bg-[#FAFAFA]" : ""}`}
                      >
                        <div
                          className={`flex items-center justify-between gap-2 ${
                            isCollapsed ? "" : "pb-2 border-b border-[#F4F4F5]"
                          }`}
                        >
                          <div
                            onClick={() => toggleSkillCollapse(sIdx)}
                            className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer group"
                            title={
                              isCollapsed
                                ? "Click to expand skill group"
                                : "Click to minimize skill group"
                            }
                          >
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                toggleSkillCollapse(sIdx);
                              }}
                              className="p-1 rounded text-[#52525B] group-hover:text-[#2563EB] group-hover:bg-[#F4F4F5] transition shrink-0"
                              title={
                                isCollapsed
                                  ? "Expand skill group"
                                  : "Minimize skill group"
                              }
                              aria-label={
                                isCollapsed
                                  ? "Expand skill group"
                                  : "Minimize skill group"
                              }
                            >
                              <svg
                                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                  isCollapsed ? "-rotate-90" : ""
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 9l-7 7-7-7"
                                />
                              </svg>
                            </button>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5 truncate">
                                <span className="text-xs font-bold font-display text-[#18181B] group-hover:text-[#2563EB] transition truncate">
                                  {s.category || "Untitled Category"}
                                </span>
                                {s.hidden && (
                                  <span className="text-[10px] font-semibold text-amber-700 italic shrink-0">
                                    (Hidden)
                                  </span>
                                )}
                              </div>
                              {isCollapsed && (
                                <span className="text-[10px] text-[#71717A] truncate">
                                  {(s.items || []).length}{" "}
                                  {(s.items || []).length === 1
                                    ? "skill"
                                    : "skills"}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleSkillVisibility(sIdx)}
                              className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 text-xs ${
                                s.hidden
                                  ? "text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200"
                                  : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                              }`}
                              title={
                                s.hidden
                                  ? "Show on resume (currently hidden)"
                                  : "Hide from resume"
                              }
                              aria-label={
                                s.hidden
                                  ? "Show on resume (currently hidden)"
                                  : "Hide from resume"
                              }
                            >
                              {s.hidden ? (
                                <svg
                                  className="w-3.5 h-3.5 text-amber-600"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                  />
                                </svg>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSkillCategory(sIdx)}
                              className="p-1.5 rounded-lg text-[#DC2626] hover:text-[#B91C1C] hover:bg-rose-50 transition cursor-pointer flex items-center justify-center"
                              title="Delete skill group"
                              aria-label="Delete skill group"
                            >
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="flex flex-col gap-3">
                            <div>
                              <label className="text-[11px] font-semibold text-[#52525B] block mb-1 font-display">
                                Category Title
                              </label>
                              <input
                                className="w-full bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                                value={s.category}
                                onChange={e =>
                                  updateSkillCategory(sIdx, e.target.value)
                                }
                              />
                            </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[11px] font-semibold text-[#52525B] font-display">
                            Skills & Competencies ({(s.items || []).length})
                          </label>
                        </div>

                        {/* Interactive Tag Chips Container */}
                        <div className="min-h-[44px] p-2 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg flex flex-wrap gap-1.5">
                          {!s.items || s.items.length === 0 ? (
                            <span className="text-[11px] text-[#71717A] italic py-1 px-1">
                              No skills added yet. Type below and press Enter.
                            </span>
                          ) : (
                            s.items.map((item, itemIdx) => {
                              const isEditing =
                                editingSkill?.catIdx === sIdx &&
                                editingSkill?.itemIdx === itemIdx;

                              if (isEditing) {
                                return (
                                  <input
                                    key={itemIdx}
                                    autoFocus
                                    type="text"
                                    value={editingSkillText}
                                    onChange={e =>
                                      setEditingSkillText(e.target.value)
                                    }
                                    onBlur={() => {
                                      if (editingSkillText.trim()) {
                                        updateSingleSkillItem(
                                          sIdx,
                                          itemIdx,
                                          editingSkillText.trim(),
                                        );
                                      }
                                      setEditingSkill(null);
                                    }}
                                    onKeyDown={e => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        if (editingSkillText.trim()) {
                                          updateSingleSkillItem(
                                            sIdx,
                                            itemIdx,
                                            editingSkillText.trim(),
                                          );
                                        }
                                        setEditingSkill(null);
                                      } else if (e.key === "Escape") {
                                        setEditingSkill(null);
                                      }
                                    }}
                                    className="bg-white border border-[#2563EB] rounded-lg px-2.5 py-1 text-xs text-[#18181B] font-medium outline-none ring-2 ring-[#2563EB]/20 shadow-docu-subtle"
                                  />
                                );
                              }

                              return (
                                <span
                                  key={itemIdx}
                                  className="group inline-flex items-center gap-1.5 bg-white border border-[#E4E4E7] hover:border-[#2563EB] text-[#18181B] pl-2.5 pr-1.5 py-1 rounded-lg text-xs font-medium shadow-docu-subtle transition"
                                >
                                  <span
                                    onClick={() => {
                                      setEditingSkill({
                                        catIdx: sIdx,
                                        itemIdx,
                                      });
                                      setEditingSkillText(item);
                                    }}
                                    className="cursor-pointer hover:text-[#2563EB] select-text"
                                    title="Click to edit competency"
                                  >
                                    {item}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeSkillItem(sIdx, itemIdx)
                                    }
                                    className="text-[#71717A] hover:text-[#DC2626] hover:bg-[#F4F4F5] p-0.5 rounded transition cursor-pointer"
                                    title="Remove competency"
                                  >
                                    <svg
                                      className="w-3 h-3"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M6 18L18 6M6 6l12 12"
                                      />
                                    </svg>
                                  </button>
                                </span>
                              );
                            })
                          )}
                        </div>

                        {/* Add Skill Input Bar */}
                        <div className="flex items-center gap-2 mt-2">
                          <input
                            type="text"
                            placeholder="Add skill or competency (press Enter to add)..."
                            value={newSkillDrafts[sIdx] || ""}
                            onChange={e =>
                              setNewSkillDrafts(prev => ({
                                ...prev,
                                [sIdx]: e.target.value,
                              }))
                            }
                            onKeyDown={e => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const val = (
                                  newSkillDrafts[sIdx] || ""
                                ).trim();
                                if (val) {
                                  addSkillItem(sIdx, val);
                                  setNewSkillDrafts(prev => ({
                                    ...prev,
                                    [sIdx]: "",
                                  }));
                                }
                              }
                            }}
                            className="flex-1 bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const val = (
                                newSkillDrafts[sIdx] || ""
                              ).trim();
                              if (val) {
                                addSkillItem(sIdx, val);
                                setNewSkillDrafts(prev => ({
                                  ...prev,
                                  [sIdx]: "",
                                }));
                              }
                            }}
                            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition shrink-0 cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
                )}
              </div>
            )}

            {/* TAB 4.5: CUSTOM SECTIONS */}
            {activeTab === "sections" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#18181B] uppercase tracking-wider font-display">
                    Additional Sections ({(data.customSections || []).length})
                  </span>
                  <button
                    onClick={addCustomSection}
                    className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>+</span> Add Section
                  </button>
                </div>

                {!data.customSections || data.customSections.length === 0 ? (
                  <div className="text-center py-8 text-[#52525B] text-xs border border-dashed border-[#E4E4E7] rounded-lg p-6 bg-[#FAFAFA]">
                    No additional sections added. Click &quot;+ Add
                    Section&quot; to add Languages, References, or
                    Certifications.
                  </div>
                ) : (
                  data.customSections.map((sec, secIdx) => (
                    <div
                      key={secIdx}
                      className="border border-[#E4E4E7] hover:border-[#2563EB] rounded-lg p-4 bg-white flex flex-col gap-3 shadow-docu-subtle transition"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5]">
                        <input
                          className="font-bold text-xs font-display text-[#18181B] bg-transparent border-b border-transparent hover:border-[#E4E4E7] focus:border-[#2563EB] focus:outline-none px-1"
                          value={sec.title}
                          placeholder="Section Title (e.g. Languages, References)"
                          onChange={e =>
                            updateCustomSectionTitle(secIdx, e.target.value)
                          }
                        />
                        <button
                          type="button"
                          onClick={() => deleteCustomSection(secIdx)}
                          className="p-1.5 rounded-lg text-[#DC2626] hover:text-[#B91C1C] hover:bg-rose-50 transition cursor-pointer flex items-center justify-center"
                          title="Delete section"
                          aria-label="Delete section"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>

                      <div className="space-y-2 mt-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold text-[#52525B] font-display">
                            Items / Details
                          </label>
                          <button
                            onClick={() => addCustomItem(secIdx)}
                            className="text-xs text-[#2563EB] hover:text-[#1D4ED8] font-bold font-display transition cursor-pointer"
                          >
                            + Add Line
                          </button>
                        </div>

                        {sec.items.map((item, itemIdx) => (
                          <div
                            key={itemIdx}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              className="flex-1 bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition"
                              value={item}
                              placeholder="Detail line..."
                              onChange={e =>
                                updateCustomItem(
                                  secIdx,
                                  itemIdx,
                                  e.target.value,
                                )
                              }
                            />
                            <button
                              onClick={() => deleteCustomItem(secIdx, itemIdx)}
                              className="text-[#52525B] hover:text-[#DC2626] text-xs px-1 font-bold transition cursor-pointer"
                              title="Remove line"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}

                {/* Page Footer & Page Numbers Settings */}
                <div className="border border-[#E4E4E7] rounded-lg p-4 bg-white flex flex-col gap-3 shadow-docu-subtle mt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-[#18181B] font-display uppercase tracking-wider">
                        Page Footer & Numbers
                      </h3>
                      <p className="text-[11px] text-[#71717A] mt-0.5">
                        Hidden by default. Optionally display page counting and a custom footer note on each sheet.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-2 border-t border-[#F4F4F5]">
                    <div>
                      <span className="text-xs font-bold text-[#18181B] font-display">
                        Page Numbers
                      </span>
                      <p className="text-[11px] text-[#71717A]">
                        Show &quot;Page X of Y&quot; on the bottom-right
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(data.meta?.showPageNumbers)}
                      onClick={() => {
                        set({
                          ...data,
                          meta: {
                            ...data.meta,
                            showPageNumbers: !data.meta?.showPageNumbers,
                          },
                        });
                      }}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        data.meta?.showPageNumbers
                          ? "bg-[#2563EB]"
                          : "bg-[#E4E4E7]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                          data.meta?.showPageNumbers
                            ? "translate-x-4"
                            : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-2 border-t border-[#F4F4F5]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#18181B] font-display">
                        Footer Note / Contact
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            set({
                              ...data,
                              meta: {
                                ...data.meta,
                                footerText: data.basics.fullName || "",
                              },
                            });
                          }}
                          className="text-[10px] text-[#2563EB] hover:text-[#1D4ED8] font-semibold transition cursor-pointer"
                        >
                          Use Name
                        </button>
                        <span className="text-[#D4D4D8] text-[10px]">•</span>
                        <button
                          type="button"
                          onClick={() => {
                            set({
                              ...data,
                              meta: {
                                ...data.meta,
                                footerText: data.basics.email || "",
                              },
                            });
                          }}
                          className="text-[10px] text-[#2563EB] hover:text-[#1D4ED8] font-semibold transition cursor-pointer"
                        >
                          Use Email
                        </button>
                        {data.meta?.footerText && (
                          <>
                            <span className="text-[#D4D4D8] text-[10px]">•</span>
                            <button
                              type="button"
                              onClick={() => {
                                set({
                                  ...data,
                                  meta: {
                                    ...data.meta,
                                    footerText: "",
                                  },
                                });
                              }}
                              className="text-[10px] text-[#DC2626] hover:text-[#B91C1C] font-semibold transition cursor-pointer"
                            >
                              Clear
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={data.meta?.footerText || ""}
                      onChange={e => {
                        set({
                          ...data,
                          meta: {
                            ...data.meta,
                            footerText: e.target.value,
                          },
                        });
                      }}
                      placeholder="Empty by default (e.g. Full Name, Email, or note)"
                      className="w-full bg-white border border-[#E4E4E7] rounded-lg px-3 py-1.5 text-xs font-medium text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: AI REVIEW & ROAST */}
            {activeTab === "review" && (
              <div className="flex flex-col gap-4">
                {/* Audit Error Notification */}
                {errorMsg && (
                  <div className="bg-[#FFF8F5] text-[#9A3412] border border-[#FFD8B0] rounded-lg p-4 text-xs flex flex-col gap-2 shadow-docu-subtle">
                    <div className="flex items-center justify-between font-bold text-[#C2410C]">
                      <span className="flex items-center gap-1.5 font-display text-[11px] uppercase tracking-wider">
                        <svg
                          className="w-4 h-4 text-[#EA580B]"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                          />
                        </svg>
                        AI Audit Error
                      </span>
                      <button
                        onClick={() => setErrorMsg(null)}
                        className="text-[#9A3412] hover:text-[#C2410C] font-bold px-1 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="leading-relaxed text-[#18181B]">{errorMsg}</p>
                    <button
                      type="button"
                      onClick={() => onReview(hasRoasted)}
                      className="self-start mt-1 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg font-bold font-display text-[11px] transition active:scale-95 cursor-pointer shadow-docu-subtle"
                    >
                      Retry Audit
                    </button>
                  </div>
                )}
                {/* Tough Love Roast Card (Only shows if Roast button was clicked) */}
                {hasRoasted &&
                  (isAuditing && !auditSummary?.roast ? (
                    <div className="bg-white rounded-lg border border-[#E4E4E7] p-4 sm:p-5 shadow-docu-subtle flex flex-col gap-3 text-[#18181B]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0 border border-[#BFDBFE]">
                            <svg
                              className="w-3.5 h-3.5 animate-spin"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                            </svg>
                          </span>
                          <span className="text-[10px] font-bold tracking-wider uppercase font-display text-[#2563EB]">
                            TOUGH LOVE ROAST
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#2563EB] font-display">
                          ROASTING...
                        </span>
                      </div>
                      <div>
                        <div className="h-5 bg-[#F4F4F5] rounded w-2/3 mb-2"></div>
                        <div className="h-3.5 bg-[#F4F4F5] rounded w-full mb-1.5"></div>
                        <div className="h-3.5 bg-[#F4F4F5] rounded w-4/5"></div>
                      </div>
                    </div>
                  ) : auditSummary?.roast ? (
                    <div className="bg-white rounded-lg border border-[#E4E4E7] p-4 sm:p-5 shadow-docu-subtle flex flex-col gap-3.5 transition-all text-[#18181B]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase font-display text-[#EA580B]">
                          <svg
                            className="w-3.5 h-3.5 text-[#EA580B]"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                          </svg>
                          <span>TOUGH LOVE ROAST</span>
                        </div>
                        <span className="text-xs font-bold text-[#9A3412] font-display">
                          {auditSummary.roast.verdict}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base sm:text-lg font-bold font-display text-[#18181B] tracking-tight leading-snug">
                          {auditSummary.roast.headline}
                        </h3>
                        <p className="text-xs text-[#52525B] leading-relaxed mt-1.5 font-normal">
                          {auditSummary.roast.critique}
                        </p>
                      </div>

                      {/* Punchline Callout Box */}
                      <div className="bg-[#FAFAFA] rounded-lg p-3 sm:p-3.5 text-xs flex flex-col gap-1 border border-[#BFDBFE] shadow-docu-subtle">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#2563EB] font-display">
                          <span className="text-xs leading-none">”</span>
                          <span>THE PUNCHLINE</span>
                        </div>
                        <p className="text-xs font-semibold text-[#18181B] italic leading-relaxed">
                          &quot;{auditSummary.roast.punchline}&quot;
                        </p>
                      </div>
                    </div>
                  ) : null)}

                {/* When NO audit has run yet and not currently auditing */}
                {!auditSummary && !isAuditing && (
                  <div className="bg-white rounded-lg border border-[#E4E4E7] p-6 text-center flex flex-col items-center gap-3.5 shadow-docu-subtle">
                    <div className="w-12 h-12 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center">
                      <svg
                        className="w-6 h-6"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <path d="m9 15 2 2 4-4" />
                      </svg>
                    </div>
                    <div className="flex flex-col gap-1 max-w-sm">
                      <h3 className="text-base font-bold font-display text-[#18181B]">
                        No AI Review Results Yet
                      </h3>
                      <p className="text-xs text-[#52525B] leading-relaxed">
                        Run a fact-based ATS audit to inspect this resume for
                        quantifiable metrics, action verb strength, and ATS
                        parsing readiness.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onReview(false)}
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2 rounded-xl text-xs font-bold font-display flex items-center gap-2 transition active:scale-95 cursor-pointer shadow-docu-subtle"
                    >
                      <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                      </svg>
                      <span>Run AI Review</span>
                    </button>
                  </div>
                )}

                {/* While auditing without existing summary */}
                {isAuditing && !auditSummary && (
                  <div className="bg-white rounded-lg border border-[#E4E4E7] p-6 text-center flex flex-col items-center gap-3 shadow-docu-subtle">
                    <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                      <svg
                        className="w-5 h-5 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"
                        />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-[#18181B] font-display">
                      Auditing resume against ATS standards...
                    </p>
                    <p className="text-[11px] text-[#52525B]">
                      Analyzing metrics, action verbs, and structural
                      readability.
                    </p>
                  </div>
                )}

                {/* Bento Hero Card: AI Optimization (Rendered ONLY with real auditSummary) */}
                {auditSummary && (
                  <div className="bg-white rounded-lg border border-[#E4E4E7] p-4 sm:p-5 shadow-docu-subtle flex flex-col gap-3.5">
                    {/* Header Tag & Target Info */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase font-display text-[#2563EB]">
                        AI OPTIMIZATION
                      </div>
                      <span className="text-xs font-bold text-[#16A34A] font-display flex items-center gap-1">
                        <svg
                          className="w-3 h-3 text-[#16A34A]"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        {auditSummary.benchmarkLabel ||
                          (data.basics.headline
                            ? `Target: ${data.basics.headline}`
                            : "ATS Benchmark Audit")}
                      </span>
                    </div>

                    {/* Big Metric Headline & Radial Gauge */}
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-2xl font-bold font-display text-[#18181B] tracking-tight">
                            {auditSummary.atsScore}% ATS Match
                          </h3>
                        </div>
                        <p className="text-xs text-[#52525B] mt-0.5">
                          {auditSummary.atsScore >= 85
                            ? "High alignment with automated recruiter and ATS filtering criteria."
                            : auditSummary.atsScore >= 70
                              ? "Moderate ATS alignment. Action verb and metric enhancements recommended."
                              : "Identified ATS gaps. Review itemized suggestions below to optimize pass rate."}
                        </p>
                      </div>
                      <RadialGauge score={auditSummary.atsScore} />
                    </div>

                    {/* 4 KPI Score Tiles */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#F4F4F5]">
                      <div className="bg-[#F4F4F5] rounded-lg p-2.5 text-center border border-[#E4E4E7]">
                        <div className="text-base font-bold font-display text-[#18181B]">
                          {auditSummary.overallScore}
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#52525B]">
                          OVERALL
                        </div>
                      </div>
                      <div className="bg-[#F4F4F5] rounded-lg p-2.5 text-center border border-[#E4E4E7]">
                        <div className="text-base font-bold font-display text-[#18181B]">
                          {auditSummary.metricScore}%
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#52525B]">
                          METRICS
                        </div>
                      </div>
                      <div className="bg-[#F4F4F5] rounded-lg p-2.5 text-center border border-[#E4E4E7]">
                        <div className="text-base font-bold font-display text-[#18181B]">
                          {auditSummary.clarityScore}%
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#52525B]">
                          CLARITY
                        </div>
                      </div>
                      <div className="bg-[#F4F4F5] rounded-lg p-2.5 text-center border border-[#E4E4E7]">
                        <div className="text-base font-bold font-display text-[#18181B]">
                          {auditSummary.atsScore}%
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#52525B]">
                          ATS
                        </div>
                      </div>
                    </div>

                    {/* Key Strengths Detected Box */}
                    {auditSummary.keyStrengths &&
                      auditSummary.keyStrengths.length > 0 && (
                        <div className="bg-[#F0FDF4]/50 border border-[#BBF7D0] rounded-lg p-3 text-xs flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5 text-[#16A34A] font-bold text-[11px] uppercase tracking-wide font-display">
                            <svg
                              className="w-3.5 h-3.5 text-[#16A34A]"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            KEY STRENGTHS DETECTED
                          </div>
                          <ul className="space-y-1 text-[#166534] text-xs pl-5 list-disc marker:text-[#16A34A]">
                            {auditSummary.keyStrengths.map((str, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {str}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Top Priorities Detected Box */}
                    {auditSummary.topPriorities &&
                      auditSummary.topPriorities.length > 0 && (
                        <div className="bg-[#FFF8F5] border border-[#FFD8B0] rounded-lg p-3 text-xs flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5 text-[#C2410C] font-bold text-[11px] uppercase tracking-wide font-display">
                            <svg
                              className="w-3.5 h-3.5 text-[#EA580B]"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                              />
                            </svg>
                            TOP ATS PRIORITIES
                          </div>
                          <ul className="space-y-1 text-[#9A3412] text-xs pl-5 list-disc marker:text-[#EA580B]">
                            {auditSummary.topPriorities.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}

                {/* Recommendations Section */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-[#52525B] font-display">
                      <span>RECOMMENDATIONS ({unappliedCount} Active)</span>
                    </div>
                    {suggestions.length > 0 && (
                      <button
                        onClick={clearSuggestions}
                        className="text-[11px] text-[#52525B] hover:text-[#18181B] transition cursor-pointer font-medium"
                      >
                        Clear suggestions
                      </button>
                    )}
                  </div>

                  {suggestions.length === 0 && !isAuditing && (
                    <div className="text-center py-8 text-[#52525B] text-xs border border-dashed border-[#E4E4E7] rounded-lg p-6 bg-[#FAFAFA]">
                      {auditSummary
                        ? "No active recommendations. Your resume passes all audited ATS criteria!"
                        : "No recommendations yet. Click 'Run AI Review' or 'Re-score' to audit this resume."}
                    </div>
                  )}

                  {suggestions.map(sug => {
                    const isApplied = sug.applied;

                    return (
                      <div
                        key={sug.id}
                        className={`border rounded-lg p-4 flex flex-col gap-2.5 transition shadow-docu-subtle ${
                          isApplied
                            ? "bg-[#F0FDF4]/30 border-[#BBF7D0]"
                            : "bg-white border-[#E4E4E7] hover:border-[#2563EB]"
                        }`}
                      >
                        {/* Tags & Impact */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap text-xs">
                            <span className="font-bold uppercase tracking-wider text-[#18181B] font-display text-[10px]">
                              {sug.section}
                            </span>
                            <span className="text-[#71717A] font-medium font-display capitalize text-[10px]">
                              • {sug.category.replace("-", " ")}
                            </span>
                            {isApplied && (
                              <span className="font-bold text-[#16A34A] font-display text-[10px]">
                                • Applied ✓
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-[#16A34A] font-display flex items-center gap-0.5">
                              <span>↗</span>
                              <span>
                                {sug.category === "metric"
                                  ? "+8 pts impact"
                                  : sug.category === "clarity"
                                    ? "+6 pts impact"
                                    : "+5 pts impact"}
                              </span>
                            </span>
                            <button
                              onClick={() => dismissSuggestion(sug.id)}
                              className="text-[#71717A] hover:text-[#DC2626] text-sm font-bold transition px-1"
                              title="Dismiss suggestion"
                            >
                              ×
                            </button>
                          </div>
                        </div>

                        {/* Title & Explanation */}
                        <div>
                          <h4 className="text-xs font-bold text-[#18181B] font-display">
                            {sug.title}
                          </h4>
                          <p className="text-xs text-[#52525B] leading-relaxed mt-1">
                            {sug.explanation}
                          </p>
                        </div>

                        {/* Before / After Diff comparison */}
                        <div className="flex flex-col gap-2 text-xs">
                          <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg p-2.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-[#71717A] block mb-1 font-display">
                              CURRENT PHRASING
                            </span>
                            <p className="text-[#52525B] text-[11px] leading-relaxed italic">
                              &quot;{sug.originalText}&quot;
                            </p>
                          </div>
                          <div className="bg-[#F0FDF4]/40 border border-[#BBF7D0] rounded-xl p-2.5">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-[#16A34A] font-display flex items-center gap-1">
                                <svg
                                  className="w-3 h-3 text-[#16A34A]"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                SUGGESTED REVISION
                              </span>
                              <span className="bg-[#16A34A] text-white text-[9px] font-bold px-1.5 py-0.2 rounded font-display">
                                Recommended
                              </span>
                            </div>
                            <p className="text-[#166534] font-medium text-[11px] leading-relaxed">
                              &quot;{sug.suggestedText}&quot;
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            onClick={() => handleEditManually(sug)}
                            className="border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#18181B] px-3 py-1.5 rounded-lg text-xs font-semibold font-display transition cursor-pointer"
                          >
                            Edit Manually
                          </button>
                          <button
                            onClick={() => handleApplySuggestion(sug)}
                            disabled={isApplied}
                            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold font-display shadow-docu-subtle transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer active:scale-98"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                              />
                            </svg>
                            <span>
                              {isApplied ? "Applied ✓" : "Apply with AI"}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Target Job Description Tailoring Banner / Launcher */}
                <div className="p-3.5 sm:p-4 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg flex flex-col gap-3 mt-3 shadow-docu-subtle">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] text-base font-bold shrink-0 mt-0.5">
                      🎯
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                        <span className="text-xs font-bold text-[#18181B] font-display">
                          Tailor to Target Job
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#16A34A] whitespace-nowrap shrink-0">
                          ATS Boost
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] leading-relaxed">
                        Paste a target job posting to bridge keyword gaps,
                        fine-tune your resume, and generate likely interview
                        questions.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTailorModalOpen(true)}
                    className="w-full py-2 px-3 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1D4ED8] rounded-xl transition cursor-pointer shadow-docu-subtle flex items-center justify-center gap-1.5"
                  >
                    <span>Tailor Resume to Job Description</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Hiring Team Discovery & Outreach Launcher */}
                <div className="p-3.5 sm:p-4 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg flex flex-col gap-3 mt-3 shadow-docu-subtle">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] text-base font-bold shrink-0 mt-0.5">
                      👥
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                        <span className="text-xs font-bold text-[#18181B] font-display">
                          Hiring Team & Outreach
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] whitespace-nowrap shrink-0">
                          Direct Contact
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] leading-relaxed">
                        Identify decision-makers, launch targeted LinkedIn &
                        Google searches, craft authentic outreach, and track
                        communication.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHiringTeamContext({
                        companyName: "",
                        targetRole: data.basics.headline || "",
                        jobDescription: "",
                      });
                      setIsHiringTeamModalOpen(true);
                    }}
                    className="w-full py-2 px-3 text-xs font-bold text-[#18181B] bg-white hover:bg-[#F4F4F5] border border-[#E4E4E7] rounded-xl transition cursor-pointer shadow-docu-subtle flex items-center justify-center gap-1.5"
                  >
                    <span>Discover Hiring Team & Outreach</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Freeform Prompt / Chat Assistant (Bottom Docked) */}
                <div className="border border-[#E4E4E7] rounded-lg p-3 bg-white flex flex-col gap-2 mt-2 shadow-docu-subtle">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-xs font-bold font-display text-[#18181B]">
                      <svg
                        className="w-3.5 h-3.5 text-[#2563EB]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                        />
                      </svg>
                      Custom AI Request
                    </span>
                    {isRecording ? (
                      <span className="text-[10px] text-[#DC2626] font-bold flex items-center gap-1 font-display">
                        Recording voice... Click mic to transcribe
                      </span>
                    ) : isTranscribing ? (
                      <span className="text-[10px] text-[#2563EB] font-bold flex items-center gap-1 font-display">
                        <svg
                          className="w-3 h-3 animate-spin text-[#2563EB]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        >
                          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                        </svg>
                        Transcribing with AI...
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#52525B]">
                        Press Enter to send request
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 flex items-center">
                      <input
                        type="text"
                        className={`w-full bg-[#FAFAFA] border rounded-lg pl-3 pr-9 py-2 text-xs font-medium text-[#18181B] focus:outline-none placeholder:text-[#52525B]/70 transition ${
                          isRecording
                            ? "border-[#DC2626] ring-2 ring-[#DC2626]/20"
                            : isTranscribing
                              ? "border-[#2563EB] ring-2 ring-[#2563EB]/20"
                              : "border-[#E4E4E7] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 focus:bg-white"
                        }`}
                        placeholder={
                          isRecording
                            ? "Listening to your voice... Click mic to stop and transcribe"
                            : isTranscribing
                              ? "Transcribing audio with Gemini..."
                              : "Custom AI Request (e.g. 'Punch up leadership bullets')"
                        }
                        value={chat}
                        disabled={isChatting || isTranscribing}
                        onChange={e => setChat(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            onChat();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={toggleVoiceRecording}
                        disabled={isChatting || isTranscribing}
                        title={
                          isRecording
                            ? "Stop recording and transcribe"
                            : "Dictate with voice"
                        }
                        className={`absolute right-2 p-1.5 rounded-lg transition-all cursor-pointer ${
                          isRecording
                            ? "bg-[#DC2626] text-white shadow-docu-subtle"
                            : isTranscribing
                              ? "text-[#2563EB] cursor-wait"
                              : "text-[#52525B] hover:text-[#2563EB] hover:bg-[#EFF6FF]"
                        }`}
                      >
                        {isTranscribing ? (
                          <svg
                            className="w-3.5 h-3.5 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                        ) : isRecording ? (
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <rect x="6" y="6" width="12" height="12" rx="2" />
                          </svg>
                        ) : (
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                            <line x1="12" x2="12" y1="19" y2="22" />
                          </svg>
                        )}
                      </button>
                    </div>
                    <button
                      onClick={() => onChat()}
                      disabled={
                        isChatting ||
                        isRecording ||
                        isTranscribing ||
                        !chat.trim()
                      }
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-2 rounded-xl text-xs font-bold font-display shadow-docu-subtle transition disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <span>{isChatting ? "Updating..." : "Send"}</span>
                      <span>→</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#52525B] px-1">
                    <span>Press Enter to send request to Gemini</span>
                    <span>Shift + Enter for new line</span>
                  </div>

                  {/* 1-Click Prompt Presets (Hardened Resume Engineering Formula) */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E4E4E7]/70">
                    <span className="text-[10px] font-bold text-[#52525B] uppercase tracking-wider font-display mr-0.5">
                      Prompts:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setChat(
                          "Rewrite my bullet points using the formula: Action Verb + Task + Measurable Result.",
                        )
                      }
                      className="text-[10px] font-medium px-2 py-0.5 bg-[#FAFAFA] hover:bg-[#EFF6FF] text-[#2563EB] border border-[#E4E4E7] hover:border-[#2563EB] rounded-md transition cursor-pointer"
                    >
                      Action + Task + Result
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setChat(
                          "Do a final polish: check for consistency in tense, eliminate any clichés or overused phrases (like 'team player' or 'hardworking'), and replace with powerful language.",
                        )
                      }
                      className="text-[10px] font-medium px-2 py-0.5 bg-[#FAFAFA] hover:bg-[#EFF6FF] text-[#2563EB] border border-[#E4E4E7] hover:border-[#2563EB] rounded-md transition cursor-pointer"
                    >
                      Final Polish & Fluff Check
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setChat(
                          "Rewrite my resume summary and skills section with authentic industry terminology so it sounds like I belong in this industry not like a generic applicant.",
                        )
                      }
                      className="text-[10px] font-medium px-2 py-0.5 bg-[#FAFAFA] hover:bg-[#EFF6FF] text-[#2563EB] border border-[#E4E4E7] hover:border-[#2563EB] rounded-md transition cursor-pointer"
                    >
                      Industry Tone Match
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: IMPORT & TOOLS */}
            {activeTab === "import" && (
              <div className="flex flex-col gap-4">
                {/* Option A: Upload File */}
                <div className="border border-[#E4E4E7] hover:border-[#2563EB] rounded-lg p-5 bg-white flex flex-col gap-3 shadow-docu-subtle transition">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold font-display text-[#18181B] uppercase tracking-wider">
                      Option A: Upload Document
                    </h3>
                  </div>
                  <p className="text-xs text-[#52525B]">
                    Supports any resume template format. AI transcribes all
                    bullet points verbatim, auto-detects layout structure, and
                    matches theme colors (PDF, Image, Word, or TXT).
                  </p>

                  <div className="mt-1">
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt,.md,application/pdf,image/*"
                      disabled={isParsing}
                      onChange={onUpload}
                      className="w-full text-xs text-[#52525B] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-[#E4E4E7] file:text-xs file:font-semibold file:font-display file:bg-[#F4F4F5] hover:file:bg-[#E4E4E7] file:text-[#18181B] cursor-pointer disabled:opacity-50 transition"
                    />
                    {isParsing && (
                      <div className="flex items-center gap-2 text-xs text-[#2563EB] mt-3 font-semibold font-display">
                        <div className="w-3.5 h-3.5 border-2 border-[#E4E4E7] border-t-[#2563EB] rounded-full animate-spin" />
                        Analyzing layout and transcribing resume verbatim into
                        editor...
                      </div>
                    )}
                  </div>
                </div>

                {/* Option B: Direct Plain Text / Markdown Paste */}
                <div className="border border-[#E4E4E7] hover:border-[#2563EB] rounded-lg p-5 bg-white flex flex-col gap-3 shadow-docu-subtle transition">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold font-display text-[#18181B] uppercase tracking-wider">
                      Option B: Paste Resume Text / Markdown
                    </h3>
                  </div>
                  <p className="text-xs text-[#52525B]">
                    Ideal for complex 2-column resumes or quick copy-pastes from
                    LinkedIn / Google Docs.
                  </p>

                  <textarea
                    rows={8}
                    className="w-full border border-[#E4E4E7] rounded-lg p-3 text-xs focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 font-mono leading-relaxed resize-none text-[#18181B] placeholder:text-[#52525B]/60 bg-white"
                    placeholder="Paste your plain text or Markdown resume here..."
                    value={pastedText}
                    disabled={isParsing}
                    onChange={e => setPastedText(e.target.value)}
                  />

                  <div className="flex justify-end">
                    <button
                      onClick={onImportPastedText}
                      disabled={isParsing || !pastedText.trim()}
                      className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2 rounded-xl text-xs font-bold font-display shadow-docu-subtle transition disabled:opacity-40 cursor-pointer"
                    >
                      {isParsing ? "Importing..." : "Import Pasted Resume"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Live Resume Preview */}
        <div
          id="preview-pane"
          className={`${
            isSidebarOpen ? "hidden lg:flex" : "flex"
          } flex-1 min-w-0 overflow-auto bg-[#FAFAFA] p-2 sm:p-6 lg:p-8 pb-24 lg:pb-8 flex flex-col items-center justify-start relative no-scrollbar select-none w-full`}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {/* Top Floating Controls Bar */}
          <div className="mb-4 sticky top-0 z-20 flex items-center justify-center gap-2 flex-wrap">
            {/* Expand Editor Button (shown when editor is collapsed on desktop) */}
            {isEditorCollapsed && (
              <button
                type="button"
                onClick={() => {
                  setIsEditorCollapsed(false);
                  setMobileTab("editor");
                }}
                className="bg-white/95 backdrop-blur-xs border border-[#E4E4E7] hover:border-[#71717A] rounded-xl px-3 py-1 shadow-docu-subtle flex items-center gap-1.5 text-xs font-semibold text-[#18181B] transition cursor-pointer hover:bg-[#FAFAFA]"
                title="Expand Editor Panel"
              >
                <svg
                  className="w-3.5 h-3.5 text-[#2563EB]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 5l7 7-7 7M5 5l7 7-7 7"
                  />
                </svg>
                <span>Expand Editor</span>
              </button>
            )}

            {/* Sheet Capacity Indicator */}
            <div
              className="bg-white/95 backdrop-blur-xs border border-[#E4E4E7] rounded-lg px-2.5 sm:px-3 py-1 shadow-docu-subtle flex items-center gap-1.5 text-xs text-[#52525B] select-none"
              title={
                resumeHeight <= 1056
                  ? `Single-Sheet Resume (${resumeHeight}px / 1056px Letter height)`
                  : `Multi-Sheet Resume (${Math.ceil(resumeHeight / 1056)} Sheets • ${resumeHeight}px total height)`
              }
            >
              <span className="text-[11px] font-bold font-display text-[#18181B]">
                {resumeHeight <= 1056
                  ? "1 Sheet"
                  : `${Math.ceil(resumeHeight / 1056)} Sheets`}
              </span>
              <span className="text-[10px] text-[#71717A] hidden sm:inline">
                {Math.min(
                  Math.round(
                    (resumeHeight /
                      (Math.max(1, Math.ceil(resumeHeight / 1056)) * 1056)) *
                      100,
                  ),
                  100,
                )}
                % capacity
              </span>
            </div>

            {/* Zoom Controls */}
            <div className="bg-white/95 backdrop-blur-xs border border-[#E4E4E7] rounded-lg px-2.5 sm:px-3 py-1 shadow-docu-subtle flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#52525B]">
              <button
                onClick={() => setZoomScale(prev => Math.max(prev - 10, 25))}
                className="hover:text-[#18181B] px-1.5 py-0.5 rounded hover:bg-[#F4F4F5] transition cursor-pointer font-bold text-[#18181B]"
                title="Zoom Out"
              >
                −
              </button>
              <span className="text-[11px] w-9 text-center font-bold font-display text-[#18181B]">
                {zoomScale}%
              </span>
              <button
                onClick={() => setZoomScale(prev => Math.min(prev + 10, 150))}
                className="hover:text-[#18181B] px-1.5 py-0.5 rounded hover:bg-[#F4F4F5] transition cursor-pointer font-bold text-[#18181B]"
                title="Zoom In"
              >
                +
              </button>
              <div className="w-px h-3 bg-[#E4E4E7]" />
              <button
                onClick={autoFitPreview}
                className="text-[11px] hover:text-[#18181B] px-1.5 py-0.5 rounded hover:bg-[#F4F4F5] transition cursor-pointer text-[#52525B] font-medium"
                title="Fit to available preview width"
              >
                Fit
              </button>
            </div>
          </div>

          {/* Zoom Wrapper (isolates transform scale so exported #resume is always clean 1:1) */}
          <div
            className="flex justify-center transition-[width,height] duration-150 print:w-auto print:h-auto"
            style={{
              width: `${Math.round(816 * (zoomScale / 100))}px`,
              height: resumeHeight
                ? `${Math.round(resumeHeight * (zoomScale / 100))}px`
                : "auto",
            }}
          >
            <div
              className="transition-transform duration-150 origin-top shadow-xl shadow-stone-900/10 print:shadow-none print:transform-none shrink-0"
              style={{
                transform: `scale(${zoomScale / 100})`,
                transformOrigin: "top center",
                width: "816px",
              }}
            >
              <div id="resume" className="h-fit">
                <ActiveTemplate data={displayData} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Dock (Desktop & Tablet: Screenshots 1, 3, 4) */}
      <div className="hidden sm:block fixed bottom-6 right-6 lg:right-10 z-30 print:hidden">
        <div className="bg-white/95 backdrop-blur-md border border-[#E4E4E7] rounded-lg p-1.5 shadow-docu-large shadow-blue-950/10 flex items-center gap-1.5">
          {/* Quick Polish */}
          <button
            type="button"
            onClick={() => {
              if (unappliedCount === 0 || isAuditing) return;
              const appliedCount = applyAllSuggestions();
              if (appliedCount > 0) {
                setSuccessMsg(
                  `Quick Polish applied ${appliedCount} AI recommendation${appliedCount > 1 ? "s" : ""}!`,
                );
                setTimeout(() => setSuccessMsg(null), 3500);
              }
            }}
            disabled={unappliedCount === 0 || isAuditing}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-display flex items-center gap-1.5 transition ${
              unappliedCount > 0 && !isAuditing
                ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white active:scale-95 cursor-pointer shadow-docu-subtle"
                : "bg-[#F4F4F5] text-[#71717A] cursor-not-allowed opacity-60 shadow-none"
            }`}
            title={
              unappliedCount > 0
                ? `Quick Polish: apply ${unappliedCount} pending recommendation${unappliedCount > 1 ? "s" : ""}`
                : "No pending AI recommendations to apply"
            }
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
              <path d="M5 3v4" />
              <path d="M19 17v4" />
              <path d="M3 5h4" />
              <path d="M17 19h4" />
            </svg>
            <span>Quick Polish</span>
          </button>

          {/* Roast */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("review");
              if (isEditorCollapsed) setIsEditorCollapsed(false);
              if (mobileTab !== "editor") setMobileTab("editor");
              onReview(true);
            }}
            disabled={isAuditing}
            className="hover:bg-[#FFF4DF] text-[#18181B] px-2.5 py-1.5 rounded-xl text-xs font-semibold font-display flex items-center gap-1.5 transition active:scale-95 cursor-pointer disabled:opacity-50"
            title="Tough Love Roast"
          >
            <svg
              className="w-3.5 h-3.5 text-[#EA580B]"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
            <span>Roast</span>
          </button>

          {/* Re-score */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("review");
              if (isEditorCollapsed) setIsEditorCollapsed(false);
              if (mobileTab !== "editor") setMobileTab("editor");
              onReview(false);
            }}
            disabled={isAuditing}
            className="hover:bg-[#F4F4F5] text-[#18181B] px-2.5 py-1.5 rounded-xl text-xs font-semibold font-display flex items-center gap-1.5 transition active:scale-95 cursor-pointer disabled:opacity-50"
            title="Re-score ATS & Metrics"
          >
            <svg
              className={`w-3.5 h-3.5 text-[#52525B] ${isAuditing ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            <span>Re-score</span>
          </button>

          {/* More options menu */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsMoreMenuOpen(prev => !prev)}
              className="hover:bg-[#F4F4F5] text-[#52525B] px-2 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 cursor-pointer flex items-center justify-center"
              title="More Actions"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M5 12h.01M12 12h.01M19 12h.01"
                />
              </svg>
            </button>
            {isMoreMenuOpen && (
              <div className="absolute right-0 bottom-full mb-2 w-48 bg-white border border-[#E4E4E7] rounded-lg shadow-lg p-1.5 z-50 flex flex-col gap-0.5">
                <button
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    setIsGalleryOpen(true);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#18181B] hover:bg-[#F4F4F5] rounded-lg font-medium transition cursor-pointer flex items-center gap-2"
                >
                  <span>Templates Gallery</span>
                </button>
                <button
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    setIsPreviewOpen(true);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#18181B] hover:bg-[#F4F4F5] rounded-lg font-medium transition cursor-pointer flex items-center gap-2"
                >
                  <span>Full-Screen Preview</span>
                </button>
                <button
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    onExport();
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#2563EB] hover:bg-[#EFF6FF] rounded-lg font-medium transition cursor-pointer flex items-center gap-2"
                >
                  <span>Export PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Bottom Navigation Bar (Screens < lg) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E4E4E7] px-2 pt-1 pb-2 shadow-lg shadow-black/5 flex items-end justify-around select-none h-16">
        {/* Tab 1: Resume */}
        <button
          type="button"
          onClick={() => {
            setIsEditorCollapsed(true);
            setMobileTab("preview");
            setTimeout(() => autoFitPreview(), 50);
          }}
          className={`flex flex-col items-center justify-center flex-1 pb-1 transition cursor-pointer ${
            !isSidebarOpen
              ? "text-[#2563EB] font-bold"
              : "text-[#52525B] hover:text-[#18181B]"
          }`}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span className="text-[10px] font-display mt-0.5">Resume</span>
        </button>

        {/* Tab 2: Templates */}
        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          className="flex flex-col items-center justify-center flex-1 pb-1 text-[#52525B] hover:text-[#18181B] transition cursor-pointer"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
            />
          </svg>
          <span className="text-[10px] font-display mt-0.5">Templates</span>
        </button>

        {/* Tab 3: Raised Center Button (Sidebar Open/Close) */}
        <div className="flex flex-col items-center justify-center flex-1 relative -top-3">
          <button
            type="button"
            onClick={() => {
              if (isSidebarOpen) {
                setIsEditorCollapsed(true);
                setMobileTab("preview");
                setTimeout(() => autoFitPreview(), 50);
              } else {
                setIsEditorCollapsed(false);
                setMobileTab("editor");
              }
            }}
            className="w-12 h-12 rounded-full bg-[#2563EB] active:bg-[#1D4ED8] text-white flex items-center justify-center shadow-docu-medium ring-4 ring-white transition cursor-pointer active:scale-95"
            title={
              isSidebarOpen
                ? "Close Sidebar (View Resume)"
                : "Open Sidebar (Edit Resume)"
            }
          >
            {isSidebarOpen ? (
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            )}
          </button>
          <span className="text-[10px] font-bold font-display text-[#2563EB] mt-0.5">
            {isSidebarOpen ? "Close" : "Sidebar"}
          </span>
        </div>

        {/* Tab 4: AI Roast */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("review");
            setIsEditorCollapsed(false);
            setMobileTab("editor");
            onReview(true);
          }}
          disabled={isAuditing}
          className={`flex flex-col items-center justify-center flex-1 pb-1 transition cursor-pointer ${
            isSidebarOpen && activeTab === "review"
              ? "text-[#2563EB] font-bold"
              : "text-[#52525B] hover:text-[#18181B]"
          }`}
        >
          <svg
            className={`w-5 h-5 ${isAuditing ? "animate-spin" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
          <span className="text-[10px] font-display mt-0.5">
            {isAuditing ? "Roasting" : "Roast"}
          </span>
        </button>

        {/* Tab 5: Export */}
        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="flex flex-col items-center justify-center flex-1 pb-1 text-[#52525B] hover:text-[#18181B] transition cursor-pointer disabled:opacity-50"
        >
          {isExporting ? (
            <div className="w-5 h-5 border-2 border-[#52525B]/30 border-t-[#2563EB] rounded-full animate-spin shrink-0 mb-0.5" />
          ) : (
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
          )}
          <span className="text-[10px] font-display mt-0.5">
            {isExporting ? "Exporting" : "Export"}
          </span>
        </button>
      </nav>

      {/* Template Gallery Modal */}
      <TemplateGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        currentTemplateId={data.meta.templateId}
        onSelectTemplate={newTemplateId => {
          set({
            ...data,
            meta: {
              ...data.meta,
              templateId: newTemplateId,
            },
          });
          setSuccessMsg(`Template applied: ${newTemplateId}`);
          setTimeout(() => setSuccessMsg(null), 3000);
        }}
      />

      {/* Full-Screen Resume Preview Modal */}
      <ResumePreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        templateName={
          TEMPLATES_CATALOG.find(t => t.id === data.meta.templateId)?.name ||
          "Resume"
        }
        fullName={data.basics.fullName}
        onExport={onExport}
        isExporting={isExporting}
      >
        <ActiveTemplate data={displayData} />
      </ResumePreviewModal>

      {/* Target Job Tailoring Modal */}
      {isTailorModalOpen && (
        <JobTailorModal
          isOpen={isTailorModalOpen}
          onClose={() => setIsTailorModalOpen(false)}
          onOpenHiringTeam={ctx => {
            setHiringTeamContext(ctx);
            setIsHiringTeamModalOpen(true);
          }}
        />
      )}

      {/* Hiring Team Discovery & Outreach Modal */}
      {isHiringTeamModalOpen && (
        <HiringTeamDiscoveryModal
          isOpen={isHiringTeamModalOpen}
          onClose={() => setIsHiringTeamModalOpen(false)}
          initialCompany={hiringTeamContext.companyName}
          initialRole={hiringTeamContext.targetRole}
          initialJobDescription={hiringTeamContext.jobDescription}
          initialAppId={hiringTeamContext.appId}
        />
      )}

      {/* Floating User Feedback Widget */}
      <FeedbackWidget title="How satisfied are you with ResumeForge?" />
    </div>
  );
}
