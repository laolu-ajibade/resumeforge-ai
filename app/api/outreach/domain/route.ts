import { NextRequest, NextResponse } from "next/server";
import { resolveDomainAndEmailPattern } from "../../../lib/ai";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const company = searchParams.get("company");

    if (!company || !company.trim()) {
      return NextResponse.json(
        { error: "Company name query parameter 'company' is required." },
        { status: 400 },
      );
    }

    const result = resolveDomainAndEmailPattern(company.trim());
    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to resolve company domain.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

