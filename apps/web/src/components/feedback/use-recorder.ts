import { useEffect, useRef, useState } from "react";

export const MAX_SECONDS = 25;
const MIN_SECONDS = 1;
/** Starting the microphone takes longer than this only if the browser asked for permission. */
const PROMPT_MS = 1500;
/** How long the microphone stays on, waiting for the next hold, after that prompt. */
const READY_MS = 30_000;

export type Clip = { blob: Blob; seconds: number };
export type RecorderStatus = "idle" | "starting" | "ready" | "recording";
export type RecorderProblem = "tooShort" | "blocked" | "unavailable";

/** MP4 on Apple browsers, WebM elsewhere. Each now claims to support some of the other's. */
export function recordingType(): string | undefined {
  const webm = ["audio/webm;codecs=opus", "audio/webm"];
  const types = navigator.vendor.startsWith("Apple")
    ? ["audio/mp4", ...webm]
    : [...webm, "audio/mp4"];
  return types.find((type) => MediaRecorder.isTypeSupported(type));
}

/** Records while held: call `press` when the button goes down and `release` when it comes up. */
export function useRecorder(onClip: (clip: Clip) => void) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [problem, setProblem] = useState<RecorderProblem | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);

  const held = useRef(false);
  const starting = useRef(false);
  const unmounted = useRef(false);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  function turnOffMicrophone() {
    clearInterval(timer.current);
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }

  function fail(reason: RecorderProblem) {
    turnOffMicrophone();
    recorder.current = null;
    setStatus("idle");
    setProblem(reason);
  }

  function record(source: MediaStream) {
    clearInterval(timer.current);
    const active = new MediaRecorder(source, {
      mimeType: recordingType(),
      audioBitsPerSecond: 64_000, // about 200 KB for a full clip
    });
    const chunks: Blob[] = [];
    let startedAt = 0;
    const elapsed = () => (performance.now() - startedAt) / 1000;

    active.ondataavailable = (event) => chunks.push(event.data);
    // Runs on release, at the time limit, and if a phone call takes the microphone.
    active.onstop = () => {
      const seconds = Math.min(elapsed(), MAX_SECONDS);
      const type = (active.mimeType || chunks[0]?.type || "").split(";")[0];
      const blob = new Blob(chunks, { type });
      if (seconds < MIN_SECONDS) return fail("tooShort");
      if (blob.size === 0) return fail("unavailable");
      turnOffMicrophone();
      recorder.current = null;
      setStatus("idle");
      onClip({ blob, seconds });
    };

    active.start();
    startedAt = performance.now();
    recorder.current = active;
    setSecondsLeft(MAX_SECONDS);
    setStatus("recording");
    timer.current = setInterval(() => {
      const left = MAX_SECONDS - elapsed();
      setSecondsLeft(Math.max(0, Math.ceil(left)));
      if (left <= 0) stop();
    }, 100);
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function press() {
    held.current = true;
    if (starting.current || recorder.current) return;
    setProblem(null);

    try {
      if (!stream.current?.active) {
        starting.current = true;
        setStatus("starting");
        const askedAt = performance.now();
        const opened = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        starting.current = false;
        stream.current = opened;
        if (unmounted.current) return turnOffMicrophone();

        // The permission prompt interrupts the hold, and some phones never report
        // the release. Keep the microphone on, as Safari may ask again otherwise.
        if (!held.current || performance.now() - askedAt > PROMPT_MS) {
          setStatus("ready");
          timer.current = setInterval(() => {
            turnOffMicrophone();
            setStatus("idle");
          }, READY_MS);
          return;
        }
      }
      if (stream.current) record(stream.current);
    } catch (error) {
      starting.current = false;
      const denied =
        error instanceof DOMException && error.name === "NotAllowedError";
      fail(denied ? "blocked" : "unavailable");
    }
  }

  function release() {
    held.current = false;
    stop();
  }

  useEffect(() => {
    unmounted.current = false;

    function onHidden() {
      if (document.visibilityState !== "hidden") return;
      held.current = false;
      if (recorder.current?.state === "recording") {
        recorder.current.stop();
      } else if (stream.current) {
        turnOffMicrophone();
        setStatus("idle");
      }
    }
    document.addEventListener("visibilitychange", onHidden);

    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      unmounted.current = true;
      if (recorder.current) {
        recorder.current.onstop = null;
        if (recorder.current.state === "recording") recorder.current.stop();
        recorder.current = null;
      }
      turnOffMicrophone();
    };
  }, []);

  return { status, problem, secondsLeft, press, release };
}
