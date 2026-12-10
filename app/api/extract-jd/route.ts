import { NextRequest } from "next/server";
import { createSafeAiErrorResponse, extractJobDescriptionText } from "../../lib/ai";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileName = (file.name || "").toLowerCase();
    const fileType = (file.type || "").toLowerCase();

    const isPdf = fileType === "application/pdf" || fileName.endsWith(".pdf");
    const isImage =
      fileType.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(fileName);
    const isDocx =
      fileName.endsWith(".docx") ||
      fileName.endsWith(".doc") ||
      fileType.includes("wordprocessingml") ||
      fileType === "application/msword";

    let imageMime = "image/png";
    if (isImage) {
      if (
        fileName.endsWith(".jpg") ||
        fileName.endsWith(".jpeg") ||
        fileType.includes("jpeg")
      ) {
        imageMime = "image/jpeg";
      } else if (fileName.endsWith(".webp") || fileType.includes("webp")) {
        imageMime = "image/webp";
      }
    }

    let textSnippet = "";
    if (!isPdf && !isImage && !isDocx) {
      textSnippet = buffer.toString("utf-8").slice(0, 20000);
    }

    const text = await extractJobDescriptionText({
      bytes: buffer,
      isPdf,
      isImage,
      imageMime,
      isDocx,
      textSnippet,
    });

    return new Response(
      JSON.stringify({ text, fileName: file.name || "job-description" }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Could not extract readable job description text")) {
      return new Response(JSON.stringify({ error: msg }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    return createSafeAiErrorResponse("Extract JD API", err);
  }
}
