# Kokumi site

Marketing site shell. Astro and React. Launch routes are empty layouts. Later routes are structured stubs. Page prose is not in this folder yet.

From `site/`:

```sh
bun install
bun dev
bun test
bun build
bun preview
```

`bun dev` serves http://localhost:4321. `SITE_URL` sets the canonical origin for the sitemap, RSS, and robots file. It defaults to http://localhost:4321. The domain is not chosen yet.

`src/content/site.ts` holds `ctaMode`: `selfhost` (the default), `waitlist`, `hosted`, or `both`. Buttons read that value.

`src/content/features.ts` is the feature registry. `StatusBadge` reads it.

Do not deploy this shell. Launch pages have no marketing copy.
