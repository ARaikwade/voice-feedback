import { expect, test } from "vitest";

import { pickLanguage } from "./languages";

test.each([
  ["ta", "hi-IN,hi;q=0.9", "ta"],
  [undefined, "kn-IN,kn;q=0.9,en;q=0.8", "kn"],
  [undefined, "fr-FR,te;q=0.5", "te"],
  [undefined, "fr-FR", "en"],
  ["constructor", null, "en"],
])("saved=%s accepted=%s gives %s", (saved, accepted, expected) => {
  expect(pickLanguage(saved, accepted)).toBe(expected);
});
