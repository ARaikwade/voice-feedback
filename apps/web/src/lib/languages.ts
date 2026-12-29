export const LANGUAGES = {
  en: "English",
  kn: "ಕನ್ನಡ",
  hi: "हिन्दी",
  ta: "தமிழ்",
  te: "తెలుగు",
} as const;

export type Language = keyof typeof LANGUAGES;

export const LANGUAGE_COOKIE = "feedback_lang";

function isLanguage(value: string | undefined): value is Language {
  return value !== undefined && Object.hasOwn(LANGUAGES, value);
}

/** The customer's earlier choice, else the first supported browser language, else English. */
export function pickLanguage(
  saved: string | undefined,
  acceptLanguage: string | null,
): Language {
  if (isLanguage(saved)) return saved;
  // Browsers list languages in order of preference, so the q values can be ignored.
  const accepted = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => entry.trim().slice(0, 2).toLowerCase());
  return accepted.find(isLanguage) ?? "en";
}
