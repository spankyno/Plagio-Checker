import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import {
  SITE_URL,
  SITE_NAME,
  AUTHOR_NAME,
  CONTACT_URL,
  LEGAL_LAST_UPDATED,
} from "@/lib/seo";
import { PLAN_LABELS, PLAN_PRICES } from "@/lib/plans";

const PAGE_TITLE = "Términos y condiciones";
const PAGE_DESCRIPTION =
  "Condiciones de uso de Plagio Checker: planes, uso aceptable, garantías, responsabilidad y cancelación del plan Pro.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/terminos` },
  openGraph: { title: PAGE_TITLE, description: PAGE_DESCRIPTION, url: `${SITE_URL}/terminos` },
};

export default function TerminosPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-3xl px-6 pt-14 pb-16">
        <p className="font-mono-data text-xs uppercase tracking-[0.2em] text-muted mb-3">
          Legal
        </p>
        <h1 className="font-display text-4xl font-medium leading-tight mb-4">
          Términos y condiciones
        </h1>
        <p className="text-sm text-muted-2 mb-10">
          Última actualización: {LEGAL_LAST_UPDATED}
        </p>

        <Card className="mb-10">
          <CardContent className="p-5 text-sm text-muted leading-relaxed">
            Este documento es un punto de partida razonable para un
            servicio de este tamaño, pero no sustituye el asesoramiento de
            un abogado. Revísalo con un profesional antes de cobrar el plan
            Pro a usuarios reales.
          </CardContent>
        </Card>

        <div className="space-y-10 text-muted leading-relaxed">
          <Block title="1. Objeto y aceptación">
            <p>
              Estos términos regulan el uso de {SITE_NAME} ({SITE_URL}),
              operado por {AUTHOR_NAME}. Al usar el servicio, aceptas estas
              condiciones y la{" "}
              <Link href="/privacidad" className="underline hover:no-underline">
                política de privacidad
              </Link>
              .
            </p>
          </Block>

          <Block title="2. Descripción del servicio y sus límites">
            <p>
              {SITE_NAME} analiza un texto y estima su originalidad
              contrastándolo contra fuentes públicas y gratuitas, y estima
              la probabilidad de que esté generado por IA. El resultado es
              <strong className="text-foreground"> orientativo</strong>: no
              es una prueba pericial, no tiene validez legal ni académica
              por sí mismo, y no sustituye el criterio de un profesor,
              editor o perito. La cobertura de fuentes depende de APIs
              públicas gratuitas y puede variar según su disponibilidad.
            </p>
          </Block>

          <Block title="3. Planes y precios">
            <div className="overflow-x-auto mb-4">
              <table className="w-full text-sm border border-border rounded-md overflow-hidden">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-2">
                    <th className="px-4 py-2.5 font-medium">Plan</th>
                    <th className="px-4 py-2.5 font-medium">Precio</th>
                    <th className="px-4 py-2.5 font-medium">Comprobaciones/día</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="px-4 py-2.5">{PLAN_LABELS.anonimo}</td>
                    <td className="px-4 py-2.5">{PLAN_PRICES.anonimo}</td>
                    <td className="px-4 py-2.5">1</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">{PLAN_LABELS.registrado}</td>
                    <td className="px-4 py-2.5">{PLAN_PRICES.registrado}</td>
                    <td className="px-4 py-2.5">3</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5">{PLAN_LABELS.pro}</td>
                    <td className="px-4 py-2.5">{PLAN_PRICES.pro}</td>
                    <td className="px-4 py-2.5">Ilimitadas</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              El plan Pro se factura anualmente. Su activación es manual por
              parte del propietario del servicio tras recibir el pago por el
              medio acordado; no implica un cobro recurrente automático
              salvo que se indique expresamente al contratar.
            </p>
          </Block>

          <Block title="4. Cuenta de usuario">
            <p>
              Eres responsable de la veracidad de los datos de tu cuenta y
              de mantener segura tu contraseña o método de acceso. Puedes
              eliminar tu cuenta en cualquier momento desde tu perfil.
            </p>
          </Block>

          <Block title="5. Uso aceptable">
            <p className="mb-3">No está permitido:</p>
            <ul className="list-disc list-inside space-y-1.5">
              <li>Usar el servicio para analizar contenido ilegal, difamatorio o que infrinja derechos de terceros.</li>
              <li>Intentar eludir los límites de uso, la protección anti-bots o el sistema de cuotas.</li>
              <li>Automatizar peticiones masivas al servicio fuera de lo previsto por su interfaz normal.</li>
              <li>Revender o redistribuir el servicio sin autorización expresa.</li>
            </ul>
          </Block>

          <Block title="6. Propiedad intelectual del texto analizado">
            <p>
              Eres responsable de tener los derechos necesarios sobre
              cualquier texto que pegues para analizar. El servicio no
              reclama ningún derecho sobre ese texto y, como se explica en
              la política de privacidad, no lo almacena de forma
              permanente.
            </p>
          </Block>

          <Block title="7. Exclusión de garantías y responsabilidad">
            <p>
              El servicio se ofrece &ldquo;tal cual&rdquo;, sin garantías de
              disponibilidad continua, exactitud o idoneidad para un fin
              concreto. En la medida permitida por la ley,{" "}
              {AUTHOR_NAME} no será responsable de daños derivados del uso
              o la imposibilidad de uso del servicio, incluyendo decisiones
              tomadas basándose en sus resultados.
            </p>
          </Block>

          <Block title="8. Disponibilidad del servicio">
            <p>
              El servicio depende de APIs de terceros gratuitas (buscadores,
              bases académicas, detección de IA), por lo que puede haber
              interrupciones o degradación de la cobertura ajenas a nuestro
              control.
            </p>
          </Block>

          <Block title="9. Cancelación y reembolsos del plan Pro">
            <p>
              Puedes solicitar la cancelación y el reembolso del plan Pro
              dentro de los 14 días naturales siguientes a la contratación,
              siempre que no hayas hecho un uso sustancial del servicio
              ilimitado, conforme al derecho de desistimiento aplicable a
              consumidores en la Unión Europea. Pasado ese plazo, el plan
              se mantiene activo hasta el final del periodo anual
              contratado.
            </p>
          </Block>

          <Block title="10. Modificaciones">
            <p>
              Estos términos pueden actualizarse; la fecha de la última
              actualización aparece al principio de esta página. El uso
              continuado del servicio tras un cambio implica su aceptación.
            </p>
          </Block>

          <Block title="11. Ley aplicable">
            <p>
              Estos términos se rigen por la legislación española. Cualquier
              disputa se someterá a los juzgados y tribunales que
              correspondan según la normativa de protección de
              consumidores aplicable.
            </p>
          </Block>

          <Block title="12. Contacto">
            <p>
              Para cualquier duda sobre estos términos, escribe a través del{" "}
              <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className="underline hover:no-underline">
                formulario de contacto
              </a>
              .
            </p>
          </Block>
        </div>
      </section>
    </main>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-xl font-medium text-foreground mb-3">{title}</h2>
      {children}
    </div>
  );
}
