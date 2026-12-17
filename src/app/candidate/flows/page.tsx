"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ArrowRight, RotateCcw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Enrollment } from "@/lib/types";

export default function MyFlowsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("enrollments")
      .select("*, flows(id, title, description, domains(name))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setEnrollments((data as Enrollment[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const activeCount = enrollments.filter((e) => e.status === "active").length;

  const toggleArchive = async (enr: Enrollment) => {
    setError(null);
    const nextStatus = enr.status === "active" ? "archived" : "active";
    if (nextStatus === "active" && activeCount >= 3) {
      setError("You already have 3 active flows. Archive one first to reactivate this flow.");
      return;
    }
    const supabase = createClient();
    await supabase.from("enrollments").update({ status: nextStatus }).eq("id", enr.id);
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading your flows...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">My Flows</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Active slots: <span className="font-mono">{activeCount}/3</span>. Archiving frees a slot while keeping all completed steps saved.
          </p>
        </div>
        <Link
          href="/candidate/browse"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-white"
        >
          Browse Flows <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {error && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          {error}
        </div>
      )}

      {enrollments.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          You haven&apos;t enrolled in any flows yet.
        </div>
      ) : (
        <div className="space-y-3">
          {enrollments.map((enr) => {
            const flowObj = enr.flows as { title?: string; description?: string; domains?: { name?: string } } | undefined;
            return (
              <div
                key={enr.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {flowObj?.domains?.name}
                    </span>
                    <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] uppercase">
                      {enr.placed_level}
                    </span>
                    {enr.status === "archived" && (
                      <span className="rounded bg-zinc-500/20 px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        Archived
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold">{flowObj?.title}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleArchive(enr)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] px-3 text-xs text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                  >
                    {enr.status === "active" ? (
                      <>
                        <Archive className="h-3.5 w-3.5" /> Archive
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" /> Reactivate
                      </>
                    )}
                  </button>
                  <Link
                    href={`/candidate/flows/${enr.flow_id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white"
                  >
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
