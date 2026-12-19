import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const FALLBACK_FLOWS = [
  {
    id: "1",
    title: "UI/UX & Figma",
    badge_name: "UI/UX Verified",
    description: "Master visual hierarchy, auto-layout frames, wireframing, and design systems using free industry guides and Figma.",
    required_tags: ["Figma", "Auto-Layout", "Wireframing", "Design System"],
  },
  {
    id: "2",
    title: "Web Basics",
    badge_name: "Web Basics Verified",
    description: "Build rock-solid semantic HTML, responsive CSS layouts, and modern JavaScript fundamentals.",
    required_tags: ["HTML/CSS", "JavaScript", "Responsive UI"],
  },
  {
    id: "3",
    title: "Cloud & Migration",
    badge_name: "Cloud Ready",
    description: "Learn AWS S3, Azure migration patterns, and containerized deployments beyond localhost.",
    required_tags: ["AWS S3", "Azure", "Migration", "Docker"],
  },
  {
    id: "4",
    title: "Backend & APIs",
    badge_name: "API Builder",
    description: "Design REST APIs, relational PostgreSQL schemas, and secure authentication workflows.",
    required_tags: ["REST API", "PostgreSQL", "Auth"],
  },
];

export default async function ResourcesPage() {
  let flows = FALLBACK_FLOWS;

  if (isSupabaseServerConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("flows")
      .select("id, title, badge_name, description, required_tags")
      .eq("status", "published")
      .order("created_at", { ascending: true });

    if (data && data.length > 0) {
      flows = data.map((f) => ({
        id: String(f.id),
        title: String(f.title),
        badge_name: String(f.badge_name),
        description: String(f.description || ""),
        required_tags: (f.required_tags as string[]) || [],
      }));
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-14 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
          Starter Flows
        </p>
        <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.015em]">
          Curated Learning Flows
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] text-[var(--text-muted)]">
          Every flow pairs free external resources with an 80% practical MCQ gate, tag-filtered submission, and human Expert Validation.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {flows.map((flow) => (
            <div
              key={flow.id}
              className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#27A644]/30 bg-[#27A644]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]">
                  <Layers className="h-3 w-3" /> {flow.badge_name}
                </span>
                <h2 className="mt-3 text-[16px] font-semibold">{flow.title}</h2>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
                  {flow.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {flow.required_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-6">
                <Link
                  href="/signup?role=candidate"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent)] hover:underline"
                >
                  Start flow <ArrowRight className="h-3.5 w-3.5" />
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
