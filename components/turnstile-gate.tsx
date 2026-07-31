"use client";

import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { TurnstileWidget, isTurnstileConfigured } from "@/components/turnstile-widget";

interface Props {
  clerkConfigured: boolean;
  onToken: (token: string | null) => void;
}

/**
 * Con sesión iniciada no se exige Turnstile: ya hay una cuenta identificable
 * y una cuota diaria propia, así que el captcha deja de aportar protección
 * adicional (el servidor vuelve a comprobar la sesión de forma
 * independiente vía Clerk, así que esto es solo una mejora de UX, nunca la
 * única barrera de seguridad).
 */
export function TurnstileGate({ clerkConfigured, onToken }: Props) {
  if (!isTurnstileConfigured) return null;
  if (!clerkConfigured) return <TurnstileWidget onToken={onToken} />;
  return <TurnstileGateAuthed onToken={onToken} />;
}

function TurnstileGateAuthed({ onToken }: { onToken: (token: string | null) => void }) {
  const { isLoaded, isSignedIn } = useUser();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      // Valor informativo para la UI (habilita el botón de envío); el
      // servidor nunca confía en este valor, siempre revalida la sesión
      // real de Clerk de forma independiente antes de omitir Turnstile.
      onToken("authenticated-session");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn]);

  if (!isLoaded || isSignedIn) return null;

  return <TurnstileWidget onToken={onToken} />;
}
