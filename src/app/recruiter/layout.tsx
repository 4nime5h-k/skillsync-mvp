import { requireRole } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";

export default async function RecruiterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["recruiter"]);
  return <PortalShell profile={profile}>{children}</PortalShell>;
}
