/* 小溶护宝 TlsPal · 肿瘤溶解综合征（TLS · CX-014A）工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 ≤ 2）；
 *  2. 4 大随访指标分组（8 项）+ 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 降尿酸/水化泳道）；
 *  3. 顶部与底部 add-treatment 按钮 + <dialog> 落库 SQLite；
 *  4. 临床试验走 window.TRIAL_MATCH；私密记录走三出口隔离；
 *  5. 看板首屏双红线：高钾致命心律失常/少尿无尿急诊红旗 + 拉布立酶 G6PD 缺乏绝对禁忌。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'warm-cream', 'night-calm']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '双红线与急诊红旗', subs: [{ key: 'overview', label: '全景总览' }, { key: 'alerts', label: '随访提醒与待问' }] },
    { key: 'metrics', label: '指标', sub: '4大分组8项与3D翻转卡', subs: [{ key: 'cards', label: '4组8项指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标趋势与降尿酸泳道', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'lanes', label: '治疗泳道明细' }] },
    { key: 'treatment', label: '降尿酸与水化', sub: 'Cairo-Bishop 原文与四大路径', subs: [{ key: 'regimen_plan', label: '降尿酸与水化泳道' }, { key: 'modality_cards', label: '干预路径与 6 维对比' }, { key: 'diagnosis', label: 'Cairo-Bishop 要素与医生结论原文' }, { key: 'metabolic_milestones', label: '代谢四联与肾功里程碑' }] },
    { key: 'care', label: '安全专护', sub: '统一评分/水化/高钾/G6PD/肾内科', subs: [{ key: 'scores_unified', label: '统一多维评分与实时试算' }, { key: 'hydration_io', label: '水化出入量打卡' }, { key: 'hyperk_cardiac', label: '高钾与心电监护' }, { key: 'urate_g6pd', label: '降尿酸药物与 G6PD 核对' }, { key: 'rrt_nephro', label: '肾内科会诊与肾替代记录' }] },
    { key: 'trials', label: '临床研究', sub: 'TLS 登记粗筛', subs: [{ key: 'match', label: '临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '检验/心电图/应急医院/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '在用药物' }, { key: 'hospitals', label: '应急医院和医生' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '问题清单与私密隔离区', subs: [{ key: 'prep', label: '复诊问题清单' }, { key: 'feelings', label: '私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'hydration_io',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'interventional', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 0,
    lastImportCandidates: [],
    hospGroupFilter: 'all',
    scoreMode: 'manual',
    scoreDraft: null,
    scoreSynced: true,
    voiceDraftText: '',
    dragHospId: null
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-27', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.metabolicPanels, prof.hydrationIoLogs, prof.hyperkCardiacLogs, prof.urateG6pdLogs, prof.rrtNephroLogs, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-27'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      allopurinol: '#b45309',
      febuxostat: '#2f855a',
      rasburicase: '#c2410c',
      hydration_diuresis: '#0369a1',
      rrt_dialysis: '#6b4c9a'
    }
    return map[kind] || '#4a6078'
  }

  function courseKindLabel(kind) {
    var map = {
      allopurinol: '别嘌醇（黄嘌呤氧化酶抑制剂）',
      febuxostat: '非布司他（黄嘌呤氧化酶抑制剂）',
      rasburicase: '拉布立酶（尿酸氧化酶 · G6PD 缺乏为绝对禁忌）',
      hydration_diuresis: '水化 / 利尿 / 碱化医嘱',
      rrt_dialysis: '肾内科会诊 / 血透 / CRRT 记录',
      other: '其他治疗或爬坡事件'
    }
    return map[kind] || kind || '治疗事件'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'tls:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏复诊草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含私密记录）')
  }

  function buildVisitDraft(prof) {
    var dg = prof.tlsRecord || {}
    var lines = [
      '【小溶护宝 TlsPal · 肿瘤溶解综合征（TLS）复诊客观摘要（已排除全部私密记录）】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '标签：' + (prof.tag || '—'),
      '肿瘤与负荷原话：' + (dg.tumorBurdenText || '未登记'),
      'Cairo-Bishop 医生结论原话：' + (dg.cairoBishopText || '未登记'),
      'G6PD 与拉布立酶核对原话：' + (dg.g6pdStatusText || '未登记'),
      '最新核心随访指标：'
    ]
    var keys = ['URIC_ACID', 'LDH', 'POTASSIUM', 'PHOSPHATE', 'CORR_CALCIUM', 'SCR', 'EGFR', 'URINE_24H']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('待问血液/肾内科医生问题：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我整理为简洁、有条理的复诊沟通用语（不要做诊断、不给用药处方或停药建议；拉布立酶与 G6PD 相关问题一律留给医生与药师）。')
    return lines.join('\n')
  }

  /* 阈值徽章 = 对照 Cairo-Bishop 2004 实验室绝对阈值（不含 25% 相对变化与 ×ULN 项），不是诊断 */
  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'URIC_ACID') return v >= 476 ? '<span class="tag warn">≥476 达阈值（对照）</span>' : '<span class="tag ok">&lt;476 未达（对照）</span>'
    if (def.key === 'POTASSIUM') return v >= 6.0 ? '<span class="tag warn">≥6.0 达阈值（对照）</span>' : '<span class="tag ok">&lt;6.0 未达（对照）</span>'
    if (def.key === 'PHOSPHATE') return v >= 1.45 ? '<span class="tag warn">≥1.45 达阈值（对照）</span>' : '<span class="tag ok">&lt;1.45 未达（对照）</span>'
    if (def.key === 'CORR_CALCIUM') return v <= 1.75 ? '<span class="tag warn">≤1.75 达阈值（对照）</span>' : '<span class="tag ok">&gt;1.75 未达（对照）</span>'
    if (def.key === 'URINE_24H') return v < 100 ? '<span class="tag warn">&lt;100 无尿区间（对照）</span>' : (v < 400 ? '<span class="tag warn">&lt;400 少尿区间（对照）</span>' : '<span class="tag ok">≥400 未达（对照）</span>')
    if (latest.refLow != null && latest.refHigh != null) {
      return (v < latest.refLow || v > latest.refHigh) ? '<span class="tag">超出报告参考区间</span>' : '<span class="tag ok">报告参考区间内</span>'
    }
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refText || def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function redlineBarHtml() {
    return '<section class="redline-bar" role="alert" aria-label="双红线与急诊红旗">' +
      '<div class="redline-item flag"><span class="redline-ico" aria-hidden="true">🚩</span><div><strong>红线一 · 急诊红旗：高钾致命心律失常 / 少尿无尿</strong>' +
        '<p>出现心悸、胸闷、心跳忽快忽慢、手脚麻木或严重乏力，或一天尿量明显减少（&lt;400 mL）甚至无尿：立即联系主管团队或拨打 120 急诊，不要等下次复诊。</p></div></div>' +
      '<div class="redline-item contra"><span class="redline-ico" aria-hidden="true">⛔</span><div><strong>红线二 · 绝对禁忌：拉布立酶（Rasburicase）遇 G6PD 缺乏</strong>' +
        '<p>G6PD 缺乏者使用拉布立酶可致溶血与高铁血红蛋白血症，说明书列为禁忌；用药前须有 G6PD 检测结果，并由医生与药师核对。本台只登记检测原文，不替你判断。</p></div></div>' +
    '</section>'
  }

  function latestHydration(prof) {
    var rows = filterPublicRecords(prof.hydrationIoLogs).slice().sort(function (a, b) { return String(a.loggedOn || '').localeCompare(String(b.loggedOn || '')) })
    return rows[rows.length - 1] || null
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-27'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var dg = prof.tlsRecord || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      var ua = labsFor(prof, 'URIC_ACID', 'all').pop()
      var kk = labsFor(prof, 'POTASSIUM', 'all').pop()
      var ur = labsFor(prof, 'URINE_24H', 'all').pop()
      var sc = labsFor(prof, 'SCR', 'all').pop()
      return redlineBarHtml() + '<section class="card">' +
        '<div class="card-head"><div><h2>TLS 专科随访提醒</h2><p>心悸、手脚麻木无力、尿量明显减少或无尿请立即联系主管团队或拨打 120；本台仅汇总非私密客观记录，解读与用药归主管医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>Cairo-Bishop 医生结论原话</span><strong>' + esc(dg.subtypeLabel || dg.cairoBishopText || '待补充') + '</strong><small>' + esc(dg.riskVerbatimText || '病历原话照录 · 系统不推算') + '</small></div>' +
          '<div class="stat-box"><span>血钾与尿量（对照红线）</span><strong>K⁺ ' + (kk ? fmtNum(kk.value, 2) + ' mmol/L' : '—') + '</strong><small>24h 尿量：' + (ur ? fmtNum(ur.value, 0) + ' mL' : '—') + ' · 对照阈值 ≥6.0 / &lt;400</small></div>' +
          '<div class="stat-box"><span>尿酸与肾功</span><strong>UA ' + (ua ? fmtNum(ua.value, 0) + ' μmol/L' : '—') + '</strong><small>血肌酐：' + (sc ? fmtNum(sc.value, 0) + ' μmol/L' : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问血液科/肾内科门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>来源：' + esc(q.sourceRef || '患者整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')
    var hy = latestHydration(prof)

    return redlineBarHtml() +
    '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">CX-014A 肿瘤溶解综合征（TLS）· 代谢四联 · 水化出入量 · 降尿酸治疗泳道</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(prof.anchorLabel || '监测起点') + '：' + (days != null ? '第 ' + days + ' 天' : '—') + '</span>' +
          '<span class="pill-info">已隔离私密记录：' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>医生行动计划（病历原话照录 · 心悸/麻木无力/尿量明显减少请立即 120 急诊）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心随访状态卡（点击 3D 翻转看历史与参考窗）</h2><p>共覆盖 4 大 TLS 监测分组 8 项指标；进入「指标」页可查看全部</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 4 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记化验值</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>最近一次水化出入量打卡</h2><p>只记录入量、尿量与体重，不据此判断；差值仅为算术差</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-hydration-io">＋ 水化打卡</button></div>' +
      '<div class="grid-3">' +
        '<div class="stat-box"><span>24h 入量</span><strong>' + (hy ? fmtNum(hy.intakeMl, 0) + ' mL' : '—') + '</strong><small>' + esc(hy ? hy.loggedOn : '暂无打卡') + '</small></div>' +
        '<div class="stat-box"><span>24h 尿量</span><strong>' + (hy ? fmtNum(hy.urineMl, 0) + ' mL' : '—') + '</strong><small>入量 − 尿量 = ' + (hy && hy.intakeMl != null && hy.urineMl != null ? fmtNum(hy.intakeMl - hy.urineMl, 0) + ' mL（算术差）' : '—') + '</small></div>' +
        '<div class="stat-box"><span>晨起体重</span><strong>' + (hy ? fmtNum(hy.weightKg, 1) + ' kg' : '—') + '</strong><small>' + esc(hy && hy.hydrationOrderNote ? hy.hydrationOrderNote : '水化医嘱原话见安全专护') + '</small></div>' +
      '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>快捷入口</h2><p>记录降尿酸/水化治疗事件、查看多指标一图秀或整理专科复诊草稿</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度趋势曲线 + 别嘌醇/非布司他/拉布立酶/水化泳道</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录降尿酸/水化事件</strong><span>别嘌醇、非布司他、拉布立酶、水化利尿与肾内科会诊</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入安全专护</strong><span>水化打卡、高钾与心电、G6PD 核对、肾内科记录</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成专科复诊草稿</strong><span>脱敏摘要一键填入 AI 面板，私密记录严格不进入上下文</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开测量明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，可核对检测机构与方法学</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>阶段</th><th>方法/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看对照阈值说明与近 4 次历史测量</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'lanes') {
      var lanes = (prof.treatments || []).slice().sort(function (a, b) { return String(a.startDate || '').localeCompare(String(b.startDate || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>降尿酸 / 水化 / 肾内科治疗泳道明细（与一图秀顶部泳道同源）</h2><p>别嘌醇、非布司他、拉布立酶、水化利尿与肾内科记录按时间排列；仅陈述医嘱原话</p></div></div>' +
        '<ul class="list">' + (lanes.map(function (t) {
          return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(courseKindLabel(t.courseKind)) + '</span>' +
            '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(t.statusText || '记录中') + (t.cumulativeNote ? ' · ' + esc(t.cumulativeNote) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无治疗泳道记录</li>') + '</ul>' +
      '</section>'
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    if (state.showEpisodes) {
      ;(prof.treatments || []).forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-27']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 336
    var padL = 46, padR = 168, padT = 74, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = (prof.treatments || []).slice().sort(function (a, b) { return String(a.startDate || '').localeCompare(String(b.startDate || '')) })
      var LANE_Y = [13, 30, 47, 64]
      var laneEnds = [-1e9, -1e9, -1e9, -1e9]
      var textW = function (txt) {
        var w = 0
        for (var ci = 0; ci < txt.length; ci++) w += txt.charCodeAt(ci) > 255 ? 10.5 : 6
        return w
      }
      swimHtml = '<g class="swimlanes">' + trs.map(function (t) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var labelEnd = x1 + 14 + textW(t.title || '')
        var lane = -1
        for (var li = 0; li < laneEnds.length; li++) { if (laneEnds[li] + 4 <= x1) { lane = li; break } }
        if (lane < 0) { lane = 0; for (var lj = 1; lj < laneEnds.length; lj++) if (laneEnds[lj] < laneEnds[lane]) lane = lj }
        laneEnds[lane] = Math.max(x2, labelEnd)
        var y = LANE_Y[lane]
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#cfe0ee" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠算法（最小间距 16px，padR=168 完整不裁切） */
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    /* 5 刻度 X 轴 */
    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = tSpan < 150 * 86400000 ? (ts.getMonth() + 1) + '/' + String(ts.getDate()).padStart(2, '0') : ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#50677d" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '门诊/自录') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标 TLS 代谢与降尿酸泳道一图秀</h2><p>5 刻度时间轴 + 顶部泳道（别嘌醇 / 非布司他 / 拉布立酶 / 水化 / 肾内科）；每条曲线按该指标全期独立归一化，单位不同不可横向比较</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示治疗泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="肿瘤溶解综合征多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），右侧末端标签已防重叠排布（padR=168）；单点不连线</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function emergencyHospitalGroups() {
    return data().EMERGENCY_HOSPITAL_GROUPS || [
      { key: 'heme_er', label: '血液肿瘤急诊拉布立酶备药组' },
      { key: 'crrt_icu', label: '重症肾内 24h CRRT 透析组' },
      { key: 'g6pd_lab', label: '急诊冰浴尿酸与 G6PD 检验组' }
    ]
  }

  function groupLabelOf(key) {
    var gs = emergencyHospitalGroups()
    for (var i = 0; i < gs.length; i++) if (gs[i].key === key) return gs[i].label
    return key || '未分组'
  }

  function interventionPathways() {
    return data().TLS_INTERVENTION_PATHWAYS || []
  }

  function ensureEmergencyHospitals(prof) {
    if (!Array.isArray(prof.emergencyHospitals)) prof.emergencyHospitals = []
    return prof.emergencyHospitals
  }

  function sortedGroupHospitals(prof, groupKey) {
    return ensureEmergencyHospitals(prof).filter(function (h) {
      return !groupKey || groupKey === 'all' || h.group === groupKey
    }).slice().sort(function (a, b) {
      return Number(a.rank || 99) - Number(b.rank || 99)
    })
  }

  function normalizeGroupRanks(prof, groupKey) {
    var list = ensureEmergencyHospitals(prof)
    var inGroup = list.filter(function (h) { return h.group === groupKey })
      .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
    inGroup.forEach(function (h, idx) { h.rank = idx + 1 })
  }

  function renderModalityCards(prof) {
    var pathways = interventionPathways()
    var cardsHtml = pathways.map(function (pw) {
      var hs = sortedGroupHospitals(prof, pw.linkedGroup).slice(0, 3)
      var hospHtml = hs.length
        ? '<ul class="pw-hosp-list">' + hs.map(function (h) {
            return '<li>' +
              (Number(h.rank) === 1 ? '<span class="tag ok">🏠❤️ 首选送医</span> ' : '<span class="tag">TOP ' + esc(h.rank) + '</span> ') +
              '<strong>' + esc(h.name) + '</strong> · <small>' + esc(h.dept || '') + (h.doctor ? ' · ' + esc(h.doctor) : '') + (h.phone ? ' · ' + esc(h.phone) : '') + '</small>' +
              (h.capabilityVerified ? ' <span class="tag ok">✓ 能力已核</span>' : ' <span class="tag warn">⚠️ 未核能力</span>') +
            '</li>'
          }).join('') + '</ul>'
        : '<p class="muted">该救治分组暂未登记应急医院，可点击上方按钮前往配置 TOP 1-3。</p>'

      return '<article class="pathway-card">' +
        '<div class="pw-head"><div><span class="pill-tag">' + esc(pw.badge || '干预路径') + '</span><h3>' + esc(pw.title) + '</h3><p>' + esc(pw.subtitle) + '</p></div>' +
        '<button type="button" class="btn-ghost" data-action="jump-hospitals" data-group="' + esc(pw.linkedGroup) + '">管理关联医院（' + esc(groupLabelOf(pw.linkedGroup)) + '） →</button></div>' +
        '<div class="pw-cols">' +
          '<div><strong>关键安全提醒</strong><ul class="pw-list">' + (pw.reminders || []).map(function (r) { return '<li>' + esc(r) + '</li>' }).join('') + '</ul></div>' +
          '<div><strong>复诊待问医生清单</strong><ul class="pw-list">' + (pw.doctorQuestions || []).map(function (q) { return '<li>' + esc(q) + '</li>' }).join('') + '</ul></div>' +
        '</div>' +
        '<div class="pw-hosp-box"><strong>关联应急医院与医生（TOP 1-3）</strong>' + hospHtml + '</div>' +
      '</article>'
    }).join('')

    var dimRows = [
      { key: 'indication', label: '适用指征与急症边界' },
      { key: 'safetyRule', label: '禁忌与红线核对' },
      { key: 'labThreshold', label: '关键实验室阈值' },
      { key: 'renalRule', label: '肾功与尿量要求' },
      { key: 'durationWindow', label: '疗程与时间窗' },
      { key: 'monitoringKey', label: '核心监测指标' }
    ]

    var tableHtml = '<div class="table-wrap"><table class="data-table"><thead><tr><th>对比维度</th>' +
      pathways.map(function (pw) { return '<th>' + esc(pw.title) + '</th>' }).join('') +
      '</tr></thead><tbody>' +
      dimRows.map(function (d) {
        return '<tr><td><strong>' + esc(d.label) + '</strong></td>' +
          pathways.map(function (pw) { return '<td>' + esc((pw.dims && pw.dims[d.key]) || '—') + '</td>' }).join('') +
        '</tr>'
      }).join('') +
      '</tbody></table></div>'

    return redlineBarHtml() + '<section class="card">' +
      '<div class="card-head"><div><h2>四大 TLS 干预路径管理与 6 维对比（联动应急医院）</h2><p>覆盖强力水化与降尿酸预防、拉布立酶（须先排 G6PD）、高钾护心降钾与急诊 CRRT 四条路径；仅作结构化对照，治疗选择归主管医生</p></div></div>' +
      '<div class="pathway-grid">' + cardsHtml + '</div>' +
      '<h3 class="sub-h3">四大干预路径 6 维临床关键边界对比表</h3>' +
      tableHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    if (sub === 'modality_cards') return renderModalityCards(prof)
    var dg = prof.tlsRecord || {}
    if (sub === 'diagnosis') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>Cairo-Bishop 实验室/临床要素与医生结论（病历原文照录）</h2><p>系统绝不自动判定是否构成实验室或临床 TLS、不分级；所有结论严格来自检验报告与主管医生病历原话</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>医生结论原话</span><strong>' + esc(dg.cairoBishopText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>肿瘤与负荷原话</span><strong>' + esc(dg.tumorBurdenText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>启动方案原话</span><strong>' + esc(dg.regimenStartText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>实验室四要素原文（UA/K⁺/PO₄/Ca）</span><strong>' + esc(dg.cbLabVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>临床要素原文（肌酐/尿量/心电图/神经肌肉）</span><strong>' + esc(dg.cbClinicalVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>报告机构与日期</span><strong>' + esc((dg.diagnosisOrg || '—') + ' · ' + (dg.evalDate || '—')) + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">医生风险结论原话</h3><p class="para">' + esc(dg.riskVerbatimText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">G6PD 检测结果与拉布立酶使用核对原话（红线二）</h3><p class="para">' + esc(dg.g6pdStatusText || '暂无记录 · 拉布立酶使用前须有 G6PD 结果并经医生/药师核对') + '</p>' +
      '</section>'
    }

    if (sub === 'metabolic_milestones') {
      var list = prof.metabolicPanels || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>代谢四联与肾功里程碑</h2><p>纵向核对 UA、K⁺、PO₄、校正钙、肌酐、LDH、尿量与 eGFR 的同次快照；数值照录，不判断</p></div></div>' +
        '<ul class="list">' + (list.map(function (m) {
          return '<li><div><strong>' + esc(m.assessedOn) + ' · ' + esc(m.timepointLabel) + ' · UA ' + fmtNum(m.uricAcidUmol, 0) + ' · K⁺ ' + fmtNum(m.potassiumMmol, 2) + ' · PO₄ ' + fmtNum(m.phosphateMmol, 2) + ' · Ca ' + fmtNum(m.corrCalciumMmol, 2) + ' · SCr ' + fmtNum(m.scrUmol, 0) + ' · LDH ' + fmtNum(m.ldhUl, 0) + ' · 尿量 ' + fmtNum(m.urine24hMl, 0) + ' mL · eGFR ' + fmtNum(m.egfrVal, 0) + '</strong>' +
            '<p class="item-body">' + esc(m.reportNoteVerbatim || '') + '</p>' +
            '<small>' + (m.labOrg ? esc(m.labOrg) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无代谢里程碑记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>降尿酸（别嘌醇 / 非布司他 / 拉布立酶）、水化与肾内科治疗泳道（同步展示于一图秀）</h2><p>拉布立酶 G6PD 缺乏为绝对禁忌，使用前须有 G6PD 结果并经医生与药师核对；本台只登记医嘱原话</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录降尿酸/水化事件</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '记录中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.cumulativeNote ? ' · ' + esc(t.cumulativeNote) : '') + (t.org ? ' · ' + esc(t.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无治疗记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录降尿酸/水化事件</button></div>' +
    '</section>'
  }

  function latestLabNum(prof, key) {
    var rows = labsFor(prof, key, 'all')
    if (!rows.length) return ''
    var v = Number(rows[rows.length - 1].value)
    return isFinite(v) ? v : ''
  }

  var SCORE_NUM_KEYS = ['uricAcid', 'potassium', 'phosphate', 'corrCalcium', 'scr', 'uln', 'urine24h', 'weightKg']

  function defaultScoreInputs(prof) {
    var today = data().TODAY || '2026-11-27'
    var saved = prof && prof.scoreInputs && typeof prof.scoreInputs === 'object' ? prof.scoreInputs : null
    var out
    if (saved) {
      out = { date: saved.date || today }
      SCORE_NUM_KEYS.forEach(function (k) { out[k] = saved[k] != null && saved[k] !== '' ? saved[k] : '' })
      out.arrhythmiaFlag = saved.arrhythmiaFlag != null ? String(saved.arrhythmiaFlag) : ''
      out.seizureFlag = saved.seizureFlag != null ? String(saved.seizureFlag) : ''
      out.g6pd = saved.g6pd === 'normal' || saved.g6pd === 'deficient' ? saved.g6pd : ''
      return out
    }
    return {
      date: today,
      uricAcid: latestLabNum(prof, 'URIC_ACID'),
      potassium: latestLabNum(prof, 'POTASSIUM'),
      phosphate: latestLabNum(prof, 'PHOSPHATE'),
      corrCalcium: latestLabNum(prof, 'CORR_CALCIUM'),
      scr: latestLabNum(prof, 'SCR'),
      uln: '',
      urine24h: latestLabNum(prof, 'URINE_24H'),
      weightKg: '',
      arrhythmiaFlag: '',
      seizureFlag: '',
      g6pd: ''
    }
  }

  function activeScoreInputs(prof) {
    if (!state.scoreDraft) {
      state.scoreDraft = defaultScoreInputs(prof)
      state.scoreSynced = true
    }
    return state.scoreDraft
  }

  function numOrNull(v) {
    if (v === '' || v == null) return null
    var n = Number(v)
    return isFinite(n) ? n : null
  }

  function flagOrNull(v) {
    return v === '1' ? 1 : (v === '0' ? 0 : null)
  }

  function sumKnown(items) {
    var known = items.filter(function (x) { return x.pts != null })
    return {
      sum: known.reduce(function (acc, x) { return acc + x.pts }, 0),
      missing: items.length - known.length
    }
  }

  function computeUnifiedScores(inp) {
    var ua = numOrNull(inp.uricAcid)
    var k = numOrNull(inp.potassium)
    var p = numOrNull(inp.phosphate)
    var ca = numOrNull(inp.corrCalcium)
    var scr = numOrNull(inp.scr)
    var uln = numOrNull(inp.uln)
    var urine = numOrNull(inp.urine24h)
    var wt = numOrNull(inp.weightKg)
    var arr = flagOrNull(inp.arrhythmiaFlag)
    var sz = flagOrNull(inp.seizureFlag)

    var ltlsItems = [
      { label: '尿酸 ≥476 μmol/L', val: ua == null ? '待补' : (ua + ' μmol/L'), pts: ua == null ? null : (ua >= 476 ? 1 : 0) },
      { label: '血钾 K⁺ ≥6.0 mmol/L', val: k == null ? '待补' : (k + ' mmol/L'), pts: k == null ? null : (k >= 6.0 ? 1 : 0) },
      { label: '血磷 ≥1.45 mmol/L', val: p == null ? '待补' : (p + ' mmol/L'), pts: p == null ? null : (p >= 1.45 ? 1 : 0) },
      { label: '校正钙 ≤1.75 mmol/L', val: ca == null ? '待补' : (ca + ' mmol/L'), pts: ca == null ? null : (ca <= 1.75 ? 1 : 0) }
    ]
    var lt = sumKnown(ltlsItems)
    var ltBand = lt.missing === ltlsItems.length ? '待补'
      : (lt.sum >= 2 ? '≥2 项命中（达 Cairo-Bishop 实验室要素算术窗）' : (lt.missing ? lt.sum + ' 项命中 · ' + lt.missing + ' 项待补' : lt.sum + ' 项命中（未达 2 项窗）'))

    var ratio = (scr != null && uln != null && uln > 0) ? scr / uln : null
    var ctlsItems = [
      { label: '血肌酐 ≥1.5×ULN', val: ratio == null ? '待补（需肌酐与 ULN）' : (scr + ' / ULN ' + uln + ' = ' + ratio.toFixed(2) + '×'), pts: ratio == null ? null : (ratio >= 1.5 ? 1 : 0) },
      { label: '心律失常/猝死风险（医生记录）', val: arr == null ? '待补' : (arr === 1 ? '有' : '无'), pts: arr },
      { label: '惊厥/抽搐发作', val: sz == null ? '待补' : (sz === 1 ? '有' : '无'), pts: sz }
    ]
    var ct = sumKnown(ctlsItems)
    var ctBand = ct.missing === ctlsItems.length ? '待补'
      : (ct.sum >= 1 ? '≥1 项器官损害命中（与实验室要素同现时对照 CTLS 窗）' : (ct.missing ? '0 项命中 · ' + ct.missing + ' 项待补' : '0 项命中'))

    var cap = (ca != null && p != null) ? ca * p * 12.4 : null
    var capText = cap == null ? '待补' : cap.toFixed(1) + ' mg²/dL²'
    var capHint = cap == null ? '待补钙/磷' : (cap >= 70 ? '≥70 钙磷沉积风险参考窗' : '<70 参考窗内')
    var uph = (urine != null && wt != null && wt > 0) ? urine / wt / 24 : null
    var uphText = uph == null ? '待补' : uph.toFixed(2) + ' mL/kg/h'
    var uphHint = uph == null ? '待补尿量/体重' : (uph < 0.5 ? '<0.5 少尿红线' : (uph < 1 ? '0.5–1.0 偏低，联系团队核对水化' : '≥1.0 水化尿量参考窗'))
    var g6 = inp.g6pd
    var g6Text = g6 === 'normal' ? '活性正常' : (g6 === 'deficient' ? 'G6PD 缺乏' : '待补')
    var g6Hint = g6 === 'normal' ? '已核正常，拉布立酶须医生/药师双核对'
      : (g6 === 'deficient' ? '拉布立酶绝对禁忌（红线二）' : '未出结果前不得使用拉布立酶；抽血须冰浴送检')

    var safetyItems = [
      { label: '钙磷乘积（校正钙×磷×12.4）', val: capText, ptsText: capHint, miss: cap == null },
      { label: '水化尿量（24h 尿量 ÷ 体重 ÷ 24）', val: uphText, ptsText: uphHint, miss: uph == null },
      { label: 'G6PD 与拉布立酶安全窗', val: g6Text, ptsText: g6Hint, miss: !g6 }
    ]

    return {
      ltls: { sum: lt.sum, missing: lt.missing, band: ltBand, items: ltlsItems },
      ctls: { sum: ct.sum, missing: ct.missing, band: ctBand, items: ctlsItems },
      safety: { cap: cap, capText: capText, capHint: capHint, uph: uph, uphText: uphText, uphHint: uphHint, g6Text: g6Text, g6Hint: g6Hint, items: safetyItems }
    }
  }

  function parseVoiceScoreText(txt, base) {
    var out = Object.assign({}, base)
    var s = String(txt || '')
    function pickNum(re) {
      var m = s.match(re)
      return m && isFinite(Number(m[1])) ? Number(m[1]) : null
    }
    var map = [
      ['uricAcid', /(?:血尿酸|尿酸|UA)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['potassium', /(?:血钾|钾|K\+?)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['phosphate', /(?:血磷|磷)\s*[:：]?\s*(\d+(?:\.\d+)?)/],
      ['corrCalcium', /(?:校正钙|血钙|钙)\s*[:：]?\s*(\d+(?:\.\d+)?)/],
      ['scr', /(?:血肌酐|肌酐|SCr)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['uln', /(?:参考上限|ULN)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['urine24h', /尿量\s*[:：]?\s*(\d+(?:\.\d+)?)/],
      ['weightKg', /体重\s*[:：]?\s*(\d+(?:\.\d+)?)/]
    ]
    map.forEach(function (pair) {
      var n = pickNum(pair[1])
      if (n != null) out[pair[0]] = n
    })
    if (/无(?:心律失常|早搏|室速|室颤)/.test(s)) out.arrhythmiaFlag = '0'
    else if (/心律失常|室速|室颤|早搏|传导阻滞/.test(s)) out.arrhythmiaFlag = '1'
    if (/无(?:惊厥|抽搐|癫痫)/.test(s)) out.seizureFlag = '0'
    else if (/惊厥|抽搐|癫痫/.test(s)) out.seizureFlag = '1'
    if (/G6PD[^，。；,;]*(?:缺乏|缺陷|减低|降低)/i.test(s)) out.g6pd = 'deficient'
    else if (/G6PD[^，。；,;]*正常/i.test(s)) out.g6pd = 'normal'
    return out
  }

  function renderScoreLiveArea(inp) {
    var res = computeUnifiedScores(inp)
    function rowHtml(label, val, ptsText, isMissing) {
      return '<div class="score-var' + (isMissing ? ' missing' : '') + '">' +
        '<span>' + esc(label) + '</span>' +
        '<b>' + esc(val) + '</b>' +
        '<em>' + esc(ptsText) + '</em>' +
      '</div>'
    }
    function ptsRows(items) {
      return items.map(function (it) {
        var miss = it.pts == null
        return rowHtml(it.label, it.val, miss ? '待补' : (it.pts ? '命中 +1' : '未命中 0'), miss)
      }).join('')
    }
    var safeRows = res.safety.items.map(function (it) { return rowHtml(it.label, it.val, it.ptsText, it.miss) }).join('')

    function present(v, unit) { return v !== '' && v != null ? v + unit : '待补' }
    var sharedRows = [
      ['尿酸', present(inp.uricAcid, ' μmol/L'), 'LTLS（≥476）/ 拉布立酶前基线', res.ltls.items[0].pts == null ? '待补' : (res.ltls.items[0].pts ? '≥476 命中' : '未达 476')],
      ['血钾 K⁺', present(inp.potassium, ' mmol/L'), 'LTLS（≥6.0）/ 高钾红线', res.ltls.items[1].pts == null ? '待补' : (res.ltls.items[1].pts ? '≥6.0 命中：红线一，联系急诊' : '未达 6.0')],
      ['血磷 / 校正钙', present(inp.phosphate, '') + ' / ' + present(inp.corrCalcium, ' mmol/L'), 'LTLS（磷≥1.45、钙≤1.75）/ 钙磷乘积', res.safety.capText + ' · ' + res.safety.capHint],
      ['血肌酐 / ULN', present(inp.scr, '') + ' / ' + present(inp.uln, ' μmol/L'), 'CTLS（≥1.5×ULN）', res.ctls.items[0].pts == null ? '待补' : (res.ctls.items[0].pts ? '≥1.5×ULN 命中' : '未达 1.5×ULN')],
      ['24h 尿量 / 体重', present(inp.urine24h, ' mL') + ' / ' + present(inp.weightKg, ' kg'), '水化尿量 / 少尿红线', res.safety.uphText + ' · ' + res.safety.uphHint],
      ['心律失常 / 惊厥', (inp.arrhythmiaFlag === '' ? '待补' : (inp.arrhythmiaFlag === '1' ? '心律失常+' : '心律失常-')) + ' · ' + (inp.seizureFlag === '' ? '待补' : (inp.seizureFlag === '1' ? '惊厥+' : '惊厥-')), 'CTLS 器官损害项', res.ctls.band],
      ['G6PD 状态', res.safety.g6Text, '拉布立酶安全窗（红线二）', res.safety.g6Hint]
    ]

    return '<div class="score-card-grid">' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>Cairo-Bishop 实验室 TLS（LTLS）四要素算术对照</h4><span class="tag ' + (res.ltls.sum >= 2 ? 'warn' : 'ok') + '">' + esc(res.ltls.sum) + ' / 4 · ' + esc(res.ltls.band) + '</span></div>' +
        '<p class="sc-sub">' + (res.ltls.missing ? ('尚有 ' + res.ltls.missing + ' 项待补（绝不按 0 项伪算）') : '4 项齐备，可与化验单原话互证；是否构成 TLS 归主管医生') + '</p>' +
        '<div class="score-vars">' + ptsRows(res.ltls.items) + '</div>' +
      '</div>' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>Cairo-Bishop 临床 TLS（CTLS）器官损害对照</h4><span class="tag ' + (res.ctls.sum >= 1 ? 'warn' : 'ok') + '">' + esc(res.ctls.sum) + ' / 3 · ' + esc(res.ctls.band) + '</span></div>' +
        '<p class="sc-sub">' + (res.ctls.missing ? ('尚有 ' + res.ctls.missing + ' 项待补（绝不按 0 项伪算）') : '3 项齐备；心律失常、抽搐属急诊红旗，请立即联系 120') + '</p>' +
        '<div class="score-vars">' + ptsRows(res.ctls.items) + '</div>' +
      '</div>' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>钙磷乘积与水化尿量/G6PD 安全窗对照</h4><span class="tag">' + esc(res.safety.capText) + '</span></div>' +
        '<p class="sc-sub">联动磷酸钙沉积参考窗、少尿红线与拉布立酶 G6PD 前置红线</p>' +
        '<div class="score-vars">' + safeRows + '</div>' +
      '</div>' +
    '</div>' +
    '<h3 class="sub-h3">三套评分共享变量实时对照表</h3>' +
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>共享变量</th><th>当前录入值</th><th>关联评分与规则</th><th>实时核对提示</th></tr></thead><tbody>' +
      sharedRows.map(function (r) {
        return '<tr><td><strong>' + esc(r[0]) + '</strong></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>'
      }).join('') +
    '</tbody></table></div>'
  }

  function flagOptions(name, cur, yesText) {
    return '<select name="' + name + '">' +
      '<option value=""' + (cur === '' ? ' selected' : '') + '>待补 · 未核实</option>' +
      '<option value="0"' + (cur === '0' ? ' selected' : '') + '>0 · 无</option>' +
      '<option value="1"' + (cur === '1' ? ' selected' : '') + '>1 · ' + yesText + '</option>' +
    '</select>'
  }

  function renderUnifiedScores(prof) {
    var inp = activeScoreInputs(prof)
    var badgeHtml = state.scoreSynced
      ? '<span class="tag ok" id="score-live-badge">✓ 已同步本机档案/SQLite</span>'
      : '<span class="tag warn" id="score-live-badge">⚡ 实时试算中（未保存）</span>'

    var modeHtml = '<div class="score-mode-bar">' +
      '<div class="toolbar">' +
        '<button type="button" class="' + (state.scoreMode === 'manual' ? 'btn-primary' : 'btn-ghost') + '" data-action="score-mode" data-mode="manual">⌨️ 手工快速输入（实时算分）</button>' +
        '<button type="button" class="' + (state.scoreMode === 'voice' ? 'btn-primary' : 'btn-ghost') + '" data-action="score-mode" data-mode="voice">🎙️ 语音/一句话急诊后录入</button>' +
      '</div>' +
      badgeHtml +
    '</div>'

    function num(name, label, step) {
      return '<label class="fld"><span>' + label + '</span><input type="number" step="' + step + '" name="' + name + '" value="' + esc(inp[name]) + '" placeholder="待补"></label>'
    }
    var inputPanel = ''
    if (state.scoreMode === 'voice') {
      inputPanel = '<div class="voice-box">' +
        '<label class="fld"><span>粘贴或口述急诊/检验摘要（支持识别尿酸、血钾、血磷、校正钙、肌酐、肌酐参考上限、24h 尿量、体重、心律失常、抽搐与 G6PD 结果）</span>' +
        '<textarea id="voice-score-input" rows="4" placeholder="示例：化疗第2天，尿酸 612，血钾 6.4，血磷 1.72，校正钙 1.74，肌酐 138，肌酐参考上限 90，24h尿量 380，体重 68，室性早搏，无抽搐，G6PD 活性正常。">' + esc(state.voiceDraftText) + '</textarea></label>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="parse-save-voice-score">保存并评分</button>' +
          '<button type="button" class="btn-ghost" data-action="fill-voice-score-demo">填入急诊口述示例</button>' +
        '</div>' +
      '</div>'
    } else {
      inputPanel = '<form id="unified-score-form" class="score-form">' +
        '<div class="score-input-grid">' +
          '<label class="fld"><span>评估日期</span><input type="date" name="date" value="' + esc(inp.date) + '"></label>' +
          num('uricAcid', '尿酸 (μmol/L)', '1') +
          num('potassium', '血钾 K⁺ (mmol/L)', '0.1') +
          num('phosphate', '血磷 (mmol/L)', '0.01') +
          num('corrCalcium', '校正钙 (mmol/L)', '0.01') +
          num('scr', '血肌酐 SCr (μmol/L)', '0.1') +
          num('uln', '肌酐参考上限 ULN (μmol/L)', '0.1') +
          num('urine24h', '24h 尿量 (mL)', '1') +
          num('weightKg', '体重 (kg)', '0.1') +
          '<label class="fld"><span>心律失常（医生记录）</span>' + flagOptions('arrhythmiaFlag', inp.arrhythmiaFlag, '有（急诊红旗）') + '</label>' +
          '<label class="fld"><span>惊厥/抽搐发作</span>' + flagOptions('seizureFlag', inp.seizureFlag, '有（急诊红旗）') + '</label>' +
          '<label class="fld"><span>G6PD 检测结果</span><select name="g6pd">' +
            '<option value=""' + (inp.g6pd === '' ? ' selected' : '') + '>待补 · 未检测</option>' +
            '<option value="normal"' + (inp.g6pd === 'normal' ? ' selected' : '') + '>活性正常</option>' +
            '<option value="deficient"' + (inp.g6pd === 'deficient' ? ' selected' : '') + '>缺乏（拉布立酶禁忌）</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="save-unified-score">保存并评分</button>' +
          '<button type="button" class="btn-ghost" data-action="reset-unified-score">恢复档案已存值</button>' +
        '</div>' +
      '</form>'
    }

    return redlineBarHtml() + '<section class="card">' +
      '<div class="card-head"><div><h2>GBS 级统一多维评分与实时试算（LTLS / CTLS / 钙磷与 G6PD 安全窗）</h2><p>一次录入共享变量，实时对照三套 Cairo-Bishop 阈值与安全窗；缺项严格显示「待补」，绝不伪造 0 分；仅供复诊核对，不作诊断或用药指令</p></div></div>' +
      modeHtml +
      inputPanel +
      '<div id="score-live-area">' + renderScoreLiveArea(inp) + '</div>' +
    '</section>'
  }

  function renderEmergencyHospitals(prof) {
    var groups = emergencyHospitalGroups()
    var filter = state.hospGroupFilter || 'all'
    var list = sortedGroupHospitals(prof, filter)
    var pillsHtml = '<div class="hosp-filter-bar">' +
      '<button type="button" class="chk-pill' + (filter === 'all' ? ' on' : '') + '" data-action="filter-hosp-group" data-group="all">全部救治分组（' + ensureEmergencyHospitals(prof).length + '）</button>' +
      groups.map(function (g) {
        var cnt = ensureEmergencyHospitals(prof).filter(function (h) { return h.group === g.key }).length
        return '<button type="button" class="chk-pill' + (filter === g.key ? ' on' : '') + '" data-action="filter-hosp-group" data-group="' + esc(g.key) + '">' + esc(g.label) + '（' + cnt + '）</button>'
      }).join('') +
    '</div>'

    var cardsHtml = list.map(function (h) {
      var isTop1 = Number(h.rank) === 1
      var verified = Boolean(h.capabilityVerified)
      return '<div class="hosp-card' + (isTop1 ? ' primary' : '') + '" draggable="true" data-drag-hosp="' + esc(h.id) + '">' +
        '<div class="hosp-top">' +
          '<div class="hosp-title-wrap">' +
            '<span class="tag ' + (isTop1 ? 'ok' : '') + '">' + (isTop1 ? '🏠❤️ 首选送医 · TOP 1' : 'TOP ' + esc(h.rank || '—')) + '</span>' +
            '<span class="pill-tag">' + esc(groupLabelOf(h.group)) + '</span>' +
            '<h4>' + esc(h.name) + '</h4>' +
          '</div>' +
          '<div class="hosp-actions">' +
            '<button type="button" class="btn-mini" data-action="move-hosp-up" data-hosp-id="' + esc(h.id) + '" title="上移">↑</button>' +
            '<button type="button" class="btn-mini" data-action="move-hosp-down" data-hosp-id="' + esc(h.id) + '" title="下移">↓</button>' +
            '<button type="button" class="btn-mini" data-action="set-hosp-primary" data-hosp-id="' + esc(h.id) + '">❤️ 设为首选</button>' +
            '<button type="button" class="btn-mini" data-action="edit-emerg-hospital" data-hosp-id="' + esc(h.id) + '">编辑</button>' +
            '<button type="button" class="btn-mini" data-action="del-emerg-hospital" data-hosp-id="' + esc(h.id) + '">删除</button>' +
          '</div>' +
        '</div>' +
        '<div class="hosp-meta">' +
          '<span>科室：<b>' + esc(h.dept || '—') + '</b></span>' +
          '<span>对接医生/团队：<b>' + esc(h.doctor || '—') + '</b></span>' +
          '<span>联系电话：<b>' + esc(h.phone || '—') + '</b></span>' +
          '<span>距家距离：<b>' + (h.distanceKm != null && h.distanceKm !== '' ? esc(h.distanceKm) + ' km' : '—') + '</b></span>' +
        '</div>' +
        (h.note ? '<p class="hosp-note">' + esc(h.note) + '</p>' : '') +
        '<div class="hosp-gate">' +
          '<label class="chk-pill' + (verified ? ' on' : '') + '">' +
            '<input type="checkbox" data-action="toggle-hosp-verify" data-hosp-id="' + esc(h.id) + '"' + (verified ? ' checked' : '') + '>' +
            '<span>🔒 防送错医院救治能力强制打勾门禁（已核实具备该组 24h 拉布立酶备药/CRRT/冰浴急检能力）</span>' +
          '</label>' +
          (verified ? '<span class="tag ok">✓ 能力已核实</span>' : '<span class="tag warn">⚠️ 未打勾前不可设为首选送医</span>') +
        '</div>' +
      '</div>'
    }).join('')

    var hs = prof.hospitals || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>应急医院和医生（按救治路径分组 · TOP 1-3 排序）</h2><p>支持按三大救治组筛选、拖拽卡片或点 ↑/↓ 调整 TOP 1-3 顺序；设有「🔒 防送错医院救治能力强制打勾门禁」，未核实救治能力不可设为「🏠❤️ 首选送医」</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-emerg-hospital">＋ 新增应急医院</button></div>' +
      pillsHtml +
      '<div class="hosp-list">' + (cardsHtml || '<p class="muted">当前分组暂无应急医院，点击右上角新增。</p>') + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>就诊医院与血液/肾内科联络备忘</h2><p>记录主管血液肿瘤科、肾内科与重症医学科联络方式</p></div>' +
      '<button type="button" class="btn-ghost" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
      '<ul class="list">' + (hs.map(function (h) {
        return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'scores_unified') return renderUnifiedScores(prof)
    if (sub === 'hyperk_cardiac') {
      var list = filterPublicRecords(prof.hyperkCardiacLogs)
      return redlineBarHtml() + '<section class="card">' +
        '<div class="card-head"><div><h2>高钾与心电监护记录</h2><p>血钾、心率、心电图报告原话、尿量与神经肌肉症状观察；出现心悸/麻木无力/少尿请立即联系主管团队或 120</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hyperk-cardiac">＋ 登记高钾与心电</button></div>' +
        '<ul class="list">' + (list.map(function (o) {
          return '<li><div><strong>' + esc(o.loggedOn) + ' · K⁺ ' + fmtNum(o.potassiumMmol, 2) + ' mmol/L · 心率 ' + fmtNum(o.heartRate, 0) + ' bpm</strong>' +
            '<p class="item-body">心电图原话：' + esc(o.ecgNote || '—') + '</p>' +
            '<small>尿量观察：' + esc(o.urineSymptomNote || '—') + ' · 神经肌肉：' + esc(o.neuromuscularNote || '—') + ' · 处置经过：' + esc(o.emergencyNote || '—') + (o.org ? ' · ' + esc(o.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无高钾与心电记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'urate_g6pd') {
      var rds = filterPublicRecords(prof.urateG6pdLogs)
      return redlineBarHtml() + '<section class="card">' +
        '<div class="card-head"><div><h2>降尿酸药物与 G6PD 核对记录</h2><p>拉布立酶遇 G6PD 缺乏为绝对禁忌；本页只登记 G6PD 检测报告结论、拉布立酶使用前核对原话与别嘌醇/非布司他核对原话</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-urate-g6pd">＋ 登记 G6PD / 降尿酸核对</button></div>' +
        '<ul class="list">' + (rds.map(function (c) {
          return '<li><div><strong>' + esc(c.assessedOn) + ' · ' + esc(c.urateRegimenText || '降尿酸方案') + ' · UA ' + fmtNum(c.uricAcidUmol, 0) + ' μmol/L · G6PD 活性 ' + fmtNum(c.g6pdActivityVal, 1) + ' U/g Hb</strong>' +
            '<p class="item-body">G6PD 报告结论：' + esc(c.g6pdResultText || '—') + '</p>' +
            '<small>拉布立酶核对原话：' + esc(c.rasburicaseCheckNote || '—') + ' · 别嘌醇/非布司他核对：' + esc(c.xoInhibitorCheckNote || '—') + (c.org ? ' · ' + esc(c.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 G6PD 与降尿酸核对记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'rrt_nephro') {
      var cps = filterPublicRecords(prof.rrtNephroLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>肾内科会诊与肾替代治疗记录</h2><p>会诊意见、医生口述肾替代指征与血透/CRRT 经过均原话照录；本台不判断是否需要肾替代</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-rrt-nephro">＋ 登记肾内科记录</button></div>' +
        '<ul class="list">' + (cps.map(function (n) {
          return '<li><div><strong>' + esc(n.loggedOn) + ' · 血肌酐 ' + fmtNum(n.scrUmol, 0) + ' μmol/L · 24h 尿量 ' + fmtNum(n.urine24hMl, 0) + ' mL</strong>' +
            '<p class="item-body">会诊意见：' + esc(n.nephroConsultNote || '—') + (n.rrtIndicationNote ? ' · 医生口述指征：' + esc(n.rrtIndicationNote) : '') + '</p>' +
            '<small>血透/CRRT 状态：' + esc(n.rrtStatusNote || '—') + ' · 随访计划：' + esc(n.followupNote || '—') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无肾内科会诊记录</li>') + '</ul>' +
      '</section>'
    }

    var bps = filterPublicRecords(prof.hydrationIoLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>水化出入量打卡</h2><p>每日记录 24h 入量、尿量与晨起体重，水化与利尿/碱化医嘱原话照录；尿量明显减少请立即联系主管团队或 120</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-hydration-io">＋ 水化出入量打卡</button></div>' +
      '<ul class="list">' + (bps.map(function (e) {
        return '<li><div><strong>' + esc(e.loggedOn) + ' · 入量 ' + fmtNum(e.intakeMl, 0) + ' mL · 尿量 ' + fmtNum(e.urineMl, 0) + ' mL · 体重 ' + fmtNum(e.weightKg, 1) + ' kg' + (e.intakeMl != null && e.urineMl != null ? ' · 入量−尿量 ' + fmtNum(e.intakeMl - e.urineMl, 0) + ' mL（算术差）' : '') + '</strong>' +
          '<p class="item-body">水化医嘱原话：' + esc(e.hydrationOrderNote || '—') + '</p>' +
          '<small>利尿/碱化医嘱原话：' + esc(e.diureticAlkalinizeNote || '—') + (e.note ? ' · ' + esc(e.note) : '') + (e.org ? ' · ' + esc(e.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无水化出入量打卡</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床研究（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供复诊与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏研究</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.TlsTrialMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国/港澳台中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '未注明分期') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || r.statusNote || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤溶解综合征（TLS）临床研究粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照客观快照字段；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国/港澳台中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="场景偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部 TLS 场景</option>' +
          '<option value="tls_urate_lowering"' + (state.trialPrefs.subtype === 'tls_urate_lowering' ? ' selected' : '') + '>降尿酸药物（拉布立酶 / 非布司他 / 别嘌醇）</option>' +
          '<option value="tls_hyperk_renal"' + (state.trialPrefs.subtype === 'tls_hyperk_renal' ? ' selected' : '') + '>高钾、急性肾损伤与肾替代支持</option>' +
          '<option value="tls_venetoclax_ramp"' + (state.trialPrefs.subtype === 'tls_venetoclax_ramp' ? ' selected' : '') + '>维奈克拉等靶向药物剂量爬坡监测</option>' +
          '<option value="tls_cart_highburden"' + (state.trialPrefs.subtype === 'tls_cart_highburden' ? ' selected' : '') + '>CAR-T / 双抗 / 高肿瘤负荷血液肿瘤</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选 NCT / Rasburicase / Febuxostat / Venetoclax / CRRT…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'hospitals') return renderEmergencyHospitals(prof)
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>当前在用药物与医嘱原话</h2><p>原话照录，工作台不改剂量、不推荐处方</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 登记在用药物</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>启用于 ' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无在用药物记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与血液/肾内科联络备忘</h2><p>记录主管血液肿瘤科、肾内科与重症医学科联络方式</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机报告文本解析（候选核对入库）</h2><p>粘贴生化电解质、尿酸、肌酐、eGFR 或尿量记录文本，在本机抽取 TLS 核心指标候选（in_use=0），核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-11-27\n血尿酸: 286 μmol/L\n血钾: 4.2 mmol/L\n血肌酐: 84 μmol/L\neGFR: 94"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心检查报告摘要（' + reps.length + ' 份）</h2><p>原始生化、心电图与 G6PD 报告关键原话摘录，可与指标趋势互证</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无报告摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已登记原件清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>私密感受与随访情绪区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板摘要、复诊导出或 AI 对话上下文中</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '私密随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '患者') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>血液与肾内科复诊问题清单（' + prep.length + ' 条）</h2><p>勾选并一键整理脱敏草稿，带去血液肿瘤与肾内科随访门诊</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已答复' : '待问') + '</span><small>来源：' + esc(v.sourceRef || '患者整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit, submitLabel) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form'), subBtn = $('#dialog-submit')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    if (subBtn) subBtn.textContent = submitLabel || '保存'
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function openErCardModal(prof) {
    var dg = prof.tlsRecord || {}
    var meds = filterPublicRecords(prof.meds)
    function last(key) { return labsFor(prof, key, 'all').pop() }
    var ua = last('URIC_ACID'), k = last('POTASSIUM'), ph = last('PHOSPHATE'), ca = last('CORR_CALCIUM')
    var scr = last('SCR'), urine = last('URINE_24H')
    function v(row, dec) { return row ? fmtNum(row.value, dec) : '待补' }
    var primaries = ensureEmergencyHospitals(prof).filter(function (h) { return Number(h.rank) === 1 })
    var medText = meds.map(function (m) { return m.name + '（' + (m.schedule || '') + '）' }).join('；')
    var er1 = primaries.filter(function (h) { return h.group === 'heme_er' })[0] || primaries[0]

    var plainSummary = [
      '【急诊 30 秒交接摘要 · 小溶护宝 TlsPal】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '肿瘤与负荷：' + (dg.tumorBurdenText || prof.tag || '—'),
      '方案与医生结论原话：' + (dg.regimenStartText || '—') + ' / ' + (dg.cairoBishopText || '—'),
      '最新代谢四联：尿酸 ' + v(ua, 0) + ' μmol/L · K⁺ ' + v(k, 1) + ' mmol/L · 磷 ' + v(ph, 2) + ' mmol/L · 校正钙 ' + v(ca, 2) + ' mmol/L',
      '肾功与尿量：SCr ' + v(scr, 0) + ' μmol/L · 24h 尿量 ' + v(urine, 0) + ' mL',
      'G6PD 与拉布立酶：' + (dg.g6pdStatusText || '待补 · 拉布立酶使用前须有 G6PD 结果'),
      '在用药物：' + (medText || '待补'),
      '首选送医：' + (er1 ? (er1.name + ' ' + (er1.dept || '') + ' ' + (er1.doctor || '') + ' ' + (er1.phone || '')) : '未设置首选送医')
    ].join('\n')

    var bodyHtml = '<div class="er-card-modal">' +
      '<div class="er-banner">🚨 高钾（K⁺ ≥6.0）、心悸、四肢麻木无力、抽搐或尿量骤减请立即拨打 120！以下为脱敏客观交接卡（不含私密记录）：</div>' +
      '<div class="kv-grid er-grid5">' +
        '<div class="kv-item"><span>① 患者与肿瘤负荷</span><strong>' + esc(prof.name) + (prof.ageYears != null ? ' · ' + esc(prof.ageYears) + '岁' : '') + '</strong><small>' + esc(dg.tumorBurdenText || prof.tag || '—') + '</small></div>' +
        '<div class="kv-item"><span>② 启动方案与医生结论原话</span><strong>' + esc(dg.regimenStartText || '—') + '</strong><small>' + esc(dg.cairoBishopText || '—') + '</small></div>' +
        '<div class="kv-item"><span>③ 最新代谢四联（红线一）</span><strong>UA ' + v(ua, 0) + ' · K⁺ ' + v(k, 1) + '</strong><small>磷 ' + v(ph, 2) + ' · 校正钙 ' + v(ca, 2) + ' mmol/L</small></div>' +
        '<div class="kv-item"><span>④ 肾功/尿量与 G6PD（红线二）</span><strong>SCr ' + v(scr, 0) + ' · 尿量 ' + v(urine, 0) + ' mL</strong><small>' + esc(dg.g6pdStatusText || '待补 · 拉布立酶使用前须有 G6PD 结果') + '</small></div>' +
        '<div class="kv-item"><span>⑤ 首选送医（TOP 1）</span><strong>' + (er1 ? esc(er1.name) : '未设置') + '</strong><small>' + (er1 ? esc((er1.dept || '') + ' · ' + (er1.doctor || '') + ' · ' + (er1.phone || '')) : '请前往「资料与报告 → 应急医院和医生」配置') + '</small></div>' +
      '</div>' +
      '<div class="er-block"><strong>当前在用药物</strong><p>' + esc(medText || '暂未登记在用药物') + '</p></div>' +
      '<div class="er-block"><strong>主管医生行动计划原话</strong><p>' + esc(prof.actionPlan || '暂未登记医生行动计划原话') + '</p></div>' +
      '<div class="er-block"><strong>🏠❤️ 各救治组首选送医（TOP 1）</strong>' +
        (primaries.length
          ? '<ul>' + primaries.map(function (h) {
              return '<li><span class="tag ok">' + esc(groupLabelOf(h.group)) + '</span> <strong>' + esc(h.name) + '</strong> · ' + esc(h.dept || '') + ' · ' + esc(h.doctor || '') + ' · <b>' + esc(h.phone || '') + '</b>' + (h.capabilityVerified ? ' <span class="tag ok">✓ 已核能力</span>' : ' <span class="tag warn">⚠️ 未核能力</span>') + '</li>'
            }).join('') + '</ul>'
          : '<p class="muted">暂未设置首选送医医院，请前往「资料与报告 → 应急医院和医生」配置。</p>') +
      '</div>' +
    '</div>'

    openDialog('🚑 急诊医生 30 秒接手卡', bodyHtml, function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plainSummary).then(function () {
          showToast('已复制 30 秒急诊交接摘要到剪贴板')
        }).catch(function () {
          showToast('已展示急诊接手卡')
        })
      } else {
        showToast('已展示急诊接手卡')
      }
    }, '复制 30 秒交接摘要')
  }

  function saveUnifiedScoreData(prof, inp) {
    var today = data().TODAY || '2026-11-27'
    var evalDate = inp.date || today
    var candidates = [
      { metricKey: 'URIC_ACID', value: inp.uricAcid },
      { metricKey: 'POTASSIUM', value: inp.potassium },
      { metricKey: 'PHOSPHATE', value: inp.phosphate },
      { metricKey: 'CORR_CALCIUM', value: inp.corrCalcium },
      { metricKey: 'SCR', value: inp.scr },
      { metricKey: 'URINE_24H', value: inp.urine24h }
    ]
    var labsToSave = []
    candidates.forEach(function (c) {
      var n = numOrNull(c.value)
      if (n != null) labsToSave.push({ metricKey: c.metricKey, value: n, date: evalDate, carePhase: '评分试算联动', method: '统一评分录入', org: '患者自录' })
    })
    var savedCopy = Object.assign({}, inp)
    state.scoreDraft = savedCopy
    state.scoreSynced = true
    persistRecord('unified_score', { inputs: savedCopy, labsToSave: labsToSave }, function (p) {
      p.scoreInputs = Object.assign({}, savedCopy)
      if (labsToSave.length) {
        p.labs = (p.labs || []).concat(labsToSave.map(function (l) {
          var d = defOf(l.metricKey)
          return { metricKey: l.metricKey, date: l.date, value: l.value, unit: d ? d.unit : '', carePhase: l.carePhase, method: l.method, org: l.org }
        }))
      }
    })
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.TLS_LIVE_API) {
      fetch((window.TLS_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-27'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }
    if (act === 'open-er-card') { openErCardModal(prof); return }
    if (act === 'jump-hospitals') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      state.page = 'records'
      state.sub.records = 'hospitals'
      render()
      return
    }
    if (act === 'filter-hosp-group') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      render()
      return
    }
    if (act === 'score-mode') {
      state.scoreMode = el.getAttribute('data-mode') === 'voice' ? 'voice' : 'manual'
      render()
      return
    }
    if (act === 'fill-voice-score-demo') {
      state.voiceDraftText = '化疗第2天，尿酸 612，血钾 6.4，血磷 1.72，校正钙 1.74，肌酐 138，肌酐参考上限 90，24h尿量 380，体重 68，室性早搏，无抽搐，G6PD 活性正常。'
      render()
      return
    }
    if (act === 'parse-save-voice-score') {
      var vEl = $('#voice-score-input')
      var vTxt = vEl ? vEl.value : state.voiceDraftText
      if (!String(vTxt || '').trim()) { showToast('请先输入或填入急诊口述摘要'); return }
      state.voiceDraftText = vTxt
      saveUnifiedScoreData(prof, parseVoiceScoreText(vTxt, activeScoreInputs(prof)))
      return
    }
    if (act === 'save-unified-score') {
      saveUnifiedScoreData(prof, activeScoreInputs(prof))
      return
    }
    if (act === 'reset-unified-score') {
      state.scoreDraft = defaultScoreInputs(prof)
      state.scoreSynced = true
      render()
      showToast('已恢复档案已存评分输入')
      return
    }
    if (act === 'toggle-hosp-verify') {
      var hid = el.getAttribute('data-hosp-id')
      var hs = ensureEmergencyHospitals(prof)
      for (var hi = 0; hi < hs.length; hi++) {
        if (hs[hi].id === hid) hs[hi].capabilityVerified = Boolean(el.checked)
      }
      persistRecord('emergency_hospitals', { hospitals: hs }, function () {})
      return
    }
    if (act === 'set-hosp-primary') {
      var pid = el.getAttribute('data-hosp-id')
      var plist = ensureEmergencyHospitals(prof)
      var target = null
      for (var pi = 0; pi < plist.length; pi++) if (plist[pi].id === pid) target = plist[pi]
      if (!target) return
      if (!target.capabilityVerified) {
        showToast('请先勾选「🔒 防送错医院救治能力强制打勾门禁」再设为首选送医！')
        return
      }
      var sameGroup = plist.filter(function (h) { return h.group === target.group && h.id !== target.id })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      target.rank = 1
      sameGroup.forEach(function (h, idx) { h.rank = idx + 2 })
      persistRecord('emergency_hospitals', { hospitals: plist }, function () {})
      return
    }
    if (act === 'move-hosp-up' || act === 'move-hosp-down') {
      var mid = el.getAttribute('data-hosp-id')
      var allH = ensureEmergencyHospitals(prof)
      var curH = null
      for (var mi = 0; mi < allH.length; mi++) if (allH[mi].id === mid) curH = allH[mi]
      if (!curH) return
      var grpList = allH.filter(function (h) { return h.group === curH.group })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      var pos = grpList.indexOf(curH)
      var swapPos = act === 'move-hosp-up' ? pos - 1 : pos + 1
      if (swapPos < 0 || swapPos >= grpList.length) return
      var tmp = grpList[pos]
      grpList[pos] = grpList[swapPos]
      grpList[swapPos] = tmp
      grpList.forEach(function (h, idx) { h.rank = idx + 1 })
      persistRecord('emergency_hospitals', { hospitals: allH }, function () {})
      return
    }
    if (act === 'del-emerg-hospital') {
      var did = el.getAttribute('data-hosp-id')
      var delItem = null
      prof.emergencyHospitals = ensureEmergencyHospitals(prof).filter(function (h) {
        if (h.id === did) { delItem = h; return false }
        return true
      })
      if (delItem) normalizeGroupRanks(prof, delItem.group)
      persistRecord('emergency_hospitals', { hospitals: prof.emergencyHospitals }, function () {})
      return
    }
    if (act === 'add-emerg-hospital' || act === 'edit-emerg-hospital') {
      var isEdit = act === 'edit-emerg-hospital'
      var editId = isEdit ? el.getAttribute('data-hosp-id') : ''
      var existing = null
      if (isEdit) {
        var curList = ensureEmergencyHospitals(prof)
        for (var ei = 0; ei < curList.length; ei++) if (curList[ei].id === editId) existing = curList[ei]
      }
      var initGrp = existing ? existing.group : (state.hospGroupFilter !== 'all' ? state.hospGroupFilter : 'heme_er')
      var grpOpts = emergencyHospitalGroups().map(function (g) {
        return '<option value="' + esc(g.key) + '"' + (g.key === initGrp ? ' selected' : '') + '>' + esc(g.label) + '</option>'
      }).join('')
      openDialog(isEdit ? '编辑应急医院与医生' : '新增应急医院与医生',
        '<label class="fld"><span>救治路径分组 *</span><select name="group">' + grpOpts + '</select></label>' +
        '<label class="fld"><span>医院名称 *</span><input name="name" required value="' + esc(existing ? existing.name : '') + '" placeholder="如：示范中心医院（血液肿瘤急诊）"></label>' +
        '<label class="fld"><span>接诊科室</span><input name="dept" value="' + esc(existing ? existing.dept : '') + '" placeholder="如：血液科急诊 / 肾内重症"></label>' +
        '<label class="fld"><span>对接医生/团队</span><input name="doctor" value="' + esc(existing ? existing.doctor : '') + '" placeholder="如：陈立群 主任"></label>' +
        '<label class="fld"><span>急诊/联络电话</span><input name="phone" value="' + esc(existing ? existing.phone : '') + '" placeholder="如：010-80001401"></label>' +
        '<label class="fld"><span>距家距离 (km)</span><input name="distanceKm" type="number" step="0.1" value="' + esc(existing && existing.distanceKm != null ? existing.distanceKm : '') + '" placeholder="如：3.4"></label>' +
        '<label class="fld"><span>救治能力与绿色通道备注</span><input name="note" value="' + esc(existing ? existing.note : '') + '" placeholder="如：24h 拉布立酶备药 + 心电监护"></label>' +
        '<label class="chk-pill"><input type="checkbox" name="capabilityVerified" value="1"' + (existing && existing.capabilityVerified ? ' checked' : '') + '><span>🔒 已核实该院具备对应救治能力（防送错医院门禁）</span></label>',
        function (v) {
          var hsList = ensureEmergencyHospitals(prof)
          if (isEdit && existing) {
            var oldGrp = existing.group
            existing.group = v.group
            existing.name = v.name.trim()
            existing.dept = v.dept || ''
            existing.doctor = v.doctor || ''
            existing.phone = v.phone || ''
            existing.distanceKm = v.distanceKm !== '' ? Number(v.distanceKm) : null
            existing.note = v.note || ''
            existing.capabilityVerified = Boolean(v.capabilityVerified)
            if (oldGrp !== v.group) {
              normalizeGroupRanks(prof, oldGrp)
              existing.rank = hsList.filter(function (h) { return h.group === v.group }).length
            }
          } else {
            var newRank = hsList.filter(function (h) { return h.group === v.group }).length + 1
            hsList.push({
              id: 'eh-' + Date.now().toString(36),
              group: v.group,
              rank: newRank,
              name: v.name.trim(),
              dept: v.dept || '',
              doctor: v.doctor || '',
              phone: v.phone || '',
              distanceKm: v.distanceKm !== '' ? Number(v.distanceKm) : null,
              capabilityVerified: Boolean(v.capabilityVerified),
              note: v.note || ''
            })
          }
          normalizeGroupRanks(prof, v.group)
          persistRecord('emergency_hospitals', { hospitals: hsList }, function () {})
        })
      return
    }

    if (act === 'create-subject') {
      openDialog('新建患者档案',
        '<label class="fld"><span>患者称呼/姓名 *</span><input name="name" required placeholder="如：王明"></label>' +
        '<label class="fld"><span>年龄（岁）</span><input name="ageYears" type="number" min="18" max="100" placeholder="如：58"></label>' +
        '<label class="fld"><span>简要原发肿瘤与治疗标签</span><input name="tag" placeholder="如：Burkitt 淋巴瘤 · 诱导化疗 / CLL · 维奈克拉爬坡"></label>' +
        '<label class="fld"><span>高危治疗启动日期</span><input name="anchorDate" type="date" value="' + today + '"></label>',
        function (v) {
          var newId = 'tls-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: v.ageYears ? Number(v.ageYears) : null, isDemo: false,
            tag: v.tag || '新建肿瘤溶解综合征（TLS）随访档案', headline: v.name.trim() + ' 的本机 TLS 监测档案，可陆续录入 Cairo-Bishop 要素原文、代谢四联与水化出入量。',
            anchorDate: v.anchorDate || today, anchorLabel: '建档起点', dashKeys: ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR'],
            tlsRecord: {}, metabolicPanels: [], treatments: [], labs: [], hydrationIoLogs: [], hyperkCardiacLogs: [], urateG6pdLogs: [], rrtNephroLogs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], emergencyHospitals: [], scoreInputs: null, savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.TLS_LIVE_API) {
            fetch((window.TLS_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, ageYears: newProf.ageYears, tag: newProf.tag, anchorDate: newProf.anchorDate })
            }).then(function () { showToast('新患者档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建患者档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记随访指标测量值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>测量日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>测量数值 *</span><input name="value" type="number" step="any" required placeholder="输入客观数值"></label>' +
        '<label class="fld"><span>随访阶段</span><input name="carePhase" placeholder="如：化疗前基线 / 用药后24h"></label>' +
        '<label class="fld"><span>检查机构/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: v.carePhase || '随访期', method: '手工登记', org: '患者自录', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录降尿酸/水化/肾内科事件（同步显示于一图秀泳道）',
        '<p class="muted">⛔ 拉布立酶（Rasburicase）遇 G6PD 缺乏为绝对禁忌：使用前须有 G6PD 检测结果并经医生与药师核对；请先在「安全专护 · 降尿酸药物与 G6PD 核对」登记检测原文。本台只登记医嘱原话，不替你判断。</p>' +
        '<label class="fld"><span>类别 *</span><select name="courseKind">' +
          '<option value="allopurinol">别嘌醇（黄嘌呤氧化酶抑制剂）</option>' +
          '<option value="febuxostat">非布司他（黄嘌呤氧化酶抑制剂）</option>' +
          '<option value="rasburicase">拉布立酶（尿酸氧化酶 · G6PD 缺乏为绝对禁忌）</option>' +
          '<option value="hydration_diuresis">水化 / 利尿 / 碱化医嘱</option>' +
          '<option value="rrt_dialysis">肾内科会诊 / 血透 / CRRT 记录</option>' +
          '<option value="other">其他治疗或爬坡事件</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（用于泳道展示）*</span><input name="title" required placeholder="如：非布司他 40 mg qd / 静脉水化 3 L/m²·d"></label>' +
        '<label class="fld"><span>完整医嘱原话</span><textarea name="regimenText" rows="2" placeholder="药物、剂量、G6PD 核对或水化目标的医嘱原话"></textarea></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>结束日期（进行中可留空）</span><input name="endDate" type="date"></label>' +
        '<label class="fld"><span>关键核对备注</span><input name="cumulativeNote" placeholder="如：UA 复查结果 / G6PD 核对结论原话"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', startDate: v.startDate || today, endDate: v.endDate || null, cumulativeNote: v.cumulativeNote || '', statusText: v.endDate ? '已完成' : '进行中', org: '自录' }
          persistRecord('treatment', rec, function (p) { p.treatments = (p.treatments || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-hydration-io') {
      openDialog('水化出入量打卡',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>24h 总入量 (mL)</span><input name="intakeMl" type="number" step="10"></label>' +
        '<label class="fld"><span>24h 尿量 (mL)</span><input name="urineMl" type="number" step="10"></label>' +
        '<label class="fld"><span>晨起体重 (kg)</span><input name="weightKg" type="number" step="0.1"></label>' +
        '<label class="fld"><span>水化医嘱原话</span><input name="hydrationOrderNote"></label>' +
        '<label class="fld"><span>利尿/碱化医嘱原话</span><input name="diureticAlkalinizeNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, intakeMl: v.intakeMl !== '' ? Number(v.intakeMl) : null, urineMl: v.urineMl !== '' ? Number(v.urineMl) : null, weightKg: v.weightKg !== '' ? Number(v.weightKg) : null, hydrationOrderNote: v.hydrationOrderNote || '', diureticAlkalinizeNote: v.diureticAlkalinizeNote || '', org: '患者自录' }
          persistRecord('hydration_io', rec, function (p) { p.hydrationIoLogs = [rec].concat(p.hydrationIoLogs || []) })
        })
      return
    }

    if (act === 'add-hyperk-cardiac') {
      openDialog('登记高钾与心电监护',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>血钾 K⁺ (mmol/L)</span><input name="potassiumMmol" type="number" step="0.01"></label>' +
        '<label class="fld"><span>心率 (bpm)</span><input name="heartRate" type="number" step="1"></label>' +
        '<label class="fld"><span>心电图/心电监护原话</span><input name="ecgNote"></label>' +
        '<label class="fld"><span>尿量减少/无尿观察</span><input name="urineSymptomNote"></label>' +
        '<label class="fld"><span>乏力/麻木/抽搐观察</span><input name="neuromuscularNote"></label>' +
        '<label class="fld"><span>急诊/住院处置经过原话</span><input name="emergencyNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, potassiumMmol: v.potassiumMmol !== '' ? Number(v.potassiumMmol) : null, heartRate: v.heartRate !== '' ? Number(v.heartRate) : null, ecgNote: v.ecgNote || '', urineSymptomNote: v.urineSymptomNote || '', neuromuscularNote: v.neuromuscularNote || '', emergencyNote: v.emergencyNote || '', org: '患者自录' }
          persistRecord('hyperk_cardiac', rec, function (p) { p.hyperkCardiacLogs = [rec].concat(p.hyperkCardiacLogs || []) })
        })
      return
    }

    if (act === 'add-urate-g6pd') {
      openDialog('登记降尿酸药物与 G6PD 核对',
        '<label class="fld"><span>日期 *</span><input name="assessedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>当前降尿酸药物与方案</span><input name="urateRegimenText" placeholder="如：非布司他 40 mg qd"></label>' +
        '<label class="fld"><span>同日血尿酸 (μmol/L)</span><input name="uricAcidUmol" type="number" step="1"></label>' +
        '<label class="fld"><span>G6PD 酶活性 (U/g Hb)</span><input name="g6pdActivityVal" type="number" step="0.1"></label>' +
        '<label class="fld"><span>G6PD 报告结论原话</span><input name="g6pdResultText"></label>' +
        '<label class="fld"><span>拉布立酶使用前核对原话</span><input name="rasburicaseCheckNote"></label>' +
        '<label class="fld"><span>别嘌醇/非布司他核对原话</span><input name="xoInhibitorCheckNote"></label>',
        function (v) {
          var rec = { assessedOn: v.assessedOn || today, urateRegimenText: v.urateRegimenText || '', uricAcidUmol: v.uricAcidUmol !== '' ? Number(v.uricAcidUmol) : null, g6pdActivityVal: v.g6pdActivityVal !== '' ? Number(v.g6pdActivityVal) : null, g6pdResultText: v.g6pdResultText || '', rasburicaseCheckNote: v.rasburicaseCheckNote || '', xoInhibitorCheckNote: v.xoInhibitorCheckNote || '', org: '患者自录' }
          persistRecord('urate_g6pd', rec, function (p) { p.urateG6pdLogs = [rec].concat(p.urateG6pdLogs || []) })
        })
      return
    }

    if (act === 'add-rrt-nephro') {
      openDialog('登记肾内科会诊与肾替代记录',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>同日血肌酐 (μmol/L)</span><input name="scrUmol" type="number" step="1"></label>' +
        '<label class="fld"><span>同日 24h 尿量 (mL)</span><input name="urine24hMl" type="number" step="10"></label>' +
        '<label class="fld"><span>肾内科会诊意见原话</span><input name="nephroConsultNote"></label>' +
        '<label class="fld"><span>医生口述肾替代指征原话</span><input name="rrtIndicationNote"></label>' +
        '<label class="fld"><span>血透/CRRT 状态与随访计划原话</span><input name="rrtStatusNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, scrUmol: v.scrUmol !== '' ? Number(v.scrUmol) : null, urine24hMl: v.urine24hMl !== '' ? Number(v.urine24hMl) : null, nephroConsultNote: v.nephroConsultNote || '', rrtIndicationNote: v.rrtIndicationNote || '', rrtStatusNote: v.rrtStatusNote || '' }
          persistRecord('rrt_nephro', rec, function (p) { p.rrtNephroLogs = [rec].concat(p.rrtNephroLogs || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增复诊待问问题',
        '<label class="fld"><span>问题内容 *</span><textarea name="content" rows="3" required placeholder="输入下次复诊想问血液科或肾内科医生的问题"></textarea></label>' +
        '<label class="fld"><span>关联来源</span><input name="sourceRef" placeholder="如：G6PD 核对 / 少尿观察 / 钾磷复查"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '患者整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：等待化验结果的心情或喝水打卡压力"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '私密随记', body: v.body.trim(), author: '患者', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('登记在用药物',
        '<label class="fld"><span>药物名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>医嘱用法原话</span><input name="schedule" placeholder="如：非布司他 40 mg qd / 维奈克拉按周升档"></label>' +
        '<label class="fld"><span>备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记资料原件',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-11-27_生化电解质报告.pdf"></label>' +
        '<label class="fld"><span>资料类型</span><input name="docType" value="检验报告原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '检验报告原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记就诊医院',
        '<label class="fld"><span>医院名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>科室</span><input name="dept" placeholder="如：血液科 / 肾内科 / 重症医学科"></label>' +
        '<label class="fld"><span>门诊/联络备忘</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.TLS_LIVE_API) {
            fetch((window.TLS_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记就诊医院')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴报告文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出 TLS 核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    function syncUnifiedScoreFromForm(formEl) {
      var prof = currentProfile()
      var draft = Object.assign({}, activeScoreInputs(prof))
      var fd = new FormData(formEl)
      fd.forEach(function (v, k) { draft[k] = v })
      state.scoreDraft = draft
      state.scoreSynced = false
      var area = $('#score-live-area')
      if (area) area.innerHTML = renderScoreLiveArea(draft)
      var badge = $('#score-live-badge')
      if (badge) {
        badge.className = 'tag warn'
        badge.textContent = '⚡ 实时试算中（未保存）'
      }
    }

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.form && t.form.id === 'unified-score-form') {
        syncUnifiedScoreFromForm(t.form)
        return
      }
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['URIC_ACID', 'POTASSIUM', 'URINE_24H', 'SCR']
        state.pinnedPoint = null
        state.scoreDraft = null
        state.scoreSynced = true
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      var t = ev.target
      if (t.form && t.form.id === 'unified-score-form') {
        syncUnifiedScoreFromForm(t.form)
        return
      }
      if (t.id === 'voice-score-input') {
        state.voiceDraftText = t.value
        return
      }
      if (t.id === 'trial-kw') { state.trialPrefs.keyword = t.value; render() }
    })

    document.addEventListener('dragstart', function (ev) {
      var card = ev.target.closest && ev.target.closest('[data-drag-hosp]')
      if (!card) return
      state.dragHospId = card.getAttribute('data-drag-hosp')
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move'
        ev.dataTransfer.setData('text/plain', state.dragHospId)
      }
    })

    document.addEventListener('dragover', function (ev) {
      var card = ev.target.closest && ev.target.closest('[data-drag-hosp]')
      if (!card || !state.dragHospId) return
      ev.preventDefault()
    })

    document.addEventListener('drop', function (ev) {
      var card = ev.target.closest && ev.target.closest('[data-drag-hosp]')
      if (!card || !state.dragHospId) return
      ev.preventDefault()
      var targetId = card.getAttribute('data-drag-hosp')
      var srcId = state.dragHospId
      state.dragHospId = null
      if (!srcId || !targetId || srcId === targetId) return
      var prof = currentProfile()
      var allH = ensureEmergencyHospitals(prof)
      var srcH = null, dstH = null
      for (var i = 0; i < allH.length; i++) {
        if (allH[i].id === srcId) srcH = allH[i]
        if (allH[i].id === targetId) dstH = allH[i]
      }
      if (!srcH || !dstH || srcH.group !== dstH.group) {
        showToast('仅支持同一救治分组内拖拽调整 TOP 1-3 顺序')
        return
      }
      var grpList = allH.filter(function (h) { return h.group === srcH.group })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      var fromIdx = grpList.indexOf(srcH)
      var toIdx = grpList.indexOf(dstH)
      if (fromIdx < 0 || toIdx < 0) return
      grpList.splice(toIdx, 0, grpList.splice(fromIdx, 1)[0])
      grpList.forEach(function (h, idx) { h.rank = idx + 1 })
      persistRecord('emergency_hospitals', { hospitals: allH }, function () {})
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.documentElement.classList.toggle('large-font', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.TLS_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.TLS_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.TLS_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.TLS_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[tlspal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.TLS_APP) {
      window.TLS_APP.state.trialRecords = t.records
      if (t.total) window.TLS_APP.state.trialSnapshotTotal = t.total
      if (window.TLS_APP.state.page === 'trials') window.TLS_APP.render()
    }
  }).catch(function () {})
})()
