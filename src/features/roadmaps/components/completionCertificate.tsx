"use client";

import { useState } from "react";
import { Award, Download } from "lucide-react";

export function CompletionCertificate({ title, targetRole, completedAt }: { title: string; targetRole: string; completedAt: string }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  async function downloadCertificate() {
    if (downloading) return;
    setDownloading(true);
    setError("");
    try {
      const response = await fetch("/api/certificates/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, targetRole, completedAt }),
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "No se pudo generar el certificado.");
      }
      const svg = await response.blob();
      const url = URL.createObjectURL(svg);
      const anchor = document.createElement("a");
      const fileName = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
      anchor.href = url;
      anchor.download = `certificado-${fileName || "repwise"}.svg`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo generar el certificado.");
    } finally {
      setDownloading(false);
    }
  }

  return <section className="certificate-card"><span className="certificate-icon"><Award size={19} /></span><div className="certificate-copy"><strong>Roadmap completado</strong><span>Descarga tu certificado e insignia con firma del Equipo Repwise.</span>{error && <span className="certificate-error" role="alert">{error}</span>}</div><button type="button" className="certificate-download" onClick={downloadCertificate} disabled={downloading}><Download size={15} /> {downloading ? "Generando…" : "Descargar"}</button></section>;
}
