"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { GalleryPhoto } from "@/data/gallery";
import { nextPhotoIndex } from "@/lib/photo-viewer";
import styles from "./ClinicPhotoGrid.module.css";

function Arrow({ direction }: { direction: "left" | "right" }) {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>;
}

export default function ClinicPhotoGrid({ photos }: { photos: readonly GalleryPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const isOpen = index !== null;
  const photo = index === null ? undefined : photos[index];

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isOpen]);

  function openPhoto(position: number, button: HTMLButtonElement) {
    opener.current = button;
    setIndex(position);
    dialog.current?.showModal();
  }

  function move(direction: -1 | 1) {
    setIndex(current => current === null ? null : nextPhotoIndex(current, direction, photos.length));
  }

  function closeViewer() { dialog.current?.close(); }

  return (
    <>
      <ul className={styles.grid} data-clinic-photo-grid>
        {photos.map((photo, position) => (
          <li key={photo.id} id={photo.id}>
            <figure>
              <button type="button" className={styles.thumbnail} aria-label={`View photo: ${photo.title}`} aria-haspopup="dialog" onClick={event => openPhoto(position, event.currentTarget)}>
                <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height}
                  sizes="(max-width: 700px) 92vw, (max-width: 1100px) 48vw, 33vw"
                  style={{ objectPosition: photo.position ?? "center" }} />
                <span className={styles.expand} aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" /></svg></span>
              </button>
              <figcaption>{photo.title}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className={styles.viewer} aria-label="Clinic photo viewer"
        onClose={() => { setIndex(null); touchStart.current = null; opener.current?.focus({ preventScroll: true }); }}
        onClick={event => { if (event.target === event.currentTarget) closeViewer(); }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        <div className={styles.viewerContent}>
          <div className={styles.toolbar}>
            <span className={styles.counter} aria-live="polite">{index === null ? "" : `${index + 1} / ${photos.length}`}</span>
            <button type="button" className={styles.control} onClick={closeViewer} aria-label="Close photo viewer"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
          </div>
          {photo && <>
            <div className={styles.stage} onTouchStart={event => {
              const start = event.touches[0];
              if (event.touches.length === 1 && start) touchStart.current = { x: start.clientX, y: start.clientY };
              else touchStart.current = null;
            }} onTouchCancel={() => { touchStart.current = null; }} onTouchEnd={event => {
              const start = touchStart.current; touchStart.current = null;
              const end = event.changedTouches[0];
              if (!start || !end) return;
              const dx = end.clientX - start.x, dy = end.clientY - start.y;
              if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
            }}>
              <button type="button" className={`${styles.control} ${styles.prev}`} onClick={() => move(-1)} aria-label="Previous photo" disabled={photos.length < 2}><Arrow direction="left" /></button>
              <div className={styles.fullImage}>
                <Image key={photo.id} src={photo.src} alt={photo.alt} fill sizes="(max-width: 700px) 100vw, 80vw" draggable={false} />
              </div>
              <button type="button" className={`${styles.control} ${styles.next}`} onClick={() => move(1)} aria-label="Next photo" disabled={photos.length < 2}><Arrow direction="right" /></button>
            </div>
            <div className={styles.caption} aria-live="polite" aria-atomic="true">
              <h3>{photo.title}</h3><p>{photo.alt}</p>
            </div>
          </>}
        </div>
      </dialog>
    </>
  );
}
