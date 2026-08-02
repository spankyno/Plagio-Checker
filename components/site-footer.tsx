"use client";

import Link from "next/link";
import { AUTHOR_NAME, BLOG_URL, AITOR_HUB_URL, CONTACT_URL } from "@/lib/seo";
import { reopenCookieConsent } from "@/lib/cookie-consent";

const YEAR = 2026;

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-5xl px-6 py-8 flex flex-col gap-4">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/acerca-de" className="hover:underline text-foreground">
            Acerca de
          </Link>
          <a
            href={CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-foreground"
          >
            Contacto
          </a>
          <a
            href={BLOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-foreground"
          >
            Blog
          </a>
          <a
            href={AITOR_HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-foreground"
          >
            Más apps
          </a>
          <Link href="/privacidad" className="hover:underline text-foreground">
            Privacidad
          </Link>
          <Link href="/terminos" className="hover:underline text-foreground">
            Términos
          </Link>
          <button
            type="button"
            onClick={reopenCookieConsent}
            className="hover:underline text-foreground text-left"
          >
            Preferencias de cookies
          </button>
        </div>
        <p className="text-xs text-muted-2">
          Copyright: {AUTHOR_NAME} © {YEAR} — Reservados todos los derechos
        </p>
      </div>
    </footer>
  );
}
