// Optional helper script to create the 4 SkillSync test accounts + 2 sample jobs.
// Usage: node scripts/seed-users.mjs (requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local)

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

// Node 20 doesn't expose global WebSocket by default; stub it since this script only uses Auth/PostgREST.
if (typeof globalThis.WebSocket === "undefined") {
  globalThis.WebSocket = class {};
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TEST_USERS = [
  {
    email: "candidate@skillsync.test",
    password: "SkillSync123!",
    full_name: "Ankit Sharma",
    username: "ankit",
    role: "candidate",
    approval_status: "approved",
    bio: "BTech CS sophomore building strong web, UI/UX, and cloud fundamentals.",
    github_url: "https://github.com/ankit-dev",
  },
  {
    email: "expert@skillsync.test",
    password: "SkillSync123!",
    full_name: "Maya Lin",
    username: "mayalin",
    role: "expert",
    approval_status: "approved",
    bio: "Staff Frontend & Design Systems Engineer mentoring CS students.",
  },
  {
    email: "recruiter@skillsync.test",
    password: "SkillSync123!",
    full_name: "Jordan Patel",
    username: "jordanpatel",
    role: "recruiter",
    approval_status: "approved",
    company_name: "Northstar Labs",
  },
  {
    email: "admin@skillsync.test",
    password: "SkillSync123!",
    full_name: "SkillSync Admin",
    username: "admin",
    role: "admin",
    approval_status: "approved",
  },
];

async function upsertUser(u) {
  const { data: listData } = await supabase.auth.admin.listUsers();
  let user = listData?.users?.find((x) => x.email === u.email);

  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: {
        full_name: u.full_name,
        username: u.username,
        role: u.role === "admin" ? "candidate" : u.role,
        company_name: u.company_name || "",
      },
    });
    if (error) throw error;
    user = data.user;
  }

  const { error: profErr } = await supabase
    .from("profiles")
    .update({
      full_name: u.full_name,
      username: u.username,
      role: u.role,
      approval_status: u.approval_status,
      bio: u.bio || "",
      company_name: u.company_name || "",
      github_url: u.github_url || "",
      is_active: true,
    })
    .eq("id", user.id);

  if (profErr) throw profErr;
  console.log(`Ready: ${u.email} (${u.role})`);
  return user.id;
}

async function main() {
  const ids = {};
  for (const u of TEST_USERS) {
    ids[u.role] = await upsertUser(u);
  }

  // Assign starter flows to expert author
  await supabase
    .from("flows")
    .update({ author_id: ids.expert })
    .is("author_id", null);

  // Seed 2 sample jobs if none exist
  const { count: jobCount } = await supabase.from("jobs").select("id", { count: "exact", head: true });
  if (!jobCount || jobCount === 0) {
    await supabase.from("jobs").insert([
      {
        recruiter_id: ids.recruiter,
        title: "Frontend Engineer Intern",
        company: "Northstar Labs",
        location: "Remote",
        employment_type: "Internship",
        required_skills: ["Frontend Web Dev", "UI/UX & Figma"],
        salary_range: "$28 - $35 / hr",
        description:
          "Join our product engineering team to build accessible React interfaces from Figma specs. We value clear thinking, clean HTML/CSS, and verified project explanations.",
        status: "open",
      },
      {
        recruiter_id: ids.recruiter,
        title: "Junior Full-Stack & Cloud Associate",
        company: "Northstar Labs",
        location: "Bengaluru / Hybrid",
        employment_type: "Full-time",
        required_skills: ["Frontend Web Dev", "Cloud / AWS Basics"],
        salary_range: "$65k - $80k",
        description:
          "Own internal dashboards and static/serverless deployments on AWS. Ideal for recent grads who have shipped real projects beyond localhost.",
        status: "open",
      },
    ]);
    console.log("Seeded 2 sample jobs.");
  }

  // Seed realistic candidate activity for Ankit
  const frontendFlowId = "20000000-0000-0000-0000-000000000001";
  const uiuxFlowId = "20000000-0000-0000-0000-000000000002";

  await supabase.from("enrollments").upsert(
    [
      {
        user_id: ids.candidate,
        flow_id: frontendFlowId,
        selected_end_project_id: "40000000-0000-0000-0000-000000000101",
        status: "active",
        placed_level: "intermediate",
      },
      {
        user_id: ids.candidate,
        flow_id: uiuxFlowId,
        selected_end_project_id: "40000000-0000-0000-0000-000000000201",
        status: "active",
        placed_level: "beginner",
      },
    ],
    { onConflict: "user_id,flow_id" }
  );

  await supabase.from("step_progress").upsert(
    [
      {
        user_id: ids.candidate,
        flow_id: frontendFlowId,
        step_id: "30000000-0000-0000-0000-000000000101",
        status: "skipped",
        submission_text: "Placed past via screening",
      },
      {
        user_id: ids.candidate,
        flow_id: frontendFlowId,
        step_id: "30000000-0000-0000-0000-000000000102",
        status: "skipped",
        submission_text: "Placed past via screening",
      },
      {
        user_id: ids.candidate,
        flow_id: frontendFlowId,
        step_id: "30000000-0000-0000-0000-000000000103",
        status: "completed",
        submission_text: "fetch() only rejects on network failure; HTTP 404/500 resolve normally so we check response.ok.",
      },
    ],
    { onConflict: "user_id,step_id" }
  );

  console.log("Done! You can now sign in with any of the 4 test accounts.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
