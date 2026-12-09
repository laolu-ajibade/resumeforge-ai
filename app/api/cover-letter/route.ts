import { NextRequest } from "next/server";
import { generateCoverLetter } from "../../lib/ai";
import { CoverLetterTone, ResumeData } from "../../types";

export const dynamic = "force-dynamic";

const VALID_TONES = new Set<CoverLetterTone>([
  "executive",
  "concise",
  "technical",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const resume = body?.resume as ResumeData | undefined;
    const jobDescription =
      typeof body?.jobDescription === "string" ? body.jobDescription : "";
    const tone: CoverLetterTone = VALID_TONES.has(body?.tone)
      ? body.tone
      : "executive";

    if (!resume || !resume.basics) {
      return new Response(
        JSON.stringify({ error: "Resume data is required." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const result = await generateCoverLetter({
      resume,
      jobDescription,
      tone,
    });

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    console.error("Cover letter API error:", err);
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
}
