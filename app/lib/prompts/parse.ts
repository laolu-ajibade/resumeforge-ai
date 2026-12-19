export function buildParseResumePrompt(textContent?: string): string {
  return `You are a high-precision verbatim resume transcription and layout detection engine.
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
}
