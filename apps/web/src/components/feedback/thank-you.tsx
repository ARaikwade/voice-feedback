import { useEffect, useRef } from "react";

import type { MESSAGES } from "./messages";

/**
 * Takes no rating on purpose: every customer gets the same Google review link.
 * Google does not allow asking only happy customers for a review.
 */
export function ThankYou({
  messages,
  googleReviewUrl,
}: {
  messages: (typeof MESSAGES)["en"];
  googleReviewUrl: string | null;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The form just disappeared, so move screen readers and the view to its replacement.
  useEffect(() => heading.current?.focus(), []);

  return (
    <section className="flex flex-col items-center gap-3 py-8">
      <h1
        ref={heading}
        tabIndex={-1}
        className="text-3xl font-semibold outline-none"
      >
        {messages.thanks}
      </h1>
      <p>{messages.sent}</p>
      {googleReviewUrl && (
        <>
          <p className="mt-6">{messages.googlePrompt}</p>
          <a
            href={googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="grid min-h-14 w-full place-items-center rounded-xl bg-primary px-6 text-lg font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            {messages.googleButton}
          </a>
        </>
      )}
    </section>
  );
}
