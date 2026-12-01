import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, readSubject, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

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

    const r5 = addRecord(db, {
      kind: 'emergency_hospitals',
      profileKey: created.profileKey,
      payload: {
        hospitals: [
          { id: 'eh-1', group: 'heme_er', rank: 1, name: '示范血液肿瘤急诊中心', dept: '血液肿瘤急诊', doctor: '李主任', phone: '010-12345678', distanceKm: 3.2, capabilityVerified: true, note: '24h 拉布立酶备药' },
        ],
      },
    })
    assert.equal(r5.ok, true)

    const r6 = addRecord(db, {
      kind: 'unified_score',
      profileKey: created.profileKey,
      payload: {
        inputs: { date: '2026-12-01', uricAcid: 520, potassium: 6.2, phosphate: 1.6, corrCalcium: 1.7, scr: 140, uln: 90, arrhythmia: '1', seizure: '0', g6pd: 'normal' },
        labsToSave: [
          { metricKey: 'URIC_ACID', value: 520, date: '2026-12-01' },
          { metricKey: 'POTASSIUM', value: 6.2, date: '2026-12-01' },
          { metricKey: 'NON_EXISTENT_KEY', value: 99, date: '2026-12-01' },
        ],
      },
    })
    assert.equal(r6.ok, true)
    assert.equal(r6.savedLabs, 2)

    const sub = readSubject(db, created.profileKey)
    assert.equal(sub.emergencyHospitals.length, 1)
    assert.equal(sub.emergencyHospitals[0].name, '示范血液肿瘤急诊中心')
    assert.equal(sub.scoreInputs.potassium, 6.2)
    assert.ok(sub.labs.some((l) => l.metricKey === 'POTASSIUM' && l.value === 6.2))

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
