"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";
import {
  evaluateScreeningAndBuildRoadmap,
  ScreeningEvaluation,
  ScreeningQuestionRow,
} from "@/lib/roadmap";
import { RoadmapFlowchart } from "@/components/roadmap-flowchart";

export default function CandidateScreeningPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<ScreeningQuestionRow[]>([]);
  const [flows, setFlows] = useState<Flow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<ScreeningEvaluation | null>(null);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("screening_questions").select("*").order("id"),
      supabase.from("flows").select("*").eq("status", "published"),
    ]).then(([{ data: qs }, { data: fls }]) => {
      setQuestions((qs as ScreeningQuestionRow[]) || []);
      setFlows((fls as Flow[]) || []);
      setLoading(false);
    });
  }, []);

  const coreQuestions = questions.filter((q) => q.tier !== "limit");
  const limitQuestions = questions.filter((q) => q.tier === "limit");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const result = evaluateScreeningAndBuildRoadmap({
      questions,
      answers,
      flows,
      track: "Web Development",
    });

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("screening_attempts").insert({
      user_id: user.id,
      track: "Web Development",
      score_pct: result.overallScorePct,
      limit_score_pct: result.limitScorePct,
      assigned_level: result.assignedLevel,
      sub_skill_scores: result.subSkillScores,
      recommended_flow_ids: result.roadmap.map((n) => n.flowId),
      roadmap_json: result.roadmap,
      answers_json: answers,
    });

    setEvaluation(result);
    setSubmitting(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <p className="text-[13px] text-[var(--text-muted)]">
        Loading 25-question granular diagnostic...
      </p>
    );
  }

  if (evaluation) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Diagnostic Complete · Web Development
            </p>
            <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
              Your Prerequisite Learning Roadmap
            </h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Overall:{" "}
              <span className="font-mono font-semibold text-[var(--text)]">
                {evaluation.overallScorePct}%
              </span>{" "}
              · Limit-Check (5 Qs):{" "}
              <span className="font-mono font-semibold text-[var(--text)]">
                {evaluation.limitScorePct}%
              </span>{" "}
              · Placed:{" "}
              <span className="font-mono uppercase text-[var(--accent)]">
                {evaluation.assignedLevel}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/candidate")}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
          >
            Back to Home <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Per-Sub-Skill Accuracy Breakdown */}
        <div className="grid gap-3 sm:grid-cols-5">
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

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
          25-Question Granular Diagnostic
        </p>
        <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
          Web Development &amp; Core Foundations Screening
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          20 Core sub-skill questions (HTML, CSS, JavaScript, Git &amp; Tooling, Responsive UI) + 5 High-Level Limit-Check questions.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Part 1: 20 Core Questions */}
        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold text-[var(--text-secondary)]">
            Part 1 · Core Sub-Skills ({coreQuestions.length} Questions)
          </h2>
          {coreQuestions.map((q, idx) => (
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

        {/* Part 2: 5 Limit-Check Questions */}
        {limitQuestions.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-[14px] font-semibold text-[var(--text-secondary)]">
              Part 2 · Limit-Check: Debugging, Architecture &amp; Performance ({limitQuestions.length} Questions)
            </h2>
            {limitQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium">
                    <span className="mr-2 font-mono text-[12px] text-[var(--accent)]">
                      Q{coreQuestions.length + idx + 1}.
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
