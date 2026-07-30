import Link from "next/link";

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
            href="https://aitor-blog-contacto.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-foreground"
          >
            Contacto
          </a>
          <a
            href="https://aitorsanchez.pages.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-foreground"
          >
            Blog
          </a>
          <a
            href="https://aitorhub.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline text-foreground"
          >
            Más apps
          </a>
        </div>
        <p className="text-xs text-muted-2">
          Copyright: Aitor Sánchez Gutiérrez © {YEAR} — Reservados todos los derechos
        </p>
      </div>
    </footer>
  );
}
