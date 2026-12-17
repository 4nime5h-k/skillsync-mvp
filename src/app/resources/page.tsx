import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const FALLBACK_FLOWS = [
  {
    id: "1",
    title: "Frontend Foundations to Production React",
    description: "Bridge the gap between basic HTML/CSS scripts and structured, accessible, state-driven React applications.",
    domain: "Frontend Web Dev",
  },
  {
    id: "2",
    title: "UI/UX & Figma for Engineers",
    description: "Learn spacing grids, typography, component variants, and handoff workflows so your apps look intentional.",
    domain: "UI/UX & Figma",
  },
  {
    id: "3",
    title: "Cloud & AWS Deployment Essentials",
    description: "Stop keeping projects on localhost. Understand IAM, S3 static hosting, compute, and CI/CD.",
    domain: "Cloud / AWS Basics",
  },
  {
    id: "4",
    title: "Applied Machine Learning Foundations",
    description: "Go from NumPy & Pandas data prep to training, validating, and explaining baseline ML models.",
    domain: "Machine Learning Basics",
  },
];

export default async function ResourcesPage() {
  let flows: { id: string; title: string; description: string; domain: string }[] = FALLBACK_FLOWS;

  if (isSupabaseServerConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("flows")
      .select("id, title, description, domains(name)")
      .eq("status", "published")
      .order("created_at", { ascending: true });

    if (data && data.length > 0) {
      flows = data.map((f: Record<string, unknown>) => {
        const dom = f.domains as { name?: string } | null;
        return {
          id: String(f.id),
          title: String(f.title),
          description: String(f.description || ""),
          domain: dom?.name || "General",
        };
      });
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">Curated Roadmaps</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Expert-Curated Learning Flows</h1>
        <p className="mt-3 max-w-2xl text-sm text-[var(--text-muted)]">
          Every flow is built from free external documentation, guides, and videos—paired with hands-on mini tasks and a real end project.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {flows.map((flow) => (
            <div key={flow.id} className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  <BookOpen className="h-3 w-3" /> {flow.domain}
                </span>
                <h2 className="mt-3 text-base font-semibold">{flow.title}</h2>
                <p className="mt-2 text-sm text-[var(--text-muted)]">{flow.description}</p>
              </div>
              <div className="mt-6">
                <Link
                  href="/signup?role=candidate"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
                >
                  Start flow after screening <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
