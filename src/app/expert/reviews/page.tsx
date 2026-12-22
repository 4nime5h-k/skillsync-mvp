"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CollapsibleListSection } from "@/components/collapsible-list";

interface SubmissionItem {
  id: string;
  user_id: string;
  flow_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  match_score: number;
  status: string;
  updated_at: string;
  profiles: { id: string; full_name: string; username: string } | null;
  flows: { id: string; title: string; badge_name: string } | null;
}

interface OpenSubItem {
  id: string;
  user_id: string;
  project_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  status: string;
  profiles: { id: string; full_name: string; username: string } | null;
  open_projects: { id: string; title: string; credits_reward: number; level: string } | null;
}

export default function ExpertReviewsPage() {
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [openSubs, setOpenSubs] = useState<OpenSubItem[]>([]);
  const [filterTab, setFilterTab] = useState<"pending" | "open_projects" | "approved">("pending");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [{ data: subs }, { data: opSubs }] = await Promise.all([
        supabase
          .from("submissions")
          .select("*, profiles:user_id(id, full_name, username), flows(id, title, badge_name)")
          .in("status", ["in_review", "changes_requested", "approved"])
          .order("match_score", { ascending: false }),
        supabase
          .from("open_project_submissions")
          .select(
            "*, profiles:user_id(id, full_name, username), open_projects(id, title, credits_reward, level)"
          )
          .in("status", ["in_review", "submitted"])
          .order("id", { ascending: false }),
      ]);

      setSubmissions((subs as unknown as SubmissionItem[]) || []);
      setOpenSubs((opSubs as unknown as OpenSubItem[]) || []);
      setLoading(false);
    };
    queueMicrotask(() => {
      void load();
    });
  }, []);

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading review queue...</p>;
  }

  const pendingList = submissions.filter(
    (s) => s.status === "in_review" || s.status === "changes_requested"
  );
  const approvedList = submissions.filter((s) => s.status === "approved");
  const displayed = filterTab === "approved" ? approvedList : pendingList;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Top 1% Filtered Review Queue
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Every submission here already passed the 80% MCQ gate and 50%+ tag match. Click any card to open the full review workspace in a new tab.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-1 text-[12px]">
          <button
            type="button"
            onClick={() => setFilterTab("pending")}
            className={`rounded-[6px] px-3 py-1 font-medium transition ${
              filterTab === "pending"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Flow Reviews ({pendingList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("open_projects")}
            className={`rounded-[6px] px-3 py-1 font-medium transition ${
              filterTab === "open_projects"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Open Projects ({openSubs.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("approved")}
            className={`rounded-[6px] px-3 py-1 font-medium transition ${
              filterTab === "approved"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Approved ({approvedList.length})
          </button>
        </div>
      </div>

      {filterTab === "open_projects" ? (
        openSubs.length === 0 ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
            No open project submissions waiting for review right now.
          </div>
        ) : (
          <CollapsibleListSection
            items={openSubs}
            limit={6}
            renderItems={(visible) => (
              <div className="grid items-start gap-3 md:grid-cols-2">
                {visible.map((os) => (
                  <Link
                    key={os.id}
                    href={`/expert/reviews/${os.id}?type=open`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#D946EF]/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#D946EF]">
                          +{os.open_projects?.credits_reward || 60} Credits
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--accent)]">
                          Open Review <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-[14px] font-semibold">
                        {os.open_projects?.title || "Open Project"}
                      </h3>
                      <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Candidate: {os.profiles?.full_name || os.profiles?.username || "Builder"} (@
                        {os.profiles?.username || "user"})
                      </p>
                    </div>
                    <p className="line-clamp-2 text-[12px] text-[var(--text-secondary)]">
                      {os.explanation}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          />
        )
      ) : displayed.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          {filterTab === "pending"
            ? "No submissions waiting in review right now."
            : "No approved submissions yet."}
        </div>
      ) : (
        <CollapsibleListSection
          items={displayed}
          limit={8}
          renderItems={(visible) => (
            <div className="grid items-start gap-3 md:grid-cols-2">
              {visible.map((item) => (
                <Link
                  key={item.id}
                  href={`/expert/reviews/${item.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[var(--accent)]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)]">
                        {item.match_score}% match
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                          item.status === "approved"
                            ? "bg-[#27A644]/15 text-[#27A644]"
                            : item.status === "changes_requested"
                            ? "bg-[#F0BF00]/15 text-[#F0BF00]"
                            : "bg-[var(--bg)] text-[var(--text-muted)]"
                        }`}
                      >
                        {item.status.replace("_", " ")}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-[14px] font-semibold">
                      {item.flows?.title || "Flow Submission"}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                      Candidate: {item.profiles?.full_name || item.profiles?.username || "Builder"} ·{" "}
                      <span className="font-mono">{item.flows?.badge_name}</span>
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-[11px]">
                    <span className="text-[var(--text-faint)]">
                      Updated {new Date(item.updated_at).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--accent)]">
                      Open in New Tab <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        />
      )}
    </div>
  );
}
