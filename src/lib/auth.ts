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

  const role = profile.role as UserRole;
  if (!allowedRoles.includes(role)) {
    redirect(roleHomePath(role));
  }

  return { profile: profile as Profile };
}
