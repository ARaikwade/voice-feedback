import { afterEach, expect, test, vi } from "vitest";

import { getQrBranch, isApiUp } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

const BRANCH = {
  organization_name: "Demo Salon",
  branch_name: "Baner",
  google_review_url: "https://g.page/r/demo/review",
};

function stubBranch(body: object, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

test("finds a QR code's branch", async () => {
  const fetchMock = stubBranch(BRANCH);

  expect(await getQrBranch("a/b")).toEqual({ status: "found", branch: BRANCH });
  expect(fetchMock.mock.calls[0][0]).toMatch(/\/public\/qr\/a%2Fb$/);
});

test("drops a review link that is not a web address", async () => {
  stubBranch({ ...BRANCH, google_review_url: "javascript:alert(1)" });

  expect(await getQrBranch("a")).toMatchObject({
    branch: { google_review_url: null },
  });
});

test("tells an unknown QR code from an API failure", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  stubBranch({}, 404);
  expect(await getQrBranch("a")).toEqual({ status: "not_found" });
  stubBranch({}, 500);
  expect(await getQrBranch("a")).toEqual({ status: "unavailable" });
});
