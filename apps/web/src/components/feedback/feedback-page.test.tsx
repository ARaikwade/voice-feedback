import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { BranchLookup } from "@/lib/api";

import { FeedbackPage } from "./feedback-page";
import { MESSAGES } from "./messages";

const en = MESSAGES.en;
const REVIEW_URL = "https://g.page/r/demo/review";
const FOUND: BranchLookup = {
  status: "found",
  branch: {
    organization_name: "Demo Salon",
    branch_name: "Baner",
    google_review_url: REVIEW_URL,
  },
};

const getUserMedia = vi.fn();
const stopTrack = vi.fn();
let supported: string[];
let responseStatus: number;
let sentForms: FormData[];

class FakeRecorder {
  static isTypeSupported = (type: string) => supported.includes(type);
  state = "inactive";
  mimeType: string;
  ondataavailable?: (event: { data: Blob }) => void;
  onstop?: () => void;
  constructor(_stream: unknown, options: { mimeType: string }) {
    this.mimeType = options.mimeType;
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["sound"]) });
    this.onstop?.();
  }
}

class FakeRequest {
  upload: { onprogress?: (event: object) => void } = {};
  status = 0;
  onload?: () => void;
  open() {}
  send(form: FormData) {
    sentForms.push(form);
    this.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 });
    setTimeout(() => {
      this.status = responseStatus;
      this.onload?.();
    }, 100);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  supported = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  responseStatus = 201;
  sentForms = [];
  stopTrack.mockReset();
  getUserMedia.mockReset().mockImplementation(async () => ({
    active: true,
    getTracks: () => [{ stop: stopTrack }],
  }));
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("XMLHttpRequest", FakeRequest);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  // jsdom claims to be Apple.
  vi.spyOn(navigator, "vendor", "get").mockReturnValue("Google Inc.");
  HTMLElement.prototype.setPointerCapture = vi.fn();
  URL.createObjectURL = () => "blob:clip";
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function open(lookup: BranchLookup = FOUND) {
  render(<FeedbackPage code="abc" lookup={lookup} initialLanguage="en" />);
}
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const mic = () => screen.queryByRole("button", { name: /^hold/i });
const recordings = () => screen.queryAllByLabelText(en.yourRecording);
const shows = (text: string) => screen.queryByText(text) !== null;

async function hold(ms: number) {
  fireEvent.pointerDown(mic()!, { button: 0 });
  await wait(ms);
  fireEvent.pointerUp(mic()!);
  await wait(0);
}
async function send() {
  fireEvent.click(screen.getByRole("button", { name: en.send }));
  await wait(0);
}

test.each([1, 2, 3, 4, 5])(
  "a rating of %i leads to the same Google review link",
  async (rating) => {
    open();
    fireEvent.click(screen.getByLabelText(en.ratings[rating - 1]));
    await send();
    expect(shows(`${en.sending} 50%`)).toBe(true);
    await wait(100);

    expect(shows(en.thanks)).toBe(true);
    const link = screen.getByRole("link", { name: en.googleButton });
    expect(link.getAttribute("href")).toBe(REVIEW_URL);
    expect(sentForms[0].get("rating")).toBe(String(rating));
  },
);

test("sends a held recording as WebM with its length", async () => {
  open();
  await hold(4000);
  expect(recordings()).toHaveLength(1);
  expect(stopTrack).toHaveBeenCalled();

  fireEvent.click(screen.getByLabelText(en.ratings[3]));
  await send();

  const form = sentForms[0];
  const audio = form.get("audio") as File;
  expect([audio.name, audio.type]).toEqual(["feedback.webm", "audio/webm"]);
  expect(form.get("duration_s")).toBe("4.0");
  expect(form.get("code")).toBe("abc");
  expect(form.get("ui_language")).toBe("en");
  expect(form.get("consent_version")).toBeTruthy();
  expect(form.has("text")).toBe(false);
});

test("records MP4 on Safari, even where it also supports WebM", async () => {
  vi.spyOn(navigator, "vendor", "get").mockReturnValue("Apple Computer, Inc.");
  open();
  await hold(2000);
  fireEvent.click(screen.getByLabelText(en.ratings[3]));
  await send();

  const audio = sentForms[0].get("audio") as File;
  expect([audio.name, audio.type]).toEqual(["feedback.mp4", "audio/mp4"]);
});

test("counts down and stops by itself at 25 seconds", async () => {
  open();
  fireEvent.pointerDown(mic()!, { button: 0 });
  await wait(10_050);
  expect(shows("15")).toBe(true);
  expect(recordings()).toHaveLength(0);
  await wait(15_050);
  expect(recordings()).toHaveLength(1);

  fireEvent.click(screen.getByLabelText(en.ratings[0]));
  await send();
  expect(sentForms[0].get("duration_s")).toBe("25.0");
});

test("allows one re-record, not counting a tap", async () => {
  open();
  await hold(300);
  expect(shows(en.tooShort)).toBe(true);
  await hold(2000);
  await hold(300);
  expect(recordings()).toHaveLength(1);
  await hold(3000);

  expect(recordings()).toHaveLength(1);
  expect(mic()).toBeNull();
});

test("asks for a new hold after the permission prompt", async () => {
  getUserMedia.mockImplementationOnce(async () => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return { active: true, getTracks: () => [{ stop: stopTrack }] };
  });
  open();
  // No release is reported, as on some phones.
  fireEvent.pointerDown(mic()!, { button: 0 });
  await wait(3000);
  expect(shows(en.ready)).toBe(true);

  await hold(2000);
  expect(recordings()).toHaveLength(1);
  expect(getUserMedia).toHaveBeenCalledTimes(1);
});

test("turns the microphone off if no hold follows the prompt", async () => {
  getUserMedia.mockImplementationOnce(async () => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return { active: true, getTracks: () => [{ stop: stopTrack }] };
  });
  open();
  await hold(100);
  await wait(3000);
  expect(stopTrack).not.toHaveBeenCalled();
  await wait(30_000);
  expect(stopTrack).toHaveBeenCalled();
  expect(shows(en.hold)).toBe(true);
});

test.each([
  ["NotAllowedError", en.blocked],
  ["NotFoundError", en.unavailable],
])("explains %s", async (name, message) => {
  getUserMedia.mockRejectedValue(new DOMException("", name));
  open();
  await hold(100);
  expect(shows(message)).toBe(true);
});

test("explains a browser with no recording support", async () => {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: undefined,
  });
  open();
  await hold(100);
  expect(shows(en.unavailable)).toBe(true);
});

test("sends typed text without the recording", async () => {
  open();
  await hold(2000);
  fireEvent.click(screen.getByRole("button", { name: en.typeInstead }));
  fireEvent.change(screen.getByLabelText(en.textLabel), {
    target: { value: "  Great haircut " },
  });
  fireEvent.click(screen.getByLabelText(en.ratings[4]));
  await send();

  expect(sentForms[0].get("text")).toBe("Great haircut");
  expect(sentForms[0].has("audio")).toBe(false);
});

test("needs a rating before sending", async () => {
  open();
  await send();
  expect(shows(en.chooseRating)).toBe(true);
  expect(sentForms).toHaveLength(0);
});

test("keeps the recording when sending fails, so it can be retried", async () => {
  open();
  await hold(2000);
  fireEvent.click(screen.getByLabelText(en.ratings[2]));
  responseStatus = 502;
  await send();
  await wait(100);
  expect(shows(en.sendFailed)).toBe(true);

  responseStatus = 201;
  await send();
  await wait(100);
  expect(shows(en.thanks)).toBe(true);
  expect(sentForms[1].has("audio")).toBe(true);
});

test("switches language and remembers it", () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
  expect(shows(MESSAGES.ta.title)).toBe(true);
  expect(document.cookie).toContain("feedback_lang=ta");
});

test("says so when the QR code is unknown or the API is down", () => {
  open({ status: "not_found" });
  expect(shows(en.notFound)).toBe(true);
  cleanup();
  open({ status: "unavailable" });
  expect(screen.getByRole("button", { name: en.retry })).toBeTruthy();
});
