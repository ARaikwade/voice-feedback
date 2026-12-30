import { site } from "./site";

export type Plan = {
  name: string;
  description: string;
  /** Rupees per month, or null to show "Contact us". */
  monthlyPrice: number | null;
  features: string[];
  cta: { label: string; href: string };
  /** Shown on one plan to draw attention to it. */
  badge?: string;
};

// PLACEHOLDER: the names, prices and limits below are examples.
// Replace them with your real plans before launch.
export const plans: Plan[] = [
  {
    name: "Starter",
    description: "For a single outlet with a small team.",
    monthlyPrice: 999,
    features: [
      "1 location",
      "Up to 5 staff QR codes",
      "All five languages",
      "WhatsApp alerts",
      "Weekly summary",
    ],
    cta: { label: "Start free trial", href: site.trialHref },
  },
  {
    name: "Growth",
    description: "For a busy outlet with a larger team.",
    monthlyPrice: 2499,
    features: [
      "Up to 3 locations",
      "Up to 25 staff QR codes",
      "All five languages",
      "WhatsApp alerts",
      "Weekly summary for each location",
    ],
    cta: { label: "Start free trial", href: site.trialHref },
    badge: "Recommended",
  },
  {
    name: "Chain",
    description: "For groups with many outlets.",
    monthlyPrice: null,
    features: [
      "More than 3 locations",
      "More than 25 staff QR codes",
      "All five languages",
      "WhatsApp alerts",
      "Weekly summary for each location",
    ],
    cta: { label: "Request a demo", href: "/#demo" },
  },
];
