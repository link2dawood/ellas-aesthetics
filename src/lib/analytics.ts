// Deliberately exclude treatment, appointment and contact pages. Query strings,
// referrers, user input and treatment names must never reach Google telemetry.
const publicPages = new Set(["/", "/about", "/locations", "/services", "/faq", "/site-map", "/testimonials", "/blog", "/blogs"]);
export function analyticsPage(pathname: string): string | null {
  return publicPages.has(pathname) ? pathname : null;
}
export function analyticsMode(gtm: string | undefined, ga: string | undefined) {
  if (gtm && /^GTM-[A-Z0-9]+$/.test(gtm)) return { mode: "gtm" as const, id: gtm };
  if (ga && /^G-[A-Z0-9]+$/.test(ga)) return { mode: "ga4" as const, id: ga };
  return null;
}
export function analyticsFrame(path: string, mode: NonNullable<ReturnType<typeof analyticsMode>>) {
  if (!analyticsPage(path) || !(mode.mode === "gtm" ? /^GTM-[A-Z0-9]+$/.test(mode.id) : /^G-[A-Z0-9]+$/.test(mode.id))) return "";
  const location = JSON.stringify("https://www.ellasaesthetics.pk" + path);
  const page = JSON.stringify(path);
  const id = JSON.stringify(mode.id);
  const code = mode.mode === "gtm" ? `
    dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    dataLayer.push({event:'ellas_public_page_view',page_location:${location},page_path:${page},page_referrer:''});
    script.src='https://www.googletagmanager.com/gtm.js?id='+${id};
  ` : `
    gtag('js',new Date());
    gtag('config',${id},{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,client_storage:'none',page_location:${location},page_referrer:''});
    gtag('event','page_view',{page_location:${location},page_path:${page},page_referrer:''});
    script.src='https://www.googletagmanager.com/gtag/js?id='+${id};
  `;
  return `<!doctype html><html><head><meta name="referrer" content="no-referrer"><script>
    window.dataLayer=[];function gtag(){dataLayer.push(arguments);}
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    var script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';${code}
    document.head.appendChild(script);
  </script></head><body></body></html>`;
}
