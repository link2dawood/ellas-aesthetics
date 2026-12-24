"use client";

import Image from "next/image";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBranchPreference } from "@/components/branch/BranchPreference";
import Icon from "@/components/ui/Icon";
import { branchList, branches } from "@/data/branches";
import { treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./Header.module.css";

export default function Header() {
  const { activeBranch, chooseBranch } = useBranchPreference();
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<"services" | "locations" | "clinic" | "resources" | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [navOpen, setNavOpen] = useState(false);

  const branch = branches[activeBranch];

  const closeAll = () => {
    setOpenMenu(null);
    setNavOpen(false);
  };
  useEffect(() => { closeAll(); }, [pathname]);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) closeAll();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  const toggleMenu = (menu: NonNullable<typeof openMenu>) => setOpenMenu(current => current === menu ? null : menu);
  function onHeaderKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape") return;
    if (openMenu) {
      event.preventDefault();
      const trigger = headerRef.current?.querySelector<HTMLButtonElement>(`#nav-trigger-${openMenu}`);
      setOpenMenu(null);
      trigger?.focus();
    } else if (navOpen) {
      event.preventDefault();
      setNavOpen(false);
      toggleRef.current?.focus();
    }
  }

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
                onClick={() => chooseBranch(b.slug)}
              >
                {b.city}
              </button>
            ))}
          </div>

          <div className={styles.topbarMeta}>
            <span className={styles.hours}>
              <Icon name="clock" size={14} /> {branch.slug === "multan" ? site.hours : "Confirm clinic hours"}
            </span>
            <a href={branch.tel} className={styles.topbarPhone}>
              <Icon name="phone" size={14} /> {branch.phone}
            </a>
            <div className={styles.social}>
              <a href={branch.igUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ella’s ${branch.city} Instagram`}><Icon name="instagram" size={17} /></a>
              <a href={whatsAppLink(`Hi, I’d like to ask about Ella’s Aesthetics ${branch.city}.`)} target="_blank" rel="noopener noreferrer" className={styles.whatsappIcon} aria-label={`WhatsApp about Ella’s ${branch.city}`}><Icon name="whatsapp" size={17} /></a>
            </div>
          </div>
        </div>
      </div>

      <header data-site-chrome className={styles.header} ref={headerRef} onKeyDown={onHeaderKey}>
        <div className={`container ${styles.headerInner}`}>
          <Link href="/" className={styles.logo} onClick={closeAll}>
            <Image src="/media/ellas-logo-ink.png" alt={site.name} width={168} height={40} unoptimized />
          </Link>

          <nav id="main-navigation" className={`${styles.nav} ${navOpen ? styles.navOpen : ""}`} aria-label="Main">
            <Link href="/" className={styles.navLink} onClick={closeAll} aria-current={pathname === "/" ? "page" : undefined}>Home</Link>

            <div className={styles.navItem}>
              <button type="button" id="nav-trigger-services" className={styles.navLink}
                aria-controls="nav-panel-services" aria-expanded={openMenu === "services"} onClick={() => toggleMenu("services")}>
                Services <Icon name="chevron" size={16} />
              </button>
              <div id="nav-panel-services" className={styles.mega} aria-labelledby="nav-trigger-services" hidden={openMenu !== "services"}>
                <div className={styles.megaGrid}>
                  {treatmentList.map(t => (
                    <Link key={t.slug} href={`/treatments/${t.slug}`} className={styles.megaItem} onClick={closeAll}>
                      <span className={styles.megaIcon}><Icon name={t.icon} size={18} /></span>
                      <strong>{t.name}</strong>
                    </Link>
                  ))}
                </div>
                <div className={styles.careCategory}><span>Care by age</span><Link href="/teen-care" className={styles.categoryLink} onClick={closeAll}>Teen skin &amp; hair care <Icon name="arrow" size={16} /></Link></div>
                <Link href="/services" className={styles.megaFooter} onClick={closeAll}>All treatments <Icon name="arrow" size={16} /></Link>
              </div>
            </div>

            <div className={styles.navItem}>
              <button type="button" id="nav-trigger-locations" className={styles.navLink}
                aria-controls="nav-panel-locations" aria-expanded={openMenu === "locations"} onClick={() => toggleMenu("locations")}>
                Locations <Icon name="chevron" size={16} />
              </button>
              <div id="nav-panel-locations" className={styles.dropdown} aria-labelledby="nav-trigger-locations" hidden={openMenu !== "locations"}>
                <Link href="/locations" className={styles.dropdownItem} onClick={closeAll}><strong>All locations</strong></Link>
                {branchList.map(b => (
                  <Link key={b.slug} href={`/branches/${b.slug}`} className={styles.dropdownItem} onClick={closeAll}>
                    <strong>{b.city}{b.main && <span className={styles.badge}>Main</span>}</strong>
                    <small>{b.phone}</small>
                  </Link>
                ))}
              </div>
            </div>

            <div className={styles.navItem}>
              <button type="button" id="nav-trigger-clinic" className={styles.navLink}
                aria-controls="nav-panel-clinic" aria-expanded={openMenu === "clinic"} onClick={() => toggleMenu("clinic")}>
                About <Icon name="chevron" size={16} />
              </button>
              <div id="nav-panel-clinic" className={styles.dropdown} aria-labelledby="nav-trigger-clinic" hidden={openMenu !== "clinic"}>
                <Link href="/about" className={styles.dropdownItem} onClick={closeAll}><strong>About us</strong></Link>
                <Link href="/doctors" className={styles.dropdownItem} onClick={closeAll}><strong>Our doctors</strong></Link>
                <Link href="/testimonials" className={styles.dropdownItem} onClick={closeAll}><strong>Client testimonials</strong></Link>
                <Link href="/contact" className={styles.dropdownItem} onClick={closeAll}><strong>Contact us</strong></Link>
              </div>
            </div>

            <div className={styles.navItem}>
              <button type="button" id="nav-trigger-resources" className={styles.navLink}
                aria-controls="nav-panel-resources" aria-expanded={openMenu === "resources"} onClick={() => toggleMenu("resources")}>
                Gallery &amp; Guides <Icon name="chevron" size={16} />
              </button>
              <div id="nav-panel-resources" className={styles.dropdown} aria-labelledby="nav-trigger-resources" hidden={openMenu !== "resources"}>
                <Link href="/gallery" className={styles.dropdownItem} onClick={closeAll}><strong>Clinic gallery</strong></Link>
                <Link href="/reels" className={styles.dropdownItem} onClick={closeAll}><strong>Treatment reels</strong></Link>
                <Link href="/blog" className={styles.dropdownItem} onClick={closeAll}><strong>Skin care blog</strong></Link>
                <Link href="/faq" className={styles.dropdownItem} onClick={closeAll}><strong>Frequently asked questions</strong></Link>
              </div>
            </div>

            <Link href="/book" className={styles.navCta} onClick={closeAll}>Book appointment</Link>
          </nav>

          <button type="button" ref={toggleRef} className={styles.navToggle} aria-controls="main-navigation"
            aria-label={navOpen ? "Close menu" : "Open menu"} aria-expanded={navOpen}
            onClick={() => { setNavOpen(current => !current); setOpenMenu(null); }}>
            <Icon name={navOpen ? "close" : "menu"} size={24} />
          </button>
        </div>
      </header>
    </>
  );
}
