"use server";

import { createDemoRequest } from "@/lib/api";
import {
  type DemoFormState,
  emptyDemoForm,
  readDemoRequest,
} from "@/lib/demo-request";

export async function submitDemoRequest(
  _previous: DemoFormState,
  formData: FormData,
): Promise<DemoFormState> {
  // People cannot see the website field, so only bots fill it in.
  if (formData.get("website")) return { ...emptyDemoForm, status: "saved" };

  const values = readDemoRequest(formData);
  const result = await createDemoRequest(values);
  if (result.status === "saved") return { ...emptyDemoForm, status: "saved" };
  return {
    status: result.status,
    values,
    invalidFields: result.status === "invalid" ? result.fields : [],
  };
}
