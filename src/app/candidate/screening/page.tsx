"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow, TRACK_OPTIONS } from "@/lib/types";
import {
  applyLiveRoadmapStatus,
  evaluateScreeningAndBuildRoadmap,
  ScreeningEvaluation,
  ScreeningQuestionRow,
} from "@/lib/roadmap";
import { RoadmapFlowchart } from "@/components/roadmap-flowchart";

export default function CandidateScreeningPage() {
  const router = useRouter();
  const [targetTrack, setTargetTrack] = useState<string | null>(null);
  const [pendingTrack, setPendingTrack] = useState<string>("");
  const [selectingTrack, setSelectingTrack] = useState(false);

  const [questions, setQuestions] = useState<ScreeningQuestionRow[]>([]);
  const [flows, setFlows] = useState<Flow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingTrack, setSavingTrack] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<ScreeningEvaluation | null>(null);

  const loadQuestionsForTrack = async (track: string) => {
    setLoading(true);
    const supabase = createClient();
    const [{ data: qs }, { data: fls }] = await Promise.all([
      supabase.from("screening_questions").select("*").eq("track", track).order("id"),
      supabase.from("flows").select("*").eq("status", "published"),
    ]);
    setQuestions((qs as ScreeningQuestionRow[]) || []);
    setFlows((fls as Flow[]) || []);
    setAnswers({});
    setEvaluation(null);
    setLoading(false);
  };

  useEffect(() => {
    const init = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await supabase
        .from("profiles")
        .select("target_track")
        .eq("id", user.id)
        .single();

      const existingTrack = prof?.target_track || null;
      setTargetTrack(existingTrack);

      if (!existingTrack) {
        setSelectingTrack(true);
        setLoading(false);
      } else {
        setPendingTrack(existingTrack);
        await loadQuestionsForTrack(existingTrack);
      }
    };

    queueMicrotask(() => {
      void init();
    });
  }, []);

  const confirmTrack = async () => {
    if (!pendingTrack) return;
    setSavingTrack(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("profiles")
      .update({ target_track: pendingTrack })
      .eq("id", user.id);

    setTargetTrack(pendingTrack);
    setSelectingTrack(false);
    setSavingTrack(false);
    await loadQuestionsForTrack(pendingTrack);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetTrack) return;
    setSubmitting(true);

    const result = evaluateScreeningAndBuildRoadmap({
      questions,
      answers,
      flows,
      track: targetTrack,
    });

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: badges }, { data: enrs }, { data: subs }] = await Promise.all([
      supabase.from("verified_badges").select("flow_id").eq("user_id", user.id),
      supabase.from("enrollments").select("flow_id, status").eq("user_id", user.id),
      supabase.from("submissions").select("flow_id, status").eq("user_id", user.id),
    ]);

    const liveRoadmap = applyLiveRoadmapStatus(result.roadmap, {
      verifiedFlowIds: new Set((badges || []).map((b: { flow_id: string }) => b.flow_id)),
      completedFlowIds: new Set(
        ((enrs as { flow_id: string; status: string }[]) || [])
          .filter((e) => e.status === "completed")
          .map((e) => e.flow_id)
      ),
      inReviewFlowIds: new Set(
        ((subs as { flow_id: string; status: string }[]) || [])
          .filter((s) => s.status === "in_review")
          .map((s) => s.flow_id)
      ),
    });

    await supabase.from("screening_attempts").insert({
      user_id: user.id,
      track: targetTrack,
      score_pct: result.overallScorePct,
      limit_score_pct: result.limitScorePct,
      assigned_level: result.assignedLevel,
      sub_skill_scores: result.subSkillScores,
      recommended_flow_ids: liveRoadmap.map((n) => n.flowId),
      roadmap_json: liveRoadmap,
      answers_json: answers,
    });

    setEvaluation({ ...result, roadmap: liveRoadmap });
    setSubmitting(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <p className="text-[13px] text-[var(--text-muted)]">Loading screening...</p>
    );
  }

  // TRACK SELECTION SCREEN (shown when target_track is null OR user clicks Change Track)
  if (selectingTrack || !targetTrack) {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
            Step 1 · Choose Your Target Track
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
            What track do you want to be screened for?
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Select a track below to load its sub-skill diagnostic and generate your prerequisite roadmap.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TRACK_OPTIONS.map((t) => {
            const selected = pendingTrack === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPendingTrack(t.id)}
                className={`flex flex-col justify-between rounded-[12px] border p-4 text-left transition duration-150 ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent)]/10"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-semibold text-[var(--text)]">{t.title}</h2>
                    {selected && <Check className="h-4 w-4 text-[var(--accent)]" />}
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
                    {t.description}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {t.subSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-faint)]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!pendingTrack || savingTrack}
            onClick={confirmTrack}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
          >
            {savingTrack ? "Saving Track..." : "Continue to Screening"}
            {!savingTrack && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    );
  }

  // EVALUATION & FLOWCHART RESULT
  if (evaluation) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Diagnostic Complete · {targetTrack}
            </p>
            <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
              Your Prerequisite Learning Roadmap
            </h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Overall:{" "}
              <span className="font-mono font-semibold text-[var(--text)]">
                {evaluation.overallScorePct}%
              </span>{" "}
              · Limit-Check:{" "}
              <span className="font-mono font-semibold text-[var(--text)]">
                {evaluation.limitScorePct}%
              </span>{" "}
              · Placed:{" "}
              <span className="font-mono uppercase text-[var(--accent)]">
                {evaluation.assignedLevel}
              </span>
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelectingTrack(true)}
              className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border)] px-3 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              Change Track
            </button>
            <button
              type="button"
              onClick={() => router.push("/candidate")}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
            >
              Back to Home <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Per-Sub-Skill Accuracy Breakdown */}
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(evaluation.subSkillScores).map(([skill, pct]) => (
            <div
              key={skill}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3.5"
            >
              <p className="text-[11px] font-medium text-[var(--text-muted)]">{skill}</p>
              <p
                className={`mt-1 font-mono text-[20px] font-semibold ${
                  pct < 60
                    ? "text-[#EB5757]"
                    : pct < 80
                    ? "text-[#F0BF00]"
                    : "text-[#27A644]"
                }`}
              >
                {pct}%
              </p>
            </div>
          ))}
        </div>

        {/* Ordered Flowchart */}
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="mb-4 text-[15px] font-semibold">
            Ordered Prerequisite Flowchart (Click any node to open its flow)
          </h2>
          <RoadmapFlowchart nodes={evaluation.roadmap} />
        </div>
      </div>
    );
  }

  const foundationQuestions = questions.slice(0, 10);
  const practicalQuestions = questions.slice(10, 20);
  const limitQuestions = questions.slice(20);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
            {questions.length}-Question Diagnostic · {targetTrack}
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
            {targetTrack} Screening
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            10 True Foundations → 10 Practical Core Skills → 5 High-Level Limit-Check Questions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelectingTrack(true)}
          className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Change Track
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold text-[var(--text-secondary)]">
            Part 1 · True Foundations (Questions 1–{foundationQuestions.length})
          </h2>
          {foundationQuestions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-medium">
                  <span className="mr-2 font-mono text-[12px] text-[var(--text-faint)]">
                    Q{idx + 1}.
                  </span>
                  {q.question}
                </p>
                <span className="shrink-0 rounded-[5px] border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]">
                  {q.sub_skill}
                </span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(q.options_json || []).map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-2 text-[12px] transition ${
                      answers[q.id] === opt
                        ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={opt}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                      className="accent-[var(--accent)]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </section>

        {practicalQuestions.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-[14px] font-semibold text-[var(--text-secondary)]">
              Part 2 · Practical Core Skills (Questions 11–{10 + practicalQuestions.length})
            </h2>
            {practicalQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium">
                    <span className="mr-2 font-mono text-[12px] text-[var(--text-faint)]">
                      Q{11 + idx}.
                    </span>
                    {q.question}
                  </p>
                  <span className="shrink-0 rounded-[5px] border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]">
                    {q.sub_skill}
                  </span>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(q.options_json || []).map((opt) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-2 text-[12px] transition ${
                        answers[q.id] === opt
                          ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className="accent-[var(--accent)]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {limitQuestions.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-[14px] font-semibold text-[var(--text-secondary)]">
              Part 3 · Limit-Check: Debugging, Architecture &amp; Performance (Questions 21–{20 + limitQuestions.length})
            </h2>
            {limitQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium">
                    <span className="mr-2 font-mono text-[12px] text-[var(--accent)]">
                      Q{21 + idx}.
                    </span>
                    {q.question}
                  </p>
                  <span className="shrink-0 rounded-[5px] border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-2 py-0.5 font-mono text-[11px] text-[var(--accent)]">
                    Limit Check · {q.sub_skill}
                  </span>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(q.options_json || []).map((opt) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-2 text-[12px] transition ${
                        answers[q.id] === opt
                          ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className="accent-[var(--accent)]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting || questions.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
          >
            {submitting ? "Generating Roadmap..." : "Submit & Generate Prerequisite Roadmap"}
          </button>
        </div>
      </form>
    </div>
  );
}
