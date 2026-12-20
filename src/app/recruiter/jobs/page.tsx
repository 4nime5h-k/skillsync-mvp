"use client";

import { useEffect, useState } from "react";
import { Check, Edit3, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";

interface JobRow {
  id: string;
  title: string;
  company: string;
  location: string;
  employment_type: string;
  salary_range: string;
  description: string;
  required_badges: string[];
  required_tags: string[];
  status: "open" | "closed";
}

export default function RecruiterJobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [appCounts, setAppCounts] = useState<Record<string, number>>({});
  const [availableBadges, setAvailableBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("Northstar Labs");
  const [location, setLocation] = useState("Remote");
  const [employmentType, setEmploymentType] = useState("Internship");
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

    setJobs((jobsData as JobRow[]) || []);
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

  const openCreate = () => {
    setEditingId(null);
    setTitle("");
    setLocation("Remote");
    setEmploymentType("Internship");
    setSalaryRange("");
    setDescription("");
    setRequiredBadges([]);
    setRequiredTags([]);
    setDrawerOpen(true);
  };

  const openEdit = (job: JobRow) => {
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

  const toggleBadge = (badge: string) => {
    setRequiredBadges((prev) =>
      prev.includes(badge) ? prev.filter((b) => b !== badge) : [...prev, badge]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const payload = {
      recruiter_id: user.id,
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      employment_type: employmentType,
      salary_range: salaryRange.trim(),
      description: description.trim(),
      required_badges: requiredBadges,
      required_tags: requiredTags,
    };

    if (editingId) {
      await supabase.from("jobs").update(payload).eq("id", editingId);
    } else {
      await supabase.from("jobs").insert({ ...payload, status: "open" });
    }

    setSaving(false);
    setDrawerOpen(false);
    await load();
  };

  const toggleStatus = async (job: JobRow) => {
    const supabase = createClient();
    await supabase
      .from("jobs")
      .update({ status: job.status === "open" ? "closed" : "open" })
      .eq("id", job.id);
    await load();
  };

  const deleteJob = async (id: string) => {
    const supabase = createClient();
    await supabase.from("jobs").delete().eq("id", id);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading jobs...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Badge-Gated Jobs</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Require Verified Badges and skill tags so only proven builders can apply.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          <Plus className="h-3.5 w-3.5" /> Post Job
        </button>
      </div>

      <div className="space-y-3">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#F59E0B]/45 bg-[var(--surface)] p-5 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-semibold">{job.title}</span>
                <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-medium text-[#F59E0B]">
                  Recruiter Direct
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] uppercase ${
                    job.status === "open"
                      ? "bg-[#27A644]/15 text-[#27A644]"
                      : "border border-[var(--border)] text-[var(--text-muted)]"
                  }`}
                >
                  {job.status}
                </span>
                <span className="rounded-[5px] border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {appCounts[job.id] || 0} applicants
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                {job.company} · {job.location} · {job.employment_type}
                {job.salary_range ? ` · ${job.salary_range}` : ""}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(job.required_badges || []).map((b) => (
                  <span
                    key={b}
                    className="rounded-full bg-[#27A644]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]"
                  >
                    {b}
                  </span>
                ))}
                {(job.required_tags || []).map((t) => (
                  <span
                    key={t}
                    className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => toggleStatus(job)}
                className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
              >
                {job.status === "open" ? "Close Role" : "Reopen Role"}
              </button>
              <button
                type="button"
                onClick={() => openEdit(job)}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
              >
                <Edit3 className="h-3 w-3" /> Edit
              </button>
              <button
                type="button"
                onClick={() => deleteJob(job.id)}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#EB5757]/30 px-2.5 text-[12px] text-[#EB5757] hover:bg-[#EB5757]/10"
              >
                <Trash2 className="h-3 w-3" /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Job Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[540px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-[18px] font-semibold">
                {editingId ? "Edit Job" : "Post Badge-Gated Job"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Job Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Junior Product Designer"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Company</label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Location</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Type</label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                  >
                    <option>Internship</option>
                    <option>Full-time</option>
                    <option>Part-time</option>
                    <option>Contract</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Salary (optional)</label>
                  <input
                    type="text"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    placeholder="$30/hr"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">
                  Required SkillSync Badges (Gate)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {availableBadges.map((b) => {
                    const active = requiredBadges.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBadge(b)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-[#27A644] bg-[#27A644]/15 text-[#27A644]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">
                  Required Skill Tags (Keyword Match)
                </label>
                <TagPicker selected={requiredTags} onChange={setRequiredTags} />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Role Description</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Save Job" : "Publish Job"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
