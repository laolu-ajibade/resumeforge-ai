import { ResumeData } from "../../types";

export function createSafeAiErrorResponse(
  context: string,
  err: unknown,
): Response {
  console.error(`[${context}] error:`, err);
  return new Response(
    JSON.stringify({
      error:
        "Our AI service is temporarily busy. Please wait a moment and try again.",
    }),
    {
      status: 503,
      headers: { "Content-Type": "application/json" },
    },
  );
}

export function extractJSON(text: string): any {
  let clean = text.trim();
  if (clean.startsWith("```json")) {
    clean = clean
      .replace(/^```json\s*/, "")
      .replace(/```\s*$/, "")
      .trim();
  } else if (clean.startsWith("```")) {
    clean = clean
      .replace(/^```\s*/, "")
      .replace(/```\s*$/, "")
      .trim();
  }
  const first = clean.indexOf("{");
  const last = clean.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) {
    throw new Error("AI provider response did not contain valid JSON object.");
  }
  clean = clean.slice(first, last + 1);
  return JSON.parse(clean);
}

/**
 * Removes unmistakable AI-slop filler openers and chatbot sign-offs from freeform prose
 * without altering legitimate technical vocabulary.
 */
export function stripObviousAiFiller(text: string): string {
  if (!text) return text;
  const openerPattern =
    /(^|[.!?]\s+|\n+)(?:I hope this (?:email )?finds you well[.!,]?\s*|In conclusion,?\s+|In summary,?\s+|To conclude,?\s+|To sum up,?\s+|It(?:'s| is) (?:important|worth) (?:noting|mentioning) that\s+|Needless to say,?\s+|It goes without saying(?: that)?,?\s+)/gi;

  let cleaned = text.replace(
    openerPattern,
    (_match, prefix: string) => prefix,
  );
  cleaned = cleaned.replace(
    /(^|[.!?]\s+|\n+)([a-z])/g,
    (_m, prefix: string, ch: string) => `${prefix}${ch.toUpperCase()}`,
  );
  cleaned = cleaned
    .replace(/\s*(?:I hope this helps!|Happy writing!)\s*$/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return cleaned;
}

export function stripDashesAndHyphens(text: string): string {
  if (!text) return text;
  return text
    .replace(/^[ \t]*[\u002D\u2010-\u2015\u2212]+[ \t]+/gm, "")
    .replace(/[ \t]+[\u002D\u2010-\u2015\u2212]+[ \t]+/g, ", ")
    .replace(/[\u2012-\u2015]+/g, ", ")
    .replace(/[\u002D\u2010\u2011\u2212]+/g, " ")
    .replace(/[ \t]+,/g, ",")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function stripHiddenResumeData(data: ResumeData): ResumeData {
  const hiddenSections = new Set(
    (data.meta?.hiddenSections || []).map(s => s.toLowerCase()),
  );
  const hideExp = hiddenSections.has("experience");
  const hideEdu = hiddenSections.has("education");
  const hideSkills = hiddenSections.has("skills");

  return {
    ...data,
    basics: {
      ...data.basics,
      phone: data.basics.hidePhone ? "" : data.basics.phone,
      location: data.basics.hideLocation ? "" : data.basics.location,
      website: data.basics.hideWebsite ? "" : data.basics.website,
      websiteLabel: data.basics.hideWebsite ? "" : data.basics.websiteLabel,
    },
    experience: hideExp
      ? []
      : (data.experience || []).filter(e => !e.hidden),
    education: hideEdu
      ? []
      : (data.education || []).filter(ed => !ed.hidden),
    skills: hideSkills
      ? []
      : (data.skills || []).filter(s => !s.hidden),
    customSections: (data.customSections || []).filter(
      sec => !sec.hidden && !hiddenSections.has((sec.title || "").toLowerCase()),
    ),
  };
}

let geminiKeyCursor = 0;

export function getOrderedGeminiKeys(): string[] {
  const keys = getGeminiKeys();
  if (keys.length === 0) return [];
  const startIndex = geminiKeyCursor % keys.length;
  geminiKeyCursor = (geminiKeyCursor + 1) % keys.length;
  return keys.slice(startIndex).concat(keys.slice(0, startIndex));
}

/**
 * Retrieves configured Gemini API keys supporting:
 * - Comma-separated keys in GEMINI_KEY or GEMINI_KEYS (e.g. GEMINI_KEY="key1,key2,key3")
 * - Numbered variables (GEMINI_KEY_1, GEMINI_KEY_2, GEMINI_KEY_3, etc.)
 */
export function getGeminiKeys(): string[] {
  const rawKeys: string[] = [];
  const primary = process.env.GEMINI_KEY || process.env.GEMINI_KEYS || "";
  if (primary) {
    const unquoted = primary.trim().replace(/^["']|["']$/g, "");
    rawKeys.push(...unquoted.split(","));
  }
  for (let i = 1; i <= 10; i++) {
    const extra = process.env[`GEMINI_KEY_${i}`];
    if (extra) {
      const unquoted = extra.trim().replace(/^["']|["']$/g, "");
      rawKeys.push(...unquoted.split(","));
    }
  }

  const cleanKeys: string[] = [];
  for (const k of rawKeys) {
    const trimmed = k.trim().replace(/^["']|["']$/g, "").trim();
    if (
      trimmed &&
      !trimmed.includes("your_gemini_api_key") &&
      !cleanKeys.includes(trimmed)
    ) {
      cleanKeys.push(trimmed);
    }
  }
  return cleanKeys;
}

/**
 * Reusable AI JSON caller with multi-provider routing (OpenRouter / Gemini)
 * and seamless fallback handling.
 */
export async function callAIJson({
  prompt,
  systemPrompt,
  pdfBytes,
  fileData,
  temperature,
}: {
  prompt: string;
  systemPrompt: string;
  pdfBytes?: Buffer;
  fileData?: { mimeType: string; bytes: Buffer };
  temperature?: number;
}): Promise<any> {
  const provider = (process.env.API_PROVIDER || "gemini").toLowerCase();
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  const orderedGeminiKeys = getOrderedGeminiKeys();
  const primaryGeminiModel =
    process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite";
  const geminiCandidates = Array.from(
    new Set([
      primaryGeminiModel,
      "gemini-3.1-flash-lite",
      "gemini-2.0-flash",
      "gemini-1.5-flash",
      "gemini-2.0-flash-lite",
      "gemini-1.5-pro",
    ]),
  ).filter(Boolean);
  const openrouterModel =
    process.env.OPENROUTER_TEXT_MODEL || "openrouter/free";
  const deepseekModel = process.env.DEEPSEEK_TEXT_MODEL || "deepseek-chat";

  const failureReasons: string[] = [];

  async function queryGemini(model: string, apiKey: string): Promise<any> {
    const parts: any[] = [];
    if (fileData) {
      parts.push({
        inlineData: {
          mimeType: fileData.mimeType,
          data: fileData.bytes.toString("base64"),
        },
      });
    } else if (pdfBytes) {
      parts.push({
        inlineData: {
          mimeType: "application/pdf",
          data: pdfBytes.toString("base64"),
        },
      });
    }
    parts.push({ text: `${systemPrompt}\n\n${prompt}` });

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: "application/json",
            ...(typeof temperature === "number" ? { temperature } : {}),
          },
        }),
        signal: AbortSignal.timeout(45000),
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      let parsedErr = "";
      try {
        const parsed = JSON.parse(errText);
        parsedErr = parsed?.error?.message || errText;
      } catch {
        parsedErr = errText;
      }
      throw new Error(`Gemini ${model} returned ${res.status}: ${parsedErr}`);
    }

    const j = await res.json();
    const out = j.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!out || !out.trim()) {
      throw new Error(`Gemini ${model} returned an empty response.`);
    }
    return extractJSON(out);
  }

  async function runGeminiPool(): Promise<any> {
    for (const activeKey of orderedGeminiKeys) {
      let keyQuotaExhausted = false;
      const keySuffix = activeKey.length > 6 ? activeKey.slice(-4) : "key";
      for (const model of geminiCandidates) {
        try {
          return await queryGemini(model, activeKey);
        } catch (err: any) {
          const msg = err.message || "";
          failureReasons.push(`Gemini [${model} / key ...${keySuffix}]: ${msg}`);
          console.warn(`Gemini [${model} / key ...${keySuffix}] failed:`, msg);

          if (
            msg.includes("429") ||
            msg.includes("RESOURCE_EXHAUSTED") ||
            msg.includes("quota") ||
            msg.includes("rate_limit")
          ) {
            console.warn(
              `Gemini key (...${keySuffix}) quota exceeded (429). Rotating to next key in pool...`,
            );
            keyQuotaExhausted = true;
            break;
          }
        }
      }
      if (keyQuotaExhausted) {
        continue;
      }
    }
    return null;
  }

  if (
    orderedGeminiKeys.length > 0 &&
    provider !== "openrouter" &&
    provider !== "deepseek"
  ) {
    const result = await runGeminiPool();
    if (result) return result;
  }

  if (deepseekKey && !fileData && !pdfBytes) {
    try {
      const res = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${deepseekKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: deepseekModel,
          messages: [
            {
              role: "system",
              content: `${systemPrompt} You MUST return ONLY raw valid JSON starting with '{' and ending with '}'.`,
            },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
          ...(typeof temperature === "number" ? { temperature } : {}),
        }),
        signal: AbortSignal.timeout(45000),
      });

      if (res.ok) {
        const j = await res.json();
        const text = j.choices?.[0]?.message?.content;
        if (text && text.trim()) {
          return extractJSON(text);
        } else {
          failureReasons.push("DeepSeek returned an empty message content.");
        }
      } else {
        const errText = await res.text();
        let parsedErr = "";
        try {
          const parsed = JSON.parse(errText);
          parsedErr = parsed?.error?.message || errText;
        } catch {
          parsedErr = errText;
        }
        failureReasons.push(`DeepSeek error (${res.status}): ${parsedErr}`);
        console.warn(`DeepSeek error (${res.status}): ${parsedErr}`);
      }
    } catch (e: any) {
      failureReasons.push(`DeepSeek request failed: ${e.message}`);
      console.warn("DeepSeek request failed:", e.message);
    }
  }

  if (openrouterKey && !fileData && !pdfBytes) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openrouterKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: openrouterModel,
          messages: [
            {
              role: "system",
              content: `${systemPrompt} You MUST output raw JSON starting with '{' and ending with '}'.`,
            },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
          ...(typeof temperature === "number" ? { temperature } : {}),
        }),
        signal: AbortSignal.timeout(45000),
      });

      if (res.ok) {
        const j = await res.json();
        const text = j.choices?.[0]?.message?.content;
        if (text && text.trim()) {
          return extractJSON(text);
        } else {
          failureReasons.push("OpenRouter returned an empty message content.");
        }
      } else {
        const errText = await res.text();
        let parsedErr = "";
        try {
          const parsed = JSON.parse(errText);
          parsedErr = parsed?.error?.message || errText;
        } catch {
          parsedErr = errText;
        }
        failureReasons.push(`OpenRouter returned ${res.status}: ${parsedErr}`);
        console.warn(`OpenRouter error (${res.status}): ${parsedErr}`);
      }
    } catch (e: any) {
      failureReasons.push(`OpenRouter request failed: ${e.message}`);
      console.warn("OpenRouter request failed:", e.message);
    }
  }

  if (
    orderedGeminiKeys.length > 0 &&
    (provider === "openrouter" || provider === "deepseek")
  ) {
    const fallbackResult = await runGeminiPool();
    if (fallbackResult) return fallbackResult;
  }

  const demandOverload = failureReasons.find(
    r =>
      r.includes("503") ||
      r.includes("high demand") ||
      r.includes("UNAVAILABLE"),
  );
  if (demandOverload) {
    throw new Error(
      `AI service is temporarily unavailable due to high provider demand (503). Upstream message: ${demandOverload}. Please retry in a few moments.`,
    );
  }

  const primaryFailure = failureReasons[0] || "No response from AI provider";
  throw new Error(
    `AI service request failed: ${primaryFailure}. Please retry.`,
  );
}
