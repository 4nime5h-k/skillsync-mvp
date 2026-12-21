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

export function BadgeEmblem({
  badgeName,
  flowTitle,
  issuerName = "Expert Validator",
  awardedAt,
  recipientName,
  compact = false,
}: BadgeEmblemProps) {
  const [certOpen, setCertOpen] = useState(false);

  const tierColor =
    badgeName.toLowerCase().includes("pro") || badgeName.toLowerCase().includes("systems")
      ? "#D946EF"
      : badgeName.toLowerCase().includes("cloud") || badgeName.toLowerCase().includes("security")
      ? "#38BDF8"
      : "#27A644";

  if (compact) {
    return (
      <span
        title={`Verified Badge: ${badgeName}${flowTitle ? ` — ${flowTitle}` : ""}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#27A644]/35 bg-[#27A644]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]"
      >
        <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L4 5.5V11.5C4 16.8 7.4 21.6 12 23C16.6 21.6 20 16.8 20 11.5V5.5L12 2Z"
            stroke={tierColor}
            strokeWidth="2"
            fill={`${tierColor}22`}
          />
          <path
            d="M9 12.2L11.2 14.4L15.5 9.8"
            stroke={tierColor}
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
        className="group flex w-full items-start gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition hover:border-[#27A644]/50 hover:bg-[var(--surface-elevated)]"
      >
        {/* TryHackMe / HTB / Google Skills Shield Emblem */}
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg className="h-14 w-14" viewBox="0 0 56 56" fill="none">
            <path
              d="M28 4L8 12.5V27C8 39.5 16.5 50 28 53C39.5 50 48 39.5 48 27V12.5L28 4Z"
              fill={`${tierColor}18`}
              stroke={tierColor}
              strokeWidth="2"
            />
            <polygon
              points="28,13 38,19 38,31 28,37 18,31 18,19"
              fill={`${tierColor}25`}
              stroke={tierColor}
              strokeWidth="1.5"
            />
            <path
              d="M22.5 25.5L26.5 29.5L34 21.5"
              stroke={tierColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#27A644]">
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
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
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

            <div className="my-6 flex flex-col items-center text-center">
              <svg className="h-20 w-20" viewBox="0 0 56 56" fill="none">
                <path
                  d="M28 4L8 12.5V27C8 39.5 16.5 50 28 53C39.5 50 48 39.5 48 27V12.5L28 4Z"
                  fill={`${tierColor}18`}
                  stroke={tierColor}
                  strokeWidth="2"
                />
                <path
                  d="M21 26L26 31L36 20"
                  stroke={tierColor}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <h2 className="mt-4 text-[22px] font-semibold">{badgeName}</h2>
              {recipientName && (
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Awarded to <strong>{recipientName}</strong>
                </p>
              )}
              {flowTitle && (
                <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                  For passing the 80% Practical Gate &amp; Expert Project Review in {flowTitle}
                </p>
              )}
              <p className="mt-4 font-mono text-[11px] text-[var(--text-faint)]">
                Human-Validated by {issuerName}
                {awardedAt ? ` on ${new Date(awardedAt).toLocaleDateString()}` : ""}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
              >
                <Printer className="h-3.5 w-3.5" /> Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
