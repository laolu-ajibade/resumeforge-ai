"use client";
import React from "react";
import { Mail, Phone, MapPin, Globe, FileText } from "lucide-react";
import { ResumeData } from "../types";

export function CoverLetterSheet({
  data,
  content,
}: {
  data: ResumeData;
  content: string;
}) {
  const { basics, meta } = data;
  const accentColor = meta.primaryColor || meta.accentColor || "#2563EB";
  const textColor = meta.textColor || "#18181B";
  const paragraphs = content
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean);

  return (
    <div
      id="cover-letter-sheet"
      className="bg-white w-[816px] min-h-[1056px] px-14 py-12 flex flex-col justify-between box-border font-sans"
      style={{ color: textColor }}
    >
      <div className="flex flex-col gap-7">
        {/* Candidate Header */}
        <header
          className="pb-5 border-b-2 flex flex-col gap-2"
          style={{ borderColor: accentColor }}
        >
          <h1
            className="text-3xl font-bold tracking-tight font-display"
            style={{ color: textColor }}
          >
            {basics.fullName || "Candidate Name"}
          </h1>
          {basics.headline && (
            <p
              className="text-sm font-semibold tracking-wide"
              style={{ color: accentColor }}
            >
              {basics.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#52525B] pt-1">
            {basics.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                <span>{basics.email}</span>
              </span>
            )}
            {basics.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                <span>{basics.phone}</span>
              </span>
            )}
            {basics.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                <span>{basics.location}</span>
              </span>
            )}
            {basics.website && (
              <a
                href={
                  basics.website.startsWith("http")
                    ? basics.website
                    : `https://${basics.website}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 underline underline-offset-2"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                <span>
                  {basics.websiteLabel ||
                    basics.website.replace(/^https?:\/\//, "")}
                </span>
              </a>
            )}
          </div>
        </header>

        {/* Body */}
        {paragraphs.length > 0 ? (
          <div className="flex flex-col gap-4 text-[13.5px] leading-[1.7] whitespace-pre-line">
            {paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        ) : (
          <div className="py-24 flex flex-col items-center justify-center text-center gap-3 border border-dashed border-[#E4E4E7] rounded-lg bg-[#FAFAFA] px-8">
            <div className="w-11 h-11 rounded-lg bg-white border border-[#E4E4E7] flex items-center justify-center text-[#52525B]">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#18181B]">
              Your Cover Letter Preview
            </p>
            <p className="text-xs text-[#71717A] max-w-sm leading-relaxed">
              Review or add an optional job description on the left, choose a
              tone, and click Auto Generate Cover Letter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
