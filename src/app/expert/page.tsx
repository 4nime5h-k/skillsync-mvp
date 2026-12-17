import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, GitBranch } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function ExpertHomePage() {
  const { profile } = await requireRole(["expert"]);
  const supabase = await createClient();

  const [
    { count: pendingCount },
    { count: publishedCount },
    { data: recentApproved },
  ] = await Promise.all([
    supabase
      .from("project_submissions")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "changes_requested"]),
    supabase
      .from("flows")
      .select("id", { count: "exact", head: true })
      .eq("author_id", profile.id)
      .eq("status", "published"),
    supabase
      .from("project_submissions")
      .select("id, updated_at, flows(title), profiles(full_name, username)")
      .eq("status", "approved")
      .order("updated_at", { ascending: false })
      .limit(5),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Expert Validator Workspace</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Review candidate projects + explanations and curate structured learning flows.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/expert/reviews" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)]/50">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Pending Reviews</span>
            <FileCheck2 className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{pendingCount || 0}</p>
        </Link>

        <Link href="/expert/flows" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)]/50">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Published Flows</span>
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{publishedCount || 0}</p>
        </Link>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Recently Approved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{recentApproved?.length || 0}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recently Approved Projects</h2>
          <Link href="/expert/reviews" className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline">
            Open Review Queue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {!recentApproved || recentApproved.length === 0 ? (
          <p className="mt-4 text-xs text-[var(--text-muted)]">No approved submissions yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-[var(--border)]">
            {recentApproved.map((item: Record<string, unknown>) => {
              const prof = item.profiles as { full_name?: string; username?: string } | null;
              const flw = item.flows as { title?: string } | null;
              return (
                <div key={String(item.id)} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-medium">{prof?.full_name || prof?.username}</span>
                    <span className="text-[var(--text-muted)]"> — {flw?.title}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {new Date(String(item.updated_at)).toLocaleDateString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
