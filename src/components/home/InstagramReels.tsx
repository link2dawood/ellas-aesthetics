import Link from "next/link";
import Icon from "@/components/ui/Icon";
import GalleryReelPreview from "@/components/gallery/GalleryReelPreview";
import { galleryReels } from "@/data/gallery";
import { instagramReels, site } from "@/data/site";
import styles from "./InstagramReels.module.css";

export default function InstagramReels() {
  return (
    <section className="section section--soft">
      <div className="container">
        <div className={styles.head}>
          <div className="section-head">
            <p className="eyebrow">Clinic reels</p>
            <h2>See it in action</h2>
            <p>
              Watch short treatment demonstrations without leaving our site.
            </p>
          </div>
          <a
            href={site.instagramUrl}
            className="btn btn--ghost"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="instagram" size={16} /> Follow us on Instagram
          </a>
        </div>

        <ul className={styles.grid}>
          {galleryReels.slice(0, 3).map(reel => <li key={reel.id}><GalleryReelPreview reel={reel} destination="gallery" /></li>)}
        </ul>
        <div className={styles.links}><Link href="/gallery" className="btn btn--ghost">Explore the clinic gallery</Link></div>
        <p>More clinic updates on Instagram:{" "}
          {instagramReels.map(r => <a key={r.handle} href={r.url} target="_blank" rel="noopener noreferrer">{r.caption}</a>)}
        </p>
      </div>
    </section>
  );
}
