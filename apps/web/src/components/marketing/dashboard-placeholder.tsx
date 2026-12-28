const bars = [
  30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 75, 40, 65, 90, 55, 30, 60, 85, 45,
  70, 35, 50, 25, 40,
];

/**
 * Stands in for a screenshot of the dashboard. To replace it, put the image in
 * src/assets, import it in hero.tsx and render it there with next/image, with
 * `preload` set and a short alt text.
 */
export function DashboardPlaceholder() {
  return (
    <figure>
      <div
        aria-hidden
        className="aspect-4/3 overflow-hidden rounded-2xl bg-primary p-4 sm:p-6"
      >
        <div className="flex h-full flex-col gap-3 rounded-xl bg-background p-4 sm:gap-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded-full bg-foreground/20" />
            <div className="size-6 rounded-full bg-foreground/10" />
          </div>
          <div className="flex min-h-0 flex-1 items-center gap-[2.2%] rounded-lg bg-muted px-4 py-3">
            {bars.map((height, index) => (
              <div
                key={index}
                className={`flex-1 rounded-full ${index < 14 ? "bg-marigold" : "bg-foreground/15"}`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          {["w-3/5", "w-2/5", "w-1/2"].map((width) => (
            <div
              key={width}
              className="flex items-center gap-3 border-t pt-3 last:hidden sm:pt-4 sm:last:flex"
            >
              <div className="size-5 shrink-0 rounded-full bg-primary/20 sm:size-7" />
              <div className={`h-2.5 rounded-full bg-foreground/15 ${width}`} />
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        Dashboard screenshot coming soon
      </figcaption>
    </figure>
  );
}
