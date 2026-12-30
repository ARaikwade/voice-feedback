import { Demo } from "@/components/marketing/demo";
import { Faq } from "@/components/marketing/faq";
import { Features } from "@/components/marketing/features";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Pricing } from "@/components/marketing/pricing";
import { Testimonials } from "@/components/marketing/testimonials";
import { plans } from "@/config/pricing";
import { testimonials } from "@/config/testimonials";

export default function Home() {
  return (
    <>
      <Hero />
      <Features />
      <HowItWorks />
      <Testimonials items={testimonials} />
      <Pricing plans={plans} />
      <Faq />
      <Demo />
    </>
  );
}
