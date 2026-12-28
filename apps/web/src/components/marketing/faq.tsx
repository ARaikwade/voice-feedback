import { Plus } from "lucide-react";

import { Section } from "./section";

const questions = [
  {
    question: "Do my customers need to install an app?",
    answer:
      "No. The QR code opens a page in the browser on their phone. They record their feedback there.",
  },
  {
    question: "Which languages can customers use?",
    answer:
      "Customers can speak in Kannada, Hindi, Tamil, Telugu or English. They do not need to type anything.",
  },
  {
    question: "Why does each staff member have a QR code?",
    answer:
      "It connects the feedback to the person who served the customer. You can thank staff who do well and support those who need help.",
  },
  {
    question: "When will I get a WhatsApp alert?",
    answer:
      "You get an alert when a customer reports a problem. Other feedback goes into your weekly summary.",
  },
  {
    question: "Which businesses is this for?",
    answer:
      "It is made for salons, clinics and restaurants in India. If you run another kind of business, please send us a request and tell us about it.",
  },
  {
    question: "How do I get started?",
    answer:
      "Fill in the form below with your name, business and mobile number. We will contact you to arrange the next steps.",
  },
];

export function Faq() {
  return (
    <Section id="faq" title="Questions and answers">
      <div className="max-w-3xl divide-y border-y">
        {questions.map(({ question, answer }) => (
          <details key={question} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
              {question}
              <Plus
                aria-hidden
                className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45 motion-reduce:transition-none"
              />
            </summary>
            <p className="pr-9 pb-6 text-pretty text-muted-foreground">
              {answer}
            </p>
          </details>
        ))}
      </div>
    </Section>
  );
}
