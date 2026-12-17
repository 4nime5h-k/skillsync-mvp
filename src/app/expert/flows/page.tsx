"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Domain, Flow, SkillLevel } from "@/lib/types";

interface DraftStep {
  title: string;
  level: SkillLevel;
  resource_url: string;
  resource_type: "video" | "docs" | "guide";
  task_type: "mcq" | "text" | "code";
  task_prompt: string;
}

interface DraftEndProject {
  title: string;
  description: string;
}

export default function ExpertFlowsPage() {
  const [approved, setApproved] = useState(false);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [flows, setFlows] = useState<Flow[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [domainId, setDomainId] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState<DraftStep[]>([
    {
      title: "",
      level: "beginner",
      resource_url: "",
      resource_type: "docs",
      task_type: "text",
      task_prompt: "",
    },
  ]);
  const [endProjects, setEndProjects] = useState<DraftEndProject[]>([
    { title: "", description: "" },
    { title: "", description: "" },
  ]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: prof }, { data: doms }, { data: flws }] = await Promise.all([
      supabase.from("profiles").select("approval_status").eq("id", user.id).single(),
      supabase.from("domains").select("*").order("name"),
      supabase
        .from("flows")
        .select("*, domains(name)")
        .eq("author_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    setApproved(prof?.approval_status === "approved");
    setDomains((doms as Domain[]) || []);
    if (!domainId && doms && doms.length > 0) setDomainId(doms[0].id);
    setFlows((flws as Flow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setSteps(copy);
  };

  const handleCreateFlow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approved) return;
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: newFlow } = await supabase
      .from("flows")
      .insert({
        domain_id: domainId,
        author_id: user.id,
        title: title.trim(),
        description: description.trim(),
        status: "draft",
      })
      .select()
      .single();

    if (newFlow) {
      const validSteps = steps.filter((s) => s.title.trim() && s.resource_url.trim());
      if (validSteps.length > 0) {
        await supabase.from("flow_steps").insert(
          validSteps.map((s, idx) => ({
            flow_id: newFlow.id,
            step_order: idx + 1,
            level: s.level,
            title: s.title.trim(),
            resource_url: s.resource_url.trim(),
            resource_type: s.resource_type,
            task_type: s.task_type,
            task_prompt: s.task_prompt.trim() || "Summarize what you learned in 2 sentences.",
          }))
        );
      }

      const validEps = endProjects.filter((ep) => ep.title.trim());
      if (validEps.length > 0) {
        await supabase.from("flow_end_projects").insert(
          validEps.map((ep) => ({
            flow_id: newFlow.id,
            title: ep.title.trim(),
            description: ep.description.trim(),
          }))
        );
      }
    }

    setTitle("");
    setDescription("");
    setSteps([
      {
        title: "",
        level: "beginner",
        resource_url: "",
        resource_type: "docs",
        task_type: "text",
        task_prompt: "",
      },
    ]);
    setEndProjects([
      { title: "", description: "" },
      { title: "", description: "" },
    ]);
    setSaving(false);
    await load();
  };

  const togglePublish = async (flow: Flow) => {
    if (!approved) return;
    const supabase = createClient();
    const next = flow.status === "published" ? "draft" : "published";
    await supabase.from("flows").update({ status: next }).eq("id", flow.id);
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading flows...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">My Flows</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Build structured learning flows with free external resources, mini-tasks, and 2–3 end project options.
        </p>
      </div>

      {/* Create Flow Form */}
      <form
        onSubmit={handleCreateFlow}
        className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <h2 className="text-sm font-semibold">Create New Flow</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Flow Title</label>
            <input
              type="text"
              required
              disabled={!approved}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TypeScript & Testing Essentials"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Domain</label>
            <select
              disabled={!approved}
              value={domainId}
              onChange={(e) => setDomainId(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            >
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium">Description</label>
          <textarea
            rows={2}
            required
            disabled={!approved}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs outline-none disabled:opacity-50"
          />
        </div>

        {/* Steps */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold">Steps ({steps.length})</label>
            <button
              type="button"
              disabled={!approved}
              onClick={() =>
                setSteps((p) => [
                  ...p,
                  {
                    title: "",
                    level: "intermediate",
                    resource_url: "",
                    resource_type: "docs",
                    task_type: "text",
                    task_prompt: "",
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-xs text-[var(--accent)] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add Step
            </button>
          </div>

          {steps.map((s, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span className="font-mono">Step {idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveStep(idx, -1)} className="p-1 hover:text-[var(--text)]">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => moveStep(idx, 1)} className="p-1 hover:text-[var(--text)]">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSteps((p) => p.filter((_, i) => i !== idx))}
                      className="p-1 text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  disabled={!approved}
                  placeholder="Step title"
                  value={s.title}
                  onChange={(e) =>
                    setSteps((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                  }
                  className="h-8 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs outline-none"
                />
                <input
                  type="url"
                  disabled={!approved}
                  placeholder="Free resource URL"
                  value={s.resource_url}
                  onChange={(e) =>
                    setSteps((p) =>
                      p.map((x, i) => (i === idx ? { ...x, resource_url: e.target.value } : x))
                    )
                  }
                  className="h-8 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 font-mono text-xs outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    disabled={!approved}
                    value={s.level}
                    onChange={(e) =>
                      setSteps((p) =>
                        p.map((x, i) =>
                          i === idx ? { ...x, level: e.target.value as SkillLevel } : x
                        )
                      )
                    }
                    className="h-8 rounded border border-[var(--border)] bg-[var(--surface)] px-2 text-xs"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                  <select
                    disabled={!approved}
                    value={s.task_type}
                    onChange={(e) =>
                      setSteps((p) =>
                        p.map((x, i) =>
                          i === idx ? { ...x, task_type: e.target.value as "mcq" | "text" | "code" } : x
                        )
                      )
                    }
                    className="h-8 rounded border border-[var(--border)] bg-[var(--surface)] px-2 text-xs"
                  >
                    <option value="text">Written</option>
                    <option value="code">Code</option>
                  </select>
                </div>
              </div>
              <input
                type="text"
                disabled={!approved}
                placeholder="Mini-task prompt"
                value={s.task_prompt}
                onChange={(e) =>
                  setSteps((p) =>
                    p.map((x, i) => (i === idx ? { ...x, task_prompt: e.target.value } : x))
                  )
                }
                className="h-8 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs outline-none"
              />
            </div>
          ))}
        </div>

        {/* End Projects */}
        <div className="space-y-2">
          <label className="text-xs font-semibold">End Project Options (2–3)</label>
          {endProjects.map((ep, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                disabled={!approved}
                placeholder={`End Project ${idx + 1} Title`}
                value={ep.title}
                onChange={(e) =>
                  setEndProjects((p) =>
                    p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                  )
                }
                className="h-8 rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs outline-none"
              />
              <input
                type="text"
                disabled={!approved}
                placeholder="Brief project requirements"
                value={ep.description}
                onChange={(e) =>
                  setEndProjects((p) =>
                    p.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                  )
                }
                className="h-8 rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs outline-none"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={!approved || saving}
          className="h-9 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving..." : approved ? "Save Draft Flow" : "Approval Required to Create Flows"}
        </button>
      </form>

      {/* Existing Flows */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Your Authored Flows ({flows.length})</h2>
        {flows.map((f) => (
          <div
            key={f.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {f.domains?.name} · {f.status.toUpperCase()}
              </span>
              <h3 className="text-sm font-semibold">{f.title}</h3>
            </div>
            <button
              type="button"
              disabled={!approved}
              onClick={() => togglePublish(f)}
              className="h-8 rounded-md border border-[var(--border)] px-3 text-xs font-medium hover:bg-[var(--surface-muted)] disabled:opacity-50"
            >
              {f.status === "published" ? "Unpublish (Draft)" : "Publish Flow"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
