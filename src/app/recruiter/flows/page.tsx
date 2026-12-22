"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, Eye, Plus, Trash2, X } from "lucide-react";
import { SearchInput } from "@/components/search-input";
import { FlowViewInsideModal } from "@/components/flow-view-inside-modal";
import { createClient } from "@/lib/supabase/client";
import { Flow, SkillLevel, SubmissionLinkType, TRACK_OPTIONS } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";
import { FlowCard } from "@/components/flow-card";
import { CollapsibleListSection, CollapsibleTagRow } from "@/components/collapsible-list";

interface StepDraft {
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

export default function RecruiterFlowsPage() {
  const [flows, setFlows] = useState<Flow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<number>(0);
  const [previewFlow, setPreviewFlow] = useState<Flow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingFlowId, setEditingFlowId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [badgeName, setBadgeName] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [subSkill, setSubSkill] = useState("React & UI");
  const [description, setDescription] = useState("");
  const [linkType, setLinkType] = useState<SubmissionLinkType>("github");
  const [passThreshold, setPassThreshold] = useState(80);
  const [requiredTags, setRequiredTags] = useState<string[]>([]);
  const [steps, setSteps] = useState<StepDraft[]>([
    { title: "Module 1: Core Role Foundations", level: "beginner", resource_label: "roadmap.sh", resource_url: "https://roadmap.sh", description: "Master the fundamentals our team looks for." },
  ]);
  const [mcqs, setMcqs] = useState<McqDraft[]>([
    { question: "", optionsText: "Option A, Option B, Option C, Option D", correct_answer: "Option A" },
  ]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("flows")
      .select("*")
      .eq("is_recruiter_designed", true)
      .order("created_at", { ascending: false });
    setFlows((data as Flow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const openCreate = () => {
    setEditingFlowId(null);
    setTitle("");
    setBadgeName("");
    setTrack(TRACK_OPTIONS[0].id);
    setSubSkill("React & UI");
    setDescription("");
    setLinkType("github");
    setPassThreshold(80);
    setRequiredTags([]);
    setSteps([
      { title: "Module 1: Core Role Foundations", level: "beginner", resource_label: "roadmap.sh", resource_url: "https://roadmap.sh", description: "Master the fundamentals our team looks for." },
    ]);
    setMcqs([
      { question: "", optionsText: "Option A, Option B, Option C, Option D", correct_answer: "Option A" },
    ]);
    setSaveError(null);
    setDrawerOpen(true);
  };

  const openEdit = async (flow: Flow) => {
    const supabase = createClient();
    const [{ data: stepRows }, { data: mcqRows }] = await Promise.all([
      supabase.from("flow_steps").select("*").eq("flow_id", flow.id).order("step_order"),
      supabase.from("flow_mcqs").select("*").eq("flow_id", flow.id),
    ]);

    setEditingFlowId(flow.id);
    setTitle(flow.title);
    setBadgeName(flow.badge_name);
    setTrack(flow.track || TRACK_OPTIONS[0].id);
    setSubSkill(flow.sub_skill || "General");
    setDescription(flow.description || "");
    setLinkType(flow.submission_link_type);
    setPassThreshold(flow.pass_threshold || 80);
    setRequiredTags(flow.required_tags || []);
    setSteps(
      stepRows && stepRows.length > 0
        ? stepRows.map((s) => ({
            title: s.title,
            level: s.level as SkillLevel,
            resource_label: s.resource_label,
            resource_url: s.resource_url,
            description: s.description || "",
          }))
        : [{ title: "", level: "beginner", resource_label: "", resource_url: "", description: "" }]
    );
    setMcqs(
      mcqRows && mcqRows.length > 0
        ? mcqRows.map((m) => ({
            question: m.question,
            optionsText: ((m.options_json as string[]) || []).join(", "),
            correct_answer: m.correct_answer,
          }))
        : [{ question: "", optionsText: "Option A, Option B, Option C, Option D", correct_answer: "Option A" }]
    );
    setSaveError(null);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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

    let flowId = editingFlowId;
    if (flowId) {
      await supabase
        .from("flows")
        .update({
          title: title.trim(),
          badge_name: badgeName.trim(),
          track,
          sub_skill: subSkill.trim(),
          description: description.trim(),
          submission_link_type: linkType,
          pass_threshold: Number(passThreshold) || 80,
          required_tags: requiredTags,
          is_recruiter_designed: true,
        })
        .eq("id", flowId);
      await supabase.from("flow_steps").delete().eq("flow_id", flowId);
      await supabase.from("flow_mcqs").delete().eq("flow_id", flowId);
    } else {
      const { data: inserted, error: insErr } = await supabase
        .from("flows")
        .insert({
          author_id: user.id,
          title: title.trim(),
          slug: cleanSlug,
          badge_name: badgeName.trim(),
          track,
          sub_skill: subSkill.trim(),
          description: description.trim(),
          submission_link_type: linkType,
          pass_threshold: Number(passThreshold) || 80,
          required_tags: requiredTags,
          is_recruiter_designed: true,
          status: "published",
        })
        .select("id")
        .single();
      if (insErr) {
        setSaveError(insErr.message);
        setSaving(false);
        return;
      }
      flowId = inserted?.id || null;
    }

    if (flowId) {
      const validSteps = steps.filter((s) => s.title.trim() && s.resource_url.trim());
      if (validSteps.length > 0) {
        await supabase.from("flow_steps").insert(
          validSteps.map((s, idx) => ({
            flow_id: flowId,
            step_order: idx + 1,
            level: s.level,
            title: s.title.trim(),
            resource_label: s.resource_label.trim() || "Docs",
            resource_url: s.resource_url.trim(),
            description: s.description.trim(),
          }))
        );
      }

      const validMcqs = mcqs.filter((m) => m.question.trim() && m.correct_answer.trim());
      if (validMcqs.length > 0) {
        await supabase.from("flow_mcqs").insert(
          validMcqs.map((m) => ({
            flow_id: flowId,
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
    }

    setSaving(false);
    setDrawerOpen(false);
    await load();
  };

  const toggleStatus = async (flow: Flow) => {
    const next = flow.status === "published" ? "draft" : "published";
    const supabase = createClient();
    await supabase.from("flows").update({ status: next }).eq("id", flow.id);
    await load();
  };

  const deleteFlow = async (flow: Flow) => {
    const supabase = createClient();
    await supabase.from("flows").delete().eq("id", flow.id);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading recruiter flows...</p>;

  const allTags = Array.from(new Set(flows.flatMap((f) => f.required_tags || []))).sort();
  const visibleFlows = flows.filter((f) => {
    if (tierFilter && (f.level_tier ?? 1) !== tierFilter) return false;
    if (selectedTag && !(f.required_tags || []).includes(selectedTag)) return false;
    const q = searchQuery.trim().toLowerCase();
    if (
      q &&
      !f.title.toLowerCase().includes(q) &&
      !f.description.toLowerCase().includes(q) &&
      !(f.required_tags || []).some((t) => t.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Sponsored Flows ({visibleFlows.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Create role-specific prep flows for candidates. Flows you create are highlighted in Gold across SkillSync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search flows or tags..."
            inputClassName="h-8 w-48"
          />
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(Number(e.target.value))}
            className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
          >
            <option value={0}>All Tiers</option>
            <option value={1}>Beginner</option>
            <option value={2}>Intermediate</option>
            <option value={3}>Advanced</option>
          </select>
          <Link
            href="/recruiter/flows/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Plus className="h-3.5 w-3.5" /> New Sponsored Flow
          </Link>
        </div>
      </div>

      <CollapsibleTagRow
        tags={allTags}
        initialCount={7}
        selectedTag={selectedTag ?? undefined}
        onSelect={(t) => setSelectedTag((prev) => (prev === t ? null : t))}
      />

      {visibleFlows.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          {flows.length === 0
            ? 'No recruiter-sponsored flows yet. Click "New Sponsored Flow" to publish a hiring prep path.'
            : "No matching sponsored flows. Try clearing filters."}
        </div>
      ) : (
        <CollapsibleListSection
          items={visibleFlows}
          limit={6}
          renderItems={(items) => (
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((flow) => (
                <FlowCard
                  key={flow.id}
                  flow={flow}
                  footer={
                    <div className="space-y-2">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span
                          className={`rounded-full px-2 py-0.5 uppercase ${
                            flow.status === "published"
                              ? "bg-[#27A644]/15 text-[#27A644]"
                              : "bg-[#F0BF00]/15 text-[#F0BF00]"
                          }`}
                        >
                          {flow.status}
                        </span>
                        <span className="text-[var(--text-faint)]">Gate {flow.pass_threshold}%</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleStatus(flow)}
                          className="h-8 flex-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                        >
                          {flow.status === "published" ? "Draft" : "Publish"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewFlow(flow)}
                          title="Preview syllabus"
                          className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                        >
                          <Eye className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(flow)}
                          className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFlow(flow)}
                          title="Remove flow"
                          className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#EB5757]/30 px-2.5 text-[12px] text-[#EB5757] hover:bg-[#EB5757]/10"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        />
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[540px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-[18px] font-semibold">
                {editingFlowId ? "Edit Sponsored Flow" : "Create Sponsored Flow"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Flow Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Northstar Frontend Prep"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Badge Name</label>
                  <input
                    type="text"
                    required
                    value={badgeName}
                    onChange={(e) => setBadgeName(e.target.value)}
                    placeholder="e.g. Northstar Ready"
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
                  <label className="mb-1 block text-[12px] font-medium">Link Type</label>
                  <select
                    value={linkType}
                    onChange={(e) => setLinkType(e.target.value as SubmissionLinkType)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                  >
                    <option value="github">GitHub</option>
                    <option value="figma">Figma</option>
                    <option value="url">Live URL</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Pass Gate %</label>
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
                <label className="mb-1 block text-[12px] font-medium">Description</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">Required Tags</label>
                <TagPicker selected={requiredTags} onChange={setRequiredTags} />
              </div>

              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Modules ({steps.length})</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSteps((p) => [
                        ...p,
                        { title: "", level: "intermediate", resource_label: "Docs", resource_url: "https://roadmap.sh", description: "" },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Add Module
                  </button>
                </div>
                {steps.map((s, idx) => (
                  <div key={idx} className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <input
                      type="text"
                      placeholder={`Module ${idx + 1} title`}
                      value={s.title}
                      onChange={(e) =>
                        setSteps((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="url"
                        placeholder="Resource URL"
                        value={s.resource_url}
                        onChange={(e) =>
                          setSteps((p) => p.map((x, i) => (i === idx ? { ...x, resource_url: e.target.value } : x)))
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                      <input
                        type="text"
                        placeholder="Resource Label"
                        value={s.resource_label}
                        onChange={(e) =>
                          setSteps((p) => p.map((x, i) => (i === idx ? { ...x, resource_label: e.target.value } : x)))
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Final Test MCQs ({mcqs.length})</span>
                  <button
                    type="button"
                    onClick={() =>
                      setMcqs((p) => [
                        ...p,
                        { question: "", optionsText: "Option A, Option B, Option C, Option D", correct_answer: "Option A" },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Add MCQ
                  </button>
                </div>
                {mcqs.map((m, idx) => (
                  <div key={idx} className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <input
                      type="text"
                      placeholder={`Question ${idx + 1}`}
                      value={m.question}
                      onChange={(e) =>
                        setMcqs((p) => p.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Comma-separated options"
                      value={m.optionsText}
                      onChange={(e) =>
                        setMcqs((p) => p.map((x, i) => (i === idx ? { ...x, optionsText: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Exact correct answer"
                      value={m.correct_answer}
                      onChange={(e) =>
                        setMcqs((p) => p.map((x, i) => (i === idx ? { ...x, correct_answer: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                    />
                  </div>
                ))}
              </div>

              {saveError && (
                <p className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-2.5 text-[12px] text-[#EB5757]">
                  {saveError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[13px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Flow"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <FlowViewInsideModal
        flow={previewFlow}
        onClose={() => setPreviewFlow(null)}
      />
    </div>
  );
}
