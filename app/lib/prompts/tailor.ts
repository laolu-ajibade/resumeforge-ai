import {
  CoverLetterRequest,
  HiringPersonaMatrixRequest,
  OutreachGenerateRequest,
  ResumeData,
} from "../../types";
import {
  HUMANIZED_NO_DASH_DIRECTIVE,
  PROSE_ANTI_SLOP_DIRECTIVE,
} from "./directives";

export function buildTailorSystemPrompt({
  targetCompany,
  fitScore,
}: {
  targetCompany: string;
  fitScore?: number;
}): string {
  return `You are an elite executive recruiter, talent strategist, and Applicant Tracking System (ATS) optimization specialist.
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

Return ONLY valid JSON strictly matching the schema. ${HUMANIZED_NO_DASH_DIRECTIVE}`;
}

export function buildTailorPrompt({
  currentRole,
  targetCompany,
  jobDescription,
  condensedResume,
}: {
  currentRole: string;
  targetCompany: string;
  jobDescription: string;
  condensedResume: unknown;
}): string {
  return `TARGET ROLE: ${currentRole}${targetCompany}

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
}

export function buildHiringPersonaPrompts({
  companyName,
  targetRole,
  jobDescription,
  department,
  companySize,
  domain,
  emailPattern,
}: HiringPersonaMatrixRequest & { domain: string; emailPattern: string }): {
  systemPrompt: string;
  prompt: string;
} {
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

Return ONLY valid JSON matching the schema. ${HUMANIZED_NO_DASH_DIRECTIVE}`;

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

  return { systemPrompt, prompt };
}

export function buildOutreachPrompts({
  candidateName,
  candidateHeadline,
  topSkills,
  topExperiences,
  companyName,
  targetRole,
  jobDescription,
  contact,
}: {
  candidateName: string;
  candidateHeadline: string;
  topSkills: string[];
  topExperiences: unknown;
  companyName: string;
  targetRole: string;
  jobDescription: string;
  contact: OutreachGenerateRequest["contact"];
}): { systemPrompt: string; prompt: string } {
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

Return ONLY valid JSON matching the schema. ${PROSE_ANTI_SLOP_DIRECTIVE}`;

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

  return { systemPrompt, prompt };
}

export function buildCoverLetterPrompts({
  candidateName,
  candidateHeadline,
  summary,
  experienceContext,
  skillsContext,
  cleanJd,
  tone,
}: {
  candidateName: string;
  candidateHeadline: string;
  summary: string;
  experienceContext: unknown;
  skillsContext: string[];
  cleanJd: string;
  tone: CoverLetterRequest["tone"];
}): { systemPrompt: string; prompt: string } {
  const toneGuide: Record<CoverLetterRequest["tone"], string> = {
    executive:
      "Strategic, confident, and leadership oriented, highlighting business outcomes, ownership, and measurable impact.",
    concise:
      "Crisp, direct, and energetic, keeping the entire letter tight (around 180 to 230 words) with zero filler.",
    technical:
      "Grounded in concrete engineering/domain execution, architecture decisions, scale, and measurable reliability or delivery gains.",
  };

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
Summary: ${summary}
Experience: ${JSON.stringify(experienceContext, null, 2)}
Skills: ${skillsContext.join(", ")}

${
  cleanJd
    ? `TARGET JOB DESCRIPTION:\n${cleanJd}`
    : "TARGET JOB DESCRIPTION: None provided. Write a versatile, compelling cover letter tailored to the candidate's headline and strongest experience."
}

Return ONLY valid JSON: { "content": "..." }`;

  return { systemPrompt, prompt };
}

export function buildApplicationEmailPrompts({
  candidateName,
  candidateHeadline,
  candidateLocation,
  portfolioUrl,
  websiteCallout,
  hasCoverLetter,
  coverLetterContent,
  cleanJd,
  chosenAngle,
  experienceContext,
  skillsContext,
  customSectionsContext,
  previousBody,
}: {
  candidateName: string;
  candidateHeadline: string;
  candidateLocation: string;
  portfolioUrl: string;
  websiteCallout: string;
  hasCoverLetter: boolean;
  coverLetterContent?: string;
  cleanJd: string;
  chosenAngle: { name: string; instruction: string };
  experienceContext: unknown;
  skillsContext: string[];
  customSectionsContext: unknown[];
  previousBody?: string;
}): { systemPrompt: string; prompt: string } {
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

  return { systemPrompt, prompt };
}

export function buildFitCheckPrompts({
  resume,
  experienceSummary,
  skills,
  education,
  customSections,
  jobDescription,
}: {
  resume: ResumeData;
  experienceSummary: unknown;
  skills: unknown;
  education: unknown;
  customSections: unknown;
  jobDescription: string;
}): { systemPrompt: string; prompt: string } {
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

  return { systemPrompt, prompt };
}
