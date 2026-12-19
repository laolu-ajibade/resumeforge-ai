import zlib from "zlib";
import {
  ResumeData,
  TemplateId,
  ImportedLayoutSpec,
  ImportedLayoutType,
  ImportedLayoutSection,
  sanitizeHighlights,
  sanitizeSkillCategories,
} from "../../types";
import { callAIJson } from "./client";
import { buildParseResumePrompt } from "../prompts/parse";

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

          if (pageIndex === 0 && maxY >= pageHeight * 0.65) {
            isHeader = true;
          }

          const overlapping = textItems
            .filter(
              (item: {
                str?: string;
                x: number;
                y: number;
                width: number;
                height: number;
              }) => {
                if (!item.str || !item.str.trim()) return false;
                const ix1 = item.x;
                const ix2 = item.x + (item.width || 0);
                const iy1 = item.y;
                const iy2 = item.y + (item.height || 10);
                return ix2 >= minX && ix1 <= maxX && iy2 >= minY && iy1 <= maxY;
              },
            )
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

      return withLinks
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
    }
  } catch (err) {
    console.warn("DOCX extraction warning:", err);
  }
  return "";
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

  const prompt = buildParseResumePrompt(textContent);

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
    temperature: 0,
  });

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
    importedLayout.sectionOrder?.[0]?.toLowerCase() === "skills" ||
    importedLayout.sectionOrder?.[1]?.toLowerCase() === "skills";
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

  return {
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
