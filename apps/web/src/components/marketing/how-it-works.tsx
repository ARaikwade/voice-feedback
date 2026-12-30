import { Section } from "./section";

const steps = [
  {
    title: "Place your QR codes",
    text: "Print a code for each staff member. Keep it at the counter, on the table or on the bill.",
  },
  {
    title: "The customer scans and speaks",
    text: "They scan the code with their phone, choose a language and record their feedback.",
  },
  {
    title: "You get an alert",
    text: "If something went wrong, a WhatsApp message tells you straight away.",
  },
  {
    title: "You review the week",
    text: "The weekly summary shows what to praise and what to improve.",
  },
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" title="How it works">
      <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ title, text }, index) => (
          <li key={title} className="border-t-4 border-marigold pt-5">
            <span aria-hidden className="text-3xl font-semibold text-primary">
              {index + 1}
            </span>
            <h3 className="mt-3 text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-pretty text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
