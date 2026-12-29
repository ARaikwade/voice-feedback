import { useEffect, useState, type FormEvent } from "react";

import type { Language } from "@/lib/languages";

import type { MESSAGES } from "./messages";
import { MicButton } from "./mic-button";
import { sendFeedback } from "./send-feedback";
import { useRecorder, type Clip } from "./use-recorder";

const FACES = ["😞", "🙁", "😐", "🙂", "😍"];
const MAX_TAKES = 2;

export function FeedbackForm({
  code,
  language,
  messages,
  onSent,
}: {
  code: string;
  language: Language;
  messages: (typeof MESSAGES)["en"];
  onSent: () => void;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [recording, setRecording] = useState<(Clip & { url: string }) | null>(
    null,
  );
  const [takes, setTakes] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<"chooseRating" | "sendFailed" | null>(
    null,
  );

  const recorder = useRecorder((clip) => {
    setRecording({ ...clip, url: URL.createObjectURL(clip.blob) });
    setTakes((count) => count + 1);
  });

  const url = recording?.url;
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);

  const sending = progress !== null;
  const micBusy =
    recorder.status === "starting" || recorder.status === "recording";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || micBusy) return;
    if (rating === null) return setError("chooseRating");
    setError(null);
    setProgress(0);
    try {
      await sendFeedback(
        {
          code,
          rating,
          language,
          clip: typing ? null : recording,
          text: typing ? text.trim() : "",
        },
        setProgress,
      );
      onSent();
    } catch {
      setError("sendFailed");
      setProgress(null);
    }
  }

  const micMessage =
    recorder.status !== "idle"
      ? messages[recorder.status]
      : recorder.problem
        ? messages[recorder.problem]
        : takes > 0
          ? messages.holdAgain
          : messages.hold;

  return (
    <form onSubmit={submit}>
      <fieldset disabled={sending} className="flex min-w-0 flex-col gap-6">
        <fieldset className="min-w-0">
          <legend className="mb-3 w-full text-2xl font-semibold">
            <h1>{messages.title}</h1>
          </legend>
          <div className="grid grid-cols-5 gap-2">
            {FACES.map((face, index) => (
              <label
                key={face}
                className="grid h-16 cursor-pointer place-items-center rounded-xl border-2 bg-muted text-4xl has-checked:border-primary has-checked:bg-background has-focus-visible:ring-3 has-focus-visible:ring-ring"
              >
                <input
                  type="radio"
                  name="rating"
                  value={index + 1}
                  checked={rating === index + 1}
                  onChange={() => {
                    setRating(index + 1);
                    setError(null);
                  }}
                  aria-label={messages.ratings[index]}
                  className="sr-only"
                />
                <span aria-hidden>{face}</span>
              </label>
            ))}
          </div>
          <p aria-hidden className="mt-2 min-h-6 font-medium">
            {rating !== null && messages.ratings[rating - 1]}
          </p>
        </fieldset>

        {typing ? (
          <label className="flex flex-col gap-2 text-left font-medium">
            {messages.textLabel}
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={5}
              maxLength={1000}
              className="rounded-xl border-2 p-3 text-base font-normal outline-none focus-visible:border-ring"
            />
          </label>
        ) : (
          <div className="flex flex-col items-center gap-3">
            {takes < MAX_TAKES && (
              <>
                <MicButton
                  label={takes > 0 ? messages.holdAgain : messages.hold}
                  status={recorder.status}
                  secondsLeft={recorder.secondsLeft}
                  onPress={recorder.press}
                  onRelease={recorder.release}
                />
                <p role="status" className="min-h-12">
                  {micMessage}
                </p>
              </>
            )}
            {/* Below the button, so that hiding it does not move the button mid-hold. */}
            {recording && !micBusy && (
              <audio
                controls
                src={recording.url}
                aria-label={messages.yourRecording}
                className="w-full"
              />
            )}
          </div>
        )}

        <button
          type="button"
          disabled={micBusy}
          onClick={() => setTyping(!typing)}
          className="min-h-11 self-center rounded-lg px-4 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
        >
          {typing ? messages.speakInstead : messages.typeInstead}
        </button>

        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            {messages.consent}{" "}
            <a
              href="/privacy"
              target="_blank"
              className="whitespace-nowrap text-foreground underline underline-offset-2"
            >
              {messages.privacy}
            </a>
          </p>
          {error && (
            <p role="alert" className="font-medium text-destructive">
              {messages[error]}
            </p>
          )}
          <button
            type="submit"
            disabled={micBusy}
            className="min-h-14 rounded-xl bg-primary px-6 text-lg font-medium text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
          >
            {sending ? `${messages.sending} ${progress}%` : messages.send}
          </button>
          {sending && (
            <progress
              aria-label={messages.sending}
              max={100}
              value={progress}
              className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
            />
          )}
        </div>
      </fieldset>
    </form>
  );
}
