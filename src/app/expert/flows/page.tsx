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

export default function ExpertFlowsPage() {
  const [flows, setFlows] = useState<Flow[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingFlowId, setEditingFlowId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [badgeName, setBadgeName] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [subSkill, setSubSkill] = useState("HTML");
  const [description, setDescription] = useState("");
  const [linkType, setLinkType] = useState<SubmissionLinkType>("github");
  const [passThreshold, setPassThreshold] = useState(80);
  const [levelTier, setLevelTier] = useState(1);
  const [isPaid, setIsPaid] = useState(false);
  const [priceUsd, setPriceUsd] = useState(19);
  const [requiredTags, setRequiredTags] = useState<string[]>([]);
  const [steps, setSteps] = useState<StepDraft[]>([
    { title: "", level: "beginner", resource_label: "", resource_url: "", description: "" },
  ]);
  const [mcqs, setMcqs] = useState<McqDraft[]>([
    { question: "", optionsText: "Option A, Option B, Option C, Option D", correct_answer: "Option A" },
  ]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [tierFilter, setTierFilter] = useState(0);
  const [previewFlow, setPreviewFlow] = useState<Flow | null>(null);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("flows")
      .select("*")
      .order("created_at", { ascending: false });
    setFlows((data as Flow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const openEdit = async (flow: Flow) => {
    const supabase = createClient();
    const [{ data: stepRows }, { data: mcqRows }] = await Promise.all([
      supabase.from("flow_steps").select("*").eq("flow_id", flow.id).order("step_order"),
      supabase.from("flow_mcqs").select("*").eq("flow_id", flow.id),
    ]);

    setEditingFlowId(flow.id);
    setTitle(flow.title);
    setSlug(flow.slug);
    setBadgeName(flow.badge_name);
    setTrack(flow.track || TRACK_OPTIONS[0].id);
    setSubSkill(flow.sub_skill || "General");
    setDescription(flow.description || "");
    setLinkType(flow.submission_link_type);
    setPassThreshold(flow.pass_threshold || 80);
    setLevelTier(flow.level_tier || 1);
    setIsPaid(Boolean(flow.is_paid));
    setPriceUsd(flow.price_usd || 19);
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
        : [{ question: "", optionsText: "Option A, Option B", correct_answer: "Option A" }]
    );
    setDrawerOpen(true);
  };

  const handleSaveFlow = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    setSaveError(null);
    const cleanSlug =
      slug.trim() ||
      `${title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}${editingFlowId ? "" : `-${Date.now().toString().slice(-4)}`}`;

    let flowId = editingFlowId;

    if (flowId) {
      const { error: updErr } = await supabase
        .from("flows")
        .update({
          title: title.trim(),
          slug: cleanSlug,
          badge_name: badgeName.trim(),
          track,
          sub_skill: subSkill.trim(),
          description: description.trim(),
          submission_link_type: linkType,
          pass_threshold: Number(passThreshold) || 80,
          level_tier: Number(levelTier) || 1,
          is_expert_designed: true,
          is_paid: isPaid,
          price_usd: isPaid ? Number(priceUsd) || 19 : 0,
          required_tags: requiredTags,
        })
        .eq("id", flowId);

      if (updErr) {
        setSaveError(updErr.message);
        setSaving(false);
        return;
      }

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
          level_tier: Number(levelTier) || 1,
          is_expert_designed: true,
          is_paid: isPaid,
          price_usd: isPaid ? Number(priceUsd) || 19 : 0,
          required_tags: requiredTags,
          status: "draft",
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
            flow_id: flowId,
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
    const supabase = createClient();
    const next = flow.status === "published" ? "draft" : "published";
    await supabase.from("flows").update({ status: next }).eq("id", flow.id);
    await load();
  };

  const deleteFlow = async (flow: Flow) => {
    const supabase = createClient();
    await supabase.from("flows").delete().eq("id", flow.id);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading flows...</p>;

  const allTags = ["All", ...Array.from(new Set(flows.flatMap((f) => f.required_tags || [])))];
  const q = searchQuery.trim().toLowerCase();
  const visibleFlows = flows.filter((f) => {
    if (tierFilter !== 0 && (f.level_tier ?? 1) !== tierFilter) return false;
    if (selectedTag !== "All" && !(f.required_tags || []).includes(selectedTag)) return false;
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Flow Builder ({visibleFlows.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Curate free external resources, 80% practical MCQs, and required skill tags.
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
            href="/expert/flows/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Plus className="h-3.5 w-3.5" /> Create Flow
          </Link>
        </div>
      </div>

      <CollapsibleTagRow
        tags={allTags}
        initialCount={7}
        selectedTag={selectedTag}
        onSelect={setSelectedTag}
      />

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

      {/* Flow Editor Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[560px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-[18px] font-semibold">
                {editingFlowId ? "Edit Flow" : "Create New Flow"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFlow} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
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
                    placeholder="e.g. TypeScript Verified"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Track</label>
                  <select
                    value={track}
                    onChange={(e) => setTrack(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                  >
                    {TRACK_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Sub-Skill</label>
                  <input
                    type="text"
                    required
                    value={subSkill}
                    onChange={(e) => setSubSkill(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="auto-generated"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Link Type</label>
                  <select
                    value={linkType}
                    onChange={(e) => setLinkType(e.target.value as SubmissionLinkType)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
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
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Level Tier</label>
                  <select
                    value={levelTier}
                    onChange={(e) => setLevelTier(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                  >
                    <option value={1}>Level 1 (Foundational)</option>
                    <option value={2}>Level 2 (Advanced)</option>
                    <option value={3}>Level 3 (Specialist)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Pricing Model</label>
                  <select
                    value={isPaid ? "paid" : "free"}
                    onChange={(e) => setIsPaid(e.target.value === "paid")}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                  >
                    <option value="free">Free (Open Access)</option>
                    <option value="paid">Paid (Expert Monetized)</option>
                  </select>
                </div>
                {isPaid && (
                  <div>
                    <label className="mb-1 block text-[12px] font-medium">Price (USD)</label>
                    <input
                      type="number"
                      min={1}
                      max={499}
                      value={priceUsd}
                      onChange={(e) => setPriceUsd(Number(e.target.value))}
                      className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] outline-none"
                    />
                  </div>
                )}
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
                <label className="mb-1.5 block text-[12px] font-medium">Required Filter Tags</label>
                <TagPicker selected={requiredTags} onChange={setRequiredTags} />
              </div>

              {/* Flow Steps */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Learning Steps ({steps.length})</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSteps((p) => [
                        ...p,
                        { title: "", level: "intermediate", resource_label: "", resource_url: "", description: "" },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Add Step
                  </button>
                </div>

                {steps.map((s, idx) => (
                  <div key={idx} className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[var(--text-faint)]">Step {idx + 1}</span>
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSteps((p) => p.filter((_, i) => i !== idx))}
                          className="text-[var(--text-muted)] hover:text-[#EB5757]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Step title"
                        value={s.title}
                        onChange={(e) =>
                          setSteps((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
                      />
                      <select
                        value={s.level}
                        onChange={(e) =>
                          setSteps((p) =>
                            p.map((x, i) => (i === idx ? { ...x, level: e.target.value as SkillLevel } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Resource label (e.g. MDN)"
                        value={s.resource_label}
                        onChange={(e) =>
                          setSteps((p) =>
                            p.map((x, i) => (i === idx ? { ...x, resource_label: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
                      />
                      <input
                        type="url"
                        placeholder="https://..."
                        value={s.resource_url}
                        onChange={(e) =>
                          setSteps((p) =>
                            p.map((x, i) => (i === idx ? { ...x, resource_url: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 font-mono text-[12px] outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Practical MCQs */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">80% Gate MCQs ({mcqs.length})</span>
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
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[var(--text-faint)]">MCQ {idx + 1}</span>
                      {mcqs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setMcqs((p) => p.filter((_, i) => i !== idx))}
                          className="text-[var(--text-muted)] hover:text-[#EB5757]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Practical question prompt"
                      value={m.question}
                      onChange={(e) =>
                        setMcqs((p) => p.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Comma-separated options"
                      value={m.optionsText}
                      onChange={(e) =>
                        setMcqs((p) => p.map((x, i) => (i === idx ? { ...x, optionsText: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Exact correct answer"
                      value={m.correct_answer}
                      onChange={(e) =>
                        setMcqs((p) => p.map((x, i) => (i === idx ? { ...x, correct_answer: e.target.value } : x)))
                      }
                      className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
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
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingFlowId ? "Save Changes" : "Create Draft Flow"}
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
