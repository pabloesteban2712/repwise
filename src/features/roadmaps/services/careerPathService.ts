import { generateText, Output } from "ai";
import { z } from "zod";
import { listCareerPathOptions, saveCareerPathOptions } from "@/features/roadmaps/services/roadmapRepository";

const briefDescriptions: Record<string, string> = {
  "Desarrollo Full Stack": "Frontend y backend en una misma app.",
  "Desarrollo Backend": "APIs, servidor y bases de datos.",
  "Desarrollo Frontend": "Interfaces web y experiencia de usuario.",
  "Ingeniería de Datos": "Procesamiento y arquitectura de datos.",
  "Desarrollo de Aplicaciones Móviles": "Apps para iOS y Android.",
};

export function getBriefCareerPathDescription(name: string, description: string) {
  return briefDescriptions[name] ?? description;
}

const careerPathsSchema = z.object({
  paths: z.array(z.object({
    name: z.string().trim().min(5).max(48),
    description: z.string().trim().min(12).max(60),
  })).length(5),
});

function makeSlug(name: string, index: number) {
  const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug || "learning-path"}-${index + 1}`;
}

export async function getCareerPathOptions() {
  const existing = await listCareerPathOptions();
  if (existing.length) return existing.map((path) => ({
    ...path,
    description: getBriefCareerPathDescription(path.name, path.description),
  }));
  const apiKey = process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) throw new Error("Falta configurar AI_GATEWAY_API_KEY.");
  const result = await generateText({
    model: process.env.AI_GATEWAY_MODEL || "openai/gpt-4.1-mini",
    output: Output.object({ schema: careerPathsSchema }),
    system: "Eres un orientador de carreras tecnológicas. Sugiere destinos profesionales diversos y alcanzables para personas que están aprendiendo programación. No repitas el mismo perfil con nombres distintos.",
    prompt: "Propón exactamente cinco rutas profesionales distintas relacionadas con programación. Para cada ruta escribe un nombre corto y una descripción de 4 a 8 palabras, concreta y de máximo 60 caracteres. No incluyas niveles; se preguntan por separado.",
  });
  const paths = careerPathsSchema.parse(result.output).paths;
  const unique = paths.filter((path, index) => paths.findIndex((other) => other.name.toLowerCase() === path.name.toLowerCase()) === index);
  if (unique.length !== 5) throw new Error("La IA no devolvió cinco rutas distintas.");
  return saveCareerPathOptions(unique.map((path, index) => ({ ...path, slug: makeSlug(path.name, index) })));
}
