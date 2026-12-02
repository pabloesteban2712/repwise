import { z } from "zod";

export const roadmapRequestSchema = z.object({
  experienceLevel: z.enum(["Principiante", "Intermedio", "Avanzado"]),
  experienceSummary: z.string().trim().max(500).default(""),
  targetRole: z.string().trim().min(4).max(100),
  focusArea: z.string().trim().max(100).default(""),
});

export const roadmapDraftSchema = z.object({
  title: z.string().min(5).max(45),
  summary: z.string().min(20).max(280),
  stages: z.array(z.object({
    title: z.string().min(4).max(70),
    summary: z.string().min(12).max(180),
    tasks: z.array(z.object({
      title: z.string().min(4).max(80),
      skillArea: z.string().min(3).max(60),
      difficulty: z.enum(["Principiante", "Intermedio", "Avanzado"]),
      durationMinutes: z.number().int().min(10).max(120),
      objective: z.string().min(8).max(180),
      challenge: z.string().min(20).max(1000),
      hint: z.string().min(8).max(240),
    })).min(3).max(4),
  })).min(6).max(8),
});

export type RoadmapRequest = z.infer<typeof roadmapRequestSchema>;
export type RoadmapDraft = z.infer<typeof roadmapDraftSchema>;
export function getBriefRoadmapTitle(title: string) {
  const withoutPrefix = title.trim().replace(/^roadmap(?:\s+(?:avanzado|completo|profesional))?\s+(?:para|de)\s+/i, "");
  const focus = withoutPrefix.match(/^(.*?)\s+(?:(?:enfocado|enfocada|enfocados|enfocadas|orientado|orientada|orientados|orientadas)\s+(?:en|a)|(?:con\s+)?enfoque\s+(?:en|de))\s+([^,:;–—]+)/i);
  const concise = (focus ? focus[1] : withoutPrefix).replace(/[,:;–—]+$/, "").trim();
  if (concise.length <= 38) return concise;
  const words: string[] = [];
  for (const word of concise.split(/\s+/)) {
    if ([...words, word].join(" ").length > 38) break;
    words.push(word);
  }
  const shortened = words.join(" ").replace(/\s+(?:en|con|de|del|para|y|a|al)$/i, "");
  return shortened || concise.slice(0, 38).trimEnd();
}
export type RoadmapTask = RoadmapDraft["stages"][number]["tasks"][number] & {
  id: string; status: "locked" | "available" | "completed"; completedAt: string | null;
};
export type RoadmapStage = Omit<RoadmapDraft["stages"][number], "tasks"> & {
  id: string; position: number; tasks: RoadmapTask[];
};
export type LearnerProfile = {
  experienceLevel: RoadmapRequest["experienceLevel"];
  experienceSummary: string;
  targetRole: string;
  focusArea: string;
};
export type LearningRoadmap = {
  id: string; title: string; summary: string; targetRole: string;
  experienceLevel: string; stages: RoadmapStage[];
};
export type RoadmapOption = { id: string; title: string; targetRole: string; status: "active" | "archived" };
export type CoachMessage = { id: string; role: "user" | "assistant"; content: string; createdAt: string };
export type CareerPathOption = { id: string; slug: string; name: string; description: string };
