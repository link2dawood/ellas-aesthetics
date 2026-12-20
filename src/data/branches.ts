import type { Branch, BranchSlug } from "@/types";

export const DEFAULT_BRANCH: BranchSlug = "multan";

export const branches: Record<BranchSlug, Branch> = {
  multan: {
    slug: "multan",
    city: "Multan",
    main: true,
    addr:
      "Chungi No. 6, Bosan Road, near Mashallah Electronics, North Gulgasht Colony, Multan 60000",
    gaddr:
      "Chungi no 6, Bosan Rd, near Mashallah Electronics, North Gulgasht Colony, Multan, 60000, Pakistan",
    phone: "0300 0557102",
    tel: "tel:+923000557102",
    rating: "4.7 ★ · 737 Google reviews",
    ratingValue: "4.7",
    reviewCount: 737,
    plus: "6FJH+8W Multan",
    map: "https://maps.app.goo.gl/nSa7XMANdWzP9YbY7",
    mapShort: "maps.app.goo.gl/nSa7XMANdWzP9YbY7",
    dir: "https://www.google.com/maps/dir/?api=1&destination=Ella%27s+Aesthetics+Multan%2C+Chungi+No.+6%2C+Bosan+Road%2C+near+Mashallah+Electronics%2C+North+Gulgasht+Colony%2C+Multan+60000",
    ig: "ellas_aesthetics_pakistan",
    igUrl: "https://www.instagram.com/ellas_aesthetics_pakistan",
    photo: "/images/reception-arch.jpg",
  },
  karachi: {
    slug: "karachi",
    city: "Karachi",
    main: false,
    addr:
      "100-C, 11th Commercial Street, Khayaban-e-Ittehad, DHA Phase II Extension, Karachi 75500",
    gaddr:
      "100C, 11th Commercial Street, Khayaban-e-Ittehad, Karachi, D.H.A Phase II Extension Phase 2 Commercial Area Defence Housing Authority, Karachi, 75500, Pakistan",
    phone: "0300 0557101",
    tel: "tel:+923000557101",
    rating: "4.7 ★ · 494 Google reviews",
    ratingValue: "4.7",
    reviewCount: 494,
    plus: "R3JF+QF Karachi",
    map: "https://maps.app.goo.gl/yHE7YxaCiZFfnyxc6",
    mapShort: "maps.app.goo.gl/yHE7YxaCiZFfnyxc6",
    dir: "https://www.google.com/maps/dir/?api=1&destination=Ella%27s+Aesthetics+Karachi%2C+100-C%2C+11th+Commercial+Street%2C+Khayaban-e-Ittehad%2C+DHA+Phase+II+Extension%2C+Karachi+75500",
    ig: "ellas_aesthetics_karachi",
    igUrl: "https://www.instagram.com/ellas_aesthetics_karachi",
    photo: "/images/reception-desk.jpg",
  },
  bahawalpur: {
    slug: "bahawalpur",
    city: "Bahawalpur",
    main: false,
    addr: "Dubai Chowk, beside 14 Street Pizza, Sadiq Colony, Bahawalpur 63100",
    gaddr:
      "Dubai chowk, beside 14 Street pizza, Sadiq Colony, Bahawalpur, 63100, Pakistan",
    phone: "0300 0557103",
    tel: "tel:+923000557103",
    rating: "4.8 ★ · 374 Google reviews",
    ratingValue: "4.8",
    reviewCount: 374,
    plus: "9MP7+59 Bahawalpur",
    map: "https://maps.app.goo.gl/MoLGJeGCy2ToqH6G6",
    mapShort: "maps.app.goo.gl/MoLGJeGCy2ToqH6G6",
    dir: "https://www.google.com/maps/dir/?api=1&destination=Ella%27s+Aesthetics+Bahawalpur%2C+Dubai+Chowk%2C+beside+14+Street+Pizza%2C+Sadiq+Colony%2C+Bahawalpur+63100",
    ig: "ellas_aesthetics_bahawalpur",
    igUrl: "https://www.instagram.com/ellas_aesthetics_bahawalpur",
    // The source site shows a placeholder here — no Bahawalpur photo was supplied.
    photo: null,
  },
};

export const branchList: Branch[] = [
  branches.multan,
  branches.karachi,
  branches.bahawalpur,
];

export const branchSlugs: BranchSlug[] = ["multan", "karachi", "bahawalpur"];

export function getBranch(slug: string): Branch | undefined {
  return branchSlugs.includes(slug as BranchSlug)
    ? branches[slug as BranchSlug]
    : undefined;
}
