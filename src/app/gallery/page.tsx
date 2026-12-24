import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import { pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import GalleryReelPreview from "@/components/gallery/GalleryReelPreview";
import { galleryPhotos, galleryReels } from "@/data/gallery";
import styles from "./gallery.module.css";

export const metadata: Metadata = pageSeo("/gallery");

export default function GalleryPage() {
  return (
    <>
      <section className={styles.intro}>
        <div className="container">
          <p className="eyebrow">Ella’s Aesthetics</p>
          <h1>Clinic gallery</h1>
          <p>See our clinics and watch short treatment demonstrations.</p>
        </div>
      </section>
      <section className="section" aria-labelledby="reels-title">
        <div className={`container ${styles.content}`}>
          <div className="section-head">
            <h2 id="reels-title">Reels</h2>
            <p>Treatment clips play automatically as you scroll. Open any reel for the full viewer.</p>
          </div>
          <ul className={styles.photos}>{galleryReels.map(reel => <li key={reel.id}><GalleryReelPreview reel={reel} /></li>)}</ul>
        </div>
      </section>
      {galleryPhotos.length > 0 && (
        <section className="section section--soft" aria-labelledby="photos-title">
          <div className="container">
            <div className="section-head"><h2 id="photos-title">Photos</h2></div>
            <ul className={styles.photos}>
              {galleryPhotos.map(photo => <li key={photo.id} id={photo.id}>
                <figure>
                  <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="(max-width: 700px) 100vw, 33vw" />
                  <figcaption>{photo.title}</figcaption>
                </figure>
              </li>)}
            </ul>
          </div>
        </section>
      )}
      <section className="section" aria-label="Appointments">
        <div className="container"><Link href="/book" className="btn btn--primary">Book an appointment</Link></div>
      </section>
    <PageFaq questions={pageFaqs.gallery} />
    </>
  );
}
