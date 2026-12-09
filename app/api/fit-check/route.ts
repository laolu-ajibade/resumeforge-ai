import { NextRequest } from "next/server";
import { checkResumeJobFit, createSafeAiErrorResponse } from "../../lib/ai";
import { ResumeData } from "../../types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const resume = body?.resume as ResumeData | undefined;
    const jobDescription =
      typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";

    if (!resume || !resume.basics) {
      return new Response(
        JSON.stringify({ error: "Resume data is required." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    if (jobDescription.length < 30) {
      return new Response(
        JSON.stringify({
          error: "Please provide a complete job description (at least 30 characters).",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const result = await checkResumeJobFit({ resume, jobDescription });
    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    return createSafeAiErrorResponse("Fit Check API", err);
  }
}
