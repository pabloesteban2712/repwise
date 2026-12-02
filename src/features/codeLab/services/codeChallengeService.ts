import { generateText, Output } from "ai";
import { codeChallengeDraftSchema } from "@/features/codeLab/codeChallengeSchema";
import { awardCodeChallenge, findCodeChallenge, saveCodeChallenge, unlockCodeChallengeSolution } from "@/features/codeLab/services/codeChallengeRepository";
import { findLearnerProfile } from "@/features/roadmaps/services/roadmapRepository";
import { CodeChallengeExecutionError, runJudge0Tests } from "@/features/codeLab/services/codeChallengeRunner";

export async function createCodeChallenge(userId: string, request: { topic: string; language: "python" | "javascript" }) {
  if (!process.env.AI_GATEWAY_API_KEY) throw new Error("Falta AI_GATEWAY_API_KEY para generar un reto.");
  const profile = await findLearnerProfile(userId);
  if (!profile) throw new Error("Primero completa tu perfil de aprendizaje.");
  try {
    const result = await generateText({
      model: process.env.AI_GATEWAY_MODEL || "openai/gpt-4.1-mini",
      output: Output.object({ schema: codeChallengeDraftSchema }),
      system: [
        "Diseñas retos de programación breves, claros y verificables automáticamente.",
        "Devuelve exactamente el lenguaje solicitado. El programa lee una entrada de texto estándar (stdin) y escribe solo la respuesta en stdout.",
        "No reveles la solución en el título, descripción, código inicial ni casos de prueba. El código inicial debe compilar, leer stdin y dejar la lógica de solve como TODO o un marcador claramente incompleto. La solución completa va exclusivamente en el campo solution.",
        "Incluye una solución de referencia completa, correcta y ejecutable que pase todos los casos de prueba, además de una descripción autosuficiente y entre 3 y 6 casos deterministas con entrada y salida exacta.",
        "Para Python, implementa solve(text) y un bloque main que lea sys.stdin y escriba solve. Para JavaScript, implementa solve(text) y usa fs.readFileSync(0, 'utf8') y process.stdout.write.",
        "Ajusta la dificultad al nivel y objetivo. Evita redondeos ambiguos, dependencias externas, archivos, red, reloj y aleatoriedad.",
      ].join("\n"),
      prompt: `Objetivo profesional: ${profile.targetRole}. Nivel: ${profile.experienceLevel}. Conocimientos: ${profile.experienceSummary || "no especificados"}. Tema: ${request.topic}. Lenguaje solicitado: ${request.language}.`,
    });
    const draft = codeChallengeDraftSchema.parse(result.output);
    if (draft.language !== request.language) throw new Error("El modelo cambió el lenguaje solicitado.");
    const id = await saveCodeChallenge(userId, draft);
    if (!id) throw new Error("No se guardó el reto generado.");
    return { id, title: draft.title, language: draft.language };
  } catch {
    throw new Error("No se pudo generar y guardar el reto de código.");
  }
}

export async function unlockCodeChallengeSolutionForUser(userId: string, challengeId: string) {
  return unlockCodeChallengeSolution(userId, challengeId);
}

export async function runCodeChallenge(userId: string, challengeId: string, sourceCode: string) {
  if (!sourceCode.trim() || sourceCode.length > 12000) {
    throw new CodeChallengeExecutionError("El código debe tener entre 1 y 12000 caracteres.", "INVALID_INPUT");
  }
  const challenge = await findCodeChallenge(userId, challengeId);
  if (!challenge) throw new CodeChallengeExecutionError("No se encontró este reto.", "NOT_FOUND");
  if (challenge.completedAt) {
    return { passed: true, passedCount: challenge.testCases.length, totalTests: challenge.testCases.length, awardedPoints: 0, alreadyCompleted: true, output: "Este reto ya está completado." };
  }

  const result = await runJudge0Tests(challenge.language, sourceCode, challenge.testCases);
  if (!result.passed) {
    return { ...result, totalTests: challenge.testCases.length, awardedPoints: 0, alreadyCompleted: false };
  }
  const awardedPoints = await awardCodeChallenge(userId, challengeId);
  return { ...result, totalTests: challenge.testCases.length, awardedPoints, alreadyCompleted: awardedPoints === 0 };
}
