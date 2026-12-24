"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { analyticsFrame, analyticsMode, analyticsPage } from "@/lib/analytics";
import styles from "./AnalyticsConsent.module.css";
const config = analyticsMode(process.env.NEXT_PUBLIC_GTM_ID, process.env.NEXT_PUBLIC_GA4_ID);
const preference = "ellas-analytics-consent-v1";
type Choice = "granted" | "denied";
export default function AnalyticsConsent() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      const value = localStorage.getItem(preference);
      if (value === "granted" || value === "denied") setChoice(value);
      else setOpen(true);
    } catch { setOpen(true); }
    setReady(true);
  }, []);
  function select(value: Choice) {
    setChoice(value); setOpen(false);
    try { localStorage.setItem(preference,value); } catch { /* Consent lasts this visit only. */ }
  }
  const page = analyticsPage(pathname);
  if (!config || !ready) return null;
  return <>
    {choice === "granted" && page && <iframe key={page} title="Optional analytics" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={analyticsFrame(page,config)} hidden aria-hidden="true" tabIndex={-1}/>}
    {open ? <section className={styles.notice} aria-label="Analytics preference">
      <strong>Help improve our website</strong>
      <p>Optional analytics measure visits to general information pages. We do not track booking, treatment or contact details. <a href="/privacy-policy">Privacy policy</a></p>
      <div className={styles.actions}><button type="button" onClick={()=>select("denied")}>Decline</button><button type="button" onClick={()=>select("granted")}>Allow analytics</button></div>
    </section> : <button className={styles.settings} type="button" onClick={()=>setOpen(true)}>Analytics preferences</button>}
  </>;
}
