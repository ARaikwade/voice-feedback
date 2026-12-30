import type { ReactNode } from "react";

export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 md:py-24">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      <div className="mt-6 flex flex-col gap-4 text-lg text-muted-foreground">
        {children}
      </div>
    </div>
  );
}
