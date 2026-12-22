"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, Check, HelpCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";
import { JobCard, JobCardData } from "@/components/job-card";

export default function RecruiterNewJobPage() {
  const router = useRouter();
  const [availableBadges, setAvailableBadges] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("Northstar Labs");
  const [location, setLocation] = useState("Remote");
  const [employmentType, setEmploymentType] = useState("Full-Time");
  const [salaryRange, setSalaryRange] = useState("$90k – $120k");
  const [description, setDescription] = useState("");
  const [requiredBadges, setRequiredBadges] = useState<string[]>([]);
  const [requiredTags, setRequiredTags] = useState<string[]>([]);
  const [hiddenTags, setHiddenTags] = useState<string[]>([]);
  const [shortlistLimit, setShortlistLimit] = useState(50);
  const [applyUrl, setApplyUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const [{ data: flowBadges }, { data: prof }] = await Promise.all([
        supabase.from("flows").select("badge_name"),
        user
          ? supabase.from("profiles").select("company_name").eq("id", user.id).single()
          : Promise.resolve({ data: null }),
      ]);
      const distinct = Array.from(
        new Set(((flowBadges as { badge_name: string }[]) || []).map((f) => f.badge_name))
      );
      setAvailableBadges(distinct);
      if (prof?.company_name) setCompany(prof.company_name);
    };
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const toggleBadge = (b: string) => {
    setRequiredBadges((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !description.trim()) {
      setError("Please fill in job title, company, and description.");
      return;
    }
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setSaving(false);
      return;
    }

    const { error: insErr } = await supabase.from("jobs").insert({
      recruiter_id: user.id,
      title: title.trim(),
      company: company.trim(),
      location: location.trim() || "Remote",
      employment_type: employmentType,
      salary_range: salaryRange.trim(),
      description: description.trim(),
      required_badges: requiredBadges,
      required_tags: requiredTags,
      hidden_tags: hiddenTags.slice(0, 15),
      shortlist_limit: Number(shortlistLimit) || 50,
      apply_url: applyUrl.trim(),
      status: "open",
    });

    if (insErr) {
      setError(insErr.message);
      setSaving(false);
      return;
    }

    router.push("/recruiter/jobs");
  };

  const previewJob: JobCardData = {
    id: "preview",
    title: title || "Frontend Product Engineer",
    company: company || "Northstar Labs",
    location: location || "Remote",
    employment_type: employmentType,
    salary_range: salaryRange,
    description:
      description ||
      "Describe the role, stack, and what verified SkillSync candidates will build in their first 90 days.",
    required_badges: requiredBadges,
    required_tags: requiredTags,
    status: "open",
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push("/recruiter/jobs")}
          className="mb-2 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Job Board
        </button>
        <div className="flex items-center gap-2">
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Post a Badge-Gated Role
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F59E0B]">
            <Briefcase className="h-3 w-3" /> Recruiter Gold
          </span>
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Only candidates who hold your required Verified Badges can apply — zero unverified resume spam.
        </p>
      </div>

      {error && (
        <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2.5 text-[13px] text-[#EF4444]">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <form
          onSubmit={handlePublish}
          className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
        >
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
                placeholder="e.g. Junior UI/UX Engineer"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none focus:border-[#F59E0B]"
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
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Location / Mode
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Remote / Hybrid / NYC"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Employment Type
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Part-Time">Part-Time</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Pay Rate / Salary
              </label>
              <input
                type="text"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder="$90k – $120k or $30/hr"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Role Description & Responsibilities
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what the candidate will work on, team culture, and hiring process..."
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-muted)]">
              Required Verified Badges (click to gate)
            </label>
            <div className="flex flex-wrap gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-2.5">
              {availableBadges.length === 0 ? (
                <span className="text-[12px] text-[var(--text-faint)]">No badges available yet.</span>
              ) : (
                availableBadges.map((b) => {
                  const active = requiredBadges.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => toggleBadge(b)}
                      className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition ${
                        active
                          ? "border-[#27A644] bg-[#27A644]/15 font-semibold text-[#27A644]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {active ? "✓ " : ""}
                      {b}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Skill Tags (supports VS Code autocomplete & custom tags)
            </label>
            <TagPicker selected={requiredTags} onChange={setRequiredTags} />
          </div>

          <div className="rounded-[10px] border border-[#F59E0B]/35 bg-[#F59E0B]/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#F59E0B]">
                <span>Custom Skills (Max 15)</span>
                <span
                  title="Custom skills added here can be viewed only by you. Candidates cannot see them, and our engine scores their applications against them."
                  className="inline-flex cursor-help text-[#F59E0B]/80 hover:text-[#F59E0B]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </span>
              </label>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {hiddenTags.length}/15
              </span>
            </div>
            <TagPicker
              selected={hiddenTags}
              onChange={(next) => setHiddenTags(next.slice(0, 15))}
              placeholder="e.g. Figma, FigJam, Dribbble, UI8..."
            />

            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  Auto-Filter Limit (e.g., Top 50 of 1,000)
                </label>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={shortlistLimit}
                  onChange={(e) => setShortlistLimit(Math.max(1, Number(e.target.value) || 50))}
                  className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-[12px] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                  External Reference / Career URL (Optional)
                </label>
                <input
                  type="url"
                  value={applyUrl}
                  onChange={(e) => setApplyUrl(e.target.value)}
                  placeholder="https://company.com/careers/role"
                  className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-[12px] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {saving ? "Publishing..." : "Publish Role"}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-faint)]">
            Live Candidate Card Preview
          </p>
          <JobCard
            job={previewJob}
            footer={
              <span className="text-[11px] text-[var(--text-muted)]">
                Visible to badge-verified candidates
              </span>
            }
          />
        </div>
      </div>
    </div>
  );
}
