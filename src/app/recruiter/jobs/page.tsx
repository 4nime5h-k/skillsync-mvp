"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, Plus, Trash2, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";
import { JobCard, JobCardData } from "@/components/job-card";
import { CollapsibleListSection } from "@/components/collapsible-list";

export default function RecruiterJobsPage() {
  const [jobs, setJobs] = useState<JobCardData[]>([]);
  const [appCounts, setAppCounts] = useState<Record<string, number>>({});
  const [availableBadges, setAvailableBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("Northstar Labs");
  const [location, setLocation] = useState("Remote");
  const [employmentType, setEmploymentType] = useState("Full-Time");
  const [salaryRange, setSalaryRange] = useState("");
  const [description, setDescription] = useState("");
  const [requiredBadges, setRequiredBadges] = useState<string[]>([]);
  const [requiredTags, setRequiredTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: jobsData }, { data: appsData }, { data: flowBadges }, { data: prof }] =
      await Promise.all([
        supabase.from("jobs").select("*").order("created_at", { ascending: false }),
        supabase.from("applications").select("job_id"),
        supabase.from("flows").select("badge_name"),
        user
          ? supabase.from("profiles").select("company_name").eq("id", user.id).single()
          : Promise.resolve({ data: null }),
      ]);

    const counts: Record<string, number> = {};
    for (const a of (appsData as { job_id: string }[]) || []) {
      counts[a.job_id] = (counts[a.job_id] || 0) + 1;
    }

    const distinctBadges = Array.from(
      new Set(((flowBadges as { badge_name: string }[]) || []).map((f) => f.badge_name))
    );

    if (prof?.company_name && !editingId) {
      setCompany(prof.company_name);
    }

    setJobs((jobsData as JobCardData[]) || []);
    setAppCounts(counts);
    setAvailableBadges(distinctBadges);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEdit = (job: JobCardData) => {
    setEditingId(job.id);
    setTitle(job.title);
    setCompany(job.company);
    setLocation(job.location);
    setEmploymentType(job.employment_type);
    setSalaryRange(job.salary_range || "");
    setDescription(job.description);
    setRequiredBadges(job.required_badges || []);
    setRequiredTags(job.required_tags || []);
    setDrawerOpen(true);
  };

  const toggleBadge = (b: string) => {
    setRequiredBadges((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    const supabase = createClient();
    await supabase
      .from("jobs")
      .update({
        title: title.trim(),
        company: company.trim(),
        location: location.trim(),
        employment_type: employmentType,
        salary_range: salaryRange.trim(),
        description: description.trim(),
        required_badges: requiredBadges,
        required_tags: requiredTags,
      })
      .eq("id", editingId);
    setSaving(false);
    setDrawerOpen(false);
    await load();
  };

  const toggleStatus = async (job: JobCardData) => {
    const nextStatus = job.status === "open" ? "closed" : "open";
    const supabase = createClient();
    await supabase.from("jobs").update({ status: nextStatus }).eq("id", job.id);
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)));
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    await supabase.from("jobs").delete().eq("id", id);
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading job board...</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Badge-Gated Job Board</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Post roles gated by Verified Badges so only proven candidates can apply.
          </p>
        </div>

        <Link
          href="/recruiter/jobs/new"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          <Plus className="h-3.5 w-3.5" /> Post Job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-[14px] font-medium">No jobs posted yet</p>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Click &ldquo;Post Job&rdquo; above to launch your first badge-gated role.
          </p>
        </div>
      ) : (
        <CollapsibleListSection
          items={jobs}
          limit={6}
          renderItems={(items) => (
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((job) => {
                const count = appCounts[job.id] || 0;
                return (
                  <JobCard
                    key={job.id}
                    job={job}
                    footer={
                      <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <Link
                          href="/recruiter/pipeline"
                          className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          <Users className="h-3.5 w-3.5" /> {count} applicant{count === 1 ? "" : "s"}
                        </Link>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleStatus(job)}
                            className={`h-7 rounded-[6px] border px-2 font-mono text-[10px] font-medium ${
                              job.status === "open"
                                ? "border-[#27A644]/35 bg-[#27A644]/10 text-[#27A644]"
                                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                            }`}
                          >
                            {job.status === "open" ? "Open" : "Closed"}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(job)}
                            className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2 text-[11px] hover:bg-[var(--surface-hover)]"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(job.id)}
                            className="inline-flex h-7 items-center rounded-[6px] border border-[#EF4444]/30 px-2 text-[11px] text-[#EF4444] hover:bg-[#EF4444]/10"
                            title="Delete job"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}
        />
      )}

      {/* Quick Edit Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border)] bg-[var(--bg)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h2 className="text-[16px] font-semibold">Edit Job Role</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Job Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Company
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px]"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Type
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 text-[12px]"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-Time">Part-Time</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Pay Rate
                  </label>
                  <input
                    type="text"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Description
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-muted)]">
                  Required Badges
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {availableBadges.map((b) => {
                    const active = requiredBadges.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBadge(b)}
                        className={`rounded-[6px] border px-2 py-1 font-mono text-[11px] ${
                          active
                            ? "border-[#27A644] bg-[#27A644]/15 text-[#27A644]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Required Tags
                </label>
                <TagPicker selected={requiredTags} onChange={setRequiredTags} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
