import { requireRole } from "@/lib/auth";
import { Phase1Dashboard } from "@/components/phase1-scaffold";

export default async function RecruiterHomePage() {
  const { profile } = await requireRole(["recruiter"]);

  return (
    <Phase1Dashboard
      title={`${profile.company_name || "Recruiter"} Overview`}
      subtitle="Badge-gated roles, ★ Expert Referred pins, and a Kanban pipeline ranked by keyword match."
      kpis={[
        { label: "Open Jobs", value: "4", delta: "Seeded badge-gated roles" },
        { label: "Badge-Matched", value: "0", delta: "Qualified applicants" },
        { label: "★ Expert Referrals", value: "0", delta: "Pinned to top" },
        { label: "Shortlisted", value: "0", delta: "Active pipeline" },
      ]}
      nextPhaseNote="Phase 4 will activate the Badge-Gated Job Creator, Talent Search, Kanban Pipeline with Slide-Over Drawer, and Validator Trust Rating."
    />
  );
}
