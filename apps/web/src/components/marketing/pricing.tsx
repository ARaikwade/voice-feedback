import { cn } from "cn";
import { Check } from "lucide-react";

import type { Plan } from "@/config/pricing";

import { ButtonLink } from "./button-link";
import { Section } from "./section";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function Pricing({ plans }: { plans: Plan[] }) {
  return (
    <Section
      id="pricing"
      title="Simple monthly pricing"
      intro="Choose a plan based on the number of locations and staff you have."
      className="bg-muted"
    >
      <ul className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <li
            key={plan.name}
            className={cn(
              "flex flex-col rounded-xl bg-background p-6 sm:p-8",
              plan.badge && "ring-2 ring-primary",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              {plan.badge && (
                <span className="rounded-full bg-marigold px-3 py-1 text-sm font-medium">
                  {plan.badge}
                </span>
              )}
            </div>
            <p className="mt-2 text-muted-foreground">{plan.description}</p>
            <p className="mt-6">
              {plan.monthlyPrice === null ? (
                <span className="text-4xl font-semibold tracking-tight">
                  Contact us
                </span>
              ) : (
                <>
                  <span className="text-4xl font-semibold tracking-tight">
                    {rupees.format(plan.monthlyPrice)}
                  </span>{" "}
                  <span className="text-muted-foreground">per month</span>
                </>
              )}
            </p>
            <ul className="mt-6 mb-8 space-y-3">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-3">
                  <Check
                    aria-hidden
                    className="mt-0.5 size-5 shrink-0 text-primary"
                  />
                  {feature}
                </li>
              ))}
            </ul>
            <ButtonLink
              href={plan.cta.href}
              variant={plan.badge ? "default" : "outline"}
              aria-label={`${plan.cta.label}, ${plan.name} plan`}
              className="mt-auto w-full"
            >
              {plan.cta.label}
            </ButtonLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
