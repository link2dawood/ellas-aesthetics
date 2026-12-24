"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { bookableTreatments } from "@/data/treatments";
import { site, timeSlots } from "@/data/site";
import { bookingWhatsAppLink, isValidPhone, whatsAppLink } from "@/lib/whatsapp";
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
  lead = "Choose your branch, treatment and a time that suits you. Our team will confirm availability after receiving your request.",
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
  const intakeId = useRef<string | null>(null);
  const [intakeEnabled, setIntakeEnabled] = useState(false);
  const [draftsEnabled, setDraftsEnabled] = useState(false);
  const [intakeEmail, setIntakeEmail] = useState("");
  const [intakeConsent, setIntakeConsent] = useState(false);
  const [intakeStatus, setIntakeStatus] = useState("");
  const [savingIntake, setSavingIntake] = useState(false);
  const [savedRequest, setSavedRequest] = useState(false);
  useEffect(() => {
    const controller=new AbortController();
    fetch("/api/booking",{cache:"no-store",signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(data?.enabled){setIntakeEnabled(true);setDraftsEnabled(data.drafts===true);}}).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  async function saveIntake(state: "draft" | "submitted") {
    if (!intakeConsent || savingIntake || savedRequest) return;
    if (state==="submitted" && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(intakeEmail.trim())) {
      setIntakeStatus("Enter a valid email for your appointment receipt."); return;
    }
    if (!fields.name.trim() || (!intakeEmail.trim() && !isValidPhone(fields.phone))) {
      setIntakeStatus("Enter your name and either an email address or a phone number."); return;
    }
    setSavingIntake(true); branchLocked.current=true; setIntakeStatus("");
    try {
      intakeId.current ??= crypto.randomUUID();
      const result=await fetch("/api/booking",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:intakeId.current,state,consent:true,name:fields.name,phone:fields.phone,email:intakeEmail,branch:fields.branch,date:fields.date,time:fields.time,treatment:fields.treatment})});
      if(!result.ok) throw new Error("Unavailable");
      if(state==="submitted") setSavedRequest(true);
      setIntakeStatus(state==="draft"?"Contact draft saved for up to 24 hours. No appointment requested.":"Appointment request received. Our team will contact you to confirm availability.");
    } catch { setIntakeStatus("The request could not be saved. Please use WhatsApp or try again later."); }
    finally {setSavingIntake(false);}
  }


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

  const prepareWhatsApp = () => {
    if (!fields.name.trim() || !isValidPhone(fields.phone)) {
      setError(true);
      return;
    }
    branchLocked.current = true;
    setSent(true);
    setError(false);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (intakeEnabled) {
      if (!intakeConsent) { setIntakeStatus("Please agree to the appointment request privacy notice."); return; }
      void saveIntake("submitted");
    } else prepareWhatsApp();
  };

  if (savedRequest) return <div className={styles.sent} role="status"><span className={styles.sentIcon}><Icon name="check" size={28}/></span><h3>Appointment request received</h3><p>{intakeStatus}</p><p>Reference: {intakeId.current}</p><a className="btn btn--whatsapp" href={whatsAppLink("Assalam o Alaikum, I would like to follow up on appointment request "+intakeId.current+".")} target="_blank" rel="noopener noreferrer">Optional: follow up on WhatsApp</a><p>No additional message is required to submit your request.</p></div>;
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
            className="btn btn--whatsapp"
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
            <Icon name="clock" size={16} /> {fields.branch === "Multan" ? `Open ${site.hours}` : "Confirm hours with the clinic"}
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
          <span>Phone / WhatsApp {intakeEnabled ? "(optional)" : "*"}</span>
          <input
            type="tel"
            name="phone"
            value={fields.phone}
            onChange={set("phone")}
            autoComplete="tel"
            inputMode="tel"
            placeholder="03xx xxxxxxx"
            required={!intakeEnabled}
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

      {!intakeEnabled && <label className={styles.field}>
        <span>Notes (optional)</span>
        <textarea
          name="notes"
          rows={3}
          value={fields.notes}
          onChange={set("notes")}
          placeholder="General appointment notes (no sensitive medical details)"
        />
      </label>}

      {intakeEnabled && <div className={styles.intake}>
        <p><strong>Request an appointment online</strong></p>
        <label className={styles.field}><span>Email for appointment receipt *</span><input type="email" autoComplete="email" value={intakeEmail} onChange={e=>setIntakeEmail(e.target.value)} maxLength={254}/></label>
        <label className={styles.consent}><input type="checkbox" checked={intakeConsent} onChange={e=>setIntakeConsent(e.target.checked)}/><span>I agree that the clinic may store my contact and selected appointment details for this request and may send a receipt to my provided email. See <a href="/privacy-policy">Privacy Policy</a>. No promotional consent is included.</span></label>
        <div className={styles.sentActions}>{draftsEnabled && <button type="button" disabled={!intakeConsent||savingIntake} className="btn btn--ghost" onClick={()=>void saveIntake("draft")}>Save contact draft</button>}</div>
        {intakeStatus && <p role="status">{intakeStatus}</p>}
      </div>}
      {error && (
        <p className={styles.error} role="alert">
          Please enter your name and a phone number with at least 10 digits.
        </p>
      )}

      <button type="submit" disabled={savingIntake} className={`btn ${intakeEnabled ? "btn--primary" : "btn--whatsapp"} ${styles.submit}`}>
        {intakeEnabled ? (savingIntake ? "Saving request…" : "Submit online request") : "Continue to WhatsApp"}
      </button>
      {intakeEnabled && <button type="button" className="btn btn--whatsapp" onClick={prepareWhatsApp}>Prefer WhatsApp? Prepare a message instead</button>}

      <p className={styles.fineprint}>
        {intakeEnabled ? "Your online request is stored only when you explicitly choose to save or submit. A receipt is not a confirmed appointment." : "This form prepares a WhatsApp message. No booking is stored by the website. Send the message to the clinic; our team will confirm availability."} Read our <a href="/privacy-policy">Privacy Policy</a> and <a href="/terms-and-conditions">Terms &amp; Conditions</a>.
      </p>
    </form>
  );
}
