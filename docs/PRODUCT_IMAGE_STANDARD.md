# VapeStockHub Product Image Standard (Dark Clearance Studio)

Every public product main image on VapeStockHub follows a **Master Cutout + Dark Clearance Studio Skin** pipeline so every listing — whether sourced from an official transparent cutout, a white-background catalog shot, or a clean factory packshot — looks sharp, cohesive, and unmistakable on our `#0B0F14` Dark Pro clearance desk.

## Specification

| Property | Standard |
| --- | --- |
| Canvas | `1200 × 1200 px` (1:1) |
| Format | WebP (`sRGB`, adaptive quality, target `<= 115 KB`, SOP ceiling `<= 120 KB`, Supabase bucket hard cap `2 MB`) |
| Studio Backdrop | **Dark Clearance Studio** — deep charcoal radial spotlight (`#1A2636 → #0E1520 → #070B10`), subtle 60 px trading-desk grid, teal (`#22C7A9`) precision registration hairlines, soft teal floor rim glow, and dual-layer contact shadow |
| Subject Fill | `~78%` of canvas (`~11%` breathing margin on every edge) |
| Cutout Master Archive | `.local/inventory-reference/masters/<slug>.png` (gitignored, enables 1-command future reskin) |
| Rendered Main Image | `.local/inventory-reference/main-images/<slug>.webp` (gitignored; uploaded to private `inventory-main-images` bucket via `scripts/intake-draft.ts`) |
| Source & Cleanliness | **S1 official brand packshot preferred**; zero retailer watermarks, zero price badges, zero single-flavor marketing banners |

## Command

```bash
npm run normalize-packshot -- --input <raw-source-image> --slug <slug>
```

Optional tuning for tricky white-rim subjects:

```bash
npm run normalize-packshot -- --input <raw.jpg> --slug <slug> --bg-threshold 247 --chroma-threshold 9
```

## Visual QA Gate (Mandatory Before Commit)

1. Open the rendered `.webp` visually and confirm clean silhouette edges (no white halo, no chipped body edges).
2. Confirm zero retailer watermarks or promotional overlays on the device body.
3. Confirm final file size is `<= 120 KB` and dimensions are `1200 × 1200`.
