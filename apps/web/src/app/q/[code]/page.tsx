import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";

import { FeedbackPage } from "@/components/feedback/feedback-page";
import { getQrBranch } from "@/lib/api";
import { LANGUAGE_COOKIE, pickLanguage } from "@/lib/languages";

export const metadata: Metadata = {
  title: "Share your feedback",
  robots: { index: false },
};

async function Feedback({ params }: Pick<PageProps<"/q/[code]">, "params">) {
  await connection(); // keeps prerendering from starting, then cancelling, the API call
  const { code } = await params;
  const [lookup, cookieStore, headerStore] = await Promise.all([
    getQrBranch(code),
    cookies(),
    headers(),
  ]);
  return (
    <FeedbackPage
      code={code}
      lookup={lookup}
      initialLanguage={pickLanguage(
        cookieStore.get(LANGUAGE_COOKIE)?.value,
        headerStore.get("accept-language"),
      )}
    />
  );
}

export default function Page({ params }: PageProps<"/q/[code]">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-5">
      <Suspense
        fallback={
          <div
            aria-hidden
            className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none"
          >
            <div className="h-11 rounded-full bg-muted" />
            <div className="mx-auto h-14 w-2/3 rounded-lg bg-muted" />
            <div className="h-16 rounded-xl bg-muted" />
            <div className="mx-auto size-36 rounded-full bg-muted" />
          </div>
        }
      >
        <Feedback params={params} />
      </Suspense>
    </main>
  );
}
