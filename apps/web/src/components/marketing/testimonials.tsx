import type { Testimonial } from "@/config/testimonials";

import { Section } from "./section";

/** Renders nothing until there are quotes in src/config/testimonials.ts. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;

  return (
    <Section
      id="testimonials"
      title="What our customers say"
      className="border-t"
    >
      <ul className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        {items.map(({ quote, name, role, lang }) => (
          <li key={`${name} ${quote}`}>
            <figure>
              <blockquote lang={lang} className="text-lg text-pretty">
                <p>{quote}</p>
              </blockquote>
              <figcaption className="mt-4">
                <span className="block font-semibold">{name}</span>
                <span className="text-muted-foreground">{role}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
