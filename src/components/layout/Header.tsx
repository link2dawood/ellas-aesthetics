"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { branchList, branches, DEFAULT_BRANCH } from "@/data/branches";
import { treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import type { BranchSlug } from "@/types";
import styles from "./Header.module.css";

export default function Header() {
  const [activeBranch, setActiveBranch] = useState<BranchSlug>(DEFAULT_BRANCH);
  const [megaOpen, setMegaOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const branch = branches[activeBranch];

  const closeAll = () => {
    setMegaOpen(false);
    setLocOpen(false);
    setNavOpen(false);
  };

  return (
    <>
      {/* Branch strip: pick a branch, see its phone number */}
      <div className={styles.topbar}>
        <div className={`container ${styles.topbarInner}`}>
          <div className={styles.branchTabs} role="group" aria-label="Choose a branch">
            {branchList.map((b) => (
              <button
                key={b.slug}
                type="button"
                className={styles.branchTab}
                data-active={b.slug === activeBranch}
                aria-pressed={b.slug === activeBranch}
                onClick={() => setActiveBranch(b.slug)}
              >
                {b.city}
              </button>
            ))}
          </div>

          <div className={styles.topbarMeta}>
            <span className={styles.hours}>
              <Icon name="clock" size={14} /> {site.hours}
            </span>
            <a href={branch.tel} className={styles.topbarPhone}>
              <Icon name="phone" size={14} /> {branch.phone}
            </a>
          </div>
        </div>
      </div>

      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link href="/" className={styles.logo} onClick={closeAll}>
            <Image
              src="/images/logo.svg"
              alt={site.name}
              width={150}
              height={38}
              priority
            />
          </Link>

          <nav
            className={`${styles.nav} ${navOpen ? styles.navOpen : ""}`}
            aria-label="Main"
          >
            <Link href="/" className={styles.navLink} onClick={closeAll}>
              Home
            </Link>

            {/* Services mega menu */}
            <div
              className={styles.navItem}
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <button
                type="button"
                className={styles.navLink}
                aria-expanded={megaOpen}
                onClick={() => {
                  setMegaOpen((v) => !v);
                  setLocOpen(false);
                }}
              >
                Services <Icon name="chevron" size={16} />
              </button>

              {megaOpen && (
                <div className={styles.mega}>
                  <div className={styles.megaGrid}>
                    {treatmentList.map((t) => (
                      <Link
                        key={t.slug}
                        href={`/treatments/${t.slug}`}
                        className={styles.megaItem}
                        onClick={closeAll}
                      >
                        <span className={styles.megaIcon}>
                          <Icon name={t.icon} size={18} />
                        </span>
                        <span>
                          <strong>{t.name}</strong>
                          <small>From {t.from}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                  <Link href="/services" className={styles.megaFooter} onClick={closeAll}>
                    All services &amp; prices <Icon name="arrow" size={16} />
                  </Link>
                </div>
              )}
            </div>

            {/* Locations dropdown */}
            <div
              className={styles.navItem}
              onMouseEnter={() => setLocOpen(true)}
              onMouseLeave={() => setLocOpen(false)}
            >
              <button
                type="button"
                className={styles.navLink}
                aria-expanded={locOpen}
                onClick={() => {
                  setLocOpen((v) => !v);
                  setMegaOpen(false);
                }}
              >
                Locations <Icon name="chevron" size={16} />
              </button>

              {locOpen && (
                <div className={styles.dropdown}>
                  {branchList.map((b) => (
                    <Link
                      key={b.slug}
                      href={`/branches/${b.slug}`}
                      className={styles.dropdownItem}
                      onClick={closeAll}
                    >
                      <strong>
                        {b.city}
                        {b.main && <span className={styles.badge}>Main</span>}
                      </strong>
                      <small>{b.phone}</small>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link href="/services" className={styles.navLink} onClick={closeAll}>
              Prices
            </Link>

            <Link href="/#book" className={styles.navCta} onClick={closeAll}>
              Book appointment
            </Link>
          </nav>

          <button
            type="button"
            className={styles.navToggle}
            aria-label={navOpen ? "Close menu" : "Open menu"}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((v) => !v)}
          >
            <Icon name={navOpen ? "close" : "menu"} size={24} />
          </button>
        </div>
      </header>
    </>
  );
}
