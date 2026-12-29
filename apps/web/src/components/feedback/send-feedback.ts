import type { Language } from "@/lib/languages";

import type { Clip } from "./use-recorder";

/** Change this whenever the consent line or the privacy page changes meaning. */
export const CONSENT_VERSION = "v1";

export type Submission = {
  code: string;
  rating: number;
  language: Language;
  clip: Clip | null;
  text: string;
};

/** The form for POST /public/feedback. A rating alone is a valid submission. */
export function feedbackForm(submission: Submission): FormData {
  const { code, rating, language, clip, text } = submission;
  const form = new FormData();
  form.set("code", code);
  form.set("rating", String(rating));
  form.set("ui_language", language);
  form.set("consent_version", CONSENT_VERSION);
  if (clip) {
    const extension = clip.blob.type === "audio/mp4" ? "mp4" : "webm";
    form.set("audio", clip.blob, `feedback.${extension}`);
    form.set("duration_s", clip.seconds.toFixed(1));
  }
  if (text) form.set("text", text);
  return form;
}

/** Uses XMLHttpRequest because fetch cannot report upload progress. */
export function sendFeedback(
  submission: Submission,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/feedback");
    request.timeout = 60_000;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error(`status ${request.status}`));
    };
    request.onerror = () => reject(new Error("network error"));
    request.ontimeout = () => reject(new Error("timed out"));
    request.send(feedbackForm(submission));
  });
}
