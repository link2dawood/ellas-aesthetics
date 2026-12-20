import type { Metadata } from "next";
import Link from "next/link";
import ReelFeed from "@/components/gallery/ReelFeed";
import { galleryReels } from "@/data/gallery";
import styles from "./reels.module.css";

export const metadata: Metadata = {
  title: "Clinic reels",
  description: "Watch Ella’s Aesthetics clinic treatment demonstrations in the on-site reel viewer.",
};

export default function ReelsPage() {
  return <section className={styles.viewer} aria-labelledby="reels-heading">
    <div className={`container ${styles.inner}`}>
      <header className={styles.heading}>
        <div><p className="eyebrow">Ella’s Aesthetics</p><h1 id="reels-heading">Clinic reels</h1></div>
        <Link href="/gallery" className="btn btn--onDark">Back to gallery</Link>
      </header>
      <p className={styles.note}>Likes and viewing status stay on this device.</p>
      <ReelFeed reels={galleryReels} />
    </div>
  </section>;
}
