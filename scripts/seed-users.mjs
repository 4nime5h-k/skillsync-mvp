// Optional helper script to create the 3 SkillSync v1 test accounts (Candidate, Expert Validator, Recruiter)
// and link the 4 flows + 4 badge-gated jobs.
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
    bio: "BTech CS student building verified foundations across UI/UX, Web, and Cloud.",
    avatar_id: "avatar-1",
  },
  {
    email: "candidate3@skillsync.test",
    password: "SkillSync123!",
    full_name: "Rohan Verma",
    username: "rohan",
    role: "candidate",
    bio: "CS undergraduate exploring SkillSync from scratch.",
    avatar_id: "avatar-4",
    fresh: true,
  },
  {
    email: "candidate4@skillsync.test",
    password: "SkillSync123!",
    full_name: "Aarav Mehta",
    username: "aarav",
    role: "candidate",
    bio: "Fresh BTech CS candidate starting from track selection.",
    avatar_id: "avatar-5",
    fresh: true,
  },
  {
    email: "expert@skillsync.test",
    password: "SkillSync123!",
    full_name: "Maya Lin",
    username: "mayalin",
    role: "expert",
    bio: "Staff Product & Design Systems Engineer reviewing Top 1% candidate builds.",
    company_name: "Linearity Studio",
    proof_url: "https://github.com/mayalin",
    domain_tags: ["Figma", "Auto-Layout", "HTML/CSS", "Design System"],
    avatar_id: "avatar-2",
  },
  {
    email: "recruiter@skillsync.test",
    password: "SkillSync123!",
    full_name: "Jordan Patel",
    username: "jordanpatel",
    role: "recruiter",
    company_name: "Northstar Labs",
    bio: "Technical Recruiter hiring verified builders with proven project defenses.",
    avatar_id: "avatar-3",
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
        role: u.role,
        company_name: u.company_name || "",
      },
    });
    if (error) throw error;
    user = data.user;
  }

  const { error: profErr } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: u.email,
        full_name: u.full_name,
        username: u.username,
        role: u.role,
        bio: u.bio || "",
        avatar_id: u.avatar_id || "avatar-1",
        company_name: u.company_name || "",
        proof_url: u.proof_url || "",
        domain_tags: u.domain_tags || [],
        ...(u.fresh ? { target_track: null, tour_completed: false } : {}),
      },
      { onConflict: "id" }
    );

  if (profErr) throw profErr;
  console.log(`Ready: ${u.email} (${u.role})`);
  return user.id;
}

async function main() {
  const ids = {};
  for (const u of TEST_USERS) {
    const uid = await upsertUser(u);
    if (!u.fresh) ids[u.role] = uid;
  }

  await supabase.from("flows").update({ author_id: ids.expert }).is("author_id", null);
  await supabase.from("jobs").update({ recruiter_id: ids.recruiter }).is("recruiter_id", null);

  const { count: notifCount } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ids.candidate);

  if (!notifCount || notifCount === 0) {
    await supabase.from("notifications").insert({
      user_id: ids.candidate,
      title: "Welcome to SkillSync",
      body: "Start with UI/UX & Figma or take your 25-question screening.",
      target_url: "/candidate/browse",
    });
  }

  console.log("Done! 3 test accounts + 4 flows + 4 jobs are ready.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
