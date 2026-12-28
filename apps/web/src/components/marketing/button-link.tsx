import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import Link from "next/link";
import type { ComponentProps } from "react";

import { buttonVariants } from "@/components/ui/button";

/** A link that looks like a button, tall enough to tap comfortably. */
export function ButtonLink({
  className,
  variant,
  ...props
}: ComponentProps<typeof Link> &
  Pick<VariantProps<typeof buttonVariants>, "variant">) {
  return (
    <Link
      className={cn(
        buttonVariants({ variant }),
        "h-12 px-6 text-base",
        className,
      )}
      {...props}
    />
  );
}
