# 开发实施计划（DEV-PLAN）· 小溶护宝 TlsPal（CX-014A）

## 1. 目标与范围

以家族基线工作台架构为基础，交付面向肿瘤溶解综合征（TLS · CX-014A）的本机优先个人健康工作台 `@xyb-community/tls-workbench`（`v0.1.0`），覆盖：
- 本机 SQLite 25 表规范化存储与迁移冻结；
- DSH Desktop 插件双端（`dsh/index.js` 服务端 + `lib/client.js` `customFrame: true` 外壳）；
- 8 个一级业务模块、首屏双红线护栏、4 组 8 项 3D 翻转指标卡、5 刻度 `padR=168` 多指标一图秀；
- 36 号疾病概要四段同源与 35 号临床研究 30 条真实 NCT 快照粗筛。

## 2. 分阶段执行路径

| 阶段 | 交付物 | 依赖 | 完成判据 |
|---|---|---|---|
| 阶段 1 · 域合同与 Schema 冻结 | `docs/TLS-DOMAIN-CONTRACT.md`、`schema/schema.sql`、`schema/0001_initial.sql`、`schema/freeze-contract.md` | 病种查重通过 | 25 表建库成功、0 判读列、SHA-256 冻结记录落盘 |
| 阶段 2 · 持久化与服务壳层 | `lib/db.mjs`、`lib/privacy.mjs`、`lib/identity.js`、`lib/layout.js`、`dsh/workbench.js`、`dsh/mineru.js`、`dsh/server.js`、`dsh/index.js`、`src/client.js` → `lib/client.js` | 阶段 1 | `build-client --check` 通过、API 路由全通、8 项 MinerU 抽取通过、11 分桶隐私隔离通过 |
| 阶段 3 · 前端业务与演示种子 | `public/index.html`、`public/style.css`、`public/demo-data.js`、`public/app.js` | 阶段 1–2 | 双红线常显、陈国栋/林淑敏双档案可切换、全部弹窗写入 SQLite、`check-css-classes` 未定义类 ≤ 2 |
| 阶段 4 · 科普概要与临床研究 | `public/primer-data.js`、`docs/DISEASE-PRIMER.md`、`README.md`、`data/trials-2026.json`、`public/trial-match.js` | 阶段 1 | 30 条唯一真实 NCT、`check-primer-links.mjs` 通过、4 个 TLS 亚型粗筛通过、文案红线 0 命中 |
| 阶段 5 · 规范文档与质量门禁 | `docs/*.md`、`docs/PARITY.csv`、`test/*.test.mjs`、`scripts/capture-shots.mjs` | 阶段 1–4 | `npm run check`（25 项）、`npm test`（16/16）、`npm run audit` 全绿 |
| 阶段 6 · 视觉验收与 Release 发布 | `docs/screenshots/01-overview.png`、`02-metrics-3d-flip.png`、`03-onemap.png`、`release/*.tgz`、`v0.1.0` Release | 阶段 5 | Puppeteer 0 控制台报错、3 张截图人工肉眼审阅、`.tgz` 校验与装机自检 |

## 3. 架构硬边界与防回归机制

1. **同源防漂移**：指标目录与演示数据唯一源为 `public/demo-data.js`，SQLite 播种直接读取该文件；客户端布局参数唯一源为 `lib/layout.js`，由 `scripts/build-client.mjs` 注入 `lib/client.js`；版本号唯一源为 `VERSION`，由 `scripts/build-version.mjs` 派生至 `lib/version.js`。
2. **双门禁前置**：`package.json` 的 `check` 脚本首两项固定为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`，防止前端语法损坏或未定义样式类导致的布局错位。
3. **不越权原则**：工作台绝不自动判定 LTLS/CTLS、不推算风险等级、不给出用药或剂量指令；任何外部目录（如仓库外 `.github` 与宿主其他插件配置）不在本计划变更范围内。
