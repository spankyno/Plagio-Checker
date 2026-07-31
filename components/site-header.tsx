import Link from "next/link";
import { ScanSearch, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthControls } from "@/components/auth-controls";
import { isClerkConfigured } from "@/lib/clerk-config";
import { isAdminRequest } from "@/lib/admin";

export async function SiteHeader() {
  // Sin token (no aplica en cabecera): con Clerk configurado, comprueba la
  // sesión real; sin Clerk, isAdminRequest ya devuelve false por diseño
  // (fail-closed), así que el enlace no aparece.
  const isAdmin = await isAdminRequest(null);

  return (
    <header className="border-b border-border">
      <div className="mx-auto max-w-5xl px-6 py-5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <ScanSearch className="h-5 w-5" />
          <span className="font-display text-lg font-medium tracking-tight">
            Plagio Checker
          </span>
        </Link>
        <nav className="flex items-center gap-1 flex-wrap justify-end">
          <Link href="/acerca-de">
            <Button variant="ghost" size="sm">
              Acerca de
            </Button>
          </Link>
          {isAdmin && (
            <Link href="/panel">
              <Button variant="ghost" size="sm">
                <ShieldCheck className="h-3.5 w-3.5" />
                Panel
              </Button>
            </Link>
          )}
          <AuthControls clerkConfigured={isClerkConfigured} />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
