import Link from "next/link";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";

const FAQS = [
  {
    q: "How does entry placement work?",
    a: "New candidates complete a 25-question onboarding screening (MCQs + short typed answers). MCQs auto-score into Beginner (0–40%), Intermediate (41–75%), or Advanced (76–100%). When enrolling in a flow, a short 5–15 question check skips steps below your level—while keeping them clickable for review.",
  },
  {
    q: "Why is there a limit of 3 active flows?",
    a: "Focus beats collecting 20 half-finished playlists. Candidates can run up to 3 active flows at once and archive/drop any flow to free a slot without losing completed step history.",
  },
  {
    q: "Are learning resources free?",
    a: "Yes. SkillSync never paywalls content. Experts curate the best free documentation (MDN, Figma Help, AWS Docs, Scikit-learn, fast.ai) and open videos.",
  },
  {
    q: "How do Expert Validators verify a project?",
    a: "After completing a flow's steps, you submit a GitHub repo URL, optional live demo URL, and a written explanation of your decisions. An Expert Validator reviews your code, screening answers, and explanation—and can approve, request changes, or comment directly on the submission.",
  },
  {
    q: "Why do Experts and Recruiters start as Pending?",
    a: "To keep quality high, newly signed-up Experts and Recruiters can log in and set up their profile/company right away, while publishing flows or posting jobs unlocks once an Admin approves them.",
  },
];

export default function DocsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">Documentation &amp; FAQ</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">How SkillSync Works</h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Everything you need to know about screenings, flows, expert verification, and hiring.
        </p>

        <div className="mt-10 space-y-4">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="text-sm font-semibold">{item.q}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{item.a}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-6">
          <h3 className="text-sm font-semibold">Ready to try it?</h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Create a Candidate, Expert, or Recruiter account in seconds.
          </p>
          <div className="mt-4 flex gap-3">
            <Link href="/signup" className="rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white">
              Get Started
            </Link>
            <Link href="/login" className="rounded-md border border-[var(--border)] px-4 py-2 text-xs font-medium">
              Login
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
