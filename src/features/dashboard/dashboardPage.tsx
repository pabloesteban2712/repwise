import { AuthPage } from "@/features/auth/components/authPage";
import { OnboardingForm } from "@/features/roadmaps/components/onboardingForm";
import { LearningDashboard } from "@/features/roadmaps/components/learningDashboard";
import { getCodewarsProgress } from "@/features/codewars/services/codewarsRepository";
import { emptyCodewarsProgress } from "@/features/codewars/codewarsSchema";
import { listCodeChallenges } from "@/features/codeLab/services/codeChallengeRepository";
import type { CodeLabData } from "@/features/codeLab/codeChallengeSchema";
import { getBriefCareerPathDescription, getCareerPathOptions } from "@/features/roadmaps/services/careerPathService";
import { findActiveRoadmap, findLearnerProfile, listCareerPathOptions, listRoadmapActivity, listUserRoadmaps } from "@/features/roadmaps/services/roadmapRepository";
import { findLatestCoachConversation, listRecentCoachMessages } from "@/features/coach/services/coachRepository";
import { readAnonymousUserId } from "@/lib/anonymousUser";

export async function DashboardPage() {
  let pageData:
    | { kind: "onboarding"; paths: Awaited<ReturnType<typeof listCareerPathOptions>> }
    | { kind: "roadmap"; profile: NonNullable<Awaited<ReturnType<typeof findLearnerProfile>>>; roadmap: NonNullable<Awaited<ReturnType<typeof findActiveRoadmap>>>; roadmaps: Awaited<ReturnType<typeof listUserRoadmaps>>; sessions: Awaited<ReturnType<typeof listRoadmapActivity>>; codewarsProgress: Awaited<ReturnType<typeof getCodewarsProgress>>; codewarsUnavailable: boolean; codeLabData: CodeLabData; codeLabUnavailable: boolean; conversationId: string | null; messages: Awaited<ReturnType<typeof listRecentCoachMessages>> }
    | { kind: "error" } = { kind: "error" };
  const userId = await readAnonymousUserId();
  if (!userId) return <AuthPage />;
  try {
    const profile = await findLearnerProfile(userId);
    if (!profile) {
      let paths = await listCareerPathOptions();
      if (paths.length === 0) paths = await getCareerPathOptions();
      paths = paths.map((path) => ({ ...path, description: getBriefCareerPathDescription(path.name, path.description) }));
      pageData = { kind: "onboarding", paths };
    } else {
      const [roadmap, roadmaps, sessions, codewarsData, codeLabData, conversationId] = await Promise.all([
        findActiveRoadmap(userId), listUserRoadmaps(userId), listRoadmapActivity(userId),
        getCodewarsProgress(userId).then((progress) => ({ progress, unavailable: false })).catch((error: unknown) => {
          console.error("Could not load Codewars progress. Check migration 005_codewars_rewards.sql.", error);
          return { progress: emptyCodewarsProgress, unavailable: true };
        }),
        listCodeChallenges(userId).then((data) => ({ data, unavailable: false })).catch((error: unknown) => {
          console.error("Could not load Code Lab challenges. Check migrations 006_code_lab.sql, 007_code_lab_solutions.sql, 008_shared_points.sql, and 009_roadmap_task_points.sql.", error);
          return { data: { challenges: [], totalPoints: 0 }, unavailable: true };
        }),
        findLatestCoachConversation(userId),
      ]);
      const messages = conversationId ? await listRecentCoachMessages(userId, conversationId, 20) : [];
      if (!roadmap) throw new Error("Tu perfil no tiene un roadmap activo.");
      pageData = { kind: "roadmap", profile, roadmap, roadmaps, sessions, codewarsProgress: codewarsData.progress, codewarsUnavailable: codewarsData.unavailable, codeLabData: codeLabData.data, codeLabUnavailable: codeLabData.unavailable, conversationId: conversationId ?? null, messages };
    }
  } catch (error) {
    console.error("Could not load Repwise dashboard. Check DATABASE_URL and the migrations.", error);
    pageData = { kind: "error" };
  }
  if (pageData.kind === "onboarding") return <OnboardingForm careerPaths={pageData.paths} />;
  if (pageData.kind === "roadmap") return <LearningDashboard profile={pageData.profile} roadmap={pageData.roadmap} roadmaps={pageData.roadmaps} sessions={pageData.sessions} codewarsProgress={pageData.codewarsProgress} codewarsUnavailable={pageData.codewarsUnavailable} codeLabData={pageData.codeLabData} codeLabUnavailable={pageData.codeLabUnavailable} initialConversationId={pageData.conversationId} initialMessages={pageData.messages} />;
  return <main className="mx-auto max-w-xl p-8"><h1 className="text-2xl font-semibold">No se pudo cargar Repwise</h1><p className="mt-3 text-sm text-neutral-600">Comprueba DATABASE_URL, las migraciones de <code>database/migrations</code> y AI_GATEWAY_API_KEY para crear las primeras rutas profesionales con IA.</p></main>;
}
