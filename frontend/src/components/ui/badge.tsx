import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  {
    variants: {
      variant: {
        default: "border-transparent bg-secondary text-foreground",
        secondary: "border-transparent bg-muted text-muted-foreground",
        destructive: "border-transparent bg-heat-high/12 text-heat-high",
        outline: "text-muted-foreground",
        // Heat scale, shared by every risk and severity label
        low: "border-transparent bg-heat-low/12 text-heat-low",
        medium: "border-transparent bg-heat-medium/12 text-heat-medium",
        high: "border-transparent bg-heat-high/12 text-heat-high",
        critical: "border-transparent bg-heat-critical/14 text-heat-critical",
        success: "border-transparent bg-success/12 text-success",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
