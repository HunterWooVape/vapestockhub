---
name: vape-stock-intake
description: Agent-First workflow for VapeStockHub to digest raw supplier inventory material (screenshots, Excel/CSV, PDFs, chat text, or quick brand/model requests), verify specs and flavors via S1-S4 evidence rules, render a Dark Clearance Studio 1200x1200 WebP main image, confirm with the user, write a validated draft to Supabase via scripts/intake-draft.ts, and output ready-to-send Telegram and WhatsApp broadcast copy. Use whenever the user drops inventory material, asks to list/upload new vape stock, triggers "快速库存询盘", or updates an existing stock lot.
---

# VapeStockHub Inventory Intake Skill (`vape-stock-intake`)

## Core Safety, Evidence & Visual Rules (Non-Negotiable)

1. **Human-in-the-loop Publish Gate**: NEVER publish directly to `active`. All writes via `scripts/intake-draft.ts` are strictly locked to `status: "draft"`. The user reviews in `/admin/edit/[id]` and clicks **Publish** manually.
2. **Strict Confidentiality Isolation**: Supplier names, cost prices, contact details, private invoices, raw screenshots, and raw OCR text MUST NEVER enter any public field (`title`, `stock_notes`, `pricing_note`, `product_parameters`, `slug`, or channel copy).
3. **S1–S4 Evidence & Source Credibility Rules (Official-First, Multi-Source Verified)**:
   - **S1 (Direct Authority)**: Brand official website product page / spec sheet, or user-provided live stock manifest. Primary authority for hardware specs (`puff`, `nicotine`, `mAh`, `coil`, `dimensions`), official flavor lineup, and clean raw packshot source.
   - **S2 (Independent Specialist Media)**: `vaping360.com`, `ecigclick.co.uk`, `vapingpost.com` (named hands-on reviews only; isolate US 5% vs UK/EU TPD 2mL editions). May fill S1-omitted specs (e.g., `e_liquid`) when consistent.
   - **S3 (Compliant Major Retailers)**: `elementvape.com`, `mipod.com`, `vapesourcing.com`. May supplement standard model reference flavors or fill an S1-omitted spec ONLY when **≥ 2 independent S2/S3 sources agree**. NEVER copy retailer descriptions or watermarked images.
   - **S4 (Rejected)**: SEO content farms, AI summaries, guest-post farms (`myvapereview.com`), lookalike fake brand domains, or unverified chat rumors. NEVER cite or enter into fields.
   - **Missing Fields**: If a field still lacks S1 or ≥ 2 independent S2/S3 verification after 2 targeted lookups, leave it `null` / empty — NEVER fabricate numbers, MOQs, or verification dates.
4. **Flavor Policy (Practical B2B Flexibility + Honesty)**:
   - **`on_request` (L1 Quick Sourcing)**: Standard model **reference flavors** verified from S1 / S2 / S3 ARE encouraged (stored in `flavor`), because live flavor sheets change constantly and reference flavors help both B2B buyers and SEO. Storefront clearly labels them **`Reference flavor lineup — confirm live flavors on inquiry`**.
   - **`detailed` (L2 Verified Clearance)**: `stock_rows` holds the verified manifest rows (merge ONLY exact `(configuration, nicotine, flavor)` duplicates; flag any discrepancy vs supplier total). The storefront automatically displays a live-movement disclaimer reminding buyers to reconfirm remaining flavors on inquiry.
5. **Dark Clearance Studio Packshot Standard (Mandatory)**:
   - Always normalize raw packshots via `npm run normalize-packshot -- --input <raw> --slug <slug>` (see `docs/PRODUCT_IMAGE_STANDARD.md`).
   - Output is `1200 × 1200` WebP (`<= 120 KB`), composited onto VapeStockHub's **Dark Clearance Studio** backdrop (NO raw white-box images on the dark UI), with the transparent cutout master archived in `.local/inventory-reference/masters/<slug>.png`.
   - Visually inspect the rendered WebP before committing to confirm clean silhouette edges and zero watermarks.
6. **No Market Emphasis & Smart Tagging**:
   - Deprecate `market` / `featured_markets`; prioritize `warehouse_location`.
   - **`is_urgent_clearance`**: Use for aggressive clearance hooks (e.g., `<$3`) or time-critical closeouts (ranks #1 in Homepage Priority Clearance + red Ticker highlight).
   - **`is_featured`**: Use for high-control / flagship lots to pin into Homepage Priority Clearance.
   - **`on_request` default**: Both flags `false` unless the user explicitly asks to feature it.

---

## Listing Depth Tiers (L1–L3)

- **L1 — Quick Sourcing (`stock_mode: "on_request"`)**: Brand + model only -> S1/S2/S3 hardware specs + Dark Studio main image + verified **reference flavor lineup** -> fast SEO & inquiry capture (`quantity: null`, `price: null`, `moq: null`).
- **L2 — Verified Clearance Lot (`stock_mode: "detailed"`)**: Full manifest -> `stock_rows`, `quantity`, `warehouse_location`, public clearance price OR direct-controlled inquiry price (`contact_visibility: "contact_required"`), optional public MOQ -> full Homepage Priority / Ticker / TG & WA drop readiness.
- **L3 — SEO Guides & Hubs**: `/blog/[slug]`, `/price/under-3`, `/brand/[slug]`, dynamically embedding live L1/L2 stock.

---

## Workflow Paths

### Path A: Standard Clearance Lot (`stock_mode: "detailed"`)
1. **Digest & Parse**: Inspect screenshots/Excel/CSV/text; extract `stock_rows`, totals, warehouse, and sanitized trade notes.
2. **Verify Specs & Render Dark Studio Packshot**: Fill missing hardware specs via S1–S3 rules; download clean S1 packshot and run `npm run normalize-packshot -- --input <raw> --slug <slug>`; visually verify `.local/inventory-reference/main-images/<slug>.webp`.
3. **One-Page Human Confirmation Gate (STOP & ASK)**: Show title, brand/model/type, warehouse, row/total check (highlight discrepancies), verified specs + evidence tier (S1/S2/S3), packshot link, and ask user to confirm price/visibility/MOQ/flags.
4. **Dry-Run -> Commit Draft -> Deliver**:
   ```bash
   npx tsx scripts/intake-draft.ts --input .local/intake/work/<slug>.json --image .local/inventory-reference/main-images/<slug>.webp --dry-run
   npx tsx scripts/intake-draft.ts --input .local/intake/work/<slug>.json --image .local/inventory-reference/main-images/<slug>.webp --commit
   ```
   Deliver `/admin/edit/[id]` link + Telegram & WhatsApp broadcast copy.

### Path B: Quick Sourcing Lot (`stock_mode: "on_request"`)
Trigger: User drops brand + model (e.g., `reign bar vape mana 50k` or `快速库存询盘｜品牌｜型号`).
1. Verify S1 official specs + fill S1-omitted specs via ≥2 independent S2/S3 sources + collect S1/S2/S3 **reference flavor lineup** into `flavor`.
2. Download clean S1 packshot -> run `npm run normalize-packshot -- --input <raw> --slug <slug>` -> visually verify rendered WebP.
3. Set `stock_mode: "on_request"`, `quantity: null`, `stock_rows: []`, `price: null`, `moq: null`, `is_featured: false`, `is_urgent_clearance: false`.
4. Present One-Page Human Confirmation Table (specs + source tier, reference flavors, warehouse, Dark Studio packshot).
5. After confirmation, run `intake-draft.ts --dry-run` -> `--commit` and deliver `/admin/edit/[id]` link + TG/WA copy.

### Path C: Lifecycle Update (Sold Out / Restock / Draft Update)
- **Sold Out**: Never delete; mark `sold` in Admin to preserve 200 OK SEO URL and trigger live alternative interception.
- **Restock / Upgrade L1 -> L2**: Reuse the same slug, add `stock_rows`/`quantity`/`price`, switch `stock_mode` to `detailed`, and publish in Admin.
- **Update Draft**: Pass `--update-id <draft-uuid>` to `scripts/intake-draft.ts`.
