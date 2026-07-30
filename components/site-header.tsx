import Link from "next/link";
import { ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthControls } from "@/components/auth-controls";
import { isClerkConfigured } from "@/lib/clerk-config";

export function SiteHeader() {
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
          <Link href="/como-funciona">
            <Button variant="ghost" size="sm">
              Cómo funciona
            </Button>
          </Link>
          <Link href="/acerca-de">
            <Button variant="ghost" size="sm">
              Acerca de
            </Button>
          </Link>
          <AuthControls clerkConfigured={isClerkConfigured} />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
