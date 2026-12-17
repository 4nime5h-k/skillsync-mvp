import { requireRole } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";

export default async function CandidateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(["candidate"]);
  return <PortalShell profile={profile}>{children}</PortalShell>;
}
