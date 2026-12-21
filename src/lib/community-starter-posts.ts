import type { UserRole } from "./types";

export interface StarterComment {
  id: string;
  post_id: string;
  body: string;
  created_at: string;
  profiles: {
    full_name: string;
    username: string;
    role: UserRole;
  };
}

export interface StarterPost {
  id: string;
  community_id: string;
  author_id: string;
  title: string;
  body: string;
  post_type: "showcase" | "discussion" | "question" | "hiring_spotlight";
  link_url: string;
  tags: string[];
  upvotes_count: number;
  created_at: string;
  isStarter: true;
  communities: { slug: string; name: string };
  profiles: {
    id: string;
    full_name: string;
    username: string;
    role: UserRole;
    credits: number;
    streak_days: number;
  };
  starterComments: StarterComment[];
}

const PERSONAS: Array<{
  id: string;
  full_name: string;
  username: string;
  role: UserRole;
  credits: number;
  streak_days: number;
}> = [
  { id: "s1", full_name: "Aarav Mehta", username: "aarav_builds", role: "candidate", credits: 640, streak_days: 9 },
  { id: "s2", full_name: "Priya Nair", username: "priya_validator", role: "expert", credits: 0, streak_days: 0 },
  { id: "s3", full_name: "Northstar Talent", username: "northstar_hiring", role: "recruiter", credits: 0, streak_days: 0 },
  { id: "s4", full_name: "Kabir Sharma", username: "kabir_dev", role: "candidate", credits: 490, streak_days: 6 },
  { id: "s5", full_name: "Ananya Verma", username: "ananya_ux", role: "candidate", credits: 820, streak_days: 14 },
];

export function getStarterPostsForCommunities(
  communities: Array<{ id: string; slug: string; name: string; track?: string }>
): { posts: StarterPost[]; commentsByPost: Record<string, StarterComment[]> } {
  const posts: StarterPost[] = [];
  const commentsByPost: Record<string, StarterComment[]> = {};
  const now = Date.now();

  communities.forEach((comm, cIdx) => {
    const label = comm.name.replace(/^c\//, "");
    const templates: Array<{
      post_type: StarterPost["post_type"];
      title: string;
      body: string;
      link_url: string;
      tags: string[];
      upvotes: number;
      hoursAgo: number;
      personaIdx: number;
      comment: string;
    }> = [
      {
        post_type: "showcase",
        title: `[Showcase] Shipped my ${label} capstone & passed the 80% gate on first try`,
        body: `Just wrapped up the end project for ${label}. Biggest takeaway: writing clean architecture notes before coding saved me hours during the Expert Validator review. Happy to share my repo structure and answer questions for anyone starting this flow!`,
        link_url: "https://github.com/skillsync-showcase/capstone-demo",
        tags: [label, "Capstone", "Verified"],
        upvotes: 42 + (cIdx % 11),
        hoursAgo: 3 + cIdx,
        personaIdx: 0,
        comment: "Clean breakdown! How did you structure your error handling for edge cases?",
      },
      {
        post_type: "question",
        title: `What is the single most common mistake beginners make in ${label}?`,
        body: `I finished Module 2 and I'm preparing for the practical test. Looking at real-world interviews and Expert Validator feedback, what concepts trip people up the most in ${label}?`,
        link_url: "",
        tags: [label, "Interview Prep", "Advice"],
        upvotes: 29 + (cIdx % 7),
        hoursAgo: 8 + cIdx,
        personaIdx: 3,
        comment: "Skipping fundamentals and jumping straight into frameworks. Nail debugging and state flow first.",
      },
      {
        post_type: "discussion",
        title: `Expert Validator Notes: What separates Top 1% ${label} submissions from average ones`,
        body: `After reviewing 40+ submissions this month in ${label}, the standout builders always include: (1) a reproducible live link or clear README, (2) why they chose a specific trade-off, and (3) edge-case tests. Do those 3 and your approval rate skyrockets.`,
        link_url: "",
        tags: [label, "Validator Tips", "Quality"],
        upvotes: 67 + (cIdx % 15),
        hoursAgo: 14 + cIdx,
        personaIdx: 1,
        comment: "Bookmarking this checklist before I submit my final project!",
      },
      {
        post_type: "hiring_spotlight",
        title: `[Hiring Spotlight] Actively scouting ${label} badge-holders for Q1 roles`,
        body: `Our engineering team is reviewing verified ${label} portfolios and Open Challenge builds this week. Make sure your /u/username profile has your explanation summary and GitHub/Figma links updated so we can fast-track you to shortlisting.`,
        link_url: "",
        tags: [label, "Hiring", "Remote"],
        upvotes: 35 + (cIdx % 9),
        hoursAgo: 22 + cIdx,
        personaIdx: 2,
        comment: "Just updated my SkillSync profile and linked my verified badge!",
      },
      {
        post_type: "showcase",
        title: `Weekend Open Project sprint in ${label} — earned +80 credits & 7-day streak`,
        body: `Picked an Open Project from the catalog instead of watching another 6-hour tutorial. Building from scratch with the step-by-step guide taught me 10x more. Who else is doing an Open Challenge this weekend?`,
        link_url: "https://roadmap.sh",
        tags: [label, "Open Project", "Streak"],
        upvotes: 24 + (cIdx % 6),
        hoursAgo: 31 + cIdx,
        personaIdx: 4,
        comment: "Same! Doing the Advanced challenge next — let's compare architectures.",
      },
    ];

    templates.forEach((tpl, tIdx) => {
      const id = `starter-${comm.slug}-${tIdx + 1}`;
      const author = PERSONAS[(tpl.personaIdx + cIdx) % PERSONAS.length];
      const responder = PERSONAS[(tpl.personaIdx + 1 + cIdx) % PERSONAS.length];
      const createdAt = new Date(now - tpl.hoursAgo * 3600 * 1000).toISOString();
      const commentObj: StarterComment = {
        id: `${id}-c1`,
        post_id: id,
        body: tpl.comment,
        created_at: new Date(now - (tpl.hoursAgo - 1) * 3600 * 1000).toISOString(),
        profiles: {
          full_name: responder.full_name,
          username: responder.username,
          role: responder.role,
        },
      };

      posts.push({
        id,
        community_id: comm.id,
        author_id: author.id,
        title: tpl.title,
        body: tpl.body,
        post_type: tpl.post_type,
        link_url: tpl.link_url,
        tags: tpl.tags,
        upvotes_count: tpl.upvotes,
        created_at: createdAt,
        isStarter: true,
        communities: { slug: comm.slug, name: comm.name },
        profiles: author,
        starterComments: [commentObj],
      });
      commentsByPost[id] = [commentObj];
    });
  });

  return { posts, commentsByPost };
}
