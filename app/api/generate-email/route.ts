import { NextRequest } from "next/server";
import { generateApplicationEmail } from "../../lib/ai";
import { ResumeData } from "../../types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const resume = body?.resume as ResumeData | undefined;
    const coverLetterContent =
      typeof body?.coverLetterContent === "string"
        ? body.coverLetterContent
        : "";
    const jobDescription =
      typeof body?.jobDescription === "string" ? body.jobDescription : "";

    if (!resume || !resume.basics) {
      return new Response(
        JSON.stringify({ error: "Resume data is required." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const result = await generateApplicationEmail({
      resume,
      coverLetterContent,
      jobDescription,
    });

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Email generation failed";
    console.error("Generate email API error:", err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
