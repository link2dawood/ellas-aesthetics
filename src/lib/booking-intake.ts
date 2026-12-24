import { bookableTreatments } from "@/data/treatments";
import { timeSlots } from "@/data/site";
const branches = new Set(["Multan","Karachi","Bahawalpur"]);
const treatments = new Set<string>(bookableTreatments);
const times = new Set<string>(timeSlots);
export function parseBooking(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const d = input as Record<string, unknown>;
  if (d.consent !== true || (d.state !== "draft" && d.state !== "submitted") ||
      typeof d.branch !== "string" || !branches.has(d.branch) ||
      typeof d.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(d.id) ||
      typeof d.name !== "string" || !d.name.trim() || d.name.trim().length > 100) return null;
  if ((d.phone != null && typeof d.phone !== "string") || (d.email != null && typeof d.email !== "string")) return null;
  const rawPhone = (d.phone as string | undefined)?.trim() ?? "";
  const email = (d.email as string | undefined)?.trim().toLowerCase() ?? "";
  if (rawPhone.length > 35 || (rawPhone && !/^\+?[0-9][0-9() -]*$/.test(rawPhone))) return null;
  const phone = rawPhone.replace(/[() -]/g, "");
  if (phone && !/^\+?[0-9]{10,15}$/.test(phone)) return null;
  if (email.length > 254 || (email && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))) return null;
  if (!phone && !email) return null;
  let date: string|null = null, time: string|null = null, treatment: string|null = null;
  if (d.state === "submitted") {
    if (!email) return null;
    if (d.date !== "" && d.date != null) {
      if (typeof d.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return null;
      const parsed = new Date(d.date+"T00:00:00Z");
      if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10)!==d.date) return null;
      date = d.date;
    }
    if (typeof d.time !== "string" || !times.has(d.time) || typeof d.treatment !== "string" || !treatments.has(d.treatment)) return null;
    time = d.time; treatment = d.treatment;
  }
  return {id:d.id, state:d.state, branch:d.branch, name:d.name.trim(), phone:phone || null, email:email || null, consent_version:"booking-v1", preferred_date:date, preferred_time:time, treatment};
}
