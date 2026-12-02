import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createElement } from "react";
import { defineCatalog, type Spec } from "@json-render/core";
import { standardComponentDefinitions } from "@json-render/image/catalog";
import { schema as imageSchema } from "@json-render/image/server";
import type { ComponentRegistry, RenderOptions } from "@json-render/image";
import { renderToSvg } from "@json-render/image/render";
import { z } from "zod";

const catalog = defineCatalog(imageSchema, {
  components: {
    ...standardComponentDefinitions,
    Signature: {
      props: z.object({ signer: z.string(), caption: z.string() }),
      slots: [],
      description: "Firma decorativa del emisor del certificado.",
    },
  },
});

const certificateRegistry: ComponentRegistry = {
  Signature: ({ element }) => {
    const { signer, caption } = element.props as { signer: string; caption: string };
    return createElement(
      "div",
      { style: { display: "flex", flexDirection: "column", alignItems: "center", width: 280 } },
      createElement("div", { style: { display: "flex", fontFamily: "Dancing Script", fontSize: 43, fontStyle: "italic", lineHeight: 1, color: "#526b32" } }, signer),
      createElement("div", { style: { display: "flex", width: 205, borderTop: "1px solid #dfe7d2", marginTop: 5 } }),
      createElement("div", { style: { display: "flex", fontFamily: "Inter", fontSize: 10, fontWeight: 700, letterSpacing: 2, color: "#89947d", marginTop: 8 } }, caption),
    );
  },
};

const requireFromProject = createRequire(join(process.cwd(), "package.json"));
let fontsPromise: Promise<NonNullable<RenderOptions["fonts"]>> | undefined;

function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(requireFromProject.resolve("@fontsource/inter/files/inter-latin-400-normal.woff")),
    readFile(requireFromProject.resolve("@fontsource/inter/files/inter-latin-700-normal.woff")),
    readFile(requireFromProject.resolve("@fontsource/dancing-script/files/dancing-script-latin-400-normal.woff")),
  ]).then(([interRegular, interBold, signature]) => [
    { name: "Inter", data: interRegular, weight: 400, style: "normal" as const },
    { name: "Inter", data: interBold, weight: 700, style: "normal" as const },
    { name: "Dancing Script", data: signature, weight: 400, style: "normal" as const },
  ]);
  return fontsPromise;
}

function addElement(elements: Record<string, unknown>, type: string, props: Record<string, unknown>, children: string[] = []) {
  const id = `element-${Object.keys(elements).length}`;
  elements[id] = { type, props, children };
  return id;
}

function normalize(value: string) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-ES");
}

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&apos;" })[character] ?? character);
}

export async function renderCompletionCertificate(input: { title: string; targetRole: string; completedAt: string }) {
  const parsedDate = new Date(input.completedAt);
  const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(parsedDate);
  const elements: Record<string, unknown> = {};
  const content: string[] = [];

  const sealText = addElement(elements, "Heading", { text: "R", level: "h1", color: "#739746", align: "center", lineHeight: 1 }, []);
  content.push(addElement(elements, "Box", { width: 92, height: 92, borderRadius: 46, backgroundColor: "#eef5e2", alignItems: "center", justifyContent: "center" }, [sealText]));
  content.push(addElement(elements, "Spacer", { height: 20 }));
  content.push(addElement(elements, "Text", { text: "CERTIFICADO DE FINALIZACIÓN", fontSize: 18, color: "#8ba45d", fontWeight: "bold", align: "center", letterSpacing: 4 }));
  content.push(addElement(elements, "Spacer", { height: 16 }));
  content.push(addElement(elements, "Text", { text: "Se reconoce que se ha completado el roadmap", fontSize: 18, color: "#59614f", align: "center" }));
  content.push(addElement(elements, "Spacer", { height: 19 }));
  content.push(addElement(elements, "Heading", { text: input.title, level: "h1", color: "#29351e", align: "center", lineHeight: 1.16 }));

  if (normalize(input.title) !== normalize(input.targetRole)) {
    content.push(addElement(elements, "Spacer", { height: 10 }));
    content.push(addElement(elements, "Text", { text: `Especialidad: ${input.targetRole}`, fontSize: 19, color: "#798273", align: "center" }));
  }

  content.push(addElement(elements, "Spacer", { height: 20 }));
  content.push(addElement(elements, "Divider", { color: "#e5eadc", thickness: 2, marginTop: 2, marginBottom: 18 }));
  content.push(addElement(elements, "Text", { text: `Completado el ${date}`, fontSize: 17, color: "#8a9182", align: "center" }));
  content.push(addElement(elements, "Spacer", { height: 17 }));
  content.push(addElement(elements, "Signature", { signer: "Repwise", caption: "EQUIPO REPWISE" }));

  const card = addElement(elements, "Box", {
    width: "100%", height: "100%", padding: 38, borderWidth: 3, borderColor: "#dce5ce", borderRadius: 24,
    backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center",
  }, [addElement(elements, "Column", { alignItems: "center", justifyContent: "center" }, content)]);
  elements.frame = {
    type: "Frame",
    props: { width: 1200, height: 800, backgroundColor: "#f7f8f2", padding: 28, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" },
    children: [card],
  };
  const spec = { root: "frame", elements };
  const validated = catalog.validate(spec);
  if (!validated.success || !validated.data) throw new Error("La plantilla JSON del certificado no es válida.");

  const svg = await renderToSvg(validated.data as Spec, { registry: certificateRegistry, fonts: await loadFonts(), width: 1200, height: 800 });
  const title = escapeXml(input.title);
  const description = escapeXml(`Roadmap completado en ${input.targetRole} el ${date}.`);
  return svg.replace(/<svg([^>]*)>/, `<svg$1 role="img" aria-labelledby="certificate-title certificate-description"><title id="certificate-title">Certificado Repwise: ${title}</title><desc id="certificate-description">${description}</desc>`);
}
