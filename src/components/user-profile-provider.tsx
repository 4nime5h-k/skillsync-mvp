"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Profile } from "@/lib/types";

interface UpdateProfileResult {
  error: string | null;
  data: Profile | null;
}

interface UserProfileContextValue {
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<Profile | null>;
  updateProfile: (patch: Partial<Profile>) => Promise<UpdateProfileResult>;
  hydrateProfile: (p: Profile | null) => void;
}

const UserProfileContext = createContext<UserProfileContextValue>({
  profile: null,
  loading: true,
  refreshProfile: async () => null,
  updateProfile: async () => ({ error: "Profile provider not mounted", data: null }),
  hydrateProfile: () => {},
});

function withCacheBust(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("t", String(Date.now()));
    return parsed.toString();
  } catch {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}t=${Date.now()}`;
  }
}

export function UserProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const profileRef = useRef<Profile | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return null;
    }
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setProfile(null);
      setLoading(false);
      return null;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error || !data) {
      setLoading(false);
      return profileRef.current;
    }

    const loaded = data as Profile;
    setProfile(loaded);
    setLoading(false);
    return loaded;
  }, []);

  const hydrateProfile = useCallback((p: Profile | null) => {
    if (!p) return;
    setProfile((prev) => {
      if (prev && prev.id === p.id) {
        // Keep fresher client state if already hydrated for same user, unless server has newer credits/streak
        return { ...p, ...prev, credits: p.credits ?? prev.credits, streak_days: p.streak_days ?? prev.streak_days };
      }
      return p;
    });
    setLoading(false);
  }, []);

  const updateProfile = useCallback(async (patch: Partial<Profile>): Promise<UpdateProfileResult> => {
    const current = profileRef.current;
    if (!current) {
      return { error: "No authenticated user profile loaded.", data: null };
    }

    const nextPatch: Partial<Profile> = { ...patch };
    if (
      typeof nextPatch.avatar_id === "string" &&
      (nextPatch.avatar_id.startsWith("http://") || nextPatch.avatar_id.startsWith("https://"))
    ) {
      nextPatch.avatar_id = withCacheBust(nextPatch.avatar_id);
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .update(nextPatch)
      .eq("id", current.id)
      .select("*")
      .single();

    if (error) {
      return { error: error.message, data: null };
    }

    const updated = (data as Profile) || ({ ...current, ...nextPatch } as Profile);
    setProfile(updated);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("skillsync-profile-updated"));
    }
    return { error: null, data: updated };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    queueMicrotask(() => {
      void refreshProfile();
    });

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setProfile(null);
        setLoading(false);
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        void refreshProfile();
      }
    });

    const onProfileEvent = () => {
      void refreshProfile();
    };
    window.addEventListener("skillsync-profile-updated", onProfileEvent);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("skillsync-profile-updated", onProfileEvent);
    };
  }, [refreshProfile]);

  return (
    <UserProfileContext.Provider
      value={{
        profile,
        loading,
        refreshProfile,
        updateProfile,
        hydrateProfile,
      }}
    >
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  return useContext(UserProfileContext);
}
