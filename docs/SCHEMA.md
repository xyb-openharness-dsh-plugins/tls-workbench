# 数据主体—关系—表（SCHEMA）· 小溶护宝 TlsPal（CX-014A）

- 权威定义：`schema/schema.sql` 与 `schema/0001_initial.sql`（SHA-256 冻结记录见 `schema/freeze-contract.md`）
- 持久化实现：`lib/db.mjs`（Node.js 内置 `node:sqlite`，`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;`）
- 数据规模：共 **25 张业务表**（4 张档案目录 + 1 张化验指标 + 7 张 TLS 专属实体 + 4 张私密/复诊/试验/观点 + 9 张资料/用药/医院/导入/配置），外加迁移账本表 `schema_migrations`。

## 1. 家族四条契约与 TLS 红线

1. **看法恒不为结论**：`viewpoints` 仅记录患者/家属视角文本，不设 `is_conclusion` 列。
2. **显式 `NULL` ≠ `0`**：未知日期、缺失化验值与未填尿量/体重一律存 `NULL`。
3. **更正只新增版本不覆盖**：所有临床事实表均带 `ver INTEGER NOT NULL DEFAULT 1` 与 `superseded_by INTEGER`。
4. **事实四层不合并**：`documents`（原件） / `import_candidates`（候选 `in_use=0`） / `import_conflicts`（冲突分流） / `lab_results`（已核对观测）分表存放。
5. **0 判读列红线**：全库不含 `diagnosis` / `risk_level` / `severity` / `verdict` / `eligible` 等自动判定列；Cairo-Bishop 与 G6PD 状态一律原话文本字段保存；`trials_matches` 仅存 `matched_count` / `checked_count` / `unknown_count`，`pct` 在展示层实时计算。

## 2. 全部 25 张业务表总览

| 分区 | 表名（25） | 主键 / 外键 | 核心职责 | 隐私标记 |
|---|---|---|---|---|
| 一、档案与目录（4） | `subjects` | PK `profile_key` | 患者档案、锚点日期、医生行动计划原话、`dash_keys`、`is_demo` | — |
| | `section_titles` | PK `(profile_key, key)` | 分区标题覆盖 | — |
| | `metric_defs` | PK `key` | 4 组 8 项指标目录、单位、小数位、`chart_mode`、`change_mode`、颜色 | — |
| | `metric_group_titles` | PK `(profile_key, category)` | 档案级分组标题（4 组） | — |
| 二、化验观测（1） | `lab_results` | PK `id`, FK `profile_key`, `metric_key` | 客观化验/尿量测量值、参考区间、方法、机构、版本 | `is_private` (0) |
| 三、TLS 专属实体（7） | `tls_diagnosis` | PK `id`, FK `profile_key` | Cairo-Bishop 实验室/临床要素、医生结论与 G6PD 原话 | `is_private` (0) |
| | `metabolic_panels` | PK `id`, FK `profile_key` | 时间点代谢四联 + 肾功 8 项快照（`baseline`/`h24`/`h48`/`day7`/`followup`） | `is_private` (0) |
| | `treatment_courses` | PK `id`, FK `profile_key` | 降尿酸、水化、肾替代治疗历程与一图秀泳道源 | `is_private` (0) |
| | `hydration_io_logs` | PK `id`, FK `profile_key` | 水化出入量与晨起体重打卡日志 | `is_private` (0) |
| | `hyperk_cardiac_logs` | PK `id`, FK `profile_key` | 高钾监测、心率/心电图、尿量及神经肌肉急诊观察日志 | `is_private` (0) |
| | `urate_g6pd_logs` | PK `id`, FK `profile_key` | 降尿酸方案、G6PD 酶活性与拉布立酶/XO 抑制剂安全核对日志 | `is_private` (0) |
| | `rrt_nephro_logs` | PK `id`, FK `profile_key` | 肾内科会诊、肾替代指征原话与血透/CRRT 状态日志 | `is_private` (0) |
| 四、私密/复诊/试验（4） | `feelings_logs` | PK `id`, FK `profile_key` | 患者/家属私密感受（默认私密隔离） | `is_private` (**1**) |
| | `visit_prep_items` | PK `id`, FK `profile_key` | 复诊问题清单、导出勾选态与已答日期 | `is_private` (0) |
| | `trials_matches` | PK `id`, UNIQUE `(profile_key, nct_id)` | 收藏的临床研究核对计数与跟进态（不存 `pct`） | — |
| | `viewpoints` | PK `id`, FK `profile_key` | 患者/家属主观视角记录 | `is_private` (0) |
| 五、资料与导入（9） | `reports` | PK `id`, FK `profile_key` | 检查/化验报告题录与原话摘录 | `is_private` (0) |
| | `hospitals` | PK `id`, FK `profile_key` | 就诊医院、科室与联系方式 | — |
| | `documents` | PK `id`, FK `profile_key` | 报告原件登记与路径 | `is_private` (0) |
| | `meds` | PK `id`, FK `profile_key` | 当前在用药物医嘱原话 | `is_private` (0) |
| | `profile_facts` | PK `id`, UNIQUE `(profile_key, fact_key, ver)` | 档案键值对事实（如 `cairo_bishop_label`） | `is_private` (0) |
| | `import_batches` | PK `id`, FK `profile_key` | 导入批次状态（`pending`/`partial`/`done`/`failed`） | — |
| | `import_candidates` | PK `id`, FK `batch_id` | 解析待核对候选（`in_use=0` 未生效） | `is_private` (0) |
| | `import_conflicts` | PK `id`, FK `batch_id`, `candidate_id` | 重复/单位冲突分流清单 | — |
| | `app_setting` | PK `key` | 应用配置（如 `data_root`） | — |

## 3. 七张 TLS 专属表详细字段与读模型映射

### 3.1 `tls_diagnosis` → 读模型 `profile.tlsRecord`（单对象，取最新一条）
- `eval_date`（`evalDate`）：评估/报告日期
- `tumor_burden_text`（`tumorBurdenText`，NOT NULL）：原发肿瘤类型、肿瘤负荷与基线 LDH/WBC 原话
- `cairo_bishop_text`（`cairoBishopText`，NOT NULL）：医生对 Cairo-Bishop 实验室/临床 TLS 的结论原话
- `regimen_start_text`（`regimenStartText`）：启动的化疗/靶向方案原话
- `cb_lab_verbatim_text`（`cbLabVerbatimText`）：实验室四要素（UA/K⁺/PO₄/Ca）病历原文照录
- `cb_clinical_verbatim_text`（`cbClinicalVerbatimText`）：临床要素（肌酐/心律失常/抽搐）病历原文照录
- `risk_verbatim_text`（`riskVerbatimText`）：医生对 TLS 风险高低的结论原话
- `g6pd_status_text`（`g6pdStatusText`）：G6PD 检测结果与拉布立酶使用核对原话
- `diagnosis_org`（`diagnosisOrg`）、`report_ref`（`reportRef`）、`is_private`、`ver`、`superseded_by`、`created_on`

### 3.2 `metabolic_panels` → 读模型 `profile.metabolicPanels`
- `assessed_on`（NOT NULL）、`timepoint_label`（NOT NULL：`baseline`/`h24`/`h48`/`day7`/`followup`）
- 8 项数值列：`uric_acid_umol`、`potassium_mmol`、`phosphate_mmol`、`corr_calcium_mmol`、`scr_umol`、`ldh_ul`、`urine_24h_ml`、`egfr_val`（全部 `REAL`，缺项为 `NULL`）
- `report_note_verbatim`、`lab_org`、`note`、`is_private`、`ver`、`superseded_by`、`created_on`

### 3.3 `treatment_courses` → 读模型 `profile.treatments`（`addRecord` kind=`treatment`）
- `course_kind`（NOT NULL）：`allopurinol` / `febuxostat` / `rasburicase` / `hydration_diuresis` / `rrt_dialysis` / `other`
- `title`（NOT NULL，一图秀泳道短标签）、`regimen_text`（完整医嘱原话）、`start_date`（NOT NULL）、`end_date`（`NULL` 表示进行中）
- `dose_adjust_cnt`、`cycle_count`、`cumulative_note`、`status_text`、`org`、`note`、`is_private`、`ver`、`superseded_by`、`created_on`

### 3.4 `hydration_io_logs` → 读模型 `profile.hydrationIoLogs`（`addRecord` kind=`hydration_io`）
- `logged_on`（NOT NULL）、`intake_ml`（24h 总入量）、`urine_ml`（24h 尿量）、`weight_kg`（晨起体重）
- `hydration_order_note`（水化医嘱原话）、`diuretic_alkalinize_note`（利尿/碱化医嘱原话）、`org`、`note`、`is_private`、`ver`、`superseded_by`

### 3.5 `hyperk_cardiac_logs` → 读模型 `profile.hyperkCardiacLogs`（`addRecord` kind=`hyperk_cardiac`）
- `logged_on`（NOT NULL）、`potassium_mmol`（血钾）、`heart_rate`（心率 bpm）
- `ecg_note`（心电图/监护原话）、`urine_symptom_note`（少尿/无尿观察原话）、`neuromuscular_note`（乏力/肌无力/抽搐/手足麻木原话）、`emergency_note`（急诊/住院处置原话）、`org`、`note`、`is_private`、`ver`、`superseded_by`

### 3.6 `urate_g6pd_logs` → 读模型 `profile.urateG6pdLogs`（`addRecord` kind=`urate_g6pd`）
- `assessed_on`（NOT NULL）、`urate_regimen_text`（当前降尿酸方案原话）、`uric_acid_umol`（同日血尿酸）
- `g6pd_activity_val`（G6PD 酶活性 U/g Hb）、`g6pd_result_text`（G6PD 结论原话）、`rasburicase_check_note`（拉布立酶前 G6PD 核对原话）、`xo_inhibitor_check_note`（别嘌醇/非布司他肾功与过敏史核对原话）、`org`、`note`、`is_private`、`ver`、`superseded_by`

### 3.7 `rrt_nephro_logs` → 读模型 `profile.rrtNephroLogs`（`addRecord` kind=`rrt_nephro`）
- `logged_on`（NOT NULL）、`scr_umol`（同日血肌酐）、`urine_24h_ml`（同日 24h 尿量）
- `nephro_consult_note`（肾内科会诊原话）、`rrt_indication_note`（肾替代指征原话）、`rrt_status_note`（血透/CRRT 启停与置管原话）、`followup_note`（出院肾功随访计划原话）、`note`、`is_private`、`ver`、`superseded_by`

## 4. 索引、迁移与隐私隔离

- **查询索引（11 个）**：覆盖 `lab_results(profile_key, metric_key, measured_on)`、全部 7 张 TLS 专属表的 `(profile_key, 日期)`、`feelings_logs(profile_key, noted_on, is_private)`、`visit_prep_items(profile_key, added_on)`、`trials_matches(profile_key, is_saved)`。
- **迁移纪律**：`migrate()` 读取 `schema/00*.sql` 按文件名升序执行，单文件事务提交并写入 `schema_migrations(migration, sha256)`；禁止修改已冻结迁移文件，演进只追加 `0002_*.sql`。
- **读模型与三出口隔离**：`readBootstrap(db)` 供工作台本机完整渲染；`bootstrapForExit(db, 'export' | 'ai')` 经 `lib/privacy.mjs` 的 `stripPrivateFromBootstrap()` 统一过滤 `feelings`、`labs`、`hydrationIoLogs`、`hyperkCardiacLogs`、`urateG6pdLogs`、`rrtNephroLogs`、`metabolicPanels`、`visitPrep`、`reports`、`docs`、`meds` 全部 11 个分桶中的私密项。
- **数据根校验**：`checkDataDir()` 拒绝空路径、相对路径、主目录根、桌面、下载根与 `/tmp`，通过 `app_setting(key='data_root')` 持久化用户选定的安全目录。
