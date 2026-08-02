"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  getStoredConsent,
  setStoredConsent,
  OPEN_CONSENT_EVENT,
} from "@/lib/cookie-consent";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Lectura de localStorage al montar: mismo patrón que theme-toggle.tsx.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (getStoredConsent() === null) setVisible(true);

    const handleReopen = () => setVisible(true);
    window.addEventListener(OPEN_CONSENT_EVENT, handleReopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, handleReopen);
  }, []);

  if (!visible) return null;

  function choose(value: "accepted" | "rejected") {
    setStoredConsent(value);
    setVisible(false);
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background-raised">
      <div className="mx-auto max-w-5xl px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <p className="text-sm text-muted flex-1">
          Usamos cookies técnicas necesarias para el funcionamiento del sitio
          y, si lo aceptas, una cookie de analítica para saber cuánta gente
          usa la herramienta. Puedes cambiar tu decisión cuando quieras desde
          el pie de página. Más detalles en la{" "}
          <Link href="/privacidad#cookies" className="underline hover:no-underline">
            política de cookies
          </Link>
          .
        </p>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => choose("rejected")}>
            Rechazar
          </Button>
          <Button size="sm" onClick={() => choose("accepted")}>
            Aceptar
          </Button>
        </div>
      </div>
    </div>
  );
}
