/* 肿瘤溶解综合征（TLS · 小溶护宝 TlsPal · CX-014A）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/家属视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * TLS 数据层红线（0 判读列）：
 *   A. 全库不设任何判读类、分期推算类、危险度推算类或入选资格类列名；
 *   B. Cairo-Bishop 实验室/临床要素、医生风险结论、G6PD 检测结果与拉布立酶禁忌核对仅原话照录，工作台绝不推算；
 *   C. 4 组 8 项核心指标（UA / K+ / PO4 / 校正钙 / SCr / LDH / 24h 尿量 / eGFR）仅存客观测量值与自带参考区间；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 Burkitt淋巴瘤 · 诱导化疗首程 / CLL · 维奈克拉爬坡）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 高危化疗/靶向启动锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「R-CODOX-M 诱导化疗第 1 天」「维奈克拉 20 mg 爬坡起点」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 4 大随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 Cairo-Bishop / CTCAE 条目，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 化疗前基线 / 用药后24h / 用药后48h / 第7天 / 出院随访
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 生化全套 / 血气电解质 / 尿量记录 / 肾功 eGFR 公式
  org           TEXT,            -- 检验/影像机构或「患者自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、肿瘤溶解综合征（TLS）专属临床实体（7） ---------- */

/* 1. Cairo-Bishop 实验室/临床要素、医生结论与 G6PD 状态（原话照录，不推算） */
CREATE TABLE IF NOT EXISTS tls_diagnosis (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  eval_date              TEXT,            -- 评估/报告日期
  tumor_burden_text      TEXT NOT NULL,   -- 原发肿瘤类型、肿瘤负荷与基线 LDH/WBC 原话
  cairo_bishop_text      TEXT NOT NULL,   -- 医生对 Cairo-Bishop 实验室/临床 TLS 的结论原话（工作台绝不推算）
  regimen_start_text     TEXT,            -- 启动的化疗/靶向方案原话
  cb_lab_verbatim_text   TEXT,            -- 实验室四要素（UA/K/PO4/Ca）病历原文照录
  cb_clinical_verbatim_text TEXT,         -- 临床要素（肌酐/心律失常/抽搐）病历原文照录
  risk_verbatim_text     TEXT,            -- 医生对 TLS 风险高低的结论原话
  g6pd_status_text       TEXT,            -- G6PD 检测结果与拉布立酶使用核对原话
  diagnosis_org          TEXT,
  report_ref             TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 2. 代谢四联与肾功随访快照（UA / K / PO4 / 校正钙 / SCr / LDH / 尿量 / eGFR） */
CREATE TABLE IF NOT EXISTS metabolic_panels (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on            TEXT NOT NULL,
  timepoint_label        TEXT NOT NULL,   -- baseline / h24 / h48 / day7 / followup
  uric_acid_umol         REAL,            -- 血尿酸（μmol/L）
  potassium_mmol         REAL,            -- 血钾（mmol/L）
  phosphate_mmol         REAL,            -- 血磷（mmol/L）
  corr_calcium_mmol      REAL,            -- 白蛋白校正钙（mmol/L）
  scr_umol               REAL,            -- 血肌酐（μmol/L）
  ldh_ul                 REAL,            -- 乳酸脱氢酶（U/L）
  urine_24h_ml           REAL,            -- 24 小时尿量（mL）
  egfr_val               REAL,            -- eGFR（mL/min/1.73m²）
  report_note_verbatim   TEXT,            -- 检验报告备注原话照录
  lab_org                TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 3. 降尿酸（别嘌醇 / 非布司他 / 拉布立酶）、水化、肾替代治疗历程 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- allopurinol / febuxostat / rasburicase / hydration_diuresis / rrt_dialysis / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text     TEXT,              -- 完整医嘱原话
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  dose_adjust_cnt  INTEGER,           -- 医嘱调整次数
  cycle_count      INTEGER,           -- 疗程天数/次数
  cumulative_note  TEXT,              -- 关键剂量、G6PD 核对、肾功备注
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 水化出入量打卡日志 */
CREATE TABLE IF NOT EXISTS hydration_io_logs (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key             TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on               TEXT NOT NULL,
  intake_ml               REAL,            -- 24 小时总入量（mL）
  urine_ml                REAL,            -- 24 小时尿量（mL）
  weight_kg               REAL,            -- 晨起体重（kg）
  hydration_order_note    TEXT,            -- 水化医嘱原话
  diuretic_alkalinize_note TEXT,           -- 利尿/碱化医嘱原话
  org                     TEXT,
  note                    TEXT,
  is_private              INTEGER NOT NULL DEFAULT 0,
  ver                     INTEGER NOT NULL DEFAULT 1,
  superseded_by           INTEGER
);

/* 5. 高钾与心电监护日志 */
CREATE TABLE IF NOT EXISTS hyperk_cardiac_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  potassium_mmol        REAL,            -- 血钾（mmol/L）
  heart_rate            REAL,            -- 心率（bpm）
  ecg_note              TEXT,            -- 心电图/心电监护原话
  urine_symptom_note    TEXT,            -- 尿量减少/无尿观察原话
  neuromuscular_note    TEXT,            -- 乏力/肌无力/抽搐/手足麻木原话
  emergency_note        TEXT,            -- 急诊/住院处置经过原话
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 6. 降尿酸药物安全核对与 G6PD 日志 */
CREATE TABLE IF NOT EXISTS urate_g6pd_logs (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key             TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on             TEXT NOT NULL,
  urate_regimen_text      TEXT,            -- 当前降尿酸药物与方案原话
  uric_acid_umol          REAL,            -- 同日血尿酸（μmol/L）
  g6pd_activity_val       REAL,            -- G6PD 酶活性（U/g Hb）
  g6pd_result_text        TEXT,            -- G6PD 检测报告结论原话
  rasburicase_check_note  TEXT,            -- 拉布立酶使用前 G6PD 核对原话
  xo_inhibitor_check_note TEXT,            -- 别嘌醇/非布司他肾功与过敏史核对原话
  org                     TEXT,
  note                    TEXT,
  is_private              INTEGER NOT NULL DEFAULT 0,
  ver                     INTEGER NOT NULL DEFAULT 1,
  superseded_by           INTEGER
);

/* 7. 肾内科会诊与肾替代治疗日志 */
CREATE TABLE IF NOT EXISTS rrt_nephro_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  scr_umol               REAL,            -- 同日血肌酐（μmol/L）
  urine_24h_ml           REAL,            -- 同日 24 小时尿量（mL）
  nephro_consult_note    TEXT,            -- 肾内科会诊意见原话
  rrt_indication_note    TEXT,            -- 医生口述肾替代指征原话
  rrt_status_note        TEXT,            -- 血透/CRRT 开始、结束、置管原话
  followup_note          TEXT,            -- 出院后肾功随访计划原话
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / hydration_stress / lab_anxiety / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 喝水打卡压力 / 等待化验结果的担忧 / 夜间排尿焦虑
  body          TEXT NOT NULL,
  author        TEXT,            -- 患者 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 G6PD 核对 / 少尿观察 / 钾磷复查）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 生化电解质 / 肾功 / G6PD 检测 / 心电图
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_tls_diagnosis_profile ON tls_diagnosis(profile_key, eval_date);
CREATE INDEX IF NOT EXISTS idx_metabolic_panels_profile ON metabolic_panels(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_hydration_io_profile ON hydration_io_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_hyperk_cardiac_profile ON hyperk_cardiac_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_urate_g6pd_profile ON urate_g6pd_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_rrt_nephro_profile ON rrt_nephro_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
