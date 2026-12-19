import { requireRole } from "@/lib/auth";
import { Phase1Dashboard } from "@/components/phase1-scaffold";

export default async function ExpertHomePage() {
  const { profile } = await requireRole(["expert"]);

  return (
    <Phase1Dashboard
      title={`Validator Workspace — ${profile.full_name || profile.username}`}
      subtitle="Zero beginner noise. Review Top 1% pre-filtered finalists, issue Verified Badges, and ★ Refer to Recruiters."
      kpis={[
        { label: "Finalists Ready", value: "0", delta: "Passed 80% MCQ + 50% tags" },
        { label: "Published Flows", value: "4", delta: "Seeded starter flows" },
        { label: "Total Approved", value: "0", delta: "Badges issued" },
        { label: "Trust Score", value: "100%", delta: "Recruiter ratings" },
      ]}
      nextPhaseNote="Phase 3 will activate the Top 1% Filtered Review Queue, 1-click Approve & ★ Refer to Recruiter, and the Flow Builder."
    />
  );
}
