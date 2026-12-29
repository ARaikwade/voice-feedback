import { postFeedback } from "@/lib/api";

// A 25-second recording is well under 1 MB.
const MAX_BYTES = 5 * 1024 * 1024;

/** Relays the customer's form to the API, which browsers cannot reach. */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data")) {
    return new Response(null, { status: 415 });
  }
  const length = request.headers.get("content-length");
  if (length === null) return new Response(null, { status: 411 });
  if (Number(length) > MAX_BYTES) return new Response(null, { status: 413 });

  const status = await postFeedback(
    await request.arrayBuffer(),
    contentType,
    // Set by Next.js or the proxy in front of it. The API limits requests per address.
    request.headers.get("x-forwarded-for"),
  );
  return new Response(null, { status });
}
