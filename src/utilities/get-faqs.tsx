import { Faq } from "@/interfaces/faq";

export async function getFaqs() {
  const response = await fetch("/faqs.json");
  if (!response.ok) {
    throw new Error(`Failed to load FAQs (${response.status}).`);
  }
  return await response.json() as Array<Faq>;
}