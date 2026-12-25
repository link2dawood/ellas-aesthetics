const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const branches = ['multan', 'karachi', 'bahawalpur'];
const treatments = ['laser','carbon','hydrafacial','peels','prp','fillers','drips','fat','other'];
const cityTreatmentRoutes = ['laser', 'hydrafacial'].flatMap(treatment => branches.map(city => `treatments/${treatment}/${city}`));
const routes = ['site-map', 'faq', 'teen-care', 'doctors', 'testimonials', 'blog', 'blog/choose-best-aesthetic-clinic-multan', 'blog/skin-care-clinic-or-dermatologist-multan', 'blog/laser-hair-removal-consultation-multan', 'blog/multan-aesthetic-clinic-first-visit', ...cityTreatmentRoutes, 'index','services','gallery','reels','about','contact','locations','book','privacy-policy','terms-and-conditions', ...branches.map(x => 'branches/'+x), ...treatments.map(x => 'treatments/'+x)];
const built = name => fs.readFileSync(path.join('.next/server/app', name+'.html'),'utf8');
test('all public pages render without prices, placeholder reviews or old photos', () => {
  for (const route of routes) {
    const html = built(route);
    assert.match(html, /Ella.s Aesthetics/i, route);
    assert.doesNotMatch(html, /vercel/i, route);
    assert.doesNotMatch(html, /(?:\b(?:Rs\.?|PKR)\s*\d|[0-9]+\s*%\s*off|offer prices|Paste a real Google review here|\[Photo:|\/images\/)/i, route);
  }
});
test('all ten approved reels have local posters and videos, and Gallery and Reels embed them', () => {
  const { galleryReels } = load('src/data/gallery.ts');
  const viewer = built('reels');
  assert.deepEqual(galleryReels.map(r => r.id), [
    'carbon-laser-hands', 'laser-hair-removal-arm', 'carbon-laser-neck', 'hair-mesotherapy',
    'facial-laser-handpiece', 'facial-laser-closeup', 'microneedling-device', 'hifu-treatment-device',
    'hydrafacial-device-detail', 'clinic-equipment-detail',
  ]);
  for (const reel of galleryReels) {
    assert.match(reel.src, /^\/media\/[a-z0-9-]+\.mp4$/);
    assert.ok(fs.statSync('public'+reel.src).size < 4_000_000);
    assert.ok(fs.statSync('public'+reel.poster).size > 0);
    assert.ok(viewer.includes(reel.src));
    assert.ok(viewer.includes(reel.poster));
    assert.ok(built('gallery').includes('/reels#'+reel.id));
    assert.ok(built('gallery').includes(reel.src));
    for (const route of routes.filter(r => r !== 'reels' && r !== 'gallery')) {
      const isHomePreview = route === 'index' && galleryReels.slice(0, 3).some(item => item.id === reel.id);
      assert.equal(built(route).replace(/<script[\s\S]*?<\/script>/g, '').includes(reel.src), isHomePreview, route);
    }
  }
  assert.match(viewer, /<video[^>]*plays(?:I|i)nline[^>]*preload="none"/i);
  assert.doesNotMatch(viewer, /<video[^>]*\bcontrols\b/i);
  assert.doesNotMatch(viewer, /<video[^>]*autoplay/i);
});

function load(file, deps={}) {
  const mod = {exports:{}};
  const output = ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  new Function('module','exports','require',output)(mod,mod.exports,name =>{
    assert.ok(Object.hasOwn(deps, name), name);
    return deps[name];
  });
  return mod.exports;
}
test('booking drafts include the selected branch without sending a message', () => {
  const site = load('src/data/site.ts');
  const booking = load('src/lib/whatsapp.ts',{'@/data/site':site});
  for (const branch of ['Multan','Karachi','Bahawalpur']) {
    const url = new URL(booking.bookingWhatsAppLink({name:'Test',phone:'03001234567',branch,treatment:'Full Body Laser',date:'',time:'11 AM – 2 PM',notes:''}));
    assert.equal(url.hostname, 'wa.me');
    assert.equal(url.pathname, '/'+site.site.mainWhatsApp);
    assert.match(url.searchParams.get('text'),new RegExp('Branch: '+branch));
    assert.match(url.searchParams.get('text'),/Treatment: Full Body Laser/);
    assert.doesNotMatch(url.searchParams.get('text'), /\b(?:Rs|PKR)\s*\d/);
  }
});

test('Vercel branch suggestions accept only exact supported Pakistani cities', () => {
  const { resolveBranchCity, suggestedBranch } = load('src/lib/branch-default.ts');
  for (const city of ['Karachi','Multan','Bahawalpur']) {
    assert.equal(resolveBranchCity(city.toLowerCase(), 'pk'), city);
    assert.equal(suggestedBranch('Multan', city, false, false), city);
  }
  assert.equal(resolveBranchCity('%4Barachi', 'PK'), 'Karachi');
  for (const city of [null, '', 'Karachi Division', '%ZZ', 'Karachi,Multan', '__proto__', 'x'.repeat(101)]) {
    assert.equal(resolveBranchCity(city, 'PK'), null);
    assert.equal(suggestedBranch('Multan', city, false, false), 'Multan');
  }
  assert.equal(resolveBranchCity('Karachi', null), null);
  assert.equal(resolveBranchCity('Karachi', 'US'), null);
  assert.equal(suggestedBranch('Bahawalpur', 'Karachi', true, false), 'Bahawalpur');
  assert.equal(suggestedBranch('Karachi', 'Multan', false, true), 'Karachi');
});

test('the non-cached endpoint returns a suggestion only in the Vercel environment', async () => {
  const helpers = load('src/lib/branch-default.ts');
  const route = load('src/app/api/branch-default/route.ts', {'@/lib/branch-default': helpers});
  const request = new Request('https://example.com/api/branch-default', {
    headers: {'x-vercel-ip-country':'PK','x-vercel-ip-city':'BAHAWALPUR'},
  });
  const original = process.env.VERCEL;
  try {
    delete process.env.VERCEL;
    assert.deepEqual(await route.GET(request).json(), {branch:null});
    process.env.VERCEL = '1';
    const response = route.GET(request);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await response.json(), {branch:'Bahawalpur'});
  } finally {
    if (original === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = original;
  }
});

test('only valid explicit branch routes control the header default', () => {
  const { explicitBranchSlug } = load('src/lib/branch-default.ts');
  for (const slug of branches) {
    assert.equal(explicitBranchSlug('/branches/'+slug), slug);
    assert.equal(explicitBranchSlug('/branches/'+slug+'/'), slug);
  }
  for (const path of ['/', '/branches', '/branches/unknown', '/treatments/multan', '/branches/multan/other']) {
    assert.equal(explicitBranchSlug(path), null);
  }
});

test('gallery uses safe app-local deep links and clamps playback seeks', () => {
  const { reelShareUrl, seekTime } = load('src/lib/gallery.ts');
  assert.equal(reelShareUrl('https://ellasaesthetics.pk/some-route','carbon-laser-hands'), 'https://ellasaesthetics.pk/reels#carbon-laser-hands');
  assert.equal(seekTime(2, -10, 8), 0);
  assert.equal(seekTime(2, 10, 8), 8);
  assert.equal(seekTime(12, -10, 30), 2);
  assert.equal(seekTime(12, 10, NaN), 0);
  assert.match(built('gallery'), /id="carbon-laser-hands"/);
  assert.match(built('reels'), /Like reel on this device/);
  assert.equal((built('gallery').match(/<video\b/g)||[]).length,10);
  assert.match(built('gallery'), /aria-label="Play preview: Carbon laser for hands"/);
});

test('gallery media are unique named assets on this site', () => {
  const { galleryPhotos, galleryReels } = load('src/data/gallery.ts');
  const ids = [...galleryPhotos, ...galleryReels].map(asset => asset.id);
  assert.equal(ids.length, new Set(ids).size);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  for (const file of [...galleryPhotos.map(photo => photo.src), ...galleryReels.flatMap(reel => [reel.src, reel.poster])]) {
    assert.match(file, /^\/media\/[a-z0-9.-]+$/);
    assert.ok(fs.statSync('public'+file).size > 0, file);
  }
});

test('homepage hero opens with the supplied banner photo and preserves booking and treatment links', () => {
  const home = built('index');
  const hero = home.match(/<section[^>]+aria-labelledby="home-title"[\s\S]*?<\/section>/)?.[0];
  assert.ok(hero);
  assert.match(hero, /ellas-hero-banner-photo\.webp/);
  assert.ok(fs.statSync("public/media/ellas-hero-banner-photo.webp").size > 0);
  assert.match(hero, /href="\/services"/);
  assert.match(hero, /href="\/book"/);
  assert.doesNotMatch(hero, /<video|\.mp4|Pause background|Play background|Pause slides|Play slides|Watch the Carbon Laser reel|href="\/reels|Hero_motionLayer/);
  assert.match(hero, /Hero_scrim/);
  assert.doesNotMatch(hero, /clinic-hero-hands\.jpg/);
});

test('dedicated clinic pages have navigation, phone, maps and a booking form', () => {
  for (const path of ['/about','/contact','/locations','/book']) {
    assert.match(built('index'), new RegExp(`href="${path}"`), path);
  }
  assert.match(built('contact'), /href="tel:/);
  assert.match(built('contact'), /WhatsApp booking/);
  const locations = built('locations');
  for (const branch of branches) assert.match(locations, new RegExp(`href="/branches/${branch}"`));
  assert.match(locations, /https:\/\/www\.google\.com\/maps/);
  assert.match(built('book'), /<select[^>]*name="branch"/);
  assert.match(built('index'), /<select[^>]*name="branch"/);
});

test('services and treatment pages use only approved matching treatment photography', () => {
  const catalogue = built('services').replace(/<script[\s\S]*?<\/script>/g, '');
  const carbon = catalogue.match(/<section[^>]*id="carbon"[\s\S]*?<\/section>/)?.[0];
  assert.ok(carbon);
  assert.match(carbon, /ellas-carbon\.webp/);
  assert.doesNotMatch(catalogue.replace(carbon, ''), /carbon-laser-hands\.jpg|\/media\/icon-/);
  assert.match(built('treatments/carbon'), /data-has-image="true"/);
  const { treatmentList } = load('src/data/treatments.ts');
  const newArt = new Set(['laser', 'carbon', 'hydrafacial', 'prp', 'drips', 'other']);
  for (const item of treatmentList) {
    const { slug, approvedImage } = item;
    const page = built('treatments/'+slug).replace(/<script[\s\S]*?<\/script>/g, '');
    const service = catalogue.match(new RegExp('<section[^>]*id="'+slug+'"[\\s\\S]*?<\\/section>'))?.[0];
    assert.equal(approvedImage.src, '/media/treatments/'+(newArt.has(slug) ? 'ellas-' : '')+slug+'.webp');
    assert.equal(approvedImage.illustrative, true);
    assert.ok(fs.statSync('public'+approvedImage.src).size < 350_000, slug);
    const optimized = encodeURIComponent(approvedImage.src);
    assert.ok(service?.includes(optimized), slug);
    assert.ok(built("index").includes(optimized), slug);
    assert.match(page, /data-has-image="true"/);
    assert.match(page, /Illustrative photo/);
    assert.ok(page.includes(optimized), slug);
    assert.doesNotMatch(page, /carbon-laser-hands\.jpg|\/media\/icon-/);
  }
});

test('reel cards route to the immersive viewer with a return path and controls', () => {
  for (const route of ['index','treatments/carbon']) {
    assert.match(built(route), /href="\/gallery#carbon-laser-hands"/, route);
    const main = built(route).match(/<main[^>]*>[\s\S]*?<\/main>/)?.[0];
    assert.ok(main, route);
    assert.doesNotMatch(main, /href="\/reels/, route);
    assert.match(built(route), /<footer[^>]*>[\s\S]*?href="\/reels"/, route);
  }
  assert.match(built('gallery'), /href="\/reels#carbon-laser-hands"/);
  const viewer = built('reels');
  assert.match(viewer, /aria-label="Back to gallery"[^>]*href="\/gallery"|href="\/gallery"[^>]*aria-label="Back to gallery"/);
  assert.match(viewer, /data-immersive-reels/);
  assert.match(viewer, /id="carbon-laser-hands"/);
  assert.match(viewer, /aria-describedby="carbon-laser-hands-description"/);
  assert.match(viewer, /hands prepared with a carbon layer.*silent treatment demonstration/);
  assert.doesNotMatch(viewer, /Back 10 seconds|Forward 10 seconds|Stop &amp; reset/);
  for (const text of ['aria-label="Play reel"', 'aria-label="Share reel"', 'aria-label="Like reel on this device"']) {
    assert.ok(viewer.includes(text), text);
  }
});

test('hero wraps navigation, distinguishes deliberate swipe from vertical scrolling, and links to real actions', () => {
  const { slideIndex, swipeDirection } = load('src/lib/carousel.ts');
  assert.equal(slideIndex(-1, 10), 9);
  assert.equal(slideIndex(10, 10), 0);
  assert.equal(swipeDirection(-70, 10), 1);
  assert.equal(swipeDirection(70, 10), -1);
  assert.equal(swipeDirection(20, 3), 0);
  assert.equal(swipeDirection(85, 90), 0);
  assert.match(built('index'), /aria-roledescription="carousel"/);
  assert.match(built('index'), /data-hero-navigation="side"/);
  assert.match(built('index'), /Previous slide/);
  assert.match(built('index'), /Next slide/);
  assert.match(built('index'), /Book Consultation/);
  const locations = built('locations');
  for (const branch of branches) assert.match(locations, new RegExp(`href="/branches/${branch}#book"`));
  assert.match(locations, /instagram\.com\/ellas_aesthetics_karachi/);
  assert.match(locations, /wa\.me\/923000557102\?text=/);
});

test('branch photos accurately represent each location without fallback', () => {
  const { branches } = load('src/data/branches.ts');
  for (const city of ['multan', 'karachi']) {
    const src = `/media/clinic-${city}-reception.webp`;
    assert.equal(branches[city].photo, src);
    for (const route of ['locations', 'gallery', 'branches/'+city]) {
      assert.ok(built(route).includes(src), route);
    }
  }
  assert.equal(branches.bahawalpur.photo, '/media/clinic-bahawalpur-reception-2026.webp');
  assert.equal(branches.bahawalpur.photoCity, undefined);
  assert.match(branches.bahawalpur.photoAlt, /Bahawalpur reception/);
  for (const route of ['index', 'locations', 'gallery', 'contact', 'branches/bahawalpur']) {
    assert.ok(built(route).includes(branches.bahawalpur.photo), route);
  }
  assert.doesNotMatch(built('branches/bahawalpur'), /Photo: (?:<!-- -->)?Multan(?:<!-- -->)? clinic/);
});

test('location cards keep clinic photos and omit the repeated branch logos', () => {
  for (const route of ['index', 'locations']) {
    const html = built(route);
    assert.match(html, /clinic-karachi-reception\.webp/);
    assert.match(html, /clinic-multan-reception\.webp/);
    assert.match(html, /clinic-bahawalpur-reception-2026\.webp/);
    assert.doesNotMatch(html, /branch-(?:karachi|multan|bahawalpur)\.svg/);
  }
});

test('home, treatments, branches and the other public pages have distinct canonical URLs', () => {
  for(const route of routes) {
    const url = 'https://www.ellasaesthetics.pk/' + (route === 'index' ? '' : route);
    const actual = built(route).match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.ok(actual, url);
    assert.equal(new URL(actual).href, url);
  }
});

test('home links to authentic Google reviews for all branches without self-review markup', () => {
  const home = built('index');
  for(const city of ['Multan','Karachi','Bahawalpur']) {
    assert.ok(home.includes(`Read ${city} clinic reviews on Google Maps`));
  }
  for(const uri of ['nSa7XMANdWzP9YbY7','yHE7YxaCiZFfnyxc6','MoLGJeGCy2ToqH6G6']) {
    assert.ok(home.includes('https://maps.app.goo.gl/'+uri));
  }
  for (const count of [781, 535, 414]) assert.match(home, new RegExp(count + '(?:<!-- -->)? Google Maps reviews'));
  assert.ok(home.includes('22 December 2026'));
  assert.ok(home.includes('Selected excerpts and summaries'));
  assert.equal((home.match(/data-review-index="\d+"/g)||[]).length,21);
  assert.equal((home.match(/Show testimonial group \d/g)||[]).length,3);
  for (const phrase of ['The staff was very cooperative, friendly, and professional.', 'The service was excellent, and the staff was highly professional.', 'The clinic itself was clean, well-maintained, and had a comfortable environment.', 'Previous testimonial', 'Next testimonial']) assert.ok(home.includes(phrase), phrase);
  assert.doesNotMatch(home, /"@type"\s*:\s*"(Review|AggregateRating)"/);
});

test('all branch pages show the shared WhatsApp booking number and retain local call links', () => {
  const local = { multan: '7102', karachi: '7101', bahawalpur: '7103' };
  for (const [branch, suffix] of Object.entries(local)) {
    const html = built('branches/'+branch).replace(/<script[\s\S]*?<\/script>/g, '');
    assert.match(html, /href="https:\/\/wa\.me\/923000557102"[^>]*>WhatsApp booking: (?:<!-- -->)?0300 0557102<\/a>/, branch);
    assert.match(html, new RegExp('href="tel:\\+92300055'+suffix+'"'), branch);
  }
});

test('branch structured data matches the right address, phone, and map', () => {
  const expected = {
    multan: ['Multan', '60000', '+923000557102', 'nSa7XMANdWzP9YbY7', '/media/clinic-multan-reception.webp'],
    karachi: ['Karachi', '75500', '+923000557101', 'yHE7YxaCiZFfnyxc6', '/media/clinic-karachi-reception.webp'],
    bahawalpur: ['Bahawalpur', '63100', '+923000557103', 'MoLGJeGCy2ToqH6G6', '/media/clinic-bahawalpur-reception-2026.webp'],
  };
  for (const [slug, [city, postalCode, phone, mapsId, photo]] of Object.entries(expected)) {
    const data = [...built('branches/' + slug).matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
      .map((match) => JSON.parse(match[1]))
      .find((entry) => entry['@type'] === 'LocalBusiness');
    assert.ok(data, slug);
    assert.equal(data['@type'], 'LocalBusiness');
    assert.equal(data.url, 'https://www.ellasaesthetics.pk/branches/' + slug);
    assert.equal(data.address.addressLocality, city);
    assert.equal(data.address.postalCode, postalCode);
    assert.equal(data.address.addressCountry, 'PK');
    assert.equal(data.telephone, phone);
    assert.equal(data.hasMap, 'https://maps.app.goo.gl/' + mapsId);
    assert.equal(data.image, 'https://www.ellasaesthetics.pk'+photo, 'Only the actual branch photo in schema');
    assert.equal(Object.hasOwn(data, 'review'), false);
    assert.equal(Object.hasOwn(data, 'aggregateRating'), false);
  }
});

test('shared footer includes all three branch contacts, navigation and booking links', () => {
  for (const route of routes.filter(r => r !== 'reels')) {
    const footer = built(route).match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer, route);
    for (const href of ['/','/services','/about','/locations','/gallery','/contact','/book','/branches/multan','/branches/karachi','/branches/bahawalpur','tel:+923000557102','tel:+923000557101','tel:+923000557103','https://wa.me/923000557102']) assert.ok(footer.includes(`href="${href}"`), `${route}: ${href}`);
    assert.equal((footer.match(/Get directions/g)||[]).length,3,route);
    assert.match(footer, /Developed by <a href="https:\/\/dawoodzafar\.us\/"[^>]*>Dawood Zafar<\/a>/, route);
  }
});


test('policy pages explain the existing booking flow and link to one another', () => {
  const privacy=built('privacy-policy'), terms=built('terms-and-conditions');
  assert.ok(privacy.includes('does not save these form details'));
  assert.ok(privacy.includes('local storage'));
  assert.ok(privacy.includes('/terms-and-conditions'));
  assert.ok(terms.includes('not a confirmed appointment'));
  assert.ok(terms.includes('/privacy-policy'));
  for(const route of routes.filter(r=>r!=='reels')) {const footer=built(route).match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];assert.ok(footer.includes('href="/privacy-policy"')); assert.ok(footer.includes('href="/terms-and-conditions"'));}
  assert.ok(built('contact').includes('mailto:support@ellasaesthetics.pk'));
  assert.ok(built('book').includes('No booking is stored by the website'));
});

test('location and treatment pages expose accurate breadcrumb paths', () => {
  for (const [path, parent] of [
    ['/branches/multan', '/locations'],
    ['/branches/karachi', '/locations'],
    ['/branches/bahawalpur', '/locations'],
    ['/treatments/laser', '/services'],
  ]) {
    const html = built(path);
    const data = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
      .map((match) => JSON.parse(match[1]))
      .find((entry) => entry['@type'] === 'BreadcrumbList');
    assert.ok(data, path);
    assert.deepEqual(data.itemListElement.map((entry) => new URL(entry.item).pathname), ['/', parent, path]);
    assert.deepEqual(data.itemListElement.map((entry) => entry.position), [1, 2, 3]);
  }
});

test('city treatment guides link to the correct clinic and both sitemaps include them', () => {
  const phones = { multan: '923000557102', karachi: '923000557101', bahawalpur: '923000557103' };
  const htmlSitemap = built('site-map');
  const xmlSitemap = fs.readFileSync(path.join('.next/server/app', 'sitemap.xml.body'), 'utf8');
  assert.ok(built('index').includes('href="/site-map"'));
  for (const route of cityTreatmentRoutes) {
    const [, treatment, city] = route.split('/');
    const html = built(route);
    assert.ok(html.includes(`href="tel:+${phones[city]}"`));
    assert.match(html, /class="btn btn--primary" href="tel:\+/);
    assert.match(html, /class="btn btn--ghost" href="https:\/\/www\.google\.com\/maps\/dir\//);
    assert.doesNotMatch(html, /btn--onDark/);
    assert.ok(html.includes(`href="/branches/${city}"`));
    assert.ok(html.includes('Before your visit') && html.includes('Aftercare questions'));
    assert.ok(html.includes(`rel="canonical" href="https://www.ellasaesthetics.pk/${route}"`));
    assert.ok(html.includes('BreadcrumbList'));
    assert.ok(htmlSitemap.includes(`href="/${route}"`));
    assert.ok(xmlSitemap.includes(`<loc>https://www.ellasaesthetics.pk/${route}</loc>`));
    assert.ok(built(`branches/${city}`).includes(`href="/${route}"`));
    assert.ok(built(`treatments/${treatment}`).includes(`href="/${route}"`));
  }
});

test('FAQ is accessible in appointment navigation and connects to authentic existing feedback', () => {
  const faq = built('faq');
  assert.match(faq, /Your selected time is a request/);
  assert.match(faq, /href="\/#google-reviews-title"/);
  assert.match(faq, /href="\/book"/);
  for (const city of branches) assert.ok(faq.includes(`href="/branches/${city}"`));
  assert.match(built('book'), /href="\/faq"/);
  assert.match(built('site-map'), /href="\/faq"/);
  assert.match(fs.readFileSync('.next/server/app/sitemap.xml.body','utf8'), /<loc>https:\/\/www\.ellasaesthetics\.pk\/faq<\/loc>/);
  assert.doesNotMatch(faq, /FAQPage|AggregateRating/);
});


test('FAQ has searchable, unique, server-rendered topic answers and relevant local links', () => {
  const { faqCount, faqSections, faqMatches } = load('src/data/faqs.ts');
  const html = built('faq');
  assert.ok(faqCount >= 70 && faqCount <= 100);
  const questions = faqSections.flatMap(s => s.items.map(([q]) => q));
  assert.equal(new Set(questions).size, faqCount);
  assert.equal((html.match(/<details\b/g) || []).length, faqCount);
  assert.match(html, /type="search"/);
  assert.match(html, /BreadcrumbList/);
  assert.match(built("services"), /href="\/faq"/);
  for (const slug of treatments) assert.match(built(`treatments/${slug}`), /href="\/faq#[a-z-]+"/);
  assert.ok(faqMatches('hydra facial', 'What is HydraFacial?', 'Facial care', 'Facials'));
  assert.ok(!faqMatches('nonexistent xyz', 'What is HydraFacial?', 'Facial care', 'Facials'));
  for(const city of branches) for(const service of ['laser','hydrafacial']) assert.ok(html.includes(`href="/treatments/${service}/${city}"`));
  for(const section of faqSections) {
    assert.ok(html.includes(`id="${section.id}"`));
    assert.ok(html.includes(`href="#${section.id}"`));
    for(const link of [...(section.links || []), ...(section.sources || [])]) assert.ok(html.includes(`href="${link.href}"`));
  }
});

test('homepage and branches identify the organization without inferred local hours or ratings', () => {
  const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const graph = blocks(built('index')).find((block) => block['@graph'])['@graph'];
  const org = graph.find((entry) => entry['@type'] === 'Organization');
  assert.equal(graph.find((entry) => entry['@type'] === 'WebSite').publisher['@id'], org['@id']);
  for (const city of branches) {
    const entity = blocks(built(`branches/${city}`)).find((block) => block['@type'] === 'LocalBusiness');
    assert.equal(entity.parentOrganization['@id'], org['@id']);
    assert.ok(entity.sameAs.length > 0);
    assert.equal('aggregateRating' in entity, false);
    if (city === 'multan') {
      assert.equal(entity.openingHoursSpecification.dayOfWeek.length, 7);
      assert.equal(entity.openingHoursSpecification.opens, '11:00');
      assert.equal(entity.openingHoursSpecification.closes, '22:00');
    } else assert.equal('openingHoursSpecification' in entity, false);
  }
});


test('every canonical public URL in the sitemap has a direct homepage anchor', () => {
  const html = built('index').replace(/<script[\s\S]*?<\/script>/g, '');
  const xml = fs.readFileSync('.next/server/app/sitemap.xml.body','utf8');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]));
  assert.ok(urls.length >= 30);
  const links = new Set([...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => m[1]));
  for (const url of urls) assert.ok(links.has(url.pathname), `Missing direct link: ${url.pathname}`);
});


test('owner-supplied dark and white logo variants appear in shared header and footer', () => {
  for (const route of routes) {
    const html = built(route).replace(/<script[\s\S]*?<\/script>/g, '');
    assert.match(html, /<header[^>]*>[\s\S]*?src="\/media\/ellas-logo-ink\.png"/, route);
    assert.match(html, /<footer[^>]*>[\s\S]*?src="\/media\/ellas-logo-white\.png"/, route);
    assert.doesNotMatch(html, /src="\/media\/ellas-aesthetics-logo(?:-white)?\.svg"/, route);
  }
  assert.ok(built('index').includes('https://www.ellasaesthetics.pk/media/ellas-logo-square.png'));
  for (const [file, width, height] of [['public/media/ellas-logo-ink.png',840,202], ['public/media/ellas-logo-white.png',840,201], ['public/media/ellas-logo-square.png',512,512], ['src/app/icon.png',64,64]]) {
    const data = fs.readFileSync(file); assert.equal(data.readUInt32BE(16),width,file); assert.equal(data.readUInt32BE(20),height,file);
  }
});

test('dedicated testimonial archive and educational blog preserve attribution and provide direct routes', () => {
  const reviews=built('testimonials').replace(/<!--\s*-->/g,'');
  for(const city of ['Multan','Karachi','Bahawalpur']) assert.ok(reviews.includes('Read all '+city+' Google Maps reviews'));
  assert.equal((reviews.match(/Original branch reviews/g)||[]).filter(Boolean).length >= 21,true);
  assert.doesNotMatch(reviews, /"@type"\s*:\s*"(Review|AggregateRating)"/);
  const home=built('index');
  assert.match(home,/February 2025/);
  for(const r of routes.filter(r=>r.startsWith('blog/'))){
    assert.ok(built('blog').includes('/'+r));
    const html=built(r);
    assert.ok(html.includes('https://www.aad.org/public/'));
    assert.ok(html.includes('general information, not individual medical advice'));
  }
});

test('all canonical pages have distinct search titles, descriptions and matching social metadata', () => {
  const { pageSearchCopy } = load('src/lib/search-copy.ts');
  const titles = new Set(), descriptions = new Set();
  const unescape = text => text.replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"');
  for (const route of routes) {
    const key = route === 'index' ? '/' : '/'+route;
    const html = built(route);
    const title = unescape(html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '');
    const description = unescape(html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? '');
    const ogTitle = unescape(html.match(/<meta property="og:title" content="([^"]+)"/)?.[1] ?? '');
    const ogDescription = unescape(html.match(/<meta property="og:description" content="([^"]+)"/)?.[1] ?? '');
    assert.ok(pageSearchCopy[key], key);
    assert.ok(title.startsWith(pageSearchCopy[key].title), key+' '+title);
    assert.equal(description,pageSearchCopy[key].description,key);
    assert.equal(ogTitle,title,key); assert.equal(ogDescription,description,key);
    assert.ok(title.length <= 78 && description.length <= 165 && description.length >= 55,key);
    assert.ok(!titles.has(title),title);assert.ok(!descriptions.has(description),description);
    titles.add(title);descriptions.add(description);
  }
  assert.equal(Object.keys(pageSearchCopy).length,routes.length);
  assert.match([...titles][routes.indexOf('index')],/Advanced Aesthetics & Skin Care in Multan/);
  for (const city of ['Multan','Karachi','Bahawalpur']) assert.ok([...titles].some(t=>t.startsWith('Laser Hair Removal in '+city)),city);
});

test('testimonial carousel uses the selected branch and full three-card windows', () => {
  const { testimonialWindow, testimonialStarts } = load('src/lib/testimonial-pagination.ts');
  const { activeBranchPreference } = load('src/lib/branch-default.ts');
  assert.deepEqual(testimonialStarts(7,3),[0,3,4]);
  assert.deepEqual(testimonialWindow(7,3,2),{group:2,start:4,end:7,groups:3});
  assert.deepEqual(testimonialWindow(7,1,6),{group:6,start:6,end:7,groups:7});
  assert.equal(activeBranchPreference('/testimonials',null,{path:'/',slug:'karachi'},'multan','multan'),'karachi');
  assert.equal(activeBranchPreference('/branches/bahawalpur','bahawalpur',{path:'/',slug:'karachi'},'multan','multan'),'bahawalpur');
  for(const route of ['index','testimonials']){
    const html=built(route);
    const figures=[...html.matchAll(/<figure\b[^>]*data-review-index="\d+"[^>]*>/g)].map(x=>x[0]);
    assert.equal(figures.length,21,route);
    const visible=figures.filter(x=>!x.includes(' hidden'));
    assert.equal(visible.length,3,route);
    assert.ok(visible.every(x=>x.includes('data-review-city="multan"')),route);
  }
});

test('reels autoplay only the most visible item and respect manual pause and reduced motion', () => {
  const { activeReelIndex, shouldAutoplayReel } = load('src/lib/reel-playback.ts');
  assert.equal(activeReelIndex(800,0,10),0);
  assert.equal(activeReelIndex(800,810,10),1);
  assert.equal(activeReelIndex(800,7600,10),9);
  assert.equal(activeReelIndex(0,0,10),null);
  assert.equal(shouldAutoplayReel(true,false,false,false),true);
  for(const args of [[false,false,false,false],[true,true,false,false],[true,false,true,false],[true,false,false,true]]) assert.equal(shouldAutoplayReel(...args),false);
  assert.equal((built('reels').match(/data-active-reel="false"/g)||[]).length,10);
});

test('main navigation uses four accessible parent groups and keeps booking direct', () => {
  const page = built('index');
  const nav = page.match(/<nav id="main-navigation"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav);
  const expected = {
    services: ['/teen-care','/services', ...treatments.map(t=>'/treatments/'+t)],
    locations: ['/locations', ...branches.map(b=>'/branches/'+b)],
    clinic: ['/about','/doctors','/testimonials','/contact'],
    resources: ['/gallery','/reels','/blog','/faq']
  };
  for (const [group, links] of Object.entries(expected)) {
    assert.match(nav,new RegExp('aria-controls="nav-panel-'+group+'" aria-expanded="false"'));
    const panel = nav.match(new RegExp('<div id="nav-panel-'+group+'"[^>]*>[\\s\\S]*?(?=<button type="button" id="nav-trigger-|<a href="/book"|$)'))?.[0];
    assert.ok(panel,group);
    assert.match(panel,/\bhidden\b/);
    for (const link of links) assert.ok(panel.includes('href="'+link+'"'), group+' '+link);
  }
  assert.equal((nav.match(/aria-controls="nav-panel-/g)||[]).length,4);
  assert.match(nav,/href="\/book"/);
  assert.match(page,/aria-controls="main-navigation"/);
});

test('gallery previews auto-play when visible, pause offscreen, and retain uniform photo crops', () => {
  const source = fs.readFileSync('src/components/gallery/GalleryReelPreview.tsx','utf8');
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /intersectionRatio >= 0\.25/);
  assert.match(source, /shouldAutoplayReel\(visible, document\.hidden, motion\.matches, manualPaused\.current\)/);
  assert.match(source, /video\.defaultMuted = true/);
  assert.match(source, /video\.play\(\)/);
  assert.match(source, /video\.pause\(\)/);
  assert.match(source, /muted playsInline loop preload="none"/);
  assert.match(source, /document\.addEventListener\("visibilitychange"/);
  assert.match(source, /observer\.disconnect\(\)/);
  const css = fs.readFileSync('src/components/gallery/ClinicPhotoGrid.module.css','utf8');
  assert.match(css, /\.grid img\s*\{[^}]*aspect-ratio: 4 \/ 3;[^}]*object-fit: cover/);
});

test('clinic-owned photos appear in the gallery and only their matching branch photo section', () => {
  const { galleryPhotos } = load('src/data/gallery.ts');
  assert.equal(galleryPhotos.filter(p=>p.id.includes('-gbp-')).length, 13);
  for (const photo of galleryPhotos.filter(photo => photo.branch)) {
    assert.ok(built('gallery').includes(photo.src), photo.id);
    const page = built('branches/'+photo.branch);
    assert.ok(page.includes(`id="${photo.id}"`), photo.id);
    for (const other of branches.filter(city=>city!==photo.branch)) {
      assert.ok(!built('branches/'+other).includes(`id="${photo.id}"`), photo.id+' : '+other);
    }
  }
});

test('reel previews and immersive viewer use 9:16 without stretching while photos remain 4:3', () => {
  for (const [file, selector] of [
    ['src/components/gallery/GalleryReelPreview.module.css', /\.media\s*\{[^}]*aspect-ratio:\s*9\s*\/\s*16/],
    ['src/components/gallery/ReelTile.module.css', /\.poster\s*\{[^}]*aspect-ratio:\s*9\s*\/\s*16/],
    ['src/app/reels/reels.module.css', /\.viewer\s*\{[^}]*aspect-ratio:\s*9\s*\/\s*16/]
  ]) {
    const css = fs.readFileSync(file, 'utf8');
    assert.match(css, selector);
  }
  assert.match(fs.readFileSync('src/components/gallery/GalleryReelPreview.module.css','utf8'), /object-fit:contain/);
  assert.match(fs.readFileSync('src/components/gallery/ClinicPhotoGrid.module.css','utf8'), /aspect-ratio: 4 \/ 3/);
});

test('photo lightbox navigates in both directions with wrapping and keeps accessible captions', () => {
  const { nextPhotoIndex } = load('src/lib/photo-viewer.ts');
  assert.equal(nextPhotoIndex(0, -1, 16), 15);
  assert.equal(nextPhotoIndex(15, 1, 16), 0);
  assert.equal(nextPhotoIndex(4, 1, 16), 5);
  assert.equal(nextPhotoIndex(4, -1, 16), 3);
  assert.equal(nextPhotoIndex(0, 1, 1), 0);
  assert.equal(nextPhotoIndex(0, -1, 0), 0);
  const source = fs.readFileSync('src/components/gallery/ClinicPhotoGrid.tsx','utf8');
  for (const pattern of [/showModal\(\)/, /aria-haspopup="dialog"/, /ArrowLeft/, /ArrowRight/, /onTouchEnd/, /aria-label="Close photo viewer"/, /\{photo\.alt\}/, /opener\.current\?\.focus/]) assert.match(source, pattern);
  const css = fs.readFileSync('src/components/gallery/ClinicPhotoGrid.module.css','utf8');
  assert.match(css, /\.fullImage img\s*\{[^}]*object-fit: contain/);
  const { galleryPhotos } = load('src/data/gallery.ts');
  const html = built('gallery');
  assert.equal((html.match(/aria-haspopup="dialog"/g)||[]).length, galleryPhotos.length);
  assert.match(html, /<dialog[^>]*aria-label="Clinic photo viewer"/);
});

test('llms.txt is a factual public guide covering every canonical indexable route', () => {
  const guide = fs.readFileSync('.next/server/app/llms.txt.body', 'utf8');
  const xml = fs.readFileSync('.next/server/app/sitemap.xml.body', 'utf8');
  const robots = fs.readFileSync('.next/server/app/robots.txt.body', 'utf8');
  assert.match(guide, /^# Ella's Aesthetics\n\n> /);
  assert.match(guide, /Appointment requests are not confirmed appointments/);
  assert.match(guide, /Confirm hours and procedure availability|confirm hours and procedure availability/);
  for (const [, url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) assert.ok(guide.includes(`](${url})`) || guide.includes(`](${url.endsWith('/') ? url.slice(0,-1) : url})`), url);
  assert.doesNotMatch(guide, /\/api\/|AggregateRating|vercel|\b(?:Rs\.?|PKR)\s*\d/i);
  assert.match(robots, /User-Agent: \*/i);
  assert.match(robots, /Allow: \//i);
  assert.match(robots, /Disallow: \/api\//i);
  assert.match(built('site-map'), /href="\/llms.txt"/);
});

test('treatment services and directory have consistent factual entity markup', () => {
  const blocks = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const directory = blocks(built('services')).find(s=>s['@type']==='ItemList');
  const org = blocks(built('index')).find(s=>s['@graph'])['@graph'].find(s=>s['@type']==='Organization');
  assert.equal(org.subOrganization.length, 3);
  assert.equal(directory.itemListElement.length, 9);
  for (const item of directory.itemListElement) {
    const slug = item.item.url.split('/').pop();
    const service = blocks(built('treatments/'+slug)).find(s=>s['@type']==='Service');
    assert.ok(service, slug);
    assert.equal(service['@id'], item.item['@id']);
    assert.equal(service.name, item.name);
    assert.equal(service.provider['@id'], org['@id']);
    assert.ok(service.description);
    assert.equal('offers' in service, false);
  }
  for (const branch of branches) {
    const entity = blocks(built('branches/'+branch)).find(s=>s['@type']==='LocalBusiness');
    assert.ok(org.subOrganization.some(s=>s['@id']===entity['@id']));
    assert.ok(entity.sameAs.includes(entity.hasMap));
  }
});

test('all nine treatments have distinct evidence-linked consultation guides in the rendered pages',()=>{
  const { treatmentGuides }=load('src/data/treatment-guides.ts');
  assert.deepEqual(Object.keys(treatmentGuides).sort(), [...treatments].sort());
  const titles=new Set();
  for(const slug of treatments){
    const guide=treatmentGuides[slug];const html=built(`treatments/${slug}`);
    assert.ok(!titles.has(guide.title),slug);titles.add(guide.title);
    assert.match(html,/id="consultation-guide"/);assert.ok(html.includes('General educational information')||html.includes('general educational information'));
    assert.equal(guide.sections.length,3);
    for(const source of guide.sources)assert.ok(html.includes(`href="${source.href}"`),source.href);
  }
});

test('verified trust metrics and confirmed establishment date populate all public pages',()=>{
  const {reviewSnapshot,reviewTotals,reviewSnapshotDate}=load('src/data/testimonials.ts');
  assert.equal(reviewTotals.reviews,1730);assert.equal(reviewTotals.fiveStarReviews,1481);assert.equal(reviewSnapshotDate,'25 December 2026');
  for(const [city,expected] of Object.entries({multan:[781,676],karachi:[535,460],bahawalpur:[414,345]})) {
    const r=reviewSnapshot[city];assert.equal(r.count,expected[0]);assert.equal(r.fiveStarCount,expected[1]);assert.equal(r.rating,'4.7');
  }
  for(const route of routes){const html=built(route);assert.match(html,/data-clinic-trust/);assert.match(html,/February 2025/);assert.match(html,/1,730/);assert.match(html,/1,481/);assert.doesNotMatch(html,/5\+ years of experience|five.plus years of experience|five years of experience/i,route);assert.doesNotMatch(html,/"aggregateRating"/);}
  const guide=fs.readFileSync('.next/server/app/llms.txt.body','utf8');assert.match(guide,/February 2025/);assert.match(guide,/1730 reviews and 1481 five-star reviews/);assert.doesNotMatch(guide,/5\+ years of experience/);
});


test('home reel previews reuse visible muted playback and keep the gallery entry path', () => {
  const main = built('index').match(/<main[^>]*>[\s\S]*?<\/main>/)[0];
  const { galleryReels } = load('src/data/gallery.ts');
  for (const reel of galleryReels.slice(0, 3)) {
    assert.ok(main.includes(`href="/gallery#${reel.id}"`), reel.id);
    assert.ok(main.includes(`src="${reel.src}"`), reel.id);
  }
  assert.equal((main.match(/<video\b/g)||[]).length,3);
  assert.match(main, /muted=""[^>]*playsInline=""|playsInline=""[^>]*muted=""/i);
  assert.match(fs.readFileSync('src/components/home/InstagramReels.tsx','utf8'), /<GalleryReelPreview/);
});
test('WhatsApp calls to action use the accessible green brand variant', () => {
  assert.match(built('index'), /href="https:\/\/wa\.me\/923000557102[^"]*"[^>]*class="btn btn--whatsapp"/);
  assert.match(fs.readFileSync('src/app/globals.css','utf8'), /\.btn--whatsapp\s*\{[^}]*background: #087a45;[^}]*color: #fff;/);
  assert.match(fs.readFileSync('src/components/layout/FloatingWhatsApp.module.css','utf8'), /background: #087a45;[^}]*color: #fff;/);
});


test('all eight supplied Bahawalpur source photographs are represented on the correct branch page', () => {
  const { galleryPhotos } = load('src/data/gallery.ts');
  const expected = ['bahawalpur-storefront-9111','bahawalpur-clinic-storefront','bahawalpur-reception-wide','bahawalpur-storefront-9114','bahawalpur-clinic-reception','bahawalpur-storefront-9116','bahawalpur-storefront-9117','bahawalpur-reception-9118'];
  for (const id of expected) {
    const photo = galleryPhotos.find(p=>p.id===id);
    assert.ok(photo && photo.branch==='bahawalpur', id);
    assert.ok(built('branches/bahawalpur').includes(photo.src), id);
    assert.ok(fs.statSync('public'+photo.src).size<500_000, id);
  }
});
