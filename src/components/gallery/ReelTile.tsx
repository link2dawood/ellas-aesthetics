import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import type { GalleryReel } from "@/data/gallery";
import styles from "./ReelTile.module.css";

export default function ReelTile({ reel, legacyAnchor = false, destination = "viewer" }: { reel: GalleryReel; legacyAnchor?: boolean; destination?: "gallery" | "viewer" }) {
  return (
    <Link href={`/${destination === "gallery" ? "gallery" : "reels"}#${reel.id}`} id={legacyAnchor ? reel.id : undefined} className={styles.tile}>
      <span className={styles.poster}>
        <Image src={reel.poster} alt="" fill sizes="(max-width: 700px) 92vw, 19rem" />
        <span className={styles.play} aria-hidden="true"><Icon name="play" size={20} /></span>
      </span>
      <span className={styles.copy}>
        <strong>{reel.title}</strong>
        <span>{destination === "gallery" ? "View in gallery" : "Watch reel"}</span>
      </span>
    </Link>
  );
}
