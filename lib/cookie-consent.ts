export type CookieConsent = "accepted" | "rejected";

const STORAGE_KEY = "plagio-checker-cookie-consent";
export const CONSENT_CHANGED_EVENT = "cookie-consent-changed";
export const OPEN_CONSENT_EVENT = "open-cookie-consent";

/**
 * Almacenar la propia preferencia de cookies en localStorage es una
 * excepción técnica (necesaria para no volver a preguntar) y no requiere
 * consentimiento previo, a diferencia del script de analítica en sí.
 */
export function getStoredConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(STORAGE_KEY);
  return value === "accepted" || value === "rejected" ? value : null;
}

export function setStoredConsent(value: CookieConsent): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, value);
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: value }));
}

/** Usado por el enlace "Preferencias de cookies" del pie de página. */
export function reopenCookieConsent(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_CONSENT_EVENT));
}
