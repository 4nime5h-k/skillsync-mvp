"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Domain, Flow } from "@/lib/types";

export default function AdminFlowsPage() {
  const [flows, setFlows] = useState<Flow[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainName, setDomainName] = useState("");
  const [domainDesc, setDomainDesc] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const [{ data: flws }, { data: doms }] = await Promise.all([
      supabase
        .from("flows")
        .select("*, domains(name), profiles:author_id(full_name, username)")
        .order("created_at", { ascending: false }),
      supabase.from("domains").select("*").order("name"),
    ]);
    setFlows((flws as Flow[]) || []);
    setDomains((doms as Domain[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const addDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainName.trim()) return;
    const slug = domainName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const supabase = createClient();
    await supabase.from("domains").insert({
      name: domainName.trim(),
      slug,
      description: domainDesc.trim(),
    });
    setDomainName("");
    setDomainDesc("");
    await load();
  };

  const togglePublish = async (flow: Flow) => {
    const supabase = createClient();
    await supabase
      .from("flows")
      .update({ status: flow.status === "published" ? "draft" : "published" })
      .eq("id", flow.id);
    await load();
  };

  const deleteFlow = async (flowId: string) => {
    const supabase = createClient();
    await supabase.from("flows").delete().eq("id", flowId);
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading flows...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Flows &amp; Domains</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Manage all learning flows and add new starter domains/skill tags.
        </p>
      </div>

      {/* Add Domain */}
      <form onSubmit={addDomain} className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold">Add Starter Domain / Skill Tag</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={domainName}
            onChange={(e) => setDomainName(e.target.value)}
            placeholder="e.g. Backend & Databases"
            className="h-9 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
          />
          <input
            type="text"
            value={domainDesc}
            onChange={(e) => setDomainDesc(e.target.value)}
            placeholder="Short description"
            className="h-9 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
          />
        </div>
        <button type="submit" className="h-8 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-white">
          Add Domain
        </button>
        <div className="flex flex-wrap gap-2 pt-2">
          {domains.map((d) => (
            <span key={d.id} className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-[11px]">
              {d.name}
            </span>
          ))}
        </div>
      </form>

      {/* All Flows */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">All Flows ({flows.length})</h2>
        {flows.map((f) => (
          <div
            key={f.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div>
              <span className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                {f.domains?.name} · {f.status}
              </span>
              <h3 className="text-sm font-semibold">{f.title}</h3>
              {f.profiles && (
                <p className="text-xs text-[var(--text-muted)]">
                  Author: {f.profiles.full_name || f.profiles.username}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => togglePublish(f)}
                className="h-8 rounded-md border border-[var(--border)] px-3 text-xs hover:bg-[var(--surface-muted)]"
              >
                {f.status === "published" ? "Unpublish" : "Publish"}
              </button>
              <button
                type="button"
                onClick={() => deleteFlow(f.id)}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 text-xs text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
