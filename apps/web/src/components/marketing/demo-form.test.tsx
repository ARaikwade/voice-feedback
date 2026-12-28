import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { type DemoFormState, emptyDemoForm } from "@/lib/demo-request";

import { DemoForm } from "./demo-form";

afterEach(cleanup);

const values = {
  name: "Asha Rao",
  business_name: "Asha Salon",
  business_type: "salon",
  phone: "12345",
  message: "",
};

function submit(result: DemoFormState) {
  const action = vi.fn().mockResolvedValue(result);
  const { container } = render(<DemoForm action={action} />);
  fireEvent.submit(container.querySelector("form")!);
}

test("shows a rejected field, focuses it and keeps what was typed", async () => {
  submit({ status: "invalid", values, invalidFields: ["phone"] });

  await screen.findByText("Enter a 10-digit Indian mobile number.");
  const phone = screen.getByLabelText<HTMLInputElement>("Mobile number");
  expect(phone.getAttribute("aria-invalid")).toBe("true");
  await waitFor(() => expect(document.activeElement).toBe(phone));
  expect(phone.value).toBe("12345");
  expect(
    screen.getByLabelText<HTMLSelectElement>("Type of business").value,
  ).toBe("salon");
});

test("keeps the form when sending fails", async () => {
  submit({ status: "failed", values, invalidFields: [] });

  expect((await screen.findByRole("alert")).textContent).toMatch(/try again/);
  expect(screen.getByLabelText<HTMLInputElement>("Your name").value).toBe(
    "Asha Rao",
  );
});

test("thanks the customer once saved", async () => {
  submit({ ...emptyDemoForm, status: "saved" });

  await screen.findByText("Thank you for your request");
  expect(screen.queryByRole("button")).toBeNull();
});
