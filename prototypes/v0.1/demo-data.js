/* 小溶护宝 TlsPal · 肿瘤溶解综合征（TLS · CX-014A）演示数据（SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 临床审核；以下双档案均为参照 Cairo-Bishop / ASCO / ESMO / BSH 公开资料写成的虚构合成随访示例。
 * 数值仅为客观记录；Cairo-Bishop 要素与医生结论一律「病历原话照录」，工作台不推算、不分级。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-27'

  var METRIC_GROUPS = [
    { key: 'urate_lysis', title: '1. 尿酸与细胞裂解' },
    { key: 'potassium_phosphate', title: '2. 钾与磷（高钾红线）' },
    { key: 'calcium_creatinine', title: '3. 校正钙与肌酐' },
    { key: 'filtration_urine', title: '4. 滤过与尿量（少尿红线）' }
  ]

  var METRIC_DEFS = [
    {
      key: 'URIC_ACID',
      title: '血尿酸（UA）',
      shortTitle: '血尿酸',
      category: 'urate_lysis',
      unit: 'μmol/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#b45309',
      ctcaeTerm: 'Hyperuricemia',
      note: '对照 Cairo-Bishop：≥476 μmol/L 或较基线升 25%；仅对照'
    },
    {
      key: 'LDH',
      title: '乳酸脱氢酶（LDH）',
      shortTitle: 'LDH',
      category: 'urate_lysis',
      unit: 'U/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#7c3aed',
      ctcaeTerm: null,
      note: '细胞裂解的客观指示之一；只记录数值，不据此判断'
    },
    {
      key: 'POTASSIUM',
      title: '血钾（K⁺）',
      shortTitle: '血钾',
      category: 'potassium_phosphate',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b91c1c',
      ctcaeTerm: 'Hyperkalemia',
      note: '对照 Cairo-Bishop：≥6.0 mmol/L 或升 25%；心悸/无力请急诊'
    },
    {
      key: 'PHOSPHATE',
      title: '血磷（PO₄）',
      shortTitle: '血磷',
      category: 'potassium_phosphate',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: 'Hyperphosphatemia',
      note: '对照 Cairo-Bishop：成人 ≥1.45 mmol/L 或较基线升 25%'
    },
    {
      key: 'CORR_CALCIUM',
      title: '白蛋白校正钙（Ca）',
      shortTitle: '校正钙',
      category: 'calcium_creatinine',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2563eb',
      ctcaeTerm: 'Hypocalcemia',
      note: '对照 Cairo-Bishop：≤1.75 mmol/L 或较基线降 25%'
    },
    {
      key: 'SCR',
      title: '血肌酐（SCr）',
      shortTitle: '血肌酐',
      category: 'calcium_creatinine',
      unit: 'μmol/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#475569',
      ctcaeTerm: 'Creatinine increased',
      note: '×ULN 型阈值本台不启用；仅展示数值与报告参考区间'
    },
    {
      key: 'EGFR',
      title: 'eGFR（估算肾小球滤过率）',
      shortTitle: 'eGFR',
      category: 'filtration_urine',
      unit: 'mL/min/1.73m²',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0e7490',
      ctcaeTerm: null,
      note: '以报告为准；不同公式的数值不可直接比较'
    },
    {
      key: 'URINE_24H',
      title: '24 小时尿量',
      shortTitle: '24h尿量',
      category: 'filtration_urine',
      unit: 'mL/24h',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0369a1',
      ctcaeTerm: 'Oliguria',
      note: '对照：<400 mL/24h 少尿、<100 无尿；明显减少请急诊'
    }
  ]

  function buildSeries(dates, phases, org, map) {
    var out = []
    var defMap = {}
    for (var i = 0; i < METRIC_DEFS.length; i++) defMap[METRIC_DEFS[i].key] = METRIC_DEFS[i]
    Object.keys(map).forEach(function (k) {
      var spec = map[k]
      var def = defMap[k] || {}
      for (var j = 0; j < dates.length; j++) {
        out.push({
          metricKey: k,
          date: dates[j],
          carePhase: phases[j],
          value: spec.vals[j],
          unit: def.unit || '',
          refLow: spec.refLow != null ? spec.refLow : null,
          refHigh: spec.refHigh != null ? spec.refHigh : null,
          method: spec.method || '生化检验',
          org: org,
          note: (spec.notes && spec.notes[j]) || ''
        })
      }
    })
    return out
  }

  function panelsFrom(dates, labels, labOrg, notes, series) {
    return dates.map(function (d, j) {
      return {
        assessedOn: d,
        timepointLabel: labels[j],
        uricAcidUmol: series.URIC_ACID[j],
        potassiumMmol: series.POTASSIUM[j],
        phosphateMmol: series.PHOSPHATE[j],
        corrCalciumMmol: series.CORR_CALCIUM[j],
        scrUmol: series.SCR[j],
        ldhUl: series.LDH[j],
        urine24hMl: series.URINE_24H[j],
        egfrVal: series.EGFR[j],
        reportNoteVerbatim: notes[j],
        labOrg: labOrg
      }
    })
  }

  /* ---------------- 档案 A：陈国栋 ---------------- */
  var DATES_A = ['2026-10-19', '2026-10-21', '2026-10-23', '2026-10-27', '2026-11-10']
  var PHASES_A = ['化疗前基线', '化疗第2天（高钾红旗日）', '拉布立酶后第2天', '化疗第8天', '出院后第3周随访']
  var SER_A = {
    URIC_ACID: [468, 612, 118, 205, 286],
    LDH: [1860, 2240, 1420, 780, 412],
    POTASSIUM: [4.6, 6.4, 4.9, 4.3, 4.2],
    PHOSPHATE: [1.28, 1.72, 1.4, 1.12, 1.05],
    CORR_CALCIUM: [2.18, 1.74, 2.02, 2.21, 2.28],
    SCR: [92, 138, 124, 96, 84],
    EGFR: [88, 52, 58, 82, 94],
    URINE_24H: [2650, 380, 1620, 2480, 2300]
  }

  /* ---------------- 档案 B：林淑敏 ---------------- */
  var DATES_B = ['2026-09-13', '2026-09-15', '2026-09-22', '2026-10-06', '2026-10-27']
  var PHASES_B = ['爬坡前基线', '20 mg 首剂后 24 h', '50 mg 档后', '200 mg 档后', '400 mg 达标后随访']
  var SER_B = {
    URIC_ACID: [392, 436, 372, 330, 318],
    LDH: [286, 318, 262, 230, 214],
    POTASSIUM: [4.3, 4.9, 4.5, 4.4, 4.3],
    PHOSPHATE: [1.18, 1.38, 1.22, 1.15, 1.1],
    CORR_CALCIUM: [2.31, 2.25, 2.29, 2.33, 2.34],
    SCR: [84, 92, 88, 85, 83],
    EGFR: [54, 49, 52, 55, 56],
    URINE_24H: [1800, 1650, 1900, 2100, 2150]
  }

  var TRIAL_SAMPLES = [
    {
      "nctId": "NCT00230178",
      "recordId": "CTGOV:NCT00230178",
      "title": "拉布立酶（Rasburicase）单药 5 天对比拉布立酶 3 天序贯别嘌醇（Allopurinol）2 天对比别嘌醇单药 5 天用于肿瘤溶解综合征（TLS）高危成人患者的 III 期随机研究（EFC4978 / Cortes 研究）",
      "fullTitle": "Evaluation of Single Agent Rasburicase for 5 Days Versus Rasburicase for 3 Days Followed by Allopurinol for 2 Days Versus Allopurinol Alone for 5 Days in Tumor Patients at Risk for Hyperuricemia and Tumor Lysis Syndrome",
      "conditions": [
        "Tumor Lysis Syndrome (TLS)",
        "Hyperuricemia",
        "Hematologic Malignancies at High Risk for TLS"
      ],
      "interventions": [
        "Rasburicase 0.20 mg/kg/d IV × 5d",
        "Rasburicase 0.20 mg/kg/d IV × 3d -> Oral Allopurinol 300 mg/d × 2d",
        "Oral Allopurinol 300 mg/d × 5d"
      ],
      "studyType": "INTERVENTIONAL",
      "phase": "PHASE3",
      "overallStatus": "COMPLETED（登记状态，未核实）",
      "hasChinaSite": false,
      "healthyVolunteers": false,
      "isTlsSpecific": true,
      "url": "https://clinicaltrials.gov/study/NCT00230178",
      "summary": "纳入高危或存在高尿酸血症的成人血液肿瘤患者，随机分配至拉布立酶 5 天组、拉布立酶 3 天序贯别嘌醇 2 天组或别嘌醇 5 天组，评估第 3–7 天血浆尿酸应答率、尿酸曲线下面积（AUC）及实验室/临床 TLS 发生率。"
    },
    {
      "nctId": "NCT03605212",
      "recordId": "CTGOV:NCT03605212",
      "title": "非布司他（Febuxostat）用于儿童与成人血液系统恶性肿瘤患者肿瘤溶解综合征（TLS）预防的药代动力学与安全性研究（FLORET）",
      "fullTitle": "Febuxostat for Tumor Lysis Syndrome Prevention in Hematological Malignancies of Paediatric Patients and Adults (FLORET)",
      "conditions": [
        "Tumor Lysis Syndrome (TLS) Prophylaxis",
        "Pediatric and Adult Hematological Malignancies",
        "Hyperuricemia"
      ],
      "interventions": [
        "Oral Febuxostat (Age/Weight-Adjusted Dosing in Pediatric Cohort vs Adult Cohort)"
      ],
      "studyType": "INTERVENTIONAL",
      "phase": "PHASE2",
      "overallStatus": "TERMINATED（登记状态，未核实）",
      "hasChinaSite": false,
      "healthyVolunteers": false,
      "isTlsSpecific": true,
      "url": "https://clinicaltrials.gov/study/NCT03605212",
      "summary": "纳入 6–17 岁儿童青少年及成人中高危 TLS 血液肿瘤患者，测定化疗期间口服非布司他的药代动力学参数、血清尿酸与次黄嘌呤/黄嘌呤动态变化及安全性；后因欧洲监管儿科豁免决定终止。"
    },
    {
      "nctId": "NCT06889974",
      "recordId": "CTGOV:NCT06889974",
      "title": "肿瘤溶解综合征（TLS）合并急性肾损伤（AKI）重症患者肾脏替代治疗（RRT / CRRT）启动时机的多中心研究（TENDERS）",
      "fullTitle": "Timing of Renal Replacement Therapy Initiation in Tumor Lysis Syndrome (TENDERS)",
      "conditions": [
        "Tumor Lysis Syndrome (TLS)",
        "Acute Kidney Injury (AKI)",
        "Renal Replacement Therapy (CRRT / Hemodialysis)"
      ],
      "interventions": [
        "Early vs Delayed Renal Replacement Therapy (CRRT / Intermittent Hemodialysis) Initiation Assessment"
      ],
      "studyType": "OBSERVATIONAL",
      "phase": "RETROSPECTIVE",
      "overallStatus": "RECRUITING（登记状态，未核实）",
      "hasChinaSite": false,
      "healthyVolunteers": false,
      "isTlsSpecific": true,
      "url": "https://clinicaltrials.gov/study/NCT06889974",
      "summary": "纳入多中心重症监护室（ICU）收治的肿瘤溶解综合征合并急性肾损伤成人患者，分析连续性肾脏替代治疗（CRRT）或间歇性血液透析的不同启动时机（应对高钾血症、高磷血症、容量负荷及少尿）与第 30 天肾功能恢复及生存结局的关联。"
    },
    {
      "nctId": "NCT04843904",
      "recordId": "CTGOV:NCT04843904",
      "title": "慢性淋巴细胞白血病（CLL）患者住院严密监测下维奈克拉（Venetoclax）快速剂量爬坡与 TLS 预防研究（SAVE）",
      "fullTitle": "Safe Accelerated Venetoclax Escalation in CLL (SAVE)",
      "conditions": [
        "Chronic Lymphocytic Leukemia (CLL)",
        "Tumor Lysis Syndrome (TLS) Prevention",
        "Accelerated Venetoclax Ramp-Up"
      ],
      "interventions": [
        "Accelerated Daily Inpatient Venetoclax Dose Escalation (20->50->100->200->400 mg) + IV Hydration + Allopurinol / Rasburicase"
      ],
      "studyType": "INTERVENTIONAL",
      "phase": "PHASE1",
      "overallStatus": "ACTIVE_NOT_RECRUITING（登记状态，未核实）",
      "hasChinaSite": true,
      "healthyVolunteers": false,
      "isTlsSpecific": true,
      "url": "https://clinicaltrials.gov/study/NCT04843904",
      "summary": "探索 CLL 患者在住院强化静脉水化、别嘌醇/拉布立酶降尿酸预防及高频电解质监测条件下，将维奈克拉常规 5 周爬坡压缩为院内快速逐日爬坡的实验室与临床 TLS 发生率及耐受性。"
    },
    {
      "nctId": "NCT02242942",
      "recordId": "CTGOV:NCT02242942",
      "title": "奥妥珠单抗（Obinutuzumab）前导减瘤联合维奈克拉（Venetoclax）5 周爬坡对比苯丁酸氮芥联合奥妥珠单抗用于初治 CLL 的 III 期研究（CLL14）",
      "fullTitle": "A Prospective, Open-Label, Multicenter Randomized Phase III Trial to Compare the Efficacy and Safety of A Combined Regimen of Obinutuzumab and Venetoclax Versus Obinutuzumab and Chlorambucil in Previously Untreated Patients With CLL and Coexisting Medical Conditions (CLL14)",
      "conditions": [
        "Previously Untreated Chronic Lymphocytic Leukemia (CLL)",
        "Coexisting Renal/Medical Conditions (CIRS >6 or CrCl <70 mL/min)",
        "Tumor Lysis Syndrome Prophylaxis"
      ],
      "interventions": [
        "Obinutuzumab Cycle 1 Debulking -> Venetoclax 5-Week Ramp-Up (20->50->100->200->400 mg) + Hydration + Allopurinol/Rasburicase",
        "Obinutuzumab + Chlorambucil"
      ],
      "studyType": "INTERVENTIONAL",
      "phase": "PHASE3",
      "overallStatus": "COMPLETED（登记状态，未核实）",
      "hasChinaSite": true,
      "healthyVolunteers": false,
      "isTlsSpecific": true,
      "url": "https://clinicaltrials.gov/study/NCT02242942",
      "summary": "纳入伴合并症或肾功能减退（CrCl <70 mL/min）的初治 CLL 患者，在第 1 周期第 1、2、8、15 天先行奥妥珠单抗输注并配合水化及降尿酸药物，第 22 天启动维奈克拉 5 周爬坡，系统记录减瘤期与爬坡期 TLS 事件。"
    },
    {
      "nctId": "NCT04623541",
      "recordId": "CTGOV:NCT04623541",
      "title": "双特异性抗体 Epcoritamab（CD3×CD20）阶梯递增给药治疗复发/难治性 CLL 及 Richter 转化并按 Cairo-Bishop 标准监测临床 TLS 的 Ib/II 期研究（EPCORE CLL-1）",
      "fullTitle": "Safety and Efficacy Study of Epcoritamab in Subjects With Relapsed/Refractory Chronic Lymphocytic Leukemia and Richter's Syndrome (EPCORE CLL-1)",
      "conditions": [
        "Relapsed/Refractory Chronic Lymphocytic Leukemia (CLL)",
        "Richter's Transformation",
        "Clinical Tumor Lysis Syndrome (CTLS) Graded by Cairo-Bishop Criteria"
      ],
      "interventions": [
        "Subcutaneous Epcoritamab Step-Up Dosing + Hydration & Antihyperuricemic TLS Prophylaxis"
      ],
      "studyType": "INTERVENTIONAL",
      "phase": "PHASE1_PHASE2",
      "overallStatus": "RECRUITING（登记状态，未核实）",
      "hasChinaSite": true,
      "healthyVolunteers": false,
      "isTlsSpecific": true,
      "url": "https://clinicaltrials.gov/study/NCT04623541",
      "summary": "评估皮下注射 CD3×CD20 双特异性抗体 Epcoritamab 在复发/难治性 CLL 及高侵袭性 Richter 转化患者中的阶梯给药安全性，采用 Cairo-Bishop 分级标准专项统计临床肿瘤溶解综合征（CTLS）发生率及缓解程度。"
    }
  ]

  var profiles = [
    {
      id: 'profile-a',
      name: '陈国栋（模拟档案 A）',
      ageYears: 52,
      tag: '52岁男 · Burkitt 淋巴瘤 IV 期高肿瘤负荷 · 诱导化疗首程 · 高钾红旗日后恢复 · 拉布立酶（G6PD 活性正常）',
      headline: '腹腔巨大包块 + 骨髓受累的 Burkitt 淋巴瘤，诱导化疗第 2 天血钾 6.4 mmol/L、24h 尿量 380 mL，经急诊重症监护处置后指标回落；拉布立酶使用前已有 G6PD 检测结果并经医生与药师核对，出院后转非布司他维持随访。',
      anchorDate: '2026-10-20',
      anchorLabel: '诱导化疗第 1 天',
      actionPlan: '【主管医生原话照录】1）出院后每周复查血尿酸、血钾、血磷、钙和肌酐，连续 4 周；2）每日记录入量与尿量，晨起称体重；3）如出现心悸、胸闷、手脚麻木无力，或一天尿量明显减少，立即到急诊或拨打 120，不要等到下次复诊。',
      dashKeys: ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR'],
      isDemo: true,
      tlsRecord: {
        evalDate: '2026-10-21',
        tumorBurdenText: 'Burkitt 淋巴瘤 IV 期：腹腔最大包块 14 cm，骨髓受累；基线 LDH 1860 U/L、WBC 18.6×10⁹/L（病历描述为高肿瘤负荷）',
        cairoBishopText: '主管医生结论（病历原话）：化疗前尿酸、血磷已偏高；化疗后 24 h 内出现高钾、低钙与肌酐升高，伴心电图 T 波高尖，记录为实验室 TLS 并伴临床 TLS 表现，当日转入重症监护。',
        regimenStartText: 'R-COMP 前期预治疗后序贯 R-CODOX-M 方案诱导化疗，首日 2026-10-20',
        cbLabVerbatimText: '2026-10-21 检验原文：UA 612 μmol/L；K⁺ 6.4 mmol/L；PO₄ 1.72 mmol/L；校正钙 1.74 mmol/L（均为化验单数值，工作台不判定）',
        cbClinicalVerbatimText: '病历原文：SCr 92→138 μmol/L；24h 尿量 380 mL；心电图 T 波高尖、QRS 112 ms；双下肢乏力、手足麻木，无抽搐',
        riskVerbatimText: '主管医生原话：本例化疗前即为高危，已按高危方案水化并预防用药。',
        g6pdStatusText: '2026-10-18 G6PD 活性 9.8 U/g Hb（参考 4.6–13.5），报告结论「G6PD 活性正常」；拉布立酶使用前由主管医生与临床药师双核对（病历原话）',
        diagnosisOrg: '示范中心医院 · 血液科与重症医学科 MDT',
        reportRef: 'LAB-2026-1021-03 / ECG-2026-1021-01',
        subtypeLabel: '实验室 TLS 并伴临床 TLS 表现（医生结论原话）'
      },
      metabolicPanels: panelsFrom(DATES_A, ['baseline', 'h24', 'day4', 'day8', 'followup'], '示范中心医院检验科', [
        '化疗前：UA、PO₄ 偏高，LDH 1860 U/L',
        'UA 612、K⁺ 6.4、PO₄ 1.72、校正钙 1.74；SCr 138；尿量 380 mL/24h',
        '拉布立酶 2 次后 UA 118；K⁺ 4.9；尿量恢复至 1620 mL/24h',
        '水化持续，指标继续回落',
        '出院后第 3 周随访：各指标在报告参考区间内'
      ], SER_A),
      treatments: [
        {
          courseKind: 'hydration_diuresis',
          title: '静脉水化 + 利尿 3 L/m²·d',
          regimenText: '诱导化疗前 24 h 起静脉水化，目标尿量按医嘱执行，化疗期间每日晨称体重、记录出入量（医嘱原话）',
          startDate: '2026-10-19',
          endDate: '2026-10-27',
          doseAdjustCnt: 2,
          cycleCount: 9,
          cumulativeNote: '2026-10-21 尿量 380 mL/24h 日加用利尿，次日尿量 980 mL',
          statusText: '已完成',
          org: '示范中心医院血液科'
        },
        {
          courseKind: 'allopurinol',
          title: '别嘌醇 300 mg qd',
          regimenText: '化疗前 1 日起口服别嘌醇预防，肾功异常日按医嘱调整（医嘱原话）',
          startDate: '2026-10-18',
          endDate: '2026-10-21',
          doseAdjustCnt: 0,
          cycleCount: 4,
          cumulativeNote: '2026-10-21 UA 仍升至 612 μmol/L，医嘱改用拉布立酶',
          statusText: '已完成',
          org: '示范中心医院血液科'
        },
        {
          courseKind: 'rasburicase',
          title: '拉布立酶 0.2 mg/kg × 2 次',
          regimenText: '2026-10-21 与 2026-10-22 各 1 次静脉输注；使用前已核对 G6PD 活性正常（医嘱与药师核对原话）',
          startDate: '2026-10-21',
          endDate: '2026-10-22',
          doseAdjustCnt: 0,
          cycleCount: 2,
          cumulativeNote: '2026-10-23 UA 118 μmol/L；无溶血、无高铁血红蛋白血症记录',
          statusText: '已完成',
          org: '示范中心医院血液科与临床药学部'
        },
        {
          courseKind: 'febuxostat',
          title: '非布司他 40 mg qd 维持',
          regimenText: '拉布立酶后转口服非布司他 40 mg qd 出院维持，随访尿酸与肝功（医嘱原话）',
          startDate: '2026-10-27',
          endDate: null,
          doseAdjustCnt: 0,
          cycleCount: 2,
          cumulativeNote: '2026-11-10 UA 286 μmol/L',
          statusText: '进行中',
          org: '示范中心医院血液科'
        },
        {
          courseKind: 'rrt_dialysis',
          title: '肾内科会诊（未行肾替代）',
          regimenText: '2026-10-21 重症期间肾内科床旁会诊，主管医生口述当日未行血透或 CRRT，继续监测尿量与肌酐（病历原话）',
          startDate: '2026-10-21',
          endDate: '2026-10-22',
          doseAdjustCnt: 0,
          cycleCount: 1,
          cumulativeNote: '2026-10-23 SCr 124 μmol/L，后续回落',
          statusText: '已完成',
          org: '示范中心医院肾内科'
        }
      ],
      labs: buildSeries(DATES_A, PHASES_A, '示范中心医院检验科', {
        URIC_ACID: { vals: SER_A.URIC_ACID, refLow: 208, refHigh: 428, method: '尿酸酶法', notes: ['化疗前偏高', '24 h 内升至 612', '拉布立酶后降至 118', '水化持续', '随访在参考区间内'] },
        LDH: { vals: SER_A.LDH, refLow: 120, refHigh: 250, method: '速率法', notes: ['高肿瘤负荷基线', '细胞裂解高峰', '回落', '回落', '接近参考区间'] },
        POTASSIUM: { vals: SER_A.POTASSIUM, refLow: 3.5, refHigh: 5.3, method: '离子选择电极', notes: ['', '6.4：当日转入重症监护', '4.9', '4.3', '4.2'] },
        PHOSPHATE: { vals: SER_A.PHOSPHATE, refLow: 0.81, refHigh: 1.45, method: '钼酸盐法', notes: ['', '1.72', '1.40', '', ''] },
        CORR_CALCIUM: { vals: SER_A.CORR_CALCIUM, refLow: 2.11, refHigh: 2.52, method: '白蛋白校正（化验单自带）', notes: ['', '1.74', '', '', ''] },
        SCR: { vals: SER_A.SCR, refLow: 59, refHigh: 104, method: '酶法', notes: ['', '138', '124', '', ''] },
        EGFR: { vals: SER_A.EGFR, refLow: 90, refHigh: 140, method: 'CKD-EPI 公式（报告给出）', notes: ['', '52', '58', '', ''] },
        URINE_24H: { vals: SER_A.URINE_24H, refLow: 1000, refHigh: 2000, method: '住院出入量记录', notes: ['', '380：少尿区间', '1620', '2480', '2300'] }
      }),
      hydrationIoLogs: [
        { loggedOn: '2026-10-20', intakeMl: 3200, urineMl: 2750, weightKg: 74.2, hydrationOrderNote: '静脉水化 3 L/m²·d，口服饮水不限（医嘱原话）', diureticAlkalinizeNote: '无利尿', org: '示范中心医院血液科' },
        { loggedOn: '2026-10-21', intakeMl: 3000, urineMl: 380, weightKg: 76.1, hydrationOrderNote: '继续静脉水化，尿量不足时通知值班医生（医嘱原话）', diureticAlkalinizeNote: '呋塞米 20 mg 静推 × 2 次（医嘱原话）', org: '示范中心医院血液科', note: '体重较前一日 +1.9 kg' },
        { loggedOn: '2026-10-22', intakeMl: 3400, urineMl: 980, weightKg: 75.0, hydrationOrderNote: '静脉水化 + 利尿持续（医嘱原话）', diureticAlkalinizeNote: '呋塞米 20 mg q8h', org: '示范中心医院血液科' },
        { loggedOn: '2026-10-23', intakeMl: 3100, urineMl: 1620, weightKg: 74.4, hydrationOrderNote: '静脉水化持续', diureticAlkalinizeNote: '利尿减为按需', org: '示范中心医院血液科' },
        { loggedOn: '2026-10-27', intakeMl: 2800, urineMl: 2480, weightKg: 73.8, hydrationOrderNote: '改口服水化 ≥2.5 L/d 出院带药（医嘱原话）', diureticAlkalinizeNote: '停用利尿', org: '示范中心医院血液科' }
      ],
      hyperkCardiacLogs: [
        { loggedOn: '2026-10-21', potassiumMmol: 6.4, heartRate: 118, ecgNote: '心电图：T 波高尖，QRS 间期 112 ms，未见室性心律失常（心电图报告原话）', urineSymptomNote: '24h 尿量 380 mL，夜间约 6 h 无尿', neuromuscularNote: '双下肢乏力、手足麻木，无抽搐', emergencyNote: '重症监护处置经过（病历原话）：心电监护、静脉钙剂、胰岛素加葡萄糖、利尿；复查血钾 5.2 mmol/L', org: '示范中心医院重症医学科', note: '红旗日：已即刻联系主管团队并转入重症监护' },
        { loggedOn: '2026-10-22', potassiumMmol: 5.2, heartRate: 96, ecgNote: '心电图：T 波较前降低，QRS 90 ms', urineSymptomNote: '尿量回升至 980 mL/24h', neuromuscularNote: '乏力减轻', emergencyNote: '转回血液科病房继续监测', org: '示范中心医院重症医学科' },
        { loggedOn: '2026-10-27', potassiumMmol: 4.3, heartRate: 78, ecgNote: '心电图：窦性心律，未见异常', urineSymptomNote: '尿量恢复', neuromuscularNote: '无不适', emergencyNote: '出院前复查', org: '示范中心医院血液科' }
      ],
      urateG6pdLogs: [
        { assessedOn: '2026-10-18', urateRegimenText: '别嘌醇 300 mg qd 预防', uricAcidUmol: 468, g6pdActivityVal: 9.8, g6pdResultText: 'G6PD 活性 9.8 U/g Hb（参考 4.6–13.5），报告结论：G6PD 活性正常', rasburicaseCheckNote: '拉布立酶备用，使用前已取得 G6PD 结果，医生与药师双核对（病历原话）', xoInhibitorCheckNote: '无别嘌醇过敏史；肾功使用前正常', org: '示范中心医院检验科与临床药学部' },
        { assessedOn: '2026-10-21', urateRegimenText: '拉布立酶 0.2 mg/kg 静脉输注', uricAcidUmol: 612, g6pdActivityVal: 9.8, g6pdResultText: '沿用 2026-10-18 G6PD 结果：活性正常', rasburicaseCheckNote: '输注前再次核对 G6PD 结果与过敏史（护理记录原话）；尿酸标本按药师要求冰浴送检', xoInhibitorCheckNote: '别嘌醇已停用', org: '示范中心医院血液科' }
      ],
      rrtNephroLogs: [
        { loggedOn: '2026-10-21', scrUmol: 138, urine24hMl: 380, nephroConsultNote: '肾内科床旁会诊意见（原话）：急性肾损伤，继续水化利尿，每 6 h 复查电解质，肾内科随时再评估', rrtIndicationNote: '主管医生口述：目前未达到血透或 CRRT 指征，如尿量继续减少或血钾难以控制再评估', rrtStatusNote: '未行血透/CRRT', note: '会诊当日尿量 380 mL/24h' },
        { loggedOn: '2026-10-27', scrUmol: 96, urine24hMl: 2480, nephroConsultNote: '肾内科随访：肌酐回落，无需特殊处理', followupNote: '出院后第 1、2、4 周复查肌酐与电解质（医嘱原话）', note: '' }
      ],
      meds: [
        { name: '非布司他片（Febuxostat）', schedule: '40 mg 口服 qd（出院维持）', since: '2026-10-27', note: '固定时间服用，随访尿酸与肝功' },
        { name: '碳酸氢钠片', schedule: '1 g 口服 tid', since: '2026-10-27', note: '医嘱用于尿液碱化，随访时由医生决定是否停用' }
      ],
      visitPrep: [
        { kind: 'question', content: '下一程化疗前，水化量和监测频率会怎样安排？尿量记录需要做到什么程度？', sourceRef: '第 2 程化疗前', selectedForExport: true, addedOn: '2026-11-11' },
        { kind: 'checklist', content: '携带 10-21 重症监护期间的心电图、血钾曲线、G6PD 报告与拉布立酶药学核对单', sourceRef: '复诊必带资料', selectedForExport: true, addedOn: '2026-11-11' }
      ],
      feelings: [
        { kind: 'lab_anxiety', notedOn: '2026-10-22', topic: '高钾那天夜里的害怕', body: '那晚护士反复来查心电图，手脚发麻又听说钾高会影响心跳，整夜不敢睡。第二天尿量上来了才松口气。', author: '患者', private: true },
        { kind: 'family', notedOn: '2026-11-11', topic: '出入量打卡压力', body: '每天记入量和尿量，担心漏记影响化验结果解读，想问医生记到什么程度够用。', author: '家属', private: true }
      ],
      reports: [
        { reportKey: 'RPT-A-01', title: '2026-10-21 生化急查与心电图', kind: '生化电解质 / 心电图', reportedOn: '2026-10-21', sourceState: '原件已登记', keyFinding: 'UA 612 μmol/L；K⁺ 6.4 mmol/L；PO₄ 1.72 mmol/L；校正钙 1.74 mmol/L；SCr 138 μmol/L；心电图 T 波高尖' },
        { reportKey: 'RPT-A-02', title: '2026-10-18 G6PD 酶活性检测', kind: 'G6PD 检测', reportedOn: '2026-10-18', sourceState: '原件已登记', keyFinding: 'G6PD 活性 9.8 U/g Hb（参考 4.6–13.5），结论：G6PD 活性正常' },
        { reportKey: 'RPT-A-03', title: '2026-11-10 出院后第 3 周生化复查', kind: '生化电解质 / 肾功', reportedOn: '2026-11-10', sourceState: '原件已登记', keyFinding: 'UA 286；K⁺ 4.2；PO₄ 1.05；校正钙 2.28；SCr 84；eGFR 94' }
      ],
      docs: [
        { name: '2026-10-21_生化急查与心电图原件.pdf', docType: '检验原件', docDate: '2026-10-21', state: '已核对' },
        { name: '2026-10-18_G6PD活性检测报告.pdf', docType: '检验原件', docDate: '2026-10-18', state: '已核对' },
        { name: '2026-10-21_拉布立酶药学核对单.pdf', docType: '用药核对单', docDate: '2026-10-21', state: '已核对' }
      ],
      hospitals: [
        { name: '示范中心医院', dept: '血液科 / 重症医学科 / 肾内科', contact: 'TLS 高危患者随访 MDT 团队' }
      ],
      savedTrials: [
        { nctId: 'NCT00230178', recordId: 'CTGOV:NCT00230178', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' },
        { nctId: 'NCT06889974', recordId: 'CTGOV:NCT06889974', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    },
    {
      id: 'profile-b',
      name: '林淑敏（模拟档案 B）',
      ageYears: 66,
      tag: '66岁女 · CLL 维奈克拉剂量爬坡门诊监测 · eGFR 52 · 非布司他 · G6PD 活性偏低',
      headline: '慢性淋巴细胞白血病门诊开始维奈克拉剂量爬坡，每次升档后复查代谢指标；基线 eGFR 54，主管医生记录既往别嘌醇皮疹史改用非布司他，G6PD 活性偏低，医嘱明确该档案不使用拉布立酶。',
      anchorDate: '2026-09-14',
      anchorLabel: '维奈克拉 20 mg 起始日',
      actionPlan: '【主管医生原话照录】1）每次升档当天上午与升档后 6–8 h、24 h 抽血复查；2）每日饮水不少于 2 L，记录尿量；3）G6PD 活性偏低，任何含拉布立酶的方案须先问清血液科医生，药房核对后才可使用；4）如出现心悸、手脚发麻或 24 小时尿量明显减少，立即到急诊。',
      dashKeys: ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR'],
      isDemo: true,
      tlsRecord: {
        evalDate: '2026-09-13',
        tumorBurdenText: 'CLL Rai III 期，最大淋巴结 6.5 cm，WBC 98×10⁹/L；基线 LDH 286 U/L、eGFR 54（病历原话）',
        cairoBishopText: '主管医生结论（病历原话）：基线无实验室或临床 TLS 表现；因淋巴结≥5 cm 且 eGFR 偏低，记录为需门诊分档监测。',
        regimenStartText: '维奈克拉 20 mg → 50 mg → 100 mg → 200 mg → 400 mg 每周升档，联合奥妥珠单抗',
        cbLabVerbatimText: '2026-09-15 检验原文：UA 436 μmol/L；K⁺ 4.9 mmol/L；PO₄ 1.38 mmol/L；校正钙 2.25 mmol/L（化验单数值，工作台不判定）',
        cbClinicalVerbatimText: '病历原文：SCr 84→92 μmol/L；24h 尿量 1650 mL；心电图无异常；无乏力无抽搐',
        riskVerbatimText: '主管医生原话：本例归入 TLS 风险较高、需分档监测的门诊患者。',
        g6pdStatusText: '2026-09-10 G6PD 活性 2.1 U/g Hb（参考 4.6–13.5），报告结论「G6PD 活性降低」；主管医生结论：不使用拉布立酶（病历原话）',
        diagnosisOrg: '示范肿瘤中心 · 血液科日间病房',
        reportRef: 'LAB-2026-0910-02 / LAB-2026-0915-05',
        subtypeLabel: '基线无 TLS 表现，门诊分档监测（医生结论原话）'
      },
      metabolicPanels: panelsFrom(DATES_B, ['baseline', 'h24', 'week2', 'week4', 'followup'], '示范肿瘤中心检验科', [
        '爬坡前基线：eGFR 54',
        '20 mg 首剂后 24 h：UA 436、K⁺ 4.9、PO₄ 1.38',
        '50 mg 档后：各指标回落',
        '200 mg 档后：各指标平稳',
        '400 mg 达标后：各指标平稳'
      ], SER_B),
      treatments: [
        {
          courseKind: 'other',
          title: '维奈克拉爬坡 20→400 mg',
          regimenText: '每周升档（20/50/100/200/400 mg），联合奥妥珠单抗；每档当天与 6–8 h、24 h 抽血（医嘱原话）',
          startDate: '2026-09-14',
          endDate: '2026-10-27',
          doseAdjustCnt: 4,
          cycleCount: 6,
          cumulativeNote: '全程门诊完成，无住院、无肾替代',
          statusText: '已完成',
          org: '示范肿瘤中心血液科'
        },
        {
          courseKind: 'febuxostat',
          title: '非布司他 40 mg qd',
          regimenText: '既往别嘌醇皮疹史，主管医生改用非布司他 40 mg qd，起始日早于维奈克拉 4 天（医嘱原话）',
          startDate: '2026-09-10',
          endDate: null,
          doseAdjustCnt: 0,
          cycleCount: 7,
          cumulativeNote: '全程 UA 在 318–436 μmol/L 之间；肝功无异常记录',
          statusText: '进行中',
          org: '示范肿瘤中心血液科'
        },
        {
          courseKind: 'hydration_diuresis',
          title: '口服水化 ≥2 L/d',
          regimenText: '每日饮水不少于 2 L，升档日增至 2.5 L，如尿量明显减少立即联系日间病房（医嘱原话）',
          startDate: '2026-09-13',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 46,
          cumulativeNote: '全程门诊自测尿量与体重',
          statusText: '进行中',
          org: '示范肿瘤中心血液科'
        }
      ],
      labs: buildSeries(DATES_B, PHASES_B, '示范肿瘤中心检验科', {
        URIC_ACID: { vals: SER_B.URIC_ACID, refLow: 155, refHigh: 357, method: '尿酸酶法', notes: ['', '20 mg 首剂后 24 h 升高', '', '', ''] },
        LDH: { vals: SER_B.LDH, refLow: 120, refHigh: 250, method: '速率法' },
        POTASSIUM: { vals: SER_B.POTASSIUM, refLow: 3.5, refHigh: 5.3, method: '离子选择电极' },
        PHOSPHATE: { vals: SER_B.PHOSPHATE, refLow: 0.81, refHigh: 1.45, method: '钼酸盐法' },
        CORR_CALCIUM: { vals: SER_B.CORR_CALCIUM, refLow: 2.11, refHigh: 2.52, method: '白蛋白校正（化验单自带）' },
        SCR: { vals: SER_B.SCR, refLow: 45, refHigh: 84, method: '酶法' },
        EGFR: { vals: SER_B.EGFR, refLow: 90, refHigh: 140, method: 'CKD-EPI 公式（报告给出）' },
        URINE_24H: { vals: SER_B.URINE_24H, refLow: 1000, refHigh: 2000, method: '门诊自测量杯记录' }
      }),
      hydrationIoLogs: [
        { loggedOn: '2026-09-14', intakeMl: 2400, urineMl: 1900, weightKg: 58.6, hydrationOrderNote: '口服水化 ≥2 L/d，升档日 2.5 L（医嘱原话）', diureticAlkalinizeNote: '无', org: '患者自录' },
        { loggedOn: '2026-09-15', intakeMl: 2600, urineMl: 1650, weightKg: 58.9, hydrationOrderNote: '升档后继续口服水化', diureticAlkalinizeNote: '无', org: '患者自录' },
        { loggedOn: '2026-09-22', intakeMl: 2500, urineMl: 1900, weightKg: 58.4, hydrationOrderNote: '50 mg 档升档日饮水 2.5 L', diureticAlkalinizeNote: '无', org: '患者自录' },
        { loggedOn: '2026-10-06', intakeMl: 2300, urineMl: 2100, weightKg: 58.2, hydrationOrderNote: '200 mg 档升档日饮水 2.5 L', diureticAlkalinizeNote: '无', org: '患者自录' }
      ],
      hyperkCardiacLogs: [
        { loggedOn: '2026-09-15', potassiumMmol: 4.9, heartRate: 78, ecgNote: '心电图：窦性心律，无异常（报告原话）', urineSymptomNote: '24h 尿量 1650 mL', neuromuscularNote: '无乏力、无麻木', emergencyNote: '无需急诊处置', org: '示范肿瘤中心血液科' }
      ],
      urateG6pdLogs: [
        { assessedOn: '2026-09-10', urateRegimenText: '非布司他 40 mg qd', uricAcidUmol: 392, g6pdActivityVal: 2.1, g6pdResultText: 'G6PD 活性 2.1 U/g Hb（参考 4.6–13.5），报告结论：G6PD 活性降低', rasburicaseCheckNote: '主管医生结论（病历原话）：G6PD 活性降低，拉布立酶为绝对禁忌，本档案不使用；急诊医生需知晓', xoInhibitorCheckNote: '既往别嘌醇皮疹史，改用非布司他；肝功基线无异常（病历原话）', org: '示范肿瘤中心检验科与临床药学部' }
      ],
      rrtNephroLogs: [
        { loggedOn: '2026-09-22', scrUmol: 88, urine24hMl: 1900, nephroConsultNote: '肾内科门诊随访（原话）：eGFR 52，口服水化为主，无需特殊处理', followupNote: '维奈克拉每次升档后复查肌酐（医嘱原话）', note: '' }
      ],
      meds: [
        { name: '维奈克拉片（Venetoclax）', schedule: '按周升档 20→50→100→200→400 mg 口服 qd', since: '2026-09-14', note: '随餐服用，升档日按医嘱抽血' },
        { name: '非布司他片（Febuxostat）', schedule: '40 mg 口服 qd', since: '2026-09-10', note: '既往别嘌醇皮疹史' }
      ],
      visitPrep: [
        { kind: 'question', content: '后续如果需要更换治疗方案，是否需要重新评估 TLS 监测频率？G6PD 偏低的信息有没有同步到急诊系统？', sourceRef: '方案变更前', selectedForExport: true, addedOn: '2026-11-02' },
        { kind: 'checklist', content: '携带 G6PD 报告、非布司他处方与每日出入量记录本', sourceRef: '复诊必带资料', selectedForExport: true, addedOn: '2026-11-02' }
      ],
      feelings: [
        { kind: 'hydration_stress', notedOn: '2026-09-16', topic: '喝水打卡压力', body: '每天要喝够 2 升，夜里起夜好几次，又怕少喝出问题，记录本放床头。', author: '患者', private: true }
      ],
      reports: [
        { reportKey: 'RPT-B-01', title: '2026-09-10 G6PD 酶活性检测', kind: 'G6PD 检测', reportedOn: '2026-09-10', sourceState: '原件已登记', keyFinding: 'G6PD 活性 2.1 U/g Hb（参考 4.6–13.5），结论：G6PD 活性降低' },
        { reportKey: 'RPT-B-02', title: '2026-09-15 升档后 24 h 生化', kind: '生化电解质 / 肾功', reportedOn: '2026-09-15', sourceState: '原件已登记', keyFinding: 'UA 436；K⁺ 4.9；PO₄ 1.38；校正钙 2.25；SCr 92；eGFR 49' }
      ],
      docs: [
        { name: '2026-09-10_G6PD活性检测报告.pdf', docType: '检验原件', docDate: '2026-09-10', state: '已核对' },
        { name: '2026-09-15_升档后24h生化原件.pdf', docType: '检验原件', docDate: '2026-09-15', state: '已核对' }
      ],
      hospitals: [
        { name: '示范肿瘤中心', dept: '血液科日间病房 / 肾内科门诊', contact: '维奈克拉爬坡门诊护士站' }
      ],
      savedTrials: [
        { nctId: 'NCT04843904', recordId: 'CTGOV:NCT04843904', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' },
        { nctId: 'NCT03605212', recordId: 'CTGOV:NCT03605212', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    }
  ]

  /* v0.2.0：应急医院分组、四大 TLS 干预路径、演示档案的应急医院与统一评分输入 */
  var EMERGENCY_HOSPITAL_GROUPS = [
    { key: 'heme_er', label: '血液肿瘤急诊拉布立酶备药组' },
    { key: 'crrt_icu', label: '重症肾内 24h CRRT 透析组' },
    { key: 'g6pd_lab', label: '急诊冰浴尿酸与 G6PD 检验组' }
  ]

  var TLS_INTERVENTION_PATHWAYS = [
    {
      key: 'HYDRATION_ALLOPURINOL',
      title: '强力静脉水化 + 别嘌醇/非布司他',
      subtitle: '中高危 TLS 预防与基础降尿酸路径；禁盲目碱化尿液',
      badge: '预防基础路径',
      linkedGroup: 'heme_er',
      dims: {
        indication: '高肿瘤负荷/高 LDH 化疗启动前 1–2 天起的预防；基线尿酸偏高或已有实验室要素异常',
        safetyRule: '禁盲目碱化尿液（磷酸钙沉积风险）；别嘌醇有皮疹史须告知医生，可由医生改用非布司他；化疗期间勿自行加减',
        labThreshold: '尿酸 ≥476 μmol/L、K⁺ ≥6.0 mmol/L、磷 ≥1.45 mmol/L、校正钙 ≤1.75 mmol/L 任两项异常须立即告知主管团队',
        renalRule: '维持足量尿量（常以 ≥80–100 mL/m²/h 为参考，目标以主管团队为准）；少尿或容量过负荷须尽早联系肾内科',
        durationWindow: '化疗前 1–2 天起至化疗后约 3–7 天；别嘌醇起效需数日，不能替代已升高尿酸的快速酶解',
        monitoringKey: '出入量与体重、尿酸、K⁺、PO₄、校正钙、SCr；高危期按医嘱每 4–6 h 复查'
      },
      reminders: [
        '水化期间每日记录饮水/输液量与 24h 尿量，尿量骤减立即联系主管团队',
        '不要自行服用碳酸氢钠碱化尿液，是否使用以主管医生医嘱为准'
      ],
      doctorQuestions: [
        '本次水化目标尿量与每日出入量上限是多少？是否需要利尿剂？',
        '我的别嘌醇/非布司他起始日与停药时间窗如何安排？'
      ]
    },
    {
      key: 'RASBURICASE_RESCUE',
      title: '拉布立酶快速酶解尿酸（须先排 G6PD 与冰浴送检）',
      subtitle: '尿酸显著升高或实验室 TLS 时的快速降尿酸抢救路径',
      badge: '红线二 · G6PD 前置',
      linkedGroup: 'g6pd_lab',
      dims: {
        indication: '基线尿酸显著升高的高危患者，或已出现实验室 TLS 要素需要数小时内降尿酸',
        safetyRule: '必须先排 G6PD 缺乏（缺乏者绝对禁忌：溶血/高铁血红蛋白血症）；血样须冰浴立即送检，否则体外继续酶解致尿酸假性偏低',
        labThreshold: '用药前基线尿酸（冰浴）、G6PD 活性结果；用药后 4–6 h 复测冰浴尿酸对照',
        renalRule: '不依赖肾功调量，但合并 AKI/少尿仍须同步水化与肾内科评估',
        durationWindow: '常见为单次或短疗程（1–7 天，按医嘱），数小时内起效；用药前须有 G6PD 结果',
        monitoringKey: '冰浴尿酸、G6PD、LDH/游离血红蛋白（溶血）、高铁血红蛋白与 SpO₂'
      },
      reminders: [
        'G6PD 结果未出之前，不接受拉布立酶；急诊请直接出示 G6PD 报告或告知「未检测」',
        '抽尿酸血样须放冰水浴并立即送检，请告知护士'
      ],
      doctorQuestions: [
        '我的 G6PD 活性结果是否已核对，医生与药师是否已双签？',
        '用药后几小时复查冰浴尿酸，下一步是否继续用药？'
      ]
    },
    {
      key: 'HYPERKALEMIA_CARDIAC',
      title: '高钾 ≥6.0 钙剂护心 + 降钾',
      subtitle: '高钾红线：心电监护下护心、转移钾与促排钾',
      badge: '红线一 · 急诊',
      linkedGroup: 'heme_er',
      dims: {
        indication: 'K⁺ ≥6.0 mmol/L，或伴心悸、肌无力麻木、心电图 T 波高尖/QRS 增宽等',
        safetyRule: '静脉钙剂须心电监护下由医护给药；严禁自行补钾或服用含钾药物/保钾利尿剂；高磷合并低钙时钙剂用量由医生权衡',
        labThreshold: 'K⁺ ≥6.0 红线；K⁺ ≥6.5 或有心电图改变按危重急诊处理；复测排除溶血假性高钾',
        renalRule: '少尿时钾排出受限；24h 尿量 <400 mL 或 <0.5 mL/kg/h 须尽早联系肾内科评估 CRRT',
        durationWindow: '数分钟至 1 小时内启动心电监护与护心降钾；钙剂作用约 30–60 min，需重复评估',
        monitoringKey: '12 导联心电图、血钾每 1–2 h、血糖（胰岛素后防低血糖）、尿量'
      },
      reminders: [
        '心悸、胸闷、四肢麻木无力或尿量明显减少，请立即拨打 120 前往首选送医医院',
        '携带最近心电图与血钾曲线，供急诊医生对照'
      ],
      doctorQuestions: [
        '若血钾再升高，家里/门诊可做什么，何时必须去急诊？',
        '我的肾功与尿量情况是否需要提前联系肾内科？'
      ]
    },
    {
      key: 'CRRT_HEMODIALYSIS',
      title: '难治高钾/高磷低钙/少尿 AKI 急诊 CRRT',
      subtitle: '药物处理无效或少尿 AKI 时的 24h 肾替代路径',
      badge: '肾替代路径',
      linkedGroup: 'crrt_icu',
      dims: {
        indication: '难治高钾（处理后仍 ≥6.0 或反复反弹）、高磷伴低钙症状、少尿/无尿 AKI、容量过负荷',
        safetyRule: '需建立血管通路并评估抗凝与出血风险；多在 ICU 开展，由肾内科/重症团队决定',
        labThreshold: 'K⁺ 持续 ≥6.0；磷 ≥1.45 且校正钙 ≤1.75 并伴症状；SCr ≥1.5×ULN',
        renalRule: '尿量 <0.5 mL/kg/h 持续数小时或无尿；药物与利尿无反应时尽早评估',
        durationWindow: '24h 可启动，多持续 1 至数天，随肾功与电解质恢复由团队决定撤离',
        monitoringKey: '电解质每 2–6 h、血流动力学、滤器凝血与出血、用药剂量（部分药物可被清除）'
      },
      reminders: [
        '提前知道首选 CRRT 医院的急诊电话与对接医生，可缩短转运时间',
        '转院前须核实对方具备 24h CRRT 与 ICU 能力（防送错医院门禁）'
      ],
      doctorQuestions: [
        '什么情况下需要立刻转入能做 CRRT 的医院？',
        '我的血管通路与抗凝/出血风险如何评估？'
      ]
    }
  ]

  profiles[0].emergencyHospitals = [
    { id: 'eh-a-1', group: 'heme_er', rank: 1, name: '示范中心医院（血液肿瘤急诊）', dept: '血液科急诊 / 急诊抢救区', doctor: '陈立群 主任（拉布立酶备药）', phone: '010-80001401', distanceKm: 3.4, capabilityVerified: true, note: '24h 拉布立酶药房备药 + 心电监护抢救区' },
    { id: 'eh-a-2', group: 'heme_er', rank: 2, name: '市第一人民医院东院', dept: '血液内科急诊', doctor: '周海涛 副主任', phone: '010-80002409', distanceKm: 6.8, capabilityVerified: true, note: '血液肿瘤急诊绿色通道，高钾处置流程' },
    { id: 'eh-a-3', group: 'heme_er', rank: 3, name: '区人民医院急诊科', dept: '急诊科', doctor: '王磊 医生', phone: '010-80003417', distanceKm: 2.1, capabilityVerified: false, note: '距家最近，拉布立酶备药能力待核实' },
    { id: 'eh-a-4', group: 'crrt_icu', rank: 1, name: '示范中心医院（肾内重症）', dept: '肾内科 / 重症医学科', doctor: '孙敏 主任（CRRT）', phone: '010-80001455', distanceKm: 3.4, capabilityVerified: true, note: '24h CRRT 与血液净化中心' },
    { id: 'eh-a-5', group: 'crrt_icu', rank: 2, name: '市第一人民医院东院', dept: '重症医学科', doctor: '赵凯 副主任', phone: '010-80002455', distanceKm: 6.8, capabilityVerified: true, note: 'ICU 可床旁 CRRT' },
    { id: 'eh-a-6', group: 'g6pd_lab', rank: 1, name: '示范中心医院检验科', dept: '急诊检验科', doctor: '吴静 主管技师', phone: '010-80001488', distanceKm: 3.4, capabilityVerified: true, note: '急诊冰浴尿酸 + G6PD 活性 2 h 出结果' },
    { id: 'eh-a-7', group: 'g6pd_lab', rank: 2, name: '市第一人民医院东院检验科', dept: '急诊检验科', doctor: '郑涛 医生', phone: '010-80002488', distanceKm: 6.8, capabilityVerified: false, note: 'G6PD 急检时限待核实' }
  ]
  profiles[0].scoreInputs = {
    date: '2026-10-21', uricAcid: 612, potassium: 6.4, phosphate: 1.72, corrCalcium: 1.74,
    scr: 138, uln: 90, urine24h: 380, weightKg: 68, arrhythmiaFlag: '1', seizureFlag: '0', g6pd: 'normal'
  }

  profiles[1].emergencyHospitals = [
    { id: 'eh-b-1', group: 'heme_er', rank: 1, name: '示范肿瘤中心急诊', dept: '血液科急诊 / 日间病房', doctor: '林海 主任', phone: '010-80005401', distanceKm: 4.2, capabilityVerified: true, note: '维奈克拉爬坡期 TLS 应急与拉布立酶备药' },
    { id: 'eh-b-2', group: 'heme_er', rank: 2, name: '市肿瘤医院急诊科', dept: '急诊科', doctor: '何静 副主任', phone: '010-80006409', distanceKm: 7.5, capabilityVerified: false, note: '备药能力待核实' },
    { id: 'eh-b-3', group: 'crrt_icu', rank: 1, name: '示范肿瘤中心肾内科', dept: '肾内科 / ICU', doctor: '徐明 主任', phone: '010-80005455', distanceKm: 4.2, capabilityVerified: true, note: '24h CRRT' },
    { id: 'eh-b-4', group: 'g6pd_lab', rank: 1, name: '示范肿瘤中心检验科', dept: '急诊检验科', doctor: '蒋红 主管技师', phone: '010-80005488', distanceKm: 4.2, capabilityVerified: true, note: '冰浴尿酸与 G6PD 急检' }
  ]
  profiles[1].scoreInputs = {
    date: '2026-10-06', uricAcid: 330, potassium: 4.4, phosphate: 1.15, corrCalcium: 2.33,
    scr: 85, uln: 104, urine24h: 1900, weightKg: 58, arrhythmiaFlag: '0', seizureFlag: '0', g6pd: 'normal'
  }

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    EMERGENCY_HOSPITAL_GROUPS: EMERGENCY_HOSPITAL_GROUPS,
    TLS_INTERVENTION_PATHWAYS: TLS_INTERVENTION_PATHWAYS,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
