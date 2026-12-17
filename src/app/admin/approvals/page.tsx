"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Profile } from "@/lib/types";

export default function AdminApprovalsPage() {
  const [pending, setPending] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .in("role", ["expert", "recruiter"])
      .eq("approval_status", "pending")
      .order("created_at", { ascending: true });
    setPending((data as Profile[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (user: Profile, status: "approved" | "rejected") => {
    const supabase = createClient();
    await supabase.from("profiles").update({ approval_status: status }).eq("id", user.id);
    await supabase.from("notifications").insert({
      user_id: user.id,
      title:
        status === "approved"
          ? "Account Approved!"
          : "Account Approval Update",
      body:
        status === "approved"
          ? `Your ${user.role} account is now approved. All portal actions are unlocked.`
          : "Your application was not approved at this time.",
      link: `/${user.role}`,
    });
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading approvals...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Pending Approvals</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Approve or reject newly signed-up Expert Validators and Recruiters.
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          No pending approvals right now.
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] uppercase">
                    {u.role}
                  </span>
                  <h2 className="text-sm font-semibold">{u.full_name || u.username}</h2>
                </div>
                <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                  {u.email} {u.company_name ? `· ${u.company_name}` : ""}
                </p>
                {u.bio && <p className="mt-1.5 text-xs text-[var(--text-muted)]">{u.bio}</p>}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => decide(u, "approved")}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => decide(u, "rejected")}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-medium text-rose-400"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
