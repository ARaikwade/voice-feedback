import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/legal-page";

// PLACEHOLDER: replace the text before launch, then remove `robots`.
export const metadata: Metadata = {
  title: "Privacy policy",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      text="This page is a placeholder. Our privacy policy will be published here before launch."
    />
  );
}
