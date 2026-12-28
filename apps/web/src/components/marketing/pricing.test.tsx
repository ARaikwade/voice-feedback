import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { Pricing } from "./pricing";

afterEach(cleanup);

const plan = {
  name: "Test",
  description: "",
  features: [],
  cta: { label: "Start", href: "/#demo" },
};

test("formats prices in rupees with Indian digit grouping", () => {
  render(<Pricing plans={[{ ...plan, monthlyPrice: 125000 }]} />);

  expect(screen.getByText("₹1,25,000")).toBeTruthy();
});

test("shows Contact us when a plan has no price", () => {
  render(<Pricing plans={[{ ...plan, monthlyPrice: null }]} />);

  expect(screen.getByText("Contact us")).toBeTruthy();
});
