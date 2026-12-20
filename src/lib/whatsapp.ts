import type { BookingFields } from "@/types";
import { site } from "@/data/site";

/**
 * Builds the WhatsApp message for a booking request.
 * Mirrors the message format used by the original site.
 */
export function buildBookingMessage(f: BookingFields): string {
  const lines = [
    `Assalam o Alaikum, I'd like to book an appointment at ${site.name}.`,
    `Name: ${f.name}`,
    `Phone: ${f.phone}`,
    `Branch: ${f.branch}`,
    `Treatment: ${f.treatment}`,
    `Date: ${f.date || "Any"}`,
    `Time: ${f.time}`,
  ];
  if (f.notes) lines.push(`Notes: ${f.notes}`);
  return lines.join("\n");
}

export function bookingWhatsAppLink(f: BookingFields): string {
  return `https://wa.me/${site.mainWhatsApp}?text=${encodeURIComponent(buildBookingMessage(f))}`;
}

export function whatsAppLink(text?: string): string {
  const base = `https://wa.me/${site.mainWhatsApp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** A phone number is accepted once it holds at least 10 digits. */
export function isValidPhone(phone: string): boolean {
  return phone.replace(/\D/g, "").length >= 10;
}
