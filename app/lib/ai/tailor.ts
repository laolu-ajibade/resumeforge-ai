import { z } from "zod";
import {
  JobTailorRequest,
  JobTailorResult,
  InterviewQuestion,
  HiringPersonaMatrixRequest,
  HiringPersonaMatrixResponse,
  OutreachMessageSet,
  OutreachGenerateRequest,
  CoverLetterRequest,
  ApplicationEmailRequest,
  ApplicationEmailResponse,
  JobFitCheckResult,
  JOB_FIT_MIN_THRESHOLD,
} from "../../types";
import {
  callAIJson,
  stripDashesAndHyphens,
  stripHiddenResumeData,
  stripObviousAiFiller,
} from "./client";
import {
  buildApplicationEmailPrompts,
  buildCoverLetterPrompts,
  buildFitCheckPrompts,
  buildHiringPersonaPrompts,
  buildOutreachPrompts,
  buildTailorPrompt,
  buildTailorSystemPrompt,
} from "../prompts/tailor";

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

  const systemPrompt = buildTailorSystemPrompt({ targetCompany, fitScore });
  const prompt = buildTailorPrompt({
    currentRole,
    targetCompany,
    jobDescription,
    condensedResume,
  });

  const raw = await callAIJson({ prompt, systemPrompt });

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
      tailoredHeadline: stripDashesAndHyphens(res.tailoredHeadline || ""),
      upToParReasoning: stripDashesAndHyphens(res.upToParReasoning || ""),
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
      likelyInterviewQuestions: (res.likelyInterviewQuestions || []).map(q => ({
        ...q,
        question: stripDashesAndHyphens(q.question),
        whatTheyAreLookingFor: stripDashesAndHyphens(q.whatTheyAreLookingFor),
      })),
    };
  };

  const parsed = JobTailorSchema.safeParse(raw);
  if (parsed.success) {
    const data = parsed.data;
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

export function resolveDomainAndEmailPattern(companyName: string): {
  domain: string;
  emailPattern: string;
  exampleEmails: string[];
} {
  const cleaned = companyName
    .toLowerCase()
    .replace(
      /\b(inc|corp|corporation|llc|ltd|limited|technologies|tech|group|co|plc|holdings|services)\b/gi,
      "",
    )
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
  const { systemPrompt, prompt } = buildHiringPersonaPrompts({
    companyName,
    targetRole,
    jobDescription,
    department,
    companySize,
    domain,
    emailPattern,
  });

  try {
    const raw = await callAIJson({ prompt, systemPrompt });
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
          recommendedPriority: p.recommendedPriority ?? idx + 1,
          whyRelevant: stripDashesAndHyphens(p.whyRelevant),
          suggestedTitles: p.suggestedTitles.map(stripDashesAndHyphens),
          googleXrayQuery: p.googleXrayQuery,
          linkedInSearchUrl: p.linkedInSearchUrl,
          outreachStrategy: stripDashesAndHyphens(p.outreachStrategy),
        })),
      };
    }
  } catch (err) {
    console.warn(
      "generateHiringPersonaMatrix AI call failed, using heuristic fallback:",
      err,
    );
  }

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
        linkedInSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${companyName} "${hmTitle}"`)}`,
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
        linkedInSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(companyName + ' "Talent Acquisition"')}`,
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
        linkedInSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${companyName} "${directorTitle}"`)}`,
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
  const topExperiences = visibleResume.experience.slice(0, 3).map(e => ({
    company: e.company,
    position: e.position,
    highlights: e.highlights.slice(0, 3),
  }));
  const topSkills = visibleResume.skills.flatMap(s => s.items).slice(0, 10);

  const { systemPrompt, prompt } = buildOutreachPrompts({
    candidateName,
    candidateHeadline,
    topSkills,
    topExperiences,
    companyName,
    targetRole,
    jobDescription,
    contact,
  });

  try {
    const raw = await callAIJson({ prompt, systemPrompt });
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
    console.warn(
      "generateContextAwareOutreach AI call failed, using fallback:",
      err,
    );
  }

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

  const experienceContext = visibleResume.experience.slice(0, 4).map(e => ({
    company: e.company,
    position: e.position,
    dates: [e.startDate, e.endDate].filter(Boolean).join(" to "),
    highlights: e.highlights.slice(0, 4),
  }));

  const skillsContext = visibleResume.skills
    .flatMap(s => s.items)
    .slice(0, 18);

  const { systemPrompt, prompt } = buildCoverLetterPrompts({
    candidateName,
    candidateHeadline,
    summary: resume.basics.summary,
    experienceContext,
    skillsContext,
    cleanJd,
    tone,
  });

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
  const experienceContext = visibleResume.experience.slice(0, 3).map(e => ({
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

  const { systemPrompt, prompt } = buildApplicationEmailPrompts({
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
  });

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
  resume: JobTailorRequest["resume"];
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

  const { systemPrompt, prompt } = buildFitCheckPrompts({
    resume,
    experienceSummary,
    skills,
    education,
    customSections,
    jobDescription,
  });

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
