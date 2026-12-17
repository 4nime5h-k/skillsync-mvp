import { requireRole } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";

export default async function ExpertLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["expert"]);
  return <PortalShell profile={profile}>{children}</PortalShell>;
}
