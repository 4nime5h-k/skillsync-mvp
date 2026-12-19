"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { roleHomePath, UserRole } from "@/lib/types";
import { SkillSyncLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = isSupabaseConfigured();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase environment variables are missing.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        setError(signInError?.message || "Invalid email or password.");
        setLoading(false);
        return;
      }

      const { data: profile, error: profError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profError || !profile) {
        setError("Profile not found. Ensure supabase/schema.sql has been executed.");
        setLoading(false);
        return;
      }

      router.push(roleHomePath(profile.role as UserRole));
      router.refresh();
    } catch {
      setError("Unexpected error signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4 sm:px-6">
        <SkillSyncLogo href="/" />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm space-y-6 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
          <div>
            <h1 className="text-[20px] font-semibold tracking-[-0.015em]">Sign in to SkillSync</h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Routes automatically to your Candidate, Validator, or Recruiter workspace.
            </p>
          </div>

          {!configured && (
            <div className="flex items-start gap-2 rounded-[6px] border border-[#F0BF00]/30 bg-[#F0BF00]/10 p-3 text-[12px] text-[#F0BF00]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Add your Supabase URL and Anon Key in environment variables.</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="candidate@skillsync.test"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] text-[13px] font-medium text-[var(--btn-primary-fg)] transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </form>

          <p className="text-center text-[12px] text-[var(--text-muted)]">
            New to SkillSync?{" "}
            <Link href="/signup" className="font-medium text-[var(--accent)] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
