import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ApiStatus } from "./api-status";

afterEach(cleanup);

test.each([
  [true, "API is running"],
  [false, "API is not reachable"],
])("up=%s shows %s", (up, text) => {
  render(<ApiStatus up={up} />);

  expect(screen.getByRole("status").textContent).toBe(text);
});
