import { describe, expect, it } from "vitest";
import { getBriefRoadmapTitle, roadmapDraftSchema } from "@/features/roadmaps/roadmapSchema";

describe("roadmap formatting and validation", () => {
  it("removes generated roadmap prefixes and focus explanations from the title", () => {
    expect(getBriefRoadmapTitle("Roadmap avanzado para Especialista en Ciberseguridad enfocado en APIs, servidor y bases de datos"))
      .toBe("Especialista en Ciberseguridad");
  });

  it("keeps long roadmap titles within the interface limit", () => {
    const title = getBriefRoadmapTitle("Arquitecto de plataformas distribuidas y servicios de backend empresariales");
    expect(title.length).toBeLessThanOrEqual(38);
    expect(title).not.toMatch(/\s(?:en|con|de|del|para|y|a|al)$/i);
  });

  it("rejects roadmaps that are too short to form a complete learning path", () => {
    expect(() => roadmapDraftSchema.parse({ title: "Backend", summary: "Ruta corta de prueba para validar el esquema.", stages: [] }))
      .toThrow();
  });
});
