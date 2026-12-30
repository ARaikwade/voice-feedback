import { cn } from "cn";
import type { ReactNode } from "react";

export function Section({
  id,
  title,
  intro,
  className,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("px-5 py-16 sm:px-8 md:py-24", className)}
    >
      <div className="mx-auto max-w-6xl">
        <h2
          id={`${id}-title`}
          className="max-w-2xl text-3xl font-semibold tracking-tight text-balance md:text-4xl"
        >
          {title}
        </h2>
        {intro && (
          <p className="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">
            {intro}
          </p>
        )}
        <div className="mt-10 md:mt-14">{children}</div>
      </div>
    </section>
  );
}
