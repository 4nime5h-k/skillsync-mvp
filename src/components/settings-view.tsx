"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, HelpCircle, LogOut, Shield, SunMoon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ProfileSettings, roleLabel, UserRole } from "@/lib/types";
import { ThemeToggle } from "./theme-toggle";

export function SettingsView() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("candidate");
  const [settings, setSettings] = useState<ProfileSettings>({
    email_notifications: true,
    public_profile: true,
    show_on_leaderboard: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: p } = await supabase
        .from("profiles")
        .select("id, email, role, settings_json")
        .eq("id", user.id)
        .single();
      if (p) {
        setUserId(p.id);
        setEmail(p.email);
        setRole(p.role as UserRole);
        if (p.settings_json) {
          setSettings({
            email_notifications: p.settings_json.email_notifications ?? true,
            public_profile: p.settings_json.public_profile ?? true,
            show_on_leaderboard: p.settings_json.show_on_leaderboard ?? true,
          });
        }
      }
      setLoading(false);
    };
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const saveSettings = async (next: ProfileSettings) => {
    setSettings(next);
    setSaving(true);
    setSavedMsg(null);
    const supabase = createClient();
    await supabase.from("profiles").update({ settings_json: next }).eq("id", userId);
    setSaving(false);
    setSavedMsg("Settings saved.");
  };

  const replayTour = async () => {
    const supabase = createClient();
    await supabase.from("profiles").update({ tour_completed: false }).eq("id", userId);
    router.refresh();
    setSavedMsg("Onboarding tour reset — reload or navigate to see it.");
  };

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading settings...</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Settings</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Manage appearance, privacy, notifications, and workspace preferences.
        </p>
      </div>

      {/* Appearance */}
      <div className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-3">
          <SunMoon className="h-4 w-4 text-[var(--text-muted)]" />
          <div>
            <p className="text-[14px] font-medium">Theme</p>
            <p className="text-[12px] text-[var(--text-muted)]">
              Switch between Linear Dark and Attio Light mode.
            </p>
          </div>
        </div>
        <ThemeToggle />
      </div>

      {/* Privacy & Notifications */}
      <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[14px] font-medium">Privacy &amp; Notifications</h2>
        </div>

        {[
          {
            key: "email_notifications" as const,
            title: "In-App & Activity Alerts",
            desc: "Receive notifications for badge approvals, messages, and pipeline updates.",
          },
          {
            key: "public_profile" as const,
            title: "Public Showcase Profile (/u/username)",
            desc: "Allow recruiters and peers to view your verified badges and project links.",
          },
          {
            key: "show_on_leaderboard" as const,
            title: "Appear on Community Leaderboard",
            desc: "Show your rank, credits, and streak in the c/ community rankings.",
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-center justify-between gap-4 border-t border-[var(--border)] pt-3.5"
          >
            <div>
              <p className="text-[13px] font-medium">{item.title}</p>
              <p className="text-[12px] text-[var(--text-muted)]">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={settings[item.key]}
              disabled={saving}
              onChange={(e) => saveSettings({ ...settings, [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[var(--accent)]"
            />
          </label>
        ))}

        {savedMsg && (
          <p className="inline-flex items-center gap-1.5 text-[12px] text-[#27A644]">
            <Check className="h-3.5 w-3.5" /> {savedMsg}
          </p>
        )}
      </div>

      {/* Onboarding & Account */}
      <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium">Account</p>
            <p className="font-mono text-[12px] text-[var(--text-muted)]">
              {email} · {roleLabel(role)}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] pt-3.5">
          <div>
            <p className="text-[13px] font-medium">Onboarding Walkthrough</p>
            <p className="text-[12px] text-[var(--text-muted)]">
              Replay the first-time SkillSync workspace tour.
            </p>
          </div>
          <button
            type="button"
            onClick={replayTour}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
          >
            <HelpCircle className="h-3.5 w-3.5" /> Replay Tour
          </button>
        </div>
      </div>
    </div>
  );
}
