import { afterEach, expect, test, vi } from "vitest";

import { emptyDemoForm } from "@/lib/demo-request";

import { submitDemoRequest } from "./actions";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function formData(extra: Record<string, string> = {}) {
  const data = new FormData();
  const fields = {
    name: " Asha Rao ",
    business_name: "Asha Salon",
    business_type: "salon",
    phone: "9876543210",
    message: "",
    ...extra,
  };
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

function stubFetch(response: Response | Error) {
  const mock = vi.fn(async (url: string, init: RequestInit) => {
    void url;
    void init;
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

test("posts the request to the API", async () => {
  const fetchMock = stubFetch(new Response("{}", { status: 201 }));

  const state = await submitDemoRequest(emptyDemoForm, formData());

  expect(state.status).toBe("saved");
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toMatch(/\/demo-requests$/);
  expect(JSON.parse(init.body as string)).toEqual({
    name: "Asha Rao",
    business_name: "Asha Salon",
    business_type: "salon",
    phone: "9876543210",
    message: null,
  });
});

test("reports the fields that the API rejects", async () => {
  stubFetch(
    Response.json({ detail: [{ loc: ["body", "phone"] }] }, { status: 422 }),
  );

  const state = await submitDemoRequest(
    emptyDemoForm,
    formData({ phone: "12" }),
  );

  expect(state).toMatchObject({
    status: "invalid",
    invalidFields: ["phone"],
    values: { phone: "12" },
  });
});

test.each([
  new Response(null, { status: 500 }),
  Response.json({ detail: "odd" }, { status: 422 }),
  new TypeError("unreachable"),
])("fails politely when the API does not save it", async (response) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  stubFetch(response);

  const state = await submitDemoRequest(emptyDemoForm, formData());

  expect(state.status).toBe("failed");
  expect(state.values.name).toBe("Asha Rao");
});

test("does not send requests from bots", async () => {
  const fetchMock = stubFetch(new Response("{}", { status: 201 }));

  const state = await submitDemoRequest(
    emptyDemoForm,
    formData({ website: "https://spam.example" }),
  );

  expect(state.status).toBe("saved");
  expect(fetchMock).not.toHaveBeenCalled();
});
