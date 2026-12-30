import { site } from "@/config/site";

import { ButtonLink } from "./button-link";
import { DashboardPlaceholder } from "./dashboard-placeholder";
import { languages } from "./languages";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="px-5 pt-10 pb-16 sm:px-8 md:pt-16 md:pb-24"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-14">
        <div>
          <h1
            id="hero-title"
            className="text-[2.6rem] leading-[1.06] font-semibold tracking-[-0.035em] text-balance sm:text-6xl"
          >
            {site.headline}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground sm:text-xl">
            Customers scan a QR code and say what they think. You learn what
            went well, and you hear about problems while you can still fix them.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={site.trialHref}>Start free trial</ButtonLink>
            <ButtonLink href="/#how-it-works" variant="outline">
              See how it works
            </ButtonLink>
          </div>
          <ul
            aria-label="Supported languages"
            className="mt-9 flex flex-wrap gap-x-5 gap-y-2 text-lg"
          >
            {languages.map(({ name, lang }) => (
              <li key={lang} lang={lang}>
                {name}
              </li>
            ))}
          </ul>
        </div>
        <DashboardPlaceholder />
      </div>
    </section>
  );
}
