import React from "react";
import { Mail, Phone, MapPin, Globe } from "lucide-react";
import {
  ResumeData,
  ImportedLayoutSpec,
  ImportedLayoutSection,
  TEMPLATE_PAGE_CAPACITY,
} from "../types";

const DEFAULT_SPEC: ImportedLayoutSpec = {
  layoutType: "single-column",
  sidebarWidthPct: 33,
  sidebarSections: [],
  header: {
    alignment: "left",
    nameSizePx: 28,
    nameUppercase: false,
    showMonogram: false,
    contactLayout: "inline-row",
  },
  typography: {
    fontFamily: "sans",
    baseFontSizePx: 13,
  },
  colors: {
    pageBg: "#ffffff",
    primaryColor: "#18181b",
    textColor: "#18181b",
    mutedColor: "#52525b",
    dividerColor: "#e4e4e7",
  },
  sectionHeadingStyle: "full-rule",
  experienceDatePosition: "right-aligned",
  experienceHeaderLayout: "position-bold-company-italic",
  skillsLayout: "inline-comma",
  contactSeparator: "dot",
};

const FONT_STACKS: Record<
  ImportedLayoutSpec["typography"]["fontFamily"],
  string
> = {
  sans: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  serif: "'Georgia', 'Times New Roman', Times, serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  humanist: "'Plus Jakarta Sans', 'Gill Sans', 'Trebuchet MS', sans-serif",
};

type PageItem =
  | { type: "header" }
  | { type: "summary" }
  | { type: "skills" }
  | {
      type: "experience";
      data: ResumeData["experience"][0];
      isFirstOverall: boolean;
      isContinuation?: boolean;
    }
  | { type: "education" }
  | {
      type: "customSection";
      data: NonNullable<ResumeData["customSections"]>[0];
    };

export function ImportedTemplate({ data }: { data: ResumeData }) {
  const { basics, experience, education, skills, customSections, meta } = data;
  const spec = meta.importedLayout || DEFAULT_SPEC;
  const resolvedFontSizePx =
    spec.typography.baseFontSizePx <= 11
      ? Math.max(12, Math.round(spec.typography.baseFontSizePx * 1.25))
      : spec.typography.baseFontSizePx;

  const primaryColor =
    meta.primaryColor || spec.colors.primaryColor || "#18181b";
  const textColor = meta.textColor || spec.colors.textColor || "#18181b";
  const mutedColor = spec.colors.mutedColor || "#52525b";
  const dividerColor = spec.colors.dividerColor || "#e4e4e7";
  const pageBg = spec.colors.pageBg || "#ffffff";
  const sidebarBg = meta.sidebarColor || spec.colors.sidebarBg || "#f4f4f5";
  const sidebarText = spec.colors.sidebarText || textColor;

  const isTwoCol =
    spec.layoutType === "two-column-left-sidebar" ||
    spec.layoutType === "two-column-right-sidebar" ||
    spec.layoutType === "top-banner-two-column";

  const hasTopBanner =
    spec.layoutType === "top-banner-single-column" ||
    spec.layoutType === "top-banner-two-column" ||
    Boolean(spec.header.bannerBgColor);

  const bannerBg = spec.header.bannerBgColor || primaryColor;
  const bannerText = spec.header.bannerTextColor || "#ffffff";

  const initials = (basics.fullName || "C")
    .split(" ")
    .filter(Boolean)
    .map(part => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const visibleExperience = (experience || []).filter(e => !e.hidden);
  const visibleEducation = (education || []).filter(e => !e.hidden);
  const visibleSkills = (skills || []).filter(s => !s.hidden);
  const visibleCustom = (customSections || []).filter(s => !s.hidden);

  const isDarkSidebar =
    sidebarBg.toLowerCase().startsWith("#1") ||
    sidebarBg.toLowerCase().startsWith("#2") ||
    sidebarBg.toLowerCase().startsWith("#3") ||
    sidebarBg.toLowerCase().startsWith("#0");

  const renderSectionHeading = (title: string, onDarkBg = false) => {
    const headingColor = onDarkBg ? sidebarText : primaryColor;
    const ruleColor = onDarkBg ? "rgba(255,255,255,0.22)" : dividerColor;

    switch (spec.sectionHeadingStyle) {
      case "shaded-bar-top-border":
        return (
          <h2
            className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 mb-2.5"
            style={{
              backgroundColor: onDarkBg ? "rgba(255,255,255,0.12)" : "#f3f4f6",
              borderTop: `1px solid ${ruleColor}`,
              color: headingColor,
            }}
          >
            {title}
          </h2>
        );
      case "shaded-bar":
        return (
          <h2
            className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 mb-2.5"
            style={{
              backgroundColor: onDarkBg ? "rgba(255,255,255,0.12)" : "#f4f4f5",
              color: headingColor,
            }}
          >
            {title}
          </h2>
        );
      case "left-accent":
        return (
          <h2
            className="text-[11px] font-bold uppercase tracking-wider pl-2.5 mb-2.5"
            style={{
              borderLeft: `3px solid ${headingColor}`,
              color: headingColor,
            }}
          >
            {title}
          </h2>
        );
      case "underline":
        return (
          <h2
            className="inline-block text-[11px] font-bold uppercase tracking-wider pb-1 mb-2.5"
            style={{
              borderBottom: `2px solid ${headingColor}`,
              color: headingColor,
            }}
          >
            {title}
          </h2>
        );
      case "uppercase-plain":
        return (
          <h2
            className="text-[11px] font-bold uppercase tracking-widest mb-2.5"
            style={{ color: headingColor }}
          >
            {title}
          </h2>
        );
      case "full-rule":
      default:
        return (
          <h2
            className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2.5"
            style={{
              borderBottom: `1px solid ${ruleColor}`,
              color: headingColor,
            }}
          >
            {title}
          </h2>
        );
    }
  };

  const contactItems = [
    basics.email ? { icon: Mail, text: basics.email, isLink: false } : null,
    !basics.hidePhone && basics.phone
      ? { icon: Phone, text: basics.phone, isLink: false }
      : null,
    !basics.hideLocation && basics.location
      ? { icon: MapPin, text: basics.location, isLink: false }
      : null,
    !basics.hideWebsite && basics.website
      ? {
          icon: Globe,
          text: basics.websiteLabel || basics.website,
          isLink: true,
        }
      : null,
  ].filter(
    (item): item is { icon: typeof Mail; text: string; isLink: boolean } =>
      item !== null,
  );

  const renderContact = (stacked: boolean, color: string) => {
    if (contactItems.length === 0) return null;
    if (stacked) {
      return (
        <div className="space-y-1.5 text-[10.5px]" style={{ color }}>
          {contactItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="flex items-start gap-2 break-all">
                <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                <span className={item.isLink ? "underline" : ""}>
                  {item.text}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    const sep = spec.contactSeparator === "pipe" ? "|" : "•";
    const useIcons = spec.contactSeparator === "icons";

    return (
      <div
        className={`flex flex-wrap items-center gap-y-1 text-[10.5px] ${
          useIcons ? "gap-x-4" : "gap-x-2"
        } ${spec.header.alignment === "center" ? "justify-center" : ""}`}
        style={{ color }}
      >
        {contactItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <React.Fragment key={idx}>
              {!useIcons && idx > 0 && <span className="opacity-60">{sep}</span>}
              <span className="inline-flex items-center gap-1.5">
                {useIcons && <Icon className="w-3 h-3 shrink-0 opacity-80" />}
                <span className={item.isLink ? "underline" : ""}>
                  {item.text}
                </span>
              </span>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const renderHeader = () => {
    const alignClass =
      spec.header.alignment === "center"
        ? "text-center items-center"
        : "text-left items-start";

    return (
      <header
        className={hasTopBanner ? "px-10 py-7" : "pb-3 mb-4"}
        style={
          hasTopBanner
            ? { backgroundColor: bannerBg, color: bannerText }
            : undefined
        }
      >
        <div className={`flex flex-col gap-1 ${alignClass}`}>
          <div
            className={`flex items-center gap-3 ${
              spec.header.alignment === "center" ? "justify-center" : ""
            }`}
          >
            {spec.header.showMonogram && (
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                style={{
                  backgroundColor: hasTopBanner
                    ? "rgba(255,255,255,0.18)"
                    : primaryColor,
                  color: "#ffffff",
                }}
              >
                {initials}
              </div>
            )}
            <div>
              <h1
                className={`font-bold leading-tight tracking-tight ${
                  spec.header.nameUppercase ? "uppercase" : ""
                }`}
                style={{
                  fontSize: `${spec.header.nameSizePx}px`,
                  color: hasTopBanner ? bannerText : primaryColor,
                }}
              >
                {basics.fullName}
              </h1>
              {basics.headline && (
                <p
                  className="text-[12px] font-medium mt-0.5"
                  style={{
                    color: hasTopBanner ? "rgba(255,255,255,0.9)" : mutedColor,
                  }}
                >
                  {basics.headline}
                </p>
              )}
            </div>
          </div>
          {!isTwoCol || !spec.sidebarSections.includes("contact") || hasTopBanner ? (
            <div className="mt-1">
              {renderContact(
                false,
                hasTopBanner ? "rgba(255,255,255,0.92)" : mutedColor,
              )}
            </div>
          ) : null}
        </div>
      </header>
    );
  };

  const renderExperienceRole = (
    exp: ResumeData["experience"][0],
    isFirstOverall: boolean,
    isContinuation: boolean | undefined,
    bodyColor: string,
    secondaryColor: string,
    onDarkBg = false,
  ) => {
    const dateRange = [exp.startDate, exp.endDate].filter(Boolean).join(" — ");
    const expLayout = spec.experienceHeaderLayout || "position-bold-company-italic";

    return (
      <div className="mb-3.5">
        {isFirstOverall && !isContinuation && (
          <div className="mb-2">{renderSectionHeading("Experience", onDarkBg)}</div>
        )}
        {!isContinuation && (
          <div
            className={
              spec.experienceDatePosition === "right-aligned"
                ? "flex items-baseline justify-between gap-3"
                : ""
            }
          >
            <div>
              {expLayout === "company-bold-position-italic" ? (
                <>
                  <div className="font-bold" style={{ color: bodyColor }}>
                    {exp.company}
                  </div>
                  <div
                    className="italic text-[10.5px]"
                    style={{ color: secondaryColor }}
                  >
                    {exp.position}
                  </div>
                </>
              ) : expLayout === "position-company-inline" ? (
                <div className="font-bold" style={{ color: bodyColor }}>
                  {exp.position}
                  {exp.company ? (
                    <span className="font-normal" style={{ color: secondaryColor }}>
                      {" "}
                      | {exp.company}
                    </span>
                  ) : null}
                </div>
              ) : (
                <>
                  <div className="font-bold" style={{ color: bodyColor }}>
                    {exp.position}
                  </div>
                  <div
                    className="italic text-[10.5px]"
                    style={{ color: secondaryColor }}
                  >
                    {exp.company}
                  </div>
                </>
              )}
            </div>
            {dateRange && (
              <div
                className="text-[10.5px] font-medium shrink-0"
                style={{ color: secondaryColor }}
              >
                {dateRange}
              </div>
            )}
          </div>
        )}
        {exp.highlights.length > 0 && (
          <ul className="mt-1.5 space-y-1 list-disc pl-5">
            {exp.highlights.map((bullet, idx) => (
              <li key={idx} className="leading-snug" style={{ color: bodyColor }}>
                {bullet}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const renderSkillsBlock = (inSidebar = false) => {
    if (visibleSkills.length === 0) return null;
    const bodyColor = inSidebar ? sidebarText : textColor;
    const secondaryColor = inSidebar
      ? isDarkSidebar
        ? "rgba(255,255,255,0.78)"
        : mutedColor
      : mutedColor;
    const onDark = inSidebar && isDarkSidebar;
    const skillsLayout = spec.skillsLayout || "inline-comma";

    return (
      <section className="mb-4">
        {renderSectionHeading("Skills & Expertise", onDark)}
        {skillsLayout === "two-col-bullets" && !inSidebar ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {visibleSkills.map((sk, idx) => (
              <div key={idx}>
                {sk.category && (
                  <div
                    className="font-bold text-[10.5px] uppercase tracking-wide mb-1"
                    style={{ color: bodyColor }}
                  >
                    {sk.category}
                  </div>
                )}
                <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 list-disc pl-4">
                  {sk.items.map((item, i) => (
                    <li
                      key={i}
                      className="text-[10.5px] leading-snug"
                      style={{ color: secondaryColor }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : skillsLayout === "list" || inSidebar ? (
          <div className="space-y-2">
            {visibleSkills.map((sk, idx) => (
              <div key={idx}>
                {sk.category && (
                  <div
                    className="font-semibold text-[10.5px] mb-0.5"
                    style={{ color: bodyColor }}
                  >
                    {sk.category}
                  </div>
                )}
                <p className="leading-snug" style={{ color: secondaryColor }}>
                  {sk.items.join(", ")}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {visibleSkills.map((sk, idx) => (
              <div key={idx} className="leading-snug" style={{ color: bodyColor }}>
                {sk.category && (
                  <span className="font-bold uppercase text-[10.5px] mr-1.5">
                    {sk.category}:
                  </span>
                )}
                <span style={{ color: bodyColor }}>{sk.items.join(", ")}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  const renderEducationBlock = (inSidebar = false) => {
    if (visibleEducation.length === 0) return null;
    const bodyColor = inSidebar ? sidebarText : textColor;
    const secondaryColor = inSidebar
      ? isDarkSidebar
        ? "rgba(255,255,255,0.78)"
        : mutedColor
      : mutedColor;
    const onDark = inSidebar && isDarkSidebar;

    return (
      <section className="mb-4">
        {renderSectionHeading("Education", onDark)}
        <div className="space-y-2">
          {visibleEducation.map(edu => (
            <div
              key={edu.id}
              className="flex items-baseline justify-between gap-3"
            >
              <div>
                <span className="font-bold" style={{ color: bodyColor }}>
                  {edu.institution}
                </span>
                {edu.degree && (
                  <span style={{ color: bodyColor }}> — {edu.degree}</span>
                )}
              </div>
              {edu.endDate && (
                <span
                  className="text-[10.5px] shrink-0"
                  style={{ color: secondaryColor }}
                >
                  {edu.endDate}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderCustomSectionBlock = (
    sec: NonNullable<ResumeData["customSections"]>[0],
    inSidebar = false,
  ) => {
    const bodyColor = inSidebar ? sidebarText : textColor;
    const onDark = inSidebar && isDarkSidebar;
    return (
      <section key={sec.id || sec.title} className="mb-4">
        {renderSectionHeading(sec.title, onDark)}
        <ul className="space-y-1 list-disc pl-5">
          {sec.items.map((item, idx) => (
            <li key={idx} className="leading-snug" style={{ color: bodyColor }}>
              {item}
            </li>
          ))}
        </ul>
      </section>
    );
  };

  // Multi-page packing for single-column / top-banner-single-column
  if (!isTwoCol) {
    const PAGE_CAPACITY = TEMPLATE_PAGE_CAPACITY;
    const pages: PageItem[][] = [];
    let currentPage: PageItem[] = [];
    let currentHeight = 0;

    const getBulletHeight = (text: string) => {
      const len = (text || "").trim().length;
      if (len === 0) return 18;
      return Math.max(1, Math.ceil(len / 90)) * 18 + 4;
    };

    const pushItem = (item: PageItem, height: number) => {
      const gap = currentPage.length > 0 ? 14 : 0;
      if (
        currentHeight + gap + height > PAGE_CAPACITY &&
        currentPage.length > 0
      ) {
        pages.push(currentPage);
        currentPage = [];
        currentHeight = 0;
      }
      const addedGap = currentPage.length > 0 ? 14 : 0;
      currentPage.push(item);
      currentHeight += height + addedGap;
    };

    pushItem({ type: "header" }, 85);

    // Resolve ordered sections (respecting spec.sectionOrder if provided)
    const defaultOrder = [
      "summary",
      "skills",
      "experience",
      "education",
      ...visibleCustom.map(c => `custom:${c.title}`),
    ];
    const orderKeys =
      spec.sectionOrder && spec.sectionOrder.length > 0
        ? spec.sectionOrder
        : defaultOrder;

    const usedCustom = new Set<number>();

    const enqueueSection = (key: string) => {
      const lower = key.toLowerCase();
      if (lower === "summary") {
        if (!basics.summary?.trim()) return;
        const h = Math.min(
          180,
          30 + Math.ceil(basics.summary.length / 95) * 16 + 8,
        );
        pushItem({ type: "summary" }, h);
      } else if (lower === "skills") {
        if (visibleSkills.length === 0) return;
        const h = 34 + visibleSkills.length * 22;
        pushItem({ type: "skills" }, h);
      } else if (lower === "education") {
        if (visibleEducation.length === 0) return;
        const h = 34 + visibleEducation.length * 24;
        pushItem({ type: "education" }, h);
      } else if (lower === "experience") {
        visibleExperience.forEach((exp, expIdx) => {
          const isFirstOverall = expIdx === 0;
          const headerOffset = isFirstOverall ? 30 : 0;
          const bulletsH = exp.highlights.map(getBulletHeight);
          const totalH =
            38 + headerOffset + bulletsH.reduce((s, v) => s + v, 0) + 8;
          const gap = currentPage.length > 0 ? 14 : 0;

          if (currentHeight + gap + totalH <= PAGE_CAPACITY) {
            currentPage.push({
              type: "experience",
              data: exp,
              isFirstOverall,
            });
            currentHeight += totalH + gap;
          } else {
            const available = PAGE_CAPACITY - (currentHeight + gap);
            const roleH = 38 + headerOffset + 8;
            let splitIdx = 0;
            let running = roleH;
            for (let i = 0; i < exp.highlights.length; i++) {
              if (running + bulletsH[i] <= available) {
                running += bulletsH[i];
                splitIdx = i + 1;
              } else {
                break;
              }
            }

            if (splitIdx > 0 && splitIdx < exp.highlights.length) {
              currentPage.push({
                type: "experience",
                data: { ...exp, highlights: exp.highlights.slice(0, splitIdx) },
                isFirstOverall,
              });
              pages.push(currentPage);
              currentPage = [];
              currentHeight = 0;
              const restExp = {
                ...exp,
                highlights: exp.highlights.slice(splitIdx),
              };
              const restH =
                bulletsH.slice(splitIdx).reduce((s, v) => s + v, 0) + 12;
              currentPage.push({
                type: "experience",
                data: restExp,
                isFirstOverall: false,
                isContinuation: true,
              });
              currentHeight = restH;
            } else {
              if (currentPage.length > 0) {
                pages.push(currentPage);
                currentPage = [];
                currentHeight = 0;
              }
              currentPage.push({
                type: "experience",
                data: exp,
                isFirstOverall,
              });
              currentHeight = 38 + (isFirstOverall ? 30 : 0) + bulletsH.reduce((s, v) => s + v, 0) + 8;
            }
          }
        });
      } else if (lower.startsWith("custom:")) {
        const targetTitle = key.slice(7).trim().toLowerCase();
        const cIdx = visibleCustom.findIndex(
          (c, i) => !usedCustom.has(i) && c.title.trim().toLowerCase() === targetTitle,
        );
        if (cIdx !== -1) {
          usedCustom.add(cIdx);
          const sec = visibleCustom[cIdx];
          pushItem(
            { type: "customSection", data: sec },
            34 + sec.items.length * 20,
          );
        }
      }
    };

    orderKeys.forEach(enqueueSection);
    // Append any custom sections not listed in sectionOrder
    visibleCustom.forEach((sec, idx) => {
      if (!usedCustom.has(idx)) {
        pushItem(
          { type: "customSection", data: sec },
          34 + sec.items.length * 20,
        );
      }
    });

    if (currentPage.length > 0) {
      pages.push(currentPage);
    }

    return (
      <div className="w-[816px] mx-auto">
        {pages.map((pageItems, pIdx) => (
          <div
            key={pIdx}
            className={`resume-page w-[816px] h-[1056px] overflow-hidden ${
              pIdx < pages.length - 1 ? "mb-6 print:mb-0" : ""
            }`}
            style={{
              backgroundColor: pageBg,
              color: textColor,
              fontFamily: FONT_STACKS[spec.typography.fontFamily],
              fontSize: `${resolvedFontSizePx}px`,
            }}
          >
            <div className={hasTopBanner && pIdx === 0 ? "" : "px-10 py-9"}>
              {pageItems.map((item, iIdx) => {
                if (item.type === "header") {
                  return <React.Fragment key={iIdx}>{renderHeader()}</React.Fragment>;
                }
                if (item.type === "summary") {
                  return (
                    <section key={iIdx} className="mb-4">
                      {renderSectionHeading("Professional Summary")}
                      <p className="leading-relaxed whitespace-pre-line">
                        {basics.summary}
                      </p>
                    </section>
                  );
                }
                if (item.type === "skills") {
                  return (
                    <React.Fragment key={iIdx}>
                      {renderSkillsBlock(false)}
                    </React.Fragment>
                  );
                }
                if (item.type === "education") {
                  return (
                    <React.Fragment key={iIdx}>
                      {renderEducationBlock(false)}
                    </React.Fragment>
                  );
                }
                if (item.type === "experience") {
                  return (
                    <React.Fragment key={iIdx}>
                      {renderExperienceRole(
                        item.data,
                        item.isFirstOverall,
                        item.isContinuation,
                        textColor,
                        mutedColor,
                      )}
                    </React.Fragment>
                  );
                }
                if (item.type === "customSection") {
                  return (
                    <React.Fragment key={iIdx}>
                      {renderCustomSectionBlock(item.data, false)}
                    </React.Fragment>
                  );
                }
                return null;
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Two-column layout
  const sidebarList: ImportedLayoutSection[] =
    spec.sidebarSections.length > 0
      ? spec.sidebarSections
      : ["contact", "skills", "education"];
  const sidebarSet = new Set(sidebarList);
  const mainOrder: ImportedLayoutSection[] = (
    ["summary", "experience", "education", "skills", "customSections"] as const
  ).filter(s => !sidebarSet.has(s));

  const renderSidebarSection = (sec: ImportedLayoutSection) => {
    if (sec === "contact") {
      if (contactItems.length === 0) return null;
      return (
        <section key="contact" className="mb-5">
          {renderSectionHeading("Contact", isDarkSidebar)}
          {renderContact(true, sidebarText)}
        </section>
      );
    }
    if (sec === "skills") return renderSkillsBlock(true);
    if (sec === "education") return renderEducationBlock(true);
    if (sec === "summary" && basics.summary?.trim()) {
      return (
        <section key="summary" className="mb-5">
          {renderSectionHeading("Summary", isDarkSidebar)}
          <p className="leading-relaxed" style={{ color: sidebarText }}>
            {basics.summary}
          </p>
        </section>
      );
    }
    if (sec === "customSections") {
      return (
        <React.Fragment key="custom">
          {visibleCustom.map(c => renderCustomSectionBlock(c, true))}
        </React.Fragment>
      );
    }
    return null;
  };

  return (
    <div
      className="resume-page w-[816px] min-h-[1056px] mx-auto overflow-hidden"
      style={{
        backgroundColor: pageBg,
        color: textColor,
        fontFamily: FONT_STACKS[spec.typography.fontFamily],
        fontSize: `${resolvedFontSizePx}px`,
      }}
    >
      {hasTopBanner && renderHeader()}
      <div className="flex min-h-[1056px]">
        {spec.layoutType === "two-column-right-sidebar" ? (
          <>
            <main className="flex-1 p-9 min-w-0">
              {!hasTopBanner && renderHeader()}
              {mainOrder.map(sec => {
                if (sec === "summary" && basics.summary?.trim()) {
                  return (
                    <section key="summary" className="mb-4">
                      {renderSectionHeading("Summary")}
                      <p className="leading-relaxed">{basics.summary}</p>
                    </section>
                  );
                }
                if (sec === "experience") {
                  return (
                    <React.Fragment key="experience">
                      {visibleExperience.map((exp, idx) =>
                        renderExperienceRole(
                          exp,
                          idx === 0,
                          false,
                          textColor,
                          mutedColor,
                        ),
                      )}
                    </React.Fragment>
                  );
                }
                if (sec === "education") return renderEducationBlock(false);
                if (sec === "skills") return renderSkillsBlock(false);
                if (sec === "customSections") {
                  return (
                    <React.Fragment key="custom">
                      {visibleCustom.map(c => renderCustomSectionBlock(c, false))}
                    </React.Fragment>
                  );
                }
                return null;
              })}
            </main>
            <aside
              className="p-7 shrink-0"
              style={{
                width: `${spec.sidebarWidthPct}%`,
                backgroundColor: sidebarBg,
                color: sidebarText,
              }}
            >
              {sidebarList.map(renderSidebarSection)}
            </aside>
          </>
        ) : (
          <>
            <aside
              className="p-7 shrink-0"
              style={{
                width: `${spec.sidebarWidthPct}%`,
                backgroundColor: sidebarBg,
                color: sidebarText,
              }}
            >
              {sidebarList.map(renderSidebarSection)}
            </aside>
            <main className="flex-1 p-9 min-w-0">
              {!hasTopBanner && renderHeader()}
              {mainOrder.map(sec => {
                if (sec === "summary" && basics.summary?.trim()) {
                  return (
                    <section key="summary" className="mb-4">
                      {renderSectionHeading("Summary")}
                      <p className="leading-relaxed">{basics.summary}</p>
                    </section>
                  );
                }
                if (sec === "experience") {
                  return (
                    <React.Fragment key="experience">
                      {visibleExperience.map((exp, idx) =>
                        renderExperienceRole(
                          exp,
                          idx === 0,
                          false,
                          textColor,
                          mutedColor,
                        ),
                      )}
                    </React.Fragment>
                  );
                }
                if (sec === "education") return renderEducationBlock(false);
                if (sec === "skills") return renderSkillsBlock(false);
                if (sec === "customSections") {
                  return (
                    <React.Fragment key="custom">
                      {visibleCustom.map(c => renderCustomSectionBlock(c, false))}
                    </React.Fragment>
                  );
                }
                return null;
              })}
            </main>
          </>
        )}
      </div>
    </div>
  );
}
