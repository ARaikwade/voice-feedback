import Link from "next/link";

import { site } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t px-5 py-8 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">
          {site.name}. For salons, clinics and restaurants in India.
        </p>
        <nav aria-label="Legal">
          <ul className="flex gap-6">
            <li>
              <Link
                href="/privacy"
                className="inline-block py-2 underline-offset-4 hover:underline"
              >
                Privacy
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="inline-block py-2 underline-offset-4 hover:underline"
              >
                Terms
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
