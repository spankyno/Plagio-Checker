import { isAdminRequest } from "@/lib/admin";
import { isClerkConfigured } from "@/lib/clerk-config";
import { PanelDashboard } from "@/components/panel-dashboard";
import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel de observabilidad",
  robots: { index: false, follow: false },
};

export default async function PanelPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const allowed = await isAdminRequest(token);

  if (!allowed) {
    return (
      <main className="flex-1">
        <section className="mx-auto max-w-xl px-6 py-20 text-center">
          <ShieldAlert className="h-8 w-8 mx-auto mb-4 text-accent-plagio" />
          <h1 className="font-display text-2xl font-medium mb-3">Acceso restringido</h1>
          <p className="text-muted leading-relaxed">
            {isClerkConfigured
              ? "Este panel solo es visible para administradores. Inicia sesión con una cuenta autorizada (tu ID de Clerk debe estar en ADMIN_USER_IDS)."
              : "Este panel requiere un token de administrador. Añade ?token=TU_TOKEN a la URL, coincidiendo con la variable de entorno ADMIN_PANEL_TOKEN."}
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1">
      <section className="mx-auto max-w-5xl px-6 pt-14 pb-16">
        <p className="font-mono-data text-xs uppercase tracking-[0.2em] text-muted mb-3">
          Solo administradores
        </p>
        <h1 className="font-display text-4xl font-medium leading-tight mb-4">
          Panel de observabilidad
        </h1>
        <p className="text-muted leading-relaxed mb-10 max-w-xl">
          Últimas comprobaciones procesadas: qué fuentes respondieron, cuántos
          candidatos se encontraron, cuántos se leyeron a texto completo y qué
          resultado dio cada una. Nunca se guarda el texto analizado, solo
          metadatos del procesamiento.
        </p>
        <PanelDashboard token={token} />
      </section>
    </main>
  );
}
