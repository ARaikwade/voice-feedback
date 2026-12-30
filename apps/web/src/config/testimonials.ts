export type Testimonial = {
  quote: string;
  name: string;
  /** For example "Owner, Asha Salon, Bengaluru". */
  role: string;
  /** Language code of the quote if it is not in English, such as "kn" or "hi". */
  lang?: string;
};

// The testimonials section stays hidden while this list is empty.
// Add only real quotes that the customer has agreed to publish.
export const testimonials: Testimonial[] = [];
