"use client";

import { useEffect, useRef, useState } from "react";
import { type GalleryReel } from "@/data/gallery";
import Icon from "@/components/ui/Icon";
import { reelShareUrl } from "@/lib/gallery";
import { activeReelIndex, shouldAutoplayReel } from "@/lib/reel-playback";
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

function Reel({ reel, active }: { reel: GalleryReel; active: boolean }) {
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
  }, [keys.like, keys.viewed]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let live = true;
    if (!active) {
      video.pause();
      video.muted = true;
      setMuted(true);
      userPaused.current = false;
      return;
    }
    // Set the media property, not just the React attribute, before requesting play.
    video.defaultMuted = true;
    video.muted = true;
    setMuted(true);
    const syncPlayback = () => {
      if (!shouldAutoplayReel(active, document.hidden, reducedMotion.matches, userPaused.current)) {
        video.pause();
        return;
      }
      if (video.paused) void video.play().then(() => {
        if (!live || document.hidden || userPaused.current || reducedMotion.matches) video.pause();
      }).catch(() => { /* A visible play control remains available if blocked. */ });
    };
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", syncPlayback);
    return () => {
      live = false;
      video.pause();
      document.removeEventListener("visibilitychange", syncPlayback);
      reducedMotion.removeEventListener("change", syncPlayback);
    };
  }, [active]);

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
    <article id={reel.id} ref={reelRef} className={styles.reel} data-active-reel={active} aria-labelledby={`${reel.id}-title`}>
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
  const feedRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setActive(activeReelIndex(feed.clientHeight, feed.scrollTop, reels.length));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    // Gallery deep links open directly on their reel before autoplay begins.
    const hash = window.location.hash.slice(1);
    const index = reels.findIndex(reel => reel.id === hash);
    if (index >= 0) feed.scrollTo({ top: feed.clientHeight * index, behavior: "auto" });
    measure();
    feed.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    resize?.observe(feed);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      feed.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resize?.disconnect();
    };
  }, [reels]);
  return <div ref={feedRef} className={styles.feed} data-reel-feed>
    {reels.map((reel, index) => <Reel reel={reel} active={index === active} key={reel.id} />)}
  </div>;
}
