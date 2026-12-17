import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminOverviewPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const [
    { count: candidates },
    { count: experts },
    { count: recruiters },
    { count: pendingApprovals },
    { count: publishedFlows },
    { count: openJobs },
    { count: pendingSubmissions },
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "candidate"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "expert"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "recruiter"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .in("role", ["expert", "recruiter"])
      .eq("approval_status", "pending"),
    supabase.from("flows").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase
      .from("project_submissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const metrics = [
    { label: "Candidates", value: candidates || 0, href: "/admin/users" },
    { label: "Experts", value: experts || 0, href: "/admin/users" },
    { label: "Recruiters", value: recruiters || 0, href: "/admin/users" },
    { label: "Pending Approvals", value: pendingApprovals || 0, href: "/admin/approvals", highlight: (pendingApprovals || 0) > 0 },
    { label: "Published Flows", value: publishedFlows || 0, href: "/admin/flows" },
    { label: "Open Jobs", value: openJobs || 0, href: "/admin" },
    { label: "Pending Submissions", value: pendingSubmissions || 0, href: "/admin" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Admin Overview</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Platform health, approvals, flows, and user management without opening Supabase.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className={`rounded-xl border p-5 transition hover:border-[var(--accent)]/50 ${
              m.highlight
                ? "border-amber-500/40 bg-amber-500/10"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <p className="text-xs text-[var(--text-muted)]">{m.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold">{m.value}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
