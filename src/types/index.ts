export type BranchSlug = "multan" | "karachi" | "bahawalpur";

export interface Branch {
  slug: BranchSlug;
  city: string;
  main: boolean;
  addr: string;
  gaddr: string;
  phone: string;
  tel: string;
  plus: string;
  map: string;
  mapShort: string;
  dir: string;
  ig: string;
  igUrl: string;
  photo: string | null;
  photoCity?: string;
  photoAlt?: string;
  photoPosition?: string;
}

export type TreatmentSlug =
  | "laser" | "carbon" | "hydrafacial" | "peels" | "prp"
  | "fillers" | "drips" | "fat" | "other";

export type TreatmentCategory = "Laser" | "Skin" | "Injectables" | "Wellness";
export type TreatmentIcon = "laser" | "facial" | "skin" | "prp";

export interface TreatmentOption {
  name: string;
}

export interface Treatment {
  slug: TreatmentSlug;
  name: string;
  category: TreatmentCategory;
  icon: TreatmentIcon;
  lead: string;
  approvedImage?: { src: string; alt: string; position?: string; illustrative?: boolean };
  items: TreatmentOption[];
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
