import "server-only";

import {
  type DemoRequestField,
  type DemoRequestValues,
  isDemoRequestField,
} from "@/lib/demo-request";

const API_URL = process.env.API_URL ?? "http://localhost:8000";
const TIMEOUT_MS = 3000;
const SUBMIT_TIMEOUT_MS = 10_000;

/** True if the API answers its health check. Never throws. */
export async function isApiUp(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export type DemoRequestResult =
  | { status: "saved" }
  | { status: "invalid"; fields: DemoRequestField[] }
  | { status: "failed" };

/** Sends a demo request to the API, which validates it. Never throws. */
export async function createDemoRequest(
  values: DemoRequestValues,
): Promise<DemoRequestResult> {
  try {
    const response = await fetch(`${API_URL}/demo-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, message: values.message || null }),
      cache: "no-store",
      signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
    });
    if (response.ok) return { status: "saved" };
    if (response.status === 422) {
      const body: { detail: { loc: unknown[] }[] } = await response.json();
      const fields = body.detail
        .map((error) => error.loc[1])
        .filter(isDemoRequestField);
      if (fields.length > 0) return { status: "invalid", fields };
    }
    console.error(`Demo request failed: API returned ${response.status}`);
  } catch (error) {
    console.error("Demo request failed:", error);
  }
  return { status: "failed" };
}
