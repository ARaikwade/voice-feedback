export function LegalPage({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 md:py-24">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-6 text-lg text-muted-foreground">{text}</p>
    </div>
  );
}
