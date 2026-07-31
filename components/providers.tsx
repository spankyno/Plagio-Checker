"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { esES } from "@clerk/localizations";

export function Providers({
  clerkConfigured,
  children,
}: {
  clerkConfigured: boolean;
  children: React.ReactNode;
}) {
  if (!clerkConfigured) {
    return <>{children}</>;
  }

  return <ClerkProvider localization={esES}>{children}</ClerkProvider>;
}
