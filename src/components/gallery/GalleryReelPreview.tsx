"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import type { GalleryReel } from "@/data/gallery";
import { shouldAutoplayReel } from "@/lib/reel-playback";
import styles from "./GalleryReelPreview.module.css";

export default function GalleryReelPreview({ reel, destination = "viewer" }: { reel: GalleryReel; destination?: "gallery" | "viewer" }) {
  const href = `/${destination === "gallery" ? "gallery" : "reels"}#${reel.id}`;
  const videoRef = useRef<HTMLVideoElement>(null);
  const manualPaused = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let alive = true;
    video.defaultMuted = true;
    video.muted = true;
    const shouldPlay = () => alive && shouldAutoplayReel(visible, document.hidden, motion.matches, manualPaused.current);
    const sync = () => {
      if (!shouldPlay()) { video.pause(); return; }
      if (video.paused) void video.play().then(() => {
        if (!shouldPlay()) video.pause();
      }).catch(() => { /* The manual play control remains available. */ });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry && entry.isIntersecting && entry.intersectionRatio >= 0.25;
      sync();
    }, { threshold: [0, 0.25] });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      alive = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      video.pause();
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      manualPaused.current = true;
      video.pause();
    } else {
      manualPaused.current = false;
      video.muted = true;
      void video.play().catch(() => { /* The full reel remains available. */ });
    }
  }

  return (
    <article id={reel.id} className={styles.tile}>
      <div className={styles.media}>
        <Link href={href} aria-label={`Open ${reel.title} in ${destination === "gallery" ? "gallery" : "reel viewer"}`} className={styles.videoLink}>
          <video ref={videoRef} src={reel.src} poster={reel.poster}
            muted playsInline loop preload="none"
            aria-label={reel.title}
            onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)} onError={() => setPlaying(false)}
          />
        </Link>
        <button type="button" className={styles.control}
          aria-label={`${playing ? "Pause" : "Play"} preview: ${reel.title}`}
          onClick={togglePlayback}>
          <Icon name={playing ? "pause" : "play"} size={19} />
        </button>
      </div>
      <Link href={href} className={styles.copy}>
        <strong>{reel.title}</strong>
        <span>{destination === "gallery" ? "View in gallery" : "Open reel"}</span>
      </Link>
    </article>
  );
}
