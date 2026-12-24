"use client";

import Image from "next/image";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { explicitBranchSlug, isBranchCity } from "@/lib/branch-default";
import Icon from "@/components/ui/Icon";
import { branchList, branches, DEFAULT_BRANCH } from "@/data/branches";
import { treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import type { BranchSlug } from "@/types";
import styles from "./Header.module.css";

export default function Header() {
  const pathname = usePathname();
  const explicitBranch = explicitBranchSlug(pathname);
  const [geoBranch, setGeoBranch] = useState<BranchSlug | null>(null);
  const [manual, setManual] = useState<{ path: string; slug: BranchSlug } | null>(null);
  const manualBranch = manual?.path === pathname ? manual.slug : null;
  const activeBranch = manualBranch ?? explicitBranch ?? geoBranch ?? DEFAULT_BRANCH;

  useEffect(() => {
    if (explicitBranch || geoBranch || manualBranch) return;
    const controller = new AbortController();
    fetch("/api/branch-default", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (controller.signal.aborted || !isBranchCity(result?.branch)) return;
        const suggested = branchList.find(entry => entry.city === result.branch);
        if (suggested) setGeoBranch(suggested.slug);
      })
      .catch(() => { /* The branch selector remains usable without an estimate. */ });
    return () => controller.abort();
  }, [explicitBranch, geoBranch, manualBranch]);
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
      <div data-site-chrome className={styles.topbar}>
        <div className={`container ${styles.topbarInner}`}>
          <div className={styles.branchTabs} role="group" aria-label="Choose a branch">
            {branchList.map((b) => (
              <button
                key={b.slug}
                type="button"
                className={styles.branchTab}
                data-active={b.slug === activeBranch}
                aria-pressed={b.slug === activeBranch}
                onClick={() => setManual({ path: pathname, slug: b.slug })}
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
            <div className={styles.social}>
              <a href={branch.igUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ella’s ${branch.city} Instagram`}><Icon name="instagram" size={17} /></a>
              <a href={whatsAppLink(`Hi, I’d like to ask about Ella’s Aesthetics ${branch.city}.`)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp about Ella’s ${branch.city}`}><Icon name="whatsapp" size={17} /></a>
            </div>
          </div>
        </div>
      </div>

      <header data-site-chrome className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link href="/" className={styles.logo} onClick={closeAll}>
            <Image src="/media/ellas-logo-ink.png" alt={site.name} width={168} height={40} unoptimized />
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
                        </span>
                      </Link>
                    ))}
                  </div>
                  <Link href="/services" className={styles.megaFooter} onClick={closeAll}>
                    All treatments <Icon name="arrow" size={16} />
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
                  <Link href="/locations" className={styles.dropdownItem} onClick={closeAll}>All locations</Link>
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

            <Link href="/about" className={styles.navLink} onClick={closeAll}>About</Link>
            <Link href="/contact" className={styles.navLink} onClick={closeAll}>Contact</Link>

            <Link href="/gallery" className={styles.navLink} onClick={closeAll}>Gallery</Link>
            <Link href="/testimonials" className={styles.navLink} onClick={closeAll}>Reviews</Link>
            <Link href="/blog" className={styles.navLink} onClick={closeAll}>Blog</Link>
            <Link href="/faq" className={styles.navLink} onClick={closeAll}>FAQs</Link>

            <Link href="/book" className={styles.navCta} onClick={closeAll}>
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
