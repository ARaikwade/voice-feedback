import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { ApiStatus } from "@/components/api-status";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isApiUp } from "@/lib/api";

export const metadata: Metadata = {
  title: "Status",
  robots: { index: false },
};

async function LiveApiStatus() {
  await connection(); // check on every request, never at build time
  return <ApiStatus up={await isApiUp()} />;
}

export default function StatusPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1>Voice Feedback</h1>
          </CardTitle>
          <CardDescription>
            Voice feedback from customers of salons, clinics and restaurants in
            India.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={
              <p className="text-sm text-muted-foreground">Checking API…</p>
            }
          >
            <LiveApiStatus />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
