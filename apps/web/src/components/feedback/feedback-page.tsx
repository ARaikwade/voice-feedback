"use client";

import { useState } from "react";

import type { BranchLookup } from "@/lib/api";
import { LANGUAGE_COOKIE, LANGUAGES, type Language } from "@/lib/languages";

import { FeedbackForm } from "./feedback-form";
import { MESSAGES } from "./messages";
import { ThankYou } from "./thank-you";

// This page has a 150 KB JavaScript budget, nearly all of it taken by React and
// Next.js. Use plain elements here, not components/ui, which pull in Base UI.

function rememberLanguage(language: Language) {
  document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=31536000; samesite=lax`;
}

export function FeedbackPage({
  code,
  lookup,
  initialLanguage,
}: {
  code: string;
  lookup: BranchLookup;
  initialLanguage: Language;
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const [sent, setSent] = useState(false);
  const messages = MESSAGES[language];

  return (
    <div lang={language} className="flex flex-col gap-6 text-center">
      <div
        role="group"
        aria-label={messages.language}
        className="flex flex-wrap justify-center gap-1"
      >
        {(Object.keys(LANGUAGES) as Language[]).map((option) => (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={option === language}
            onClick={() => {
              setLanguage(option);
              rememberLanguage(option);
            }}
            className="min-h-11 rounded-full px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {LANGUAGES[option]}
          </button>
        ))}
      </div>

      {lookup.status === "found" ? (
        <>
          <header>
            <p className="text-lg font-semibold">
              {lookup.branch.organization_name}
            </p>
            <p className="text-sm text-muted-foreground">
              {lookup.branch.branch_name}
            </p>
          </header>
          {sent ? (
            <ThankYou
              messages={messages}
              googleReviewUrl={lookup.branch.google_review_url}
            />
          ) : (
            <FeedbackForm
              code={code}
              language={language}
              messages={messages}
              onSent={() => setSent(true)}
            />
          )}
        </>
      ) : (
        <div role="alert" className="flex flex-col items-center gap-4 py-12">
          <p>
            {lookup.status === "not_found"
              ? messages.notFound
              : messages.loadFailed}
          </p>
          {lookup.status === "unavailable" && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-12 rounded-xl bg-primary px-6 font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              {messages.retry}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
