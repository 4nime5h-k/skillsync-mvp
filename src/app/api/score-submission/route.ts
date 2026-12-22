import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scoreBlindSubmission } from "@/lib/jd-matcher";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      kind: "job" | "open_project";
      targetId: string;
      candidateTags: string[];
      explanation: string;
      templateAnswers?: Record<string, string>;
    };

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (body.kind === "job") {
      const { data: job } = await supabase
        .from("jobs")
        .select("description, required_tags, hidden_tags")
        .eq("id", body.targetId)
        .maybeSingle();

      if (!job) {
        return NextResponse.json({ matchScore: 70, matchedTokens: [] });
      }

      const hidden = [
        ...((job.hidden_tags as string[]) || []),
        ...((job.required_tags as string[]) || []),
      ].slice(0, 15);

      const { matchScore, matchedTokens } = scoreBlindSubmission({
        candidateTags: (body.candidateTags || []).slice(0, 10),
        explanation: body.explanation || "",
        hiddenTags: hidden,
        referenceText: job.description || "",
      });

      // Never return hidden_tags to the candidate
      return NextResponse.json({ matchScore, matchedCount: matchedTokens.length });
    }

    const { data: proj } = await supabase
      .from("open_projects")
      .select("description, tags, hidden_tags, build_guide")
      .eq("id", body.targetId)
      .maybeSingle();

    if (!proj) {
      return NextResponse.json({ matchScore: 70, matchedTokens: [] });
    }

    const hidden = [
      ...((proj.hidden_tags as string[]) || []),
      ...((proj.tags as string[]) || []),
    ].slice(0, 15);

    const refText = `${proj.description || ""} ${((proj.build_guide as string[]) || []).join(" ")}`;
    const { matchScore, matchedTokens } = scoreBlindSubmission({
      candidateTags: (body.candidateTags || []).slice(0, 10),
      explanation: body.explanation || "",
      templateAnswers: body.templateAnswers,
      hiddenTags: hidden,
      referenceText: refText,
    });

    // Save matched_tokens server-side only after submission, or return score
    return NextResponse.json({
      matchScore,
      matchedTokens,
    });
  } catch {
    return NextResponse.json({ matchScore: 60, matchedTokens: [] });
  }
}
