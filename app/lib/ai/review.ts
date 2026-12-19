import { z } from "zod";
import {
  ResumeData,
  ReviewResponse,
  ReviewPersona,
  PersonaReviewResponse,
  SkillTranslationResult,
  sanitizeResumeData,
} from "../../types";
import {
  callAIJson,
  extractJSON,
  getOrderedGeminiKeys,
  stripDashesAndHyphens,
  stripHiddenResumeData,
} from "./client";
import { HUMANIZED_NO_DASH_DIRECTIVE } from "../prompts/directives";
import {
  buildChatUpdatePrompt,
  buildPersonaReviewPrompt,
  buildReviewPrompt,
  buildTranslateSkillPrompt,
} from "../prompts/review";

export async function generateResumeUpdate({
  data,
  message,
}: {
  data: ResumeData;
  message: string;
}): Promise<ResumeData> {
  const prompt = buildChatUpdatePrompt(data, message);

  const raw = await callAIJson({
    prompt,
    systemPrompt: `You are an expert executive resume editor and career advisor. You must return ONLY raw, valid JSON conforming to the resume schema. Do not include markdown formatting or commentary. When refining or creating bullet points, strictly use the formula: Action Verb + Task + Measurable Result. Eliminate clichés, buzzwords (e.g. 'team player', 'hardworking', 'responsible for'), and ensure consistent grammatical tense. ${HUMANIZED_NO_DASH_DIRECTIVE}`,
  });
  const sanitized = sanitizeResumeData(raw, data);
  return {
    ...sanitized,
    basics: {
      ...sanitized.basics,
      headline: stripDashesAndHyphens(sanitized.basics.headline),
      summary: stripDashesAndHyphens(sanitized.basics.summary),
    },
    experience: sanitized.experience.map((exp, idx) => {
      const orig =
        data.experience.find(e => e.id === exp.id) ||
        (data.experience[idx]?.company === exp.company &&
        data.experience[idx]?.position === exp.position
          ? data.experience[idx]
          : undefined);
      return {
        ...exp,
        startDate: orig?.startDate ?? "",
        endDate: orig?.endDate ?? "",
        highlights: exp.highlights.map(stripDashesAndHyphens),
      };
    }),
    education: sanitized.education.map((edu, idx) => {
      const orig =
        data.education.find(e => e.id === edu.id) ||
        (data.education[idx]?.institution === edu.institution &&
        data.education[idx]?.degree === edu.degree
          ? data.education[idx]
          : undefined);
      return {
        ...edu,
        endDate: orig?.endDate ?? "",
      };
    }),
    skills: sanitized.skills.map(sk => ({
      ...sk,
      category: stripDashesAndHyphens(sk.category),
      items: sk.items.map(stripDashesAndHyphens),
    })),
    customSections: sanitized.customSections?.map(sec => ({
      ...sec,
      title: stripDashesAndHyphens(sec.title),
      items: sec.items.map(stripDashesAndHyphens),
    })),
  };
}

const MONTH_NAMES: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function parseResumeDateToMonths(
  raw: string,
  isEndDate: boolean,
  now: Date,
): number | null {
  const s = (raw || "").trim().toLowerCase();
  if (!s) return null;
  if (/^(present|current|now|ongoing|today)$/.test(s)) {
    return now.getFullYear() * 12 + now.getMonth();
  }

  const mmYyyy = s.match(/^(\d{1,2})\s*[\/.-]\s*((?:19|20)\d{2})$/);
  if (mmYyyy) {
    const month = Math.min(12, Math.max(1, Number(mmYyyy[1]))) - 1;
    return Number(mmYyyy[2]) * 12 + month;
  }

  const yyyyMm = s.match(/^((?:19|20)\d{2})\s*[\/.-]\s*(\d{1,2})$/);
  if (yyyyMm) {
    const month = Math.min(12, Math.max(1, Number(yyyyMm[2]))) - 1;
    return Number(yyyyMm[1]) * 12 + month;
  }

  const monthWord = s.match(/^([a-z]+)\s+((?:19|20)\d{2})$/);
  if (monthWord && monthWord[1] in MONTH_NAMES) {
    return Number(monthWord[2]) * 12 + MONTH_NAMES[monthWord[1]];
  }

  const yearOnly = s.match(/\b((?:19|20)\d{2})\b/);
  if (yearOnly) {
    const year = Number(yearOnly[1]);
    if (isEndDate && year === now.getFullYear()) {
      return year * 12 + now.getMonth();
    }
    return year * 12 + (isEndDate ? 11 : 0);
  }

  return null;
}

function estimateExperienceYears(
  experiences: ResumeData["experience"],
  now: Date,
): number | null {
  const intervals: [number, number][] = [];
  for (const exp of experiences) {
    const start = parseResumeDateToMonths(exp.startDate, false, now);
    const end = parseResumeDateToMonths(exp.endDate, true, now);
    if (start !== null && end !== null && end >= start) {
      intervals.push([start, end]);
    }
  }
  if (intervals.length === 0) return null;

  intervals.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [intervals[0]];
  for (let i = 1; i < intervals.length; i++) {
    const prev = merged[merged.length - 1];
    const [s, e] = intervals[i];
    if (s <= prev[1] + 1) {
      prev[1] = Math.max(prev[1], e);
    } else {
      merged.push([s, e]);
    }
  }

  const totalMonths = merged.reduce((sum, [s, e]) => sum + (e - s + 1), 0);
  return Math.round((totalMonths / 12) * 10) / 10;
}

export async function reviewResumeDocument({
  data,
}: {
  data: ResumeData;
}): Promise<ReviewResponse> {
  const now = new Date();
  const visibleData = stripHiddenResumeData(data);
  const candidateHeadline =
    visibleData.basics?.headline ||
    visibleData.experience?.[0]?.position ||
    "Professional";
  const visibleExperienceCount = visibleData.experience.length;
  const estimatedYears = estimateExperienceYears(visibleData.experience, now);
  const needsMoreExperienceProof =
    visibleExperienceCount < 3 && (estimatedYears === null || estimatedYears < 3);

  const experienceDepthGuidance = needsMoreExperienceProof
    ? `EXPERIENCE DEPTH RULE (Candidate has ${visibleExperienceCount} visible role(s)${estimatedYears !== null ? ` totaling ~${estimatedYears} years` : ""}): Work history is light. Call out specifically where they need to put in more work to build proof, matched to their career (e.g. internships or volunteer work for early-career, side projects or portfolio case studies for hands-on/creative/tech roles, or relevant professional certifications/licenses).`
    : `EXPERIENCE DEPTH RULE (Candidate has ${visibleExperienceCount} visible role(s)${estimatedYears !== null ? ` totaling ~${estimatedYears} years` : ""}): They have solid work tenure. Do NOT tell them to create side projects, volunteer, or do internships to pad their resume. Focus the roast strictly on measurable impact, scope, ownership, and clarity.`;

  const currentDateLabel = now.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const currentYear = now.getFullYear();

  const prompt = buildReviewPrompt({
    visibleData,
    candidateHeadline,
    currentDateLabel,
    currentYear,
    experienceDepthGuidance,
  });

  const raw = await callAIJson({
    prompt,
    systemPrompt: `You are a rigorous, fact-based ATS resume auditor. Base every review point, strength, and suggestion 100% strictly on the provided resume without hallucinating or inventing details. Return ONLY valid JSON adhering strictly to the schema. ${HUMANIZED_NO_DASH_DIRECTIVE}`,
  });

  if (
    !raw?.audit ||
    typeof raw.audit.overallScore !== "number" ||
    typeof raw.audit.metricScore !== "number" ||
    typeof raw.audit.clarityScore !== "number" ||
    typeof raw.audit.atsScore !== "number"
  ) {
    throw new Error(
      "AI review could not generate valid ATS scores for this resume. Please retry.",
    );
  }

  const roast =
    raw.audit.roast &&
    typeof raw.audit.roast.headline === "string" &&
    raw.audit.roast.headline.trim() &&
    typeof raw.audit.roast.critique === "string" &&
    raw.audit.roast.critique.trim() &&
    typeof raw.audit.roast.verdict === "string" &&
    raw.audit.roast.verdict.trim() &&
    typeof raw.audit.roast.punchline === "string" &&
    raw.audit.roast.punchline.trim()
      ? {
          headline: stripDashesAndHyphens(raw.audit.roast.headline.trim()),
          verdict: stripDashesAndHyphens(raw.audit.roast.verdict.trim()),
          critique: stripDashesAndHyphens(raw.audit.roast.critique.trim()),
          punchline: stripDashesAndHyphens(raw.audit.roast.punchline.trim()),
          isSolid: Boolean(raw.audit.roast.isSolid),
        }
      : undefined;

  const benchmarkLabel =
    typeof raw.audit.benchmarkLabel === "string" &&
    raw.audit.benchmarkLabel.trim()
      ? stripDashesAndHyphens(raw.audit.benchmarkLabel.trim())
      : stripDashesAndHyphens(`Target: ${candidateHeadline} ATS Benchmark`);

  return {
    audit: {
      overallScore: Math.min(100, Math.max(0, raw.audit.overallScore)),
      metricScore: Math.min(100, Math.max(0, raw.audit.metricScore)),
      clarityScore: Math.min(100, Math.max(0, raw.audit.clarityScore)),
      atsScore: Math.min(100, Math.max(0, raw.audit.atsScore)),
      benchmarkLabel,
      keyStrengths: Array.isArray(raw.audit.keyStrengths)
        ? raw.audit.keyStrengths
            .map((s: unknown) => stripDashesAndHyphens(String(s)))
            .filter(Boolean)
        : [],
      topPriorities: Array.isArray(raw.audit.topPriorities)
        ? raw.audit.topPriorities
            .map((s: unknown) => stripDashesAndHyphens(String(s)))
            .filter(Boolean)
        : [],
      roast,
    },
    suggestions: Array.isArray(raw.suggestions)
      ? raw.suggestions.map((sug: any) => ({
          ...sug,
          title:
            typeof sug?.title === "string"
              ? stripDashesAndHyphens(sug.title)
              : sug?.title,
          explanation:
            typeof sug?.explanation === "string"
              ? stripDashesAndHyphens(sug.explanation)
              : sug?.explanation,
          suggestedText:
            typeof sug?.suggestedText === "string"
              ? stripDashesAndHyphens(sug.suggestedText)
              : sug?.suggestedText,
        }))
      : [],
  };
}

export const PersonaReviewSchema = z.object({
  persona: z.enum(["roast", "boast"]),
  headline: z.string(),
  critique: z.string(),
  punchline: z.string(),
  improvedBullet: z.string(),
  metricsAdded: z.boolean(),
  gainScore: z.number(),
  personaTag: z.string(),
});

export async function reviewPersonaBullet({
  bullet,
  persona,
}: {
  bullet: string;
  persona: ReviewPersona;
}): Promise<PersonaReviewResponse> {
  const isRoast = persona === "roast";

  const systemPrompt = isRoast
    ? `You are the legendary "Tough Love" at ResumeForge AI — a blunt, hilarious, fitness/gym-themed executive career drill sergeant.
Your philosophy: weak bullet points are "skipping leg day", "lifting peanut weights", or "dropping the barbell on their chest". You ruthlessly call out vague claims, missing percentages, and lack of metrics, while passionately demanding real quantifiable gains, dollar figures, time savings, and percentage growth.
Always deliver a hilarious, unforgettable roast critique, an epic fitness punchline, and a sharp, metric-backed bullet point strictly following the formula: [Action Verb] + [Specific Task / Scope] + [Measurable Result] using plain, concrete language free of AI buzzwords. Return ONLY valid JSON adhering strictly to the schema.`
    : `You are the electrifying "Hype Machine" at ResumeForge AI — an aggressively supportive, legendary hype coach who treats the user like an absolute industry titan and corporate rockstar.
Your philosophy: this candidate is a walking powerhouse who carries whole organizations. You celebrate their wins with unshakeable hype, executive swagger, and rockstar metaphors, while polishing their bullet point into a commanding, undeniable top tier industry achievement following the formula: [Action Verb] + [Specific Task / Scope] + [Measurable Result].
Always deliver an electrifying hype critique, a confidence-boosting punchline, and a concrete, metrics-driven bullet point using plain, direct language free of AI buzzwords. Return ONLY valid JSON adhering strictly to the schema.`;

  const prompt = buildPersonaReviewPrompt(bullet, persona);

  const raw = await callAIJson({
    prompt,
    systemPrompt: `${systemPrompt} ${HUMANIZED_NO_DASH_DIRECTIVE}`,
  });

  const parsed = PersonaReviewSchema.safeParse(raw);
  if (parsed.success) {
    const data = parsed.data;
    return {
      ...(data as unknown as PersonaReviewResponse),
      headline: stripDashesAndHyphens(data.headline),
      critique: stripDashesAndHyphens(data.critique),
      punchline: stripDashesAndHyphens(data.punchline),
      improvedBullet: stripDashesAndHyphens(data.improvedBullet),
      personaTag: stripDashesAndHyphens(data.personaTag),
    };
  }

  return {
    persona,
    headline: stripDashesAndHyphens(
      String(
        raw?.headline ||
          (isRoast ? "Skipping Leg Day Alert 🦵" : "Powerhouse Move 🏆"),
      ),
    ),
    critique: stripDashesAndHyphens(
      String(
        raw?.critique ||
          (isRoast
            ? "This bullet point needs heavier metrics and measurable gains!"
            : "Incredible foundational experience with immense potential!"),
      ),
    ),
    punchline: stripDashesAndHyphens(
      String(
        raw?.punchline ||
          (isRoast
            ? "No metrics, no gains."
            : "Built like a future industry giant."),
      ),
    ),
    improvedBullet: stripDashesAndHyphens(String(raw?.improvedBullet || bullet)),
    metricsAdded: Boolean(raw?.metricsAdded ?? true),
    gainScore:
      typeof raw?.gainScore === "number"
        ? Math.min(100, Math.max(0, raw.gainScore))
        : isRoast
          ? 45
          : 95,
    personaTag: isRoast ? "💪 Tough Love" : "🚀 Hype Machine",
  };
}

export const SkillTranslationSchema = z.object({
  original: z.string(),
  translated: z.string(),
  metricsAdded: z.boolean(),
  actionVerb: z.string(),
  businessImpact: z.string(),
  suggestedSkills: z.array(z.string()),
});

export async function translateInformalSkill({
  text,
}: {
  text: string;
}): Promise<SkillTranslationResult> {
  const prompt = buildTranslateSkillPrompt(text);

  const raw = await callAIJson({
    prompt,
    systemPrompt: `You are a high-precision career jargon translation engine. Return ONLY valid JSON adhering strictly to the schema without markdown formatting or commentary. ${HUMANIZED_NO_DASH_DIRECTIVE}`,
  });

  const parsed = SkillTranslationSchema.safeParse(raw);
  if (parsed.success) {
    const data = parsed.data;
    return {
      ...(data as unknown as SkillTranslationResult),
      translated: stripDashesAndHyphens(data.translated),
      actionVerb: stripDashesAndHyphens(data.actionVerb),
      businessImpact: stripDashesAndHyphens(data.businessImpact),
      suggestedSkills: data.suggestedSkills.map(stripDashesAndHyphens),
    };
  }

  return {
    original: text,
    translated: stripDashesAndHyphens(
      String(
        raw?.translated ||
          `Led ${text} work, cutting manual steps and improving team output.`,
      ),
    ),
    metricsAdded: Boolean(raw?.metricsAdded ?? true),
    actionVerb: stripDashesAndHyphens(String(raw?.actionVerb || "Led")),
    businessImpact: stripDashesAndHyphens(
      String(raw?.businessImpact || "Operational Efficiency"),
    ),
    suggestedSkills: Array.isArray(raw?.suggestedSkills)
      ? raw.suggestedSkills.map((s: unknown) => stripDashesAndHyphens(String(s)))
      : ["Leadership", "Problem Solving"],
  };
}

export async function transcribeAudio({
  wavBytes,
}: {
  wavBytes: Buffer;
}): Promise<string> {
  const orderedKeys = getOrderedGeminiKeys();
  if (orderedKeys.length === 0) {
    throw new Error("GEMINI_KEY is not configured.");
  }

  const model = process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite";
  let lastError: Error | null = null;

  for (const activeKey of orderedKeys) {
    const keySuffix = activeKey.length > 6 ? activeKey.slice(-4) : "key";
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${activeKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: "audio/wav",
                      data: wavBytes.toString("base64"),
                    },
                  },
                  {
                    text: 'Transcribe the spoken words in this audio verbatim into clear English text. If the audio contains speech, transcribe it accurately. If silent or unintelligible, return an empty string. Output ONLY raw JSON conforming to: {"text": "transcribed words"}',
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(15000),
        },
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Audio transcription failed (${res.status}): ${errText}`);
      }

      const j = await res.json();
      const out = j.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const parsed = extractJSON(out);
      return String(parsed?.text || "").trim();
    } catch (err: any) {
      lastError = err;
      const msg = err.message || "";
      console.warn(`transcribeAudio failed with key ...${keySuffix}:`, msg);
      if (
        msg.includes("429") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("quota") ||
        msg.includes("rate_limit")
      ) {
        console.warn(
          `transcribeAudio key (...${keySuffix}) quota exhausted, trying next key in pool...`,
        );
        continue;
      }
      throw err;
    }
  }

  throw (
    lastError ||
    new Error("Failed to transcribe audio with available Gemini keys.")
  );
}
