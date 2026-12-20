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
│   ├── home/      Hero, About, ServicesGrid, InstagramReels,
│   │              ConsultCta, Locations, MapSection
│   ├── booking/   BookingForm (shared by all four page types)
│   ├── treatment/ TreatmentOptions, ProcessSteps, Faq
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
- **9 treatment categories / 50 treatment options**
- **Design tokens** — the original palette, spacing, radii and type scale, copied
  verbatim into `globals.css`

Changing a treatment or a phone number means editing `src/data/`, not a component.

## Booking form

The form validates name and a phone of at least 10 digits, then shows a
confirmation panel with a prefilled WhatsApp link — the same behaviour as the
original. **No data is sent anywhere**; it opens WhatsApp. Wire up an API route
or form service if you need submissions stored.

## Media and booking

- The official wordmarks, icons, and branch marks are from the clinic brand kit.
- Branch photos are hidden until suitable first-party photos are available.
- The Carbon Laser page uses a muted, price-free clinic clip. Instagram links use clinic profiles rather than placeholder reel embeds.
- The booking form prepares a message for the clinic's central WhatsApp, with the selected branch in the message. It does not send the message automatically.

## Release checks

Run `npm run build && npm run typecheck && npm test` to verify routes, price-free copy, the Carbon Laser media, and booking draft generation. Booking tests do not open WhatsApp or send messages.

The booking form can suggest Karachi, Multan or Bahawalpur from Vercel’s approximate city headers. It does not redirect or store a location. Explicit branch pages and user selections take precedence. Unknown locations retain the default choice.
