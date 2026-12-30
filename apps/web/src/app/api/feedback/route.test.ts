import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { POST } from "./route";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function post(headers: Record<string, string>) {
  // A plain object, because Request does not let callers set content-length.
  return POST({
    headers: new Headers(headers),
    arrayBuffer: async () => new TextEncoder().encode("form").buffer,
  } as unknown as Request);
}

const FORM = "multipart/form-data; boundary=x";

test("relays the form with its boundary and sender address, and returns the API's status", async () => {
  const response = await post({
    "content-type": FORM,
    "content-length": "4",
    "x-forwarded-for": "203.0.113.7",
  });

  expect(response.status).toBe(202);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toMatch(/\/public\/feedback$/);
  expect(init.headers["content-type"]).toBe(FORM);
  expect(init.headers["x-forwarded-for"]).toBe("203.0.113.7");
  expect(new TextDecoder().decode(init.body)).toBe("form");
});

test.each([
  [415, { "content-type": "application/json", "content-length": "4" }],
  [411, { "content-type": FORM }],
  [413, { "content-type": FORM, "content-length": "6000000" }],
])("answers %i without calling the API", async (status, headers) => {
  expect((await post(headers as Record<string, string>)).status).toBe(status);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("answers 502 when the API cannot be reached", async () => {
  fetchMock.mockRejectedValue(new TypeError("failed"));

  const response = await post({ "content-type": FORM, "content-length": "4" });
  expect(response.status).toBe(502);
});
