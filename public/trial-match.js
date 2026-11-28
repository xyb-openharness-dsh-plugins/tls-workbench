/* 35 号 · 肿瘤溶解综合征（TLS）临床试验粗筛纯函数（小溶护宝 TlsPal · CX-014A · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite/healthyVolunteers）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「需补充信息」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 受试人群红线：健康人群 / 预防性疫苗试验一律判「硬性条件不满足」（pct: 0）；
 *   5. 符合度 pct 只在展示层计算，只陈述登记事实，不写判读列、不判断入排结论或疗效；
 *   6. 登记状态一律标注「未核实，以官方登记页与主诊医生为准 · 快照 2026-11-27」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /tumor\s+lysis|tumour\s+lysis|\btls\b|cairo[-\s]?bishop|hyperuricemi|hyperkalemi|hyperphosphatemi|hypocalcemi|rasburicase|elitek|fasturtec|febuxostat|allopurinol|pegloticase|urate\s+oxidase|uric\s+acid|venetoclax|abt-?199|ramp[-\s]?up|car[-\s]?t|chimeric\s+antigen\s+receptor|cytokine\s+release|high\s+tumor\s+burden|burkitt|acute\s+myeloid\s+leukemia|acute\s+lymphoblastic\s+leukemia|chronic\s+lymphocytic\s+leukemia|hydration|diuresis|alkalinization|renal\s+replacement|\brrt\b|\bcrrt\b|hemodialysis|肿瘤溶解|溶瘤综合征|高尿酸|高钾|高磷|低钙|拉布立酶|非布司他|别嘌醇|尿酸氧化酶|维奈克拉|剂量爬坡|爬坡|高肿瘤负荷|水化|利尿|肾脏替代|肾替代|血液透析|连续性肾脏替代/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var haystack = title + ' ' + conds
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && (facts.overallStatus || facts.status)) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefSubtype = prefs && prefs.subtype ? String(prefs.subtype) : 'all'

    /* ① 疾病相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isTlsSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台疾病相关（肿瘤溶解综合征 TLS · 降尿酸 / 高钾肾损伤 / 维奈克拉爬坡 / CAR-T 高肿瘤负荷）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含 Tumor Lysis Syndrome / Rasburicase / Febuxostat / Allopurinol / Hydration / Venetoclax / CAR-T / Renal Replacement 相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是肿瘤溶解综合征（TLS）患者研究 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack + ' ' + title) &&
      !/therapeutic|treatment of|tumor\s+lysis|tumour\s+lysis|rasburicase|venetoclax|治疗性|肿瘤溶解|溶瘤/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为肿瘤溶解综合征（TLS）相关肿瘤/血液病患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/入排字段提示：接受健康志愿者或属于预防性疫苗研究',
        req: '本台仅对照肿瘤溶解综合征相关患者监测/降尿酸/水化/肾替代等登记研究；健康人群或预防性疫苗试验不对照本台患者场景'
      })
    }

    /* ② 研究类型偏好 */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|干预|介入/i.test(rawType)
      var isObs = /OBSERVATIONAL|观察/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '研究类型与偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填 studyType（待核原登记页）',
        req: '建档偏好：' + (wantInterv ? '干预性研究（INTERVENTIONAL）' : '观察性研究（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: /INTERVENTIONAL|OBSERVATIONAL|干预|观察/i.test(rawType) ? '✓' : '?',
        label: '已登记明确研究类型',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '登记库具备明确研究类型字段'
      })
    }

    /* ③ 地区/中国中心偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国/港澳台研究中心',
        hard: false,
        got: hasChina ? '快照地区字段含中国/港澳台中心（待核实地开组状态）' : '快照地区字段未见中国中心',
        req: '建档偏好：优先查看含中国/港澳台中心的登记研究'
      })
    }

    /* ④ 肿瘤溶解综合征（TLS）四类核心场景偏好 */
    if (prefSubtype === 'tls_urate_lowering') {
      var mUrate = /rasburicase|elitek|fasturtec|febuxostat|allopurinol|pegloticase|urate\s+oxidase|uric\s+acid|hyperuricemi|g6pd|拉布立酶|非布司他|别嘌醇|尿酸氧化酶|降尿酸|高尿酸/i.test(haystack)
      out.push({
        state: mUrate ? '✓' : '?',
        label: '登记词条涉及降尿酸药物（拉布立酶 / 非布司他 / 别嘌醇 / 尿酸氧化酶）或高尿酸管理',
        hard: false,
        got: mUrate ? '标题/适应症含拉布立酶、非布司他、别嘌醇或高尿酸相关词条' : '快照摘要未结构化标注降尿酸药物词条，标为待确认',
        req: '档案关注降尿酸相关登记研究，以方案原文与 G6PD 核对条目为准'
      })
    } else if (prefSubtype === 'tls_hyperk_renal') {
      var mRenal = /hyperkalemi|potassium|hyperphosphatemi|hypocalcemi|hydration|diuresis|acute\s+kidney\s+injury|\baki\b|renal\s+replacement|\brrt\b|\bcrrt\b|hemodialysis|dialysis|oliguria|高钾|血钾|高磷|低钙|水化|利尿|急性肾损伤|肾脏替代|肾替代|血液透析|少尿/i.test(haystack)
      out.push({
        state: mRenal ? '✓' : '?',
        label: '登记词条涉及高钾/电解质紊乱、水化利尿、急性肾损伤（AKI）或肾脏替代治疗（RRT/CRRT）',
        hard: false,
        got: mRenal ? '标题/适应症含高钾、水化、AKI 或肾脏替代（RRT/CRRT）相关词条' : '快照摘要未结构化标注高钾/水化/肾替代词条，标为待确认',
        req: '档案关注高钾电解质监护、水化出入量及肾脏替代相关登记研究'
      })
    } else if (prefSubtype === 'tls_venetoclax_ramp') {
      var mVen = /venetoclax|abt-?199|bcl-?2|ramp[-\s]?up|chronic\s+lymphocytic|\bcll\b|\bsll\b|\baml\b|outpatient\s+tls|维奈克拉|剂量爬坡|爬坡|慢性淋巴细胞白血病|急性髓系白血病/i.test(haystack)
      out.push({
        state: mVen ? '✓' : '?',
        label: '登记词条涉及维奈克拉（Venetoclax）剂量爬坡期（CLL / AML）TLS 监测',
        hard: false,
        got: mVen ? '标题/适应症含维奈克拉、剂量爬坡或 CLL/AML TLS 监测词条' : '快照摘要未结构化标注维奈克拉爬坡词条，标为待确认',
        req: '档案关注维奈克拉剂量爬坡期门诊/住院 TLS 监测相关登记研究，以方案原文为准'
      })
    } else if (prefSubtype === 'tls_cart_highburden') {
      var mCart = /car[-\s]?t|chimeric\s+antigen|bispecific|high\s+tumor\s+burden|burkitt|lymphoblastic|\ball\b|cytokine\s+release|\bcrs\b|induction\s+chemotherapy|高肿瘤负荷|伯基特|诱导化疗|细胞因子释放/i.test(haystack)
      out.push({
        state: mCart ? '✓' : '?',
        label: '登记词条涉及 CAR-T、双抗或 Burkitt 等高肿瘤负荷诱导治疗相关 TLS',
        hard: false,
        got: mCart ? '标题/适应症含 CAR-T、高肿瘤负荷、Burkitt 或诱导治疗相关 TLS 词条' : '快照摘要未结构化标注 CAR-T/高肿瘤负荷词条，标为待确认',
        req: '档案关注 CAR-T 或高肿瘤负荷诱导治疗期 TLS 监测相关登记研究'
      })
    }

    /* ⑤ 招募状态（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当前招募状态与方案入排条目（待核官方登记页）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态一律未核实，条目仅陈述快照登记事实，无法替代方案入排核对，标为待确认，请核对方案原文 · 快照 2026-11-27）',
      req: '实时在招且由主诊医师结合肿瘤负荷、电解质/肾功能与 G6PD 状态核对全部方案入排条目——以 ClinicalTrials.gov 官方登记页为准'
    })

    return out
  }

  function score(itemListOrFacts, prefs) {
    var list = Array.isArray(itemListOrFacts) ? itemListOrFacts : items(itemListOrFacts || {}, prefs || {})
    var hardFail = list.some(function (i) { return i.hard && i.state === '✕' })
    var comparable = list.filter(function (i) { return i.state !== '?' })
    var unknown = list.filter(function (i) { return i.state === '?' }).length
    if (hardFail) {
      var failReason = '未满足硬性条件（疾病相关性或受试人群为肿瘤溶解综合征 TLS 患者）；仅作登记事实粗筛参考，登记状态未核实 · 快照 2026-11-27'
      return {
        items: list,
        pct: 0,
        ok: 0,
        matched: 0,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '硬性条件不满足',
        reason: failReason,
        note: failReason
      }
    }
    if (comparable.length < 2) {
      var okLow = comparable.filter(function (i) { return i.state === '✓' }).length
      var lowReason = '可对照项不足 2 条，暂不出粗筛百分数；待确认项按 0 符合计，请核对方案原文 · 快照 2026-11-27'
      return {
        items: list,
        pct: null,
        ok: okLow,
        matched: okLow,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '需补充信息',
        reason: lowReason,
        note: lowReason
      }
    }
    var ok = comparable.filter(function (i) { return i.state === '✓' }).length
    var pct = Math.round((ok / comparable.length) * 100)
    var okReason = '粗筛符合度仅反映快照已对照字段命中比例，不是入组资格，也不代表效果；登记状态未核实 · 快照 2026-11-27'
    return {
      items: list,
      pct: pct,
      ok: ok,
      matched: ok,
      m: comparable.length,
      checked: comparable.length,
      unknown: unknown,
      tier: tierOf(pct),
      reason: okReason,
      note: okReason
    }
  }

  function tierOf(pct) {
    if (pct == null) return '需补充信息'
    if (pct >= 75) return '字段都对得上'
    if (pct >= 40) return '部分对得上'
    if (pct >= 1) return '需补充信息'
    return '硬性条件不满足'
  }

  function tierLabel(pct) {
    if (pct == null) return '需补充信息（可对照不足 2 条）'
    if (pct >= 75) return '高 · 字段都对得上'
    if (pct >= 40) return '中 · 部分对得上'
    if (pct >= 1) return '低 · 少数对得上'
    return '硬性条件不满足'
  }

  var api = {
    items: items,
    score: score,
    tier: tierOf,
    tierLabel: tierLabel,
    RELEVANT: RELEVANT
  }

  global.TRIAL_MATCH = api
  global.TlsTrialMatch = api
})(typeof window !== 'undefined' ? window : globalThis)
