import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PLAN_LABELS, PLAN_PRICES } from "@/lib/plans";

export const metadata = {
  title: "Acerca de — Plagio Checker",
};

export default function AcercaDePage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-3xl px-6 pt-14 pb-16">
        <p className="font-mono-data text-xs uppercase tracking-[0.2em] text-muted mb-3">
          Acerca de
        </p>
        <h1 className="font-display text-4xl font-medium leading-tight mb-6">
          Qué es Plagio Checker y cómo usarlo
        </h1>
        <p className="text-muted leading-relaxed mb-4 max-w-xl">
          Plagio Checker es una herramienta para comprobar la originalidad de
          un texto: detecta plagio literal, parcial y parafraseado contra
          fuentes académicas y la web abierta, y estima la probabilidad de
          que el texto esté generado por IA.
        </p>
        <p className="text-muted leading-relaxed mb-10 max-w-xl">
          Pega el texto en la página principal, pulsa &ldquo;Comprobar plagio
          y IA&rdquo; y espera unos segundos. El informe muestra el
          porcentaje de originalidad, las frases coincidentes resaltadas y la
          lista de fuentes encontradas, con opción de excluir alguna y
          recalcular. Para el detalle técnico de cómo se calcula cada
          porcentaje, consulta{" "}
          <Link href="/como-funciona" className="underline hover:no-underline">
            Cómo funciona
          </Link>
          .
        </p>

        <h2 className="font-display text-2xl font-medium mb-4">Planes de uso</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <PlanCard
            id="anonimo"
            checksPerDay="1 comprobación al día"
            features={["Sin necesidad de crear cuenta", "Todas las fuentes y algoritmos"]}
          />
          <PlanCard
            id="registrado"
            checksPerDay="3 comprobaciones al día"
            features={["Cuenta gratuita (email o Google)", "Todas las fuentes y algoritmos"]}
            highlight
          />
          <PlanCard
            id="pro"
            checksPerDay="Comprobaciones ilimitadas"
            features={["Requiere cuenta registrada", "Soporte prioritario por email"]}
          />
        </div>
        <p className="text-xs text-muted-2 mb-10">
          Los límites diarios se reinician a medianoche (UTC). El plan Pro se
          activa manualmente por el propietario del sitio tras el pago; si
          crees que deberías tener acceso Pro y no lo ves reflejado,
          contacta usando el enlace del pie de página.
        </p>

        <h2 className="font-display text-2xl font-medium mb-4">Stack tecnológico</h2>
        <Card className="mb-10">
          <CardContent className="p-5">
            <ul className="text-muted leading-relaxed space-y-1.5 list-disc list-inside">
              <li>Next.js 15 (App Router) + TypeScript, desplegado en Vercel</li>
              <li>Tailwind CSS v4 + componentes propios en el estilo de shadcn/ui</li>
              <li>Clerk para autenticación y gestión de planes de usuario</li>
              <li>Cloudflare Turnstile como protección anti-bots (si está configurado)</li>
              <li>Upstash Redis para caché, rate limiting y cuotas diarias</li>
              <li>Hugging Face Inference API para el detector de contenido IA</li>
              <li>
                Fuentes de búsqueda: Serper (Google), DuckDuckGo, Google Programmable
                Search, Semantic Scholar, OpenAlex, Crossref, arXiv y Wikipedia
              </li>
              <li>Algoritmos propios: Winnowing, MinHash + LSH y TF-IDF + coseno</li>
            </ul>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Link href="/">
            <Button>Ir a la comprobación</Button>
          </Link>
          <Link href="/como-funciona">
            <Button variant="outline">Ver el detalle técnico</Button>
          </Link>
        </div>
      </section>
    </main>
  );
}

function PlanCard({
  id,
  checksPerDay,
  features,
  highlight,
}: {
  id: "anonimo" | "registrado" | "pro";
  checksPerDay: string;
  features: string[];
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-foreground" : undefined}>
      <CardHeader>
        <CardTitle className="flex items-baseline justify-between">
          <span>{PLAN_LABELS[id]}</span>
          <span className="font-mono-data text-sm text-muted">{PLAN_PRICES[id]}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="font-mono-data text-sm mb-3">{checksPerDay}</p>
        <ul className="space-y-1.5 text-sm text-muted">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-accent-original" />
              {f}
            </li>
          ))}
          {id === "anonimo" && (
            <li className="flex items-start gap-2 text-muted-2">
              <Minus className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              Historial de comprobaciones
            </li>
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
