export interface GalleryPhoto {
  id: string;
  title: string;
  alt: string;
  src: string;
  width: number;
  height: number;
}

export interface GalleryReel {
  id: string;
  title: string;
  description: string;
  src: string;
  poster: string;
  hasAudio?: boolean;
}

export const galleryPhotos: readonly GalleryPhoto[] = [
  {
    id: "carbon-laser-hands-photo",
    title: "Carbon laser for hands — from the clinic video",
    alt: "Still of a gloved clinician holding a laser device above hands prepared for treatment.",
    src: "/media/carbon-laser-hands.jpg",
    width: 540,
    height: 696,
  },
];

export const galleryReels: readonly GalleryReel[] = [
  {
    id: "carbon-laser-hands",
    title: "Carbon laser for hands",
    description: "A short, silent demonstration of the treatment on hands.",
    src: "/media/carbon-laser-hands.mp4",
    poster: "/media/carbon-laser-hands.jpg",
  },
];
