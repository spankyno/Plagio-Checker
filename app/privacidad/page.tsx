import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import {
  SITE_URL,
  SITE_NAME,
  AUTHOR_NAME,
  CONTACT_URL,
  LEGAL_LAST_UPDATED,
} from "@/lib/seo";

const PAGE_TITLE = "Política de privacidad y cookies";
const PAGE_DESCRIPTION =
  "Qué datos recoge Plagio Checker, con qué finalidad, qué terceros los procesan y qué cookies se usan.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/privacidad` },
  openGraph: { title: PAGE_TITLE, description: PAGE_DESCRIPTION, url: `${SITE_URL}/privacidad` },
};

export default function PrivacidadPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-3xl px-6 pt-14 pb-16">
        <p className="font-mono-data text-xs uppercase tracking-[0.2em] text-muted mb-3">
          Legal
        </p>
        <h1 className="font-display text-4xl font-medium leading-tight mb-4">
          Política de privacidad y cookies
        </h1>
        <p className="text-sm text-muted-2 mb-10">
          Última actualización: {LEGAL_LAST_UPDATED}
        </p>

        <Card className="mb-10">
          <CardContent className="p-5 text-sm text-muted leading-relaxed">
            Este documento se ha redactado para ser preciso sobre lo que este
            sistema hace realmente (no es un texto genérico). Aun así, no
            sustituye el asesoramiento de un abogado: si vas a operar este
            servicio comercialmente, especialmente cobrando el plan Pro,
            revísalo con un profesional antes de publicarlo.
          </CardContent>
        </Card>

        <div className="space-y-10 text-muted leading-relaxed">
          <Block title="1. Responsable del tratamiento">
            <p>
              {AUTHOR_NAME} es el responsable del tratamiento de los datos
              recogidos a través de {SITE_NAME} ({SITE_URL}). Puedes
              contactar a través de{" "}
              <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className="underline hover:no-underline">
                este formulario de contacto
              </a>
              .
            </p>
          </Block>

          <Block title="2. Qué datos se recogen y para qué">
            <ul className="list-disc list-inside space-y-2">
              <li>
                <strong className="text-foreground">Texto que pegas para comprobar:</strong> no
                se almacena de forma permanente. Para poder recalcular
                excluyendo fuentes sin volver a consultar las APIs externas,
                los resultados de búsqueda (títulos, URLs, fragmentos de las
                fuentes encontradas) se guardan en caché hasta 10 minutos.
                Las frases sueltas de tu texto usadas como consultas de
                búsqueda pueden quedar cacheadas hasta 24 horas junto a esos
                resultados, para no repetir la misma búsqueda dos veces. Un
                fragmento truncado (máximo 2000 caracteres) se envía también
                a Hugging Face para la detección de contenido generado por
                IA (ver más abajo).
              </li>
              <li>
                <strong className="text-foreground">Dirección IP:</strong> se usa para limitar
                el número de comprobaciones por hora (anti-abuso) y, si no
                tienes cuenta, para aplicar tu cuota diaria gratuita. En el
                panel de observabilidad interno solo se guarda un hash no
                reversible de este identificador, nunca la IP en claro.
              </li>
              <li>
                <strong className="text-foreground">Datos de cuenta</strong> (si te registras):
                email y credenciales de acceso, gestionados por Clerk (ver
                terceros). Si un administrador te marca manualmente como
                usuario &ldquo;Pro&rdquo;, ese estado se guarda como
                metadato de tu cuenta en Clerk.
              </li>
              <li>
                <strong className="text-foreground">Pago del plan Pro:</strong> actualmente el
                cobro se gestiona manualmente fuera de esta plataforma; este
                sitio no almacena datos de tarjetas ni de pago.
              </li>
              <li>
                <strong className="text-foreground">Cookies de analítica:</strong> solo si las
                aceptas explícitamente (ver apartado de cookies).
              </li>
            </ul>
          </Block>

          <Block title="3. Terceros que procesan datos">
            <p className="mb-3">
              Para poder ofrecer el servicio de forma gratuita, se apoya en
              proveedores externos, a los que llegan distintos fragmentos de
              información según la función:
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li><strong className="text-foreground">Vercel</strong> — alojamiento de la aplicación.</li>
              <li><strong className="text-foreground">Clerk</strong> — autenticación y gestión de cuentas (puede implicar transferencias fuera del Espacio Económico Europeo, con las garantías legales correspondientes de su proveedor).</li>
              <li><strong className="text-foreground">Upstash</strong> — caché y control de cuotas (Redis).</li>
              <li><strong className="text-foreground">Hugging Face</strong> — recibe un fragmento truncado del texto para estimar si está generado por IA.</li>
              <li><strong className="text-foreground">Serper, Google Programmable Search, Tavily, DuckDuckGo</strong> — reciben frases sueltas de tu texto como consultas de búsqueda, para localizar posibles fuentes de plagio en la web abierta.</li>
              <li><strong className="text-foreground">Semantic Scholar, OpenAlex, Crossref, arXiv, Wikipedia</strong> — mismo caso, para fuentes académicas.</li>
              <li><strong className="text-foreground">Cloudflare (Turnstile)</strong> — verificación anti-bots para visitantes sin sesión iniciada.</li>
              <li><strong className="text-foreground">Aitor&apos;s Analytics</strong> — analítica de uso propia, solo si aceptas la cookie correspondiente.</li>
            </ul>
          </Block>

          <Block title="4. Base legal">
            <p>
              El interés legítimo justifica el uso de la IP para prevención
              de abuso y las consultas a fuentes externas necesarias para
              generar el informe que solicitas. El consentimiento ampara las
              cookies de analítica. La ejecución de un contrato ampara la
              gestión de tu cuenta y del plan Pro si te suscribes.
            </p>
          </Block>

          <Block title="5. Plazo de conservación">
            <p>
              El texto analizado no se conserva. Los logs del panel de
              observabilidad (sin texto, solo metadatos como fechas,
              recuentos de fuentes y porcentajes) se conservan hasta 30
              días. Los datos de tu cuenta se conservan mientras exista la
              cuenta en Clerk.
            </p>
          </Block>

          <Block title="6. Tus derechos">
            <p>
              Puedes ejercer tus derechos de acceso, rectificación,
              supresión, oposición, limitación y portabilidad escribiendo a
              través del{" "}
              <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className="underline hover:no-underline">
                formulario de contacto
              </a>
              . También puedes eliminar tu cuenta directamente desde tu
              perfil de usuario.
            </p>
          </Block>

          <Block title="7. Menores de edad">
            <p>
              El servicio no está dirigido a menores de 14 años. El plan de
              pago (Pro) requiere ser mayor de edad.
            </p>
          </Block>

          <Block title="8. Cookies" id="cookies">
            <p className="mb-4">
              Se usan dos categorías de cookies (o almacenamiento local
              equivalente):
            </p>
            <div className="overflow-x-auto mb-4">
              <table className="w-full text-sm border border-border rounded-md overflow-hidden">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-2">
                    <th className="px-4 py-2.5 font-medium">Tipo</th>
                    <th className="px-4 py-2.5 font-medium">Finalidad</th>
                    <th className="px-4 py-2.5 font-medium">¿Requiere consentimiento?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="px-4 py-2.5">Técnicas / sesión (Clerk)</td>
                    <td className="px-4 py-2.5">Mantener tu sesión iniciada.</td>
                    <td className="px-4 py-2.5">No (estrictamente necesarias)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">Preferencia de tema e idioma</td>
                    <td className="px-4 py-2.5">Recordar modo claro/oscuro (almacenamiento local, no cookie).</td>
                    <td className="px-4 py-2.5">No (estrictamente necesaria)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">Preferencia de cookies</td>
                    <td className="px-4 py-2.5">Recordar tu elección sobre este mismo banner.</td>
                    <td className="px-4 py-2.5">No (necesaria para el propio mecanismo)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">Analítica (Aitor&apos;s Analytics)</td>
                    <td className="px-4 py-2.5">Medir visitas y uso agregado de la herramienta.</td>
                    <td className="px-4 py-2.5">Sí</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Puedes cambiar tu decisión sobre las cookies de analítica en
              cualquier momento desde el enlace &ldquo;Preferencias de
              cookies&rdquo; en el pie de página.
            </p>
          </Block>

          <Block title="9. Cambios en esta política">
            <p>
              Esta política puede actualizarse para reflejar cambios en el
              servicio o en la normativa aplicable. La fecha de la última
              actualización aparece al principio de esta página.
            </p>
          </Block>
        </div>
      </section>
    </main>
  );
}

function Block({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-8">
      <h2 className="font-display text-xl font-medium text-foreground mb-3">{title}</h2>
      {children}
    </div>
  );
}
