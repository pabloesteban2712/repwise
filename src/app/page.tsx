import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardPage } from "@/features/dashboard/dashboardPage";

export const metadata: Metadata = {
  title: "Repwise — Entrena tu lógica",
  description: "Tu gimnasio minimalista para practicar programación con rutinas personalizadas por IA.",
};

export default function Home() {
  return <Suspense fallback={<main className="mx-auto max-w-xl p-8">Cargando tu espacio...</main>}><DashboardPage /></Suspense>;
}
