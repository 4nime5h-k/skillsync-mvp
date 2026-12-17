"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Domain, Job } from "@/lib/types";

export default function RecruiterJobsPage() {
  const [approved, setApproved] = useState(false);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("Remote");
  const [employmentType, setEmploymentType] = useState("Internship");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [salaryRange, setSalaryRange] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: prof }, { data: doms }, { data: jobsData }] = await Promise.all([
      supabase.from("profiles").select("approval_status, company_name").eq("id", user.id).single(),
      supabase.from("domains").select("*").order("name"),
      supabase.from("jobs").select("*").eq("recruiter_id", user.id).order("created_at", { ascending: false }),
    ]);

    setApproved(prof?.approval_status === "approved");
    if (!company && prof?.company_name) setCompany(prof.company_name);
    setDomains((doms as Domain[]) || []);
    setJobs((jobsData as Job[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSkill = (name: string) => {
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const createJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approved) return;
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("jobs").insert({
      recruiter_id: user.id,
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      employment_type: employmentType,
      required_skills: selectedSkills,
      salary_range: salaryRange.trim(),
      description: description.trim(),
      status: "open",
    });

    setTitle("");
    setSelectedSkills([]);
    setSalaryRange("");
    setDescription("");
    setSaving(false);
    await load();
  };

  const toggleStatus = async (job: Job) => {
    const supabase = createClient();
    await supabase
      .from("jobs")
      .update({ status: job.status === "open" ? "closed" : "open" })
      .eq("id", job.id);
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading jobs...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Jobs</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Post roles with required SkillSync domain tags so verified candidates match automatically.
        </p>
      </div>

      <form onSubmit={createJob} className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-sm font-semibold">Post a Job</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Job Title</label>
            <input
              type="text"
              required
              disabled={!approved}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Frontend Engineer Intern"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Company</label>
            <input
              type="text"
              required
              disabled={!approved}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Location / Remote</label>
            <input
              type="text"
              required
              disabled={!approved}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Employment Type</label>
            <select
              disabled={!approved}
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            >
              <option>Internship</option>
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Contract</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Salary (optional)</label>
            <input
              type="text"
              disabled={!approved}
              value={salaryRange}
              onChange={(e) => setSalaryRange(e.target.value)}
              placeholder="$30/hr or $70k-$90k"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium">Required SkillSync Domains</label>
          <div className="flex flex-wrap gap-2">
            {domains.map((d) => {
              const active = selectedSkills.includes(d.name);
              return (
                <button
                  key={d.id}
                  type="button"
                  disabled={!approved}
                  onClick={() => toggleSkill(d.name)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                  }`}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium">Description</label>
          <textarea
            rows={3}
            required
            disabled={!approved}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] p-3 text-xs outline-none disabled:opacity-50"
          />
        </div>

        <button
          type="submit"
          disabled={!approved || saving}
          className="h-9 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white disabled:opacity-50"
        >
          {saving ? "Posting..." : approved ? "Publish Job" : "Approval Required to Post"}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Your Posted Jobs ({jobs.length})</h2>
        {jobs.map((job) => (
          <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div>
              <span className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                {job.status} · {job.employment_type} · {job.location}
              </span>
              <h3 className="text-sm font-semibold">{job.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => toggleStatus(job)}
              className="h-8 rounded-md border border-[var(--border)] px-3 text-xs hover:bg-[var(--surface-muted)]"
            >
              {job.status === "open" ? "Close Role" : "Reopen Role"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
