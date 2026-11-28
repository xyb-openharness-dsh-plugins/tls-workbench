# 小溶护宝 TlsPal 一图秀开发规范（CX-014A 实现口径）

- 实现入口：`public/app.js` 的 `renderTimeline()`（一级导航 `timeline` / 二级 `chart` 与 `lanes`）
- 样式定义：`public/style.css`（`.metric-picker`、`.chk-pill`、`.chart-legend`、`.chart-wrap`、`.chart`、`.swimlanes`、`.swim-legend`、`.pin-box`）
- 验收截图：`docs/screenshots/03-onemap.png`（由 `scripts/capture-shots.mjs` 生成）

## 1. 三个核心合同

| 合同 | 本项目实现口径 | 对应代码位置 |
|---|---|---|
| 可比性 | 8 项指标单位涵盖 `μmol/L`、`U/L`、`mmol/L`、`mL/min/1.73m²`、`mL/24h`，绝不共用同一绝对 Y 轴；图表副标题与底注明示「每条曲线按该指标全期独立归一化，单位不同不可横向比较」 | `public/app.js` `renderTimeline()` |
| 归一化 | 每条连续曲线按自身所选窗口内 `minV–maxV` 归一化到 `0–100%` 绘图区（`plotH = H - padT - padB`），零跨度以 `span = (maxV - minV) || 1` 兜底 | `public/app.js` `curvesBody` |
| 事实源 | 曲线点位直接读取 `profile.labs`（SQLite `lab_results` 经 `filterPublicRecords()` 过滤），顶部泳道直接读取 `profile.treatments`（SQLite `treatment_courses`），与指标卡、明细表、泳道页同源 | `lib/db.mjs` + `public/app.js` |

## 2. 指标清单与默认勾选（4 组 8 项，全为 `chartMode: 'curve'`）

| 编码 | 简称 | 分类 | 单位 | 小数位 | 变化口径 | 颜色 |
|---|---|---|---|---|---|---|
| `URIC_ACID` | 血尿酸 | `urate_lysis` | `μmol/L` | 0 | `pct` | `#b45309` |
| `LDH` | LDH | `urate_lysis` | `U/L` | 0 | `pct` | `#7c3aed` |
| `POTASSIUM` | 血钾 | `potassium_phosphate` | `mmol/L` | 2 | `abs` | `#b91c1c` |
| `PHOSPHATE` | 血磷 | `potassium_phosphate` | `mmol/L` | 2 | `abs` | `#0f766e` |
| `CORR_CALCIUM` | 校正钙 | `calcium_creatinine` | `mmol/L` | 2 | `abs` | `#2563eb` |
| `SCR` | 血肌酐 | `calcium_creatinine` | `μmol/L` | 0 | `pct` | `#475569` |
| `EGFR` | eGFR | `filtration_urine` | `mL/min/1.73m²` | 0 | `abs` | `#0e7490` |
| `URINE_24H` | 24h尿量 | `filtration_urine` | `mL/24h` | 0 | `pct` | `#0369a1` |

- 默认选中（`state.sel` / `dashKeys`）：`['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR']`（4 项，覆盖尿酸、高钾红线、少尿红线与肾功）。
- 本病种无离散散点型指标，全部 8 项均为连续曲线（`chartMode: 'curve'`），且单点数据时严格遵循「**单点不连线**」（`if (!disc && pts.length >= 2)` 才输出 `<path>`）。

## 3. 画布几何与治疗泳道（`W=840, H=336`）

- **边距**：`padL = 46`、**`padR = 168`**（保障右侧末端中文简称 + 数值 + 单位完整显示不裁切）、`padT = 74`（顶部 4 条泳道区）、`padB = 34`（5 刻度 X 轴）。
- **右侧末端标签防重叠**：仅标注每条选中曲线的末点（`x = W - padR + 8`），先按 `y` 升序排列，上下相邻间距 `<16px` 时自动推开并做底界回弹，杜绝标签重叠。
- **5 刻度 X 轴**：固定 `[0, 0.25, 0.5, 0.75, 1]` 五个等分刻度；跨度 `<150` 天显示 `M/DD`，否则显示 `YYYY.MM`，首尾锚点分别 `start` / `end`。
- **顶部治疗泳道（`LANE_Y = [13, 30, 47, 64]`）**：
  - 数据源：`treatment_courses`（`courseKind` 配色：`allopurinol` `#b45309`、`febuxostat` `#2f855a`、`rasburicase` `#c2410c`、`hydration_diuresis` `#0369a1`、`rrt_dialysis` `#6b4c9a`、`other` `#4a6078`）。
  - 区间事件（`x2 - x1 >= 6`）：绘制圆角色条 + 标题文字，贪心分配至最早空闲泳道防止文字碰撞。
  - 时点事件（`x2 - x1 < 6`，如单次给药/急诊处置）：绘制菱形标记 + 贯穿绘图区竖虚线 + 标题。
  - 可通过 `#toggle-episodes` 开关显隐泳道；泳道仅占顶部 `padT` 区域，不影响下方主绘图区纵坐标。

## 4. 状态默认值与点选交互

| 控制项 | 默认值 | 交互行为 |
|---|---|---|
| 时间窗 `#chart-range` | `all`（可选 `1y` / `6m` / `3m`） | 过滤时间窗口内化验点并重绘曲线、图例与 5 刻度 X 轴 |
| 显示治疗泳道 `#toggle-episodes` | `true`（开启） | 控制顶部泳道与下方 `.swim-legend` 显隐 |
| 指标多选 `[data-pick-metric]` | `['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR']` | 即时增删曲线与图例 |
| 点选固定读数 `[data-pin-metric]` | `null` | 点击任意数据圆点后在图表下方展示 `.pin-box`（指标、日期、数值与单位、机构 + 「查看原件」跳转 `records`） |

## 5. 关键规则核对（R1–R12）

| 规则 | 核对结论 | 代码/样式依据 |
|---|---|---|
| R1 独立归一化 + 不可比说明 | 符合 | `renderTimeline()` 按系列独立 `minV–maxV` 缩放，副标题与 `.chart-note` 显式提醒不可横向比较 |
| R2 单点不连线 + 空态 | 符合 | `pts.length >= 2` 才渲染 `<path>`；无数据时图例显示「暂无记录」 |
| R3 治疗条分层 | 符合 | `LANE_Y = [13, 30, 47, 64]` 独立位于顶部 `padT=74`，区间画条、时点画菱形 |
| R4 只标末点 + 防重叠 | 符合 | `endCandidates` 仅取每系列 `pts[pts.length - 1]`，`padR=168` + `16px` 最小竖距避让 |
| R5 变化口径按类型 | 符合 | `URIC_ACID`/`LDH`/`SCR`/`URINE_24H` 用 `pct`，`POTASSIUM`/`PHOSPHATE`/`CORR_CALCIUM`/`EGFR` 用 `abs` |
| R6 `pathLength=1` | 符合 | `.curve-path` 与卡片 `.spark` 均设置 `pathLength="1"` |
| R7 指标选择 | 符合 | 8 项 `.chk-pill` 自动换行，默认 4 项 |
| R8 时间窗与图例联动 | 符合 | `#chart-range` 联动过滤 `labsFor(prof, k, state.range)` 与 `.chart-legend` 全期范围及点数 |
| R9 固定详情 + 回源 | 符合 | 点击圆点渲染 `.pin-box` 并提供「查看原件」跳转 `records` |
| R10 `minmax(0,1fr)` 防溢出 | 符合 | `style.css` 全网格使用 `minmax(0, 1fr)`，窄屏 `.chart-wrap` 横向滚动不撑破页面 |
| R11/R12 可访问性 | 符合 | SVG 带 `role="img"` 与 `aria-label`，数据点带 `<title>`，控件具 `aria-label` |
