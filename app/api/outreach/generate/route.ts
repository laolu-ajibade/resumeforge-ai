import { NextRequest, NextResponse } from "next/server";
import { generateContextAwareOutreach } from "../../../lib/ai";
import { OutreachGenerateRequest } from "../../../types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as OutreachGenerateRequest;
    const { candidateResume, jobDescription, companyName, targetRole, contact } = body;

    if (!candidateResume || !candidateResume.basics) {
      return NextResponse.json(
        { error: "Valid candidate resume data is required." },
        { status: 400 },
      );
    }

    if (!companyName || typeof companyName !== "string" || !companyName.trim()) {
      return NextResponse.json(
        { error: "Company name is required." },
        { status: 400 },
      );
    }

    if (!targetRole || typeof targetRole !== "string" || !targetRole.trim()) {
      return NextResponse.json(
        { error: "Target role is required." },
        { status: 400 },
      );
    }

    if (!contact || !contact.fullName || !contact.currentTitle) {
      return NextResponse.json(
        { error: "Contact full name and current title are required." },
        { status: 400 },
      );
    }

    const messages = await generateContextAwareOutreach({
      candidateResume,
      jobDescription: jobDescription || "",
      companyName: companyName.trim(),
      targetRole: targetRole.trim(),
      contact: {
        fullName: contact.fullName.trim(),
        currentTitle: contact.currentTitle.trim(),
        personaCategory: contact.personaCategory || "hiring_manager",
      },
    });

    return NextResponse.json(messages, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate outreach messages.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

