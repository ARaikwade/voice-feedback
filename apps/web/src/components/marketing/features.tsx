import {
  BellRing,
  CalendarDays,
  Languages,
  Mic,
  QrCode,
  Smartphone,
} from "lucide-react";

import { Section } from "./section";

const features = [
  {
    icon: Mic,
    title: "Voice feedback",
    text: "Customers speak for a few seconds. Speaking is easier than typing, so they can tell you more.",
  },
  {
    icon: Languages,
    title: "Five languages",
    text: "Customers can speak in Kannada, Hindi, Tamil, Telugu or English.",
  },
  {
    icon: QrCode,
    title: "A QR code for each staff member",
    text: "Every staff member gets their own code. You can see whose service each customer is talking about.",
  },
  {
    icon: BellRing,
    title: "Instant WhatsApp alerts",
    text: "When a customer is unhappy, you get a WhatsApp message and can act the same day.",
  },
  {
    icon: CalendarDays,
    title: "Weekly summary",
    text: "Once a week, you get a short summary of what customers liked and what needs attention.",
  },
  {
    icon: Smartphone,
    title: "No app needed",
    text: "The QR code opens a page in the phone browser. Customers have nothing to install.",
  },
];

export function Features() {
  return (
    <Section
      id="features"
      title="Feedback your customers will actually give"
      intro="Many customers leave without telling you what went wrong. A few spoken words at the counter can change that."
      className="bg-muted"
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-xl bg-background p-6">
            <Icon aria-hidden className="size-6 text-primary" />
            <h3 className="mt-5 text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-pretty text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
