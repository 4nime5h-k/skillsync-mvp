"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Profile, UserRole } from "@/lib/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    setUsers((data as Profile[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (userId: string, role: UserRole) => {
    const supabase = createClient();
    await supabase.from("profiles").update({ role }).eq("id", userId);
    await load();
  };

  const toggleActive = async (user: Profile) => {
    const supabase = createClient();
    await supabase.from("profiles").update({ is_active: !user.is_active }).eq("id", user.id);
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading users...</p>;

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.full_name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Users ({users.length})</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Search users, adjust roles, or deactivate/reactivate accounts.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, role..."
            className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Approval</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)]">
            {filtered.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{u.full_name || u.username}</p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value as UserRole)}
                    className="h-7 rounded border border-[var(--border)] bg-[var(--bg)] px-2 font-mono text-[11px] uppercase"
                  >
                    <option value="candidate">candidate</option>
                    <option value="expert">expert</option>
                    <option value="recruiter">recruiter</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="px-4 py-3 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                  {u.approval_status}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`rounded border px-2.5 py-1 font-mono text-[11px] ${
                      u.is_active
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {u.is_active ? "Active" : "Deactivated"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
