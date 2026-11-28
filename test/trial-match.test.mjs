import test from 'node:test'
import assert from 'node:assert/strict'
import '../public/trial-match.js'

const TM = globalThis.TRIAL_MATCH

test('临床试验粗筛纯函数（globalThis.TRIAL_MATCH）：肿瘤相关 TLS 正常匹配 + 健康人群/预防性疫苗硬性排除（pct: 0）', () => {
  assert.ok(TM && typeof TM.score === 'function' && typeof TM.items === 'function')

  const tlsTrial = {
    title: 'A Multicenter Phase III Study Comparing Abelacimab (Anti-Factor XI Monoclonal Antibody) With Apixaban or Dalteparin for Cancer-Associated Venous Thromboembolism (ASTER / MAGNOLIA)',
    conditions: ['Cancer-Associated Venous Thromboembolism', 'GI and Genitourinary Cancer With High Bleeding Risk'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'ACTIVE_NOT_RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: false,
    isTlsSpecific: true,
  }
  const sc1 = TM.score(tlsTrial, { type: 'interventional', region: 'china', subtype: 'tls_gi_high_bleed_fxi' })
  assert.ok(sc1.pct >= 75)
  assert.equal(sc1.tier, '字段都对得上')

  /* 兼容 score(items(facts, prefs)) 调用方式 */
  const sc1b = TM.score(TM.items(tlsTrial, { type: 'interventional', region: 'china', subtype: 'tls_gi_high_bleed_fxi' }))
  assert.equal(sc1b.pct, sc1.pct)
  assert.equal(sc1b.tier, '字段都对得上')

  const healthyTrial = {
    title: 'Phase 1 Safety and Immunogenicity Study of Preventive Vaccine in Healthy Volunteers',
    conditions: ['Healthy Volunteers', 'Venous Thromboembolism'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: true,
  }
  const sc2 = TM.score(healthyTrial, { type: 'interventional', region: 'china', subtype: 'all' })
  assert.equal(sc2.pct, 0)
  assert.equal(sc2.tier, '硬性条件不满足')

  const nonTls = {
    title: 'Study of Drug X in Unrelated Skin Dermatitis Patients',
    conditions: ['Dermatitis'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
  }
  const sc3 = TM.score(nonTls, { type: 'all', region: 'all', subtype: 'all' })
  assert.equal(sc3.pct, 0)
  assert.equal(sc3.tier, '硬性条件不满足')
})
