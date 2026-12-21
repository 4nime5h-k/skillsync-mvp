"use client";

import { useState } from "react";
import { CheckCircle2, Printer, X } from "lucide-react";

interface BadgeEmblemProps {
  badgeName: string;
  flowTitle?: string;
  issuerName?: string;
  awardedAt?: string;
  recipientName?: string;
  username?: string;
  certId?: string;
  isPaid?: boolean;
  compact?: boolean;
}

interface DomainTheme {
  primary: string;
  secondary: string;
  glyph: "uiux" | "code" | "cloud" | "security" | "ai" | "data" | "mobile" | "devops" | "check";
}

const PALETTES: Array<[string, string]> = [
  ["#27A644", "#10B981"],
  ["#D946EF", "#8B5CF6"],
  ["#38BDF8", "#2563EB"],
  ["#F59E0B", "#EA580C"],
  ["#F43F5E", "#BE123C"],
  ["#A855F7", "#6366F1"],
  ["#14B8A6", "#0284C7"],
  ["#EC4899", "#F59E0B"],
];

function hashBadgeName(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getDomainTheme(name: string): DomainTheme & { shapeIdx: number; ringIdx: number } {
  const n = name.toLowerCase();
  const h = hashBadgeName(name);
  const [p, s] = PALETTES[h % PALETTES.length];
  let glyph: DomainTheme["glyph"] = "check";
  if (n.includes("ui") || n.includes("ux") || n.includes("figma") || n.includes("design")) glyph = "uiux";
  else if (n.includes("cloud") || n.includes("aws") || n.includes("azure") || n.includes("migration")) glyph = "cloud";
  else if (n.includes("sec") || n.includes("cyber") || n.includes("owasp") || n.includes("auth")) glyph = "security";
  else if (n.includes("ai") || n.includes("ml") || n.includes("data") || n.includes("python")) glyph = "ai";
  else if (n.includes("sql") || n.includes("db") || n.includes("backend") || n.includes("api") || n.includes("system")) glyph = "data";
  else if (n.includes("android") || n.includes("kotlin") || n.includes("mobile")) glyph = "mobile";
  else if (n.includes("devops") || n.includes("docker") || n.includes("linux") || n.includes("git") || n.includes("net")) glyph = "devops";
  else if (n.includes("html") || n.includes("css") || n.includes("js") || n.includes("javascript") || n.includes("react") || n.includes("frontend") || n.includes("web") || n.includes("layout")) glyph = "code";

  return {
    primary: p,
    secondary: s,
    glyph,
    shapeIdx: h % 5,
    ringIdx: (h >> 3) % 4,
  };
}

function CrestShape({
  shapeIdx,
  gradId,
  primary,
}: {
  shapeIdx: number;
  gradId: string;
  primary: string;
}) {
  switch (shapeIdx) {
    case 1:
      return (
        <polygon
          points="28,3 49,15.5 49,40.5 28,53 7,40.5 7,15.5"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
    case 2:
      return (
        <polygon
          points="19,4 37,4 52,19 52,37 37,52 19,52 4,37 4,19"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
    case 3:
      return (
        <polygon
          points="28,3 53,28 28,53 3,28"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
    case 4:
      return (
        <g>
          <circle
            cx="28"
            cy="28"
            r="23"
            fill={`${primary}18`}
            stroke={`url(#${gradId})`}
            strokeWidth="2.2"
          />
          <circle
            cx="28"
            cy="28"
            r="19"
            fill="none"
            stroke={`${primary}66`}
            strokeWidth="1"
            strokeDasharray="3 2"
          />
        </g>
      );
    default:
      return (
        <path
          d="M28 3L7 12V27C7 40 16 50.5 28 53.5C40 50.5 49 40 49 27V12L28 3Z"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
  }
}

/**
 * Logical domain-authentic icons inside each badge:
 * - Cloud: Cloud + Server Rack
 * - Web/Frontend: Browser Frame + < />
 * - UI/UX: Vector Pen Nib + Bezier Handles
 * - Security: Padlock + Keyhole
 * - DevOps/Linux: Terminal >_ + Network Nodes
 * - Backend/Data: Database Stack + API Node
 * - AI/ML: Neural Graph
 * - Mobile: Smartphone + App Grid
 */
function DomainGlyph({ glyph, color }: { glyph: DomainTheme["glyph"]; color: string }) {
  switch (glyph) {
    case "cloud":
      return (
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M20 27H36C38.2 27 40 25.2 40 23C40 21 38.5 19.3 36.6 19C35.9 16.2 33.4 14 30.3 14C26.9 14 24.1 16.6 23.8 19.9C21.6 20.3 20 22.1 20 24.3C20 25.8 20.8 27 20 27Z"
            fill={`${color}26`}
          />
          <rect x="19" y="30" width="18" height="4.5" rx="1.2" fill={`${color}22`} />
          <rect x="19" y="36" width="18" height="4.5" rx="1.2" fill={`${color}22`} />
          <circle cx="22.5" cy="32.2" r="0.9" fill={color} />
          <circle cx="22.5" cy="38.2" r="0.9" fill={color} />
        </g>
      );
    case "code":
      return (
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="17" width="24" height="22" rx="3" fill={`${color}1E`} />
          <line x1="16" y1="22.5" x2="40" y2="22.5" />
          <path d="M23.5 27.5L20 30.5L23.5 33.5" />
          <path d="M32.5 27.5L36 30.5L32.5 33.5" />
          <path d="M29.2 26.5L26.8 34.5" />
        </g>
      );
    case "uiux":
      return (
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="38" y2="20" strokeDasharray="2 2" />
          <circle cx="18" cy="20" r="1.8" fill={color} />
          <circle cx="38" cy="20" r="1.8" fill={color} />
          <path d="M28 21L34.5 30.5L31 38H25L21.5 30.5L28 21Z" fill={`${color}28`} />
          <circle cx="28" cy="29.5" r="1.8" fill={color} />
        </g>
      );
    case "security":
      return (
        <g stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="25" width="16" height="12" rx="2.5" fill={`${color}28`} />
          <path d="M23.5 25V21C23.5 18.5 25.5 16.5 28 16.5C30.5 16.5 32.5 18.5 32.5 21V25" />
          <circle cx="28" cy="30.5" r="1.6" fill={color} />
          <line x1="28" y1="32" x2="28" y2="34.2" />
        </g>
      );
    case "ai":
      return (
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <circle cx="28" cy="18" r="2.2" fill={color} />
          <circle cx="19" cy="28" r="2.2" fill={color} />
          <circle cx="37" cy="28" r="2.2" fill={color} />
          <circle cx="28" cy="38" r="2.2" fill={color} />
          <path d="M28 20.2V35.8M21 26.8L26.4 19.6M35 26.8L29.6 19.6M21 29.2L26.4 36.4M35 29.2L29.6 36.4" />
        </g>
      );
    case "data":
      return (
        <g stroke={color} strokeWidth="1.8" fill={`${color}22`}>
          <ellipse cx="28" cy="19.5" rx="9.5" ry="3.2" />
          <path d="M18.5 19.5V35.5C18.5 37.3 22.8 38.7 28 38.7C33.2 38.7 37.5 37.3 37.5 35.5V19.5" />
          <path d="M18.5 27.5C18.5 29.3 22.8 30.7 28 30.7C33.2 30.7 37.5 29.3 37.5 27.5" fill="none" />
        </g>
      );
    case "mobile":
      return (
        <g stroke={color} strokeWidth="1.9" strokeLinecap="round">
          <rect x="21" y="16" width="14" height="24" rx="2.8" fill={`${color}22`} />
          <rect x="24" y="20" width="3.2" height="3.2" rx="0.6" fill={color} />
          <rect x="28.8" y="20" width="3.2" height="3.2" rx="0.6" fill={color} />
          <line x1="25.5" y1="36" x2="30.5" y2="36" />
        </g>
      );
    case "devops":
      return (
        <g stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="17" y="18" width="22" height="19" rx="3" fill={`${color}22`} />
          <path d="M21.5 24.5L25 27.5L21.5 30.5" />
          <line x1="27.5" y1="30.5" x2="33.5" y2="30.5" />
        </g>
      );
    default:
      return (
        <path
          d="M22 28.5L26.2 32.7L34.5 23.5"
          stroke={color}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
  }
}

function getCertCode(badgeName: string): string {
  const words = badgeName
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  const acronym = words
    .slice(0, 4)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return acronym.length >= 2 ? `e${acronym}` : "eSSV";
}

function formatOrdinalDate(dateStr?: string): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (Number.isNaN(d.getTime())) return "Verified";
  const day = d.getDate();
  const mod10 = day % 10;
  const mod100 = day % 100;
  const suffix =
    mod10 === 1 && mod100 !== 11
      ? "st"
      : mod10 === 2 && mod100 !== 12
      ? "nd"
      : mod10 === 3 && mod100 !== 13
      ? "rd"
      : "th";
  const month = d.toLocaleString("en-US", { month: "long" });
  return `${day}${suffix} of ${month} ${d.getFullYear()}`;
}

function DeterministicQrSvg({ seed }: { seed: string }) {
  const size = 21;
  const h = hashBadgeName(seed);
  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
  const isCenterLogo = (r: number, c: number) => r >= 8 && r <= 12 && c >= 8 && c <= 12;

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c) || isCenterLogo(r, c)) continue;
      const bit = ((h ^ (r * 37 + c * 17) ^ ((r + 1) * (c + 3))) >>> 0) % 3;
      if (bit === 0 || (r + c) % 5 === 0) cells.push({ r, c });
    }
  }

  return (
    <svg viewBox="0 0 21 21" className="h-24 w-24 shrink-0" shapeRendering="crispEdges">
      <rect width="21" height="21" fill="#ffffff" />
      {[
        [0, 0],
        [0, 14],
        [14, 0],
      ].map(([r, c], idx) => (
        <g key={idx}>
          <rect x={c} y={r} width="7" height="7" fill="#9D174D" />
          <rect x={c + 1} y={r + 1} width="5" height="5" fill="#ffffff" />
          <rect x={c + 2} y={r + 2} width="3" height="3" fill="#9D174D" />
        </g>
      ))}
      {cells.map((cell, i) => (
        <rect key={i} x={cell.c} y={cell.r} width="1" height="1" fill="#9D174D" />
      ))}
      <rect x="8.2" y="8.2" width="4.6" height="4.6" rx="0.6" fill="#ffffff" />
      <path d="M10.5 8.8L12.3 9.5V10.8C12.3 11.7 11.5 12.4 10.5 12.7C9.5 12.4 8.7 11.7 8.7 10.8V9.5L10.5 8.8Z" fill="#9D174D" />
    </svg>
  );
}

export function BadgeEmblem({
  badgeName,
  flowTitle,
  issuerName = "Expert Validator",
  awardedAt,
  recipientName,
  username,
  certId,
  isPaid = false,
  compact = false,
}: BadgeEmblemProps) {
  const [certOpen, setCertOpen] = useState(false);
  const theme = getDomainTheme(badgeName);
  const safeId = `${hashBadgeName(badgeName)}-${compact ? "c" : "f"}`;
  const gradId = `bg-${safeId}`;
  const shortCode = getCertCode(badgeName);
  const numericCertId =
    certId?.replace(/[^0-9A-Za-z]/g, "").slice(0, 8).toUpperCase() ||
    String(1000000 + (hashBadgeName(`${badgeName}-${recipientName || ""}-${awardedAt || ""}`) % 8999999));
  const formattedDate = formatOrdinalDate(awardedAt);
  const expiryDate =
    isPaid && awardedAt
      ? new Date(new Date(awardedAt).setFullYear(new Date(awardedAt).getFullYear() + 2)).toLocaleDateString()
      : null;

  if (compact) {
    return (
      <span
        title={`Verified Badge: ${badgeName}${flowTitle ? ` — ${flowTitle}` : ""}`}
        style={{
          borderColor: `${theme.primary}55`,
          backgroundColor: `${theme.primary}15`,
          color: theme.primary,
        }}
        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 56 56" fill="none">
          <defs>
            <linearGradient id={gradId} x1="8" y1="4" x2="48" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={theme.primary} />
              <stop offset="100%" stopColor={theme.secondary} />
            </linearGradient>
          </defs>
          <CrestShape shapeIdx={theme.shapeIdx} gradId={gradId} primary={theme.primary} />
          <DomainGlyph glyph={theme.glyph} color={theme.primary} />
        </svg>
        <span>{badgeName}</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setCertOpen(true)}
        title="Click to inspect & print Verified Certificate"
        className="group flex w-full items-start gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]"
      >
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <svg className="h-16 w-16 drop-shadow-sm" viewBox="0 0 56 56" fill="none">
            <defs>
              <linearGradient id={gradId} x1="8" y1="4" x2="48" y2="52" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={theme.primary} />
                <stop offset="100%" stopColor={theme.secondary} />
              </linearGradient>
            </defs>
            <CrestShape shapeIdx={theme.shapeIdx} gradId={gradId} primary={theme.primary} />
            {theme.ringIdx === 1 && (
              <circle cx="28" cy="28" r="15" stroke={`${theme.secondary}55`} strokeWidth="1" />
            )}
            <DomainGlyph glyph={theme.glyph} color={theme.primary} />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p
              style={{ color: theme.primary }}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {badgeName}
            </p>
            <span className="font-mono text-[10px] text-[var(--text-faint)] group-hover:text-[var(--accent)]">
              Certificate →
            </span>
          </div>
          {flowTitle && (
            <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{flowTitle}</p>
          )}
          <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
            Issued by {issuerName}
            {awardedAt ? ` · ${new Date(awardedAt).toLocaleDateString()}` : ""}
          </p>
        </div>
      </button>

      {/* Print-Ready eWPT-Format Certificate Modal */}
      {certOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-[2px] print:static print:bg-white print:p-0"
          onClick={() => setCertOpen(false)}
        >
          <div className="w-full max-w-4xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between print:hidden">
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/80">
                eWPT-Format Verified Certificate · Landscape Print Ready
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-white px-3.5 text-[12px] font-semibold text-[#111827] shadow"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setCertOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              id="skillsync-certificate-print"
              className="relative overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl print:rounded-none print:border-0 print:shadow-none"
              style={{ aspectRatio: "11 / 8.2" }}
            >
              {/* Left crimson accent bar (matching eWPT) */}
              <div
                className="absolute left-0 top-[44%] h-16 w-1.5"
                style={{ backgroundColor: "#DC2626" }}
              />

              {/* Top-Right sweeping crimson-to-purple wave + V1 shield ribbon */}
              <svg
                viewBox="0 0 420 340"
                className="pointer-events-none absolute right-0 top-0 h-[58%] w-[46%]"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id={`${gradId}-wave`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#B91C1C" />
                    <stop offset="55%" stopColor="#7E22CE" />
                    <stop offset="100%" stopColor="#3B0764" />
                  </linearGradient>
                </defs>
                <path
                  d="M25,0 C85,95 160,190 420,260 L420,0 Z"
                  fill={`url(#${gradId}-wave)`}
                />
                {/* Subtle architectural brick/grid lines inside corner wave */}
                <path
                  d="M90,30 H420 M140,85 H420 M210,145 H420 M290,205 H420"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1.5"
                />
              </svg>

              {/* Top-Right eWPT-style Ribbon Shield Emblem */}
              <div className="absolute right-8 top-0 z-10 flex flex-col items-center sm:right-14">
                <div
                  className="h-6 w-10"
                  style={{ background: "linear-gradient(180deg, #EF4444 0%, #B91C1C 100%)" }}
                />
                <div className="relative -mt-1 flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                  <svg viewBox="0 0 110 110" className="h-full w-full drop-shadow-md">
                    <path d="M12,35 L32,35 L32,62 L12,62 L20,48.5 Z" fill="#9D174D" />
                    <path d="M98,35 L78,35 L78,62 L98,62 L90,48.5 Z" fill="#9D174D" />
                    <path
                      d="M55,8 L88,20 V54 C88,75 73,92 55,99 C37,92 22,75 22,54 V20 Z"
                      fill="#FFFFFF"
                      stroke="#9D174D"
                      strokeWidth="4"
                    />
                    <rect x="24" y="34" width="62" height="24" rx="2" fill="#FFFFFF" stroke="#BE185D" strokeWidth="2.5" />
                    <text
                      x="55"
                      y="51"
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="800"
                      fill="#111827"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      {shortCode}
                    </text>
                    <path d="M35,64 H75 L55,88 Z" fill="#9D174D" />
                    <text
                      x="55"
                      y="77"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#FFFFFF"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      V1
                    </text>
                  </svg>
                </div>
              </div>

              {/* Main Certificate Content */}
              <div className="relative z-10 flex h-full flex-col justify-between px-8 py-7 sm:px-12 sm:py-9">
                {/* Top Section */}
                <div>
                  <span
                    className="inline-block rounded-full px-4 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
                    style={{
                      background: "linear-gradient(90deg, #DC2626 0%, #7E22CE 100%)",
                    }}
                  >
                    Certificate of Completion
                  </span>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B21A8]">
                    Proudly Presented To
                  </p>
                  <h2 className="mt-1.5 text-[26px] font-extrabold tracking-tight text-[#0F172A] sm:text-[34px]">
                    {recipientName || "SkillSync Candidate"}
                  </h2>

                  {/* Middle: eWPT-style Acronym + Two-Line Credential Title */}
                  <div className="mt-6 flex flex-wrap items-center gap-5 sm:mt-8">
                    <span className="text-[28px] font-extrabold tracking-tight text-[#1E293B] sm:text-[34px]">
                      {shortCode}
                    </span>
                    <div className="border-l-2 border-[#E2E8F0] pl-4">
                      <p className="text-[13px] font-bold text-[#1E293B] sm:text-[15px]">
                        SkillSync Verified
                      </p>
                      <p className="text-[14px] font-extrabold text-[#0F172A] sm:text-[17px]">
                        {badgeName}
                      </p>
                      {flowTitle && flowTitle !== badgeName && (
                        <p className="text-[11px] text-[#475569]">{flowTitle}</p>
                      )}
                    </div>
                  </div>

                  {/* QR Code + Metadata Stack */}
                  <div className="mt-6 flex items-center gap-5 sm:mt-7">
                    <DeterministicQrSvg seed={`${numericCertId}-${badgeName}-${recipientName || ""}`} />
                    <div className="space-y-2 text-left">
                      <div>
                        <p className="text-[12px] font-bold text-[#111827]">{shortCode} v1.0</p>
                        <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-[#64748B]">
                          Exam Version
                        </p>
                      </div>
                      <div>
                        <p className="text-[12px] font-bold text-[#111827]">{formattedDate}</p>
                        <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-[#64748B]">
                          Date
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[12px] font-bold text-[#111827]">
                          {numericCertId}
                        </p>
                        <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-[#64748B]">
                          Certification ID
                        </p>
                      </div>
                      {isPaid && (
                        <div>
                          <p className="text-[11px] font-bold text-[#B45309]">
                            Valid 2 Years{expiryDate ? ` (Until ${expiryDate})` : ""}
                          </p>
                          <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-[#64748B]">
                            Renewal · Retake Exam
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Signatures + Brand + Footer Verification Line */}
                <div className="mt-6">
                  <div className="flex flex-wrap items-end justify-between gap-6">
                    <div className="flex flex-wrap items-end gap-10 sm:gap-14">
                      {/* Signature 1: Expert Validator */}
                      <div>
                        <svg viewBox="0 0 150 42" className="h-9 w-36 text-[#0F172A]">
                          <path
                            d="M8,32 C22,12 30,8 34,26 C38,38 50,14 62,22 C74,30 85,12 96,24 C108,32 122,18 140,22"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="border-t border-[#CBD5E1] pt-1">
                          <span className="text-[11px] font-bold text-[#111827]">{issuerName}</span>
                          <span className="ml-2 text-[9px] font-medium uppercase tracking-wider text-[#64748B]">
                            Expert Validator · SkillSync
                          </span>
                        </div>
                      </div>

                      {/* Signature 2: Credential Board */}
                      <div>
                        <svg viewBox="0 0 150 42" className="h-9 w-36 text-[#0F172A]">
                          <path
                            d="M10,28 C25,18 32,32 45,20 C58,10 66,30 82,22 C96,15 112,28 138,24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="border-t border-[#CBD5E1] pt-1">
                          <span className="text-[11px] font-bold text-[#111827]">SkillSync Board</span>
                          <span className="ml-2 text-[9px] font-medium uppercase tracking-wider text-[#64748B]">
                            Head of Credential Verification
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom-right SkillSync Seal */}
                    <div className="flex items-center gap-2">
                      <svg viewBox="0 0 40 40" className="h-9 w-9">
                        <path
                          d="M20,3 L34,9 V20 C34,29 28,35 20,38 C12,35 6,29 6,20 V9 Z"
                          fill="none"
                          stroke="#9D174D"
                          strokeWidth="2.5"
                        />
                        <circle cx="20" cy="18" r="4" fill="#6B21A8" />
                        <path d="M16,25 L20,21 L24,25" stroke="#DC2626" strokeWidth="2.2" fill="none" />
                      </svg>
                      <div className="leading-tight">
                        <p className="text-[13px] font-extrabold text-[#111827]">SkillSync</p>
                        <p className="text-[11px] font-semibold text-[#64748B]">Verified</p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 border-t border-[#F1F5F9] pt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    TO VERIFY VISIT https://skillsync-home.vercel.app/u/{username || "verify"} | CERTIFICATION ID {numericCertId}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
