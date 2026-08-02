# Plagio Checker

Detección de plagio + detección de contenido generado por IA, **100% gratuita** de operar. Sin login, sin base de datos de usuarios, sin tarjeta de crédito.

Combina algoritmos clásicos de similitud de texto (Winnowing, MinHash + LSH, TF-IDF + coseno) con búsqueda paralela en fuentes públicas (DuckDuckGo, Semantic Scholar, OpenAlex, Crossref, arXiv, Wikipedia) y un detector de contenido de IA basado en un modelo open-source gratuito + heurísticas.

> Ve a **"Acerca de"** dentro de la propia app (sección "Cómo funciona por dentro") para una explicación detallada, paso a paso, de cada algoritmo.

## Índice

- [Arquitectura](#arquitectura)
- [Desplegar en Vercel en menos de 3 minutos](#desplegar-en-vercel-en-menos-de-3-minutos)
- [Desarrollo local](#desarrollo-local)
- [Variables de entorno](#variables-de-entorno)
- [Añadir API keys opcionales](#añadir-api-keys-opcionales)
- [Planes de usuario y Clerk](#planes-de-usuario-y-clerk)
- [Protección anti-bots (Turnstile)](#protección-anti-bots-turnstile)
- [Panel de observabilidad](#panel-de-observabilidad)
- [SEO](#seo)
- [Legal](#legal)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Roadmap](#roadmap)
- [Límites conocidos](#límites-conocidos)
- [Licencia](#licencia)

## Arquitectura

```
Usuario pega texto
        │
        ▼
┌────────────────────┐
│   Preprocesado      │  normalización, oraciones, n-gramas (6-12 palabras)
└─────────┬───────────┘
          │
          ├──────────────► Winnowing (fingerprinting)      ┐
          ├──────────────► MinHash + LSH (similitud)        ├─► Scoring combinado
          └──────────────► TF-IDF + coseno (paráfrasis)    ┘
          │
          ▼
┌────────────────────────────────────────────────────────┐
│  Búsqueda paralela (Promise.allSettled + caché 24h)      │
│  Serper (si hay clave) · Google CSE (si hay clave) ·     │
│  Tavily (si hay clave) · DuckDuckGo · Semantic Scholar · │
│  OpenAlex · Crossref · arXiv · Wikipedia                 │
└──────────────────────┬───────────────────────────────────┘
                        │
                        ▼
┌────────────────────────────────────────────────────────┐
│  Descarga de página completa (top ~12 candidatos)        │
│  Los snippets de los buscadores son solo 1-2 frases: sin │
│  esto, la comparación es demasiado pobre para detectar   │
│  plagio real. Se cachea por URL 24h.                     │
└──────────────────────┬───────────────────────────────────┘
                        │
                        ▼
          Comparación frase-a-frase (usuario × fuente)
          │
          ▼
┌────────────────────┐      ┌───────────────────────────┐
│  Reporte final       │◄────│ Detección de IA (HF free)  │
│  % originalidad       │      │  + heurísticas             │
│  % plagio (exacto/    │      └───────────────────────────┘
│    parcial)           │
│  texto resaltado       │
│  lista de fuentes      │
└────────────────────┘
```

Todo el pipeline corre en una única ruta de API serverless (`app/api/check/route.ts`), pensada para el plan gratuito de Vercel:

- **Rate limiting por IP** (Upstash Redis si está configurado; si no, en memoria).
- **Cuotas diarias por plan** (sin registro / registrado / Pro — ver [Planes de usuario y Clerk](#planes-de-usuario-y-clerk)), independientes del rate limiting general.
- **Protección anti-bots opcional** con Cloudflare Turnstile (ver [Protección anti-bots](#protección-anti-bots-turnstile)).
- **Caché agresiva** de resultados de búsqueda (24h) para maximizar el uso de los free tiers de cada API.
- **Caché corta de candidatos** (10 min) para poder excluir fuentes y recalcular sin volver a consultar las APIs externas.
- **Tolerancia a fallos**: si una fuente cae o se satura, el resto del informe se genera igual (`Promise.allSettled`).
- **No se almacena el texto del usuario** de forma permanente en ningún momento — tampoco en el log de observabilidad del panel (ver [Panel de observabilidad](#panel-de-observabilidad)).
- **Extracción de HTML consciente de límites de bloque**: al limpiar el HTML descargado se insertan espacios explícitos entre `<p>`, `<div>`, `<li>`, celdas de tabla, etc. Sin esto, el HTML minificado real (sin saltos de línea entre etiquetas) fusiona palabras de párrafos distintos en una sola cadena, lo que puede anular por completo la detección aunque el texto esté copiado literalmente.

## Desplegar en Vercel en menos de 3 minutos

1. Haz fork o sube este repositorio a tu cuenta de GitHub.
2. Entra en [vercel.com/new](https://vercel.com/new) e importa el repositorio.
3. Vercel detecta Next.js automáticamente — no hace falta tocar la configuración de build.
4. (Opcional pero recomendado) Añade las variables de entorno de [Upstash Redis](#añadir-api-keys-opcionales) para tener rate limiting y caché persistentes entre invocaciones.
5. Pulsa **Deploy**. En un par de minutos tendrás la app funcionando en tu propio dominio `*.vercel.app`.

Sin ninguna variable de entorno configurada, la app **funciona igualmente**: cae a caché y rate limiting en memoria, y a heurísticas puras si no hay token de Hugging Face.

## Desarrollo local

Requiere Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local   # opcional, rellena lo que quieras usar
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Variables de entorno

Todas son opcionales. Ver [`.env.example`](./.env.example) para la lista completa y comentada. Las más relevantes:

| Variable | Para qué sirve | Si no se configura |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | Cuentas de usuario y planes (registrado/Pro) | Todo el mundo usa el plan "sin registro" |
| `ADMIN_USER_IDS` | Quién puede ver `/panel` (con Clerk configurado) | Nadie puede acceder al panel |
| `ADMIN_PANEL_TOKEN` | Acceso a `/panel` sin Clerk (`?token=...`) | Panel inaccesible si tampoco hay Clerk |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Protección anti-bots en el formulario | Sin protección anti-bots |
| `SERPER_API_KEY` | Búsqueda web general fiable (resultados de Google vía API) | Solo se usa DuckDuckGo (scraping), menos fiable en producción |
| `GOOGLE_CSE_API_KEY` / `GOOGLE_CSE_ENGINE_ID` | Segunda fuente de búsqueda web (Google Programmable Search) | No se consulta esta fuente |
| `TAVILY_API_KEY` | Tercera fuente de búsqueda web general | No se consulta esta fuente |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Caché de búsquedas/páginas + rate limiting + cuotas distribuidas | Caché, rate limiting y cuotas en memoria (por instancia) |
| `HF_API_TOKEN` | Autenticarse en Hugging Face Inference API | Se usa el rate limit anónimo de HF (más lento) |
| `HF_AI_DETECTOR_MODEL` | Cambiar el modelo de detección de IA | Se usa `Hello-SimpleAI/chatgpt-detector-roberta` |
| `SEMANTIC_SCHOLAR_API_KEY` | Subir el límite del free tier de Semantic Scholar | Se usa el límite anónimo (más bajo) |
| `MAX_WORDS` | Límite de palabras por comprobación | `5000` |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_SECONDS` | Nº de comprobaciones permitidas por IP y ventana (anti-abuso, no es la cuota por plan) | `10` cada `3600` segundos |

## Añadir API keys opcionales

### Serper.dev (**muy recomendado**)

Sin esta clave, la única fuente de "web general" es DuckDuckGo vía scraping HTML (no tiene API oficial gratuita), que **con frecuencia queda bloqueado quien despliega desde una IP de centro de datos (como Vercel)**. Si tu texto no es contenido académico ni de Wikipedia, esto puede hacer que el informe muestre poco o ningún plagio aunque el texto esté copiado literalmente de una página real.

1. Regístrate gratis en [serper.dev](https://serper.dev) (incluye créditos de regalo, sin tarjeta).
2. Copia tu API key desde el panel.
3. Añádela como `SERPER_API_KEY`.

### Upstash Redis (recomendado)

1. Crea una cuenta gratuita en [upstash.com](https://upstash.com).
2. Crea una base de datos Redis (elige una región cercana a donde despliegues en Vercel).
3. Copia el **REST URL** y el **REST TOKEN** desde el panel de la base de datos.
4. Añádelos como `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` en las variables de entorno del proyecto en Vercel (o en `.env.local` en desarrollo).

### Hugging Face (opcional)

1. Crea una cuenta gratuita en [huggingface.co](https://huggingface.co).
2. Genera un token de solo lectura en [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens).
3. Añádelo como `HF_API_TOKEN`.

### Semantic Scholar (opcional)

1. Solicita una clave gratuita en [semanticscholar.org/product/api](https://www.semanticscholar.org/product/api#api-key).
2. Añádela como `SEMANTIC_SCHOLAR_API_KEY`.

### Tavily (opcional)

1. Regístrate gratis en [tavily.com](https://tavily.com) (incluye créditos de regalo).
2. Copia tu API key desde el panel.
3. Añádela como `TAVILY_API_KEY`.

### Google Programmable Search (opcional)

1. Crea una API key en [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (habilita la "Custom Search API").
2. Crea un motor de búsqueda en [programmablesearchengine.google.com](https://programmablesearchengine.google.com/), configurado para buscar "en toda la web".
3. Añade la API key como `GOOGLE_CSE_API_KEY` y el ID del motor (aparece como "Search engine ID") como `GOOGLE_CSE_ENGINE_ID`.
4. Free tier: 100 consultas/día.

## Planes de usuario y Clerk

La app tiene tres niveles de uso, controlados por [Clerk](https://clerk.com) (autenticación) y aplicados como una cuota diaria en `lib/quota.ts`:

| Plan | Comprobaciones/día | Requisito | Coste |
|---|---|---|---|
| Sin registro | 1 | Ninguno | Gratis |
| Registrado | 3 | Cuenta gratuita (Clerk) | Gratis |
| Pro | Ilimitadas | Cuenta + marcado manual como Pro | 10 €/año |

**Sin `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` configuradas, no pasa nada raro**: la app entera funciona en modo "sin registro" para todo el mundo, sin botones de sesión ni errores.

Configurar Clerk:

1. Crea una cuenta gratuita en [clerk.com](https://clerk.com) y una nueva aplicación.
2. Copia la **Publishable key** y la **Secret key** desde el dashboard.
3. Añádelas como `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`.

**Marcar a un usuario como Pro** (no hay pasarela de pago automática integrada; es un proceso manual a propósito, tal y como se pidió):

1. Cobra los 10 €/año por el medio que prefieras (Stripe Payment Link, transferencia, etc. — fuera del alcance de este proyecto).
2. En el dashboard de Clerk → **Users** → selecciona al usuario.
3. En **Metadata** → **Public metadata**, añade `{"plan": "pro"}` → guarda.
4. La próxima comprobación de ese usuario ya no tendrá límite diario.

**Encontrar tu propio ID de usuario** (para poder configurarte como administrador, ver más abajo): dashboard de Clerk → Users → tu usuario → el "User ID" empieza por `user_`.

## Protección anti-bots (Turnstile)

El formulario admite [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/), gratuito e ilimitado. Sin configurarlo, el formulario funciona igual, simplemente sin esta capa de protección.

1. Entra en el [dashboard de Cloudflare → Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) y crea un sitio.
2. Copia la **Site Key** y la **Secret Key**.
3. Añádelas como `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`.

La verificación se hace en el servidor (`lib/turnstile.ts`, llamando a la API `siteverify` de Cloudflare) antes de procesar cualquier comprobación.

## Panel de observabilidad

En `/panel` hay una tabla con las últimas comprobaciones procesadas: cuántos candidatos se encontraron por fuente, cuántos se leyeron a texto completo, qué resultado dio cada una, si Turnstile verificó la petición, etc. **Nunca incluye el texto analizado** — solo metadatos, coherente con la promesa de no almacenar el texto de nadie.

Acceso:

- **Con Clerk configurado**: inicia sesión con una cuenta cuyo ID de Clerk esté en `ADMIN_USER_IDS` (separa varios IDs con comas).
- **Sin Clerk**: define `ADMIN_PANEL_TOKEN` y entra a `/panel?token=TU_TOKEN`. Si no defines esta variable, el panel queda inaccesible por defecto.

Persistencia de los logs: con Upstash Redis configurado, se guardan hasta 200 entradas de forma persistente entre invocaciones serverless. Sin Redis, se guardan solo en memoria del proceso (útil en desarrollo local; en Vercel sin Redis el panel mostrará únicamente lo ocurrido en la instancia que sigue "caliente").

## Estructura del proyecto

```
app/
  page.tsx                 → interfaz principal (textarea + resultados)
  acerca-de/page.tsx       → qué es, planes de uso, cómo funciona y stack
  privacidad/page.tsx      → política de privacidad y cookies
  terminos/page.tsx        → términos y condiciones
  panel/page.tsx           → panel de observabilidad (solo administradores)
  api/check/route.ts       → endpoint que orquesta todo el pipeline
  api/logs/route.ts        → endpoint de logs para el panel (protegido)
  robots.ts, sitemap.ts, manifest.ts → SEO técnico (ver sección SEO)
middleware.ts              → activa Clerk solo si está configurado
lib/
  seo.ts                   → constantes SEO centralizadas (URL, autor, etc.)
  cookie-consent.ts        → estado compartido del consentimiento de cookies
  preprocess.ts            → normalización, oraciones, tokenización, n-gramas
  winnowing.ts             → fingerprinting (coincidencias exactas/casi exactas)
  minhash.ts               → MinHash + LSH (similitud aproximada)
  tfidf.ts                 → TF-IDF + similitud del coseno (paráfrasis)
  scoring.ts               → combina las tres capas en un informe final
  aiDetection.ts           → detección de contenido IA (HF + heurísticas)
  cache.ts                 → caché (Upstash Redis o memoria)
  rateLimit.ts             → rate limiting anti-abuso por IP (Upstash o memoria)
  plans.ts                 → definición de los 3 planes de uso
  quota.ts                 → resuelve el plan del visitante y su cuota diaria
  clerk-config.ts          → detecta si Clerk está configurado
  admin.ts                 → control de acceso al panel de observabilidad
  turnstile.ts             → verificación server-side de Cloudflare Turnstile
  log.ts                   → log de observabilidad (sin texto de usuario)
  search/
    duckduckgo.ts    serper.ts        googleCse.ts
    semanticScholar.ts   openAlex.ts   crossref.ts
    arxiv.ts             wikipedia.ts  pageFetch.ts
    index.ts                → orquestador (Promise.allSettled + caché)
components/
  ui/                      → primitivas de interfaz (estilo shadcn/ui)
  site-header.tsx, site-footer.tsx, providers.tsx, auth-controls.tsx
  structured-data.tsx      → JSON-LD (schema.org) para SEO
  score-cards.tsx, source-list.tsx, highlighted-text.tsx, theme-toggle.tsx
  turnstile-widget.tsx, turnstile-gate.tsx, panel-dashboard.tsx, home-client.tsx
  cookie-consent-banner.tsx, analytics-loader.tsx
```

## SEO

Todo el SEO on-page vive centralizado en `lib/seo.ts` (URL del sitio, título, descripción, autor, enlaces relacionados) para no repetir strings entre `layout.tsx`, `robots.ts`, `sitemap.ts`, `manifest.ts` y los datos estructurados.

Incluye:
- **Metadatos completos** en `app/layout.tsx`: título descriptivo con plantilla por página (`%s · Plagio Checker`), meta description, `keywords`, autor (`Aitor Sánchez Gutiérrez`), canonical, y verificación de Google Search Console.
- **Open Graph + Twitter Cards** (`components/structured-data.tsx` cubre JSON-LD; las etiquetas OG/Twitter están en `layout.tsx`), usando `public/og-image.png`.
- **Favicon** desde `public/favicon.png`.
- **JSON-LD** (`components/structured-data.tsx`): esquema `WebApplication` con autor, los tres planes como `Offer`, y `sameAs`/`contactPoint` enlazando al blog, Aitor Hub y la página de contacto.
- **`robots.txt`** (`app/robots.ts`): permite indexar todo salvo `/api/` y `/panel`.
- **`sitemap.xml`** (`app/sitemap.ts`): solo páginas públicas (`/` y `/acerca-de`).
- **`manifest.webmanifest`** (`app/manifest.ts`): metadatos básicos de PWA.
- `/panel` lleva `robots: { index: false, follow: false }` explícito además de estar bloqueado en `robots.txt` (doble barrera).

**Importante**: `public/og-image.png` (1200×630 recomendado) y `public/favicon.png` deben existir en el repositorio para que las miniaturas y el icono se muestren correctamente — este proyecto no los incluye por defecto, añádelos tú.

## Legal

Hay tres piezas nuevas, pensadas para poder operar el plan Pro de pago sin dejar huecos legales obvios (RGPD / LSSI-CE en España):

- **`/privacidad`** — qué datos se recogen realmente (revisado contra el código, no genérico), qué terceros los procesan (Clerk, Upstash, Hugging Face, los buscadores, Cloudflare, Aitor's Analytics) y una tabla de cookies.
- **`/terminos`** — planes y precios, uso aceptable, exclusión de garantías (el resultado es orientativo, no una prueba pericial), y una política de cancelación/reembolso de 14 días para el plan Pro.
- **Banner de consentimiento de cookies** (`components/cookie-consent-banner.tsx`): el script de analítica (`components/analytics-loader.tsx`) **no se carga hasta que el usuario pulsa "Aceptar"**. La elección se puede cambiar en cualquier momento desde "Preferencias de cookies" en el pie de página.

**Importante**: estos textos son un punto de partida razonable, redactados con precisión sobre lo que este código hace, pero no sustituyen la revisión de un abogado — así se indica también dentro de ambas páginas. Antes de cobrar el plan Pro a usuarios reales, conviene esa revisión profesional.

## Roadmap

- [ ] **Pago automático del plan Pro** — integración con Stripe (Payment Link o Checkout) para que marcar a un usuario como "pro" sea automático al pagar, en vez del proceso manual actual descrito en [Planes de usuario y Clerk](#planes-de-usuario-y-clerk).
- [ ] Subida de archivos (`.docx`, `.pdf`) además de texto pegado.
- [ ] Comprobación a partir de una URL.
- [ ] Exportar el informe en PDF.
- [ ] Filtros y paginación en el panel de observabilidad (por plan, por rango de fechas).
- [ ] Ajuste fino de los umbrales de clasificación (exacto/parcial/parafraseado) con un corpus de validación en español.

## Límites conocidos

- **La cobertura de la web general depende de DuckDuckGo si no configuras `SERPER_API_KEY`.** DuckDuckGo no tiene API pública oficial gratuita, así que se consulta mediante scraping de su versión HTML, que **suele quedar bloqueado desde IPs de centros de datos** (incluidas las de Vercel). Si tu texto es contenido web general (no académico, no de Wikipedia) y el informe te da un 0% sospechoso, esto es la causa más probable — el propio informe muestra cuántos "candidatos encontrados" hubo para que puedas comprobarlo. La solución recomendada es añadir una clave gratuita de Serper.dev (ver más arriba).
- El pipeline compara **frase a frase contra el texto completo de la página** (no solo el snippet del buscador) para las fuentes más prometedoras; para el resto de candidatos, si la descarga de la página falla (algunos sitios bloquean bots, devuelven contenido no-HTML, etc.), se usa el snippet como respaldo, con mucha menos capacidad de detección.
- La cobertura de fuentes académicas es la de APIs **públicas y gratuitas**: no incluye bases de datos de pago ni el índice completo de un buscador comercial.
- El detector de IA usa un modelo ligero de Hugging Face en su free tier: puede tardar (arranque en frío del modelo) o no estar disponible en momentos de alta demanda; en ese caso el informe indica explícitamente que el resultado es solo heurístico.
- Ningún sistema de detección de plagio o de IA es infalible: trata los porcentajes como una señal orientativa, nunca como prueba definitiva.

## Licencia

MIT — ver [`LICENSE`](./LICENSE).
