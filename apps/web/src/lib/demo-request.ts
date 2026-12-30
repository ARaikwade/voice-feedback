/** What each field says when the API rejects it. The API holds the rules. */
export const fieldErrors = {
  name: "Enter your name, up to 100 characters.",
  business_name: "Enter your business name, up to 150 characters.",
  business_type: "Choose your type of business.",
  phone: "Enter a 10-digit Indian mobile number.",
  message: "Keep your message under 1,000 characters.",
};

export type DemoRequestField = keyof typeof fieldErrors;
export type DemoRequestValues = Record<DemoRequestField, string>;

export type DemoFormState = {
  status: "idle" | "saved" | "invalid" | "failed";
  values: DemoRequestValues;
  invalidFields: DemoRequestField[];
};

export const emptyDemoForm: DemoFormState = {
  status: "idle",
  values: {
    name: "",
    business_name: "",
    business_type: "",
    phone: "",
    message: "",
  },
  invalidFields: [],
};

export function isDemoRequestField(value: unknown): value is DemoRequestField {
  return typeof value === "string" && Object.hasOwn(fieldErrors, value);
}

export function readDemoRequest(formData: FormData): DemoRequestValues {
  const read = (field: DemoRequestField) => {
    const value = formData.get(field);
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    name: read("name"),
    business_name: read("business_name"),
    business_type: read("business_type"),
    phone: read("phone"),
    // Browsers submit line breaks as \r\n but count each as one character.
    message: read("message").replace(/\r\n/g, "\n"),
  };
}
