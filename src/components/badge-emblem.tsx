"use client";

import { useState } from "react";
import { CheckCircle2, Printer, X } from "lucide-react";

interface BadgeEmblemProps {
  badgeName: string;
  flowTitle?: string;
  issuerName?: string;
  awardedAt?: string;
  recipientName?: string;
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

export function BadgeEmblem({
  badgeName,
  flowTitle,
  issuerName = "Expert Validator",
  awardedAt,
  recipientName,
  isPaid = false,
  compact = false,
}: BadgeEmblemProps) {
  const [certOpen, setCertOpen] = useState(false);
  const theme = getDomainTheme(badgeName);
  const safeId = `${hashBadgeName(badgeName)}-${compact ? "c" : "f"}`;
  const gradId = `bg-${safeId}`;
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

      {/* Print-Ready Certificate Modal */}
      {certOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px] print:static print:bg-white print:p-0"
          onClick={() => setCertOpen(false)}
        >
          <div
            id="skillsync-certificate-print"
            className="w-full max-w-lg rounded-[14px] border-2 border-[var(--border-strong)] bg-[var(--surface-elevated)] p-7 shadow-2xl print:max-w-none print:rounded-none print:border-4 print:border-black print:bg-white print:text-black print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3 print:border-black/20">
              <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-faint)] print:text-black/60">
                SkillSync Verified Credential
              </span>
              <button
                type="button"
                onClick={() => setCertOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] print:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center">
                <svg className="h-20 w-20" viewBox="0 0 56 56" fill="none">
                  <defs>
                    <linearGradient id={`${gradId}-m`} x1="8" y1="4" x2="48" y2="52" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor={theme.primary} />
                      <stop offset="100%" stopColor={theme.secondary} />
                    </linearGradient>
                  </defs>
                  <CrestShape shapeIdx={theme.shapeIdx} gradId={`${gradId}-m`} primary={theme.primary} />
                  <DomainGlyph glyph={theme.glyph} color={theme.primary} />
                </svg>
              </div>
              <p
                style={{ color: theme.primary }}
                className="mt-3 font-mono text-[11px] uppercase tracking-wider"
              >
                Human-Validated Proof of Skill
              </p>
              <h2 className="mt-1 text-[22px] font-semibold">{badgeName}</h2>
              {flowTitle && (
                <p className="mt-1 text-[13px] text-[var(--text-secondary)] print:text-black/80">
                  Completed Flow: {flowTitle}
                </p>
              )}
              {recipientName && (
                <p className="mt-4 text-[14px]">
                  Awarded to <strong className="font-semibold">{recipientName}</strong>
                </p>
              )}
              <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)] print:text-black/70">
                Verified by {issuerName}
                {awardedAt ? ` on ${new Date(awardedAt).toLocaleDateString()}` : ""}
              </p>
              {isPaid && (
                <p className="mt-3 inline-block rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1 font-mono text-[11px] text-[#F59E0B] print:border-black/30 print:text-black">
                  Valid for 2 years{expiryDate ? ` (until ${expiryDate})` : ""} — retake exam to renew
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[var(--border)] pt-4 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
