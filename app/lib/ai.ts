import {
  ResumeData,
  ReviewResponse,
  TemplateId,
  ImportedLayoutSpec,
  ImportedLayoutType,
  ImportedLayoutSection,
  ReviewPersona,
  PersonaReviewResponse,
  SkillTranslationResult,
  JobTailorRequest,
  JobTailorResult,
  TailoredBulletDiff,
  InterviewQuestion,
  HiringPersona,
  HiringPersonaMatrixRequest,
  HiringPersonaMatrixResponse,
  OutreachMessageSet,
  OutreachGenerateRequest,
  PersonaCategory,
  CoverLetterRequest,
  ApplicationEmailRequest,
  ApplicationEmailResponse,
  JobFitCheckResult,
  JOB_FIT_MIN_THRESHOLD,
  sanitizeResumeData,
  sanitizeHighlights,
  sanitizeSkillCategories,
} from "../types";
import { z } from "zod";
import zlib from "zlib";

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

const HUMANIZED_NO_DASH_DIRECTIVE =
  "STYLE, ANTI-SLOP & PUNCTUATION RULES: Write in a plain, direct, natural human voice grounded in specific actions, facts, and numbers. Unless genuinely necessary, technically accurate, and fitting in context (such as a specific technical term), avoid AI slop and corporate clichés: delve, rich tapestry, [X] landscape, in the realm of, embark on a journey, navigate the complexities, leverage (as a verb), harness the power of, foster, elevate, empower, streamline, robust, seamless/seamlessly, cutting-edge, innovative solution, pivotal/vital role, comprehensive guide, holistic approach, vibrant community, myriad, plethora, meticulously crafted, underscores the importance of, testament to, synergy, paradigm shift, ever-evolving, boasts, spearheaded, orchestrated, results-driven, utilizing/utilized, game-changer, revolutionize, groundbreaking, unlock the power of, supercharge, next-level, best-in-class, world-class, state-of-the-art, effortless, skyrocket, unparalleled, future-proof, move the needle, best practices, drive results/impact, actionable insights, deep dive, under the hood, out of the box, heavy lifting, single source of truth, thought leadership, add value, stay ahead of the curve, north star, gain a competitive edge. NEVER use any dashes or hyphens anywhere in your output (no em dashes, no en dashes, and no hyphens even in compound words; write 'real time', 'cross functional', 'data driven', '10 minute', etc.). Use commas, periods, or natural phrasing instead.";

const PROSE_ANTI_SLOP_DIRECTIVE = `${HUMANIZED_NO_DASH_DIRECTIVE} PROSE STRUCTURE RULES: Unless genuinely fitting, also avoid generic openers (in today's fast-paced world, in an era where, now more than ever, with the rise of, when it comes to, let's face it, let's explore/dive into), filler/signposting (it's important/worth noting, it goes without saying, needless to say, here's the thing, the truth is, at the end of the day, at its core, as mentioned above, furthermore/moreover/additionally at paragraph starts, it could be argued, it seems like), robotic sentence patterns (contrast frames like 'it's not just X, it's Y', 'X isn't about Y. It's about Z.', 'no X, no Y, just Z', 'less X, more Y', 'whether you're X or Y', 'from X to Y', three abstractions in a row like 'fast, reliable, and scalable', rhetorical question transitions, 'here's why:', 'let that sink in', 3+ consecutive sentences starting with the same word, uniform sentence lengths, mid-paragraph bolding, one-sentence drama paragraphs, passive 'it was found that'), and robotic endings (in conclusion, in summary, ultimately, the bottom line is, the future is bright, the possibilities are endless, what are you waiting for, I hope this helps). Vary sentence length by mixing short and longer sentences, and end on a concrete detail or next step.`;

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
    (_match, prefix: string, _offset: number, full: string) => prefix,
  );
  // Capitalize the first letter of any sentence/paragraph left lowercase after stripping an opener.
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

export type ExtractedDocumentLink = {
  url: string;
  label: string;
  page: number;
  isHeader: boolean;
};

function normalizeUrlForMatch(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

export async function extractPdfLinksWithLabels(
  bytes: Buffer,
): Promise<ExtractedDocumentLink[]> {
  const results: ExtractedDocumentLink[] = [];
  try {
    const { getDocumentProxy, extractTextItems } = require("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { items: pagesTextItems } = await extractTextItems(pdf);
    const seen = new Set<string>();

    for (let pageIndex = 0; pageIndex < pdf.numPages; pageIndex++) {
      const page = await pdf.getPage(pageIndex + 1);
      const viewport = page.getViewport({ scale: 1.0 });
      const pageHeight = viewport.height || 792;
      const annotations = await page.getAnnotations();
      const textItems = Array.isArray(pagesTextItems?.[pageIndex])
        ? pagesTextItems[pageIndex]
        : [];

      for (const annot of annotations) {
        if (annot?.subtype !== "Link" || typeof annot?.url !== "string") {
          continue;
        }
        const url = annot.url.trim();
        if (!/^https?:\/\//i.test(url)) {
          continue;
        }
        const rect: number[] | undefined = Array.isArray(annot.rect)
          ? annot.rect
          : undefined;

        let label = "";
        let isHeader = false;

        if (rect && rect.length === 4) {
          const [rx1, ry1, rx2, ry2] = rect;
          const minX = Math.min(rx1, rx2) - 4;
          const maxX = Math.max(rx1, rx2) + 4;
          const minY = Math.min(ry1, ry2) - 4;
          const maxY = Math.max(ry1, ry2) + 4;

          // PDF coordinate origin is bottom-left; top ~35% of page 1 is header/contact area
          if (pageIndex === 0 && maxY >= pageHeight * 0.65) {
            isHeader = true;
          }

          const overlapping = textItems
            .filter((item: { str?: string; x: number; y: number; width: number; height: number }) => {
              if (!item.str || !item.str.trim()) return false;
              const ix1 = item.x;
              const ix2 = item.x + (item.width || 0);
              const iy1 = item.y;
              const iy2 = item.y + (item.height || 10);
              return ix2 >= minX && ix1 <= maxX && iy2 >= minY && iy1 <= maxY;
            })
            .sort((a: { x: number; y: number }, b: { x: number; y: number }) => {
              if (Math.abs(a.y - b.y) > 4) return b.y - a.y;
              return a.x - b.x;
            });

          label = overlapping
            .map((item: { str: string }) => item.str)
            .join("")
            .replace(/\s+/g, " ")
            .trim();
        }

        const dedupeKey = `${pageIndex + 1}|${url}|${label.toLowerCase()}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        results.push({
          url,
          label,
          page: pageIndex + 1,
          isHeader,
        });
      }
    }
  } catch (err) {
    console.warn("PDF link extraction warning:", err);
  }
  return results;
}

export async function extractTextFromPdf(bytes: Buffer): Promise<string> {
  try {
    const { extractText } = require("unpdf");
    const res = await extractText(new Uint8Array(bytes));
    const pages = Array.isArray(res.text) ? res.text : [res.text];
    const fullText = pages.filter(Boolean).join("\n\n").trim();
    if (fullText.length > 20) {
      return fullText;
    }
  } catch (err) {
    console.warn("unpdf extraction error:", err);
  }

  try {
    const raw = bytes.toString("latin1");
    const matches = raw.match(/\(([^()]{2,})\)Tj/g) || [];
    if (matches.length > 0) {
      const extracted = matches.map(m => m.slice(1, -3)).join(" ");
      if (extracted.trim().length > 20) return extracted;
    }
  } catch {}

  return "";
}

function inflateZipEntry(
  bytes: Buffer,
  compressionMethod: number,
  dataStart: number,
  compressedSize: number,
): string {
  const compressedData = bytes.slice(dataStart, dataStart + compressedSize);
  if (compressionMethod === 8) {
    return zlib.inflateRawSync(compressedData).toString("utf8");
  }
  if (compressionMethod === 0) {
    return compressedData.toString("utf8");
  }
  return "";
}

/**
 * High-performance zero-dependency docx text extraction from word/document.xml
 * with hyperlink resolution from word/_rels/document.xml.rels.
 */
export function extractTextFromDocx(bytes: Buffer): string {
  try {
    let documentXml = "";
    let relsXml = "";
    let offset = 0;
    while (offset < bytes.length - 30) {
      if (
        bytes[offset] === 0x50 &&
        bytes[offset + 1] === 0x4b &&
        bytes[offset + 2] === 0x03 &&
        bytes[offset + 3] === 0x04
      ) {
        const compressionMethod = bytes.readUInt16LE(offset + 8);
        const compressedSize = bytes.readUInt32LE(offset + 18);
        const nameLen = bytes.readUInt16LE(offset + 26);
        const extraLen = bytes.readUInt16LE(offset + 28);
        const name = bytes.toString("utf8", offset + 30, offset + 30 + nameLen);
        const dataStart = offset + 30 + nameLen + extraLen;

        if (dataStart + compressedSize <= bytes.length) {
          if (name === "word/document.xml") {
            documentXml = inflateZipEntry(
              bytes,
              compressionMethod,
              dataStart,
              compressedSize,
            );
          } else if (name === "word/_rels/document.xml.rels") {
            relsXml = inflateZipEntry(
              bytes,
              compressionMethod,
              dataStart,
              compressedSize,
            );
          }
        }
        offset = dataStart + compressedSize;
      } else {
        offset++;
      }
    }

    if (documentXml) {
      const linkMap = new Map<string, string>();
      if (relsXml) {
        const relRegex =
          /<Relationship\b[^>]*Id=["']([^"']+)["'][^>]*Target=["']([^"']+)["'][^>]*>/gi;
        let match: RegExpExecArray | null;
        while ((match = relRegex.exec(relsXml)) !== null) {
          const id = match[1];
          const target = match[2];
          if (id && target && /^https?:\/\//i.test(target)) {
            linkMap.set(id, target);
          }
        }
      }

      const withLinks = documentXml.replace(
        /<w:hyperlink\b[^>]*r:id=["']([^"']+)["'][^>]*>([\s\S]*?)<\/w:hyperlink>/gi,
        (_full, rId: string, inner: string) => {
          const innerText = inner.replace(/<[^>]+>/g, "").trim();
          const url = linkMap.get(rId);
          if (url && innerText) {
            return `${innerText} (${url})`;
          }
          return innerText || "";
        },
      );

      const formatted = withLinks
        .replace(/<w:p.*?>/gi, "\n")
        .replace(/<w:br.*?>/gi, "\n")
        .replace(/<w:tab\/>/gi, "\t")
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/\n\s*\n+/g, "\n\n")
        .trim();
      return formatted;
    }
  } catch (err) {
    console.warn("DOCX extraction warning:", err);
  }
  return "";
}

let geminiKeyCursor = 0;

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
async function callAIJson({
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
  const geminiKeys = getGeminiKeys();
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

  // Order keys starting from round-robin cursor
  const orderedGeminiKeys =
    geminiKeys.length > 0
      ? geminiKeys
          .slice(geminiKeyCursor % geminiKeys.length)
          .concat(geminiKeys.slice(0, geminiKeyCursor % geminiKeys.length))
      : [];
  if (geminiKeys.length > 0) {
    geminiKeyCursor = (geminiKeyCursor + 1) % geminiKeys.length;
  }

  // Helper for Gemini calls with timeout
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

  // Pool runner with automatic key rotation and 429 failover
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

          // If rate-limited or quota exceeded, skip remaining models on this key and rotate to next key in pool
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

  // 1. If Gemini keys exist, try candidate Gemini models with key rotation
  if (orderedGeminiKeys.length > 0 && provider !== "openrouter" && provider !== "deepseek") {
    const result = await runGeminiPool();
    if (result) return result;
  }

  // 2. Try DeepSeek if configured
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

  // 3. OpenRouter provider or secondary fallback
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

  // 4. Last attempt with Gemini if other providers were primary but failed
  if (orderedGeminiKeys.length > 0 && (provider === "openrouter" || provider === "deepseek")) {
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

export async function generateResumeUpdate({
  data,
  message,
}: {
  data: ResumeData;
  message: string;
}): Promise<ResumeData> {
  const prompt = `Current Resume JSON:
${JSON.stringify(data).slice(0, 10000)}

User instruction:
${message}

Update the resume JSON strictly according to the instruction. Return ONLY valid JSON adhering to the exact same schema. Preserve existing IDs and structure unless asked to modify or add items.
CRITICAL: NEVER modify, invent, or remove any experience "startDate"/"endDate" or education "endDate" values. Dates are strictly read-only for AI updates.
When modifying skills: NEVER repeat a skill across different skill categories, NEVER create an "Other" or "Other Skills" catch-all category, NEVER add unnecessary or filler keywords, and ensure every skill is placed only in a relevant category.`;

  const raw = await callAIJson({
    prompt,
    systemPrompt:
      `You are an expert executive resume editor and career advisor. You must return ONLY raw, valid JSON conforming to the resume schema. Do not include markdown formatting or commentary. When refining or creating bullet points, strictly use the formula: Action Verb + Task + Measurable Result. Eliminate clichés, buzzwords (e.g. 'team player', 'hardworking', 'responsible for'), and ensure consistent grammatical tense. ${HUMANIZED_NO_DASH_DIRECTIVE}`,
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


function resolveHeaderWebsiteFromLinks(
  pdfLinks: ExtractedDocumentLink[],
  rawWebsite?: string,
  rawWebsiteLabel?: string,
): { website?: string; websiteLabel?: string } {
  const website = rawWebsite?.trim() || undefined;
  const websiteLabel = rawWebsiteLabel?.trim() || undefined;

  if (pdfLinks.length === 0) {
    return { website, websiteLabel };
  }

  const headerLinks = pdfLinks.filter(link => link.isHeader);
  const candidatePool = headerLinks.length > 0 ? headerLinks : pdfLinks;

  const toResolved = (link: ExtractedDocumentLink, fallbackLabel?: string) => {
    const labelIsRawUrl =
      Boolean(link.label) &&
      normalizeUrlForMatch(link.label) === normalizeUrlForMatch(link.url);
    return {
      website: link.url,
      websiteLabel:
        fallbackLabel || (!labelIsRawUrl ? link.label || undefined : undefined),
    };
  };

  const findByLabel = (labelToMatch: string) => {
    const target = labelToMatch.trim().toLowerCase();
    return candidatePool.find(
      link => link.label && link.label.toLowerCase() === target,
    );
  };

  if (website) {
    const norm = normalizeUrlForMatch(website);
    const exactLink = pdfLinks.find(
      link => normalizeUrlForMatch(link.url) === norm,
    );
    if (exactLink) {
      return toResolved(exactLink, websiteLabel);
    }

    if (websiteLabel) {
      const labelMatch = findByLabel(websiteLabel);
      if (labelMatch) {
        return toResolved(labelMatch, labelMatch.label || websiteLabel);
      }
    }

    if (headerLinks.length > 0) {
      return toResolved(headerLinks[0], websiteLabel);
    }

    return { website, websiteLabel };
  }

  if (websiteLabel) {
    const labelMatch = findByLabel(websiteLabel);
    if (labelMatch) {
      return toResolved(labelMatch, labelMatch.label || websiteLabel);
    }
  }

  if (headerLinks.length > 0) {
    return toResolved(headerLinks[0]);
  }

  return { website, websiteLabel };
}

const VALID_IMPORTED_LAYOUT_TYPES = new Set<ImportedLayoutType>([
  "single-column",
  "two-column-left-sidebar",
  "two-column-right-sidebar",
  "top-banner-single-column",
  "top-banner-two-column",
]);

const VALID_IMPORTED_SECTIONS = new Set<ImportedLayoutSection>([
  "contact",
  "summary",
  "experience",
  "education",
  "skills",
  "customSections",
]);

function safeHex(val: unknown, fallback: string): string {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

function normalizeImportedLayoutSpec(raw: unknown): ImportedLayoutSpec {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const layoutType: ImportedLayoutType = VALID_IMPORTED_LAYOUT_TYPES.has(
    src.layoutType,
  )
    ? src.layoutType
    : "single-column";
  const sidebarWidthPct =
    typeof src.sidebarWidthPct === "number" &&
    src.sidebarWidthPct >= 24 &&
    src.sidebarWidthPct <= 42
      ? Math.round(src.sidebarWidthPct)
      : 33;
  const sidebarSections: ImportedLayoutSection[] = Array.isArray(
    src.sidebarSections,
  )
    ? src.sidebarSections.filter((s): s is ImportedLayoutSection =>
        VALID_IMPORTED_SECTIONS.has(s),
      )
    : [];

  const h = (src.header && typeof src.header === "object" ? src.header : {}) as Record<string, any>;
  const t = (src.typography && typeof src.typography === "object" ? src.typography : {}) as Record<string, any>;
  const c = (src.colors && typeof src.colors === "object" ? src.colors : {}) as Record<string, any>;

  const headingStyle =
    src.sectionHeadingStyle === "underline" ||
    src.sectionHeadingStyle === "full-rule" ||
    src.sectionHeadingStyle === "shaded-bar" ||
    src.sectionHeadingStyle === "shaded-bar-top-border" ||
    src.sectionHeadingStyle === "left-accent" ||
    src.sectionHeadingStyle === "uppercase-plain"
      ? src.sectionHeadingStyle
      : "full-rule";

  const experienceHeaderLayout =
    src.experienceHeaderLayout === "company-bold-position-italic" ||
    src.experienceHeaderLayout === "position-bold-company-italic" ||
    src.experienceHeaderLayout === "position-company-inline"
      ? src.experienceHeaderLayout
      : "position-bold-company-italic";

  const skillsLayout =
    src.skillsLayout === "inline-comma" ||
    src.skillsLayout === "two-col-bullets" ||
    src.skillsLayout === "list"
      ? src.skillsLayout
      : "inline-comma";

  const contactSeparator =
    src.contactSeparator === "dot" ||
    src.contactSeparator === "pipe" ||
    src.contactSeparator === "icons"
      ? src.contactSeparator
      : "dot";

  const sectionOrder = Array.isArray(src.sectionOrder)
    ? src.sectionOrder
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map(s => s.trim())
    : undefined;

  return {
    layoutType,
    sidebarWidthPct,
    sidebarSections,
    header: {
      alignment:
        h.alignment === "center" || h.alignment === "split" ? h.alignment : "left",
      bannerBgColor: safeHex(h.bannerBgColor, "") || undefined,
      bannerTextColor: safeHex(h.bannerTextColor, "") || undefined,
      nameSizePx:
        typeof h.nameSizePx === "number" && h.nameSizePx >= 20 && h.nameSizePx <= 40
          ? Math.round(h.nameSizePx)
          : 28,
      nameUppercase: Boolean(h.nameUppercase),
      showMonogram: Boolean(h.showMonogram),
      contactLayout: h.contactLayout === "stacked" ? "stacked" : "inline-row",
    },
    typography: {
      fontFamily:
        t.fontFamily === "serif" ||
        t.fontFamily === "mono" ||
        t.fontFamily === "humanist"
          ? t.fontFamily
          : "sans",
      baseFontSizePx:
        typeof t.baseFontSizePx === "number" &&
        t.baseFontSizePx >= 9 &&
        t.baseFontSizePx <= 16
          ? Math.min(
              15,
              Math.max(
                12,
                t.baseFontSizePx <= 11
                  ? Math.round(t.baseFontSizePx * 1.25)
                  : Math.round(t.baseFontSizePx),
              ),
            )
          : 13,
    },
    colors: {
      pageBg: safeHex(c.pageBg, "#ffffff"),
      sidebarBg: safeHex(c.sidebarBg, "") || undefined,
      sidebarText: safeHex(c.sidebarText, "") || undefined,
      primaryColor: safeHex(c.primaryColor, "#18181b"),
      textColor: safeHex(c.textColor, "#18181b"),
      mutedColor: safeHex(c.mutedColor, "#52525b"),
      dividerColor: safeHex(c.dividerColor, "#e4e4e7"),
    },
    sectionHeadingStyle: headingStyle,
    experienceDatePosition:
      src.experienceDatePosition === "below-title"
        ? "below-title"
        : "right-aligned",
    experienceHeaderLayout,
    skillsLayout,
    contactSeparator,
    sectionOrder,
  };
}

const BUILTIN_TEMPLATE_IDS = new Set<TemplateId>([
  "timeline",
  "cupertino",
  "harvard",
  "sapphire",
  "monogram",
  "split",
  "gold",
  "emerald",
  "connected",
  "nordic",
  "banner",
  "modern",
]);

type EmbeddedResumeForgeMeta = {
  templateId?: TemplateId;
  primaryColor?: string;
  textColor?: string;
  sidebarColor?: string;
  accentColor?: string;
};

function parseResumeForgeTag(rawTag: string): EmbeddedResumeForgeMeta | null {
  const match = rawTag.match(/resumeforge:v1:([^\r\n]+)/i);
  if (!match) return null;
  const pairs = match[1].split(";");
  const out: EmbeddedResumeForgeMeta = {};
  for (const pair of pairs) {
    const [k, v] = pair.split("=");
    const key = (k || "").trim().toLowerCase();
    const val = (v || "").trim();
    if (!val) continue;
    if (
      key === "template" &&
      (BUILTIN_TEMPLATE_IDS.has(val as TemplateId) || val === "imported")
    ) {
      out.templateId = val as TemplateId;
    } else if (/^#[0-9a-fA-F]{3,8}$/.test(val)) {
      if (key === "primary") out.primaryColor = val;
      else if (key === "text") out.textColor = val;
      else if (key === "sidebar") out.sidebarColor = val;
      else if (key === "accent") out.accentColor = val;
    }
  }
  return out.templateId ? out : null;
}

async function extractResumeForgeMetaFromPdf(
  bytes: Buffer,
): Promise<EmbeddedResumeForgeMeta | null> {
  try {
    const { getMeta } = require("unpdf");
    const meta = await getMeta(new Uint8Array(bytes));
    const candidates = [
      meta?.info?.Title,
      meta?.info?.Keywords,
      meta?.info?.Subject,
      typeof meta?.metadata?.get === "function"
        ? meta.metadata.get("pdf:keywords")
        : undefined,
    ];
    for (const candidate of candidates) {
      if (typeof candidate === "string") {
        const parsed = parseResumeForgeTag(candidate);
        if (parsed) return parsed;
      }
    }
  } catch {}

  try {
    const rawLatin = bytes.toString("latin1");
    const parsed = parseResumeForgeTag(rawLatin);
    if (parsed) return parsed;
  } catch {}

  return null;
}

export async function parseResumeDocument({
  bytes,
  isPdf,
  isImage,
  imageMime,
  isDocx,
  textSnippet,
}: {
  bytes?: Buffer;
  isPdf?: boolean;
  isImage?: boolean;
  imageMime?: string;
  isDocx?: boolean;
  textSnippet?: string;
}): Promise<ResumeData> {
  let textContent = textSnippet || "";
  let pdfLinks: ExtractedDocumentLink[] = [];
  let embeddedMeta: EmbeddedResumeForgeMeta | null = null;

  if (isPdf && bytes) {
    try {
      const [extractedText, extractedLinks, extractedMeta] = await Promise.all([
        !textContent ? extractTextFromPdf(bytes) : Promise.resolve(textContent),
        extractPdfLinksWithLabels(bytes),
        extractResumeForgeMetaFromPdf(bytes),
      ]);
      if (!textContent) textContent = extractedText;
      pdfLinks = extractedLinks;
      embeddedMeta = extractedMeta;
    } catch {}
  } else if (isDocx && bytes && !textContent) {
    try {
      textContent = extractTextFromDocx(bytes);
    } catch {}
  }

  if (pdfLinks.length > 0) {
    const linkSummary = pdfLinks
      .map(
        link =>
          `- [Page ${link.page}${link.isHeader ? " - Header" : ""}] "${link.label || link.url}" -> ${link.url}`,
      )
      .join("\n");
    textContent = `${textContent ? `${textContent}\n\n` : ""}Extracted Hyperlinks (exact URLs from PDF annotations):\n${linkSummary}`;
  }

  const hasVisual = Boolean(bytes && (isPdf || isImage));
  if (!hasVisual && (!textContent || textContent.trim().length < 20)) {
    throw new Error(
      "Could not extract readable resume text from this file. Please ensure it contains selectable text, or use Option B to paste your resume text directly.",
    );
  }

  const prompt = `You are a high-precision verbatim resume transcription and layout detection engine.
Transcribe this document VERBATIM into clean JSON according to the resume schema.

CRITICAL RULES:
1. VERBATIM EXTRACTION (DO NOT REWRITE OR SUMMARIZE):
- DO NOT rewrite, paraphrase, summarize, or alter any words.
- For multi-column layouts, read sidebars, timeline nodes, and main content accurately without splitting or truncating bullet points.
- Preserve every single word and punctuation mark of all bullet points verbatim.
- Extract contact details: Full Name, Professional Headline/Job Title, Email, Phone, Location, Professional Summary, and the primary Header Link ("website" and "websiteLabel").
- HEADER LINK RULE (CRITICAL): If the header/contact area contains a link (e.g. "View Projects", "Portfolio", "Website", "GitHub", "LinkedIn", or a URL):
  * Set "basics.website" to the EXACT full URL (e.g. "https://...").
  * Set "basics.websiteLabel" to the EXACT visible label text shown in the header (e.g. "View Projects", "Portfolio", "Website"), or "" if the raw URL itself is displayed.
  * NEVER invent, guess, or alter a URL. NEVER pull a URL from a work experience bullet or body section into "basics.website" unless it is in the header/contact area.
  * Ignore mailto: and tel: links for "basics.website".
  * When "Extracted Hyperlinks" lists a Page 1 Header link, use that exact URL and label verbatim.

2. EXPERIENCE & EDUCATION:
- For each work experience entry, extract:
  * "id": stable string ID ('exp-1', 'exp-2', etc.)
  * "company": Company name
  * "position": Job title or role
  * "startDate" and "endDate": Verbatim dates (e.g. "07/2014", "Current", "September 2010 to June 2014")
  * "highlights": Array of all achievement bullet points verbatim
- For each education entry, extract:
  * "id": stable string ID ('edu-1', 'edu-2', etc.)
  * "institution": University or College name
  * "degree": Degree, qualification, or certification (e.g. "NVQ Level 3: Health And Social Care", "B.S. in Computer Science")
  * "endDate": Completion year or date range

3. SKILLS & CUSTOM SECTIONS:
- Group skills into logical, relevant categories (e.g. "Core Competencies", "Technical Skills", "Care Management", "Languages").
- NEVER repeat or duplicate a skill across different skill categories; each skill must appear in at most one category.
- NEVER create an "Other", "Others", or "Other Skills" catch-all category, and NEVER add unnecessary, generic, or filler keywords that are not genuinely relevant to the candidate's profile.
- Ensure each category contains only skills that genuinely belong in that category.
- If there are additional sections (e.g. "Certifications", "Languages", "Volunteer", "Key Achievements", "References"), capture them in "customSections" with "title" and "items" array.

4. VISUAL LAYOUT & STYLING RECONSTRUCTION:
Analyze the uploaded document's actual visual design (or infer a clean single-column layout if plain text) and return a "layout" object so the resume can be rendered in its original style:
- "layoutType": one of "single-column", "two-column-left-sidebar", "two-column-right-sidebar", "top-banner-single-column", "top-banner-two-column".
- "sidebarWidthPct": integer 28 to 38 (for 2-column layouts; 33 default).
- "sidebarSections": array of sections placed in the sidebar (from "contact", "summary", "experience", "education", "skills", "customSections"). Empty [] for single-column.
- "header":
  * "alignment": "left", "center", or "split"
  * "bannerBgColor": hex color if the header has a solid colored background band, otherwise ""
  * "bannerTextColor": contrasting hex text color for the banner (e.g. "#ffffff"), otherwise ""
  * "nameSizePx": integer 22 to 36
  * "nameUppercase": boolean
  * "showMonogram": boolean (true if the original header features an initials monogram badge)
  * "contactLayout": "inline-row" or "stacked"
- "typography":
  * "fontFamily": "sans", "serif", "mono", or "humanist"
  * "baseFontSizePx": integer 12 to 15 (13 default; 10pt PDF = 13px, 11pt PDF = 14px)
- "colors":
  * "pageBg": hex (typically "#ffffff")
  * "sidebarBg": hex if a colored sidebar exists (e.g. "#1e293b", "#f4f4f5"), otherwise ""
  * "sidebarText": hex text color for sidebar (e.g. "#ffffff" or "#18181b"), otherwise ""
  * "primaryColor": dominant accent/heading hex color (e.g. "#1e293b", "#2563eb", "#0f766e")
  * "textColor": main body text hex color (e.g. "#18181b", "#1e293b")
  * "mutedColor": secondary/date text hex color (e.g. "#52525b", "#64748b")
  * "dividerColor": rule/border hex color (e.g. "#e4e4e7", "#cbd5e1")
- "sectionHeadingStyle": one of "underline", "full-rule", "shaded-bar", "shaded-bar-top-border", "left-accent", "uppercase-plain".
- "experienceDatePosition": "right-aligned" or "below-title".
- "experienceHeaderLayout":
  * "company-bold-position-italic": Company bold on line 1, Position italic on line 2
  * "position-bold-company-italic": Position bold on line 1, Company italic on line 2
  * "position-company-inline": Position and Company on the same line
- "skillsLayout":
  * "inline-comma": Inline rows like "CATEGORY: Skill 1, Skill 2, Skill 3"
  * "two-col-bullets": 2-column grid of skill categories with bulleted items
  * "list": Single-column bulleted list
- "contactSeparator": "dot", "pipe", or "icons" (how contact items are separated in header).
- "sectionOrder": Exact top-to-bottom order of sections in the document using keys: "summary", "experience", "education", "skills", and for each custom section use "custom:<EXACT TITLE>" (e.g. ["summary", "skills", "experience", "custom:OPEN SOURCE", "education", "custom:CERTIFICATION"]).

5. BUILT-IN TEMPLATE MATCHING:
First check if the uploaded resume is an EXACT structural match to one of our 12 built-in templates:
- "timeline": 2-column with dark slate left sidebar for contact/skills and right main column.
- "sapphire": Framed outer blue page border, full-width royal blue contact band, 2-column split.
- "monogram": Deep navy header block with circular/framed initials monogram badge and serif 2-column split.
- "split": 2-column with dedicated left-rail section titles and dotted horizontal dividers on the right.
- "connected": 2-column with candidate monogram, vertical connecting line, and milestone node circles on each role.
- "nordic": 2-column with prominent left career column and sleek dark/charcoal right sidebar for skills & credentials.
- "cupertino": Left-aligned header with headline + contact items inline together, and "Position • Company" on a single line.
- "harvard": Formal academic single-column SERIF (Times/Georgia) with centered uppercase header, thin horizontal divider rules, and Position above Company (NEVER match harvard if sans-serif, if Skills appears before Experience, or if Company is bold above italic Position).
- "gold": Single-column serif with warm amber/gold dividing bars and 2-column skills grid.
- "emerald": Single-column corporate layout with deep forest green headings.
- "banner": Full-width colored header banner across the top with horizontal contact pills and 2-column body.
- "modern": Single-column SANS-SERIF with centered header, full-width shaded grey section header strips (e.g. PROFESSIONAL SUMMARY, WORK HISTORY, SKILLS, EDUCATION), 2-column bulleted skills grid, and right-aligned dates.

CRITICAL: Only use a built-in ID if the header alignment, contact layout, section styling, AND experience header hierarchy ALL match that template. If anything differs (e.g., centered sans-serif header with pipe-separated contact line, stacked Company above italic Position, or custom section order), set "matchedTemplateId": "imported" and populate "layout" accurately.

Target JSON Structure:
{
  "matchedTemplateId": "imported",
  "layout": {
    "layoutType": "single-column",
    "sidebarWidthPct": 33,
    "sidebarSections": [],
    "header": {
      "alignment": "left",
      "bannerBgColor": "",
      "bannerTextColor": "",
      "nameSizePx": 28,
      "nameUppercase": false,
      "showMonogram": false,
      "contactLayout": "inline-row"
    },
    "typography": {
      "fontFamily": "sans",
      "baseFontSizePx": 13
    },
    "colors": {
      "pageBg": "#ffffff",
      "sidebarBg": "",
      "sidebarText": "",
      "primaryColor": "#18181b",
      "textColor": "#18181b",
      "mutedColor": "#52525b",
      "dividerColor": "#e4e4e7"
    },
    "sectionHeadingStyle": "full-rule",
    "experienceDatePosition": "right-aligned"
  },
  "basics": {
    "fullName": "",
    "headline": "",
    "email": "",
    "phone": "",
    "location": "",
    "summary": "",
    "photoUrl": "",
    "website": "",
    "websiteLabel": ""
  },
  "experience": [
    {
      "id": "exp-1",
      "company": "",
      "position": "",
      "startDate": "",
      "endDate": "",
      "highlights": [""]
    }
  ],
  "education": [
    {
      "id": "edu-1",
      "institution": "",
      "degree": "",
      "endDate": ""
    }
  ],
  "skills": [
    {
      "category": "Core Competencies",
      "items": [""]
    }
  ],
  "customSections": [
    {
      "id": "sec-1",
      "title": "",
      "items": [""]
    }
  ]
}${textContent ? `\n\nExtracted Text Content:\n${textContent.slice(0, 30000)}` : ""}`;

  let fileData: { mimeType: string; bytes: Buffer } | undefined;
  if (bytes) {
    if (isImage) {
      fileData = { mimeType: imageMime || "image/png", bytes };
    } else if (isPdf) {
      fileData = { mimeType: "application/pdf", bytes };
    }
  }

  const raw = await callAIJson({
    prompt,
    systemPrompt:
      "You are a high-precision verbatim resume extraction and visual layout reconstruction engine. Return ONLY valid JSON adhering strictly to the schema without markdown codeblocks or commentary.",
    fileData,
    pdfBytes: isPdf ? bytes : undefined,
  });

  // Normalize and sanitize parsed data
  const resolvedHeaderLink = resolveHeaderWebsiteFromLinks(
    pdfLinks,
    raw?.basics?.website ? String(raw.basics.website).trim() : undefined,
    raw?.basics?.websiteLabel
      ? String(raw.basics.websiteLabel).trim()
      : undefined,
  );
  const importedLayout = normalizeImportedLayoutSpec(raw?.layout);
  const rawMatched =
    typeof raw?.matchedTemplateId === "string"
      ? (raw.matchedTemplateId.trim().toLowerCase() as TemplateId)
      : undefined;
  const matchedBuiltIn =
    rawMatched && BUILTIN_TEMPLATE_IDS.has(rawMatched) ? rawMatched : undefined;
  const isCustomStructure =
    importedLayout.experienceHeaderLayout === "company-bold-position-italic" ||
    (importedLayout.sectionOrder?.[0]?.toLowerCase() === "skills" ||
      importedLayout.sectionOrder?.[1]?.toLowerCase() === "skills");
  const safeBuiltIn =
    matchedBuiltIn === "harvard" &&
    (importedLayout.typography.fontFamily !== "serif" || isCustomStructure)
      ? undefined
      : matchedBuiltIn === "cupertino" &&
          (importedLayout.header.alignment === "center" || isCustomStructure)
        ? undefined
        : matchedBuiltIn;
  const finalTemplateId: TemplateId =
    embeddedMeta?.templateId || safeBuiltIn || "imported";
  const normalized: ResumeData = {
    meta: {
      templateId: finalTemplateId,
      primaryColor:
        embeddedMeta?.primaryColor || importedLayout.colors.primaryColor,
      textColor: embeddedMeta?.textColor || importedLayout.colors.textColor,
      sidebarColor:
        embeddedMeta?.sidebarColor ||
        importedLayout.colors.sidebarBg ||
        undefined,
      accentColor:
        embeddedMeta?.accentColor || importedLayout.colors.primaryColor,
      importedLayout,
      showPageNumbers: false,
      footerText: "",
    },
    basics: {
      fullName: String(raw?.basics?.fullName || "").trim(),
      headline: String(raw?.basics?.headline || "").trim(),
      email: String(raw?.basics?.email || "").trim(),
      phone: String(raw?.basics?.phone || "").trim(),
      location: String(raw?.basics?.location || "").trim(),
      summary: String(raw?.basics?.summary || "").trim(),
      photoUrl: raw?.basics?.photoUrl
        ? String(raw.basics.photoUrl).trim()
        : undefined,
      website: resolvedHeaderLink.website,
      websiteLabel: resolvedHeaderLink.websiteLabel,
    },
    experience: Array.isArray(raw?.experience)
      ? raw.experience.map((exp: any, i: number) => ({
          id: String(exp.id || `exp-${i + 1}`),
          company: String(exp.company || "").trim(),
          position: String(exp.position || "").trim(),
          startDate: String(exp.startDate || "").trim(),
          endDate: String(exp.endDate || "").trim(),
          highlights: sanitizeHighlights(exp?.highlights),
        }))
      : [],
    education: Array.isArray(raw?.education)
      ? raw.education.map((edu: any, i: number) => ({
          id: String(edu.id || `edu-${i + 1}`),
          institution: String(edu.institution || "").trim(),
          degree: String(edu.degree || "").trim(),
          endDate: String(edu.endDate || "").trim(),
        }))
      : [],
    skills: Array.isArray(raw?.skills)
      ? sanitizeSkillCategories(raw.skills)
      : [],
    customSections: Array.isArray(raw?.customSections)
      ? raw.customSections.map((sec: any, i: number) => ({
          id: String(sec.id || `sec-${i + 1}`),
          title: String(sec.title || "Additional Information").trim(),
          items: Array.isArray(sec.items)
            ? sec.items.map((item: any) => String(item).trim()).filter(Boolean)
            : [],
        }))
      : [],
  };

  return normalized;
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

function parseResumeDateToMonths(raw: string, isEndDate: boolean, now: Date): number | null {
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

/**
 * Estimates total non-overlapping years of work experience from visible roles.
 * Returns null if no role dates can be parsed.
 */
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

  const prompt = `You are a discerning senior hiring manager and executive recruiter at a top tier company in the candidate's industry, as well as an ATS compliance specialist.
Conduct a strict, 100% FACT-BASED and ATS-FOCUSED audit of the provided candidate resume.

CURRENT DATE: ${currentDateLabel} (Current year: ${currentYear})

RESUME DATA TO AUDIT:
${JSON.stringify(visibleData, null, 2)}

CORE PRINCIPLES (MANDATORY):
1. 100% FACT-BASED & ATS-GROUNDED:
   - Base all evaluations, scores, strengths, and recommendations STRICTLY on the actual text, roles, numbers, and achievements present in the RESUME DATA above.
   - ZERO HALLUCINATIONS: NEVER make up or assume fake titles, past employers, degrees, or imaginary credentials that do not exist in the candidate's document.
   - DATE & CONTRACT AWARENESS: Today is ${currentDateLabel}. Any dates up to and including ${currentDateLabel} (${currentYear}) are valid past or present dates—NEVER flag ${currentYear} dates as "in the future". Overlapping dates for Contract, Freelance, Consulting, Part-Time, or Advisory roles are completely normal and must NOT be flagged as chronological errors or red flags.
2. SENIOR HIRING MANAGER REJECTION AUDIT (BRUTAL HONESTY):
   - Evaluate this resume through the eyes of a senior hiring manager at a top company in this industry.
   - Highlight honestly what is weak, what is missing, and what red flags or omissions would cause an executive to reject this resume in the initial 10-second screen.
3. FINAL POLISH & CLICHÉ ELIMINATION:
   - Check for consistency in tense (past tense for past roles, present tense for current position).
   - Identify any clichés, AI-slop, or overused buzzwords (e.g., 'team player', 'hardworking', 'responsible for', 'detail-oriented', 'results-driven', 'self-starter', 'leverage', 'streamline', 'robust', 'seamless', 'elevate', 'synergy', 'cutting-edge', 'spearheaded', 'drive impact') unless genuinely necessary as a technical term, and replace them with plain, specific, concrete domain language.
4. ATS READABILITY & BULLET FORMULA:
   - Evaluate ATS format friendliness (clear section headers, reverse chronological flow, parsing ease).
   - Evaluate Metric Quantifiability (hard numbers, percentages, dollar values, scale of responsibility vs. vague duties).
   - Evaluate Structural Clarity: Every recommended bullet replacement MUST strictly follow the formula: [High-Impact Action Verb] + [Specific Task / Scope] + [Quantifiable Measurable Result / Business Impact].
5. AUDIT SUMMARY:
   - Provide realistic, objective score estimates (0-100) for overall quality, metric quantifiability, clarity, and ATS readability.
   - benchmarkLabel: A concise 2-5 word label indicating the candidate's target ATS industry/role benchmark (e.g., "Target: ${candidateHeadline} ATS Benchmark").
   - keyStrengths: 2 to 3 genuine strengths directly referencing actual achievements or metrics from this resume.
   - topPriorities: 0 to 3 genuinely high-priority improvements needed for this specific resume, focusing only on real rejection risks or metric gaps. If the resume is already strong with no real gaps, return [] instead of inventing nitpicks.
6. TOUGH LOVE ROAST (NO NITPICKING):
   - Provide a candid, tough-love executive reality check.
   - If the resume is legitimately strong with clear roles, real quantifiable impact, and solid proof, say so directly ("isSolid": true) and give it credit—do NOT invent forced criticisms, cosmetic word swaps, or petty nitpicks just to sound harsh.
   - Only call out weaknesses, fluff, passive voice, or missing numbers when they actually exist in the resume.
   - ${experienceDepthGuidance}
7. RECOMMENDATIONS (SKIP UNNECESSARY EDITS):
   - Generate 0 to 5 concrete, surgical suggestions strictly for items in this resume that genuinely need improvement.
   - 'originalText' MUST be an EXACT, verbatim character substring found in the resume.
   - 'suggestedText' MUST be a complete drop-in replacement upgrading active verbs and quantifiable metrics following the Action Verb + Task + Measurable Result formula while preserving the candidate's actual factual career background.
   - If bullets and sections are already strong, clear, and metric-backed, skip them and return fewer suggestions (or [] if nothing needs fixing). NEVER propose unnecessary synonym swaps, cosmetic tweaks, or bloated rewrites just to fill a quota.

Return ONLY valid JSON matching this exact schema:
{
  "audit": {
    "overallScore": 84,
    "metricScore": 78,
    "clarityScore": 88,
    "atsScore": 91,
    "benchmarkLabel": "Target: ${candidateHeadline} ATS Benchmark",
    "keyStrengths": [
      "Evidence-based strength directly citing details from this resume"
    ],
    "topPriorities": [
      "Concrete ATS priority to fix in this resume"
    ],
    "roast": {
      "headline": "Verdict Headline",
      "verdict": "Rating Label",
      "critique": "Fact-based tough love critique",
      "punchline": "Memorable executive punchline",
      "isSolid": false
    }
  },
  "suggestions": [
    {
      "id": "sug-1",
      "section": "experience",
      "entityId": "exp-1",
      "field": "highlights",
      "category": "metric",
      "title": "Quantify bullet achievement with concrete metrics",
      "explanation": "Specific explanation referencing the candidate's actual project",
      "originalText": "Exact verbatim string from resume",
      "suggestedText": "Upgraded drop-in replacement string"
    }
  ]
}`;

  const raw = await callAIJson({
    prompt,
    systemPrompt:
      `You are a rigorous, fact-based ATS resume auditor. Base every review point, strength, and suggestion 100% strictly on the provided resume without hallucinating or inventing details. Return ONLY valid JSON adhering strictly to the schema. ${HUMANIZED_NO_DASH_DIRECTIVE}`,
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

  const prompt = `Analyze this resume bullet point in ${isRoast ? "ROAST (Tough Love)" : "BOAST (Hype Machine)"} style:

BULLET POINT:
"${bullet}"

JSON SCHEMA:
{
  "persona": "${persona}",
  "headline": "${isRoast ? "Skipping Leg Day Alert 🦵" : "Pure Hall-of-Famer Energy 🏆"}",
  "critique": "${isRoast ? "Blunt, humorous gym-themed critique demanding metrics" : "Electrifying, swagger-filled hype critique"}",
  "punchline": "${isRoast ? "Short punchy fitness one-liner" : "Short punchy hype one-liner"}",
  "improvedBullet": "Complete drop-in upgraded bullet with strong action verbs and quantified impact",
  "metricsAdded": true,
  "gainScore": 88,
  "personaTag": "${isRoast ? "💪 Tough Love" : "🚀 Hype Machine"}"
}

Return ONLY valid JSON matching this exact structure.`;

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
  const prompt = `You are an elite executive career strategist and talent recruiter.
Translate this informal, casual, or raw jargon into a recruiter-ready, high-impact bullet point suitable for a top tier resume.

INPUT JARGON:
"${text}"

TASK:
1. "original": Exact original input.
2. "translated": High-impact, modernbullet point beginning with a powerful action verb, articulating the operational, business, or commercial complexity, and injecting realistic quantifiable metrics (percentage growth, cost savings, customer retention, cycle time, or team scale).
3. "metricsAdded": true if quantifiable metrics or scale were added.
4. "actionVerb": The primary opening verb (e.g. "Led", "Built", "Redesigned", "Cut", "Automated").
5. "businessImpact": A concise summary phrase of the value delivered (e.g. "Cost Reduction & Efficiency", "Client Retention & Service Quality").
6. "suggestedSkills": 3 to 5 genuinely relevant, substantive functional skills, competencies, or tool tags directly supported by this work. Do not add generic filler keywords or duplicate skills.

Return ONLY valid JSON matching this schema:
{
  "original": "${text}",
  "translated": "Redesigned client escalation workflow across 4 regional branches, cutting average resolution time by 42% and raising customer satisfaction (CSAT) to 96%.",
  "metricsAdded": true,
  "actionVerb": "Redesigned",
  "businessImpact": "Resolution Time & Customer Retention",
  "suggestedSkills": ["Client Relations", "Process Optimization", "SLA Management", "Cross-Functional Leadership"]
}`;

  const raw = await callAIJson({
    prompt,
    systemPrompt:
      `You are a high-precision career jargon translation engine. Return ONLY valid JSON adhering strictly to the schema without markdown formatting or commentary. ${HUMANIZED_NO_DASH_DIRECTIVE}`,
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
  const keys = getGeminiKeys();
  if (keys.length === 0) {
    throw new Error("GEMINI_KEY is not configured.");
  }

  const model = process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite";
  const startIndex = geminiKeyCursor % keys.length;
  geminiKeyCursor = (geminiKeyCursor + 1) % keys.length;
  const orderedKeys = keys.slice(startIndex).concat(keys.slice(0, startIndex));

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
        console.warn(`transcribeAudio key (...${keySuffix}) quota exhausted, trying next key in pool...`);
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("Failed to transcribe audio with available Gemini keys.");
}

export const JobTailorSchema = z.object({
  matchScoreBefore: z.number(),
  matchScoreAfter: z.number(),
  targetRole: z.string(),
  tailoredHeadline: z.string().optional(),
  matchedKeywords: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  tailoredSummary: z.string(),
  tailoredBullets: z.array(
    z.object({
      id: z.string(),
      company: z.string(),
      position: z.string(),
      original: z.string(),
      suggested: z.string(),
      rationale: z.string(),
    }),
  ),
  suggestedSkillsToAdd: z.array(z.string()),
  strategicAdvice: z.string(),
  isUpToPar: z.boolean().optional(),
  upToParReasoning: z.string().optional(),
  likelyInterviewQuestions: z
    .array(
      z.object({
        question: z.string(),
        category: z.enum(["technical", "behavioral", "situational", "domain"]),
        whatTheyAreLookingFor: z.string(),
      }),
    )
    .optional(),
});

export async function tailorResumeToJobDescription({
  resume,
  jobDescription,
  targetRole,
  companyName,
  fitScore,
}: JobTailorRequest): Promise<JobTailorResult> {
  const visibleResume = stripHiddenResumeData(resume);
  const currentRole =
    targetRole ||
    visibleResume.basics.headline ||
    visibleResume.experience[0]?.position ||
    "Target Role";
  const targetCompany = companyName ? ` at ${companyName}` : "";

  // Include all visible resume sections so later roles, certifications, and education are never missed
  const condensedResume = {
    headline: visibleResume.basics.headline,
    summary: visibleResume.basics.summary,
    experience: visibleResume.experience.map(e => ({
      id: e.id,
      company: e.company,
      position: e.position,
      startDate: e.startDate,
      endDate: e.endDate,
      highlights: e.highlights,
    })),
    skills: visibleResume.skills.map(s => ({
      category: s.category,
      items: s.items,
    })),
    education: visibleResume.education.map(ed => ({
      institution: ed.institution,
      degree: ed.degree,
      endDate: ed.endDate,
    })),
    customSections: (visibleResume.customSections || []).map(cs => ({
      title: cs.title,
      items: cs.items,
    })),
  };

  const systemPrompt = `You are an elite executive recruiter, talent strategist, and Applicant Tracking System (ATS) optimization specialist.
Your mission is to perform targeted, surgical resume tailoring against a specific job posting.

CRITICAL RULES & ANTI-FABRICATION CONSTRAINTS (MANDATORY):
1. ZERO FABRICATION:
   - DO NOT invent technologies, tools, degrees, or employers the candidate never listed.
   - DO NOT fabricate fake metrics, numbers, or percentages.
   - DO NOT alter company names, job titles, or employment dates.
   - Reframe and sharpen the candidate's ACTUAL accomplishments to highlight direct relevance to the job requirements, using high-impact action verbs and industry-standard phrasing.
2. NO NITPICKING & NO OVER-ENGINEERING (RESPECT UP-TO-PAR RESUMES):
   - DO NOT nitpick or make unnecessary edits. If the candidate's resume (summary or bullet points) is already strong, clear, impactful, and aligned with the job description, LEAVE IT AS-IS.
   - DO NOT make superficial synonym swaps or complicate clean phrasing with synthetic buzzwords.
   - If an existing bullet is already up to par, do not rewrite it just to fill a quota. Only propose changes for bullets where there is a genuine gap in clarity, relevance, or missing critical keywords (0 to 4 bullets). If zero bullets need changes, return an empty array for tailoredBullets.
   - If the candidate's resume is already well-matched (e.g. baseline match score is high and core qualifications are covered), set isUpToPar to true, and explain in upToParReasoning why their background already meets the target standards without forced revisions.
3. NATURAL INDUSTRY ALIGNMENT & MULTI-ROLE VERSATILITY (STRICTLY AVOID OVER-FITTING):
   - NEVER make the resume look blatantly or artificially tuned to this single job description.
   - The applicant must NEVER look like they hastily re-wrote their resume 10 minutes ago just because they saw this specific posting.
   - ZERO PARROTING: DO NOT copy idiosyncratic company slogans, internal project names, or verbatim requirement phrasing directly from the JD.
   - ABSTRACT TO UNIVERSAL DOMAIN COMPETENCIES: Translate the JD's specific requests into the broader industry-standard competencies, engineering/leadership principles, and architectural standards expected across tier-1 companies for this type of role.
   - MULTI-ROLE REUSABILITY TEST: Every refined bullet point and summary statement must read completely naturally and remain versatile and compelling for other similar or adjacent roles in this field. The candidate should be able to send this exact resume to 5 other top companies hiring for this discipline without it looking awkward or hyper-specialized.
   - SUBTLE & ORGANIC WEAVING: Weave relevant domain concepts and methodologies into authentic accomplishment narratives [Strong Action Verb + Scope/Context + Measurable Outcome]. Do not awkwardly shoehorn lists of raw keywords.
4. SANITIZE & DECONSTRUCT JOB DESCRIPTION:
   - Completely ignore corporate boilerplate, equal opportunity (EEO) legal statements, health/401(k) benefits, and salary transparency disclosures. Focus strictly on core duties, qualifications, and technical competencies.
5. ATS OPTIMIZATION & KEYWORD GAP ANALYSIS:
   - Compare the job description directly with the candidate's resume.
   - Extract the highest-priority keywords, hard skills, tools, and domain methodologies from the job description.
   - Identify exactly which keywords are matched, and which are MISSING.
   - If the job description requires tools or qualifications the candidate genuinely lacks, put them in "missingKeywords". DO NOT falsely claim the candidate used them.
6. DETECT POSITION & TAILOR PROFESSIONAL HEADLINE:
   - Carefully inspect the job description to identify the exact position / job title being hired for (e.g. 'Senior Backend Engineer', 'Staff Platform Engineer', 'Lead Product Manager').
   - Return this detected position in "targetRole" (even if the candidate had a generic or different title).
   - If the candidate's existing headline already accurately reflects this role and seniority, retain it as "tailoredHeadline" without unnecessary changes. Otherwise, produce a concise 1-line "tailoredHeadline" aligned with the detected position.
7. INDUSTRY TONE MATCH (ONLY WHEN UPDATING A SECTION):
   - When a summary, headline, or bullet genuinely needs rewriting, match the tone and standards of companies like ${targetCompany || "top industry leaders in this sector"} so the candidate reads like a native practitioner rather than a generic applicant. Do not rewrite an already strong section just to change its tone.
8. TAILORED PROFESSIONAL SUMMARY:
   - If the current summary is already up to par and conveys relevant positioning, retain it.
   - Otherwise, produce a sharp, 2-3 sentence executive summary that positions the candidate as a senior practitioner in this domain, connecting their real foundation to core industry challenges with authoritative, versatile language.
9. TAILORED HIGHLIGHTS (FORMULA: ACTION VERB + TASK + MEASURABLE RESULT):
   - Select only the existing bullets that genuinely benefit from sharpening (up to 4 bullets max, or 0 if already up to par).
   - Restructure each selected bullet using the strict formula: [High-Impact Action Verb] + [Specific Task / Context] + [Measurable Result / Impact].
   - For each bullet, provide:
     * id: the exact experience id (e.g. "exp-1")
     * company: the exact company name
     * position: the exact position
     * original: the verbatim original bullet from the candidate's resume
     * suggested: the upgraded bullet reflecting broad domain impact and relevant competencies while staying 100% truthful, organic, and reusable for related roles
     * rationale: 1 brief sentence explaining how this naturally strengthens the candidate's domain authority without looking overly tailored to a single posting
10. SUGGESTED SKILLS TO ADD:
   - Only suggest 0 to 5 genuinely relevant, substantive skills, competencies, or tools mentioned in the JD that the candidate can legitimately claim based on their actual background and that do NOT already exist anywhere in the candidate's skills sections.
   - NEVER suggest unnecessary, generic, or filler keywords just to pad the list, and NEVER repeat a skill that is already listed in any skill category. If their existing skills already cover the role well, return [].
11. LIKELY INTERVIEW QUESTIONS (MINIMUM 5 QUESTIONS):
   - Based directly on the specific duties, challenges, technical stack, and qualifications in the job description, generate at least 5 realistic, high-probability interview questions that an interviewer or hiring panel will ask this candidate.
   - Categorize each question into: "technical", "behavioral", "situational", or "domain".
   - Provide whatTheyAreLookingFor: 1 clear, practical sentence highlighting what competencies the interviewer is evaluating and what the candidate should emphasize from their authentic background.
12. SCORING & STRATEGY:
   - matchScoreBefore: ${typeof fitScore === "number" ? `MUST be ${Math.round(fitScore)} (the calibrated baseline role fit).` : "Honest integer 0-100 baseline match before tailoring."}
   - matchScoreAfter: Honest, conservative integer 0-100 projected match after applying ONLY the truthful wording/framing changes above. NEVER inflate the score to 85-95% if core technical or domain requirements from the JD are still missing from the candidate's resume. Truthful reframing typically adds +4 to +18 points, not +40 points.
   - strategicAdvice: 1-2 practical, high-value sentences advising the candidate on positioning their authentic achievements across this role and related opportunities in the market.

Return ONLY valid JSON strictly matching the schema.`;

  const prompt = `TARGET ROLE: ${currentRole}${targetCompany}

TARGET JOB DESCRIPTION:
${jobDescription.slice(0, 15000)}

CANDIDATE BASELINE RESUME:
${JSON.stringify(condensedResume, null, 2)}

Return ONLY valid JSON matching this schema (leave "tailoredHeadline" / "tailoredSummary" unchanged and return [] for "tailoredBullets" / "suggestedSkillsToAdd" whenever no genuine improvement is needed):
{
  "matchScoreBefore": 48,
  "matchScoreAfter": 61,
  "targetRole": "${currentRole}",
  "tailoredHeadline": "${currentRole} | Core Competencies & Specialization",
  "isUpToPar": false,
  "upToParReasoning": "Resume has strong fundamentals, but requires explicit alignment with target cloud architecture and distributed database requirements.",
  "matchedKeywords": ["React", "TypeScript", "Performance Optimization"],
  "missingKeywords": ["Kubernetes", "GraphQL"],
  "tailoredSummary": "Engineering lead with 7 years building high-volume backend systems...",
  "tailoredBullets": [
    {
      "id": "exp-1",
      "company": "Company Name",
      "position": "Job Title",
      "original": "Original bullet from resume",
      "suggested": "Reframed bullet with strong action verb and target keywords",
      "rationale": "Directly targets the JD requirement for distributed systems scalability."
    }
  ],
  "suggestedSkillsToAdd": ["API Design", "Agile Leadership"],
  "strategicAdvice": "Highlight your experience leading architectural overhauls during technical rounds.",
  "likelyInterviewQuestions": [
    {
      "question": "Can you walk us through a time you scaled an application to handle high concurrency and peak traffic?",
      "category": "technical",
      "whatTheyAreLookingFor": "Demonstrated understanding of bottlenecks, caching strategies, and performance benchmarking under real load."
    },
    {
      "question": "How do you handle prioritization conflicts between product feature velocity and engineering debt?",
      "category": "behavioral",
      "whatTheyAreLookingFor": "Ability to communicate trade-offs pragmatically with product managers and executive stakeholders."
    },
    {
      "question": "Describe a critical production incident you navigated, your debugging process, and preventative actions taken.",
      "category": "situational",
      "whatTheyAreLookingFor": "Systematic root-cause analysis, effective communication under pressure, and post-mortem discipline."
    },
    {
      "question": "What is your approach to designing resilient APIs and contracts between independent services?",
      "category": "domain",
      "whatTheyAreLookingFor": "Knowledge of idempotency, backwards compatibility, versioning, and latency optimization."
    },
    {
      "question": "How do you mentor junior and mid-level engineers to raise code quality across the team?",
      "category": "behavioral",
      "whatTheyAreLookingFor": "Evidence of leadership through constructive code reviews, documentation, and technical pairing."
    }
  ]
}`;

  const raw = await callAIJson({
    prompt,
    systemPrompt: `${systemPrompt} ${HUMANIZED_NO_DASH_DIRECTIVE}`,
  });

  const sanitizeTailorResult = (res: JobTailorResult): JobTailorResult => {
    const calibratedBefore =
      typeof fitScore === "number"
        ? Math.min(100, Math.max(0, Math.round(fitScore)))
        : Math.min(100, Math.max(0, Math.round(res.matchScoreBefore)));
    const rawAfter = Math.min(100, Math.max(0, Math.round(res.matchScoreAfter)));
    const calibratedAfter = Math.min(
      96,
      Math.max(calibratedBefore, Math.min(rawAfter, calibratedBefore + 20)),
    );

    return {
      ...res,
      matchScoreBefore: calibratedBefore,
      matchScoreAfter: calibratedAfter,
      targetRole: stripDashesAndHyphens(res.targetRole),
    tailoredHeadline: stripDashesAndHyphens(res.tailoredHeadline),
    upToParReasoning: stripDashesAndHyphens(res.upToParReasoning),
    matchedKeywords: res.matchedKeywords.map(stripDashesAndHyphens),
    missingKeywords: res.missingKeywords.map(stripDashesAndHyphens),
    tailoredSummary: stripDashesAndHyphens(res.tailoredSummary),
    tailoredBullets: res.tailoredBullets.map(b => ({
      ...b,
      suggested: stripDashesAndHyphens(b.suggested),
      rationale: stripDashesAndHyphens(b.rationale),
    })),
    suggestedSkillsToAdd: (() => {
      const existing = new Set<string>();
      resume.skills.forEach(cat =>
        cat.items.forEach(item => existing.add(item.trim().toLowerCase())),
      );
      const deduped: string[] = [];
      for (const rawSkill of res.suggestedSkillsToAdd) {
        const cleaned = stripDashesAndHyphens(rawSkill).trim();
        if (!cleaned) continue;
        const key = cleaned.toLowerCase();
        if (existing.has(key)) continue;
        existing.add(key);
        deduped.push(cleaned);
      }
      return deduped;
    })(),
    strategicAdvice: stripDashesAndHyphens(res.strategicAdvice),
    likelyInterviewQuestions: res.likelyInterviewQuestions.map(q => ({
      ...q,
      question: stripDashesAndHyphens(q.question),
      whatTheyAreLookingFor: stripDashesAndHyphens(q.whatTheyAreLookingFor),
    })),
    };
  };

  const parsed = JobTailorSchema.safeParse(raw);
  if (parsed.success) {
    const data = parsed.data;
    // Ensure interview questions has at least 5 fallback questions if model returned fewer
    const questions =
      Array.isArray(data.likelyInterviewQuestions) &&
      data.likelyInterviewQuestions.length >= 5
        ? data.likelyInterviewQuestions
        : buildDefaultInterviewQuestions(
            currentRole,
            data.matchedKeywords || [],
          );

    return sanitizeTailorResult({
      ...data,
      isUpToPar:
        typeof data.isUpToPar === "boolean"
          ? data.isUpToPar
          : data.matchScoreBefore >= 85,
      upToParReasoning:
        data.upToParReasoning ||
        (data.matchScoreBefore >= 85
          ? "Your resume already strongly aligns with the core requirements of this role."
          : ""),
      likelyInterviewQuestions: questions,
    } as JobTailorResult);
  }

  // Resilient fallback with sane normalization
  const scoreBefore = Math.min(
    100,
    Math.max(0, Number(raw?.matchScoreBefore) || 50),
  );
  const isUpToPar =
    typeof raw?.isUpToPar === "boolean" ? raw.isUpToPar : scoreBefore >= 85;

  const parsedQuestions: InterviewQuestion[] = Array.isArray(
    raw?.likelyInterviewQuestions,
  )
    ? raw.likelyInterviewQuestions
        .filter(
          (q: any) =>
            q && typeof q.question === "string" && q.question.trim().length > 5,
        )
        .map((q: any) => ({
          question: String(q.question).trim(),
          category: ([
            "technical",
            "behavioral",
            "situational",
            "domain",
          ].includes(q.category)
            ? q.category
            : "technical") as InterviewQuestion["category"],
          whatTheyAreLookingFor: String(
            q.whatTheyAreLookingFor ||
              "Preparation on domain depth and practical experience.",
          ),
        }))
    : [];

  const finalQuestions =
    parsedQuestions.length >= 5
      ? parsedQuestions
      : buildDefaultInterviewQuestions(
          currentRole,
          Array.isArray(raw?.matchedKeywords) ? raw.matchedKeywords : [],
        );

  return sanitizeTailorResult({
    matchScoreBefore: scoreBefore,
    matchScoreAfter: Math.min(
      100,
      Math.max(0, Number(raw?.matchScoreAfter) || 85),
    ),
    targetRole: String(raw?.targetRole || currentRole),
    tailoredHeadline:
      typeof raw?.tailoredHeadline === "string" && raw.tailoredHeadline.trim()
        ? raw.tailoredHeadline.trim()
        : String(raw?.targetRole || currentRole),
    isUpToPar,
    upToParReasoning: String(
      raw?.upToParReasoning ||
        (isUpToPar
          ? "Your resume already strongly aligns with the core requirements of this role."
          : ""),
    ),
    matchedKeywords: Array.isArray(raw?.matchedKeywords)
      ? raw.matchedKeywords.map(String).filter(Boolean)
      : [],
    missingKeywords: Array.isArray(raw?.missingKeywords)
      ? raw.missingKeywords.map(String).filter(Boolean)
      : [],
    tailoredSummary: String(raw?.tailoredSummary || resume.basics.summary),
    tailoredBullets: Array.isArray(raw?.tailoredBullets)
      ? raw.tailoredBullets
          .map((b: any, i: number) => ({
            id: String(b?.id || resume.experience[0]?.id || `exp-${i + 1}`),
            company: String(b?.company || resume.experience[0]?.company || ""),
            position: String(
              b?.position || resume.experience[0]?.position || "",
            ),
            original: String(b?.original || ""),
            suggested: String(b?.suggested || ""),
            rationale: String(
              b?.rationale || "Optimized for target job description.",
            ),
          }))
          .filter((b: any) => b.original && b.suggested)
      : [],
    suggestedSkillsToAdd: Array.isArray(raw?.suggestedSkillsToAdd)
      ? raw.suggestedSkillsToAdd.map(String).filter(Boolean)
      : [],
    strategicAdvice: String(
      raw?.strategicAdvice ||
        "Emphasize your core relevant achievements during your interview.",
    ),
    likelyInterviewQuestions: finalQuestions,
  });
}

function buildDefaultInterviewQuestions(
  role: string,
  keywords: string[],
): InterviewQuestion[] {
  const topKw = keywords.slice(0, 2).join(" and ") || "your core domain skills";
  return [
    {
      question: `How have you applied ${topKw} to deliver measurable outcomes in your previous roles?`,
      category: "technical",
      whatTheyAreLookingFor:
        "Concrete problem solving examples with measurable business or operational impact.",
    },
    {
      question: `Can you walk us through a challenging project for a ${role} position and how you handled unforeseen constraints?`,
      category: "situational",
      whatTheyAreLookingFor:
        "Resilience, risk mitigation, and the ability to adapt to scope or deadline shifts.",
    },
    {
      question:
        "How do you approach collaboration and consensus building when working with cross functional stakeholders?",
      category: "behavioral",
      whatTheyAreLookingFor:
        "Clear communication, empathy, and constructive resolution of conflicting priorities.",
    },
    {
      question: `What core standards, compliance practices, or trade-offs do you consider critical for a ${role}?`,
      category: "domain",
      whatTheyAreLookingFor:
        "Depth of domain knowledge, quality standards, and practical judgment.",
    },
    {
      question:
        "Tell us about a time you identified an operational or workflow inefficiency and took the initiative to fix it.",
      category: "situational",
      whatTheyAreLookingFor:
        "Proactive initiative, continuous improvement mindset, and measurable efficiency gains.",
    },
  ];
}

/**
 * Domain normalizer and email pattern heuristic.
 * Resolves standard corporate domains and provides unverified pattern suggestions.
 */
export function resolveDomainAndEmailPattern(companyName: string): {
  domain: string;
  emailPattern: string;
  exampleEmails: string[];
} {
  const cleaned = companyName
    .toLowerCase()
    .replace(/\b(inc|corp|corporation|llc|ltd|limited|technologies|tech|group|co|plc|holdings|services)\b/gi, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();

  const domain = cleaned ? `${cleaned}.com` : "company.com";
  const emailPattern = "{first}.{last}@" + domain;
  const exampleEmails = [
    `first.last@${domain}`,
    `f.last@${domain}`,
    `first@${domain}`,
  ];

  return { domain, emailPattern, exampleEmails };
}

export const HiringPersonaMatrixSchema = z.object({
  companyName: z.string(),
  targetRole: z.string(),
  companySizeCategory: z.enum(["startup", "midsize", "enterprise"]),
  resolvedDomain: z.string().optional(),
  emailPatternSuggestion: z.string().optional(),
  personas: z.array(
    z.object({
      id: z.string(),
      category: z.enum(["recruiter", "hiring_manager", "leadership"]),
      categoryLabel: z.string(),
      recommendedPriority: z.number(),
      whyRelevant: z.string(),
      suggestedTitles: z.array(z.string()),
      googleXrayQuery: z.string(),
      linkedInSearchUrl: z.string(),
      outreachStrategy: z.string(),
    }),
  ),
});

export async function generateHiringPersonaMatrix({
  companyName,
  targetRole,
  jobDescription,
  department,
  companySize = "midsize",
}: HiringPersonaMatrixRequest): Promise<HiringPersonaMatrixResponse> {
  const { domain, emailPattern } = resolveDomainAndEmailPattern(companyName);

  const systemPrompt = `You are an elite corporate headhunter, talent acquisition director, and organizational intelligence strategist.
Your task is to analyze a target job title, company name, and job posting to construct an Intelligent Hiring Persona Matrix.

MISSION:
Identify the 3 critical hiring personas a candidate should discover and reach out to for this target opportunity:
1. Recruiter (Talent Acquisition / Technical Recruiter / Talent Lead)
2. Direct Hiring Manager (The exact operational manager making the hiring decision, e.g. Engineering Manager, Product Lead, Head of Department)
3. Department Leadership (Executive authority holding budget, e.g. Director of Engineering, VP, or CTO for startups)

RULES & ORGANIZATIONAL CALIBRATION:
- Adapt suggested titles to the estimated company size (${companySize}):
  * Startup (<50 employees): CTO, Founder, Head of Engineering, Lead Developer.
  * Midsize (50-1000 employees): Engineering Manager, Director of Engineering, Talent Acquisition Partner.
  * Enterprise (>1000 employees): Specific Team Engineering Manager, Lead Technical Recruiter, Director of Domain.
- Provide 3-4 realistic titles per persona.
- Generate a functional Google X-Ray query string for each persona using this exact structure:
  site:linkedin.com/in/ "Company Name" ("Title 1" OR "Title 2" OR "Title 3")
- Generate a functional LinkedIn People Search URL using this format:
  https://www.linkedin.com/search/results/people/?keywords=Company%20Name%20"Title%201"
- Provide why this persona is relevant and a specific outreach strategy.
- Assign recommendedPriority: 1 (highest / primary focus, usually Direct Hiring Manager), 2 (Recruiter), 3 (Department Leadership).

Return ONLY valid JSON matching the schema.`;

  const prompt = `TARGET COMPANY: ${companyName}
TARGET ROLE: ${targetRole}
ESTIMATED COMPANY SIZE: ${companySize}
DEPARTMENT: ${department || "Engineering / Operations"}

JOB DESCRIPTION EXCERPT:
${(jobDescription || "Standard responsibilities for " + targetRole).slice(0, 4000)}

Return ONLY JSON matching this format:
{
  "companyName": "${companyName}",
  "targetRole": "${targetRole}",
  "companySizeCategory": "${companySize}",
  "resolvedDomain": "${domain}",
  "emailPatternSuggestion": "${emailPattern}",
  "personas": [
    {
      "id": "persona-hiring-manager",
      "category": "hiring_manager",
      "categoryLabel": "Direct Hiring Manager",
      "recommendedPriority": 1,
      "whyRelevant": "Owns team capacity and makes the final technical qualification call.",
      "suggestedTitles": ["Engineering Manager", "${targetRole} Lead", "Software Engineering Manager"],
      "googleXrayQuery": "site:linkedin.com/in/ \\"${companyName}\\" (\\"Engineering Manager\\" OR \\"${targetRole} Lead\\")",
      "linkedInSearchUrl": "https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(companyName + ' "Engineering Manager"')}",
      "outreachStrategy": "Focus on direct technical overlap, past architecture scale, and how you solve their immediate roadmap challenges."
    },
    {
      "id": "persona-recruiter",
      "category": "recruiter",
      "categoryLabel": "Recruiter / Talent Acquisition",
      "recommendedPriority": 2,
      "whyRelevant": "Screens applicant pipelines and coordinates interview schedules.",
      "suggestedTitles": ["Technical Recruiter", "Talent Acquisition Partner", "Engineering Recruiter"],
      "googleXrayQuery": "site:linkedin.com/in/ \\"${companyName}\\" (\\"Technical Recruiter\\" OR \\"Talent Acquisition\\")",
      "linkedInSearchUrl": "https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(companyName + ' "Technical Recruiter"')}",
      "outreachStrategy": "Politely flag your application, highlight exact matches with the JD requirements, and request routing to the hiring manager."
    },
    {
      "id": "persona-leadership",
      "category": "leadership",
      "categoryLabel": "Department Leadership",
      "recommendedPriority": 3,
      "whyRelevant": "Sets long-term strategic vision, headcount budget, and organizational standards.",
      "suggestedTitles": ["Director of Engineering", "VP of Engineering", "Head of Engineering"],
      "googleXrayQuery": "site:linkedin.com/in/ \\"${companyName}\\" (\\"Director of Engineering\\" OR \\"VP of Engineering\\" OR \\"Head of Engineering\\")",
      "linkedInSearchUrl": "https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(companyName + ' "Director of Engineering"')}",
      "outreachStrategy": "Keep it very brief, high-level, and focused on business value, system reliability, and strategic mission alignment."
    }
  ]
}`;

  try {
    const raw = await callAIJson({
      prompt,
      systemPrompt: `${systemPrompt} ${HUMANIZED_NO_DASH_DIRECTIVE}`,
    });
    const parsed = HiringPersonaMatrixSchema.safeParse(raw);
    if (parsed.success) {
      const data = parsed.data;
      return {
        companyName: data.companyName || companyName,
        targetRole: data.targetRole || targetRole,
        companySizeCategory: data.companySizeCategory || companySize,
        resolvedDomain: data.resolvedDomain || domain,
        emailPatternSuggestion: data.emailPatternSuggestion || emailPattern,
        personas: data.personas.map((p, idx) => ({
          id: p.id || `persona-${idx + 1}`,
          category: p.category,
          categoryLabel: stripDashesAndHyphens(p.categoryLabel),
          recommendedPriority: p.recommendedPriority ?? (idx + 1),
          whyRelevant: stripDashesAndHyphens(p.whyRelevant),
          suggestedTitles: p.suggestedTitles.map(stripDashesAndHyphens),
          googleXrayQuery: p.googleXrayQuery,
          linkedInSearchUrl: p.linkedInSearchUrl,
          outreachStrategy: stripDashesAndHyphens(p.outreachStrategy),
        })),
      };
    }
  } catch (err) {
    console.warn("generateHiringPersonaMatrix AI call failed, using heuristic fallback:", err);
  }

  // Robust Heuristic Fallback
  const dept = department?.trim() || "Hiring";
  const hmTitle = `${targetRole} Manager`;
  const leadTitle = `${targetRole} Lead`;
  const headTitle = `Head of ${dept}`;
  const directorTitle = `Director of ${dept}`;
  const vpTitle = `VP of ${dept}`;

  return {
    companyName,
    targetRole,
    companySizeCategory: companySize,
    resolvedDomain: domain,
    emailPatternSuggestion: emailPattern,
    personas: [
      {
        id: "persona-hiring-manager",
        category: "hiring_manager",
        categoryLabel: "Direct Hiring Manager",
        recommendedPriority: 1,
        whyRelevant: `Evaluates day-to-day capabilities and directs the team for ${targetRole} positions.`,
        suggestedTitles: [leadTitle, hmTitle, headTitle],
        googleXrayQuery: `site:linkedin.com/in/ "${companyName}" ("${hmTitle}" OR "${leadTitle}" OR "${headTitle}")`,
        linkedInSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
          `${companyName} "${hmTitle}"`,
        )}`,
        outreachStrategy:
          "Lead with relevant domain alignment, a measurable accomplishment from your CV, and a brief request to discuss their team priorities.",
      },
      {
        id: "persona-recruiter",
        category: "recruiter",
        categoryLabel: "Recruiter / Talent Acquisition",
        recommendedPriority: 2,
        whyRelevant:
          "Actively manages the hiring pipeline, screens CVs, and routes promising applicants to hiring managers.",
        suggestedTitles: [
          "Talent Acquisition Partner",
          "Recruiter",
          "Senior Recruiter",
          "Lead Recruiter",
        ],
        googleXrayQuery: `site:linkedin.com/in/ "${companyName}" ("Recruiter" OR "Talent Acquisition")`,
        linkedInSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
          companyName + ' "Talent Acquisition"',
        )}`,
        outreachStrategy:
          "Keep it concise and clear. Reference the open role, summarize your core qualifications, and ask if they are coordinating screenings.",
      },
      {
        id: "persona-leadership",
        category: "leadership",
        categoryLabel: "Department Leadership",
        recommendedPriority: 3,
        whyRelevant:
          "Maintains high-level organizational oversight, department strategy, and headcount approvals.",
        suggestedTitles:
          companySize === "startup"
            ? ["Founder", headTitle, vpTitle]
            : [directorTitle, vpTitle, headTitle],
        googleXrayQuery: `site:linkedin.com/in/ "${companyName}" ("${directorTitle}" OR "${vpTitle}" OR "${headTitle}")`,
        linkedInSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
          `${companyName} "${directorTitle}"`,
        )}`,
        outreachStrategy:
          "High-level, respectful, and brief. Connect your track record to the team's goals without asking for much time.",
      },
    ],
  };
}

export const OutreachMessageSetSchema = z.object({
  subjectLine: z.string().optional(),
  emailBody: z.string(),
  linkedInConnectionNote: z.string(),
  linkedInDirectMessage: z.string(),
  followUpEmail: z.string(),
  keyTalkingPoints: z.array(z.string()),
});

export async function generateContextAwareOutreach({
  candidateResume,
  jobDescription,
  companyName,
  targetRole,
  contact,
}: OutreachGenerateRequest): Promise<OutreachMessageSet> {
  const visibleResume = stripHiddenResumeData(candidateResume);
  const candidateName = visibleResume.basics.fullName || "Candidate";
  const candidateHeadline = visibleResume.basics.headline || targetRole;
  const topExperiences = visibleResume.experience.slice(0, 3).map((e) => ({
    company: e.company,
    position: e.position,
    highlights: e.highlights.slice(0, 3),
  }));
  const topSkills = visibleResume.skills
    .flatMap((s) => s.items)
    .slice(0, 10);

  const systemPrompt = `You are an experienced executive talent advocate and professional communication strategist.
Your objective is to craft authentic, hyper-personalized, context-driven outreach messages from the candidate to a specific professional contact at the target company.

MANDATORY INTEGRITY & COPYWRITING RULES:
1. STRICT ZERO-FABRICATION:
   - Base all claims strictly on the candidate's actual experience and listed skills.
   - DO NOT invent metrics, degrees, tools, or past employers.
   - DO NOT fabricate fake personal connections, mutual acquaintances, or generic compliments like "I've been following your work for years".
2. NO GENERIC AI CLICHES:
   - NEVER start with "I hope this email finds you well", "I came across your profile", "I am writing to express my interest", or "I was blown away by".
   - Start immediately with substantive value, relevant achievements, and natural professional context.
3. ADAPT TO CONTACT PERSONA (${contact.personaCategory.toUpperCase()} - ${contact.currentTitle}):
   - RECRUITER: Concise introduction, clear match with target role requirements, polite ask for consideration or routing to the hiring team.
   - HIRING MANAGER: High technical substance, cite 1 specific quantifiable accomplishment from candidate CV relevant to the JD, concise request for a 10-minute technical chat.
   - LEADERSHIP: Executive perspective, high-level organizational impact, team velocity, and respect for their time.
4. STRICT LENGTH CONSTRAINTS:
   - Email Body: Under 160 words. Short paragraphs (2-3 sentences max each).
   - LinkedIn Connection Note: MUST BE STRICTLY UNDER 300 CHARACTERS. Count every character.
   - LinkedIn Direct Message / InMail: Under 550 characters.
   - Follow-Up Email: 50 to 80 words. Polite, value-added check-in referencing previous message.
5. Provide 2-3 key talking points the candidate can reference during an introductory conversation.

Return ONLY valid JSON matching the schema.`;

  const prompt = `CANDIDATE INFO:
Name: ${candidateName}
Current Headline: ${candidateHeadline}
Top Skills: ${topSkills.join(", ")}
Recent Background: ${JSON.stringify(topExperiences, null, 2)}

TARGET OPPORTUNITY:
Company: ${companyName}
Target Role: ${targetRole}
Job Description Excerpt:
${jobDescription.slice(0, 4000)}

CONTACT TO OUTREACH:
Name: ${contact.fullName}
Title: ${contact.currentTitle}
Persona Type: ${contact.personaCategory}

Return ONLY valid JSON with this exact structure:
{
  "subjectLine": "Senior Backend Engineer - Distributed Go microservices & high concurrency",
  "emailBody": "Hi ${contact.fullName.split(" ")[0]},\\n\\nI noticed ${companyName} is expanding its core infrastructure team for the ${targetRole} role. At my previous role, I architected distributed services processing over 2M daily events with 99.99% uptime, which directly aligns with your focus on system scalability.\\n\\nGiven your role directing engineering priorities, I would value a brief 10-minute conversation to share how my background in distributed systems can accelerate your team's upcoming roadmap.\\n\\nBest regards,\\n${candidateName}",
  "linkedInConnectionNote": "Hi ${contact.fullName.split(" ")[0]}, I saw you lead engineering at ${companyName}. As a ${candidateHeadline} with a background in scalable systems, I'd value connecting and following your team's work.",
  "linkedInDirectMessage": "Hi ${contact.fullName.split(" ")[0]}, I saw your team is hiring for ${targetRole} at ${companyName}. Having built high-scale backend services at my prior roles, I'd value a brief chat to see how my experience aligns with your current priorities. Thanks!",
  "followUpEmail": "Hi ${contact.fullName.split(" ")[0]},\\n\\nFollowing up briefly on my previous note regarding the ${targetRole} position at ${companyName}. I remain very enthusiastic about your team's mission and would welcome the chance to connect if your schedule allows.\\n\\nThanks again,\\n${candidateName}",
  "keyTalkingPoints": [
    "Experience scaling distributed services with high availability",
    "Direct alignment with target tech stack and cloud infrastructure",
    "Track record of improving deployment frequency and system resilience"
  ]
}`;

  try {
    const raw = await callAIJson({
      prompt,
      systemPrompt: `${systemPrompt} ${PROSE_ANTI_SLOP_DIRECTIVE}`,
    });
    const parsed = OutreachMessageSetSchema.safeParse(raw);
    if (parsed.success) {
      const data = parsed.data;
      return {
        subjectLine: stripDashesAndHyphens(
          data.subjectLine || `${targetRole} Application`,
        ),
        emailBody: stripObviousAiFiller(stripDashesAndHyphens(data.emailBody)),
        linkedInConnectionNote: stripObviousAiFiller(
          stripDashesAndHyphens(data.linkedInConnectionNote || ""),
        ).slice(0, 298),
        linkedInDirectMessage: stripObviousAiFiller(
          stripDashesAndHyphens(data.linkedInDirectMessage || ""),
        ).slice(0, 595),
        followUpEmail: stripObviousAiFiller(
          stripDashesAndHyphens(data.followUpEmail),
        ),
        keyTalkingPoints: (data.keyTalkingPoints || []).map(
          stripDashesAndHyphens,
        ),
      };
    }
  } catch (err) {
    console.warn("generateContextAwareOutreach AI call failed, using fallback:", err);
  }

  // Robust Heuristic Fallback
  const firstName = contact.fullName.split(" ")[0] || contact.fullName;
  const topBullet =
    visibleResume.experience[0]?.highlights[0] ||
    `solid experience delivering measurable outcomes as a ${candidateHeadline}`;

  return {
    subjectLine: stripDashesAndHyphens(
      `${targetRole}, ${candidateHeadline} Application`,
    ),
    emailBody: stripDashesAndHyphens(`Hi ${firstName},

I noticed ${companyName} is actively seeking a ${targetRole}. In my recent work as a ${candidateHeadline}, I ${topBullet.toLowerCase().replace(/^[•-]\s*/, "")}.

Given your role as ${contact.currentTitle}, I would welcome the opportunity to discuss how my practical background and technical focus can support your team's immediate milestones.

Best regards,
${candidateName}`),
    linkedInConnectionNote: stripDashesAndHyphens(
      `Hi ${firstName}, I saw your role as ${contact.currentTitle} at ${companyName}. As a ${candidateHeadline}, I'd value connecting and following your team's growth.`,
    ).slice(0, 298),
    linkedInDirectMessage: stripDashesAndHyphens(
      `Hi ${firstName}, I recently applied for the ${targetRole} role at ${companyName}. With my experience as a ${candidateHeadline}, I'd love to share how my background aligns with your team's goals. Would you be open to a brief chat?`,
    ).slice(0, 595),
    followUpEmail: stripDashesAndHyphens(`Hi ${firstName},

Following up briefly on my previous message regarding the ${targetRole} opportunity at ${companyName}. I remain very interested in the work your team is doing and would welcome a brief conversation if your schedule permits.

Best regards,
${candidateName}`),
    keyTalkingPoints: [
      stripDashesAndHyphens(
        `Practical experience aligned with ${targetRole} core requirements`,
      ),
      "Proven track record delivering reliable, business critical projects",
      "Quick onboarding and direct cross team collaboration",
    ],
  };
}

export async function generateCoverLetter({
  resume,
  jobDescription,
  tone,
}: CoverLetterRequest): Promise<{ content: string }> {
  const visibleResume = stripHiddenResumeData(resume);
  const candidateName = visibleResume.basics.fullName || "Candidate";
  const candidateHeadline = visibleResume.basics.headline || "Professional";
  const cleanJd = (jobDescription || "").trim().slice(0, 6000);

  const toneGuide: Record<CoverLetterRequest["tone"], string> = {
    executive:
      "Strategic, confident, and leadership oriented, highlighting business outcomes, ownership, and measurable impact.",
    concise:
      "Crisp, direct, and energetic, keeping the entire letter tight (around 180 to 230 words) with zero filler.",
    technical:
      "Grounded in concrete engineering/domain execution, architecture decisions, scale, and measurable reliability or delivery gains.",
  };

  const experienceContext = visibleResume.experience
    .slice(0, 4)
    .map(e => ({
      company: e.company,
      position: e.position,
      dates: [e.startDate, e.endDate].filter(Boolean).join(" to "),
      highlights: e.highlights.slice(0, 4),
    }));

  const skillsContext = visibleResume.skills
    .flatMap(s => s.items)
    .slice(0, 18);

  const systemPrompt = `You are an expert career writer crafting a tailored, authentic cover letter.
MANDATORY RULES:
1. STRICT ZERO FABRICATION: Base every achievement, metric, company, and skill strictly on the candidate's provided resume. Never invent numbers, employers, or tools.
2. TONE (${tone.toUpperCase()}): ${toneGuide[tone]}
3. STRUCTURE: Write a complete, ready to send cover letter with clean paragraph breaks separated by double newlines (\\n\\n):
   - Salutation (use the hiring manager's name or company/team from the job description if present, otherwise "Dear Hiring Team,")
   - Opening paragraph hooking the reader with the candidate's relevant background
   - 1 to 2 body paragraphs connecting concrete achievements from the resume to the role
   - Brief closing paragraph + polite sign off with the candidate's name (${candidateName})
4. ${PROSE_ANTI_SLOP_DIRECTIVE}
Return ONLY valid JSON: { "content": "..." }`;

  const prompt = `CANDIDATE RESUME:
Name: ${candidateName}
Headline: ${candidateHeadline}
Summary: ${resume.basics.summary}
Experience: ${JSON.stringify(experienceContext, null, 2)}
Skills: ${skillsContext.join(", ")}

${
  cleanJd
    ? `TARGET JOB DESCRIPTION:\n${cleanJd}`
    : "TARGET JOB DESCRIPTION: None provided. Write a versatile, compelling cover letter tailored to the candidate's headline and strongest experience."
}

Return ONLY valid JSON: { "content": "..." }`;

  const raw = await callAIJson({ prompt, systemPrompt });
  const rawContent = typeof raw?.content === "string" ? raw.content : "";
  const cleaned = rawContent
    .split(/\n{2,}/)
    .map(p => stripObviousAiFiller(stripDashesAndHyphens(p)))
    .filter(Boolean)
    .join("\n\n");

  if (!cleaned) {
    throw new Error("Could not generate cover letter content. Please retry.");
  }

  return { content: cleaned };
}

function formatTitleCaseName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

const EMAIL_HOOK_ANGLES = [
  {
    name: "Trust and Compliance Fact",
    instruction:
      "Open with a sharp risk, quality, compliance, or trust point relevant to the role or industry, then show the safeguards and discipline you bring to the application.",
  },
  {
    name: "Industry Reality Fact",
    instruction:
      "Open with a concise industry fact drawn from the job description's domain about what teams need to get right as they grow, then pitch your relevant track record and candidacy.",
  },
  {
    name: "Domain Principle",
    instruction:
      "Open with a practical truth in the candidate's field (for example, speed only helps when quality and accuracy hold up), then show how you deliver that result.",
  },
  {
    name: "Bold Value Pitch",
    instruction:
      "Open by pitching your single strongest measurable win and the immediate value you bring to the open role, making a clear case for why your background stands out.",
  },
  {
    name: "Bottleneck and Fix Story",
    instruction:
      "Open by spotlighting a real operational, client, or technical bottleneck you solved in a previous role, explain the outcome in plain language, and connect it to the open position.",
  },
  {
    name: "Direct Role Pitch",
    instruction:
      "Open directly with your candidacy for the role and a concise summary of the outcomes you have driven across quality, speed, cost, or growth.",
  },
];

export async function generateApplicationEmail({
  resume,
  coverLetterContent,
  jobDescription,
  variation,
  previousBody,
}: ApplicationEmailRequest): Promise<ApplicationEmailResponse> {
  const visibleResume = stripHiddenResumeData(resume);
  const rawCandidateName = visibleResume.basics.fullName || "Candidate";
  const candidateName = formatTitleCaseName(rawCandidateName);
  const candidateHeadline =
    visibleResume.basics.headline ||
    visibleResume.experience[0]?.position ||
    "Professional";
  const candidateLocation = visibleResume.basics.location?.trim() || "";
  const portfolioUrl = visibleResume.basics.website?.trim() || "";
  const websiteLabel = visibleResume.basics.websiteLabel?.trim() || "";
  const websiteCallout = !portfolioUrl
    ? ""
    : /linkedin\.com/i.test(portfolioUrl)
      ? `You can view my LinkedIn profile here: ${portfolioUrl}`
      : websiteLabel && !/^https?:\/\//i.test(websiteLabel)
        ? `You can view my ${websiteLabel.toLowerCase()} here: ${portfolioUrl}`
        : `You can review my work here: ${portfolioUrl}`;
  const hasCoverLetter = Boolean(coverLetterContent && coverLetterContent.trim());
  const cleanJd = (jobDescription || "").trim().slice(0, 4000);
  const angleIndex =
    typeof variation === "number"
      ? Math.abs(variation) % EMAIL_HOOK_ANGLES.length
      : Math.floor(Math.random() * EMAIL_HOOK_ANGLES.length);
  const chosenAngle = EMAIL_HOOK_ANGLES[angleIndex];
  const experienceContext = visibleResume.experience
    .slice(0, 3)
    .map(e => ({
      company: e.company,
      position: e.position,
      highlights: e.highlights.slice(0, 4),
    }));
  const skillsContext = visibleResume.skills
    .flatMap(s => s.items)
    .slice(0, 18);
  const customSectionsContext = (visibleResume.customSections || [])
    .filter(sec => sec.items.length > 0)
    .slice(0, 4)
    .map(sec => ({
      title: sec.title,
      items: sec.items.slice(0, 6),
    }));

  const systemPrompt = `You are an experienced recruiter and career copywriter writing a persuasive, clear job application email for a ${candidateHeadline} candidate who wants to stand out.

Task: Using the provided resume${hasCoverLetter ? ", cover letter," : ""} and job description, write 1 strong subject line and a sharp, compelling job application email body separated by clean blank lines (\\n\\n).

ANGLE FOR THIS DRAFT (${chosenAngle.name}):
${chosenAngle.instruction}

NON NEGOTIABLE RULES:
1. OBEY JOB DESCRIPTION APPLICATION RULES & QUESTIONS (HIGHEST PRIORITY):
   - Carefully scan the job description for any explicit application instructions, questions, or formatting rules (e.g. "To apply:", "Include...", "Explain the problem it solved, what you personally coded and what you would improve", subject line format, availability, or salary expectation).
   - Follow every applicable instruction in the email body (and subject line if a format is requested) using ONLY factual details from the candidate's resume, custom sections/projects, and cover letter.
   - If the job description specifies an application email address, return it in "suggestedRecipient" (otherwise "").
2. INSUFFICIENT INFORMATION GUARDRAIL (NO FABRICATION):
   - If the job description asks for specific information or answers that CANNOT be truthfully or completely derived from the candidate's resume or cover letter (for example: "what you would improve" on a project, expected salary, start availability, or a project when none is listed), NEVER invent or guess an answer.
   - Answer only the parts that ARE supported by the resume, insert a clear placeholder in the email body where the candidate's own input is needed (e.g. "[Add 1 to 2 sentences on what you would improve]"), and list each missing requirement as a concise, actionable prompt in "missingInfo".
   - If all job description instructions can be fully answered from the resume (or no special instructions exist), return "missingInfo": [].
3. SUBJECT LINE: Unless the job description mandates a specific subject format, base it directly on the candidate's Professional Headline ("${candidateHeadline}"), pairing it with the target role or company.
4. GREETING: Start on its own line with "Dear [Company Name] Hiring Team," (if a company name is in the job description) or "Dear Hiring Team,".
5. SELL YOURSELF WITH CLARITY (NOT PRESUMPTUOUS): Hook the reader immediately with a sharp domain, industry, or risk fact or a direct value pitch, then connect it directly to the open role (using the role from the job description, or "${candidateHeadline}" if no JD is provided) and the concrete value you bring. Make your candidacy clear in the first paragraph. NEVER make presumptuous claims like "I built the exact X required to power your Y" or pretend you already own their internal systems.
6. PERSUASIVE HUMAN VOICE (ZERO AI SLOP OR JD PARROTING): Write like a confident, articulate ${candidateHeadline} pitching why they are worth interviewing. Use crisp sentences and active verbs ("built", "led", "cut", "managed", "improved"). NEVER use stiff AI filler ("utilizing", "robust", "leveraging", "exact ... required to power", or long "By ... utilizing ..." clauses). NEVER copy niche internal phrases from the job description verbatim; translate the need into plain, clear business or domain terms.
7. HIGH IMPACT PROOF & INSTANT CONTEXT: Highlight 1 to 2 concrete achievements or projects from the resume that prove your value for what the team needs${candidateLocation ? ` (mentioning ${candidateLocation} only if helpful)` : ""}. NEVER drop bare, unfamiliar employer or project names without context (for example, avoid "At [Company Name]..." or "on [Project Name]..." without explaining what it is, because the reader has not opened the CV yet). Always give fast context such as "in my previous role at [Company Name]", "at my last company", or "on a recent project".
8. BREVITY: Keep the body tight (around 100 to 140 words for standard applications, or up to 220 words when needed to thoroughly answer explicit job description questions). No skill dumps, no fluff.
9. ATTACHMENTS & CTA: State clearly that the CV${hasCoverLetter ? " and cover letter are" : " is"} attached${websiteCallout ? `, include: ${websiteCallout}` : ""}, and close with one confident sentence inviting a conversation.
10. SIGN OFF (do NOT include the candidate's email address, and ALWAYS format the full name in Title Case exactly as shown):
Best regards,
${candidateName}
${previousBody ? `\n11. TOTALLY DIFFERENT REGENERATION (MANDATORY): The user clicked Regenerate because they want a COMPLETELY DIFFERENT email. You MUST use the ${chosenAngle.name} angle and write a fresh draft with a totally different opening sentence, different paragraph structure, different featured achievement or skill focus, and different closing sentence. Do NOT reuse phrasing or structure from this previous draft:\n"""\n${previousBody.slice(0, 1500)}\n"""` : ""}

STRICT CONSTRAINTS:
- ${PROSE_ANTI_SLOP_DIRECTIVE}
- No bullet points and no exclamation points in the email body. Use clean blank lines (\\n\\n) between every section.
- Do not invent or hallucinate any skills, employers, metrics, or links not in the resume.

Return ONLY valid JSON: { "subject": "...", "body": "...", "missingInfo": [], "suggestedRecipient": "" }`;

  const prompt = `CANDIDATE RESUME:
Name: ${candidateName}
Headline: ${candidateHeadline}
Location: ${candidateLocation || "Not specified"}
Portfolio / Website: ${portfolioUrl || "None"}
Experience: ${JSON.stringify(experienceContext, null, 2)}
Skills: ${skillsContext.join(", ")}
${customSectionsContext.length > 0 ? `Additional Sections / Projects: ${JSON.stringify(customSectionsContext, null, 2)}` : ""}
Has Cover Letter Attached: ${hasCoverLetter ? "Yes" : "No"}
${hasCoverLetter ? `Cover Letter Excerpt:\n${coverLetterContent!.trim().slice(0, 1200)}` : ""}
${cleanJd ? `JOB DESCRIPTION:\n${cleanJd}` : "JOB DESCRIPTION: Not provided."}

Return ONLY valid JSON: { "subject": "...", "body": "...", "missingInfo": [], "suggestedRecipient": "" }`;

  const raw = await callAIJson({
    prompt,
    systemPrompt,
    temperature: previousBody ? 1.05 : 0.9,
  });
  const rawSubject = typeof raw?.subject === "string" ? raw.subject : "";
  const subject =
    stripDashesAndHyphens(rawSubject) ||
    stripDashesAndHyphens(`${candidateHeadline} application, ${candidateName}`);

  const rawBody = typeof raw?.body === "string" ? raw.body : "";
  let body = rawBody
    ? rawBody
        .split(/\n{2,}/)
        .map(block =>
          block
            .split("\n")
            .map(line => stripObviousAiFiller(stripDashesAndHyphens(line)))
            .filter(Boolean)
            .join("\n"),
        )
        .filter(Boolean)
        .join("\n\n")
    : stripDashesAndHyphens(
        `Dear Hiring Team,\n\nI am applying with my background as ${candidateHeadline}, where my recent work aligns closely with what your team needs. Please find my resume${hasCoverLetter ? " and cover letter" : ""} attached for your review.\n\nI would welcome a brief conversation this week to discuss how my experience fits your team${portfolioUrl ? `, and you can review my work at ${portfolioUrl}` : ""}.`,
      ) + `\n\nBest regards,\n${candidateName}`;

  if (!/^(dear|hi|hello)\b/i.test(body)) {
    body = `Dear Hiring Team,\n\n${body}`;
  }

  // Ensure the email always ends with a clean sign-off and Title Case candidate name.
  const bodyBlocks = body.split(/\n{2,}/);
  const lastBlock = bodyBlocks[bodyBlocks.length - 1]?.trim() || "";
  const rawNameLower = rawCandidateName.trim().toLowerCase();
  const hasClosingPhrase =
    /\b(best regards|kind regards|warm regards|regards|sincerely|thanks|thank you|best)\b/i.test(
      lastBlock,
    );
  const endsWithCandidateName =
    lastBlock.toLowerCase() === rawNameLower ||
    lastBlock.toLowerCase().endsWith(rawNameLower);

  if (endsWithCandidateName) {
    const lines = lastBlock.split("\n");
    const lastLine = lines[lines.length - 1]?.trim();
    if (lastLine && lastLine.toLowerCase() === rawNameLower) {
      lines[lines.length - 1] = candidateName;
      bodyBlocks[bodyBlocks.length - 1] = lines.join("\n");
      body = bodyBlocks.join("\n\n");
    }
  } else if (hasClosingPhrase) {
    body = `${body}\n${candidateName}`;
  } else {
    body = `${body}\n\nBest regards,\n${candidateName}`;
  }

  const missingInfo = Array.isArray(raw?.missingInfo)
    ? raw.missingInfo
        .map((item: unknown) => stripDashesAndHyphens(String(item || "").trim()))
        .filter(Boolean)
    : [];

  const rawRecipient =
    typeof raw?.suggestedRecipient === "string"
      ? raw.suggestedRecipient.trim()
      : "";
  const suggestedRecipient = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawRecipient)
    ? rawRecipient
    : undefined;

  return { subject, body, missingInfo, suggestedRecipient };
}

export async function checkResumeJobFit({
  resume,
  jobDescription,
}: {
  resume: ResumeData;
  jobDescription: string;
}): Promise<JobFitCheckResult> {
  const visibleResume = stripHiddenResumeData(resume);
  const experienceSummary = visibleResume.experience.map(e => ({
    position: e.position,
    company: e.company,
    startDate: e.startDate,
    endDate: e.endDate,
    highlights: e.highlights,
  }));
  const skills = visibleResume.skills.map(s => ({
    category: s.category,
    items: s.items,
  }));
  const education = visibleResume.education.map(ed => ({
    institution: ed.institution,
    degree: ed.degree,
    endDate: ed.endDate,
  }));
  const customSections = (visibleResume.customSections || []).map(cs => ({
    title: cs.title,
    items: cs.items,
  }));

  const systemPrompt = `You are an honest, calibrated senior recruiter evaluating whether a candidate's current resume is a realistic fit for a target job description in their field.
SCORING GUIDE:
- 0 to 29: Different profession, core discipline, or unrelated domain (e.g. Operations Director applying for a Java/Spring Boot Developer role).
- 30 to 49: Adjacent domain with major missing core skills.
- 50 to 74: Same core engineering/functional domain with strong transferable stack and most requirements met, even if a specific framework or exact per-tool year count differs (e.g. TypeScript/React instead of Angular, or shorter tenure in Java/Spring Boot while having 4+ years of overall SWE, SQL, and APIs).
- 75 to 100: Strong direct match across domain, seniority, and primary stack.

Be honest and calibrated, and DO NOT nitpick:
- Evaluate real domain, seniority, and core skill alignment (recognize equivalent tools and synonyms such as React vs React.js, PostgreSQL vs SQL, Node vs Node.js, and transferable experience).
- Ignore optional "nice to have" items, minor wording differences, and formatting preferences.
- Only list "keyGaps" for genuinely substantive missing core requirements, never trivial nitpicks.
- Do NOT inflate scores for completely unrelated domains.
${HUMANIZED_NO_DASH_DIRECTIVE}
Return ONLY valid JSON:
{
  "fitScore": 0,
  "summary": "1 to 2 clear sentences explaining the fit assessment.",
  "keyGaps": ["Gap 1", "Gap 2"]
}`;

  const prompt = `CANDIDATE RESUME:
Headline: ${resume.basics.headline}
Summary: ${resume.basics.summary}
Experience: ${JSON.stringify(experienceSummary)}
Skills: ${JSON.stringify(skills)}
Education: ${JSON.stringify(education)}
Additional Sections: ${JSON.stringify(customSections)}

JOB DESCRIPTION:
${jobDescription.slice(0, 5000)}

Return ONLY valid JSON: { "fitScore": number, "summary": string, "keyGaps": string[] }`;

  const raw = await callAIJson({ prompt, systemPrompt });
  const rawScore = Number(raw?.fitScore);
  const fitScore = Number.isFinite(rawScore)
    ? Math.min(100, Math.max(0, Math.round(rawScore)))
    : 50;

  const summary = stripDashesAndHyphens(
    typeof raw?.summary === "string" && raw.summary.trim()
      ? raw.summary
      : fitScore < JOB_FIT_MIN_THRESHOLD
        ? "Your current resume does not closely match the core requirements for this role."
        : "Your current resume shares relevant overlap with this role.",
  );

  const keyGaps = Array.isArray(raw?.keyGaps)
    ? raw.keyGaps
        .map((g: unknown) => stripDashesAndHyphens(String(g || "")))
        .filter(Boolean)
        .slice(0, 4)
    : [];

  return {
    fitScore,
    isGoodFit: fitScore >= JOB_FIT_MIN_THRESHOLD,
    summary,
    keyGaps,
  };
}

/**
 * Extracts verbatim job description text from PDF, DOCX/DOC, plain text, or image files.
 * Uses local parsing first and falls back to multimodal AI vision for images or scanned PDFs.
 */
export async function extractJobDescriptionText({
  bytes,
  isPdf,
  isImage,
  imageMime,
  isDocx,
  textSnippet,
}: {
  bytes?: Buffer;
  isPdf?: boolean;
  isImage?: boolean;
  imageMime?: string;
  isDocx?: boolean;
  textSnippet?: string;
}): Promise<string> {
  let extracted = (textSnippet || "").trim();

  if (isPdf && bytes) {
    try {
      extracted = (await extractTextFromPdf(bytes)).trim();
    } catch {}
    if (extracted.length >= 40) {
      return extracted.slice(0, 20000);
    }
    const raw = await callAIJson({
      prompt:
        'Transcribe all text from this job description document verbatim, preserving job title, company, requirements, application instructions, email addresses, and links. Return ONLY valid JSON: { "text": "..." }',
      systemPrompt:
        'You are a high-precision OCR and document transcription engine. Return ONLY valid JSON: { "text": "..." }',
      pdfBytes: bytes,
    });
    const aiText = typeof raw?.text === "string" ? raw.text.trim() : "";
    if (aiText.length >= 20) return aiText.slice(0, 20000);
  }

  if (isDocx && bytes) {
    try {
      extracted = extractTextFromDocx(bytes).trim();
    } catch {}
    if (extracted.length >= 20) {
      return extracted.slice(0, 20000);
    }
  }

  if (isImage && bytes) {
    const raw = await callAIJson({
      prompt:
        'Transcribe all text from this job description image verbatim, preserving job title, company, requirements, application instructions, email addresses, and links. Return ONLY valid JSON: { "text": "..." }',
      systemPrompt:
        'You are a high-precision OCR and document transcription engine. Return ONLY valid JSON: { "text": "..." }',
      fileData: {
        mimeType: imageMime || "image/png",
        bytes,
      },
    });
    const aiText = typeof raw?.text === "string" ? raw.text.trim() : "";
    if (aiText.length >= 20) return aiText.slice(0, 20000);
  }

  if (extracted.length >= 20) {
    return extracted.slice(0, 20000);
  }

  throw new Error(
    "Could not extract readable job description text from this file. Please try another file or paste the text directly.",
  );
}
