"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Application, ApplicationStage } from "@/lib/types";

const STAGES: { id: ApplicationStage; label: string }[] = [
  { id: "applied", label: "Applied" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "interview", label: "Interview" },
  { id: "offered", label: "Offered" },
  { id: "hired", label: "Hired" },
  { id: "rejected", label: "Rejected" },
];

export default function RecruiterPipelinePage() {
  const [activeStage, setActiveStage] = useState<ApplicationStage | "all">("all");
  const [apps, setApps] = useState<Application[]>([]);
  const [credsByUser, setCredsByUser] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: myJobs } = await supabase.from("jobs").select("id").eq("recruiter_id", user.id);
    const jobIds = (myJobs || []).map((j) => j.id);

    if (jobIds.length === 0) {
      setApps([]);
      setLoading(false);
      return;
    }

    const { data: appsData } = await supabase
      .from("applications")
      .select("*, jobs(title, required_skills), profiles:candidate_id(id, full_name, username, email, github_url)")
      .in("job_id", jobIds)
      .order("updated_at", { ascending: false });

    const appList = (appsData as Application[]) || [];
    setApps(appList);

    const noteMap: Record<string, string> = {};
    for (const a of appList) {
      noteMap[a.id] = a.private_note || "";
    }
    setNotes(noteMap);

    const candIds = Array.from(new Set(appList.map((a) => a.candidate_id)));
    if (candIds.length > 0) {
      const { data: creds } = await supabase
        .from("credentials")
        .select("user_id, domains(name)")
        .in("user_id", candIds);

      const cMap: Record<string, string[]> = {};
      for (const c of (creds as { user_id: string; domains?: { name?: string } | null }[]) || []) {
        if (!cMap[c.user_id]) cMap[c.user_id] = [];
        if (c.domains?.name) cMap[c.user_id].push(c.domains.name);
      }
      setCredsByUser(cMap);
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStage = async (app: Application, nextStage: ApplicationStage) => {
    const supabase = createClient();
    await supabase.from("applications").update({ stage: nextStage }).eq("id", app.id);
    await supabase.from("notifications").insert({
      user_id: app.candidate_id,
      title: `Application Update: ${app.jobs?.title || "Role"}`,
      body: `Your application moved to ${nextStage.toUpperCase()}.`,
      link: "/candidate/jobs",
    });
    await load();
  };

  const saveNote = async (appId: string) => {
    const supabase = createClient();
    await supabase.from("applications").update({ private_note: notes[appId] || "" }).eq("id", appId);
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading pipeline...</p>;

  const visibleApps =
    activeStage === "all" ? apps : apps.filter((a) => a.stage === activeStage);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Application Pipeline</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Review verified skill matches, inspect public project defenses, and move candidates across stages.
        </p>
      </div>

      {/* Stage Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveStage("all")}
          className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
            activeStage === "all"
              ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
          }`}
        >
          All ({apps.length})
        </button>
        {STAGES.map((st) => {
          const count = apps.filter((a) => a.stage === st.id).length;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveStage(st.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                activeStage === st.id
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
              }`}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {visibleApps.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          No applications in this stage yet.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleApps.map((app) => {
            const reqSkills = app.jobs?.required_skills || [];
            const candBadges = credsByUser[app.candidate_id] || [];
            const matched = reqSkills.filter((s) => candBadges.includes(s));

            return (
              <div key={app.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">
                        {app.profiles?.full_name || app.profiles?.username}
                      </h2>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        @{app.profiles?.username}
                      </span>
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-400">
                        {matched.length}/{reqSkills.length} verified skills
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Applied for <span className="font-medium text-[var(--text)]">{app.jobs?.title}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {app.profiles?.username && (
                      <Link
                        href={`/u/${app.profiles.username}`}
                        target="_blank"
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border)] px-2.5 text-xs hover:bg-[var(--surface-muted)]"
                      >
                        Public Proof <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    <select
                      value={app.stage}
                      onChange={(e) => updateStage(app, e.target.value as ApplicationStage)}
                      className="h-8 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-xs uppercase outline-none"
                    >
                      {STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Verified vs Missing */}
                <div className="flex flex-wrap gap-2">
                  {reqSkills.map((skill) => {
                    const has = candBadges.includes(skill);
                    return (
                      <span
                        key={skill}
                        className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                          has
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
                        }`}
                      >
                        {skill} {has ? "✓ Verified" : "Missing"}
                      </span>
                    );
                  })}
                </div>

                {/* Private Note */}
                <div className="flex gap-2 border-t border-[var(--border)] pt-3">
                  <input
                    type="text"
                    value={notes[app.id] || ""}
                    onChange={(e) => setNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                    placeholder="Private recruiter note..."
                    className="h-8 flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveNote(app.id)}
                    className="h-8 rounded-md border border-[var(--border)] px-3 text-xs hover:bg-[var(--surface-muted)]"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
