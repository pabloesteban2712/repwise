export type CodewarsCompletion = {
  id: string;
  challengeId: string;
  challengeSlug: string;
  challengeName: string;
  challengeUrl: string;
  rankId: number;
  points: number;
  completedAt: string;
};

export type CodewarsProgress = {
  username: string | null;
  totalPoints: number;
  completedCount: number;
  completions: CodewarsCompletion[];
};

export const emptyCodewarsProgress: CodewarsProgress = {
  username: null,
  totalPoints: 0,
  completedCount: 0,
  completions: [],
};
