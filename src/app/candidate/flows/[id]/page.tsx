"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ExternalLink, FastForward } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow, FlowEndProject, FlowStep, StepProgress } from "@/lib/types";

export default function CandidateFlowDetailPage() {
  const params = useParams<{ id: string }>();
  const flowId = params.id;

  const [flow, setFlow] = useState<Flow | null>(null);
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [endProjects, setEndProjects] = useState<FlowEndProject[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, StepProgress>>({});
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [taskInput, setTaskInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadFlow = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: flowData }, { data: stepData }, { data: epData }, { data: progData }] =
      await Promise.all([
        supabase.from("flows").select("*, domains(name)").eq("id", flowId).single(),
        supabase
          .from("flow_steps")
          .select("*")
          .eq("flow_id", flowId)
          .order("step_order", { ascending: true }),
        supabase.from("flow_end_projects").select("*").eq("flow_id", flowId),
        user
          ? supabase
              .from("step_progress")
              .select("*")
              .eq("user_id", user.id)
              .eq("flow_id", flowId)
          : Promise.resolve({ data: [] }),
      ]);

    const orderedSteps = (stepData as FlowStep[]) || [];
    const pMap: Record<string, StepProgress> = {};
    for (const p of (progData as StepProgress[]) || []) {
      pMap[p.step_id] = p;
    }

    setFlow(flowData as Flow);
    setSteps(orderedSteps);
    setEndProjects((epData as FlowEndProject[]) || []);
    setProgressMap(pMap);

    if (!activeStepId && orderedSteps.length > 0) {
      const firstIncomplete = orderedSteps.find((s) => !pMap[s.id]) || orderedSteps[0];
      setActiveStepId(firstIncomplete.id);
      setTaskInput(pMap[firstIncomplete.id]?.submission_text || "");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadFlow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowId]);

  const activeStep = steps.find((s) => s.id === activeStepId) || null;

  const selectStep = (step: FlowStep) => {
    setActiveStepId(step.id);
    setTaskInput(progressMap[step.id]?.submission_text || "");
    setFeedback(null);
  };

  const completeStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStep) return;
    setFeedback(null);

    if (activeStep.task_type === "mcq" && activeStep.task_answer && taskInput !== activeStep.task_answer) {
      setFeedback("Not quite—review the free resource above and try again.");
      return;
    }
    if (!taskInput.trim()) {
      setFeedback("Please complete the mini-task before marking this step done.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("step_progress").upsert(
      {
        user_id: user.id,
        flow_id: flowId,
        step_id: activeStep.id,
        status: "completed",
        submission_text: taskInput.trim(),
      },
      { onConflict: "user_id,step_id" }
    );

    setSaving(false);
    setFeedback("Step completed!");
    await loadFlow();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading flow...</p>;
  if (!flow) return <p className="text-sm">Flow not found.</p>;

  const doneCount = steps.filter((s) => Boolean(progressMap[s.id])).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs text-[var(--accent)]">{flow.domains?.name}</span>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{flow.title}</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {doneCount} / {steps.length} steps done or placed past
          </p>
        </div>

        <Link
          href={`/candidate/projects?flow=${flow.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
        >
          Submit End Project <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Step List */}
        <div className="space-y-2">
          {steps.map((step, i) => {
            const prog = progressMap[step.id];
            const isSelected = step.id === activeStep?.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => selectStep(step)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent)]/10"
                    : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-[var(--text-muted)]">
                    Step {i + 1} · {step.level}
                  </span>
                  {prog?.status === "completed" && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  {prog?.status === "skipped" && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-400">
                      <FastForward className="h-3 w-3" /> Skipped
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold">{step.title}</p>
              </button>
            );
          })}
        </div>

        {/* Active Step Workspace */}
        {activeStep && (
          <div className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] uppercase">
                    {activeStep.level}
                  </span>
                  {progressMap[activeStep.id]?.status === "skipped" && (
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-400">
                      Skipped (placed past) — clickable to review
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-semibold">{activeStep.title}</h2>
              </div>

              <a
                href={activeStep.resource_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-xs font-medium hover:bg-[var(--bg)]"
              >
                Open Free {activeStep.resource_type} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Mini-task */}
            <form onSubmit={completeStep} className="space-y-4 border-t border-[var(--border)] pt-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
                  Required Mini Task ({activeStep.task_type})
                </p>
                <p className="mt-1.5 text-sm">{activeStep.task_prompt}</p>
              </div>

              {activeStep.task_type === "mcq" ? (
                <div className="space-y-2">
                  {(activeStep.task_options_json || []).map((opt) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                        taskInput === opt
                          ? "border-[var(--accent)] bg-[var(--accent)]/10"
                          : "border-[var(--border)] bg-[var(--bg)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="step-mcq"
                        checked={taskInput === opt}
                        onChange={() => setTaskInput(opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={activeStep.task_type === "code" ? 6 : 4}
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  placeholder={
                    activeStep.task_type === "code"
                      ? "// Write your code snippet here..."
                      : "Write your concise explanation..."
                  }
                  className={`w-full rounded-md border border-[var(--border)] bg-[var(--bg)] p-3 text-xs outline-none focus:border-[var(--accent)] ${
                    activeStep.task_type === "code" ? "font-mono" : ""
                  }`}
                />
              )}

              {feedback && (
                <p className="text-xs text-emerald-400">{feedback}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Mark Step Complete"}
              </button>
            </form>

            {endProjects.length > 0 && (
              <div className="border-t border-[var(--border)] pt-5">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  Available End Projects for this Flow:
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {endProjects.map((ep) => (
                    <div key={ep.id} className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs">
                      <p className="font-semibold">{ep.title}</p>
                      <p className="mt-1 text-[var(--text-muted)]">{ep.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
