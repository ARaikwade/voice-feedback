import { afterEach, expect, test, vi } from "vitest";

import { isApiUp } from "./api";

afterEach(() => vi.unstubAllGlobals());

test("is up when the health check succeeds", async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", fetchMock);

  expect(await isApiUp()).toBe(true);
  expect(fetchMock.mock.calls[0][0]).toMatch(/\/health$/);
});

test("is down when the API returns an error", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
  );

  expect(await isApiUp()).toBe(false);
});

test("is down when the API cannot be reached", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("failed")));

  expect(await isApiUp()).toBe(false);
});
