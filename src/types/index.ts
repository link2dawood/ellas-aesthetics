export type BranchSlug = "multan" | "karachi" | "bahawalpur";

export interface Branch {
  slug: BranchSlug;
  city: string;
  main: boolean;
  addr: string;
  gaddr: string;
  phone: string;
  tel: string;
  rating: string;
  ratingValue: string;
  reviewCount: number;
  plus: string;
  map: string;
  mapShort: string;
  dir: string;
  ig: string;
  igUrl: string;
  photo: string | null;
}

export type TreatmentSlug =
  | "laser" | "carbon" | "hydrafacial" | "peels" | "prp"
  | "fillers" | "drips" | "fat" | "other";

export type TreatmentCategory = "Laser" | "Skin" | "Injectables" | "Wellness";
export type TreatmentIcon = "laser" | "facial" | "skin" | "prp";

export interface PriceItem {
  /** Treatment name */
  name: string;
  /** Regular price */
  regular: string;
  /** Offer price */
  offer: string;
  /** Percentage saved, e.g. "50%" */
  save: string;
}

export interface Treatment {
  slug: TreatmentSlug;
  name: string;
  category: TreatmentCategory;
  icon: TreatmentIcon;
  image: string;
  /** CSS object-position for the hero crop */
  position: string;
  lead: string;
  from: string;
  items: PriceItem[];
}

export interface BookingFields {
  name: string;
  phone: string;
  branch: string;
  treatment: string;
  date: string;
  time: string;
  notes: string;
}
