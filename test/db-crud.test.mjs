import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种、建档、新增 TLS 记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 4)
    assert.equal(boot.METRIC_DEFS.length, 8)
    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.ok(boot.profiles[0].tlsRecord.cairoBishopText.includes('TLS'))
    assert.ok(boot.profiles[0].tlsRecord.g6pdStatusText.includes('G6PD'))

    const created = createSubject(db, { name: '王明', ageYears: 58, tag: 'Burkitt 淋巴瘤 · 诱导化疗', tumorBurdenText: '腹腔包块 12 cm', cairoBishopText: '医生结论：待评估' })
    assert.equal(created.ok, true)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'URIC_ACID', value: 452, unit: 'μmol/L' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'febuxostat', title: '非布司他 40mg qd', startDate: '2026-11-20' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'hydration_io', profileKey: created.profileKey, payload: { intakeMl: 3000, urineMl: 2400, weightKg: 70.5 } })
    assert.equal(r3.ok, true)
    const r4 = saveHospital(db, { profileKey: created.profileKey, name: '肿瘤防治中心', dept: '血液科 TLS 门诊' })
    assert.equal(r4.ok, true)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
