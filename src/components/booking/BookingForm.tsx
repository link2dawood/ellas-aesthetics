"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { bookableTreatments } from "@/data/treatments";
import { site, timeSlots } from "@/data/site";
import { bookingWhatsAppLink, isValidPhone } from "@/lib/whatsapp";
import { suggestedBranch } from "@/lib/branch-default";
import type { BookingFields } from "@/types";
import styles from "./BookingForm.module.css";

interface BookingFormProps {
  /** Pre-selects the branch, e.g. on a branch page. */
  defaultBranch?: string;
  /** Pre-selects the treatment, e.g. on a treatment page. */
  defaultTreatment?: string;
  heading?: string;
  lead?: string;
}

export default function BookingForm({
  defaultBranch,
  defaultTreatment = "Consultation",
  heading = "Book your appointment",
  lead = "Choose your branch, treatment and a time that suits you. Send your request and our team will confirm your slot.",
}: BookingFormProps) {
  const [fields, setFields] = useState<BookingFields>({
    name: "",
    phone: "",
    branch: defaultBranch ?? "Multan",
    treatment: defaultTreatment,
    date: "",
    time: timeSlots[0],
    notes: "",
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);

  const branchLocked = useRef(false);

  useEffect(() => {
    if (defaultBranch || branchLocked.current) return;
    const controller = new AbortController();
    fetch("/api/branch-default", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (controller.signal.aborted || branchLocked.current) return;
        setFields(previous => {
          const branch = suggestedBranch(previous.branch, result?.branch, !!defaultBranch, branchLocked.current);
          return branch === previous.branch ? previous : { ...previous, branch };
        });
      })
      .catch(() => { /* Geolocation is optional; the normal branch chooser still works. */ });
    return () => controller.abort();
  }, [defaultBranch]);

  const set =
    (key: keyof BookingFields) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      if (key === "branch") branchLocked.current = true;
      setFields((f) => ({ ...f, [key]: e.target.value }));
      setError(false);
    };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields.name.trim() || !isValidPhone(fields.phone)) {
      setError(true);
      return;
    }
    branchLocked.current = true;
    setSent(true);
    setError(false);
  };

  if (sent) {
    return (
      <div className={styles.sent}>
        <span className={styles.sentIcon}>
          <Icon name="check" size={28} />
        </span>
        <h3>Thank you, {fields.name}</h3>
        <p>
          Your request for <strong>{fields.treatment}</strong> at{" "}
          <strong>{fields.branch}</strong> has been prepared. Send it on WhatsApp
          and our team will confirm your slot.
        </p>
        <div className={styles.sentActions}>
          <a
            className="btn btn--primary"
            href={bookingWhatsAppLink(fields)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="whatsapp" size={18} /> Send on WhatsApp
          </a>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setSent(false)}
          >
            Edit details
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.formHead}>
        <h2>{heading}</h2>
        <p>{lead}</p>
        <ul className={styles.perks}>
          <li>
            <Icon name="check" size={16} /> Consultation for new clients
          </li>
          <li>
            <Icon name="clock" size={16} /> Open {site.hours}
          </li>
          <li>
            <Icon name="whatsapp" size={16} /> Prefer chat? WhatsApp{" "}
            {site.mainPhone}
          </li>
        </ul>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Full name *</span>
          <input
            type="text"
            name="name"
            value={fields.name}
            onChange={set("name")}
            autoComplete="name"
            required
          />
        </label>

        <label className={styles.field}>
          <span>Phone / WhatsApp *</span>
          <input
            type="tel"
            name="phone"
            value={fields.phone}
            onChange={set("phone")}
            autoComplete="tel"
            inputMode="tel"
            placeholder="03xx xxxxxxx"
            required
          />
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Branch</span>
          <select name="branch" value={fields.branch} onChange={set("branch")}>
            {branchList.map((b) => (
              <option key={b.slug} value={b.city}>
                {b.city}
                {b.main ? " (main branch)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span>Treatment</span>
          <select
            name="treatment"
            value={fields.treatment}
            onChange={set("treatment")}
          >
            {bookableTreatments.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Preferred date</span>
          <input
            type="date"
            name="date"
            value={fields.date}
            onChange={set("date")}
          />
        </label>

        <label className={styles.field}>
          <span>Preferred time</span>
          <select name="time" value={fields.time} onChange={set("time")}>
            {timeSlots.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className={styles.field}>
        <span>Notes (optional)</span>
        <textarea
          name="notes"
          rows={3}
          value={fields.notes}
          onChange={set("notes")}
          placeholder="General appointment notes (no sensitive medical details)"
        />
      </label>

      {error && (
        <p className={styles.error} role="alert">
          Please enter your name and a phone number with at least 10 digits.
        </p>
      )}

      <button type="submit" className={`btn btn--primary ${styles.submit}`}>
        Request appointment
      </button>

      <p className={styles.fineprint}>
        This form prepares a WhatsApp message. No booking is stored by the website. Your appointment is confirmed by our team after you send the message. Read our <a href="/privacy-policy">Privacy Policy</a> and <a href="/terms-and-conditions">Terms &amp; Conditions</a>.
      </p>
    </form>
  );
}
