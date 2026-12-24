import type { BranchSlug } from "@/types";

export interface DoctorProfile {
  id: string;
  name: string;
  designation: string;
  qualifications: readonly string[];
  branches: readonly BranchSlug[];
  portrait: { src: string; alt: string };
  bio?: string;
  registration?: { authority: string; number: string };
}

// Add only clinic-confirmed, current clinicians with verified credentials
// and a publication-approved portrait. Do not invent a team or a designation.
export const doctorProfiles: readonly DoctorProfile[] = [];
