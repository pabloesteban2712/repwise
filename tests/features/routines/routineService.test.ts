import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateText } from "ai";
import { createRoutine } from "@/features/routines/services/routineService";
import { saveRoutine } from "@/features/routines/services/routineRepository";

vi.mock("ai", () => ({
  generateText: vi.fn(),
  Output: { object: vi.fn((options) => options) },
}));
vi.mock("@/features/routines/services/routineRepository", () => ({
  findSkill: vi.fn(async () => ({ id: "11111111-1111-4111-8111-111111111111", slug: "python", name: "Lógica en Python", description: "Python" })),
  saveRoutine: vi.fn(),
}));

const request = {
  skillId: "11111111-1111-4111-8111-111111111111",
  level: "Principiante" as const,
  durationMinutes: 30,
  goal: "Practicar bucles y listas",
};

const draft = {
  title: "Bucles con propósito",
  summary: "Una sesión para recorrer datos y tomar decisiones con bucles.",
  exercises: [
    {
      title: "Filtra los números pares",
      durationMinutes: 25,
      objective: "Recorre una lista y guarda solo sus valores pares.",
      challenge: "Crea una función que reciba una lista de números y devuelva una lista solo con los pares.",
      hint: "Piensa en el operador módulo para comprobar el resto.",
    },
    {
      title: "Cuenta las repeticiones",
      durationMinutes: 20,
      objective: "Cuenta cuántas veces aparece un elemento.",
      challenge: "Crea una función que cuente cuántas veces aparece una palabra dentro de una lista de palabras.",
      hint: "Puedes recorrer la lista y aumentar un contador.",
    },
  ],
};

describe("createRoutine", () => {
  const previousKey = process.env.AI_GATEWAY_API_KEY;

  beforeEach(() => {
    process.env.AI_GATEWAY_API_KEY = "test-key";
    vi.mocked(generateText).mockReset();
  });

  afterEach(() => {
    if (previousKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
    else process.env.AI_GATEWAY_API_KEY = previousKey;
  });

  it("returns exercises for the selected skill within the available time", async () => {
    vi.mocked(generateText).mockResolvedValue({ output: draft } as never);

    const routine = await createRoutine(request, "22222222-2222-4222-8222-222222222222");

    expect(routine.exercises).toHaveLength(2);
    expect(routine.totalMinutes).toBeLessThanOrEqual(request.durationMinutes);
    expect(routine.exercises.every((exercise) => exercise.skill === "Lógica en Python")).toBe(true);
    expect(routine.exercises.every((exercise) => exercise.id)).toBe(true);
    expect(saveRoutine).toHaveBeenCalledOnce();
  });

  it("reports a missing Gateway key without calling the model", async () => {
    delete process.env.AI_GATEWAY_API_KEY;

    await expect(createRoutine(request, "22222222-2222-4222-8222-222222222222")).rejects.toMatchObject({ code: "AI_NOT_CONFIGURED" });
    expect(generateText).not.toHaveBeenCalled();
  });
});
