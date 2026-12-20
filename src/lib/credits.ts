import type { SupabaseClient } from "@supabase/supabase-js";

export async function awardCreditsAndStreak(
  supabase: SupabaseClient,
  userId: string,
  points: number,
  reason: string,
  category = "activity"
) {
  const { error } = await supabase.rpc("award_user_credits", {
    target_user_id: userId,
    pts: points,
    reason_text: reason,
    cat: category,
  });

  if (error) {
    // Fallback if RPC isn't deployed yet
    const { data: prof } = await supabase
      .from("profiles")
      .select("credits, streak_days")
      .eq("id", userId)
      .single();

    await supabase
      .from("profiles")
      .update({
        credits: (prof?.credits ?? 0) + points,
        streak_days: Math.max(prof?.streak_days ?? 0, 1),
      })
      .eq("id", userId);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("skillsync-profile-updated"));
  }
}
