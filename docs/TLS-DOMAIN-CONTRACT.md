# TLS 域命名合同（小溶护宝 TlsPal · CX-014A）

> 本文件是 builder-1 与 helper 共用的命名合同。schema / db.mjs / demo-data.js / app.js 由 builder-1 负责；其余文件按此合同对齐。

## 一、指标目录（4 组 8 项，全部 chartMode:'curve'，无离散散点）

| 组 key | 组标题 | 指标 key | 中文名 | 单位 | 小数位 |
|---|---|---|---|---|---|
| urate_lysis | 1. 尿酸与细胞裂解 | URIC_ACID | 血尿酸 UA | μmol/L | 0 |
| urate_lysis | | LDH | 乳酸脱氢酶 LDH | U/L | 0 |
| potassium_phosphate | 2. 钾与磷（高钾红线） | POTASSIUM | 血钾 K⁺ | mmol/L | 2 |
| potassium_phosphate | | PHOSPHATE | 血磷 PO₄ | mmol/L | 2 |
| calcium_creatinine | 3. 校正钙与肌酐 | CORR_CALCIUM | 白蛋白校正钙 Ca | mmol/L | 2 |
| calcium_creatinine | | SCR | 血肌酐 SCr | μmol/L | 0 |
| filtration_urine | 4. 滤过与尿量（少尿红线） | EGFR | eGFR | mL/min/1.73m² | 0 |
| filtration_urine | | URINE_24H | 24 小时尿量 | mL/24h | 0 |

默认看板快捷卡 dashKeys：`['URIC_ACID','POTASSIUM','URINE_24H','SCR']`。

## 二、SQLite 专属表与 JS 读模型字段

| 旧(VTE)表 | 新表 | profile JS 数组/对象 | addRecord kind | 前端 data-action |
|---|---|---|---|---|
| tls_diagnosis | tls_diagnosis | `tlsRecord`（对象） | — | — |
| vessel_assessments | metabolic_panels | `metabolicPanels` | — | — |
| treatment_courses | treatment_courses | `treatments` | treatment | add-treatment |
| bleeding_plt_logs | hydration_io_logs | `hydrationIoLogs` | hydration_io | add-hydration-io |
| pe_cardiopulm_logs | hyperk_cardiac_logs | `hyperkCardiacLogs` | hyperk_cardiac | add-hyperk-cardiac |
| renal_ddi_logs | urate_g6pd_logs | `urateG6pdLogs` | urate_g6pd | add-urate-g6pd |
| crt_pts_logs | rrt_nephro_logs | `rrtNephroLogs` | rrt_nephro | add-rrt-nephro |

`tlsRecord` 字段：evalDate, tumorBurdenText, cairoBishopText（医生结论原话，工作台不推算）, regimenStartText, cbLabVerbatimText, cbClinicalVerbatimText, riskVerbatimText, g6pdStatusText, diagnosisOrg, reportRef, subtypeLabel。

`treatments[].courseKind` 取值：`allopurinol` / `febuxostat` / `rasburicase` / `hydration_diuresis` / `rrt_dialysis` / `other`。

care 页二级：`hydration_io`（水化出入量打卡）/ `hyperk_cardiac`（高钾与心电监护）/ `urate_g6pd`（降尿酸与 G6PD 核对）/ `rrt_nephro`（肾替代与肾内科）。
treatment 页二级：`regimen_plan`（降尿酸与水化泳道）/ `diagnosis`（Cairo-Bishop 要素原文）/ `metabolic_milestones`（代谢里程碑）。

## 三、双红线与首屏急诊红旗（看板首屏最上方，永远可见）

- 红线一（急诊红旗）：高钾致命心律失常 / 少尿无尿 → 立即联系主管团队或拨打 120。
- 红线二（绝对禁忌）：拉布立酶（Rasburicase）G6PD 缺乏为绝对禁忌（溶血 / 高铁血红蛋白血症），用药前须有 G6PD 结果并由医生/药师核对；工作台只登记原文，不替判断。
- 前端 CSS 类（由 style.css 定义）：`redline-bar`（外层容器）、`redline-item`（单条）、`redline-item flag`（急诊红旗）、`redline-item contra`（禁忌）、`redline-ico`（图标）。

## 四、四条不可让步（文案红线）

1. 不诊断：Cairo-Bishop 实验室/临床要素只记录原文与医生结论，不自动判定 LTLS/CTLS、不分级。
2. 不推荐治疗：不出现「建议/应当/推荐/可以使用/停药/加量」等。
3. 阈值只作「对照」：徽章写「对照 Cairo-Bishop 2004 · 达/未达阈值」并带免责；×ULN 型指标不启用。
4. 试验只陈述登记事实，不判断入组资格。

## 五、演示档案

- `profile-a` 陈国栋（模拟档案 A）：52 岁男 · Burkitt 淋巴瘤高肿瘤负荷 · 诱导化疗首程 · 实验室 TLS 医生结论 · 别嘌醇→拉布立酶（G6PD 活性正常）· 一次高钾急诊处置后恢复。
- `profile-b` 林淑敏（模拟档案 B）：66 岁女 · CLL 维奈克拉剂量爬坡门诊监测 · eGFR 52 · 非布司他 · G6PD 活性偏低（医生结论：避免拉布立酶）。
