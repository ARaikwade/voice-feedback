import { submitDemoRequest } from "@/app/actions";

import { DemoForm } from "./demo-form";

export function Demo() {
  return (
    <section
      id="demo"
      aria-labelledby="demo-title"
      className="bg-primary px-5 py-16 sm:px-8 md:py-24"
    >
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="text-primary-foreground">
          <h2
            id="demo-title"
            className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
          >
            Request a demo or a free trial
          </h2>
          <p className="mt-4 max-w-md text-lg text-pretty">
            Tell us about your business. We will contact you to show you how it
            works and help you get started.
          </p>
        </div>
        <DemoForm action={submitDemoRequest} />
      </div>
    </section>
  );
}
