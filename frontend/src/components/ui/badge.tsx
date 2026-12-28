import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badge = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-white/10 bg-white/6 text-slate-200",
        brand: "border-brand/30 bg-brand/10 text-brand-soft",
        approve: "border-approve/30 bg-approve/10 text-approve",
        stepup: "border-stepup/30 bg-stepup/10 text-stepup",
        decline: "border-decline/30 bg-decline/10 text-decline",
        muted: "border-white/5 bg-transparent text-slate-500",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badge({ variant }), className)} {...props} />;
}
