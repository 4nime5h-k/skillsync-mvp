"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  ExternalLink,
  LayoutGrid,
  List,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Star,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BadgeEmblem } from "@/components/badge-emblem";

type Stage = "applied" | "shortlisted" | "interview" | "offered" | "hired" | "rejected";

const STAGES: { id: Stage; label: string }[] = [
  { id: "applied", label: "Applied" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "interview", label: "Interview" },
  { id: "offered", label: "Offered" },
  { id: "hired", label: "Hired" },
  { id: "rejected", label: "Rejected" },
];

interface AppRow {
  id: string;
  job_id: string;
  candidate_id: string;
  stage: Stage;
  is_referred: boolean;
  referral_note: string;
  match_score: number;
  private_note: string;
  validator_trust_rating: "yes" | "maybe" | "no" | null;
  updated_at: string;
  jobs: { title: string; company: string } | null;
  profiles: { id: string; full_name: string; username: string; email: string } | null;
}

interface SubPreview {
  id: string;
  user_id: string;
  submission_url: string;
  explanation: string;
  is_referred: boolean;
  referral_note: string;
  flows: { title: string } | null;
}

export default function RecruiterPipelinePage() {
  const [apps, setApps] = useState<AppRow[]>([]);
  const [badgesByUser, setBadgesByUser] = useState<Record<string, string[]>>({});
  const [subsByUser, setSubsByUser] = useState<Record<string, SubPreview[]>>({});
  const [contactsByUser, setContactsByUser] = useState<
    Record<string, { contact_email?: string; contact_phone?: string }>
  >({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selected, setSelected] = useState<AppRow | null>(null);
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [jobFilter, setJobFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [referredOnly, setReferredOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"board" | "table">("board");

  const load = async () => {
    const supabase = createClient();
    const { data: appsData } = await supabase
      .from("applications")
      .select("*, jobs(title, company), profiles:candidate_id(id, full_name, username, email)")
      .order("is_referred", { ascending: false })
      .order("match_score", { ascending: false })
      .order("updated_at", { ascending: false });

    const list = (appsData as unknown as AppRow[]) || [];
    setApps(list);

    const candIds = Array.from(new Set(list.map((a) => a.candidate_id)));
    if (candIds.length > 0) {
      const [{ data: badgeRows }, { data: subRows }, { data: contactRows }] = await Promise.all([
        supabase.from("verified_badges").select("user_id, badge_name").in("user_id", candIds),
        supabase
          .from("submissions")
          .select("id, user_id, submission_url, explanation, is_referred, referral_note, flows(title)")
          .in("user_id", candIds)
          .eq("status", "approved"),
        supabase
          .from("candidate_contact_info")
          .select("user_id, contact_email, contact_phone")
          .in("user_id", candIds),
      ]);

      const cMap: Record<string, { contact_email?: string; contact_phone?: string }> = {};
      for (const ct of (contactRows as { user_id: string; contact_email?: string; contact_phone?: string }[]) || []) {
        cMap[ct.user_id] = ct;
      }
      setContactsByUser(cMap);

      const bMap: Record<string, string[]> = {};
      for (const b of (badgeRows as { user_id: string; badge_name: string }[]) || []) {
        bMap[b.user_id] = bMap[b.user_id] || [];
        bMap[b.user_id].push(b.badge_name);
      }
      setBadgesByUser(bMap);

      const sMap: Record<string, SubPreview[]> = {};
      for (const s of (subRows as unknown as SubPreview[]) || []) {
        sMap[s.user_id] = sMap[s.user_id] || [];
        sMap[s.user_id].push(s);
      }
      setSubsByUser(sMap);
    }

    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const openDrawer = (app: AppRow) => {
    setSelected(app);
    setNote(app.private_note || "");
    setNoteSaved(false);
  };

  const moveStage = async (app: AppRow, nextStage: Stage) => {
    setSaving(true);
    const supabase = createClient();
    await supabase.from("applications").update({ stage: nextStage }).eq("id", app.id);

    await supabase.from("notifications").insert({
      user_id: app.candidate_id,
      title: `Application Update: ${app.jobs?.title || "Role"}`,
      body: `Your application moved to ${nextStage.toUpperCase()}.`,
      target_url: "/candidate/jobs",
    });

    const updated = { ...app, stage: nextStage };
    setSelected(updated);
    setSaving(false);
    await load();
  };

  const savePrivateNote = async () => {
    if (!selected) return;
    setSaving(true);
    setNoteSaved(false);
    const supabase = createClient();
    await supabase
      .from("applications")
      .update({ private_note: note })
      .eq("id", selected.id);
    setSelected({ ...selected, private_note: note });
    setSaving(false);
    setNoteSaved(true);
    await load();
  };

  const submitTrustRating = async (rating: "yes" | "maybe" | "no") => {
    if (!selected) return;
    setSaving(true);
    const supabase = createClient();
    await supabase
      .from("applications")
      .update({ validator_trust_rating: rating })
      .eq("id", selected.id);
    setSelected({ ...selected, validator_trust_rating: rating });
    setSaving(false);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading Kanban pipeline...</p>;

  const distinctJobs = Array.from(
    new Map(
      apps
        .filter((a) => a.jobs?.title)
        .map((a) => [a.job_id, { id: a.job_id, title: a.jobs!.title }])
    ).values()
  );

  const filteredApps = apps.filter((a) => {
    if (jobFilter !== "all" && a.job_id !== jobFilter) return false;
    if (referredOnly && !a.is_referred) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const name = (a.profiles?.full_name || "").toLowerCase();
      const uname = (a.profiles?.username || "").toLowerCase();
      const roleTitle = (a.jobs?.title || "").toLowerCase();
      if (!name.includes(q) && !uname.includes(q) && !roleTitle.includes(q)) return false;
    }
    return true;
  });

  const nextStageOf = (s: Stage): Stage | null => {
    const order: Stage[] = ["applied", "shortlisted", "interview", "offered", "hired"];
    const idx = order.indexOf(s);
    if (idx === -1 || idx === order.length - 1) return null;
    return order[idx + 1];
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Hiring Pipeline (ATS)</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            ★ Expert Referred candidates are pinned at the top, followed by highest Match %. Click any card to inspect proofs &amp; private contact details.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode("board")}
            className={`inline-flex h-7 items-center gap-1 rounded-[6px] px-2.5 text-[12px] font-medium ${
              viewMode === "board"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex h-7 items-center gap-1 rounded-[6px] px-2.5 text-[12px] font-medium ${
              viewMode === "table"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
        </div>
      </div>

      {/* Funnel Summary Strip */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {STAGES.map((st) => {
          const count = filteredApps.filter((a) => a.stage === st.id).length;
          return (
            <div
              key={st.id}
              className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
            >
              <p className="text-[11px] font-medium text-[var(--text-muted)]">{st.label}</p>
              <p className="mt-0.5 font-mono text-[18px] font-semibold">{count}</p>
            </div>
          );
        })}
      </div>

      {/* ATS Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate or role..."
            className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-[12px] outline-none"
          />
        </div>

        <select
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
          className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
        >
          <option value="all">All Roles ({apps.length})</option>
          {distinctJobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setReferredOnly((v) => !v)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] border px-3 text-[12px] font-medium transition ${
            referredOnly
              ? "border-[#5E6AD2] bg-[#5E6AD2]/15 text-[#5E6AD2]"
              : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
          }`}
        >
          <Star className="h-3.5 w-3.5" /> ★ Referred Only
        </button>
      </div>

      {viewMode === "board" ? (
        /* Horizontal Kanban Board */
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((col) => {
            const colApps = filteredApps
              .filter((a) => a.stage === col.id)
              .sort((a, b) => {
                if (a.is_referred !== b.is_referred) return a.is_referred ? -1 : 1;
                if (a.match_score !== b.match_score) return b.match_score - a.match_score;
                return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
              });

            return (
              <div
                key={col.id}
                className="flex min-h-[420px] w-[275px] shrink-0 flex-col rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {col.label}
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {colApps.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colApps.length === 0 ? (
                    <p className="py-8 text-center text-[11px] text-[var(--text-faint)]">
                      No candidates
                    </p>
                  ) : (
                    colApps.map((app) => {
                      const candName = app.profiles?.full_name || app.profiles?.username || "Candidate";
                      const initials = candName
                        .split(" ")
                        .map((x) => x[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      const badgeCount = (badgesByUser[app.candidate_id] || []).length;
                      const nextStage = nextStageOf(app.stage);

                      return (
                        <div
                          key={app.id}
                          className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 transition duration-150 hover:border-[var(--border-strong)]"
                        >
                          <button
                            type="button"
                            onClick={() => openDrawer(app)}
                            className="block w-full text-left"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              {app.is_referred ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#5E6AD2]/15 px-2 py-0.5 text-[10px] font-medium text-[#5E6AD2]">
                                  <Star className="h-2.5 w-2.5" /> Referred
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#27A644]">
                                  <Award className="h-3 w-3" /> {badgeCount} badge{badgeCount === 1 ? "" : "s"}
                                </span>
                              )}
                              <span className="rounded-[5px] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text)]">
                                {app.match_score}%
                              </span>
                            </div>

                            <div className="mt-2.5 flex items-center gap-2.5">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] font-semibold">
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[var(--text)]">
                                  {candName}
                                </p>
                                <p className="truncate text-[11px] text-[var(--text-muted)]">
                                  {app.jobs?.title}
                                </p>
                              </div>
                            </div>

                            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                              <div
                                className="h-full rounded-full bg-[#27A644]"
                                style={{ width: `${Math.min(100, app.match_score)}%` }}
                              />
                            </div>
                          </button>

                          {nextStage && (
                            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2">
                              <span className="font-mono text-[10px] text-[var(--text-faint)]">
                                {new Date(app.updated_at).toLocaleDateString()}
                              </span>
                              <button
                                type="button"
                                onClick={() => moveStage(app, nextStage)}
                                className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                              >
                                Advance <ArrowRight className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ATS List / Table View */
        <div className="overflow-x-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Badges</th>
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-[var(--surface-hover)]/50">
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>{app.profiles?.full_name || app.profiles?.username}</span>
                      {app.is_referred && (
                        <span className="rounded-full bg-[#5E6AD2]/15 px-2 py-0.5 text-[10px] font-medium text-[#5E6AD2]">
                          ★ Referred
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{app.jobs?.title}</td>
                  <td className="px-4 py-3 font-mono text-[11px] uppercase">{app.stage}</td>
                  <td className="px-4 py-3 font-mono text-[12px]">
                    {(badgesByUser[app.candidate_id] || []).length}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[#27A644]">
                    {app.match_score}%
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDrawer(app)}
                      className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] font-medium hover:border-[var(--border-strong)]"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Right-Side Slide-Over Drawer (480px-560px) */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[540px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {selected.is_referred && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#5E6AD2]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#5E6AD2]">
                      ★ Expert Referred
                    </span>
                  )}
                  <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px]">
                    {selected.match_score}% Match
                  </span>
                </div>
                <h2 className="mt-2 text-[18px] font-semibold">
                  {selected.profiles?.full_name || selected.profiles?.username}
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  Applied for {selected.jobs?.title}
                </p>
                {selected.profiles?.username && (
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    <Link
                      href={`/u/${selected.profiles.username}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-mono text-[12px] text-[var(--accent)] hover:underline"
                    >
                      /u/{selected.profiles.username} <ExternalLink className="h-3 w-3" />
                    </Link>
                    <Link
                      href="/recruiter/messages"
                      className="inline-flex items-center gap-1 text-[12px] text-[#F59E0B] hover:underline"
                    >
                      <MessageSquare className="h-3 w-3" /> Message Candidate
                    </Link>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Referral Note */}
              {selected.referral_note && (
                <div className="rounded-[8px] border border-[#5E6AD2]/30 bg-[#5E6AD2]/10 p-3 text-[12px]">
                  <p className="font-semibold text-[#5E6AD2]">Validator Endorsement</p>
                  <p className="mt-1 text-[var(--text-secondary)]">{selected.referral_note}</p>
                </div>
              )}

              {/* Private Recruiter Contact Info */}
              {(contactsByUser[selected.candidate_id]?.contact_email ||
                contactsByUser[selected.candidate_id]?.contact_phone) && (
                <div className="space-y-1.5 rounded-[8px] border border-[#F59E0B]/40 bg-[#F59E0B]/5 p-3 text-[12px]">
                  <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#F59E0B]">
                    <Lock className="h-3 w-3" /> Private Recruiter Contact
                  </p>
                  {contactsByUser[selected.candidate_id]?.contact_email && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {contactsByUser[selected.candidate_id].contact_email}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            contactsByUser[selected.candidate_id].contact_email!
                          );
                          setCopiedKey("email");
                          setTimeout(() => setCopiedKey(null), 1500);
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        {copiedKey === "email" ? (
                          <Check className="h-3.5 w-3.5 text-[#27A644]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                  {contactsByUser[selected.candidate_id]?.contact_phone && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {contactsByUser[selected.candidate_id].contact_phone}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            contactsByUser[selected.candidate_id].contact_phone!
                          );
                          setCopiedKey("phone");
                          setTimeout(() => setCopiedKey(null), 1500);
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        {copiedKey === "phone" ? (
                          <Check className="h-3.5 w-3.5 text-[#27A644]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Verified Badges */}
              <div>
                <p className="text-[12px] font-medium text-[var(--text-muted)]">Verified Badges</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(badgesByUser[selected.candidate_id] || []).length === 0 ? (
                    <span className="text-[12px] text-[var(--text-faint)]">None</span>
                  ) : (
                    (badgesByUser[selected.candidate_id] || []).map((b) => (
                      <BadgeEmblem key={b} badgeName={b} compact />
                    ))
                  )}
                </div>
              </div>

              {/* Approved Submissions */}
              <div>
                <p className="text-[12px] font-medium text-[var(--text-muted)]">
                  Approved Flow Proofs ({(subsByUser[selected.candidate_id] || []).length})
                </p>
                <div className="mt-2 space-y-2">
                  {(subsByUser[selected.candidate_id] || []).map((s) => (
                    <div
                      key={s.id}
                      className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{s.flows?.title}</span>
                        <a
                          href={s.submission_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <p className="mt-1 text-[var(--text-muted)]">{s.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stage Switcher */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <label className="block text-[12px] font-medium text-[var(--text-secondary)]">
                  Move Pipeline Stage
                </label>
                <select
                  disabled={saving}
                  value={selected.stage}
                  onChange={(e) => moveStage(selected, e.target.value as Stage)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] uppercase outline-none"
                >
                  {STAGES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 1-Click Validator Trust Rating when Hired */}
              {selected.stage === "hired" && (
                <div className="space-y-2 rounded-[8px] border border-[#27A644]/30 bg-[#27A644]/10 p-4">
                  <p className="text-[12px] font-semibold text-[#27A644]">
                    Validator Trust Rating
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Would you hire from this Validator&apos;s flow again?
                  </p>
                  <div className="flex gap-2 pt-1">
                    {(["yes", "maybe", "no"] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        disabled={saving}
                        onClick={() => submitTrustRating(val)}
                        className={`h-8 rounded-[6px] border px-3 font-mono text-[12px] uppercase transition ${
                          selected.validator_trust_rating === val
                            ? "border-[#27A644] bg-[#27A644] text-white"
                            : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Private Internal Notes */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <label className="block text-[12px] font-medium text-[var(--text-secondary)]">
                  Private Recruiter Notes
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Internal interview notes..."
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={savePrivateNote}
                    className="h-8 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                  >
                    Save Note
                  </button>
                  {noteSaved && (
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#27A644]">
                      <Check className="h-3.5 w-3.5" /> Saved
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
