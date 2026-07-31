import { HomeClient } from "@/components/home-client";
import { isClerkConfigured } from "@/lib/clerk-config";

export default function HomePage() {
  return <HomeClient clerkConfigured={isClerkConfigured} />;
}
