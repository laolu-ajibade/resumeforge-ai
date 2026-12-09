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
    const variation =
      typeof body?.variation === "number" ? body.variation : undefined;
    const previousBody =
      typeof body?.previousBody === "string" ? body.previousBody : undefined;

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
      variation,
      previousBody,
    });

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    console.error("Generate email API error:", err);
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
