export class CodeChallengeExecutionError extends Error {
  readonly code: "INVALID_INPUT" | "NOT_FOUND" | "COMPILER_FAILED" | "RUNNER_BUSY";

  constructor(message: string, code: "INVALID_INPUT" | "NOT_FOUND" | "COMPILER_FAILED" | "RUNNER_BUSY") {
    super(message);
    this.name = "CodeChallengeExecutionError";
    this.code = code;
  }
}

type Judge0Submission = {
  language_id: number;
  source_code: string;
  stdin: string;
  expected_output: string;
  cpu_time_limit: number;
  wall_time_limit: number;
  memory_limit: number;
  max_file_size: number;
  enable_network: boolean;
};

type Judge0Result = {
  token: string;
  status_id: number;
  status?: { description?: string };
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
};

const JUDGE0_BASE_URL = "https://ce.judge0.com";
const MAX_POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 350;
const LAST_RUNNING_STATUS_ID = 2;
const ACCEPTED_STATUS_ID = 3;
const COMPILE_ERROR_STATUS_ID = 6;

function matchesLanguage(languageName: string, language: "python" | "javascript") {
  if (language === "python") {
    return languageName.startsWith("Python (3.") || languageName.startsWith("Python 3.");
  }
  return languageName.startsWith("JavaScript (Node.js");
}

async function judge0Request(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  if (process.env.JUDGE0_API_KEY) headers.set("X-Auth-Token", process.env.JUDGE0_API_KEY);
  try {
    const response = await fetch(new URL(path, JUDGE0_BASE_URL), {
      ...init,
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(path === "/languages" ? 5000 : 3000),
      cache: "no-store",
    });
    if (!response.ok) throw new CodeChallengeExecutionError(`Judge0 no pudo procesar la petición (${response.status}).`, "COMPILER_FAILED");
    return await response.json() as unknown;
  } catch (error) {
    if (error instanceof CodeChallengeExecutionError) throw error;
    throw new CodeChallengeExecutionError("No se pudo conectar con Judge0 CE. Inténtalo otra vez.", "COMPILER_FAILED");
  }
}

async function wait(milliseconds: number) {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function runJudge0Tests(language: "python" | "javascript", sourceCode: string, tests: Array<{ input: string; expectedOutput: string }>) {
  const languages = await judge0Request("/languages") as Array<{ id: number; name: string }>;
  const selectedLanguage = languages.find((item) => matchesLanguage(item.name, language));
  if (!selectedLanguage) throw new CodeChallengeExecutionError(`Judge0 no ofrece un runtime para ${language}.`, "COMPILER_FAILED");

  const submissions: Judge0Submission[] = tests.map((test) => ({
    language_id: selectedLanguage.id,
    source_code: sourceCode,
    stdin: test.input,
    expected_output: test.expectedOutput,
    cpu_time_limit: 2,
    wall_time_limit: 5,
    memory_limit: 128000,
    max_file_size: 1024,
    enable_network: false,
  }));
  const created = await judge0Request("/submissions/batch?base64_encoded=false", {
    method: "POST",
    body: JSON.stringify({ submissions }),
  }) as Array<{ token: string }>;
  if (!Array.isArray(created) || created.length !== tests.length || created.some((item) => !item.token)) {
    throw new CodeChallengeExecutionError("Judge0 no aceptó todos los casos de prueba.", "COMPILER_FAILED");
  }

  const tokens = created.map((item) => item.token);
  let results: Judge0Result[] = [];
  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
    await wait(POLL_INTERVAL_MS);
    const query = new URLSearchParams({
      tokens: tokens.join(","),
      base64_encoded: "false",
      fields: "token,status_id,status,stdout,stderr,compile_output",
    });
    const response = await judge0Request(`/submissions/batch?${query.toString()}`) as { submissions?: Judge0Result[] };
    results = response.submissions ?? [];
    const allTestsFinished = results.length === tests.length
      && results.every((result) => result.status_id > LAST_RUNNING_STATUS_ID);
    if (allTestsFinished) break;
  }
  const testsStillRunning = results.length !== tests.length
    || results.some((result) => result.status_id <= LAST_RUNNING_STATUS_ID);
  if (testsStillRunning) {
    throw new CodeChallengeExecutionError("Judge0 sigue ejecutando las pruebas. Espera un momento y vuelve a intentarlo.", "RUNNER_BUSY");
  }
  const compilationError = results.find((result) => result.status_id === COMPILE_ERROR_STATUS_ID)?.compile_output;
  if (compilationError) return { passed: false, passedCount: 0, output: compilationError.slice(0, 1500) };
  const passedCount = results.filter((result) => result.status_id === ACCEPTED_STATUS_ID).length;
  const failingResult = results.find((result) => result.status_id !== ACCEPTED_STATUS_ID);
  const output = failingResult?.stderr || failingResult?.stdout || failingResult?.status?.description || "Alguna prueba no coincide con el resultado esperado.";
  return { passed: passedCount === tests.length, passedCount, output: output.slice(0, 1500) };
}
