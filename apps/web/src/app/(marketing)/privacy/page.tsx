import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/legal-page";

// Customers reach this page from the feedback form, so a change of meaning here
// needs a new CONSENT_VERSION.
// TODO before launch: have this reviewed, and add how long feedback is kept,
// who processes it, a contact for access and deletion requests, and what happens
// to demo requests. Then remove `robots`.
export const metadata: Metadata = {
  title: "Privacy",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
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
    </LegalPage>
  );
}
