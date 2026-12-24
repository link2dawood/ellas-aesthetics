"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { branchList, branches, DEFAULT_BRANCH } from "@/data/branches";
import { suggestedBranch } from "@/lib/branch-default";
import { site } from "@/data/site";
import type { BranchSlug } from "@/types";
import styles from "./MapSection.module.css";

export default function MapSection() {
  const [active, setActive] = useState<BranchSlug>(DEFAULT_BRANCH);
  const manuallySelected = useRef(false);
  const m = branches[active];

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/branch-default", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (controller.signal.aborted || manuallySelected.current) return;
        setActive(current => {
          const city = suggestedBranch(branches[current].city, result?.branch, false, manuallySelected.current);
          return branchList.find(branch => branch.city === city)?.slug ?? current;
        });
      })
      .catch(() => { /* Keep the default tab and leave the manual chooser usable. */ });
    return () => controller.abort();
  }, []);

  return (
    <section className="section section--soft" id="map">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Find us</p>
          <h2>Find us on Google Maps</h2>
        </div>

        <div className={styles.tabs} role="group" aria-label="Choose a branch">
          {branchList.map((b) => (
            <button
              key={b.slug}
              type="button"
              className={styles.tab}
              data-active={b.slug === active}
              aria-pressed={b.slug === active}
              onClick={() => {
                manuallySelected.current = true;
                setActive(b.slug);
              }}
            >
              {b.city}
            </button>
          ))}
        </div>

        <div className={styles.card}>
          <div className={styles.mapWrap}>
            <iframe
              title={`Google Map showing ${site.name} ${m.city}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(m.gaddr)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          <div className={styles.info}>
            <h3>
              {site.name} {m.city}
            </h3>

            <dl className={styles.facts}>
              <div>
                <dt>Google Maps address</dt>
                <dd>{m.gaddr}</dd>
              </div>
              <div>
                <dt>Plus code</dt>
                <dd>
                  {m.plus} · {m.slug === "multan" ? `Open ${site.hours}` : "Confirm hours by phone"}
                </dd>
              </div>
              <div>
                <dt>Short link</dt>
                <dd>
                  <a href={m.map} target="_blank" rel="noopener noreferrer">
                    {m.mapShort}
                  </a>
                </dd>
              </div>
            </dl>

            <div className={styles.actions}>
              <a
                href={m.dir}
                className="btn btn--primary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Get directions
              </a>
              <a
                href={m.map}
                className="btn btn--ghost"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Google Maps
              </a>
              <a href={m.tel} className="btn btn--ghost">
                <Icon name="phone" size={16} /> Call {m.phone}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
