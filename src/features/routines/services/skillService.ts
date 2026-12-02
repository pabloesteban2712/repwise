import { generateText, Output } from "ai";
import { z } from "zod";
import type { Skill } from "@/features/routines/routineSchema";
import { listSkills, saveGeneratedSkills } from "@/features/routines/services/routineRepository";

const skillIdeasSchema = z.object({
  skills: z.array(z.object({
    name: z.string().trim().min(5).max(48).refine((name) => !/\b(?:python|sql)\b/i.test(name), "El nombre debe ser un área de competencia, no un lenguaje."),
    description: z.string().trim().min(20).max(140),
  })).length(5),
});

function makeSlug(name: string, index: number) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${base || "practice"}-${index + 1}`;
}

export async function getTrainingOptions(): Promise<Skill[]> {
  const existingSkills = await listSkills();
  if (existingSkills.length > 0) return existingSkills;
  if (!process.env.AI_GATEWAY_API_KEY) throw new Error("Falta AI_GATEWAY_API_KEY para crear las opciones iniciales.");

  const result = await generateText({
    model: process.env.AI_GATEWAY_MODEL || "openai/gpt-4.1-mini",
    output: Output.object({ schema: skillIdeasSchema }),
    system: "Eres un diseñador de entrenamientos para programadores. Devuelve competencias de programación concretas que funcionen como opciones de entrenamiento, no nombres de lenguajes, herramientas ni marcas. Varía entre algoritmos, estructuras de datos, diseño, depuración, testing, arquitectura y datos.",
    prompt: "Propón exactamente cinco áreas distintas y duraderas que un programador pueda entrenar en sesiones cortas. Evita usar Python o SQL como nombre de una opción. Cada opción debe tener un nombre claro y una descripción práctica de lo que se entrena.",
  });
  const ideas = skillIdeasSchema.parse(result.output).skills;
  const uniqueIdeas = ideas.filter((idea, index) => ideas.findIndex((other) => other.name.toLowerCase() === idea.name.toLowerCase()) === index);
  if (uniqueIdeas.length !== 5) throw new Error("La IA no devolvió cinco opciones distintas.");
  return saveGeneratedSkills(uniqueIdeas.map((skill, index) => ({ ...skill, slug: makeSlug(skill.name, index) })));
}
