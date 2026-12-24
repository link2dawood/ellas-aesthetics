import PageFaq from "@/components/ui/PageFaq";
import { branchPageFaqs } from "@/data/page-faqs";
import { isLocalTreatment } from "@/data/local-treatments";
import { breadcrumbStructuredData, branchStructuredData, pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import BookingForm from "@/components/booking/BookingForm";
import ClinicPhotoGrid from "@/components/gallery/ClinicPhotoGrid";
import { galleryPhotos } from "@/data/gallery";
import Icon from "@/components/ui/Icon";
import { getBranch, branchSlugs, branchList } from "@/data/branches";
import { treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./branch.module.css";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return branchSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const b = getBranch(slug);
  if (!b) return { title: "Branch not found" };
  return pageSeo(`/branches/${slug}`);
}

export default async function BranchPage({ params }: Props) {
  const { slug } = await params;
  const b = getBranch(slug);
  if (!b) notFound();

  const clinicPhotos = galleryPhotos.filter(photo => photo.branch === b.slug);
  const otherBranches = branchList.filter((x) => x.slug !== b.slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbStructuredData({ label: "Locations", path: "/locations" }, { label: b.city, path: `/branches/${b.slug}` })).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(branchStructuredData(b)).replace(/</g, "\\u003c"),
        }}
      />
      <PageHero
        eyebrow={b.main ? "Main branch" : "Our clinic"}
        title={`Aesthetic & skin care clinic in ${b.city}`}
        lead={b.addr}
        image={b.photo ?? undefined}
        imageAlt={b.photoAlt ?? `${site.name} ${b.photoCity ?? b.city} reception`}
        position={b.photoPosition}
        strongScrim={b.slug === "bahawalpur"}
      >
        <div className={styles.heroMeta}>
          <a href={b.tel} className="btn btn--light">
            <Icon name="phone" size={18} /> {b.phone}
          </a>
          <a
            href={b.dir}
            className="btn btn--onDark"
            target="_blank"
            rel="noopener noreferrer"
          >
            Get directions
          </a>
        </div>
        {b.photoCity && <p style={{ marginTop: ".75rem" }}>Photo: {b.photoCity} clinic</p>}
      </PageHero>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Visit the clinic</p>
            <h2>Visit us in {b.city}</h2>
            <p>Ella’s Aesthetics {b.city} is located at {b.addr}. Call {b.phone} or message our shared WhatsApp number {site.mainPhone} to request a consultation. Confirm treatment availability before your visit.</p>
          </div>

          <div className={styles.visit}>
            <div className={styles.mapWrap}>
              <iframe
                title={`Google Map showing ${site.name} ${b.city}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(b.gaddr)}&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            <ul className={styles.facts}>
              <li><Icon name="pin" size={18} /><span>{b.addr}</span></li>
              <li><Icon name="clock" size={18} /><span>{b.slug === "multan" ? `Open daily ${site.hours}` : "Call the clinic to confirm opening hours"}</span></li>
              <li>
                <Icon name="phone" size={18} />
                <a href={b.tel}>{b.phone}</a>
              </li>
              <li className={styles.rating}>
                <Icon name="star" size={18} /><a href={b.map} target="_blank" rel="noopener noreferrer">Read Google reviews</a>
              </li>
              <li>
                <Icon name="whatsapp" size={18} />
                <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer">
                  WhatsApp booking: {site.mainPhone}
                </a>
              </li>
              <li>
                <Icon name="instagram" size={18} />
                <a href={b.igUrl} target="_blank" rel="noopener noreferrer">
                  @{b.ig}
                </a>
              </li>
              <li><Icon name="grid" size={18} /><span>Plus code {b.plus}</span></li>
              <li>
                <Icon name="arrow" size={18} />
                <a href={b.map} target="_blank" rel="noopener noreferrer">
                  {b.mapShort}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {clinicPhotos.length > 0 && <section className="section section--soft" aria-labelledby="branch-photos-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Clinic photos</p>
            <h2 id="branch-photos-title">Explore our {b.city} clinic</h2>
          </div>
          <ClinicPhotoGrid photos={clinicPhotos} />
          <Link href="/gallery" className="btn btn--ghost">View the full gallery</Link>
        </div>
      </section>}

      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Treatments</p>
            <h2>Treatments in {b.city}</h2>
            <p>
              Explore laser hair removal, HydraFacial and PRP. Ask our {b.city} team which treatments are available at this branch.
            </p>
          </div>

          <ul className={styles.treatments}>
            {treatmentList.map((t) => (
              <li key={t.slug}>
                <Link href={`/treatments/${t.slug}${isLocalTreatment(t.slug) ? `/${b.slug}` : ""}`} className={styles.tCard}>
                  <span className={styles.tIcon}>
                    <Icon name={t.icon} size={20} />
                  </span>
                  <span>
                    <strong>{t.name}</strong>
                  </span>
                  <Icon name="arrow" size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" id="book">
        <div className="container">
          <p className="eyebrow">Appointment</p>
          <BookingForm
            defaultBranch={b.city}
            heading={`Book at our ${b.city} clinic`}
          />
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Other branches</p>
            <h2>Also find us in</h2>
          </div>
          <ul className={styles.others}>
            {otherBranches.map((o) => (
              <li key={o.slug}>
                <Link href={`/branches/${o.slug}`} className={styles.otherCard}>
                  {o.photo && (
                    <span className={styles.otherPhoto}>
                      <Image
                        src={o.photo}
                        alt={o.photoAlt ?? `${site.name} ${o.photoCity ?? o.city} reception`}
                        style={{ objectPosition: o.photoPosition ?? "center" }}
                        fill
                        sizes="(max-width: 720px) 100vw, 50vw"
                        className={styles.otherImg}
                      />
                    </span>
                  )}
                  <span className={styles.otherBody}>
                    <strong>{o.city}</strong>
                    {o.photoCity && <small>Photo: {o.photoCity} clinic</small>}
                    <small>{o.addr}</small>
                    <span className={styles.otherPhone}>{o.phone}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    <PageFaq questions={branchPageFaqs(b)} topic={b.city+" clinic"} />
    </>
  );
}
