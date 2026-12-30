import type { Metadata } from "next";

import { LegalPage } from "@/components/marketing/legal-page";

// PLACEHOLDER: replace the text before launch, then remove `robots`.
export const metadata: Metadata = {
  title: "Terms of service",
  robots: { index: false },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service">
      <p>
        This page is a placeholder. Our terms of service will be published here before launch.
      </p>
    </LegalPage>
  );
}
