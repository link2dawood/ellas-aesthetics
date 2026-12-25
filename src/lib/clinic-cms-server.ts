export function cmsConfig() {
  if (process.env.STAFF_CRM_ENABLED !== "1" || process.env.STAFF_CMS_ENABLED !== "1") return null;
  const url = process.env.STAFF_SUPABASE_URL ?? "";
  const key = process.env.STAFF_SUPABASE_PUBLISHABLE_KEY ?? "";
  const origin = process.env.STAFF_SITE_ORIGIN ?? "";
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) || !/^https:\/\/[a-z0-9.-]+$/.test(origin)) return null;
  return { url, key, origin };
}
export async function cmsRpc(config: NonNullable<ReturnType<typeof cmsConfig>>, fn: "cms_list" | "cms_change" | "cms_published", token?: string, body: object = {}) {
  const result = await fetch(config.url + "/rest/v1/rpc/" + fn, {
    method: "POST", headers: { apikey: config.key, ...(token ? { Authorization: "Bearer " + token } : {}), "Content-Type": "application/json" },
    body: JSON.stringify(body), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (!result.ok) throw new Error("CMS request unavailable");
  return result.json() as Promise<unknown>;
}
