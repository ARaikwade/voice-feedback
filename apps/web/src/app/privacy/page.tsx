import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

// TODO before launch: have this reviewed, and add how long feedback is kept,
// who processes it, and a contact for access and deletion requests.
export default function Privacy() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-semibold">Privacy</h1>
      <p>
        When you send feedback, we collect your rating, your voice recording or
        typed message, and the language you used the page in.
      </p>
      <p>
        We share your feedback with the business you visited, so that it can
        improve its service.
      </p>
      <p>
        The microphone is used only to record your feedback. Nothing is sent
        until you press Send.
      </p>
      <p>We save your language choice in a cookie on your phone.</p>
    </main>
  );
}
