# VapeStockHub 产品上架与库存生命周期 SOP（Agent-First 唯一手册）

> **更新时间**：2026-12-08
> **适用范围**：日常所有新货上架、快速询盘建档、售罄与补货更新。
> **配套 Skill**：`.agents/skills/vape-stock-intake/SKILL.md`
> **配套脚本**：`scripts/intake-draft.ts`（`npm run intake-draft`）

---

## 核心分工（人做决策，Agent 干脏活）

- **你只做 2 件事（总耗时 < 2 分钟）**：
  1. 把任何原始库存素材（Excel、微信/WhatsApp 截图、PDF 报价单、文字清单，或一句话）直接扔给 Agent，顺手说明仓库与意向定价策略。
  2. 审阅 Agent 给出的**一页核对表** -> 回复确认 -> 打开返回的后台预览链接，确认无误后手动点击 **Publish（发布）**，并顺手粘贴发 Telegram / WhatsApp。
- **Agent 自动完成**：多模态解析明细 -> 合并同规格重复项 & 标红总计差异 -> 查官方参数 & 准备无水印主图 -> 脱敏生成英文 B2B 字段 -> 上传私有主图并写入 Supabase `draft` -> 同步输出 Telegram 频道快报 + WhatsApp 广播文案。

---

## 三条标准操作路径

### 路径 A：标准清仓上架（有库存明细 / 截图 / Excel）
1. **丢素材**：把表格、清单截图、聊天文字直接发给 Agent，附带说明：仓库位置、是否公开参考价（或控盘隐藏价）、是否标 `Urgent Clearance` / `Featured`。
2. **一页核对**：重点检查 Agent 列出的 4 项：
   - 口味与数量合计（如与供应商原总计有差异，Agent 会标红提醒，一律以核对后明细合计为准）；
   - 不同配置（如 `Full Kit` / `Pod Only`）与不同浓度是否已分开保留；
   - 价格（公开价 / 控盘隐藏价 / 仅询价）与 MOQ 可见性；
   - 缺失项是否已保持留空（不猜默认 MOQ、不猜日期）。
3. **确认入草稿**：你回复确认后，Agent 运行 `scripts/intake-draft.ts --commit`，上传主图到私有桶并写入 `status = 'draft'`，返回 `/admin/edit/[id]` 链接 + TG/WA 分发文案。
4. **人工终审发布**：打开后台链接预览电脑/手机效果 -> 点 **Publish** -> 把生成好的文案发到 Telegram 频道与 WhatsApp 广播。

### 路径 B：快速库存询盘（只有靠谱货源消息，暂无明细）
- **触发口令**：`快速库存询盘｜品牌：{品牌}｜型号：{型号}`（可选附带仓库位置）。
- Agent 核实官方参数与干净主图，按 `stock_mode: "on_request"` 写入草稿；前台显示 **Availability on Request**，隐藏数量/口味/价格/MOQ，通过 **Request Stock Details** 接询盘并抢占长尾型号 SEO 收录。
- 后续拿到完整清单后，在同一条记录补齐明细并切回 `detailed` 模式，原 URL 权重完整继承。

### 路径 C：售罄、补货与改价（生命周期维护）
- **卖完标售罄**：在 `/admin/edit/[id]` 将状态改为 **`sold`**。**严禁删除记录**——保留原 URL 200 状态与 SEO 流量，由售罄详情页自动承接平替推荐与定制寻货。
- **同款补货**：复用原记录 URL，更新明细、总量、价格与最新核实日期后切回 **`active`**。
- **未发布草稿修改**：可用 `scripts/intake-draft.ts --update-id <draft-uuid> --commit` 覆写草稿（脚本硬拦截非 `draft` 记录，防误改线上数据）。

---

## 不可突破的四条红线

1. **绝不自动发布**：任何脚本与 Agent 只能写入 `draft`，最终上线必须由管理员在后台人工点 Publish。
2. **严守保密隔离**：供应商名、成本底价、联系方式、原始截图与 OCR 原文**绝不进入**任何公开字段或 TG/WA 文案；隐藏价与未公开 MOQ 绝不泄露。
3. **只录真实事实**：宣传图上的口味不代表库存；未知参数、价格、MOQ、核实日期一律留空，绝不造假。
4. **用 Warehouse 替代 Market**：前台不再强调主推市场，优先填清 `warehouse_location`（如 `Los Angeles, USA`、`EU Warehouse`、`Shenzhen`）。

---

## 备选通道（手工后台录入）
若偶尔不经过 Agent，仍可在 `/admin/inventory/new` 或 `/admin/edit/[id]` 使用「整份粘贴 JSON + 本地上传主图（<= 2 MB，JPG/PNG/WebP）」手工保存草稿并发布。
