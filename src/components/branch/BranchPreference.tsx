"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { branchList, DEFAULT_BRANCH } from "@/data/branches";
import { explicitBranchSlug, isBranchCity, activeBranchPreference } from "@/lib/branch-default";
import type { BranchSlug } from "@/types";

const BranchPreference = createContext<{ activeBranch: BranchSlug; chooseBranch: (slug: BranchSlug) => void }>({
  activeBranch: DEFAULT_BRANCH, chooseBranch: () => {},
});

export function BranchPreferenceProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const explicit = explicitBranchSlug(pathname);
  const [geo, setGeo] = useState<BranchSlug | null>(null);
  const [manual, setManual] = useState<{ path: string; slug: BranchSlug } | null>(null);
  const activeBranch = activeBranchPreference(pathname, explicit, manual, geo, DEFAULT_BRANCH);
  useEffect(() => {
    if (explicit || geo || manual) return;
    const controller = new AbortController();
    fetch("/api/branch-default", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (controller.signal.aborted || !isBranchCity(result?.branch)) return;
        const found = branchList.find(b => b.city === result.branch);
        if (found) setGeo(found.slug);
      }).catch(() => {});
    return () => controller.abort();
  }, [explicit, geo, manual]);
  return <BranchPreference.Provider value={{ activeBranch, chooseBranch: slug => setManual({ path: pathname, slug }) }}>{children}</BranchPreference.Provider>;
}
export const useBranchPreference = () => useContext(BranchPreference);
