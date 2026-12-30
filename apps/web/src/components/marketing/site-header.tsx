import Link from "next/link";

import { site } from "@/config/site";

import { ButtonLink } from "./button-link";

const links = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
];

export function SiteHeader() {
  return (
    <header className="px-5 sm:px-8">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-6">
        <Link
          href="/"
          className="py-2 text-lg font-semibold tracking-tight whitespace-nowrap"
        >
          {site.name}
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex gap-7">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="py-2 text-muted-foreground hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ButtonLink href="/#demo" variant="outline" className="h-11 px-4">
          Request a demo
        </ButtonLink>
      </div>
    </header>
  );
}
