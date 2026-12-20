"use client";

import { useEffect, useRef, useState } from "react";
import { type GalleryReel } from "@/data/gallery";
import { reelShareUrl, seekTime } from "@/lib/gallery";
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
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [shareLink, setShareLink] = useState("");

  useEffect(() => {
    setLiked(readFlag(keys.like));
    setViewed(readFlag(keys.viewed));
    const video = videoRef.current;
    if (!video) return;
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          if (!entry?.isIntersecting || entry.intersectionRatio < 0.25) video.pause();
        }, { threshold: 0.25 })
      : null;
    observer?.observe(video);
    const onVisibility = () => { if (document.hidden) video.pause(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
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
      <div className={styles.screen}>
        <video
          ref={videoRef} src={reel.src} poster={reel.poster}
          controls playsInline muted={muted} preload="none"
          aria-labelledby={`${reel.id}-title`} aria-describedby={`${reel.id}-description`}
          onLoadedMetadata={() => setReady(true)}
          onPlay={played} onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={markViewed}
          onVolumeChange={() => setMuted(videoRef.current?.muted ?? true)}
        >
          Your browser does not support this video.
        </video>
      </div>
      <div className={styles.info}>
        <h3 id={`${reel.id}-title`}>{reel.title}</h3>
        <p id={`${reel.id}-description`}>{reel.description}</p>
        {viewed && <small>Viewed on this device</small>}
        <div className={styles.controls} role="group" aria-label={`Playback controls: ${reel.title}`}>
          <button type="button" onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            if (!video.paused) video.pause();
            else void video.play().catch(() => setMessage("Couldn’t play this reel."));
          }}>{playing ? "Pause" : "Play"}</button>
          {[-10, 10].map(delta => (
            <button key={delta} type="button" disabled={!ready}
              aria-label={delta < 0 ? "Back 10 seconds" : "Forward 10 seconds"}
              onClick={() => {
                const video = videoRef.current;
                if (video) video.currentTime = seekTime(video.currentTime, delta, video.duration);
              }}>{delta < 0 ? "−10 s" : "+10 s"}</button>
          ))}
          <button type="button" disabled={!ready} onClick={() => {
            const video = videoRef.current;
            if (video) { video.pause(); video.currentTime = 0; }
          }}>Stop &amp; reset</button>
          {reel.hasAudio && <button type="button" onClick={() => setMuted(!muted)}>{muted ? "Unmute" : "Mute"}</button>}
        </div>
        <div className={styles.controls} role="group" aria-label={`Reel actions: ${reel.title}`}>
          <button type="button" onClick={toggleLike} aria-pressed={liked}>{liked ? "Liked on this device" : "Like"}</button>
          <button type="button" onClick={() => void share()}>Share reel</button>
        </div>
        <small role="status">{message}</small>
        {shareLink && <label className={styles.share}>Reel link
          <input type="url" readOnly value={shareLink} onFocus={event => event.currentTarget.select()} />
        </label>}
      </div>
    </article>
  );
}

export default function ReelFeed({ reels }: { reels: readonly GalleryReel[] }) {
  return <div className={styles.feed} data-reel-feed>
    {reels.map(reel => <Reel reel={reel} key={reel.id} />)}
  </div>;
}
