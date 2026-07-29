import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium font-mono-data",
  {
    variants: {
      variant: {
        default: "border-border-strong bg-background text-foreground",
        original: "border-transparent bg-accent-original-bg text-accent-original",
        plagio: "border-transparent bg-accent-plagio-bg text-accent-plagio",
        parcial: "border-transparent bg-accent-partial-bg text-accent-partial",
        ia: "border-transparent bg-accent-ai-bg text-accent-ai",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
