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
  { id: "multan-clinic-reception", title: "Multan clinic reception", alt: "Ella’s Aesthetics reception desk and arched doorway in Multan.", src: "/media/clinic-multan-reception.webp", width: 1420, height: 900 },
  { id: "karachi-clinic-reception", title: "Karachi clinic reception", alt: "Ella’s Aesthetics reception below the illuminated clinic logo in Karachi.", src: "/media/clinic-karachi-reception.webp", width: 640, height: 800 },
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
    description: "A gloved clinician passes a laser handpiece over hands prepared with a carbon layer. This is a silent treatment demonstration.",
    src: "/media/carbon-laser-hands.mp4",
    poster: "/media/carbon-laser-hands.jpg",
  },
];
