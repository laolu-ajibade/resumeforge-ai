export {
  createSafeAiErrorResponse,
  extractJSON,
  stripObviousAiFiller,
  stripDashesAndHyphens,
  stripHiddenResumeData,
  getGeminiKeys,
  callAIJson,
} from "./ai/client";

export {
  type ExtractedDocumentLink,
  extractPdfLinksWithLabels,
  extractTextFromPdf,
  extractTextFromDocx,
  parseResumeDocument,
  extractJobDescriptionText,
} from "./ai/document";

export {
  generateResumeUpdate,
  reviewResumeDocument,
  PersonaReviewSchema,
  reviewPersonaBullet,
  SkillTranslationSchema,
  translateInformalSkill,
  transcribeAudio,
} from "./ai/review";

export {
  JobTailorSchema,
  tailorResumeToJobDescription,
  resolveDomainAndEmailPattern,
  HiringPersonaMatrixSchema,
  generateHiringPersonaMatrix,
  OutreachMessageSetSchema,
  generateContextAwareOutreach,
  generateCoverLetter,
  generateApplicationEmail,
  checkResumeJobFit,
} from "./ai/tailor";
