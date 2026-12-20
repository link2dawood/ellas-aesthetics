"use client";

import { useEffect, useRef, useState } from "react";
import { backgroundMotionAllowed } from "@/lib/gallery";
import styles from "./Hero.module.css";

type Connection = EventTarget & { saveData?: boolean };

export default function HeroBackground() {
  const layer = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [automaticPlayback, setAutomaticPlayback] = useState(true);

  useEffect(() => {
    const target = layer.current;
    if (!target || !("IntersectionObserver" in window)) return;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const preferences = () => {
      const enabled = backgroundMotionAllowed(motionQuery.matches, connection?.saveData);
      setAllowed(enabled);
      if (!enabled) {
        videoRef.current?.pause();
        setHasStarted(false);
        setPlaying(false);
      }
    };
    preferences();
    motionQuery.addEventListener("change", preferences);
    connection?.addEventListener("change", preferences);

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.3));
    }, { threshold: 0.3 });
    observer.observe(target);

    const visibility = () => setPageVisible(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      motionQuery.removeEventListener("change", preferences);
      connection?.removeEventListener("change", preferences);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (allowed && visible && pageVisible) setHasStarted(true);
  }, [allowed, visible, pageVisible]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!visible || !pageVisible || pausedByUser || !allowed) {
      video.pause();
      return;
    }
    if (automaticPlayback && video.paused) {
      video.muted = true;
      void video.play().catch((error: unknown) => {
        if (!(error instanceof Error) || error.name !== "AbortError") setAutomaticPlayback(false);
      });
    }
  }, [allowed, visible, pageVisible, pausedByUser, hasStarted, automaticPlayback]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      setPausedByUser(true);
      video.pause();
      return;
    }
    if (!visible || !pageVisible) return;
    setPausedByUser(false);
    setAutomaticPlayback(true);
    video.muted = true;
    void video.play().catch(() => setAutomaticPlayback(false));
  }

  return (
    <>
      <div ref={layer} className={styles.motionLayer} aria-hidden="true">
        {allowed && hasStarted && (
          <video
            ref={videoRef} src="/media/carbon-laser-hands.mp4" playsInline muted loop preload="none"
            className={styles.motionVideo} data-playing={playing}
            onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onError={() => { setPlaying(false); setAutomaticPlayback(false); }}
          />
        )}
      </div>
      {allowed && hasStarted && (
        <button type="button" className={styles.motionControl} onClick={togglePlayback}>
          {playing ? "Pause background" : "Play background"}
        </button>
      )}
    </>
  );
}
