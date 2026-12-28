import "server-only";

const API_URL = process.env.API_URL ?? "http://localhost:8000";
const TIMEOUT_MS = 3000;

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
