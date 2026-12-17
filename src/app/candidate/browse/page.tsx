"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow, FlowEndProject, FlowStep, ScreeningQuestion, SkillLevel } from "@/lib/types";

const LEVEL_RANK: Record<SkillLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export default function BrowseFlowsPage() {
  const router = useRouter();
  const [flows, setFlows] = useState<Flow[]>([]);
  const [activeFlowIds, setActiveFlowIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Enrollment modal state
  const [selectedFlow, setSelectedFlow] = useState<Flow | null>(null);
  const [questions, setQuestions] = useState<ScreeningQuestion[]>([]);
  const [endProjects, setEndProjects] = useState<FlowEndProject[]>([]);
  const [chosenProjectId, setChosenProjectId] = useState<string>("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [enrolling, setEnrolling] = useState(false);

  const loadData = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: flowsData }, { data: enrData }] = await Promise.all([
      supabase
        .from("flows")
        .select("*, domains(name)")
        .eq("status", "published")
        .order("created_at", { ascending: true }),
      user
        ? supabase
            .from("enrollments")
            .select("flow_id, status")
            .eq("user_id", user.id)
            .eq("status", "active")
        : Promise.resolve({ data: [] }),
    ]);

    setFlows((flowsData as Flow[]) || []);
    setActiveFlowIds(new Set((enrData || []).map((e: { flow_id: string }) => e.flow_id)));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const startEnrollment = async (flow: Flow) => {
    setError(null);
    if (activeFlowIds.size >= 3 && !activeFlowIds.has(flow.id)) {
      setError("You already have 3 active flows. Archive one in My Flows to enroll in another.");
      return;
    }

    const supabase = createClient();
    const [{ data: qData }, { data: epData }] = await Promise.all([
      supabase
        .from("screening_questions")
        .select("*")
        .eq("scope", "flow")
        .eq("flow_id", flow.id),
      supabase.from("flow_end_projects").select("*").eq("flow_id", flow.id),
    ]);

    setSelectedFlow(flow);
    setQuestions((qData as ScreeningQuestion[]) || []);
    const eps = (epData as FlowEndProject[]) || [];
    setEndProjects(eps);
    setChosenProjectId(eps[0]?.id || "");
    setAnswers({});
  };

  const completeEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlow) return;
    setEnrolling(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const mcqs = questions.filter((q) => q.question_type === "mcq");
    let correct = 0;
    for (const q of mcqs) {
      if (answers[q.id] === q.correct_answer) correct += 1;
    }
    const scorePct = mcqs.length > 0 ? Math.round((correct / mcqs.length) * 100) : 0;
    const placedLevel: SkillLevel =
      scorePct <= 40 ? "beginner" : scorePct <= 75 ? "intermediate" : "advanced";

    if (questions.length > 0) {
      await supabase.from("screening_attempts").insert({
        user_id: user.id,
        flow_id: selectedFlow.id,
        score_pct: scorePct,
        assigned_level: placedLevel,
        answers_json: answers,
      });
    }

    const { error: enrErr } = await supabase.from("enrollments").upsert(
      {
        user_id: user.id,
        flow_id: selectedFlow.id,
        selected_end_project_id: chosenProjectId || null,
        status: "active",
        placed_level: placedLevel,
      },
      { onConflict: "user_id,flow_id" }
    );

    if (enrErr) {
      setError(enrErr.message);
      setEnrolling(false);
      return;
    }

    // Auto-skip steps below placed level
    const { data: steps } = await supabase
      .from("flow_steps")
      .select("id, level")
      .eq("flow_id", selectedFlow.id);

    const placedRank = LEVEL_RANK[placedLevel];
    const toSkip = ((steps as Pick<FlowStep, "id" | "level">[]) || []).filter(
      (s) => LEVEL_RANK[s.level] < placedRank
    );

    if (toSkip.length > 0) {
      await supabase.from("step_progress").upsert(
        toSkip.map((s) => ({
          user_id: user.id,
          flow_id: selectedFlow.id,
          step_id: s.id,
          status: "skipped",
          submission_text: "Placed past via screening",
        })),
        { onConflict: "user_id,step_id" }
      );
    }

    setEnrolling(false);
    setSelectedFlow(null);
    router.push(`/candidate/flows/${selectedFlow.id}`);
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading flows...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Browse Learning Flows</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Active slots used: <span className="font-mono">{activeFlowIds.size}/3</span>. Each flow includes a short placement check and end-project selection.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {flows.map((flow) => {
          const isEnrolled = activeFlowIds.has(flow.id);
          const atLimit = activeFlowIds.size >= 3 && !isEnrolled;
          return (
            <div
              key={flow.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div>
                <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {flow.domains?.name || "Domain"}
                </span>
                <h2 className="mt-3 text-base font-semibold">{flow.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {flow.description}
                </p>
              </div>

              <div className="mt-5">
                {isEnrolled ? (
                  <button
                    type="button"
                    onClick={() => router.push(`/candidate/flows/${flow.id}`)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-medium text-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5" /> Enrolled — Open Flow
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={atLimit}
                    onClick={() => startEnrollment(flow)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {atLimit ? (
                      <>
                        <Lock className="h-3.5 w-3.5" /> 3/3 Active Limit Reached
                      </>
                    ) : (
                      <>
                        Take Check &amp; Enroll <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Per-Flow Screening + End Project Modal */}
      {selectedFlow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
            <h2 className="text-lg font-semibold">{selectedFlow.title}</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Answer this quick check to skip steps you already know, and pick your target end project.
            </p>

            <form onSubmit={completeEnrollment} className="mt-5 space-y-5">
              {questions.map((q, idx) => (
                <div key={q.id} className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                  <p className="text-xs font-medium">
                    <span className="mr-1.5 font-mono text-[var(--text-muted)]">Q{idx + 1}.</span>
                    {q.prompt}
                  </p>
                  {q.question_type === "mcq" ? (
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {(q.options_json || []).map((opt) => (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-xs ${
                            answers[q.id] === opt
                              ? "border-[var(--accent)] bg-[var(--accent)]/10"
                              : "border-[var(--border)] bg-[var(--surface)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === opt}
                            onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      rows={2}
                      value={answers[q.id] || ""}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      className="mt-2 w-full rounded border border-[var(--border)] bg-[var(--surface)] p-2 text-xs outline-none"
                      placeholder="Your brief answer..."
                    />
                  )}
                </div>
              ))}

              {endProjects.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold">Choose Your End Project</label>
                  {endProjects.map((ep) => (
                    <label
                      key={ep.id}
                      className={`block cursor-pointer rounded-lg border p-3 text-xs ${
                        chosenProjectId === ep.id
                          ? "border-[var(--accent)] bg-[var(--accent)]/10"
                          : "border-[var(--border)] bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        <input
                          type="radio"
                          name="endProject"
                          checked={chosenProjectId === ep.id}
                          onChange={() => setChosenProjectId(ep.id)}
                        />
                        <span>{ep.title}</span>
                      </div>
                      <p className="mt-1 pl-5 text-[var(--text-muted)]">{ep.description}</p>
                    </label>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedFlow(null)}
                  className="h-9 rounded-md border border-[var(--border)] px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enrolling}
                  className="h-9 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white disabled:opacity-50"
                >
                  {enrolling ? "Placing & Enrolling..." : "Confirm Enrollment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
