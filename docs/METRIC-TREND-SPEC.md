# 指标趋势 Tab 设计确认表 · 小溶护宝 TlsPal（CX-014A）

- 状态：已对齐实现代码（`public/demo-data.js`、`public/app.js`、`public/style.css`、`schema/schema.sql`）
- 对应一级导航：`metrics`（「指标 · 4 大分组 8 项与 3D 翻转卡」），二级页签：`cards`（4 组 8 项指标卡）与 `table`（全部测量明细）

| 事项 | 小溶护宝 TlsPal 实际口径 |
|---|---|
| 用户 / 场景 / 一次任务 | 高肿瘤负荷化疗、维奈克拉爬坡或 CAR-T 期患者及照护者，3 分钟内浏览 4 组 8 项溶瘤代谢与肾功指标最新值、较前次变化与近 4 次历史，并一键登记新化验值 |
| 导航与快捷入口映射 | 看板首屏展示 `dashKeys`（默认 4 张：`URIC_ACID`、`POTASSIUM`、`URINE_24H`、`SCR`），点击「查看全部 4 组指标」直达 `metrics/cards`；点击「全部测量明细」切至 `metrics/table` |
| 分类定义唯一文件与组序 | 唯一同源定义在 `public/demo-data.js` 的 `METRIC_GROUPS` 与 `METRIC_DEFS`，由 `lib/db.mjs` 播种入 `metric_defs` / `metric_group_titles`：共 **4 组 8 项**（1. 尿酸与细胞裂解 2 项；2. 钾与磷 2 项；3. 校正钙与肌酐 2 项；4. 滤过与尿量 2 项） |
| 指标定义、别名与抽取来源 | MinerU 本机抽取别名表定义在 `dsh/mineru.js` 的 `METRIC_DICT`，8 项 key 严格对齐合同：`URIC_ACID`、`LDH`、`POTASSIUM`、`PHOSPHATE`、`CORR_CALCIUM`、`SCR`、`EGFR`、`URINE_24H` |
| SQLite 表与读模型映射 | 落库表 `lab_results`（附 `ver`、`superseded_by`、`is_private`、`method`、`org`、`ref_low`、`ref_high`），通过 `GET /api/bootstrap` 投射为 `profile.labs`；私密记录经 `filterPublicRecords()` 隔离 |
| 阈值对照口径与禁用项 | `badgeForMetric()` 仅对照 Cairo-Bishop 2004 绝对阈值（`UA ≥476`、`K⁺ ≥6.0`、`PO₄ ≥1.45`、`Ca ≤1.75`、`24h 尿量 <400 / <100`）并显式标注「（对照）」；`×ULN` 型阈值（如血肌酐倍数）不启用，仅展示报告参考区间 |
| 单位 / 方法学可比提示 | `EGFR` 备注明确提示「不同公式的数值不可直接比较」；`metrics/table` 逐行展示 `method · org` 与阶段 `carePhase`，便于核对不同检验机构差异 |
| 未知日期 / 空值 / 单点处理 | 缺测值或空记录显示 `—` 与「暂无记录」；单条记录在卡内 sparkline 仅绘制单圆点且**不连线**，底部提示「仅 1 条记录」；≥2 条记录采用平滑曲线绘制并附 `pathLength="1"` |
| 卡片尺寸与响应式布局 | `.flip-card` 固定高度 `194px`（与家族基线一致，翻转零位移）；`.flip-grid` 宽屏 4 列 `repeat(4, minmax(0, 1fr))`，`≤900px` 自动降为 2 列，大字模式（`body.large`）下 `overflow: hidden` 防溢出 |
| 3D 翻转交互与独立状态 | 点击任意 `.flip-card[data-flip]` 仅切换 `state.flipped[metricKey]`（各指标独立存储），正面展示最新值 + 对照徽章 + 迷你趋势 + 较前次变化（`pct` 或 `abs`），背面展示全称 + 对照阈值/参考说明 + 近 4 次历史测量列表 |
| 合成测试数据覆盖 | `profile-a` 陈国栋（5 个时间点，含高钾 6.4 mmol/L、血尿酸 612 μmol/L、24h 尿量 380 mL 红旗峰谷）与 `profile-b` 林淑敏（5 个时间点，维奈克拉 20→400 mg 爬坡平稳趋势，eGFR 49–56）；均标明虚构合成示例 |
| 验收截图与脚本 | 翻卡验收截图路径：`docs/screenshots/02-metrics-3d-flip.png`（由 `scripts/capture-shots.mjs` 自动切换 `profile-b` 并翻转首张卡后拍摄） |
| 架构防漂移约束 | 所有指标明细与一图秀曲线共享同一份 `lab_results` 事实源，不因增减分组 Tab 复制病历数据 |

## 4 组 8 项指标清单（与 `docs/TLS-DOMAIN-CONTRACT.md` 一致）

| 分组 key | 分组标题 | 指标 key | 中文名 | 单位 | 小数位 | 曲线模式 | 变化口径 |
|---|---|---|---|---|---|---|---|
| `urate_lysis` | 1. 尿酸与细胞裂解 | `URIC_ACID` | 血尿酸（UA） | `μmol/L` | 0 | `curve` | `pct` |
| `urate_lysis` | 1. 尿酸与细胞裂解 | `LDH` | 乳酸脱氢酶（LDH） | `U/L` | 0 | `curve` | `pct` |
| `potassium_phosphate` | 2. 钾与磷（高钾红线） | `POTASSIUM` | 血钾（K⁺） | `mmol/L` | 2 | `curve` | `abs` |
| `potassium_phosphate` | 2. 钾与磷（高钾红线） | `PHOSPHATE` | 血磷（PO₄） | `mmol/L` | 2 | `curve` | `abs` |
| `calcium_creatinine` | 3. 校正钙与肌酐 | `CORR_CALCIUM` | 白蛋白校正钙（Ca） | `mmol/L` | 2 | `curve` | `abs` |
| `calcium_creatinine` | 3. 校正钙与肌酐 | `SCR` | 血肌酐（SCr） | `μmol/L` | 0 | `curve` | `pct` |
| `filtration_urine` | 4. 滤过与尿量（少尿红线） | `EGFR` | eGFR（估算肾小球滤过率） | `mL/min/1.73m²` | 0 | `curve` | `abs` |
| `filtration_urine` | 4. 滤过与尿量（少尿红线） | `URINE_24H` | 24 小时尿量 | `mL/24h` | 0 | `curve` | `pct` |
