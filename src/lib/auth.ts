import { redirect } from "next/navigation";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { Profile, UserRole, roleHomePath } from "@/lib/types";

export async function requireRole(allowedRoles: UserRole[]): Promise<{
  profile: Profile;
}> {
  if (!isSupabaseServerConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  if (!profile.is_active) {
    redirect("/login?error=deactivated");
  }

  if (!allowedRoles.includes(profile.role as UserRole)) {
    redirect(roleHomePath(profile.role as UserRole));
  }

  return { profile: profile as Profile };
}
