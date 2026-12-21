"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow, SkillLevel, SubmissionLinkType, TRACK_OPTIONS } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";
import { FlowCard } from "@/components/flow-card";

interface ModuleDraft {
  title: string;
  level: SkillLevel;
  resource_label: string;
  resource_url: string;
  description: string;
}

interface McqDraft {
  question: string;
  optionsText: string;
  correct_answer: string;
}

export default function RecruiterNewFlowWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [badgeName, setBadgeName] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [subSkill, setSubSkill] = useState("Role Readiness");
  const [levelTier, setLevelTier] = useState(2);
  const [linkType, setLinkType] = useState<SubmissionLinkType>("github");
  const [description, setDescription] = useState("");
  const [requiredTags, setRequiredTags] = useState<string[]>([]);

  const [modules, setModules] = useState<ModuleDraft[]>([
    {
      title: "Module 1: Core Role Foundations",
      level: "beginner",
      resource_label: "roadmap.sh",
      resource_url: "https://roadmap.sh",
      description: "Master the fundamentals our engineering team evaluates.",
    },
    {
      title: "Module 2: Production Patterns & Testing",
      level: "intermediate",
      resource_label: "Official Docs",
      resource_url: "https://developer.mozilla.org",
      description: "Real-world architecture and clean error handling.",
    },
  ]);

  const [passThreshold, setPassThreshold] = useState(80);
  const [mcqs, setMcqs] = useState<McqDraft[]>([
    {
      question: "",
      optionsText: "Option A, Option B, Option C, Option D",
      correct_answer: "Option A",
    },
  ]);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectBrief, setProjectBrief] = useState("");
  const [requirementsText, setRequirementsText] = useState(
    "Clean GitHub repository with README\nAutomated tests & edge-case handling"
  );
  const [deliverablesText, setDeliverablesText] = useState(
    "Submission URL (GitHub / Live Deployment)\nArchitecture & trade-offs summary"
  );

  const handlePublish = async (status: "draft" | "published") => {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setSaving(false);
      return;
    }

    const cleanSlug =
      title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      Date.now().toString().slice(-4);

    const { data: inserted, error: insErr } = await supabase
      .from("flows")
      .insert({
        author_id: user.id,
        is_recruiter_designed: true,
        title: title.trim(),
        slug: cleanSlug,
        badge_name: badgeName.trim() || `${title.trim()} Verified`,
        track,
        sub_skill: subSkill.trim() || "General",
        level_tier: levelTier,
        description: description.trim(),
        submission_link_type: linkType,
        pass_threshold: Number(passThreshold) || 80,
        required_tags: requiredTags,
        project_title: projectTitle.trim() || null,
        project_brief: projectBrief.trim() || null,
        project_requirements: requirementsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        expected_deliverables: deliverablesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        status,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      setError(insErr?.message || "Failed to save sponsored flow.");
      setSaving(false);
      return;
    }

    if (modules.length > 0) {
      await supabase.from("flow_steps").insert(
        modules.map((m, idx) => ({
          flow_id: inserted.id,
          step_order: idx + 1,
          level: m.level,
          title: m.title.trim(),
          resource_label: m.resource_label.trim(),
          resource_url: m.resource_url.trim(),
          description: m.description.trim(),
        }))
      );
    }

    const validMcqs = mcqs
      .filter((m) => m.question.trim())
      .map((m) => {
        const opts = m.optionsText
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean);
        return {
          flow_id: inserted.id,
          question: m.question.trim(),
          options_json: opts,
          correct_answer: m.correct_answer.trim() || opts[0] || "",
        };
      });

    if (validMcqs.length > 0) {
      await supabase.from("flow_mcqs").insert(validMcqs);
    }

    setSaving(false);
    router.push("/recruiter/flows");
  };

  const previewFlow: Flow = {
    id: "preview",
    author_id: null,
    is_recruiter_designed: true,
    slug: "preview",
    title: title || "Sponsored Engineering Flow",
    description: description || "Role-aligned prep path created by your hiring team.",
    badge_name: badgeName || "Sponsored Verified",
    track,
    sub_skill: subSkill,
    level_tier: levelTier,
    submission_link_type: linkType,
    required_tags: requiredTags,
    pass_threshold: passThreshold,
    status: "published",
    created_at: new Date().toISOString(),
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push("/recruiter/flows")}
          className="mb-2 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sponsored Flows
        </button>
        <div className="flex items-center gap-2">
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Sponsored Flow Builder
          </h1>
          <span className="rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F59E0B]">
            Recruiter Gold
          </span>
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Step {step} of 4 — Build a role-specific prep flow highlighted in Gold across SkillSync.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { n: 1, label: "1. Basics & Tags" },
          { n: 2, label: "2. Modules" },
          { n: 3, label: "3. Gate & Brief" },
          { n: 4, label: "4. Preview & Publish" },
        ].map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n as 1 | 2 | 3 | 4)}
            className={`rounded-[8px] border px-3 py-2 text-left text-[12px] font-medium transition ${
              step === s.n
                ? "border-[#F59E0B] bg-[#F59E0B]/10 text-[#F59E0B]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2.5 text-[13px] text-[#EF4444]">
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Flow Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Northstar Next.js & Auth Readiness"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Badge Name Issued on Completion
              </label>
              <input
                type="text"
                value={badgeName}
                onChange={(e) => setBadgeName(e.target.value)}
                placeholder="e.g. Northstar Frontend Verified"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Track
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2 text-[12px]"
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Sub-Skill
              </label>
              <input
                type="text"
                value={subSkill}
                onChange={(e) => setSubSkill(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Level Tier
              </label>
              <select
                value={levelTier}
                onChange={(e) => setLevelTier(Number(e.target.value))}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2 text-[12px]"
              >
                <option value={1}>Tier 1 (Beginner)</option>
                <option value={2}>Tier 2 (Intermediate)</option>
                <option value={3}>Tier 3 (Advanced)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Submission Type
              </label>
              <select
                value={linkType}
                onChange={(e) => setLinkType(e.target.value as SubmissionLinkType)}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2 text-[12px]"
              >
                <option value="github">GitHub Repo</option>
                <option value="figma">Figma URL</option>
                <option value="url">Live URL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Required Tags
            </label>
            <TagPicker selected={requiredTags} onChange={setRequiredTags} />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
            >
              Next: Modules <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Learning Modules ({modules.length})</h2>
            <button
              type="button"
              onClick={() =>
                setModules((prev) => [
                  ...prev,
                  {
                    title: `Module ${prev.length + 1}`,
                    level: "intermediate",
                    resource_label: "Docs",
                    resource_url: "https://roadmap.sh",
                    description: "",
                  },
                ])
              }
              className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-3 text-[12px]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Module
            </button>
          </div>

          <div className="space-y-3">
            {modules.map((m, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#F59E0B]">
                    Module {idx + 1}
                  </span>
                  {modules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setModules((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[11px] text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={m.title}
                    onChange={(e) =>
                      setModules((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                    placeholder="Module title"
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                  <input
                    type="text"
                    value={m.resource_label}
                    onChange={(e) =>
                      setModules((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, resource_label: e.target.value } : x))
                      )
                    }
                    placeholder="Resource label"
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                  <input
                    type="url"
                    value={m.resource_url}
                    onChange={(e) =>
                      setModules((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, resource_url: e.target.value } : x))
                      )
                    }
                    placeholder="https://..."
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                </div>
                <input
                  type="text"
                  value={m.description}
                  onChange={(e) =>
                    setModules((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                    )
                  }
                  placeholder="Short learning goal"
                  className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-9 rounded-[6px] border border-[var(--border)] px-4 text-[13px]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
            >
              Next: Gate & Brief <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Project Title (Shown After Passing 80% Gate)
              </label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g. Role-Based Billing Dashboard"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                MCQ Pass Threshold (%)
              </label>
              <input
                type="number"
                value={passThreshold}
                onChange={(e) => setPassThreshold(Number(e.target.value))}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Project Brief
            </label>
            <textarea
              rows={3}
              value={projectBrief}
              onChange={(e) => setProjectBrief(e.target.value)}
              placeholder="What candidates must build and defend..."
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Requirements (one per line)
              </label>
              <textarea
                rows={3}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 font-mono text-[12px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Expected Deliverables (one per line)
              </label>
              <textarea
                rows={3}
                value={deliverablesText}
                onChange={(e) => setDeliverablesText(e.target.value)}
                className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 font-mono text-[12px]"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">Final Gate MCQs ({mcqs.length})</span>
              <button
                type="button"
                onClick={() =>
                  setMcqs((prev) => [
                    ...prev,
                    { question: "", optionsText: "A, B, C, D", correct_answer: "A" },
                  ])
                }
                className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[11px]"
              >
                <Plus className="h-3 w-3" /> Add Question
              </button>
            </div>
            {mcqs.map((q, idx) => (
              <div key={idx} className="grid gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={q.question}
                  onChange={(e) =>
                    setMcqs((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x))
                    )
                  }
                  placeholder={`Question ${idx + 1}`}
                  className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                />
                <input
                  type="text"
                  value={q.optionsText}
                  onChange={(e) =>
                    setMcqs((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, optionsText: e.target.value } : x))
                    )
                  }
                  placeholder="Comma-separated options"
                  className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                />
                <input
                  type="text"
                  value={q.correct_answer}
                  onChange={(e) =>
                    setMcqs((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, correct_answer: e.target.value } : x))
                    )
                  }
                  placeholder="Exact correct option"
                  className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-9 rounded-[6px] border border-[var(--border)] px-4 text-[13px]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
            >
              Next: Preview <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="text-[16px] font-semibold">Live Candidate Card Preview</h2>
          <div className="max-w-sm">
            <FlowCard
              flow={previewFlow}
              moduleCount={modules.length}
              footer={<span className="text-[11px] text-[var(--text-muted)]">Sponsored by Recruiter</span>}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 pt-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-9 rounded-[6px] border border-[var(--border)] px-4 text-[13px]"
            >
              Back
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handlePublish("draft")}
                className="h-9 rounded-[6px] border border-[var(--border)] px-4 text-[13px]"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving || !title.trim()}
                onClick={() => handlePublish("published")}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
              >
                <Check className="h-4 w-4" /> {saving ? "Publishing..." : "Publish Sponsored Flow"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
