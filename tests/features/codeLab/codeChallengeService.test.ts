import { beforeEach, describe, expect, it, vi } from "vitest";
import { awardCodeChallenge, findCodeChallenge } from "@/features/codeLab/services/codeChallengeRepository";
import { runJudge0Tests } from "@/features/codeLab/services/codeChallengeRunner";
import { runCodeChallenge } from "@/features/codeLab/services/codeChallengeService";

vi.mock("ai", () => ({ generateText: vi.fn(), Output: { object: vi.fn() } }));
vi.mock("@/features/codeLab/services/codeChallengeRepository", () => ({
  awardCodeChallenge: vi.fn(),
  findCodeChallenge: vi.fn(),
  saveCodeChallenge: vi.fn(),
  unlockCodeChallengeSolution: vi.fn(),
}));
vi.mock("@/features/codeLab/services/codeChallengeRunner", () => ({
  CodeChallengeExecutionError: class extends Error {},
  runJudge0Tests: vi.fn(),
}));

const challenge = {
  id: "challenge-1",
  language: "javascript" as const,
  testCases: [{ input: "1", expectedOutput: "1" }],
  points: 25,
  completedAt: null,
};

describe("runCodeChallenge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(findCodeChallenge).mockResolvedValue(challenge);
    vi.mocked(runJudge0Tests).mockResolvedValue({ passed: true, passedCount: 1, output: "" });
    vi.mocked(awardCodeChallenge).mockResolvedValue(25);
  });

  it("awards points only after every test passes", async () => {
    const result = await runCodeChallenge("user-1", "challenge-1", "process.stdout.write('1')");

    expect(result).toMatchObject({ passed: true, awardedPoints: 25, alreadyCompleted: false });
    expect(awardCodeChallenge).toHaveBeenCalledWith("user-1", "challenge-1");
  });

  it("does not run or award an already completed challenge", async () => {
    vi.mocked(findCodeChallenge).mockResolvedValue({ ...challenge, completedAt: "2026-12-01T10:00:00.000Z" });

    const result = await runCodeChallenge("user-1", "challenge-1", "ignored");

    expect(result).toMatchObject({ passed: true, awardedPoints: 0, alreadyCompleted: true });
    expect(runJudge0Tests).not.toHaveBeenCalled();
    expect(awardCodeChallenge).not.toHaveBeenCalled();
  });

  it("does not award points when any test fails", async () => {
    vi.mocked(runJudge0Tests).mockResolvedValue({ passed: false, passedCount: 0, output: "Incorrect output" });

    const result = await runCodeChallenge("user-1", "challenge-1", "wrong code");

    expect(result).toMatchObject({ passed: false, awardedPoints: 0 });
    expect(awardCodeChallenge).not.toHaveBeenCalled();
  });
});
