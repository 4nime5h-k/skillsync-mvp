"use client";

import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { UserRole } from "@/lib/types";

interface TourStep {
  title: string;
  body: string;
}

const TOUR_BY_ROLE: Record<UserRole, TourStep[]> = {
  candidate: [
    {
      title: "1. Diagnose & Focus (Max 3 Flows)",
      body: "Start with your 25-question screening, then enroll in up to 3 active flows. Steps use free external resources plus a mandatory 80% practical MCQ gate.",
    },
    {
      title: "2. Submit Real Proof with Tags",
      body: "Submit your Figma, GitHub, or live URL along with a written explanation and skills selected via the expandable Tag Picker.",
    },
    {
      title: "3. Unlock Badge-Gated Jobs",
      body: "Human Expert Validators review your work and award Verified Badges. Badges unlock matching jobs and appear on your public /u/username showcase.",
    },
  ],
  expert: [
    {
      title: "1. Zero Beginner Noise",
      body: "Only candidates who pass your 80% practical MCQ gate and 50%+ tag filter reach your Review Queue.",
    },
    {
      title: "2. Approve & ★ Refer Finalists",
      body: "Review links and explanations in one click. Approve to issue a Verified Badge, and optionally ★ Refer standout builders directly to Recruiter jobs.",
    },
    {
      title: "3. Curate Flows Without Recording Videos",
      body: "Use My Flows to organize free external links, practical MCQs, and required tags for your domain.",
    },
  ],
  recruiter: [
    {
      title: "1. Post Badge-Gated Roles",
      body: "Require specific SkillSync Verified Badges and skill tags so only proven builders can apply.",
    },
    {
      title: "2. Review ★ Referred & Matched Candidates",
      body: "Your Kanban Pipeline pins Expert-referred candidates at the top, followed by highest tag-match percentage.",
    },
    {
      title: "3. Hire & Rate Validator Quality",
      body: "Moving a candidate notifies them immediately. Moving to Hired lets you rate Validator flow quality.",
    },
  ],
};

export function OnboardingTour({
  role,
  open,
  onClose,
}: {
  role: UserRole;
  open: boolean;
  onClose: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  if (!open) return null;

  const steps = TOUR_BY_ROLE[role];
  const current = steps[stepIdx] || steps[0];
  const isLast = stepIdx >= steps.length - 1;

  const handleFinish = () => {
    setStepIdx(0);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
            Quick Tour · {stepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={handleFinish}
            aria-label="Skip tour"
            className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-3 text-[16px] font-semibold text-[var(--text)]">{current.title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-muted)]">
          {current.body}
        </p>

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={handleFinish}
            className="text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? handleFinish() : setStepIdx((i) => i + 1))}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition hover:opacity-90"
            >
              {isLast ? "Get started" : "Next"}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
