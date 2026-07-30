/**
 * Cloudflare Turnstile: CAPTCHA gratuito e ilimitado, sin puzzles molestos
 * en la mayoría de los casos (verificación invisible o de un clic).
 *
 * Si no se configura TURNSTILE_SECRET_KEY, la verificación se omite por
 * completo (la app sigue funcionando, simplemente sin protección
 * anti-bots) — mismo patrón de "todo opcional" que el resto del proyecto.
 */

export type TurnstileResult = "verificado" | "no-configurado" | "fallido";

export async function verifyTurnstile(
  token: string | undefined,
  ip: string
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return "no-configurado";
  if (!token) return "fallido";

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    const data = await res.json();
    return data?.success ? "verificado" : "fallido";
  } catch {
    return "fallido";
  }
}
