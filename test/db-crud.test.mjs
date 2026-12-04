import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, readSubject, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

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

    const r5 = addRecord(db, {
      kind: 'emergency_hospitals',
      profileKey: created.profileKey,
      payload: {
        hospitals: [
          { id: 'eh-1', group: 'clin_nutr_ons', rank: 1, name: '示范中心医院（临床营养科 MDT）', dept: '临床营养科', doctor: '林志远 主任', phone: '010-86001101', distanceKm: 3.6, capabilityVerified: true, note: '高蛋白含 EPA 特医 ONS 与体成分门诊' },
          { id: 'eh-2', group: 'endoscopy_peg_tube', rank: 1, name: '示范中心医院（消化内镜中心）', dept: '消化内镜科', doctor: '周建华 主任', phone: '010-86001135', distanceKm: 3.6, capabilityVerified: true, note: '24h PEG/NJ 置管与疏通' },
        ],
      },
    })
    assert.equal(r5.ok, true)
    assert.equal(r5.count, 2)

    const r6 = addRecord(db, {
      kind: 'unified_score',
      profileKey: created.profileKey,
      payload: {
        inputs: {
          date: '2026-12-04',
          ageYears: 68,
          bodyWeightKg: 52.4,
          weightLoss6mPct: 12.6,
          recent2wLoss: '1',
          bmi: 17.3,
          intakeRatioCode: '2',
          energyKcalKg: 15.0,
          pgsgaSymptomPts: 7,
          ecogPs: '2',
          diseaseStress: '2',
          sarcopeniaFlag: '1',
          crpMgl: 26.5,
          phosphateMmol: 0.72,
          refractoryResponse: '0',
        },
        labsToSave: [
          { metricKey: 'BODY_WEIGHT_KG', value: 52.4, date: '2026-12-04' },
          { metricKey: 'WEIGHT_LOSS_6M_PCT', value: 12.6, date: '2026-12-04' },
          { metricKey: 'PGSGA_SCORE', value: 20, date: '2026-12-04' },
          { metricKey: 'SERUM_PHOSPHATE', value: 0.72, date: '2026-12-04' },
          { metricKey: 'NON_EXISTENT_METRIC', value: 99, date: '2026-12-04' },
        ],
      },
    })
    assert.equal(r6.ok, true)
    assert.equal(r6.savedLabs, 4)

    const sub = readSubject(db, created.profileKey)
    assert.equal(sub.emergencyHospitals.length, 2)
    assert.equal(sub.emergencyHospitals[0].group, 'clin_nutr_ons')
    assert.equal(sub.emergencyHospitals[0].capabilityVerified, true)
    assert.equal(sub.scoreInputs.weightLoss6mPct, 12.6)
    assert.equal(sub.scoreInputs.phosphateMmol, 0.72)
    assert.ok(sub.labs.some((l) => l.metricKey === 'PGSGA_SCORE' && l.value === 20))
    assert.ok(sub.labs.some((l) => l.metricKey === 'SERUM_PHOSPHATE' && l.value === 0.72))

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
