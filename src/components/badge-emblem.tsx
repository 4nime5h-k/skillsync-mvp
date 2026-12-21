"use client";

import { useState } from "react";
import { CheckCircle2, Printer, X } from "lucide-react";

interface BadgeEmblemProps {
  badgeName: string;
  flowTitle?: string;
  issuerName?: string;
  awardedAt?: string;
  recipientName?: string;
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
  else if (n.includes("cloud") || n.includes("aws") || n.includes("azure")) glyph = "cloud";
  else if (n.includes("sec") || n.includes("cyber") || n.includes("owasp") || n.includes("auth")) glyph = "security";
  else if (n.includes("ai") || n.includes("ml") || n.includes("data") || n.includes("python")) glyph = "ai";
  else if (n.includes("sql") || n.includes("db") || n.includes("backend") || n.includes("api") || n.includes("system")) glyph = "data";
  else if (n.includes("android") || n.includes("kotlin") || n.includes("mobile")) glyph = "mobile";
  else if (n.includes("devops") || n.includes("docker") || n.includes("linux") || n.includes("git")) glyph = "devops";
  else if (n.includes("html") || n.includes("css") || n.includes("js") || n.includes("react") || n.includes("frontend")) glyph = "code";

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
      // Hexagon Crest
      return (
        <polygon
          points="28,3 49,15.5 49,40.5 28,53 7,40.5 7,15.5"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
    case 2:
      // Octagon Medal
      return (
        <polygon
          points="19,4 37,4 52,19 52,37 37,52 19,52 4,37 4,19"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
    case 3:
      // Diamond Emblem
      return (
        <polygon
          points="28,3 53,28 28,53 3,28"
          fill={`${primary}18`}
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
      );
    case 4:
      // Crowned Circle Seal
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
      // Classic Shield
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

function DomainGlyph({ glyph, color }: { glyph: DomainTheme["glyph"]; color: string }) {
  switch (glyph) {
    case "uiux":
      return (
        <g stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 16L36 28L28 40L20 28Z" fill={`${color}26`} />
          <circle cx="28" cy="28" r="2.5" fill={color} />
        </g>
      );
    case "code":
      return (
        <g stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M23 22L17 28L23 34" />
          <path d="M33 22L39 28L33 34" />
          <path d="M30 20L26 36" />
        </g>
      );
    case "cloud":
      return (
        <path
          d="M21 34H36C38.8 34 41 31.8 41 29C41 26.5 39.2 24.4 36.8 24C36 20.6 32.9 18 29.2 18C25.1 18 21.8 21.1 21.5 25.1C18.9 25.6 17 27.8 17 30.5C17 32.5 18.8 34 21 34Z"
          fill={`${color}28`}
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case "security":
      return (
        <g stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="21" y="25" width="14" height="11" rx="2.5" fill={`${color}28`} />
          <path d="M24 25V21.5C24 19.3 25.8 17.5 28 17.5C30.2 17.5 32 19.3 32 21.5V25" />
          <circle cx="28" cy="30.5" r="1.5" fill={color} />
        </g>
      );
    case "ai":
      return (
        <g stroke={color} strokeWidth="1.9" strokeLinecap="round">
          <circle cx="28" cy="20" r="2.2" fill={color} />
          <circle cx="20" cy="31" r="2.2" fill={color} />
          <circle cx="36" cy="31" r="2.2" fill={color} />
          <circle cx="28" cy="37" r="2.2" fill={color} />
          <path d="M28 22.2V34.8M21.8 29.6L26.5 21.5M34.2 29.6L29.5 21.5M21.8 32L26.2 35.8M34.2 32L29.8 35.8" />
        </g>
      );
    case "data":
      return (
        <g stroke={color} strokeWidth="2" fill={`${color}22`}>
          <ellipse cx="28" cy="20.5" rx="9" ry="3.2" />
          <path d="M19 20.5V34.5C19 36.3 23 37.7 28 37.7C33 37.7 37 36.3 37 34.5V20.5" />
          <path d="M19 27.5C19 29.3 23 30.7 28 30.7C33 30.7 37 29.3 37 27.5" fill="none" />
        </g>
      );
    case "mobile":
      return (
        <g stroke={color} strokeWidth="2" strokeLinecap="round">
          <rect x="21.5" y="17" width="13" height="22" rx="2.5" fill={`${color}22`} />
          <line x1="26" y1="35" x2="30" y2="35" />
        </g>
      );
    case "devops":
      return (
        <g stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="19" width="20" height="18" rx="3" fill={`${color}22`} />
          <path d="M22.5 25L26 28L22.5 31" />
          <line x1="28.5" y1="31" x2="33.5" y2="31" />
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
  compact = false,
}: BadgeEmblemProps) {
  const [certOpen, setCertOpen] = useState(false);
  const theme = getDomainTheme(badgeName);
  const safeId = `${hashBadgeName(badgeName)}-${compact ? "c" : "f"}`;
  const gradId = `bg-${safeId}`;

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
        <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={theme.primary} />
              <stop offset="100%" stopColor={theme.secondary} />
            </linearGradient>
          </defs>
          {theme.shapeIdx % 2 === 0 ? (
            <path
              d="M12 2L4 5.5V11.5C4 16.8 7.4 21.6 12 23C16.6 21.6 20 16.8 20 11.5V5.5L12 2Z"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
              fill={`${theme.primary}28`}
            />
          ) : (
            <polygon
              points="12,2 21,7 21,17 12,22 3,17 3,7"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
              fill={`${theme.primary}28`}
            />
          )}
          <path
            d="M9 12.2L11.2 14.4L15.5 9.8"
            stroke={theme.primary}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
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
              <circle cx="28" cy="28" r="14" stroke={`${theme.secondary}55`} strokeWidth="1" />
            )}
            {theme.ringIdx === 2 && (
              <polygon
                points="28,11 40,18 40,36 28,43 16,36 16,18"
                fill="none"
                stroke={`${theme.primary}55`}
                strokeWidth="1"
              />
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

      {/* Printable Certificate Modal */}
      {certOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setCertOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-faint)]">
                SkillSync Verified Credential
              </span>
              <button
                type="button"
                onClick={() => setCertOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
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
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Completed Flow: {flowTitle}
                </p>
              )}
              {recipientName && (
                <p className="mt-4 text-[14px]">
                  Awarded to <strong className="font-semibold">{recipientName}</strong>
                </p>
              )}
              <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
                Verified by {issuerName}
                {awardedAt ? ` on ${new Date(awardedAt).toLocaleDateString()}` : ""}
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[var(--border)] pt-4">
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
