import { requireRole } from "@/lib/auth";
import { Phase1Dashboard } from "@/components/phase1-scaffold";

export default async function CandidateHomePage() {
  const { profile } = await requireRole(["candidate"]);

  return (
    <Phase1Dashboard
      title={`Welcome, ${profile.full_name || profile.username}`}
      subtitle="Candidate Workspace — structured flows, 80% practical MCQ gate, and badge-gated jobs."
      kpis={[
        { label: "Active Flows", value: "0 / 3", delta: "Phase 2 unlocks flows" },
        { label: "Screening Level", value: "Pending", delta: "25-Q diagnostic" },
        { label: "Verified Badges", value: "0", delta: "Earn via Validator approval" },
        { label: "Unlocked Jobs", value: "0 / 4", delta: "Requires matching badges" },
      ]}
      nextPhaseNote="Phase 2 will activate the 25-question onboarding screening, flow workspace with 80% practical MCQ gate, Tag-filtered submissions, and custom /u/username profile."
    />
  );
}
