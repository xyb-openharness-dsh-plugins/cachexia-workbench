import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种、建档、新增恶病质营养记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 9)
    assert.ok(boot.METRIC_DEFS.length >= 22)
    const dotsKeys = boot.METRIC_DEFS.filter((d) => d.chartMode === 'dots').map((d) => d.key)
    assert.ok(dotsKeys.includes('ANOREXIA_EARLY_SATIETY_GRADE'))
    assert.ok(dotsKeys.includes('SARCOPENIA_FUNCTION_GRADE'))
    assert.ok(dotsKeys.includes('GI_TOLERANCE_GRADE'))

    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.ok(boot.profiles[0].name.includes('赵德明'))
    assert.ok(boot.profiles[1].name.includes('孙雅琴'))
    assert.ok(boot.profiles[0].cachexiaRecord.pgsgaVerbatimText.includes('PG-SGA'))
    assert.ok(boot.profiles[0].cachexiaRecord.glimVerbatimText.includes('GLIM'))

    const created = createSubject(db, {
      name: '陈建国',
      ageYears: 62,
      tag: '胃癌化疗 · 6月减重8% · EPA-ONS',
      primaryCancerText: '胃体腺癌 III 期',
      weightHistoryVerbatim: '6个月体重由65kg降至59.8kg（丢失8.0%）',
    })
    assert.equal(created.ok, true)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'BODY_WEIGHT_KG', value: 59.8, unit: 'kg' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'ons_high_protein_oral', title: '高蛋白含 EPA ONS 600 kcal/d', startDate: '2026-11-20' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'intake_energy', profileKey: created.profileKey, payload: { energyKcalKg: 27.5, proteinGKg: 1.35, onsDailyKcal: 600, anorexiaGradeVal: 1 } })
    assert.equal(r3.ok, true)
    const r4 = saveHospital(db, { profileKey: created.profileKey, name: '肿瘤防治中心', dept: '临床营养科 MDT 门诊' })
    assert.equal(r4.ok, true)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
