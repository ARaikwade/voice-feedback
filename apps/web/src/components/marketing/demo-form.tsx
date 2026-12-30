"use client";

import { cn } from "cn";
import Link from "next/link";
import { type ReactNode, useActionState, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  type DemoFormState,
  type DemoRequestField,
  emptyDemoForm,
  fieldErrors,
} from "@/lib/demo-request";

const control =
  "h-12 w-full rounded-lg border border-input bg-background px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive";

export function DemoForm({
  action,
}: {
  action: (state: DemoFormState, formData: FormData) => Promise<DemoFormState>;
}) {
  const [state, formAction, pending] = useActionState(action, emptyDemoForm);
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLDivElement>(null);

  // Move focus to what changed, so keyboard and screen reader users find it.
  useEffect(() => {
    if (state.status === "invalid") {
      form.current
        ?.querySelector<HTMLElement>("[aria-invalid=true]")
        ?.focus();
    } else if (state.status !== "idle") {
      result.current?.focus();
    }
  }, [state]);

  if (state.status === "saved") {
    return (
      <div
        ref={result}
        tabIndex={-1}
        className="rounded-xl bg-background p-6 outline-none sm:p-8"
      >
        <h3 className="text-2xl font-semibold">Thank you for your request</h3>
        <p className="mt-3 text-muted-foreground">
          We have received your details. We will contact you on your mobile
          number.
        </p>
      </div>
    );
  }

  const fieldProps = (name: DemoRequestField) => {
    const invalid = state.invalidFields.includes(name);
    return {
      id: `demo-${name}`,
      name,
      defaultValue: state.values[name],
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `demo-${name}-error` : undefined,
    };
  };
  const errorFor = (name: DemoRequestField) =>
    state.invalidFields.includes(name) ? fieldErrors[name] : undefined;

  return (
    <form
      ref={form}
      action={formAction}
      className="space-y-5 rounded-xl bg-background p-6 sm:p-8"
    >
      {state.status === "failed" && (
        <div
          ref={result}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-destructive p-4 outline-none"
        >
          We could not send your request. Your details are still in the form.
          Please try again in a few minutes.
        </div>
      )}
      <Field name="name" label="Your name" error={errorFor("name")}>
        <input
          {...fieldProps("name")}
          required
          maxLength={100}
          autoComplete="name"
          className={control}
        />
      </Field>
      <Field name="phone" label="Mobile number" error={errorFor("phone")}>
        <input
          {...fieldProps("phone")}
          type="tel"
          required
          maxLength={30}
          autoComplete="tel"
          className={control}
        />
      </Field>
      <Field
        name="business_name"
        label="Business name"
        error={errorFor("business_name")}
      >
        <input
          {...fieldProps("business_name")}
          required
          maxLength={150}
          autoComplete="organization"
          className={control}
        />
      </Field>
      <Field
        name="business_type"
        label="Type of business"
        error={errorFor("business_type")}
      >
        <select
          // React resets the form after each submit, and a select only picks up
          // its new default value when it is created again.
          key={state.values.business_type}
          {...fieldProps("business_type")}
          required
          className={control}
        >
          <option value="">Choose one</option>
          <option value="salon">Salon</option>
          <option value="clinic">Clinic</option>
          <option value="restaurant">Restaurant</option>
          <option value="other">Other</option>
        </select>
      </Field>
      <Field
        name="message"
        label="Message (optional)"
        error={errorFor("message")}
      >
        <textarea
          {...fieldProps("message")}
          rows={4}
          maxLength={1000}
          className={cn(control, "h-auto py-3")}
        />
      </Field>
      {/* A trap for bots. See submitDemoRequest. */}
      <div aria-hidden className="hidden">
        <label htmlFor="demo-website">Website</label>
        <input
          id="demo-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="h-12 w-full text-base"
      >
        {pending ? "Sending your request" : "Send request"}
      </Button>
      <p className="text-sm text-muted-foreground">
        We will use these details to contact you about your request. Please read
        our{" "}
        <Link href="/privacy" className="text-foreground underline">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}

function Field({
  name,
  label,
  error,
  children,
}: {
  name: DemoRequestField;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`demo-${name}`} className="mb-2 block font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`demo-${name}-error`} className="mt-2 text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
