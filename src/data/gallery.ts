import type { BranchSlug } from "@/types";

export interface GalleryPhoto {
  id: string;
  title: string;
  alt: string;
  src: string;
  width: number;
  height: number;
  branch?: BranchSlug;
  position?: string;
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
  { id: "multan-clinic-reception", branch: "multan", title: "Multan clinic reception", alt: "Ella’s Aesthetics reception desk and arched doorway in Multan.", src: "/media/clinic-multan-reception.webp", width: 1420, height: 900 },
  { id: "multan-gbp-exterior", branch: "multan", title: "Multan clinic entrance", alt: "Illuminated Ella’s Aesthetics sign above the clinic entrance and stairs in Multan.", src: "/media/multan-gbp-exterior.webp", width: 765, height: 1020, position: "center 31%" },
  { id: "multan-gbp-reception", branch: "multan", title: "Multan reception and seating", alt: "Multan clinic reception area with an arched doorway and blue seating.", src: "/media/multan-gbp-reception.webp", width: 1360, height: 1020, position: "center" },
  { id: "multan-gbp-reception-wide", branch: "multan", title: "Multan waiting area", alt: "Wide view of the Multan clinic waiting area and reception desk.", src: "/media/multan-gbp-reception-wide.webp", width: 1360, height: 1020, position: "center top" },
  { id: "multan-gbp-interior", branch: "multan", title: "Multan clinic interior", alt: "Interior hallway at Ella’s Multan with brown panelling, wall lighting and a seating area.", src: "/media/multan-gbp-interior.webp", width: 765, height: 1020, position: "center" },
  { id: "multan-gbp-corridor", branch: "multan", title: "Multan clinic corridor", alt: "A warmly lit corridor in the Multan clinic.", src: "/media/multan-gbp-corridor.webp", width: 765, height: 1020, position: "center" },
  { id: "multan-gbp-equipment", branch: "multan", title: "Multan clinic equipment", alt: "A treatment device in a room at Ella’s Multan clinic.", src: "/media/multan-gbp-equipment.webp", width: 765, height: 1020, position: "center" },
  { id: "karachi-clinic-reception", branch: "karachi", title: "Karachi clinic reception", alt: "Ella’s Aesthetics reception below the illuminated clinic logo in Karachi.", src: "/media/clinic-karachi-reception.webp", width: 640, height: 800 },
  { id: "karachi-gbp-exterior", branch: "karachi", title: "Karachi clinic exterior", alt: "Illuminated Ella’s clinic signage on the exterior of the Karachi building.", src: "/media/karachi-gbp-exterior.webp", width: 574, height: 1020, position: "center 38%" },
  { id: "karachi-gbp-reception", branch: "karachi", title: "Karachi reception", alt: "Daylit reception desk and waiting chairs at Ella’s Karachi clinic.", src: "/media/karachi-gbp-reception.webp", width: 1360, height: 765, position: "center" },
  { id: "karachi-gbp-waiting-room", branch: "karachi", title: "Karachi waiting room", alt: "Bright reception lounge and upholstered chairs in the Karachi clinic.", src: "/media/karachi-gbp-waiting-room.webp", width: 1360, height: 1020, position: "center" },
  { id: "karachi-gbp-seating", branch: "karachi", title: "Karachi waiting area", alt: "Upholstered waiting-room armchairs inside Ella’s Karachi clinic.", src: "/media/karachi-gbp-seating.webp", width: 765, height: 1020, position: "center" },
  { id: "karachi-gbp-interior", branch: "karachi", title: "Karachi clinic interior", alt: "An arched alcove with a chair in the Karachi clinic.", src: "/media/karachi-gbp-interior.webp", width: 765, height: 1020, position: "center" },
  { id: "karachi-gbp-corridor", branch: "karachi", title: "Karachi clinic corridor", alt: "Warm-lit hallway with a waiting bench inside Ella’s Karachi clinic.", src: "/media/karachi-gbp-corridor.webp", width: 765, height: 1020, position: "center" },
  { id: "bahawalpur-storefront-9111", branch: "bahawalpur", title: "Bahawalpur exterior — front entrance", alt: "Front entrance and illuminated signage at Ella’s Bahawalpur clinic.", src: "/media/bahawalpur-storefront-9111.webp", width: 960, height: 1280, position: "center 40%" },
  { id: "bahawalpur-clinic-storefront", branch: "bahawalpur", title: "Bahawalpur storefront — full view", alt: "Full illuminated exterior of Ella’s Aesthetics Bahawalpur.", src: "/media/bahawalpur-storefront-9112.webp", width: 960, height: 1280, position: "center 39%" },
  { id: "bahawalpur-reception-wide", branch: "bahawalpur", title: "Bahawalpur reception — wide view", alt: "Wide view of the reception and seating in Ella’s Bahawalpur clinic.", src: "/media/clinic-bahawalpur-reception.webp", width: 1440, height: 1080, position: "center" },
  { id: "bahawalpur-storefront-9114", branch: "bahawalpur", title: "Bahawalpur storefront — street view", alt: "Ella’s Bahawalpur exterior, storefront signage and entrance.", src: "/media/bahawalpur-storefront-9114.webp", width: 960, height: 1280, position: "center 40%" },
  { id: "bahawalpur-storefront-9116", branch: "bahawalpur", title: "Bahawalpur storefront — evening view", alt: "Night-time view of the illuminated Bahawalpur clinic frontage.", src: "/media/bahawalpur-storefront-9116.webp", width: 960, height: 1280, position: "center 39%" },
  { id: "bahawalpur-storefront-9117", branch: "bahawalpur", title: "Bahawalpur storefront — entrance view", alt: "Another street-level view of the Bahawalpur clinic entrance.", src: "/media/bahawalpur-storefront-9117.webp", width: 960, height: 1280, position: "center 40%" },
  { id: "bahawalpur-reception-9118", branch: "bahawalpur", title: "Bahawalpur reception — front desk", alt: "Reception desk and ceiling branding inside Ella’s Bahawalpur clinic.", src: "/media/bahawalpur-reception-9118.webp", width: 960, height: 1280, position: "center 42%" },
  { id: "bahawalpur-clinic-reception", branch: "bahawalpur", title: "Bahawalpur clinic reception", alt: "Ella’s Aesthetics Bahawalpur reception, seating and illuminated ceiling logo.", src: "/media/clinic-bahawalpur-reception-2026.webp", width: 1280, height: 800 },
  { id: "bahawalpur-gbp-exterior", branch: "bahawalpur", title: "Bahawalpur clinic entrance", alt: "Illuminated Ella’s Aesthetics sign above the Bahawalpur clinic entrance.", src: "/media/bahawalpur-gbp-exterior.webp", width: 765, height: 1020, position: "center 28%" },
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
  {
    id: "laser-hair-removal-arm",
    title: "Laser hair removal for the arm",
    description: "A gloved clinician holds a laser hair-removal handpiece against the forearm in this silent clinic clip.",
    src: "/media/laser-hair-removal-arm.mp4",
    poster: "/media/laser-hair-removal-arm.jpg",
  },
  {
    id: "carbon-laser-neck",
    title: "Carbon laser for the neck",
    description: "A close-up shows a laser handpiece beside the back of the neck, where a carbon layer has been applied. This clip is silent.",
    src: "/media/carbon-laser-neck.mp4",
    poster: "/media/carbon-laser-neck.jpg",
  },
  {
    id: "hair-mesotherapy",
    title: "Hair mesotherapy",
    description: "This silent clinic clip shows a close-up of the scalp and the treatment instrument.",
    src: "/media/hair-mesotherapy.mp4",
    poster: "/media/hair-mesotherapy.jpg",
  },
  {
    id: "facial-laser-handpiece",
    title: "Facial laser hair removal",
    description: "A gloved clinician holds a white laser handpiece against the side of the face. The close-up highlights the equipment rather than the patient.",
    src: "/media/facial-laser-handpiece.mp4",
    poster: "/media/facial-laser-handpiece.jpg",
  },
  {
    id: "facial-laser-closeup",
    title: "Laser hair removal device close-up",
    description: "A second short clinic demonstration shows a laser handpiece at the side of the face. This clip is silent.",
    src: "/media/facial-laser-closeup.mp4",
    poster: "/media/facial-laser-closeup.jpg",
  },
  {
    id: "microneedling-device",
    title: "Microneedling treatment close-up",
    description: "A gloved clinician holds a microneedling pen beside the skin in this silent device-focused demonstration.",
    src: "/media/microneedling-device.mp4",
    poster: "/media/microneedling-device.jpg",
  },
  {
    id: "hifu-treatment-device",
    title: "HIFU treatment close-up",
    description: "A gloved clinician holds a HIFU handpiece against the skin. This silent clip focuses on the instrument.",
    src: "/media/hifu-treatment-device.mp4",
    poster: "/media/hifu-treatment-device.jpg",
  },
  {
    id: "hydrafacial-device-detail",
    title: "HydraFacial session: device detail",
    description: "A short, silent close-up of a facial handpiece from Ella’s HydraFacial session footage. The crop focuses on the instrument and does not show the patient's face.",
    src: "/media/hydrafacial-device-detail.mp4",
    poster: "/media/hydrafacial-device-detail.jpg",
  },
  {
    id: "clinic-equipment-detail",
    title: "Clinic equipment: PRP and Carbon Laser",
    description: "Two brief equipment close-ups from Ella’s PRP and Carbon Laser footage, slowed for visibility. This is an equipment montage, not a full procedure demonstration.",
    src: "/media/clinic-equipment-detail.mp4",
    poster: "/media/clinic-equipment-detail.jpg",
  },
];
