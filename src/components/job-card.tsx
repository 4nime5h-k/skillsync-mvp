"use client";

import { Briefcase, Building2, MapPin } from "lucide-react";
import { BadgeEmblem } from "./badge-emblem";
import { ExpandableText } from "./expandable-text";

export interface JobCardData {
  id: string;
  title: string;
  company: string;
  location: string;
  employment_type: string;
  salary_range?: string;
  description: string;
  required_badges?: string[];
  required_tags?: string[];
  status?: "open" | "closed";
}

interface JobCardProps {
  job: JobCardData;
  earnedBadges?: Set<string>;
  footer: React.ReactNode;
}

export function JobCard({ job, earnedBadges, footer }: JobCardProps) {
  return (
    <div className="flex flex-col justify-between overflow-hidden rounded-[12px] border border-[#F59E0B]/45 bg-[var(--surface)] transition hover:border-[#F59E0B]/70">
      <div>
        {/* Gold Recruiter Header Strip */}
        <div
          className="relative flex h-11 items-center justify-between overflow-hidden border-b border-[var(--border)] px-4"
          style={{
            background: "linear-gradient(135deg, rgba(245,158,11,0.16) 0%, transparent 72%)",
          }}
        >
          <span className="relative z-10 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#F59E0B]">
            Recruiter Direct
          </span>
          <div className="relative z-10 flex items-center gap-1.5">
            {job.status && (
              <span
                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                  job.status === "open"
                    ? "border-[#27A644]/40 bg-[#27A644]/15 text-[#27A644]"
                    : "border-[var(--border)] bg-[var(--bg)]/85 text-[var(--text-muted)]"
                }`}
              >
                {job.status}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--bg)]/85 px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              <Briefcase className="h-3 w-3" /> {job.employment_type}
            </span>
            {job.salary_range && (
              <span className="rounded-[5px] bg-[#10B981]/15 px-2 py-0.5 font-mono text-[10px] font-medium text-[#10B981]">
                {job.salary_range}
              </span>
            )}
          </div>
        </div>

        <div className="p-5 pt-4">
          {/* Job Title & Posted By / Location */}
          <h2 className="text-[16px] font-semibold leading-snug">{job.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)]">
              <Building2 className="h-3 w-3" /> {job.company}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {job.location}
            </span>
          </div>

          {/* Short Clamped Description */}
          <ExpandableText text={job.description} lines={2} className="mt-2" />

          {/* Required Verified Badges */}
          {(job.required_badges || []).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(job.required_badges || []).map((b) => {
                const has = earnedBadges ? earnedBadges.has(b) : false;
                return has ? (
                  <BadgeEmblem key={b} badgeName={b} compact />
                ) : (
                  <span
                    key={b}
                    className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                  >
                    Requires: {b}
                  </span>
                );
              })}
            </div>
          )}

          {/* Tags Below */}
          {(job.required_tags || []).length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {(job.required_tags || []).map((t) => (
                <span
                  key={t}
                  className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-faint)]"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--border)] px-5 py-3.5">{footer}</div>
    </div>
  );
}
