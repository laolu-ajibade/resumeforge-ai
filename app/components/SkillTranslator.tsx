"use client";

import { useState } from "react";
import { useStore } from "../store";
import { SkillTranslationResult } from "../types";
const PRESET_JARGON = [
  "handled customer complaints and made them happy",
  "organized messy team files and saved everyone time",
  "ran weekly sales calls and closed more deals",
  "cut down office supply costs and renegotiated vendor contracts",
];

export function SkillTranslator() {
  const { data, set, addXp } = useStore();
  const [jargonInput, setJargonInput] = useState(PRESET_JARGON[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [translationResult, setTranslationResult] =
    useState<SkillTranslationResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [addedToExperience, setAddedToExperience] = useState(false);
  const [skillsAdded, setSkillsAdded] = useState(false);

  async function handleTranslate() {
    if (!jargonInput.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);
    setAddedToExperience(false);
    setSkillsAdded(false);

    try {
      const res = await fetch("/api/translate-skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: jargonInput.trim() }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to translate skill.");
      }

      const result: SkillTranslationResult = await res.json();
      setTranslationResult(result);
      addXp(10, "Translated Raw Jargon");
    } catch (e: any) {
      setErrorMessage(e.message || "Translation failed.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleAddToExperience() {
    if (!translationResult || data.experience.length === 0) return;
    const bullet = translationResult.translated;

    const nextExp = [...data.experience];
    const firstHighlights = Array.isArray(nextExp[0].highlights) ? nextExp[0].highlights : [];
    nextExp[0] = {
      ...nextExp[0],
      highlights: [bullet, ...firstHighlights],
    };

    set({ ...data, experience: nextExp });
    setAddedToExperience(true);
    addXp(15, "Added Translated Bullet to Experience");
  }

  function handleAddSkills() {
    if (!translationResult || !translationResult.suggestedSkills) return;
    const newItems = translationResult.suggestedSkills;

    const nextSkills = [...data.skills];
    if (nextSkills.length > 0) {
      const existing = new Set(nextSkills[0].items.map(s => s.toLowerCase()));
      const toAdd = newItems.filter(item => !existing.has(item.toLowerCase()));
      nextSkills[0] = {
        ...nextSkills[0],
        items: [...nextSkills[0].items, ...toAdd],
      };
    } else {
      nextSkills.push({
        category: "Core Competencies",
        items: newItems,
      });
    }

    set({ ...data, skills: nextSkills });
    setSkillsAdded(true);
    addXp(10, "Imported AI Suggested Skills");
  }

  function handleCopy() {
    if (!translationResult) return;
    navigator.clipboard.writeText(translationResult.translated);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="bg-white rounded-2xl border border-[#DFE6F0] p-4 sm:p-5 shadow-xs flex flex-col gap-4 font-display">
      {/* Header Tag */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="text-[10px] font-bold tracking-wider uppercase text-[#2855D9]">
            AI SKILL TRANSLATION
          </div>
        </div>
      </div>

      <p className="text-xs text-[#526176] leading-relaxed">
        Type raw informal thoughts, casual jargon, or quick task notes. The AI
        translates it into an Modern, metrics-driven bullet point.
      </p>

      {/* Preset Chips */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold text-[#7A899E]">
          Try informal examples:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_JARGON.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setJargonInput(sample)}
              className="text-[10px] bg-[#F0F4F9] hover:bg-[#E8EEF6] border border-[#DFE6F0] px-2.5 py-1 rounded-lg text-[#526176] hover:text-[#152747] transition cursor-pointer text-left truncate"
            >
              &quot;{sample}&quot;
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-[#152747]">
          Raw Informal Jargon
        </label>
        <div className="relative">
          <input
            type="text"
            value={jargonInput}
            onChange={e => setJargonInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleTranslate();
              }
            }}
            placeholder="e.g. handled customer escalations, organized team onboarding..."
            className="w-full bg-[#F5F8FC] border border-[#DFE6F0] rounded-xl px-3.5 py-2.5 text-xs text-[#152747] focus:bg-white focus:outline-none focus:border-[#2855D9] focus:ring-2 focus:ring-[#2855D9]/20 transition placeholder:text-[#7A899E] pr-28"
          />
          <button
            type="button"
            disabled={isLoading || !jargonInput.trim()}
            onClick={handleTranslate}
            className="absolute right-1.5 top-1.5 bottom-1.5 bg-[#2855D9] hover:bg-[#2148BC] text-white px-3 rounded-lg text-xs font-bold shadow-2xs transition disabled:opacity-50 cursor-pointer flex items-center gap-1 active:scale-98"
          >
            {isLoading ? (
              <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <span>Translate →</span>
            )}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-2.5 rounded-xl bg-[#FFEBE9] border border-[#BA1A1A]/30 text-[#93000A] text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Translated Result Card */}
      {translationResult && (
        <div className="mt-1 rounded-2xl p-4 sm:p-5 border border-[#99E0D6] bg-[#DDF5F1] flex flex-col gap-3.5 animate-in fade-in slide-in-from-top-3 duration-300">
          {/* Metadata Details */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-bold text-[#0D9488] uppercase tracking-wider">
              Recruiter-Ready
            </span>
            <span className="text-[#526176]">•</span>
            <span className="font-semibold text-[#152747]">
              Action Verb: <span className="font-bold text-[#2448B8]">{translationResult.actionVerb}</span>
            </span>
            {translationResult.metricsAdded && (
              <>
                <span className="text-[#526176]">•</span>
                <span className="font-semibold text-[#7C4510]">
                  Metrics Added ✓
                </span>
              </>
            )}
          </div>

          {/* Original vs Translated Comparison */}
          <div className="flex flex-col gap-2">
            <div className="text-[11px] text-[#526176] bg-white/70 px-3 py-1.5 rounded-lg border border-[#DFE6F0]">
              <span className="font-semibold text-[#152747]">Original: </span>
              <span className="italic">
                &quot;{translationResult.original}&quot;
              </span>
            </div>

            <div className="bg-white rounded-xl p-3 border border-[#99E0D6] shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0D9488] block mb-1">
                High-Impact Translated Bullet
              </span>
              <p className="text-xs font-medium text-[#115E59] leading-relaxed">
                &quot;{translationResult.translated}&quot;
              </p>
            </div>
          </div>

          {/* Business Impact & Suggested Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="bg-white/80 p-2.5 rounded-xl border border-[#DFE6F0]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A899E] block mb-0.5">
                Business Impact
              </span>
              <span className="font-bold text-[#152747] text-xs">
                {translationResult.businessImpact}
              </span>
            </div>

            <div className="bg-white/80 p-2.5 rounded-xl border border-[#DFE6F0]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A899E]">
                  Identified Skills
                </span>
                <button
                  type="button"
                  disabled={skillsAdded}
                  onClick={handleAddSkills}
                  className="text-[10px] font-bold text-[#0D9488] hover:underline cursor-pointer disabled:opacity-50"
                >
                  {skillsAdded ? "Added ✓" : "+ Add to Resume"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {translationResult.suggestedSkills.map((sk, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-medium bg-[#F5F8FC] px-1.5 py-0.5 rounded border border-[#DFE6F0] text-[#152747]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-[#99E0D6]/60">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-[#DFE6F0] bg-white hover:bg-[#F0F4F9] text-xs font-semibold text-[#152747] transition cursor-pointer"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
            <button
              type="button"
              disabled={addedToExperience}
              onClick={handleAddToExperience}
              className="px-3.5 py-1.5 rounded-lg bg-[#2855D9] hover:bg-[#2148BC] text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1"
            >
              <span>
                {addedToExperience
                  ? "Added to Resume ✓"
                  : "Add to Experience (+15 XP)"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
