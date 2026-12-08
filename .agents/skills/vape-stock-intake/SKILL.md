---
name: vape-stock-intake
description: Agent-First workflow for VapeStockHub to digest raw supplier inventory material (screenshots, Excel/CSV, PDFs, chat text, or quick brand/model requests), verify specs and clean main image, confirm with the user, write a validated draft to Supabase via scripts/intake-draft.ts, and output ready-to-send Telegram and WhatsApp broadcast copy. Use whenever the user drops inventory material, asks to list/upload new vape stock, triggers "快速库存询盘", or updates an existing stock lot.
---

# VapeStockHub Inventory Intake Skill (`vape-stock-intake`)

## Core Safety & Truth Rules (Non-Negotiable)

1. **Human-in-the-loop Publish Gate**: NEVER publish directly to `active`. All writes via `scripts/intake-draft.ts` are strictly locked to `status: "draft"`. The user reviews in `/admin/edit/[id]` and clicks **Publish** manually.
2. **Strict Confidentiality Isolation**: Supplier names, cost prices, contact details, private invoices, raw screenshots, and raw OCR text MUST NEVER enter any public field (`title`, `stock_notes`, `pricing_note`, `product_parameters`, `slug`, or channel copy).
3. **Truth-First (Zero Hallucination)**:
   - Flavors and quantities come ONLY from the user's stock manifest — NEVER copy flavors from marketing graphics.
   - Unknown fields (price, MOQ, warehouse, puff, nicotine, e-liquid, production date) MUST stay `null` / empty. Never fabricate defaults (e.g., never default MOQ to 1 or invent verification dates).
   - Keep different configurations (`Full Kit` vs `Pod Only`), versions, and nicotine strengths separate; merge ONLY rows with identical `(configuration, nicotine, flavor)`.
   - Total quantity is always the sum of verified `stock_rows`. If it differs from the supplier's declared total, flag the exact discrepancy in the confirmation table.
4. **No Market Emphasis**: `market` and `featured_markets` are deprecated on the storefront. Focus on `warehouse_location` instead (leave `market` empty unless the user explicitly specifies a note).
5. **Price Strategy**:
   - **Public Price (`contact_visibility: "public"`)**: Clear clearance price hook (e.g., `$1.85`).
   - **Controlled / Inquiry Lot (`contact_visibility: "contact_required"` or `price: null`)**: High-control wholesale lot; hidden price MUST NEVER leak into Telegram/WhatsApp copy.

---

## Workflow Paths

### Path A: Standard Clearance Lot (`stock_mode: "detailed"`)
Trigger: User drops Excel/CSV, stock table screenshots, invoice/packing list images, or raw chat text.

1. **Digest & Parse**:
   - Inspect images directly with vision or read Excel/CSV via Python/Node (`exceljs` / `openpyxl`).
   - Extract: `brand`, `model_name`, `product_type`, `stock_rows` (`flavor`, `configuration`, `nicotine`, `quantity`), `supplier_declared_total`, `warehouse_location`, `production_date_text`, `stock_notes` (carton packing, mixed-order rules, expiry notes — strictly sanitized).
   - Store any temporary intake JSON in `.local/intake/work/` (gitignored).
2. **Verify Product Specs & Main Image**:
   - Verify official specs (`puff`, `nicotine`, `e_liquid`, key `product_parameters` like battery/coil/modes) via official brand documentation if missing. Mark any unverified spec as empty.
   - Obtain or confirm **1 clean product main image** (JPG / PNG / WebP, `<= 2 MB`, no competitor retailer watermarks). Save locally under `.local/inventory-reference/main-images/<slug>.<ext>`.
3. **Draft Clean B2B English Copy**:
   - `title`: Clean B2B title respecting `product_type` (e.g., `Lost Angel Mate 50K Disposable Vape` — no spammy words like "cheapest", "best deal", "hot sale").
   - `slug`: Lowercase hyphenated (`lost-angel-mate-50k`).
   - `stock_notes`: Concise factual English trade notes (packing, MOQ tiers, warehouse dispatch conditions).
4. **One-Page Human Confirmation Gate (STOP & ASK)**:
   Present a concise Chinese confirmation table showing:
   - 基本信息：标题、品牌、型号、品类、仓库
   - 清单核对：口味行数、自动合并项、明细合计 vs 供应商原总计（如有差异**加粗标红**）
   - 价格与可见性：**待用户拍板**（公开价 `$X.XX` / 控盘隐藏价 / 仅询价；MOQ 及是否公开；是否标 `Featured` / `Urgent Clearance`）
   - 官方参数与主图路径（列出缺项，确认留空）
   Wait for the user to reply (e.g., `"确认，价格 2.35 公开，写入草稿"` or `"控盘隐藏价，不填价，写草稿"`).
5. **Dry-Run -> Commit Draft -> Deliver**:
   - Write finalized packet JSON (`format: "vape-stock-intake-v2"`) to `.local/intake/work/<slug>.json`.
   - Run preflight:
     ```bash
     npx tsx scripts/intake-draft.ts --input .local/intake/work/<slug>.json --image <main-image-path> --dry-run
     ```
   - After clean preflight & user confirmation, commit draft:
     ```bash
     npx tsx scripts/intake-draft.ts --input .local/intake/work/<slug>.json --image <main-image-path> --commit
     ```
   - Return to user:
     1. Admin preview & publish link (`/admin/edit/[id]`)
     2. Ready-to-paste **Telegram Channel Clearance Post**
     3. Ready-to-paste **WhatsApp Buyer Broadcast**

---

### Path B: Quick Inquiry Lot (`stock_mode: "on_request"`)
Trigger: User sends `快速库存询盘｜品牌：{Brand}｜型号：{Model}` or has a reliable stock lead without a flavor sheet yet.

1. Verify official model name, product type, verifiable specs (`puff`, `nicotine`, `e_liquid`, `product_parameters`), and 1 clean main image.
2. Set `stock_mode: "on_request"`, `quantity: null`, `stock_rows: []`, `price: null`, `moq: null`.
3. Present concise confirmation table (product specs + main image + warehouse if known).
4. After confirmation, run `scripts/intake-draft.ts --dry-run` -> `--commit`.
5. Deliver `/admin/edit/[id]` link + TG/WA copy. When the flavor manifest arrives later, update the same record and switch to `detailed`.

---

### Path C: Lifecycle Update (Sold Out / Restock / Price Change)
- **Mark Sold Out**: Never delete the listing. Update status to `sold` in Admin (`/admin/edit/[id]`) so the URL keeps 200 status, canonical, SEO traffic, and automatically serves live alternatives.
- **Restock Same Model**: Reuse the existing URL slug (preserves SEO authority), update `stock_rows`, `quantity`, `last_verified_at`, and switch status back to `active` in Admin.
- **Update Unreleased Draft**: Pass `--update-id <draft-uuid>` to `scripts/intake-draft.ts` (script blocks updating non-draft records for safety).

---

## Packet JSON Schema (`vape-stock-intake-v2`)

```json
{
  "format": "vape-stock-intake-v2",
  "title": "Brand Model Disposable Vape",
  "slug": "brand-model",
  "brand": "Brand",
  "model_name": "Model",
  "product_type": "Disposable Vape",
  "stock_mode": "detailed",
  "warehouse_location": "Los Angeles, USA",
  "price": 2.45,
  "contact_visibility": "public",
  "moq": 500,
  "moq_public": false,
  "puff": 50000,
  "nicotine": "5%",
  "e_liquid": "20ml",
  "production_date_text": null,
  "verified_date": "2026-12-08",
  "is_featured": false,
  "is_urgent_clearance": true,
  "supplier_declared_total": 26900,
  "stock_rows": [
    { "flavor": "Blue Razz Ice", "configuration": "", "nicotine": "5%", "quantity": 5000 }
  ],
  "product_parameters": [
    { "name": "Battery", "value": "850mAh Type-C" }
  ],
  "stock_notes": "Factory-sealed master cartons (200 pcs/carton). Mixed flavors supported."
}
```
