import { z } from "zod";

export const codeChallengeLanguageSchema = z.enum(["python", "javascript"]);
export type CodeChallengeLanguage = z.infer<typeof codeChallengeLanguageSchema>;

export const codeChallengeDraftSchema = z.object({
  title: z.string().trim().min(5).max(80),
  objective: z.string().trim().min(30).max(700),
  language: codeChallengeLanguageSchema,
  starterCode: z.string().min(10).max(5000),
  solution: z.string().trim().min(20).max(10000),
  testCases: z.array(z.object({
    input: z.string().max(500),
    expectedOutput: z.string().max(500),
  })).min(3).max(6),
});

export type CodeChallengeDraft = z.infer<typeof codeChallengeDraftSchema>;
export type CodeChallengeTest = CodeChallengeDraft["testCases"][number];
export type CodeChallenge = Omit<CodeChallengeDraft, "testCases" | "solution"> & {
  id: string;
  solutionUnlocked: boolean;
  solutionAvailable: boolean;
  points: number;
  completedAt: string | null;
  createdAt: string;
};

export type CodeLabData = { challenges: CodeChallenge[]; totalPoints: number };
