import "server-only";

const API_URL = process.env.API_URL ?? "http://localhost:8000";
const TIMEOUT_MS = 3000;
const UPLOAD_TIMEOUT_MS = 30_000;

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

export type Branch = {
  organization_name: string;
  branch_name: string;
  google_review_url: string | null;
};

export type BranchLookup =
  | { status: "found"; branch: Branch }
  | { status: "not_found" }
  | { status: "unavailable" };

/** The branch a QR code belongs to. Never throws. */
export async function getQrBranch(code: string): Promise<BranchLookup> {
  try {
    const response = await fetch(
      `${API_URL}/public/qr/${encodeURIComponent(code)}`,
      { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (response.status === 404) return { status: "not_found" };
    if (!response.ok) throw new Error(`status ${response.status}`);
    const { organization_name, branch_name, google_review_url } =
      (await response.json()) as Branch;
    return {
      status: "found",
      branch: {
        organization_name,
        branch_name,
        // Owners type this in, so never link to anything but a web page.
        google_review_url: /^https?:\/\//i.test(google_review_url ?? "")
          ? google_review_url
          : null,
      },
    };
  } catch (error) {
    console.error("Could not load the QR code's branch:", error);
    return { status: "unavailable" };
  }
}

/** Passes a multipart feedback form on to the API and returns its status code. */
export async function postFeedback(
  body: ArrayBuffer,
  contentType: string,
  forwardedFor: string | null,
): Promise<number> {
  try {
    const response = await fetch(`${API_URL}/public/feedback`, {
      method: "POST",
      headers: {
        "content-type": contentType,
        ...(forwardedFor && { "x-forwarded-for": forwardedFor }),
      },
      body,
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`The API refused feedback: status ${response.status}`);
    }
    return response.status;
  } catch (error) {
    console.error("Could not send feedback to the API:", error);
    return 502;
  }
}
