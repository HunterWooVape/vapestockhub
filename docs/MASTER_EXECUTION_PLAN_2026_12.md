# VapeStockHub 全面重构执行开发方案与后期规划

> **文档角色**：本项目当前唯一对齐基线（SSOT）。涵盖 **架构决策、三阶段开发执行清单、Agent 自动化 Skill 与 SOP 体系、SEO 关键词矩阵、运营增长闭环与 MVP 结案标准**。
> **更新日期**：2026-12-09（Semrush 实测校准 + UX/DX/AX 设计铁律已拍板）
> **北极星指标**：**每周有效 B2B 询盘数（Valid Inquiries / Week）**
> **第一设计律（全站 & 后台通用）**：**砍掉标语、提示文字和次要标签。如果一个页面非得靠这些东西才看得懂，那就去改布局。每个决定都要同时提升用户体验（UX）、开发者体验（DX）和智能体体验（AX），且不能弄坏任何现有功能。**

---

## 1. 战略定调与核心架构决策（已拍板）

### 1.1 站点定位升级
- **旧定位问题**：视觉与结构偏传统 B2B 商务展示官网，且现网 43 条库存全为 `sold`（0 条在售），缺乏清仓尾货“快、低价、稀缺、实时流动”的紧迫感。
- **新定位**：**Live Vape Clearance & Closeout Stock Desk（全球电子烟尾货清仓实时看板）**。
- **首屏 3 秒心智**：访客打开首页，无需翻页即可立刻看到：① 这里是电子烟清仓尾货资源池；② 当前最新上架了什么品牌/型号、现货数量、参考价或控盘询价状态、所在仓库；③ 货走得很快（真实上架时效 + 近期售罄动态），点击即连 Telegram / WhatsApp 抢货。

### 1.2 双模式价格与视觉锚点体系（商业规则）
| 货盘类型 | 业务含义 | 卡片第一视觉锚点 | 视觉标签示例 |
| --- | --- | --- | --- |
| **公开价货盘（Public Price）** | 价格有冲击力、用来吸引点击和快速筛选的清仓货 | **放大高亮单价数字**（如 `$1.85 / pc`） | `URGENT CLEARANCE` / `UNDER $3` |
| **控盘询价货盘（Contact for Price）** | 有掌控权、利润空间好、适合深入谈量议价的一手大货 | **现货规模 + 仓库 + 独家直供感**（绝不呈现“残缺感”） | `DIRECT LOT · INQUIRY PRICE` / `26,900 pcs · US Stock` |
| **快速询盘货盘（Availability on Request）** | 有可靠上游货源消息但暂无完整口味表，抢先上线接单与抢 SEO 收录 | **品牌型号 + 核心参数 + 实时查货 CTA** | `FRESH SOURCE · CHECK STOCK` |

### 1.3 信息架构与分类页取舍（Taxonomy）
| 维度 | 前台导航与首页露出 | 卡片主信息 | SEO 路由策略 | 决策原因 |
| --- | --- | --- | --- | --- |
| **`Market`（主推市场）** | **彻底撤除** | **撤除**（后台仅作可选备注） | 路由 `/market/[slug]` 静默保留不报 404，不给主权重 | 尾货跨区套利普遍，标市场反而劝退买家；Semrush 实测区域词搜索量接近 0 |
| **`Warehouse`（货仓位置）** | **全面提权**（首页快捷筛选 + 列表主筛选项） | **核心高亮字段**（如 `US Warehouse` / `EU` / `Shenzhen`） | 某仓达到 `>= 5` 条在售货盘后开启 `/warehouse/[slug]` | 买家最关心货在哪；`eu warehouse vapes` / `vape warehouse usa` 均为 KD 0 蓝海词 |
| **`Brand`（品牌）** | 精简保留入口（顶部轻导航 + 首页紧凑品牌胶囊） | 核心字段 | **保留并强化 `/brand/[slug]`** | B 端精准高转化词（`geek bar wholesale` 1900、`lost mary wholesale` 140 等） |
| **`Price Range`（价格带）** | 首页/导航收敛为 **`Clearance (<$3)`** 快捷入口 | 价格锚点 | **保留并强化 `/price/under-3`** | 承接全站最大蓝海清仓词（`cheap disposable vapes` 2400、`clearance disposable vapes` KD 0） |
| **历史售罄库存（`sold`）** | 首页不铺大卡片（仅顶部跑马灯/极简成交条）；列表页沉入 `Past Deals` Tab | 明确 `Sold Out` 灰色态 | **永久保留 200 状态、canonical 与 Sitemap**；详情页首屏置顶“在售平替推荐” | 保住历史型号词 SEO 流量，并转化为当前在售货盘或定制寻货询盘 |

---

## 2. 分阶段执行开发方案（3 Steps）

### Step 1：清理止血、补齐底层能力、建立 Agent-First 入库 Skill 与恢复活货

> **目标**：终结“工作区混乱 + 线上 0 在售”状态，把从原料到草稿的时间压缩到 **2 分钟以内**，为后续 UI 改版和流量恢复提供真实活货弹药。

#### 1A. 工作区剥离与底层能力收口
- **安全归档暂缓代码**：将未发布且存在保密边界待审的 Feishu 同步 & DeepSeek 后台代码完整保存到独立本地分支 `archive/deferred-feishu-deepseek`，保持主干干净。
- **整理并验证 Step 1A 可上线功能包**：
  - 本地私有主图上传与受控读取接口（`supabase/migrations/20261105120000_add_inventory_main_image_bucket.sql`、`src/app/images/inventory-media/[key]/route.ts`、`src/lib/inventory-main-image.ts`）
  - 快速库存询盘模式 `stock_mode: 'on_request'`（`supabase/migrations/20261106120000_add_inventory_stock_mode.sql`、`src/lib/inventory-lifecycle.ts`、`src/lib/inventory-entry.ts`）
  - 整份 JSON 粘贴辅助（`src/components/inventory/InventoryEntryPaste.tsx`、`src/lib/inventory-entry-paste.ts`）
- **质量门禁**：全量 `npm run lint`、`npx tsc --noEmit`、单元测试（`scripts/test-*.test.ts`）与 `npm run build` 全部通过。
- **生产部署顺序**：先在 Supabase 生产环境应用 `20261105120000` 与 `20261106120000` 两条 SQL 迁移，再推送部署应用代码。

#### 1B. 专属 Agent Skill + 受控一键入库脚本 + 唯一精简 SOP
- **项目级 Skill**：`.agents/skills/vape-stock-intake/SKILL.md`
  - **路径 A（标准清仓清单）**：多模态读图/读表 -> 提取口味×数量、拆规格、合并同规格重复项、核对总计差异 -> 查官方参数（未知留空）+ 选干净主图 -> 生成 SEO 字段 + 脱敏公开说明 + Telegram/WhatsApp 分发文案。
  - **路径 B（快速询盘 `on_request`）**：凭品牌/型号快速核实官方参数与主图 -> 按 `on_request` 模式入草稿并出分发文案。
  - **路径 C（状态与补货更新）**：改价、标 `sold` 售罄、同款新批次补货复用原 URL。
  - **安全铁律**：供应商、底价、原图/OCR 原文绝不公开；价格/MOQ/差异必须人工确认；脚本硬编码只允许写入 `status = 'draft'`，人工在后台预览后点 Publish。
- **受控入库脚本**：`scripts/intake-draft.ts`
  - 支持 `--dry-run` 校验与 `--commit` 写入；复用后台同等校验规则；自动上传主图至私有桶 `inventory-main-images`，写入 `inventory` 表为 `draft`，输出后台编辑链接与 TG/WA 分发文案。
- **精简 SOP**：重写 `docs/INVENTORY_ENTRY_SOP.md` 为唯一手册，并同步更新 `AGENTS.md`。

#### 1C. 首批真实活货上线 & MVP 收尾闭环
- 用新 Skill 跑通 **3~5 条真实清仓新货**（覆盖公开价、控盘询价、快速询盘三种形态），完成生产后台人工发布与 `MVP_CLOSURE_CHECKLIST.md` P0 全链路验收。

---

### Step 2：首页 & 集合页“清仓紧迫感”改版 + 售罄页平替拦截改造

#### 2A. 高保真交互 HTML 原型（先评审，后迁移）
产出 2 套独立可交互 HTML 原型：
- **方案 A — 「交易终端清仓板（Terminal Stock Desk）」**：顶部 Live Ticker + 极简 Hero（含搜索与指标条）+ 居中长条 Hot Drops 聚焦轮播 + 下方「卡片 / 高密度清单表」双视图切换。
- **方案 B — 「快报闪清卡片流（Live Drop Feed）」**：更强调商品视觉冲击、紧迫标签与双模式价格锚点对比 + 移动端优先的悬浮联系栏。

#### 2B. 首页正式迁移（`src/app/page.tsx` 等）
- 精简导航栏为 `Live Stock` · `Clearance (<$3)` · `Brands` · `Guides` · `Telegram`（撤掉 `Markets`）。
- 顶部 Live Stock Ticker（真实上新时间 + 近期售罄动态，不做假倒计时）。
- Hero 压缩，嵌入实时货盘指标 + 快速搜索 + `Join Daily Clearance Channel`；紧随下方看板内提供紧凑快捷筛选胶囊（`Under $3` + `Direct Controlled Lots` + 热门仓 + 热门品牌）。
- 居中垂直长条 Priority Clearance 优先清仓列表（非轮播，保留方案 A 约 220px 大图 + 方案 B 居中长条信息密度）。
- 升级 `InventoryCard` 支持双模式价格视觉（公开价大数字 vs 控盘直供独家标签）与首页「卡片 / 清单表」切换；首页不再大块展示 6 张 `Past stock`。

#### 2C. 集合页过渡调整
- `/inventory` 增加状态 Tab（`Available Now` / `On Request` / `Past Deals`），默认只看活货；筛选栏去 `Market`、提 `Warehouse`。
- `/brand/[slug]`、`/price/[slug]` 同步新卡片视觉与 `Past Deals` 分区，保持 SEO 阈值与 canonical。
- `/market` 静默保留路由兼容，退出现网主导航。

#### 2D. 售罄详情页“平替拦截” + 移动端 CRO
- 优化 `relatedItems` 匹配逻辑（同品牌在售 -> 同品类/相近口数在售 -> 最新急清在售，彻底去除 `market` 依赖）。
- 售罄详情页将 **「Available Alternatives Right Now」** 提至首屏下方第一视觉位，升级寻货 CTA 文案。
- 新增移动端底部悬浮询盘栏（Sticky Mobile Bar）。

---

### Step 3：SEO 流量突破、内容扩量与站外私域闭环

#### 3A. SEO 关键词布局与页面分工矩阵
| 页面类型 | 主攻关键词方向 | 核心优化动作 |
| --- | --- | --- |
| `/` | `wholesale disposable vapes`, `vape clearance stock`, `bulk disposable vapes` | 保持活跃上新信号、实时库存摘要与核心内链 |
| `/inventory` | `wholesale disposable vapes in bulk`, `closeout vape stock` | 默认展活货；带参数 URL `noindex`，纯净路径承接权重 |
| `/price/under-3` | `cheap disposable vapes` (US 2400), `clearance disposable vapes` (KD 0) | 强化清仓定位文案、低价活货置顶、采购 FAQ |
| `/brand/[slug]` | `{brand} wholesale`, `{brand} bulk`, `{brand} wholesale price` | 重点品牌持续上货达标索引 |
| `/inventory/[slug]` | `{brand} {model} wholesale`, `{brand} {model} bulk price` | 标准货盘 + `on_request` 快速扩充长尾；售罄页首屏平替转化 |
| `/blog/[slug]` | `geek bar alternative` (US 590, KD 5), `vape closeout guide` | 开启 `indexable: true`，正文嵌入当前在售清仓卡片与 TG 入口 |
| `/warehouse/[slug]` | `eu warehouse vapes` (KD 0), `vape warehouse usa` (KD 0) | 单仓累计 `>= 5` 条在售货盘即上线 |

#### 3B. 激活博客内容引擎
- 改造博客详情页支持动态嵌入关联在售库存卡片。
- 首批优先上线 5 篇高意图 B2B 指南（含现有 Geek Bar Alternatives 完善转正）。

#### 3C. 私域复购闭环与站外引流
- **一货三发**（由 `vape-stock-intake` Skill 自动同步产出）：网站页 + Telegram 公开清仓频道快报 + WhatsApp 广播简版。
- 全站挂载 **「Join Daily Clearance Channel」** 沉淀老买家。
- 联动现有电子烟垂类站群做合规交叉导流。

---

## 3. 30 / 60 / 90 天里程碑与运营节奏

| 周期 | 核心目标 | 验收标准 |
| --- | --- | --- |
| **第 1–2 周** | 完成 Step 1 上线 + 入库 Skill 跑通 + 3~5 条活货上线；定稿 Step 2 原型 | 线上活货 `>= 5` 条；单条上新 `< 3 分钟`；MVP P0 闭环 |
| **第 3–4 周** | Step 2 首页/集合页/售罄平替改造正式上线 + 首批 3 篇博客上线 | 全端验收无回归；TG 清仓频道同步稳定更新 |
| **第 2 个月** | 每周保持 `3–5` 条真实货盘滚动上新 + 站群交叉导流 | 累计有效货盘页 `>= 80`；GSC 曝光与点击环比恢复 |
| **第 3 个月** | 视单仓体量开启 `/warehouse/[slug]`；复盘有效询盘与 Phase 2 评估 | 稳定每周有效询盘；评估 VIP 清单/卖家入驻等 Phase 2 能力 |

### 工程与安全长期红线
- 生产数据库保持私有定期备份（绝不上传公开仓库）；
- 公开读路径只走 `public_inventory` 脱敏视图；
- 坚持 **“人审发布、Agent 干脏活”**，任何自动化脚本禁止跳过人工确认直接发布 `active`。

---

## 4. 下一阶段专项改造待办（已拍板排期 · 分会话执行）

> **协作机制**：总规划与架构拍板固定在「框架总讨论」会话维护；每项重执行任务（SEO 改造、后台重构、批量铺货）分别在独立新会话开展，防止上下文污染。

### 4.1 【优先 · 新会话 #1】SEO URL / 关键词体系调整 + 全站文案极简化改造（2026-12-09 Semrush 实测拍板）

- **Semrush 实测依据（US + Global + SERP 核验）**：
  - `vape inventory` / `vape closeout` / `vape overstock` / `vape lots` / `vape surplus` 搜索量均为 `0`；
  - `vape stock`（480 US / 1.2K Global）在 Google SERP 前 3 全部为 **纳斯达克股票代码 `VAPE`**（金融意图，禁止作为主路径或核心 SEO 词）；
  - 真实 B2B 流量与蓝海机会高度集中在 **`wholesale` / `bulk` / `cheap` / `clearance` / `discount` / `supplier`**：
    - `vape wholesale`（US 5,400 / Global 9,300）、`vape wholesale usa`（5,400, KD 37%）、`wholesale vapes`（3,600, KD 38%）、`bulk vapes`（1,000, KD 32%）；
    - 超低难度蓝海：`wholesale disposable vapes`（US 590 / Global 850, **KD 3%**）、`cheap disposable vapes`（1,300, **KD 18%**）、`clearance disposable vapes`（US 110 / Global 180, **KD 1%**）、`discount disposable vapes`（110, **KD 16%**）、`vape supplier`（480, **KD 11%**）、`geek bar wholesale`（1,000, **KD 16%**）、`foger vape wholesale`（140, **KD 5%**）、`raz vape wholesale`（90, **KD 2%**）。
- **已拍板 URL 与路由架构**：
  1. **主列表与详情路径切换**：`/inventory` → **`/wholesale`**，`/inventory/[slug]` → **`/wholesale/[slug]`**；
  2. **无损 301 重定向**：在 `next.config.ts` 为 `/inventory` 与 `/inventory/:slug` 配置 `permanent: true` 永久重定向，100% 承接 42 条历史 `sold` 与现有活货权重；
  3. **新增顶级清仓专题页 `/clearance`**：聚合展示所有 `is_urgent_clearance = true` **或** 公开单价 `< $3` 的在售货盘（覆盖急清控盘询价货与低价清仓货），主攻 `clearance disposable vapes` / `clearance vapes` / `cheap disposable vapes`；保留 `/price/under-3`（及 `/price/[slug]`）作纯价格带筛选页；
  4. **彻底退出 `/market` 权重分配**：从 `sitemap.ts` 移出 `/market` 与 `/market/[slug]` 并设为 `noindex, follow`（路由仍保 200 不 404）；
  5. **路由常量化（DX/AX）**：抽取统一路径常量（如 `WHOLESALE_BASE_PATH = '/wholesale'`），清理散落的 169 处 `/inventory` 硬编码，并同步更新 `sitemap.ts`、`canonical`、JSON-LD、`scripts/smoke-test.js`、`scripts/intake-draft.ts` 与 `.agents/skills/vape-stock-intake/SKILL.md`。
- **全站文案精简与 UX/DX/AX 原则**：
  - 全面替换 `layout.tsx`、导航、Footer、首页、列表、详情、品牌/价格/清仓/指南页中的冷门词 `inventory` / `marketplace` 为自然 B2B 行业词（`Wholesale` / `Bulk` / `Clearance` / `Supplier` / `Warehouse`）；
  - **严格砍掉标语、提示文字和次要标签**：靠版式层级与硬数据（型号、口数、仓位、数量/单价、主 CTA）自解释，零废话、零重复徽标；
  - 顺手收口 Grok 二轮 3 条微瑕（`resolvePublicBroadcastSiteUrl` URL 解析加固、售罄全 `on_request` 平替副标题、`$5 to $8` 文案口径）。

### 4.2 【次优先 · 新会话 #2】后台管理系统（`/admin`）全面重构优化

- **痛点**：现有 `src/app/admin/page.tsx`（926 行）围绕旧“供应商前台提报 + 人工搬砖”设计，冗余提示与废弃字段过多，未适配 Agent-First 工作流。
- **改造蓝图（UX + DX + AX）**：
  - 砍掉冗长提示文字与次要标签，围绕 `Draft 待发 / Live 在售 / Sold 售罄 / All` 清晰分栏重构工作台；
  - 拆分巨型单文件为职责清晰的模块，废弃 `Market` 等低频字段收纳折叠；
  - 编辑审校页所见即所得预览 Dark Studio 1:1 主图、支持 `on_request` ↔ `detailed` 快速切换与一键 `Publish` / `Mark Sold`；
  - 发布成功后内嵌最新 `/wholesale/[slug]` 链接的 TG/WA 群发话术一键复制；附极简 `Leads` 近期询盘概览；保留既有鉴权、脱敏视图与与 `intake-draft.ts` 共享的数据契约。

### 4.3 【日常独立会话】持续铺活货 & MVP 结案收尾

- **铺货**：先人工发布待审草稿 `WAKA Ghost 24K`，再通过独立上新会话滚动上新至 `5+` 条真实活货；任一货仓达 `>= 5` 条在售即开启 `/warehouse/[slug]`；
- **MVP 正式结案补齐**：完成 1 次真实前后台 + TG/WA 点击 `leads` 入库实测、配置生产数据库私有定时自动备份、补齐运营闭环（复核节奏 / 有效询盘口径 / 周复盘模板）；
- **内容与评测源扩充**：博客指南从 3 篇扩到 5 篇；S2 独立评测媒体白名单随后续补充录入 Skill 与 SOP。
