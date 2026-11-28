# 实施任务与里程碑交接 · 小溶护宝 TlsPal（CX-014A）

- 规格版本：`v0.1.0`（`VERSION` / `package.json` / `lib/version.js` 同源）
- 命名合同：`docs/TLS-DOMAIN-CONTRACT.md`
- 诚实声明：勾选仅基于已落地代码、文件与实跑证据；未执行的门禁、截图实渲与发布动作标为待办。

## M0–M7 里程碑状态

- [x] **M0 · 认领与域命名合同**：确定病种 CX-014A 肿瘤溶解综合征（小溶护宝 TlsPal · `@xyb-community/tls-workbench`），锁定 `docs/TLS-DOMAIN-CONTRACT.md`（4 组 8 项指标、7 张专属表、双红线与双演示档案）。
- [x] **M1 · 宿主接入基线**：完成 `package.json`（含 `data/` 白名单）、`cordis.patch.yml`、`lib/identity.js`（`PLUGIN_ID=tls-main`、`API_PREFIX=tls`）、`lib/layout.js`（`customFrame: true`、`businessWidth: 0.65`）、`src/client.js` 与 `lib/client.js` 构建同步。
- [x] **M2 · SQLite 持久化与冻结合同**：完成 `schema/schema.sql`、`schema/0001_initial.sql`（25 张业务表，0 判读列）、`schema/freeze-contract.md`、`lib/db.mjs`（WAL/外键/同源播种/全表 CRUD）、`lib/privacy.mjs`（11 个分桶三出口隔离）。
- [x] **M3 · 服务端路由与 MinerU 六部件**：完成 `dsh/index.js`、`dsh/server.js`、`dsh/workbench.js`（试验快照切至 `data/trials-2026.json`）、`dsh/mineru.js`（8 项 TLS 指标别名表、Token 文件先于环境变量、重复冲突分流）。
- [x] **M4 · 核心业务界面与双红线**：完成 `public/index.html`、`public/style.css`（含 `.redline-bar`/`.redline-item`/`.flag`/`.contra`/`.redline-ico`）、`public/demo-data.js`（陈国栋/林淑敏双档案）、`public/app.js`（8 一级页、4 组 8 项 3D 翻转卡、5 刻度 `padR=168` 一图秀与降尿酸/水化泳道、全弹窗落库）。
- [x] **M5 · 疾病概要（36 号）与临床研究快照（35 号）**：完成 `public/primer-data.js`、`docs/DISEASE-PRIMER.md`、`README.md` 疾病概要四段同源（`check-primer-links.mjs` 26/26 通过）；完成 `data/trials-2026.json`（30 条真实 NCT）与 `public/trial-match.js`（4 个 TLS 亚型偏好与健康人/疫苗硬排除）。
- [x] **M6 · 自动化单测与文档齐套**：`npm test` 16/16 单测已就绪；`scripts/capture-shots.mjs` 已更新为输出 `docs/screenshots/01-overview.png` / `02-metrics-3d-flip.png` / `03-onemap.png`；核心架构与规范文档（`BRIEF`/`SPEC`/`SCHEMA`/`API-CONTRACT`/`METRIC-TREND-SPEC`/`ONE-CHART-SPEC`/`PARITY`/`DEV-PLAN`/`DIFF-MATRIX`/`DEV-REQUIREMENTS-2026-11-28`）已对齐 TLS 真实实现。
- [ ] **M7 · 全链门禁、实渲截图验收、打包发布与装机验证**：
  - [ ] 运行 `npm run check`（25 项门禁含双门禁前置）与 `npm run audit`（`check-conformance.mjs`）全绿
  - [ ] 运行 `node scripts/capture-shots.mjs` 生成 3 张 2x 高清截图并人工肉眼审阅
  - [ ] 生成 `release/xyb-community-tls-workbench-0.1.0.tgz`、`git tag v0.1.0`、创建 GitHub Release 与装机核验

## 任务台账

| ID | 业务单元 | 拥有文件/模块 | 验收依据 | 状态 |
|---|---|---|---|---|
| T01 | 宿主壳层与客户端构建 | `src/client.js`、`lib/client.js`、`lib/identity.js`、`lib/layout.js`、`dsh/index.js`、`dsh/server.js` | `node scripts/build-client.mjs --check`、`node --check`、文案红线 0 命中 | 已完成 |
| T02 | 数据模型与持久化 | `schema/schema.sql`、`schema/0001_initial.sql`、`lib/db.mjs`、`lib/privacy.mjs` | 25 表迁移冻结、CRUD 与三出口隐私隔离单测通过 | 已完成 |
| T03 | 前端业务页与样式 | `public/index.html`、`public/style.css`、`public/demo-data.js`、`public/app.js` | 8 页签、双红线、4 组 8 项 3D 翻卡、一图秀 `padR=168` | 已完成 |
| T04 | 疾病概要与试验粗筛 | `public/primer-data.js`、`docs/DISEASE-PRIMER.md`、`data/trials-2026.json`、`public/trial-match.js`、`dsh/mineru.js` | 30 条真实 NCT、`check-primer-links.mjs` 通过、8 项 MinerU 抽取通过 | 已完成 |
| T05 | 规格与差异文档齐套 | `docs/BRIEF.md`、`SPEC.md`、`SCHEMA.md`、`API-CONTRACT.md`、`METRIC-TREND-SPEC.md`、`ONE-CHART-SPEC.md`、`PARITY.csv`、`DEV-PLAN.md`、`DIFF-MATRIX.md`、`DEV-REQUIREMENTS-2026-11-28.md` | 与代码 100% 一致、旧域残留 `grep` 0 命中 | 已完成 |
| T06 | 门禁全绿与实渲视觉验收 | `scripts/capture-shots.mjs`、`docs/screenshots/*.png` | `npm run release:check` 退出码 0、0 console errors、3 张截图肉眼验收 | 待执行 |
| T07 | 打包、GitHub Release 与装机 | `release/*.tgz`、`docs/RELEASE.md` | `npm pack`、tag `v0.1.0`、Release 链接与 `check-install.mjs` | 待执行 |
