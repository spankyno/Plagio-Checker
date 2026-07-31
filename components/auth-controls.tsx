"use client";

import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function AuthControls({ clerkConfigured }: { clerkConfigured: boolean }) {
  if (!clerkConfigured) return null;
  return <AuthControlsInner />;
}

function AuthControlsInner() {
  const { isLoaded, isSignedIn, user } = useUser();

  if (!isLoaded) {
    return <Loader2 className="h-4 w-4 animate-spin text-muted" />;
  }

  if (isSignedIn) {
    const isPro = (user.publicMetadata as { plan?: string } | null)?.plan === "pro";
    return (
      <div className="flex items-center gap-2">
        <Badge variant={isPro ? "ia" : "default"}>{isPro ? "Pro" : "Registrado"}</Badge>
        <UserButton />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <SignInButton mode="modal">
        <Button variant="ghost" size="sm">
          Entrar
        </Button>
      </SignInButton>
      <SignUpButton mode="modal">
        <Button variant="outline" size="sm">
          Crear cuenta
        </Button>
      </SignUpButton>
    </div>
  );
}
