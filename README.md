# Ella's Aesthetics — Next.js site

React + Next.js (App Router, TypeScript) port of the original single-file
`Ella's Aesthetics — Website.html` bundle.

## Running

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # tsc --noEmit
```

## Pages

| Route | Source page in the bundle | Rendering |
|---|---|---|
| `/` | "Home" | Static |
| `/services` | "All services" | Static |
| `/treatments/[slug]` | "Treatment page" (`{{t.name}}`) | SSG — 9 paths |
| `/branches/[slug]` | "Branch page" (`{{b.city}}`) | SSG — 3 paths |

The bundle's fifth page, "Home on mobile", was a separate mobile mock-up. It is
not a route here — responsive CSS covers it instead.

Treatment slugs: `laser`, `carbon`, `hydrafacial`, `peels`, `prp`, `fillers`,
`drips`, `fat`, `other`.
Branch slugs: `multan` (main), `karachi`, `bahawalpur`.

## Structure

```
src/
├── app/
│   ├── layout.tsx              Shell: fonts, metadata, header/footer
│   ├── globals.css             Design tokens + layout primitives
│   ├── page.tsx                Home
│   ├── not-found.tsx
│   ├── services/
│   └── treatments/[slug]/, branches/[slug]/
├── components/
│   ├── layout/    Header (mega menu, branch strip), Footer, FloatingWhatsApp
│   ├── home/      Hero, About, ServicesGrid, Reviews, InstagramReels,
│   │              ConsultCta, Locations, MapSection
│   ├── booking/   BookingForm (shared by all four page types)
│   ├── treatment/ PriceTable, ProcessSteps, Faq
│   └── ui/        Icon, PageHero
├── data/          branches.ts, treatments.ts, site.ts
├── lib/           whatsapp.ts
└── types/         index.ts
```

Each component owns a CSS Module beside it. Only `Header`, `Hero`,
`MapSection` and `BookingForm` are client components; everything else is a
server component.

## Data

All content was extracted from the original bundle and is typed in `src/data/`:

- **3 branches** — address, phone, Google rating, plus code, Instagram, maps links
- **9 treatment categories / 50 priced items** — regular price, offer price, % saved
- **Design tokens** — the original palette, spacing, radii and type scale, copied
  verbatim into `globals.css`

Changing a price or a phone number means editing `src/data/`, not a component.

## Booking form

The form validates name and a phone of at least 10 digits, then shows a
confirmation panel with a prefilled WhatsApp link — the same behaviour as the
original. **No data is sent anywhere**; it opens WhatsApp. Wire up an API route
or form service if you need submissions stored.

## Known gaps carried over from the source

- **Review quotes are placeholders.** The original ships
  `[Paste a real Google review here]`; replaced in `src/data/site.ts` when you
  have real reviews. Branch ratings and review counts *are* real.
- **No Bahawalpur photo.** The source shows a `[Photo: Bahawalpur clinic]`
  placeholder; `branches.bahawalpur.photo` is `null` and the UI renders that
  placeholder.
- **Instagram reels link out** to the profiles rather than embedding; the
  original used static thumbnails with no embed.
- **Maps are live `<iframe>` embeds** built from each branch's address. The
  original used flat screenshot images.
- **Images are shared between some treatments** — exactly as in the source,
  where e.g. Laser and Carbon Laser referenced the same photo.

## Not included

No test suite or linter is set up. `next lint` is deprecated in Next 15.5; add
ESLint flat config + a test runner before this goes to production.
