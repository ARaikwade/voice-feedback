export function ApiStatus({ up }: { up: boolean }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className={`size-2 rounded-full ${up ? "bg-green-600" : "bg-destructive"}`}
      />
      {up ? "API is running" : "API is not reachable"}
    </p>
  );
}
