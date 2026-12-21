"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Lock, Plus, Trash2 } from "lucide-react";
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

export default function ExpertNewFlowWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pubCount, setPubCount] = useState(0);
  const [revCount, setRevCount] = useState(0);

  useEffect(() => {
    const checkPop = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const [{ count: fCnt }, { count: rCnt }] = await Promise.all([
        supabase
          .from("flows")
          .select("id", { count: "exact", head: true })
          .eq("author_id", user.id)
          .eq("status", "published"),
        supabase
          .from("submissions")
          .select("id", { count: "exact", head: true })
          .eq("reviewer_id", user.id)
          .eq("status", "approved"),
      ]);
      setPubCount(fCnt || 0);
      setRevCount(rCnt || 0);
    };
    queueMicrotask(() => {
      void checkPop();
    });
  }, []);

  const paidUnlocked = pubCount >= 2 && revCount >= 3;

  // Step 1: Basics & Tags
  const [title, setTitle] = useState("");
  const [badgeName, setBadgeName] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [subSkill, setSubSkill] = useState("React & UI");
  const [levelTier, setLevelTier] = useState(1);
  const [isPaid, setIsPaid] = useState(false);
  const [priceUsd, setPriceUsd] = useState(19);
  const [linkType, setLinkType] = useState<SubmissionLinkType>("github");
  const [description, setDescription] = useState("");
  const [requiredTags, setRequiredTags] = useState<string[]>([]);

  // Step 2: Modules
  const [modules, setModules] = useState<ModuleDraft[]>([
    {
      title: "Module 1: True Foundations",
      level: "beginner",
      resource_label: "roadmap.sh",
      resource_url: "https://roadmap.sh",
      description: "Core mental model and beginner building blocks.",
    },
    {
      title: "Module 2: Practical Patterns & Tooling",
      level: "intermediate",
      resource_label: "Official Docs",
      resource_url: "https://developer.mozilla.org",
      description: "Hands-on workflow and real-world conventions.",
    },
  ]);

  // Step 3: Final Test & Project Brief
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
    "Clean GitHub repository with README\nFollow module patterns & handle edge cases"
  );
  const [deliverablesText, setDeliverablesText] = useState(
    "Submission URL (GitHub / Figma / Live)\nWritten architecture explanation"
  );

  const handlePublish = async (status: "draft" | "published") => {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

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
        title: title.trim(),
        slug: cleanSlug,
        badge_name: badgeName.trim() || `${title.trim()} Verified`,
        track,
        sub_skill: subSkill.trim() || "General",
        level_tier: levelTier,
        is_expert_designed: true,
        is_paid: isPaid,
        price_usd: isPaid ? priceUsd : 0,
        description: description.trim(),
        project_title: projectTitle.trim() || `${title.trim()} — Capstone Project`,
        project_brief: projectBrief.trim() || description.trim(),
        project_requirements: requirementsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        expected_deliverables: deliverablesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        submission_link_type: linkType,
        required_tags: requiredTags,
        pass_threshold: passThreshold,
        status,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      setError(insErr?.message || "Failed to create flow.");
      setSaving(false);
      return;
    }

    const validSteps = modules.filter((m) => m.title.trim() && m.resource_url.trim());
    if (validSteps.length > 0) {
      await supabase.from("flow_steps").insert(
        validSteps.map((s, idx) => ({
          flow_id: inserted.id,
          step_order: idx + 1,
          level: s.level,
          title: s.title.trim(),
          resource_label: s.resource_label.trim() || "Resource",
          resource_url: s.resource_url.trim(),
          description: s.description.trim(),
        }))
      );
    }

    const validMcqs = mcqs.filter((m) => m.question.trim() && m.correct_answer.trim());
    if (validMcqs.length > 0) {
      await supabase.from("flow_mcqs").insert(
        validMcqs.map((m) => ({
          flow_id: inserted.id,
          step_id: null,
          question: m.question.trim(),
          options_json: m.optionsText
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean),
          correct_answer: m.correct_answer.trim(),
        }))
      );
    }

    router.push("/expert/flows");
  };

  const previewFlow: Flow = {
    id: "preview",
    author_id: null,
    title: title || "Untitled Flow",
    slug: "preview",
    badge_name: badgeName || "Verified Badge",
    track,
    sub_skill: subSkill,
    level_tier: levelTier,
    is_expert_designed: true,
    is_paid: isPaid,
    price_usd: isPaid ? priceUsd : 0,
    description: description || "Flow description preview...",
    submission_link_type: linkType,
    required_tags: requiredTags,
    pass_threshold: passThreshold,
    status: "published",
    created_at: new Date().toISOString(),
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#D946EF]">
            Expert Flow Creator (4-Step Wizard)
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
            Create New Learning Flow
          </h1>
        </div>
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px]">
          Step {step} of 4
        </span>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-4 gap-2">
        {[
          [1, "1. Basics & Tags"],
          [2, "2. Modules"],
          [3, "3. Test & Project"],
          [4, "4. Review"],
        ].map(([num, label]) => (
          <button
            key={num}
            type="button"
            onClick={() => setStep(num as 1 | 2 | 3 | 4)}
            className={`rounded-[8px] border px-3 py-2 text-left text-[12px] font-medium transition ${
              step === num
                ? "border-[#D946EF]/60 bg-[#D946EF]/10 text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        {step === 1 && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium">Flow Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Next.js Production Patterns"
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">Verified Badge Name *</label>
                <input
                  type="text"
                  value={badgeName}
                  onChange={(e) => setBadgeName(e.target.value)}
                  placeholder="e.g. Next.js Verified"
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium">Track</label>
                <select
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                >
                  {TRACK_OPTIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">Level Tier</label>
                <select
                  value={levelTier}
                  onChange={(e) => setLevelTier(Number(e.target.value))}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                >
                  <option value={1}>Level 1 (Beginner)</option>
                  <option value={2}>Level 2 (Intermediate)</option>
                  <option value={3}>Level 3 (Advanced)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">Submission Type</label>
                <select
                  value={linkType}
                  onChange={(e) => setLinkType(e.target.value as SubmissionLinkType)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                >
                  <option value="github">GitHub Repo</option>
                  <option value="figma">Figma File</option>
                  <option value="url">Live URL</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium">Sub-Skill</label>
                <input
                  type="text"
                  value={subSkill}
                  onChange={(e) => setSubSkill(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">Pricing</label>
                <select
                  value={isPaid ? "paid" : "free"}
                  onChange={(e) => {
                    if (e.target.value === "paid" && !paidUnlocked) return;
                    setIsPaid(e.target.value === "paid");
                  }}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                >
                  <option value="free">Free</option>
                  <option value="paid" disabled={!paidUnlocked}>
                    {paidUnlocked ? "Paid" : "Paid (Locked)"}
                  </option>
                </select>
                {!paidUnlocked && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-[#F59E0B]">
                    <Lock className="h-3 w-3 shrink-0" />
                    Unlocks at 2 published flows ({pubCount}/2) &amp; 3 approved reviews ({revCount}/3)
                  </p>
                )}
              </div>
              {isPaid && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Price (USD)</label>
                  <input
                    type="number"
                    min={1}
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px]"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium">Description *</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will the candidate master in this flow?"
                className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium">
                Required Tags (Canonical + Manual Mode)
              </label>
              <TagPicker selected={requiredTags} onChange={setRequiredTags} />
            </div>
          </>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Learning Modules ({modules.length})</h2>
              <button
                type="button"
                onClick={() =>
                  setModules((p) => [
                    ...p,
                    {
                      title: `Module ${p.length + 1}: `,
                      level: "intermediate",
                      resource_label: "Official Docs",
                      resource_url: "https://roadmap.sh",
                      description: "",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Module
              </button>
            </div>

            {modules.map((m, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[var(--text-faint)]">
                    Module {idx + 1}
                  </span>
                  {modules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setModules((p) => p.filter((_, i) => i !== idx))}
                      className="text-[var(--text-faint)] hover:text-[#EB5757]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Module title"
                    value={m.title}
                    onChange={(e) =>
                      setModules((p) =>
                        p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] sm:col-span-2"
                  />
                  <select
                    value={m.level}
                    onChange={(e) =>
                      setModules((p) =>
                        p.map((x, i) =>
                          i === idx ? { ...x, level: e.target.value as SkillLevel } : x
                        )
                      )
                    }
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 text-[12px]"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Resource Label (e.g. YouTube: Fireship)"
                    value={m.resource_label}
                    onChange={(e) =>
                      setModules((p) =>
                        p.map((x, i) => (i === idx ? { ...x, resource_label: e.target.value } : x))
                      )
                    }
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                  <input
                    type="url"
                    placeholder="https://..."
                    value={m.resource_url}
                    onChange={(e) =>
                      setModules((p) =>
                        p.map((x, i) => (i === idx ? { ...x, resource_url: e.target.value } : x))
                      )
                    }
                    className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Short description of what this module teaches..."
                  value={m.description}
                  onChange={(e) =>
                    setModules((p) =>
                      p.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                    )
                  }
                  className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                />
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-3">
              <h2 className="text-[15px] font-semibold">Project Assignment Brief (Shown After 80% Exam)</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Project Title</label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="e.g. Multi-Tenant Dashboard App"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Final Pass Gate %</label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={passThreshold}
                    onChange={(e) => setPassThreshold(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium">Project Brief</label>
                <textarea
                  rows={2}
                  value={projectBrief}
                  onChange={(e) => setProjectBrief(e.target.value)}
                  placeholder="Explain clearly what the candidate must build and prove..."
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Requirements (1 per line)</label>
                  <textarea
                    rows={3}
                    value={requirementsText}
                    onChange={(e) => setRequirementsText(e.target.value)}
                    className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2 font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Expected Deliverables (1 per line)</label>
                  <textarea
                    rows={3}
                    value={deliverablesText}
                    onChange={(e) => setDeliverablesText(e.target.value)}
                    className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2 font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold">Final Test MCQs ({mcqs.length})</h2>
                <button
                  type="button"
                  onClick={() =>
                    setMcqs((p) => [
                      ...p,
                      {
                        question: "",
                        optionsText: "Option A, Option B, Option C, Option D",
                        correct_answer: "Option A",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add MCQ
                </button>
              </div>
              {mcqs.map((m, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <input
                    type="text"
                    placeholder={`Question ${idx + 1}`}
                    value={m.question}
                    onChange={(e) =>
                      setMcqs((p) =>
                        p.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x))
                      )
                    }
                    className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                  <input
                    type="text"
                    placeholder="Comma-separated options"
                    value={m.optionsText}
                    onChange={(e) =>
                      setMcqs((p) =>
                        p.map((x, i) => (i === idx ? { ...x, optionsText: e.target.value } : x))
                      )
                    }
                    className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                  <input
                    type="text"
                    placeholder="Exact correct answer"
                    value={m.correct_answer}
                    onChange={(e) =>
                      setMcqs((p) =>
                        p.map((x, i) => (i === idx ? { ...x, correct_answer: e.target.value } : x))
                      )
                    }
                    className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-[15px] font-semibold">Live Card Preview (TryHackMe / HTB Style)</h2>
            <div className="max-w-sm">
              <FlowCard
                flow={previewFlow}
                moduleCount={modules.length}
                footer={
                  <span className="inline-flex h-8 w-full items-center justify-center rounded-[6px] bg-[var(--btn-primary-bg)] text-[12px] font-medium text-[var(--btn-primary-fg)]">
                    Start Flow →
                  </span>
                }
              />
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
            {error}
          </p>
        )}

        {/* Footer Wizard Controls */}
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
            className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-[var(--border)] px-3.5 text-[12px] font-medium disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
              >
                Next Step <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={saving || !title.trim()}
                  onClick={() => handlePublish("draft")}
                  className="h-9 rounded-[6px] border border-[var(--border-strong)] px-3.5 text-[12px] font-medium disabled:opacity-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={saving || !title.trim()}
                  onClick={() => handlePublish("published")}
                  className="inline-flex h-9 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" /> Publish Flow
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
