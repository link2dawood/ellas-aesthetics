import { pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import ReelFeed from "@/components/gallery/ReelFeed";
import { galleryReels } from "@/data/gallery";
import { site } from "@/data/site";
import { reviewSnapshotDate, reviewTotals } from "@/data/testimonials";
import styles from "./reels.module.css";

export const metadata: Metadata = pageSeo("/reels");

export default function ReelsPage() {
  return <section className={styles.viewer} data-immersive-reels aria-labelledby="reels-heading">
    <header className={styles.heading}>
      <h1 id="reels-heading">Clinic reels</h1>
      <div className={styles.headerActions}>
      <details className={styles.reelHelp}>
        <summary aria-label="Reels FAQs">FAQs</summary>
        <div className={styles.helpPanel} data-page-faq>
          <h2>Reels FAQs</h2>
          <h3>How do I play or change a reel?</h3><p>The visible reel starts automatically where supported. Tap to pause or resume and scroll or swipe to the next reel.</p>
          <h3>Are my likes and views public?</h3><p>No. Likes and viewed status stay on your device; they are not public counters.</p>
          <h3>How do I share a demonstration?</h3><p>Use its share button to copy or share the individual reel link.</p>
          <h3>About Ella’s Aesthetics</h3><p>Established {site.established}, three clinic locations, {reviewTotals.reviews.toLocaleString("en-US")} Google reviews and {reviewTotals.fiveStarReviews.toLocaleString("en-US")} five-star reviews across our branches (checked {reviewSnapshotDate}).</p>
          <Link href="/testimonials">Read client feedback →</Link>
          <Link href="/faq">All clinic FAQs →</Link>
        </div>
      </details>
      <Link href="/gallery" className={styles.close} aria-label="Back to gallery">
        <Icon name="close" size={22} />
      </Link>
      </div>
    </header>
    <ReelFeed reels={galleryReels} />
  </section>;
}
