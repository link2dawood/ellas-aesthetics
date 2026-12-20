const cities = ["Karachi", "Multan", "Bahawalpur"] as const;

export type BranchCity = typeof cities[number];

export function isBranchCity(city: unknown): city is BranchCity {
  return cities.some(supported => supported === city);
}

export function resolveBranchCity(city: string | null, country: string | null): BranchCity | null {
  if (!city || city.length > 100 || country?.trim().toUpperCase() !== "PK") return null;
  try {
    const decoded = decodeURIComponent(city).trim().toLowerCase();
    return cities.find(supported => supported.toLowerCase() === decoded) ?? null;
  } catch {
    return null;
  }
}

export function suggestedBranch(
  current: string, candidate: unknown, explicit: boolean, touched: boolean,
): string {
  return !explicit && !touched && isBranchCity(candidate) ? candidate : current;
}

export function explicitBranchSlug(pathname: string): "karachi" | "multan" | "bahawalpur" | null {
  const match = /^\/branches\/(karachi|multan|bahawalpur)\/?$/.exec(pathname);
  const slug = match?.[1];
  return slug === "karachi" || slug === "multan" || slug === "bahawalpur" ? slug : null;
}
