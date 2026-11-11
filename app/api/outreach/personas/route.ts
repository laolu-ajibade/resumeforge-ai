import { NextRequest, NextResponse } from "next/server";
import { generateHiringPersonaMatrix } from "../../../lib/ai";
import { HiringPersonaMatrixRequest } from "../../../types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as HiringPersonaMatrixRequest;
    const { companyName, targetRole, jobDescription, department, companySize } = body;

    if (!companyName || typeof companyName !== "string" || !companyName.trim()) {
      return NextResponse.json(
        { error: "Target company name is required." },
        { status: 400 },
      );
    }

    if (!targetRole || typeof targetRole !== "string" || !targetRole.trim()) {
      return NextResponse.json(
        { error: "Target job title is required." },
        { status: 400 },
      );
    }

    const matrix = await generateHiringPersonaMatrix({
      companyName: companyName.trim(),
      targetRole: targetRole.trim(),
      jobDescription: typeof jobDescription === "string" ? jobDescription.trim() : undefined,
      department: typeof department === "string" ? department.trim() : undefined,
      companySize: companySize || "midsize",
    });

    return NextResponse.json(matrix, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate hiring persona matrix.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

