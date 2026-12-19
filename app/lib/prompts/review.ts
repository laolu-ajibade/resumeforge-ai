import { ResumeData, ReviewPersona } from "../../types";

export function buildChatUpdatePrompt(data: ResumeData, message: string): string {
  return `Current Resume JSON:
${JSON.stringify(data).slice(0, 10000)}

User instruction:
${message}

Update the resume JSON strictly according to the instruction. Return ONLY valid JSON adhering to the exact same schema. Preserve existing IDs and structure unless asked to modify or add items.
CRITICAL: NEVER modify, invent, or remove any experience "startDate"/"endDate" or education "endDate" values. Dates are strictly read-only for AI updates.
When modifying skills: NEVER repeat a skill across different skill categories, NEVER create an "Other" or "Other Skills" catch-all category, NEVER add unnecessary or filler keywords, and ensure every skill is placed only in a relevant category.`;
}

export function buildReviewPrompt({
  visibleData,
  candidateHeadline,
  currentDateLabel,
  currentYear,
  experienceDepthGuidance,
}: {
  visibleData: ResumeData;
  candidateHeadline: string;
  currentDateLabel: string;
  currentYear: number;
  experienceDepthGuidance: string;
}): string {
  return `You are a discerning senior hiring manager and executive recruiter at a top tier company in the candidate's industry, as well as an ATS compliance specialist.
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
}

export function buildPersonaReviewPrompt(bullet: string, persona: ReviewPersona): string {
  const isRoast = persona === "roast";
  return `Analyze this resume bullet point in ${isRoast ? "ROAST (Tough Love)" : "BOAST (Hype Machine)"} style:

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
}

export function buildTranslateSkillPrompt(text: string): string {
  return `You are an elite executive career strategist and talent recruiter.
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
}
