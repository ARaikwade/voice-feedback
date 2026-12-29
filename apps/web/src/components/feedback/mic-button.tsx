import type { KeyboardEvent } from "react";

import { MAX_SECONDS, type RecorderStatus } from "./use-recorder";

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function MicButton({
  label,
  status,
  secondsLeft,
  onPress,
  onRelease,
}: {
  label: string;
  status: RecorderStatus;
  secondsLeft: number;
  onPress: () => void;
  onRelease: () => void;
}) {
  const recording = status === "recording";

  function onKey(event: KeyboardEvent, action: () => void) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) action();
  }

  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        // Keeps the hold going if the finger slides off the button.
        event.currentTarget.setPointerCapture(event.pointerId);
        onPress();
      }}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onKeyDown={(event) => onKey(event, onPress)}
      onKeyUp={(event) => onKey(event, onRelease)}
      onBlur={onRelease}
      onContextMenu={(event) => event.preventDefault()}
      className={`relative grid size-36 touch-none place-items-center rounded-full outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-50 ${
        status === "ready" ? "animate-pulse motion-reduce:animate-none" : ""
      }`}
    >
      <svg
        aria-hidden
        viewBox="0 0 144 144"
        className="absolute inset-0 -rotate-90"
        fill="none"
        strokeWidth="8"
      >
        <circle cx="72" cy="72" r={RADIUS} className="stroke-muted" />
        {recording && (
          <circle
            cx="72"
            cy="72"
            r={RADIUS}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            className="animate-countdown stroke-destructive"
            style={{ animationDuration: `${MAX_SECONDS}s` }}
          />
        )}
      </svg>
      <span
        className={`grid size-28 place-items-center rounded-full text-primary-foreground ${
          recording ? "bg-destructive" : "bg-primary"
        }`}
      >
        {recording ? (
          <span aria-hidden className="text-4xl font-semibold tabular-nums">
            {secondsLeft}
          </span>
        ) : (
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect x="9" y="2" width="6" height="13" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
          </svg>
        )}
      </span>
    </button>
  );
}
