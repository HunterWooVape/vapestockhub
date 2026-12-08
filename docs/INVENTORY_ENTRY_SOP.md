# VapeStockHub 库存建档与发布 SOP（唯一标准操作手册）

> **定位**：Agent-First 受控草稿入库 + 人工后台终审发布（SSOT）。
> **核心铁律**：脚本与 Agent 永远只写 `status = 'draft'`，绝不自动发布；严禁泄漏供应商、底价、联系方式、原始截图或未公开报价。
> **关联规范**：[PRODUCT_IMAGE_STANDARD.md](./PRODUCT_IMAGE_STANDARD.md)（Dark Clearance Studio 主图标准） · [vape-stock-intake Skill](../.agents/skills/vape-stock-intake/SKILL.md)

---

## 1. 两种货盘分层（L1 / L2）

| 分层 | 模式 (`stock_mode`) | 适用场景 | 核心字段策略 |
| :--- | :--- | :--- | :--- |
| **L1 快速寻货** | `on_request` | 仅提供「品牌 + 型号」，暂无实盘表或先测需求 | S1–S3 核验硬件参数 + **参考口味池**（前台明标 *Reference flavor lineup · Confirm live stock*）+ Dark Studio 主图；数量/价格/MOQ 均留空 |
| **L2 现货清仓** | `detailed` | 已拿到实盘清单/报价 | 严格按实盘写入 `stock_rows` 与加总 `quantity`；支持「公开清仓价」或「控盘直供隐藏价」 |

---

## 2. 信源分级（S1–S4，借鉴 Official-First 多源核验）

- **S1 直接权威源**：品牌真官网产品页/规格表、你提供的实盘表 → 硬参数终审、官图底材、官方口味。
- **S2 独立垂直评测**：`vaping360.com`、`ecigclick.co.uk`、`vapingpost.com` → 补充 S1 未披露的硬参数（如烟油容量），隔离 US/EU 版本。
- **S3 合规头部零售商**：`elementvape.com`、`mipod.com`、`vapesourcing.com` → 补齐型号标准参考口味；仅当 **≥ 2 个独立 S2/S3 一致** 时可补 S1 缺失参数；禁抄文案与水印图。
- **S4 拒收源**：SEO 农场、AI 摘要、客座稿农场（如 `myvapereview.com`）、仿冒官网域名 → 一律禁用。

---

## 3. 主图标准（Dark Clearance Studio）

所有主图统一走 `npm run normalize-packshot -- --input <raw> --slug <slug>`：
- 自动提取/保留透明底母版至 `.local/inventory-reference/masters/<slug>.png`；
- 合成 `1200 × 1200 WebP`（`<= 120 KB`）暗黑交易台 Studio 背景至 `.local/inventory-reference/main-images/<slug>.webp`；
- 必须视觉复核边缘干净、无白边、无零售商水印。

---

## 4. 标准化 4 步执行流

1. **丢素材给 Agent**：直接发送品牌+型号（走 L1 `on_request`）或表格/截图/文字（走 L2 `detailed`）。
2. **一页确认表拍板**：Agent 完成信源核验、口味整理、Dark Studio 主图合成并输出一页中文确认表；你确认仓库、价格/可见性、MOQ 与标签（`Featured` / `Urgent Clearance`）。
3. **预检并写入草稿**：
   ```bash
   npx tsx scripts/intake-draft.ts --input .local/intake/work/<slug>.json --image .local/inventory-reference/main-images/<slug>.webp --dry-run
   npx tsx scripts/intake-draft.ts --input .local/intake/work/<slug>.json --image .local/inventory-reference/main-images/<slug>.webp --commit
   ```
4. **人工终审发布 + 群发**：点开 `/admin/edit/[id]` 核对页面效果并手动点击 **Publish**，复制同步生成的 Telegram / WhatsApp 话术发送。

---

## 5. 售罄与返货规则
- **售罄**：绝不删除页面，在后台改 `status = 'sold'`，保留 URL 200 OK 与 SEO 权重，自动触发售罄页首屏平替拦截。
- **返货 / L1 升 L2**：复用原 slug 补齐 `stock_rows` 与价格，切换 `detailed` 后发布。
