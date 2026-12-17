"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { roleHomePath } from "@/lib/types";
import { SkillSyncLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

type SignupRole = "candidate" | "expert" | "recruiter";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role");
  const initialRole: SignupRole =
    initialRoleParam === "expert" || initialRoleParam === "recruiter"
      ? initialRoleParam
      : "candidate";

  const [role, setRole] = useState<SignupRole>(initialRole);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase is not configured yet. Add your keys to .env.local first.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            username: username.trim().toLowerCase(),
            role,
            company_name: role === "recruiter" ? companyName.trim() : "",
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (!data.session) {
        setError(
          "Account created, but email confirmation is enabled in Supabase. Turn OFF Confirm Email in Supabase Auth settings for instant login, or check your inbox."
        );
        setLoading(false);
        return;
      }

      if (role === "candidate") {
        router.push("/candidate/screening");
      } else {
        router.push(roleHomePath(role));
      }
      router.refresh();
    } catch {
      setError("Unexpected error creating account.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-lg">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Create your SkillSync account</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Choose your role to get started. Experts and Recruiters can set up their profile immediately while pending Admin approval.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSignup} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium">I am joining as</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "candidate", label: "Candidate" },
                { id: "expert", label: "Expert" },
                { id: "recruiter", label: "Recruiter" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRole(opt.id)}
                className={`h-9 rounded-md border text-xs font-medium transition ${
                  role === opt.id
                    ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ankit Sharma"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ankit"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        {role === "recruiter" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium">Company Name</label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Northstar Labs"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 6 characters"
            className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create Account"}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <p className="text-center text-xs text-[var(--text-muted)]">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[var(--accent)] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="flex h-16 items-center justify-between border-b border-[var(--border)] px-4 sm:px-6">
        <SkillSyncLogo href="/" />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={<div className="text-sm text-[var(--text-muted)]">Loading...</div>}>
          <SignupForm />
        </Suspense>
      </main>
    </div>
  );
}
