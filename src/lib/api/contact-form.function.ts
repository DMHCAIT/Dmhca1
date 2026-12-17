import { createServerFn } from "@tanstack/react-start";
import { ContactFormSchema } from "./enquiry-schema";

export const submitContactForm = createServerFn({ method: "POST" })
  .validator(ContactFormSchema)
  .handler(async ({ data }) => {
    const { saveEnquiry } = await import("./enquiry.server");
    if (data.landing) {
      const { waitUntil } = await import("@vercel/functions");
      return saveEnquiry("contact", data, waitUntil);
    }
    return saveEnquiry("contact", data);
  });
