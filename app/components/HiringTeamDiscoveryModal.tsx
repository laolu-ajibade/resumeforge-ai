"use client";

import { useState, useEffect, useMemo } from "react";
import { useStore } from "../store";
import {
  HiringPersona,
  HiringPersonaMatrixResponse,
  OutreachContact,
  OutreachMessageSet,
  OutreachStatus,
  EmailProvenance,
  PersonaCategory,
  OUTREACH_STATUS_LABELS,
  EMAIL_PROVENANCE_LABELS,
  PERSONA_CATEGORY_LABELS,
} from "../types";

interface HiringTeamDiscoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCompany?: string;
  initialRole?: string;
  initialJobDescription?: string;
  initialAppId?: string;
}

type TabType = "personas" | "add_contact" | "outreach" | "tracker";

export function HiringTeamDiscoveryModal({
  isOpen,
  onClose,
  initialCompany = "",
  initialRole = "",
  initialJobDescription = "",
  initialAppId,
}: HiringTeamDiscoveryModalProps) {
  const {
    data: candidateResume,
    jobApplications = [],
    outreachContacts = [],
    saveJobApplication,
    addOutreachContact,
    updateOutreachContact,
    deleteOutreachContact,
    updateOutreachStatus,
  } = useStore();

  const safeJobApplications = Array.isArray(jobApplications) ? jobApplications : [];
  const safeOutreachContacts = Array.isArray(outreachContacts) ? outreachContacts : [];

  const [activeTab, setActiveTab] = useState<TabType>("personas");

  // Application Context
  const [selectedAppId, setSelectedAppId] = useState<string>(initialAppId || "");
  const [companyName, setCompanyName] = useState(initialCompany);
  const [targetRole, setTargetRole] = useState(initialRole || candidateResume?.basics?.headline || "");
  const [department, setDepartment] = useState("");
  const [companySize, setCompanySize] = useState<"startup" | "midsize" | "enterprise">("midsize");
  const [jobDescription, setJobDescription] = useState(initialJobDescription);

  // Persona Matrix State
  const [isLoadingPersonas, setIsLoadingPersonas] = useState(false);
  const [personaError, setPersonaError] = useState<string | null>(null);
  const [matrixData, setMatrixData] = useState<HiringPersonaMatrixResponse | null>(null);

  // Add Contact Form State
  const [contactName, setContactName] = useState("");
  const [contactTitle, setContactTitle] = useState("");
  const [contactCategory, setContactCategory] = useState<PersonaCategory>("hiring_manager");
  const [contactLinkedIn, setContactLinkedIn] = useState("");
  const [contactDomain, setContactDomain] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactProvenance, setContactProvenance] = useState<EmailProvenance>("pattern_inferred");
  const [contactNotes, setContactNotes] = useState("");
  const [contactFormError, setContactFormError] = useState<string | null>(null);

  // Outreach Generation State
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const [isGeneratingOutreach, setIsGeneratingOutreach] = useState(false);
  const [outreachError, setOutreachError] = useState<string | null>(null);
  const [outreachChannel, setOutreachChannel] = useState<"email" | "linkedin_note" | "linkedin_dm" | "followup">("email");
  const [generatedMessages, setGeneratedMessages] = useState<OutreachMessageSet | null>(null);
  const [copiedChannel, setCopiedChannel] = useState<string | null>(null);

  // Sync props when opening
  useEffect(() => {
    if (isOpen) {
      if (initialCompany) setCompanyName(initialCompany);
      if (initialRole) setTargetRole(initialRole);
      if (initialJobDescription) setJobDescription(initialJobDescription);
      if (initialAppId) setSelectedAppId(initialAppId);
    }
  }, [isOpen, initialCompany, initialRole, initialJobDescription, initialAppId]);

  // If active application is selected from dropdown, sync company and role
  useEffect(() => {
    if (selectedAppId) {
      const app = safeJobApplications.find((a) => a.id === selectedAppId);
      if (app) {
        setCompanyName(app.companyName);
        setTargetRole(app.targetRole);
        setJobDescription(app.jobDescription);
      }
    }
  }, [selectedAppId, safeJobApplications]);

  // Contacts filtered for current context
  const currentContacts = useMemo(() => {
    if (selectedAppId) {
      return safeOutreachContacts.filter((c) => c.jobApplicationId === selectedAppId);
    }
    if (companyName.trim()) {
      return safeOutreachContacts.filter(
        (c) => c.company.toLowerCase() === companyName.trim().toLowerCase(),
      );
    }
    return safeOutreachContacts;
  }, [safeOutreachContacts, selectedAppId, companyName]);

  // Selected contact for outreach
  const activeContact = useMemo(() => {
    return safeOutreachContacts.find((c) => c.id === selectedContactId) || currentContacts[0] || null;
  }, [safeOutreachContacts, selectedContactId, currentContacts]);

  useEffect(() => {
    if (activeContact && activeContact.savedMessages) {
      setGeneratedMessages(activeContact.savedMessages);
    }
  }, [activeContact]);

  // Auto-resolve domain heuristic when company name changes
  useEffect(() => {
    if (companyName.trim()) {
      const clean = companyName
        .toLowerCase()
        .replace(/\b(inc|corp|corporation|llc|ltd|limited|tech|technologies|group|co|plc)\b/gi, "")
        .replace(/[^a-z0-9]/g, "")
        .trim();
      if (clean && !contactDomain) {
        setContactDomain(`${clean}.com`);
      }
    }
  }, [companyName, contactDomain]);

  if (!isOpen) return null;

  // Ensure Job Application exists before saving contacts
  function ensureJobApplication(): string {
    if (selectedAppId) return selectedAppId;
    const appId = saveJobApplication({
      companyName: companyName.trim() || "Target Company",
      targetRole: targetRole.trim() || "Target Role",
      jobDescription: jobDescription.trim(),
      companyDomain: contactDomain.trim() || undefined,
    });
    setSelectedAppId(appId);
    return appId;
  }

  async function handleGenerateMatrix() {
    if (!companyName.trim()) {
      setPersonaError("Please specify a target company name.");
      return;
    }
    if (!targetRole.trim()) {
      setPersonaError("Please specify a target job title.");
      return;
    }

    setIsLoadingPersonas(true);
    setPersonaError(null);

    try {
      const res = await fetch("/api/outreach/personas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName.trim(),
          targetRole: targetRole.trim(),
          jobDescription: jobDescription.trim() || undefined,
          department: department.trim() || undefined,
          companySize,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate hiring persona matrix.");
      }

      const data: HiringPersonaMatrixResponse = await res.json();
      setMatrixData(data);
      if (data.resolvedDomain) {
        setContactDomain(data.resolvedDomain);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate personas.";
      setPersonaError(msg);
    } finally {
      setIsLoadingPersonas(false);
    }
  }

  function handleStartAddContact(persona: HiringPersona, suggestedTitle?: string) {
    setContactCategory(persona.category);
    setContactTitle(suggestedTitle || persona.suggestedTitles[0] || "");
    setContactName("");
    setContactLinkedIn("");
    setContactEmail("");
    setContactProvenance("pattern_inferred");
    setContactNotes(`Targeting ${persona.categoryLabel}. Strategy: ${persona.outreachStrategy}`);
    setContactFormError(null);
    setActiveTab("add_contact");
  }

  function handleSuggestEmailPattern() {
    if (!contactName.trim() || !contactDomain.trim()) return;
    const parts = contactName.trim().toLowerCase().split(/\s+/);
    const first = parts[0] || "first";
    const last = parts[parts.length - 1] || "last";
    const cleanDomain = contactDomain.trim().replace(/^@/, "");
    setContactEmail(`${first}.${last}@${cleanDomain}`);
    setContactProvenance("pattern_inferred");
  }

  function handleSaveContact() {
    if (!contactName.trim()) {
      setContactFormError("Contact full name is required.");
      return;
    }
    if (!contactTitle.trim()) {
      setContactFormError("Job title is required.");
      return;
    }

    const appId = ensureJobApplication();

    // Duplicate check
    const normalizedLinkedIn = contactLinkedIn.trim().toLowerCase();
    const normalizedEmail = contactEmail.trim().toLowerCase();

    const isDuplicate = outreachContacts.some((c) => {
      if (c.jobApplicationId !== appId) return false;
      if (normalizedLinkedIn && c.linkedInUrl?.toLowerCase() === normalizedLinkedIn) return true;
      if (normalizedEmail && c.email?.toLowerCase() === normalizedEmail) return true;
      return false;
    });

    if (isDuplicate) {
      setContactFormError("A contact with this LinkedIn profile or email address has already been saved for this role.");
      return;
    }

    const newId = addOutreachContact({
      jobApplicationId: appId,
      fullName: contactName.trim(),
      currentTitle: contactTitle.trim(),
      company: companyName.trim() || "Company",
      personaCategory: contactCategory,
      linkedInUrl: contactLinkedIn.trim() || undefined,
      email: contactEmail.trim() || undefined,
      emailProvenance: contactProvenance,
      status: "discovered",
      notes: contactNotes.trim(),
    });

    setSelectedContactId(newId);
    setActiveTab("outreach");
  }

  async function handleGenerateOutreachForContact() {
    if (!activeContact) {
      setOutreachError("Please select a valid contact first.");
      return;
    }

    setIsGeneratingOutreach(true);
    setOutreachError(null);

    try {
      const res = await fetch("/api/outreach/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateResume,
          jobDescription: jobDescription.trim() || "Standard responsibilities for " + targetRole,
          companyName: activeContact.company,
          targetRole,
          contact: {
            fullName: activeContact.fullName,
            currentTitle: activeContact.currentTitle,
            personaCategory: activeContact.personaCategory,
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate outreach messages.");
      }

      const messages: OutreachMessageSet = await res.json();
      setGeneratedMessages(messages);

      // Save messages directly to contact record
      updateOutreachContact(activeContact.id, { savedMessages: messages });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Outreach generation failed.";
      setOutreachError(msg);
    } finally {
      setIsGeneratingOutreach(false);
    }
  }

  async function handleCopyText(text: string, channelKey: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedChannel(channelKey);
      setTimeout(() => setCopiedChannel(null), 2000);
    } catch {
      // Fallback
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#18181B]/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-lg border border-[#E4E4E7] shadow-docu-large overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E4E7] bg-[#FAFAFA]">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] text-base font-bold">
              👥
            </span>
            <div>
              <h2 className="text-base font-bold text-[#18181B] font-display">
                Hiring Team Discovery & Outreach
              </h2>
              <p className="text-xs text-[#52525B]">
                Discover key decision-makers, launch targeted searches, generate personalized outreach, and track communication.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] transition cursor-pointer"
            aria-label="Close dialog"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex items-center border-b border-[#E4E4E7] bg-white px-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("personas")}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === "personas"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            1. Discover Hiring Team
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("add_contact")}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === "add_contact"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            2. Add Discovered Contact
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("outreach")}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === "outreach"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            3. Personalized Outreach
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tracker")}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeTab === "tracker"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            <span>4. Outreach Pipeline</span>
            {currentContacts.length > 0 && (
              <span className="px-1.5 py-0.2 bg-[#F4F4F5] text-[#18181B] text-[10px] font-bold rounded">
                {currentContacts.length}
              </span>
            )}
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: PERSONAS & SEARCH MATRIX */}
          {activeTab === "personas" && (
            <div className="space-y-6">
              {/* Context Bar */}
              <div className="p-4 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Target Company
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Monzo, Stripe, Figma"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Target Job Title
                    </label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Senior Backend Engineer"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Company Scale
                    </label>
                    <select
                      value={companySize}
                      onChange={(e) => setCompanySize(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    >
                      <option value="startup">Startup (&lt;50 employees)</option>
                      <option value="midsize">Midsize (50 - 1000 employees)</option>
                      <option value="enterprise">Enterprise (1000+ employees)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-xs text-[#52525B]">
                    AI identifies direct hiring managers, engineering recruiters, and department heads based on organizational depth.
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateMatrix}
                    disabled={isLoadingPersonas || !companyName.trim() || !targetRole.trim()}
                    className="px-4 py-2 text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] rounded-lg transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isLoadingPersonas ? "Analyzing Team Structure..." : "Discover Hiring Team →"}
                  </button>
                </div>
              </div>

              {personaError && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#DC2626]">
                  {personaError}
                </div>
              )}

              {/* Persona Cards Grid */}
              {matrixData && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#18181B] font-display">
                      Key Decision-Makers for {matrixData.companyName}
                    </h3>
                    <span className="text-xs text-[#52525B]">
                      Domain: <strong className="text-[#18181B]">{matrixData.resolvedDomain || "company.com"}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {matrixData.personas.map((persona) => {
                      const isPriorityOne = persona.recommendedPriority === 1;
                      return (
                        <div
                          key={persona.id}
                          className={`p-4 bg-white border rounded-lg flex flex-col justify-between transition ${
                            isPriorityOne ? "border-[#2563EB] shadow-docu-subtle" : "border-[#E4E4E7]"
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#18181B] font-display">
                                {persona.categoryLabel}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  isPriorityOne
                                    ? "bg-[#EFF6FF] text-[#2563EB]"
                                    : "bg-[#F4F4F5] text-[#52525B]"
                                }`}
                              >
                                Priority {persona.recommendedPriority}
                              </span>
                            </div>

                            <p className="text-xs text-[#52525B] leading-relaxed">
                              {persona.whyRelevant}
                            </p>

                            <div className="pt-1">
                              <span className="text-[11px] font-bold text-[#18181B] block mb-1">
                                Suggested Search Titles:
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {persona.suggestedTitles.map((t, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 text-[10px] bg-[#FAFAFA] border border-[#E4E4E7] text-[#18181B] rounded font-mono"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="pt-1">
                              <span className="text-[11px] font-bold text-[#18181B] block mb-1">
                                Outreach Angle:
                              </span>
                              <p className="text-[11px] text-[#52525B] leading-relaxed">
                                {persona.outreachStrategy}
                              </p>
                            </div>
                          </div>

                          <div className="pt-4 mt-3 border-t border-[#F4F4F5] space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <a
                                href={persona.linkedInSearchUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1.5 text-center text-[11px] font-semibold bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#E4E4E7] rounded text-[#18181B] transition"
                              >
                                Search LinkedIn ↗
                              </a>
                              <a
                                href={`https://www.google.com/search?q=${encodeURIComponent(persona.googleXrayQuery)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1.5 text-center text-[11px] font-semibold bg-[#FAFAFA] hover:bg-[#F4F4F5] border border-[#E4E4E7] rounded text-[#18181B] transition"
                              >
                                Google X-Ray ↗
                              </a>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStartAddContact(persona)}
                              className="w-full py-1.5 text-xs font-bold bg-[#18181B] text-white hover:bg-[#27272A] rounded transition cursor-pointer"
                            >
                              + Add Discovered Contact
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADD DISCOVERED CONTACT */}
          {activeTab === "add_contact" && (
            <div className="max-w-xl mx-auto space-y-4">
              <div className="border-b border-[#E4E4E7] pb-3">
                <h3 className="text-sm font-bold text-[#18181B] font-display">
                  Manually Add Discovered Contact
                </h3>
                <p className="text-xs text-[#52525B]">
                  Confirm the contact's professional relevance from your search before generating tailored outreach.
                </p>
              </div>

              {contactFormError && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#DC2626]">
                  {contactFormError}
                </div>
              )}

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Sarah Jenkins"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Current Job Title *
                    </label>
                    <input
                      type="text"
                      value={contactTitle}
                      onChange={(e) => setContactTitle(e.target.value)}
                      placeholder="e.g. Engineering Manager"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Company
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Target company name"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Hiring Persona Category
                    </label>
                    <select
                      value={contactCategory}
                      onChange={(e) => setContactCategory(e.target.value as PersonaCategory)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    >
                      <option value="hiring_manager">Direct Hiring Manager</option>
                      <option value="recruiter">Recruiter / Talent Acquisition</option>
                      <option value="leadership">Department Leadership</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                    LinkedIn Profile URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={contactLinkedIn}
                    onChange={(e) => setContactLinkedIn(e.target.value)}
                    placeholder="https://www.linkedin.com/in/username"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                      Company Domain
                    </label>
                    <input
                      type="text"
                      value={contactDomain}
                      onChange={(e) => setContactDomain(e.target.value)}
                      placeholder="e.g. monzo.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#18181B] font-display">
                        Email Address (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={handleSuggestEmailPattern}
                        className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Suggest Pattern
                      </button>
                    </div>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="e.g. s.jenkins@monzo.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                {contactEmail.trim() && (
                  <div className="p-3 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg space-y-2">
                    <label className="block text-[11px] font-bold text-[#18181B] font-display">
                      Email Information Source / Status
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setContactProvenance("public")}
                        className={`p-2 text-center text-xs font-semibold rounded border transition cursor-pointer ${
                          contactProvenance === "public"
                            ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]"
                            : "bg-white border-[#E4E4E7] text-[#52525B]"
                        }`}
                      >
                        Publicly Available
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactProvenance("pattern_inferred")}
                        className={`p-2 text-center text-xs font-semibold rounded border transition cursor-pointer ${
                          contactProvenance === "pattern_inferred"
                            ? "bg-[#FEFCE8] border-[#CA8A04] text-[#CA8A04]"
                            : "bg-white border-[#E4E4E7] text-[#52525B]"
                        }`}
                      >
                        Pattern Inferred
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactProvenance("provider_verified")}
                        className={`p-2 text-center text-xs font-semibold rounded border transition cursor-pointer ${
                          contactProvenance === "provider_verified"
                            ? "bg-[#F0FDF4] border-[#16A34A] text-[#166534]"
                            : "bg-white border-[#E4E4E7] text-[#52525B]"
                        }`}
                      >
                        Provider Verified
                      </button>
                    </div>
                    {contactProvenance === "pattern_inferred" && (
                      <p className="text-[11px] text-[#CA8A04] leading-relaxed">
                        Notice: Inferred via naming convention. Never treat as verified. Confirm before sending.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#18181B] mb-1 font-display">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={contactNotes}
                    onChange={(e) => setContactNotes(e.target.value)}
                    placeholder="Specific achievements, shared interests, or team focus areas..."
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setActiveTab("personas")}
                  className="px-4 py-2 text-xs font-semibold text-[#52525B] hover:text-[#18181B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveContact}
                  className="px-5 py-2 text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] rounded-lg transition cursor-pointer"
                >
                  Save & Generate Outreach →
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CONTEXT-AWARE OUTREACH GENERATOR */}
          {activeTab === "outreach" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#18181B] font-display">
                    Personalized Outreach Generator
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    Grounded directly in your authentic CV accomplishments and targeted for {activeContact?.fullName || "your contact"}.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#52525B]">Contact:</label>
                  <select
                    value={selectedContactId || activeContact?.id || ""}
                    onChange={(e) => setSelectedContactId(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#18181B] font-semibold"
                  >
                    {currentContacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.currentTitle})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateOutreachForContact}
                    disabled={isGeneratingOutreach || !activeContact}
                    className="px-3.5 py-1.5 text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] rounded-lg transition cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingOutreach ? "Generating..." : "Generate Messages"}
                  </button>
                </div>
              </div>

              {outreachError && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#DC2626]">
                  {outreachError}
                </div>
              )}

              {generatedMessages ? (
                <div className="space-y-4">
                  {/* Channel Switcher */}
                  <div className="flex items-center gap-1.5 border-b border-[#E4E4E7] pb-2">
                    <button
                      type="button"
                      onClick={() => setOutreachChannel("email")}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                        outreachChannel === "email"
                          ? "bg-[#18181B] text-white"
                          : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                    >
                      📧 Cold Email
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutreachChannel("linkedin_note")}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                        outreachChannel === "linkedin_note"
                          ? "bg-[#18181B] text-white"
                          : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                    >
                      💼 LinkedIn Note (&lt;300 chars)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutreachChannel("linkedin_dm")}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                        outreachChannel === "linkedin_dm"
                          ? "bg-[#18181B] text-white"
                          : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                    >
                      💬 LinkedIn DM / InMail
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutreachChannel("followup")}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                        outreachChannel === "followup"
                          ? "bg-[#18181B] text-white"
                          : "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]"
                      }`}
                    >
                      🔄 Follow-Up Email
                    </button>
                  </div>

                  {/* Channel Content Box */}
                  <div className="p-4 bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg space-y-3">
                    {outreachChannel === "email" && (
                      <div className="space-y-3">
                        <div>
                          <span className="text-[11px] font-bold text-[#52525B] uppercase tracking-wider block mb-1">
                            Subject Line:
                          </span>
                          <div className="p-2.5 bg-white border border-[#E4E4E7] rounded text-xs font-semibold text-[#18181B] flex items-center justify-between">
                            <span>{generatedMessages.subjectLine}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(generatedMessages.subjectLine || "", "subject")}
                              className="text-[11px] text-[#2563EB] hover:underline cursor-pointer"
                            >
                              {copiedChannel === "subject" ? "Copied!" : "Copy"}
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-bold text-[#52525B] uppercase tracking-wider">
                              Email Body:
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(generatedMessages.emailBody, "emailBody")}
                              className="text-[11px] text-[#2563EB] font-bold hover:underline cursor-pointer"
                            >
                              {copiedChannel === "emailBody" ? "Copied to Clipboard!" : "Copy Full Email"}
                            </button>
                          </div>
                          <div className="p-3 bg-white border border-[#E4E4E7] rounded text-xs text-[#18181B] whitespace-pre-wrap leading-relaxed font-sans">
                            {generatedMessages.emailBody}
                          </div>
                        </div>
                      </div>
                    )}

                    {outreachChannel === "linkedin_note" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#52525B] uppercase tracking-wider">
                            Connection Note (Character Limit: 300)
                          </span>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-mono font-bold ${
                                generatedMessages.linkedInConnectionNote.length > 300
                                  ? "text-[#DC2626]"
                                  : "text-[#16A34A]"
                              }`}
                            >
                              {generatedMessages.linkedInConnectionNote.length} / 300
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(generatedMessages.linkedInConnectionNote, "linkedin_note")}
                              className="text-[11px] text-[#2563EB] font-bold hover:underline cursor-pointer"
                            >
                              {copiedChannel === "linkedin_note" ? "Copied!" : "Copy Note"}
                            </button>
                          </div>
                        </div>
                        <div className="p-3 bg-white border border-[#E4E4E7] rounded text-xs text-[#18181B] whitespace-pre-wrap leading-relaxed">
                          {generatedMessages.linkedInConnectionNote}
                        </div>
                      </div>
                    )}

                    {outreachChannel === "linkedin_dm" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#52525B] uppercase tracking-wider">
                            Direct Message / InMail (Character Limit: 600)
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono text-[#52525B]">
                              {generatedMessages.linkedInDirectMessage.length} / 600
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(generatedMessages.linkedInDirectMessage, "linkedin_dm")}
                              className="text-[11px] text-[#2563EB] font-bold hover:underline cursor-pointer"
                            >
                              {copiedChannel === "linkedin_dm" ? "Copied!" : "Copy DM"}
                            </button>
                          </div>
                        </div>
                        <div className="p-3 bg-white border border-[#E4E4E7] rounded text-xs text-[#18181B] whitespace-pre-wrap leading-relaxed">
                          {generatedMessages.linkedInDirectMessage}
                        </div>
                      </div>
                    )}

                    {outreachChannel === "followup" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#52525B] uppercase tracking-wider">
                            Follow-Up Email (Wait 4-5 Days)
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(generatedMessages.followUpEmail, "followup")}
                            className="text-[11px] text-[#2563EB] font-bold hover:underline cursor-pointer"
                          >
                            {copiedChannel === "followup" ? "Copied!" : "Copy Follow-Up"}
                          </button>
                        </div>
                        <div className="p-3 bg-white border border-[#E4E4E7] rounded text-xs text-[#18181B] whitespace-pre-wrap leading-relaxed">
                          {generatedMessages.followUpEmail}
                        </div>
                      </div>
                    )}

                    {/* Key Talking Points */}
                    {generatedMessages.keyTalkingPoints && generatedMessages.keyTalkingPoints.length > 0 && (
                      <div className="pt-2 border-t border-[#E4E4E7]">
                        <span className="text-[11px] font-bold text-[#18181B] block mb-1">
                          Key Talking Points for Discussion:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-xs text-[#52525B]">
                          {generatedMessages.keyTalkingPoints.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg space-y-2">
                  <span className="text-2xl">✨</span>
                  <p className="text-xs font-semibold text-[#18181B]">
                    Ready to generate tailored messages for {activeContact?.fullName || "this contact"}.
                  </p>
                  <p className="text-xs text-[#52525B] max-w-md mx-auto">
                    The AI synthesizes your CV highlights, target job specifications, and {activeContact?.currentTitle || "the contact's title"} into 4 persona-specific message formats.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateOutreachForContact}
                    disabled={isGeneratingOutreach || !activeContact}
                    className="mt-2 px-4 py-2 text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] rounded-lg transition cursor-pointer"
                  >
                    Generate Outreach Messages Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: OUTREACH PIPELINE TRACKER */}
          {activeTab === "tracker" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#18181B] font-display">
                    Outreach Pipeline & Communication Tracker
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    Keep tabs on your interactions, follow-up dates, and recruiter replies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("add_contact")}
                  className="px-3 py-1.5 text-xs font-bold bg-[#18181B] text-white hover:bg-[#27272A] rounded transition cursor-pointer"
                >
                  + Add Contact
                </button>
              </div>

              {currentContacts.length === 0 ? (
                <div className="p-8 text-center bg-[#FAFAFA] border border-[#E4E4E7] rounded-lg space-y-2">
                  <span className="text-2xl">📭</span>
                  <p className="text-xs font-bold text-[#18181B]">No contacts saved yet.</p>
                  <p className="text-xs text-[#52525B]">
                    Discover hiring team members in Step 1 or manually add a contact from your LinkedIn search.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("personas")}
                    className="mt-2 px-4 py-2 text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] rounded-lg transition cursor-pointer"
                  >
                    Discover Team Now
                  </button>
                </div>
              ) : (
                <div className="border border-[#E4E4E7] rounded-lg overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-[#52525B] font-semibold text-[11px]">
                          <th className="py-2.5 px-3">Contact</th>
                          <th className="py-2.5 px-3">Role & Persona</th>
                          <th className="py-2.5 px-3">Details / Status</th>
                          <th className="py-2.5 px-3">Pipeline Status</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E4E7]">
                        {currentContacts.map((contact) => (
                          <tr key={contact.id} className="hover:bg-[#FAFAFA] transition">
                            <td className="py-3 px-3">
                              <div className="font-bold text-[#18181B]">{contact.fullName}</div>
                              <div className="text-[11px] text-[#52525B]">{contact.company}</div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-[#18181B]">{contact.currentTitle}</div>
                              <span className="text-[10px] text-[#2563EB] font-bold">
                                {PERSONA_CATEGORY_LABELS[contact.personaCategory]}
                              </span>
                            </td>
                            <td className="py-3 px-3 space-y-1">
                              {contact.email && (
                                <div className="flex items-center gap-1.5 text-[11px]">
                                  <span className="font-mono text-[#18181B]">{contact.email}</span>
                                  <span
                                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                      contact.emailProvenance === "public"
                                        ? "bg-[#EFF6FF] text-[#2563EB]"
                                        : contact.emailProvenance === "provider_verified"
                                        ? "bg-[#F0FDF4] text-[#166534]"
                                        : "bg-[#FEFCE8] text-[#CA8A04]"
                                    }`}
                                  >
                                    {contact.emailProvenance === "pattern_inferred" ? "Inferred" : "Verified"}
                                  </span>
                                </div>
                              )}
                              {contact.linkedInUrl && (
                                <a
                                  href={contact.linkedInUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] text-[#2563EB] hover:underline block"
                                >
                                  LinkedIn Profile ↗
                                </a>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <select
                                value={contact.status}
                                onChange={(e) => updateOutreachStatus(contact.id, e.target.value as OutreachStatus)}
                                className="px-2 py-1 text-xs font-semibold bg-white border border-[#E4E4E7] rounded text-[#18181B] focus:outline-none focus:border-[#2563EB]"
                              >
                                {Object.entries(OUTREACH_STATUS_LABELS).map(([val, label]) => (
                                  <option key={val} value={val}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedContactId(contact.id);
                                    setActiveTab("outreach");
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-bold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] rounded transition cursor-pointer"
                                >
                                  Outreach
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteOutreachContact(contact.id)}
                                  className="p-1 text-[#DC2626] hover:bg-[#FEF2F2] rounded transition cursor-pointer"
                                  title="Delete Contact"
                                >
                                  ✕
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-[#E4E4E7] bg-[#FAFAFA]">
          <div className="text-xs text-[#52525B]">
            {activeTab === "personas" && "Step 1 of 4: Discover decision-makers & run targeted queries"}
            {activeTab === "add_contact" && "Step 2 of 4: Confirm contact relevance & details"}
            {activeTab === "outreach" && "Step 3 of 4: Review and copy tailored messages"}
            {activeTab === "tracker" && "Step 4 of 4: Track pipeline status and follow-up milestones"}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold bg-[#18181B] text-white hover:bg-[#27272A] rounded-lg transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

