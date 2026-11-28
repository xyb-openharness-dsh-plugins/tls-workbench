# 项目规格 v0.1 · 小溶护宝 TlsPal（CX-014A）

- 状态：v0.1.0 实现对齐版（对齐 `docs/TLS-DOMAIN-CONTRACT.md`、`schema/schema.sql`、`lib/db.mjs`、`dsh/server.js`、`public/app.js`）
- 诚实声明：`0 患者访谈 · 0 临床审核`；仅作本机数据整理、化验趋势对照与复诊沟通准备，不替代主诊医师与药师评估。

## 1. 明确不做（边界清单）与四条不可让步

本工作台严格守住以下四条不可让步红线，任何页面文案、数据结构、派生逻辑与导出模板均不得越界：

1. **不诊断、不自动判定 LTLS / CTLS、不分级**：Cairo-Bishop 实验室四要素（血尿酸、血钾、血磷、校正钙）与临床要素（肌酐升高、心律失常、抽搐）只照录病历原话与主管医生结论，工作台不推算是否构成实验室或临床 TLS，不设 `diagnosis` / `risk_level` / `severity` / `verdict` 等判定列。
2. **不推荐治疗或剂量选择**：全界面、AI 草稿与科普概要均不出现「建议/应当/推荐/可以使用/停药/加量/减量」等治疗指令；降尿酸药物（别嘌醇、非布司他、拉布立酶）、水化、利尿与肾脏替代治疗一律按医嘱原话登记。
3. **阈值只作「对照」**：指标卡徽章严格采用「对照 Cairo-Bishop 2004 · 达/未达阈值（对照）」口径并附免责说明；涉及实验室参考上限倍数（`×ULN` 型，如 `SCr ≥ 1.5×ULN`）的规则本台不启用，仅展示客观数值与报告自带参考区间。
4. **临床研究只陈述登记事实，不判断入排结论**：临床试验粗筛在展示层实时计算字段命中比例（`pct` 命名「登记字段符合度」并随附 `n / m` 分母行），不落库判读列、不宣称「有资格」或「疗效预测」；登记状态一律标注「未核实，以官方登记页与主诊医生为准」。

### 首屏双红线护栏（看板与安全专护永远可见）

- **红线一（急诊红旗 `.redline-item.flag`）**：高钾致命心律失常（心悸、胸闷、心跳忽快忽慢、手脚麻木或严重乏力）或少尿（`<400 mL/24h`）/无尿（`<100 mL/24h`）→ 立即联系主管团队或拨打 120 急诊。
- **红线二（绝对禁忌 `.redline-item.contra`）**：拉布立酶（Rasburicase）遇 G6PD 缺乏为绝对禁忌（可致急性溶血与高铁血红蛋白血症），用药前须有 G6PD 检测结果并由医生与药师核对；本台只登记检测原文，不替患者判断。

## 2. 问题、用户与最小闭环

详见 [BRIEF.md](BRIEF.md)。最小闭环覆盖：
- **建档与双演示档案并存**：内置合成演示档案 `profile-a`（陈国栋，52 岁男，Burkitt 淋巴瘤高肿瘤负荷诱导化疗首程，别嘌醇→拉布立酶，G6PD 正常，高钾急诊处置后恢复）与 `profile-b`（林淑敏，66 岁女，CLL 维奈克拉剂量爬坡门诊监测，eGFR 52，非布司他，G6PD 偏低且医生结论避免拉布立酶）；支持新建真实患者档案（`is_demo=0`）并同库持久化。
- **采集与核对**：手工表单登记化验/治疗/水化打卡/高钾心电/G6PD 核对/肾内科会诊/复诊问题/私密感受，或通过本机文本抽取（MinerU 六部件）生成待核对候选（`in_use=0`），人工确认后再入 `lab_results` 并对同指标同日同值自动分流至 `import_conflicts`。
- **回看与复诊导出**：看板全景、4 组 8 项 3D 翻转指标卡、5 刻度多指标一图秀、临床研究粗筛、一键生成脱敏复诊草稿（仅填入输入框、不自动发送）。

## 3. 方案与宿主架构

- **数据层**：Node.js 内置 `node:sqlite`（`DatabaseSync`，启用 `PRAGMA foreign_keys = ON` 与 `WAL` 模式），25 张规范化业务表 + `schema_migrations` 迁移账本，零第三方数据库二进制依赖。
- **服务端**：`dsh/index.js` 注册精确健康检查 `/api/tls/health`、API 前缀 `/api/tls` 及 UI 静态前缀 `/tls`，并经 `ctx.connection.requestRejection(req)` 强制鉴权；`dsh/server.js` 负责 REST 路由、静态路径穿越防护与 `__VERSION_DISPLAY__` / `__BUILD_DATE__` / `__API_BASE__` 运行时令牌注入。
- **客户端外壳**：`src/client.js` → `scripts/build-client.mjs` → `lib/client.js`；从 `lib/layout.js` 单源注入 `customFrame: true`、`businessSide: 'left'`、`businessWidth: 0.65` 及 `AGENT_PANE`（默认 `0.35`、范围 `0.25–0.45`、步进 `0.02`）。

## 4. 功能范围（8 个一级导航与二级页签）

| 一级导航 key | 名称 | 二级页签（`sub`） | 核心读写实体 / 数据源 |
|---|---|---|---|
| `dashboard` | 看板 | `overview`（全景总览）、`alerts`（随访提醒与待问） | `subjects`、`lab_results`、`hydration_io_logs`、`visit_prep_items`、`tls_diagnosis` |
| `metrics` | 指标 | `cards`（4 组 8 项 3D 翻转卡）、`table`（全部测量明细） | `metric_defs`、`metric_group_titles`、`lab_results` |
| `timeline` | 一图秀 | `chart`（多指标一图秀）、`lanes`（治疗泳道明细） | `lab_results`、`treatment_courses` |
| `treatment` | 降尿酸与水化 | `regimen_plan`（降尿酸与水化泳道）、`diagnosis`（Cairo-Bishop 要素与医生结论原文）、`metabolic_milestones`（代谢四联与肾功里程碑） | `treatment_courses`、`tls_diagnosis`、`metabolic_panels` |
| `care` | 安全专护 | `hydration_io`（水化出入量打卡）、`hyperk_cardiac`（高钾与心电监护）、`urate_g6pd`（降尿酸药物与 G6PD 核对）、`rrt_nephro`（肾内科会诊与肾替代记录） | `hydration_io_logs`、`hyperk_cardiac_logs`、`urate_g6pd_logs`、`rrt_nephro_logs` |
| `trials` | 临床研究 | `match`（临床研究粗筛对照）、`saved`（已收藏待问） | `data/trials-2026.json`、`public/trial-match.js`、`trials_matches` |
| `records` | 资料与报告 | `docs`（报告与原件）、`meds`（在用药物）、`hospitals`（就诊医院）、`import`（本机文本抽取） | `reports`、`documents`、`meds`、`hospitals`、`import_*` |
| `visits` | 复诊与私密 | `prep`（复诊问题清单）、`feelings`（私密感受 · 三出口隔离） | `visit_prep_items`、`feelings_logs` |

另有顶栏全局功能：疾病概要弹层（`? 疾病概要`，加载 `public/primer-data.js` 与 `docs/DISEASE-PRIMER.md` 同源四段科普）、主题切换、大字模式（`body.large`）、新建档案弹窗、AI 对话面板开关。

## 5. 数据、API 与外部信息合同

- 数据模型详见 [SCHEMA.md](SCHEMA.md)，HTTP 接口详见 [API-CONTRACT.md](API-CONTRACT.md)。
- **临床研究快照合同**：`data/trials-2026.json` 含 30 条 ClinicalTrials.gov 真实 NCT 登记条目（快照日期 `2026-11-27`），经 `GET /api/trials` 检索并在前端由 `window.TRIAL_MATCH` 计算 4 个 TLS 亚型偏好（`tls_urate_lowering` / `tls_hyperk_renal` / `tls_venetoclax_ramp` / `tls_cart_highburden`）；健康志愿者与预防性疫苗研究硬性排除（`pct: 0`）。
- **私密记录三出口隔离**：`lib/privacy.mjs` 的 `filterPublicRecords()` 与 `stripPrivateFromBootstrap()` 为唯一过滤实现，看板摘要、复诊导出、AI 对话上下文三出口强制排除 `is_private=1`（`feelings_logs` 缺省 `is_private=1`）。
- **密钥与数据目录卫生**：资料目录拒绝主目录根、桌面、下载根与 `/tmp`（见 `checkDataDir()`）；MinerU Token 解析严格遵循「本机密钥文件（`~/.tls-workbench/mineru-token`，0600）先于环境变量 `MINERU_TOKEN`」，绝不落库、不进日志，接口仅回显后 4 位掩码。

## 6. DSH 原生 AI 对话入口与面板

- 外壳采用 `customFrame: true`，左侧为同源业务 `<iframe>`（`UI_ENTRY = '/tls/'`），右侧常挂载 DSH 原生 `conversation` 节点并用 `display` 切换显隐，避免收起时丢失会话草稿。
- 会话归属通过 `service.currentSession()` 与 `service.ownsSession(id)` 联合判定；业务页点击「送到 AI 整理」通过同源 `postMessage({ type: 'tls:agent-draft', prompt })` 写入草稿，**只填入不自动发送**。
- 分隔器支持指针拖动与键盘 `ArrowLeft` / `ArrowRight` / `Home` / `End`（范围 `25%–45%`，持久化至 `localStorage`）；容器宽 `<760px` 自动降级为抽屉层。

## 7. 验收与交付

- 质量门禁由 `package.json` 的 `npm run check`（前置 `check-frontend-syntax.mjs` 与 `check-css-classes.mjs`，总计 25 项脚本检查）、`npm test`（16 项自动化单测）与 `npm run audit`（`check-conformance.mjs`）组成。
- 视觉验收通过 `scripts/capture-shots.mjs` 生成 `docs/screenshots/01-overview.png`、`02-metrics-3d-flip.png`、`03-onemap.png` 并人工审阅，详见 [DEV-REQUIREMENTS-2026-11-28.md](DEV-REQUIREMENTS-2026-11-28.md) 与 [TASKS.md](TASKS.md)。
