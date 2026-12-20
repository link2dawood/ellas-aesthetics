"use client";

import { useEffect, useRef, useState } from "react";
import { type GalleryReel } from "@/data/gallery";
import Icon from "@/components/ui/Icon";
import { reelShareUrl } from "@/lib/gallery";
import styles from "./ReelFeed.module.css";

function readFlag(key: string) {
  try { return window.localStorage.getItem(key) === "1"; } catch { return false; }
}

function saveFlag(key: string, value: boolean) {
  try {
    if (value) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
  } catch { /* Playback still works if device storage is unavailable. */ }
}

function Reel({ reel }: { reel: GalleryReel }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reelRef = useRef<HTMLElement>(null);
  const keys = { like: `ellas-gallery:${reel.id}:like`, viewed: `ellas-gallery:${reel.id}:viewed` };
  const [liked, setLiked] = useState(false);
  const [viewed, setViewed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const userPaused = useRef(false);
  const [message, setMessage] = useState("");
  const [shareLink, setShareLink] = useState("");

  useEffect(() => {
    setLiked(readFlag(keys.like));
    setViewed(readFlag(keys.viewed));
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    const syncPlayback = () => {
      if (!inView || document.hidden || reducedMotion.matches || userPaused.current) {
        video.pause();
        return;
      }
      if (video.paused && video.muted) {
        void video.play().catch(() => { /* The focused play target remains available. */ });
      }
    };
    const feed = video.closest("[data-reel-feed]");
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          inView = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.72);
          syncPlayback();
        }, { root: feed, threshold: 0.72 })
      : null;
    observer?.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", syncPlayback);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      reducedMotion.removeEventListener("change", syncPlayback);
    };
  }, [keys.like, keys.viewed]);

  function played() {
    setPlaying(true);
    setMessage("");
    const otherVideos = reelRef.current?.closest("[data-reel-feed]")?.querySelectorAll("video");
    otherVideos?.forEach(video => { if (video !== videoRef.current) video.pause(); });
  }

  function markViewed() {
    if ((videoRef.current?.currentTime ?? 0) < 0.5 || viewed) return;
    setViewed(true);
    saveFlag(keys.viewed, true);
  }

  function toggleLike() {
    setLiked(!liked);
    saveFlag(keys.like, !liked);
  }

  async function share() {
    const url = reelShareUrl(window.location.origin, reel.id);
    setShareLink("");
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: reel.title, url });
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      setShareLink(url);
      setMessage("Copy the reel link below.");
    }
  }

  return (
    <article id={reel.id} ref={reelRef} className={styles.reel} aria-labelledby={`${reel.id}-title`}>
      <video
        ref={videoRef} src={reel.src} poster={reel.poster}
        playsInline muted={muted} loop preload="none"
        aria-labelledby={`${reel.id}-title`} aria-describedby={`${reel.id}-description`}
        onPlay={played} onPause={() => setPlaying(false)}
        onTimeUpdate={markViewed}
      >
        Your browser does not support this video.
      </video>

      <button type="button" className={styles.toggle}
        aria-label={playing ? "Pause reel" : "Play reel"}
        onClick={() => {
          const video = videoRef.current;
          if (!video) return;
          userPaused.current = !video.paused;
          if (userPaused.current) video.pause();
          else void video.play().catch(() => setMessage("Couldn’t play this reel."));
        }}>
        {!playing && <span className={styles.glyph} aria-hidden="true"><Icon name="play" size={32} /></span>}
      </button>

      <div className={styles.overlay}>
        <div className={styles.info}>
          <h2 id={`${reel.id}-title`}>{reel.title}</h2>
          <p id={`${reel.id}-description`}>{reel.description}</p>
          {viewed && <small>Viewed on this device</small>}
          <small role="status" className={styles.status}>{message}</small>
          {shareLink && <label className={styles.share}>Reel link
            <input type="url" readOnly value={shareLink} onFocus={event => event.currentTarget.select()} />
          </label>}
        </div>
        <div className={styles.actions} role="group" aria-label="Reel actions">
          <button type="button" onClick={toggleLike} aria-pressed={liked}
            aria-label={liked ? "Unlike reel on this device" : "Like reel on this device"}>
            <Icon name="heart" size={22} />
          </button>
          <button type="button" onClick={() => void share()} aria-label="Share reel">
            <Icon name="share" size={22} />
          </button>
          {reel.hasAudio && <button type="button" onClick={() => setMuted(!muted)}
            aria-label={muted ? "Unmute reel" : "Mute reel"}>{muted ? "Sound off" : "Sound on"}</button>}
        </div>
      </div>
    </article>
  );
}

export default function ReelFeed({ reels }: { reels: readonly GalleryReel[] }) {
  return <div className={styles.feed} data-reel-feed>
    {reels.map(reel => <Reel reel={reel} key={reel.id} />)}
  </div>;
}
