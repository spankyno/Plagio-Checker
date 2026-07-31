import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PLAN_LABELS, PLAN_PRICES } from "@/lib/plans";
import { SITE_URL } from "@/lib/seo";

const PAGE_TITLE = "Acerca de: planes de uso y cómo funciona";
const PAGE_DESCRIPTION =
  "Qué es Plagio Checker, sus planes de uso (gratis y Pro), y el detalle técnico de cómo detecta plagio y contenido generado por IA.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/acerca-de`,
  },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}/acerca-de`,
  },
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
          recalcular.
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
        <p className="text-xs text-muted-2 mb-14">
          Los límites diarios se reinician a medianoche (UTC). El plan Pro se
          activa manualmente por el propietario del sitio tras el pago; si
          crees que deberías tener acceso Pro y no lo ves reflejado,
          contacta usando el enlace del pie de página.
        </p>

        <p className="font-mono-data text-xs uppercase tracking-[0.2em] text-muted mb-3">
          Transparencia del sistema
        </p>
        <h2 className="font-display text-3xl font-medium leading-tight mb-6">
          Cómo funciona por dentro
        </h2>
        <p className="text-muted leading-relaxed mb-10 max-w-xl">
          Este proyecto está construido enteramente con algoritmos clásicos de
          similitud de texto y APIs públicas gratuitas. No hay ninguna caja
          negra: aquí explicamos, paso a paso, cómo se calcula cada
          porcentaje.
        </p>

        <div className="space-y-6 mb-14">
          <StepCard
            n="01"
            title="Preprocesado del texto"
            description="El texto se normaliza (espacios, comillas, saltos de línea) y se divide en oraciones. Sobre cada oración se generan ventanas deslizantes de n-gramas de 6 a 12 palabras con solape del 50%, que son la unidad mínima de comparación."
          />
          <StepCard
            n="02"
            title="Fingerprinting con Winnowing"
            description="Cada n-grama se hashea y se aplica el algoritmo de Winnowing (Schleimer, Wilkerson y Aiken, 2003): se desliza una ventana sobre la secuencia de hashes y se conserva el mínimo de cada ventana. Esto genera un conjunto reducido de 'huellas' que detecta coincidencias exactas y casi exactas de forma muy eficiente, incluso si el texto se ha reordenado ligeramente."
          />
          <StepCard
            n="03"
            title="MinHash + LSH para similitud aproximada"
            description="En paralelo, se calculan firmas MinHash (64 funciones hash) sobre shingles de 3 palabras, que estiman la similitud de Jaccard entre el texto y cada fuente sin comparar todos los n-gramas. Esto captura coincidencias parciales y reordenamientos que Winnowing por sí solo podría no marcar como 'exactos'."
          />
          <StepCard
            n="04"
            title="TF-IDF + similitud del coseno"
            description="Como tercera capa, se vectoriza el texto y cada fragmento candidato con TF-IDF (ponderando términos poco frecuentes) y se compara con similitud del coseno. Esta capa es la más sensible a paráfrasis: detecta que dos textos hablan de lo mismo con vocabulario similar aunque la redacción no coincida literalmente."
          />
          <StepCard
            n="05"
            title="Búsqueda paralela en fuentes abiertas"
            description="Las oraciones más distintivas del texto (las más largas y específicas) se usan como consultas contra Serper (resultados de Google, si hay clave configurada), Google Programmable Search, Tavily, DuckDuckGo, Semantic Scholar, OpenAlex, Crossref, arXiv y Wikipedia, todo en paralelo con Promise.allSettled: si una fuente falla o está saturada, el resto del informe se genera igualmente con las demás."
          />
          <StepCard
            n="06"
            title="Descarga del texto completo de la página"
            description="Los buscadores solo devuelven un fragmento ('snippet') de 1-2 frases: es insuficiente para detectar plagio real. Por eso, para los candidatos más prometedores, se descarga y limpia el contenido completo de la página antes de compararla, y se cachea 24h por URL para no volver a descargarla en comprobaciones futuras. Al limpiar el HTML se insertan espacios explícitos entre párrafos, títulos y celdas de tabla: sin esto, extraer texto de HTML minificado fusiona palabras de bloques distintos en una sola, lo que rompía la comparación por completo."
          />
          <StepCard
            n="07"
            title="Comparación frase a frase"
            description="Cada oración del texto del usuario se compara contra cada oración del contenido descargado de la fuente, usando un vocabulario TF-IDF calculado conjuntamente para ese par (evita que una fuente muy larga 'diluya' una coincidencia real). Sobre la mejor coincidencia de cada oración se aplican Winnowing y MinHash para decidir si es exacta, parcial o una posible paráfrasis."
          />
          <StepCard
            n="08"
            title="Scoring y clasificación de coincidencias"
            description="El porcentaje de plagio final es la proporción de oraciones del texto con alguna coincidencia relevante en al menos una fuente; el resto se considera original."
          />
          <StepCard
            n="09"
            title="Detección de contenido generado por IA"
            description="Se combina un modelo open-source ligero servido de forma gratuita a través de la Hugging Face Inference API con heurísticas clásicas: uniformidad en la longitud de las oraciones ('burstiness'), variedad léxica y repetición de bigramas. Si el modelo no responde (por límites del free tier), el resultado se calcula solo con las heurísticas, y así se indica en el informe."
          />
          <StepCard
            n="10"
            title="Protección anti-bots y cuotas por plan"
            description="Antes de procesar nada se verifica (si está configurado) un captcha de Cloudflare Turnstile para visitantes sin sesión iniciada, y se comprueba la cuota diaria según el plan del visitante. Con sesión iniciada no se exige Turnstile: ya hay una cuenta identificable y una cuota propia, así que el captcha deja de aportar protección adicional."
          />
        </div>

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
                Fuentes de búsqueda: Serper (Google), Google Programmable Search,
                Tavily, DuckDuckGo, Semantic Scholar, OpenAlex, Crossref, arXiv y
                Wikipedia
              </li>
              <li>Algoritmos propios: Winnowing, MinHash + LSH y TF-IDF + coseno</li>
            </ul>
          </CardContent>
        </Card>

        <h2 className="font-display text-2xl font-medium mb-4">Límites honestos</h2>
        <p className="text-muted leading-relaxed mb-4">
          Ningún detector de plagio o de IA es infalible. Este proyecto usa
          fuentes públicas y gratuitas, lo que significa cobertura limitada
          frente a bases de datos comerciales de pago (por ejemplo, no
          indexa el contenido cerrado de editoriales académicas). Trata el
          resultado como una señal orientativa, no como una prueba
          definitiva.
        </p>
        <p className="text-muted leading-relaxed mb-10">
          Un caso concreto a tener en cuenta: DuckDuckGo no ofrece una API
          oficial gratuita, así que se consulta mediante scraping de su
          versión HTML, y con frecuencia queda bloqueado cuando se despliega
          desde una IP de centro de datos (como las de Vercel). Si el
          informe muestra pocos o ningún candidato encontrado para un texto
          que sabes que está copiado de una página web normal, esa es la
          causa más probable — no un fallo del algoritmo de comparación en
          sí. Configurar una clave gratuita de Serper.dev soluciona esto en
          la mayoría de los casos.
        </p>

        <Link href="/">
          <Button>Ir a la comprobación</Button>
        </Link>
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

function StepCard({ n, title, description }: { n: string; title: string; description: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <span className="font-mono-data text-sm text-muted-2 pt-1">{n}</span>
        <div>
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-base leading-relaxed mt-0">
          {description}
        </CardDescription>
      </CardContent>
    </Card>
  );
}
