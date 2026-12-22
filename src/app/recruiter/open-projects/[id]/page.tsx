"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink, Sparkles, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OpenProject } from "@/lib/types";

interface OpenSubRow {
  id: string;
  user_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  match_score: number;
  matched_tokens: string[];
  template_answers: Record<string, string>;
  recruiter_stage: "filtered" | "shortlisted" | "interview" | "hired" | "rejected";
  created_at: string;
  profiles: { id: string; full_name: string; username: string } | null;
}

const STAGES: Array<{ key: OpenSubRow["recruiter_stage"]; label: string }> = [
  { key: "filtered", label: "Filtered" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "interview", label: "Interview" },
  { key: "hired", label: "Hired" },
  { key: "rejected", label: "Rejected" },
];

export default function RecruiterOpenProjectFunnelPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<OpenProject | null>(null);
  const [subs, setSubs] = useState<OpenSubRow[]>([]);
  const [stageFilter, setStageFilter] = useState<"top_n" | "shortlisted" | "interview" | "hired" | "all">("top_n");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const [{ data: proj }, { data: rows }] = await Promise.all([
      supabase.from("open_projects").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("open_project_submissions")
        .select("*, profiles:user_id(id, full_name, username)")
        .eq("project_id", id)
        .order("match_score", { ascending: false }),
    ]);
    setProject(proj as OpenProject | null);
    setSubs((rows as unknown as OpenSubRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateStage = async (sub: OpenSubRow, nextStage: OpenSubRow["recruiter_stage"]) => {
    const supabase = createClient();
    await supabase
      .from("open_project_submissions")
      .update({ recruiter_stage: nextStage })
      .eq("id", sub.id);

    if (nextStage === "shortlisted" || nextStage === "interview" || nextStage === "hired") {
      await supabase.from("notifications").insert({
        user_id: sub.user_id,
        title: `Challenge Update (${nextStage.toUpperCase()}): ${project?.title || "Hiring Challenge"}`,
        body: `Your submission (${sub.match_score}% blind match) moved to ${nextStage}!`,
        target_url: "/candidate/open-projects",
      });
    }

    setSubs((prev) =>
      prev.map((r) => (r.id === sub.id ? { ...r, recruiter_stage: nextStage } : r))
    );
    setToast(`Updated ${sub.profiles?.full_name || "candidate"} to ${nextStage}.`);
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading challenge funnel...</p>;
  }
  if (!project) {
    return <p className="text-[13px]">Challenge not found.</p>;
  }

  const cap = project.shortlist_limit || 50;
  const topNCandidates = subs.slice(0, cap);
  const displayed =
    stageFilter === "top_n"
      ? topNCandidates
      : stageFilter === "all"
      ? subs
      : subs.filter((s) => s.recruiter_stage === stageFilter);

  const countShortlisted = subs.filter((s) => s.recruiter_stage === "shortlisted").length;
  const countInterview = subs.filter((s) => s.recruiter_stage === "interview").length;
  const countHired = subs.filter((s) => s.recruiter_stage === "hired").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/recruiter/open-projects"
            className="mb-2 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Open Challenges
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{project.title}</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F59E0B]">
              <Trophy className="h-3 w-3" /> Hiring Funnel
            </span>
          </div>
          {project.hire_reward && (
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">{project.hire_reward}</p>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Total Submissions</p>
          <p className="mt-1 font-mono text-[22px] font-semibold">{subs.length}</p>
        </div>
        <div className="rounded-[12px] border border-[#F59E0B]/35 bg-[#F59E0B]/5 p-4">
          <p className="text-[11px] font-medium text-[#F59E0B]">Top {cap} Auto-Filtered</p>
          <p className="mt-1 font-mono text-[22px] font-semibold">{topNCandidates.length}</p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Shortlisted / Interview</p>
          <p className="mt-1 font-mono text-[22px] font-semibold">
            {countShortlisted} / {countInterview}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#27A644]/35 bg-[#27A644]/5 p-4">
          <p className="text-[11px] font-medium text-[#27A644]">Hired</p>
          <p className="mt-1 font-mono text-[22px] font-semibold text-[#27A644]">{countHired}</p>
        </div>
      </div>

      {(project.hidden_tags || []).length > 0 && (
        <div className="rounded-[10px] border border-[#F59E0B]/35 bg-[#F59E0B]/5 p-4">
          <p
            title="Custom skills added here can be viewed only by you."
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#F59E0B]"
          >
            <Sparkles className="h-3 w-3" /> Custom Skills (Only Visible to You)
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(project.hidden_tags || []).map((t) => (
              <span
                key={t}
                className="rounded-full border border-[#F59E0B]/40 bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] text-[#F59E0B]"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-1 text-[12px]">
          {[
            { id: "top_n", label: `Top ${cap} Matches (${topNCandidates.length})` },
            { id: "shortlisted", label: `Shortlisted (${countShortlisted})` },
            { id: "interview", label: `Interview (${countInterview})` },
            { id: "hired", label: `Hired (${countHired})` },
            { id: "all", label: `All (${subs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStageFilter(tab.id as typeof stageFilter)}
              className={`rounded-[6px] px-3 py-1 font-medium transition ${
                stageFilter === tab.id
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {toast && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#27A644]">
            <CheckCircle2 className="h-3.5 w-3.5" /> {toast}
          </span>
        )}
      </div>

      {displayed.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No submissions in this stage yet.
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((s, idx) => (
            <div
              key={s.id}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-[var(--text-faint)]">
                      #{idx + 1}
                    </span>
                    <span className="text-[15px] font-semibold">
                      {s.profiles?.full_name || s.profiles?.username || "Candidate"}
                    </span>
                    <span className="rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#F59E0B]">
                      {s.match_score}% blind match
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    @{s.profiles?.username} · Stage: {s.recruiter_stage.toUpperCase()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={s.submission_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 font-mono text-[11px] text-[var(--accent)]"
                  >
                    Open Project <ExternalLink className="h-3 w-3" />
                  </a>
                  {s.profiles?.username && (
                    <Link
                      href={`/u/${s.profiles.username}`}
                      target="_blank"
                      className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border)] px-2.5 text-[11px] hover:bg-[var(--surface-hover)]"
                    >
                      Profile
                    </Link>
                  )}
                </div>
              </div>

              {(s.matched_tokens || []).length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 font-mono text-[10px] text-[var(--text-faint)]">
                    Matched Custom Skills:
                  </span>
                  {s.matched_tokens.map((t) => (
                    <span
                      key={t}
                      className="rounded-[5px] border border-[#27A644]/35 bg-[#27A644]/10 px-2 py-0.5 font-mono text-[10px] text-[#27A644]"
                    >
                      ✓ {t}
                    </span>
                  ))}
                </div>
              )}

              {s.template_answers && Object.keys(s.template_answers).length > 0 && (
                <div className="grid gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 sm:grid-cols-2">
                  {Object.entries(s.template_answers).map(([k, v]) => (
                    <div key={k} className="text-[12px]">
                      <p className="font-mono text-[10px] uppercase text-[var(--text-faint)]">{k}</p>
                      <p className="mt-0.5 text-[var(--text-secondary)]">{v}</p>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[12px] text-[var(--text-secondary)]">{s.explanation}</p>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-3">
                {STAGES.map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => updateStage(s, st.key)}
                    className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition ${
                      s.recruiter_stage === st.key
                        ? "border-[#F59E0B] bg-[#F59E0B] font-semibold text-black"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
