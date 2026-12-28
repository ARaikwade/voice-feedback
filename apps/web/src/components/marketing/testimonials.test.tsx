import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { Testimonials } from "./testimonials";

afterEach(cleanup);

test("is hidden while there are no quotes", () => {
  const { container } = render(<Testimonials items={[]} />);

  expect(container.innerHTML).toBe("");
});

test("shows quotes once they are added", () => {
  render(
    <Testimonials items={[{ quote: "Test quote", name: "A", role: "B" }]} />,
  );

  expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
  expect(screen.getByText("Test quote")).toBeTruthy();
});
