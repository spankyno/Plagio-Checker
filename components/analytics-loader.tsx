"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { getStoredConsent, CONSENT_CHANGED_EVENT } from "@/lib/cookie-consent";
import type { CookieConsent } from "@/lib/cookie-consent";

/**
 * El script de Aitor's Analytics no es estrictamente necesario para que la
 * app funcione, así que (LSSI-CE / RGPD) requiere consentimiento previo.
 * No se inyecta hasta que el usuario pulsa "Aceptar" en el banner, y se
 * retira si más tarde cambia de opinión desde el pie de página.
 */
export function AnalyticsLoader() {
  const [consent, setConsent] = useState<CookieConsent | null>(null);

  useEffect(() => {
    // Lectura de localStorage al montar: mismo patrón que theme-toggle.tsx.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(getStoredConsent());

    const handleChange = (e: Event) => {
      setConsent((e as CustomEvent<CookieConsent>).detail);
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, handleChange);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, handleChange);
  }, []);

  if (consent !== "accepted") return null;

  return (
    <Script
      src="https://aitors-hub-dashboard.asanchezgu.workers.dev/tracker.js"
      data-app="plagio-checker"
      data-key="ak_9ae16782f6c34cfdb961f70c8328dbc5"
      strategy="afterInteractive"
    />
  );
}
