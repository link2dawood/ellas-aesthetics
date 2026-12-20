import { pageCanonical } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import ReelFeed from "@/components/gallery/ReelFeed";
import { galleryReels } from "@/data/gallery";
import styles from "./reels.module.css";

export const metadata: Metadata = {
  ...pageCanonical("/reels"),
  title: "Clinic reels",
  description: "Watch Ella’s Aesthetics clinic treatment demonstrations in the on-site reel viewer.",
};

export default function ReelsPage() {
  return <section className={styles.viewer} data-immersive-reels aria-labelledby="reels-heading">
    <header className={styles.heading}>
      <h1 id="reels-heading">Clinic reels</h1>
      <Link href="/gallery" className={styles.close} aria-label="Back to gallery">
        <Icon name="close" size={22} />
      </Link>
    </header>
    <ReelFeed reels={galleryReels} />
  </section>;
}
