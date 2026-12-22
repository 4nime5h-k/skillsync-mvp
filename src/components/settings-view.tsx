"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, HelpCircle, LogOut, Shield, SunMoon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ProfileSettings, roleLabel, UserRole } from "@/lib/types";
import { ThemeToggle } from "./theme-toggle";
import { useUserProfile } from "./user-profile-provider";

export function SettingsView() {
  const router = useRouter();
  const { profile, loading: profileLoading, updateProfile } = useUserProfile();
  const [settings, setSettings] = useState<ProfileSettings>({
    email_notifications: true,
    public_profile: true,
    show_on_leaderboard: true,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.settings_json) {
      queueMicrotask(() => {
        setSettings({
          email_notifications: profile.settings_json?.email_notifications ?? true,
          public_profile: profile.settings_json?.public_profile ?? true,
          show_on_leaderboard: profile.settings_json?.show_on_leaderboard ?? true,
        });
      });
    }
  }, [profile]);

  const email = profile?.email || "";
  const role: UserRole = (profile?.role as UserRole) || "candidate";

  const saveSettings = async (next: ProfileSettings) => {
    const prev = settings;
    setSettings(next);
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    const mergedSettings = {
      ...(profile?.settings_json || {}),
      ...next,
    } as ProfileSettings;
    const { error } = await updateProfile({ settings_json: mergedSettings });
    setSaving(false);
    if (error) {
      setSettings(prev);
      setErrorMsg(`Failed to save settings: ${error}`);
      return;
    }
    setSavedMsg("Settings saved.");
  };

  const replayTour = async () => {
    setErrorMsg(null);
    const { error } = await updateProfile({ tour_completed: false });
    if (error) {
      setErrorMsg(`Failed to reset tour: ${error}`);
      return;
    }
    router.refresh();
    setSavedMsg("Onboarding tour reset — reload or navigate to see it.");
  };

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (profileLoading && !profile) {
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

        {errorMsg && (
          <p className="text-[12px] text-[#EB5757]">{errorMsg}</p>
        )}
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
