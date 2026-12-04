/**
 * 小营宝 CachexPal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与 A/B 演示档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

const CHILD_TABLES = [
  'lab_results', 'cachexia_baseline', 'nutrition_assessments', 'treatment_courses',
  'intake_energy_logs', 'sarcopenia_muscle_logs', 'tube_gi_care_logs',
  'inflammation_metabolic_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
  'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
]

export const DEFAULT_METRIC_GROUPS = [
  { key: 'weight_body_comp', title: '1. 体重丢失率与体成分核心' },
  { key: 'pgsga_intake_targets', title: '2. PG-SGA 自评与每日蛋白能量打卡' },
  { key: 'anorexia_appetite', title: '3. 厌食、早饱与进食症状追踪' },
  { key: 'sarcopenia_muscle', title: '4. 肌少症、肌肉量与躯体功能' },
  { key: 'ons_enteral_tolerance', title: '5. ONS 口服营养、肠内通路与胃肠耐受' },
  { key: 'systemic_inflammation', title: '6. 全身炎症反应与恶病质驱动' },
  { key: 'visceral_protein_anemia', title: '7. 内脏蛋白、造血与营养储备' },
  { key: 'refeeding_electrolytes', title: '8. 再喂养综合征电解质安全防线' },
  { key: 'qol_activity_rehab', title: '9. 体力状态与日常活动能力' },
]

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      for (const k of demoKeys) {
        for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'pct',
        m.color || '#2c6e58', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insGroupTitle = db.prepare(`INSERT OR REPLACE INTO metric_group_titles
      (profile_key, category, title, ord) VALUES (?,?,?,?)`)
    const insBase = db.prepare(`INSERT INTO cachexia_baseline
      (profile_key, assessed_date, primary_cancer_text, weight_history_verbatim, cachexia_stage_verbatim,
       glim_verbatim_text, pgsga_verbatim_text, sarcopenia_imaging_text, nutrition_route_text,
       assessment_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insAssess = db.prepare(`INSERT INTO nutrition_assessments
      (profile_key, assessed_on, timepoint_label, body_weight_kg, weight_loss_6m_pct,
       pgsga_score, anorexia_early_satiety_grade, handgrip_kg, sarcopenia_function_grade,
       prealbumin_mgl, report_note_verbatim, lab_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insTreat = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, dose_adjust_cnt,
       cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insIntake = db.prepare(`INSERT INTO intake_energy_logs
      (profile_key, logged_on, energy_kcal_kg, protein_g_kg, ons_daily_kcal, anorexia_grade_val,
       meal_pattern_note, appetite_med_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insSarco = db.prepare(`INSERT INTO sarcopenia_muscle_logs
      (profile_key, logged_on, handgrip_kg, calf_circ_cm, l3_smi_val, sarcopenia_grade_val,
       kps_score, exercise_rehab_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insTubeGi = db.prepare(`INSERT INTO tube_gi_care_logs
      (profile_key, assessed_on, access_type_text, gi_tolerance_val, formula_rate_note,
       tube_flush_skin_note, swallow_aspiration_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insInflam = db.prepare(`INSERT INTO inflammation_metabolic_logs
      (profile_key, logged_on, crp_mgl, albumin_gl, prealbumin_mgl, phosphate_mmol,
       potassium_mmol, magnesium_mmol, refeeding_guard_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    const groups = Array.isArray(seed.METRIC_GROUPS) && seed.METRIC_GROUPS.length ? seed.METRIC_GROUPS : DEFAULT_METRIC_GROUPS

    for (const p of seed.profiles || []) {
      const dashKeys = Array.isArray(p.dashKeys) && p.dashKeys.length
        ? p.dashKeys
        : ['WEIGHT_LOSS_6M_PCT', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE']
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(dashKeys), seed.TODAY, p.isDemo ? 1 : 0,
      )
      groups.forEach((g, idx) => insGroupTitle.run(p.id, g.key, g.title, idx))

      if (p.cachexiaRecord && p.cachexiaRecord.primaryCancerText) {
        const cr = p.cachexiaRecord
        insBase.run(
          p.id, cr.assessedDate ?? null, cr.primaryCancerText, cr.weightHistoryVerbatim || '',
          cr.cachexiaStageVerbatim ?? null, cr.glimVerbatimText ?? null, cr.pgsgaVerbatimText ?? null,
          cr.sarcopeniaImagingText ?? null, cr.nutritionRouteText ?? null,
          cr.assessmentOrg ?? null, cr.reportRef ?? null, seed.TODAY,
        )
        if (cr.subtypeLabel) insFact.run(p.id, 'cachexia_subtype_label', cr.subtypeLabel, seed.TODAY)
      }
      for (const na of p.nutritionAssessments || []) {
        insAssess.run(
          p.id, na.assessedOn, na.timepointLabel || 'followup', na.bodyWeightKg ?? null,
          na.weightLoss6mPct ?? null, na.pgsgaScore ?? null, na.anorexiaEarlySatietyGrade ?? null,
          na.handgripKg ?? null, na.sarcopeniaFunctionGrade ?? null, na.prealbuminMgl ?? null,
          na.reportNoteVerbatim ?? null, na.labOrg ?? null, na.note ?? null, seed.TODAY,
        )
      }
      for (const t of p.treatments || []) {
        insTreat.run(
          p.id, t.courseKind, t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.doseAdjustCnt ?? null, t.cycleCount ?? null, t.cumulativeNote ?? null,
          t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, l.valueText ?? null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const ie of p.intakeEnergyLogs || []) {
        insIntake.run(
          p.id, ie.loggedOn, ie.energyKcalKg ?? null, ie.proteinGKg ?? null, ie.onsDailyKcal ?? null,
          ie.anorexiaGradeVal ?? null, ie.mealPatternNote ?? null, ie.appetiteMedNote ?? null,
          ie.org ?? null, ie.note ?? null, ie.private ? 1 : 0,
        )
      }
      for (const sm of p.sarcopeniaMuscleLogs || []) {
        insSarco.run(
          p.id, sm.loggedOn, sm.handgripKg ?? null, sm.calfCircCm ?? null, sm.l3SmiVal ?? null,
          sm.sarcopeniaGradeVal ?? null, sm.kpsScore ?? null, sm.exerciseRehabNote ?? null,
          sm.org ?? null, sm.note ?? null, sm.private ? 1 : 0,
        )
      }
      for (const tg of p.tubeGiCareLogs || []) {
        insTubeGi.run(
          p.id, tg.assessedOn, tg.accessTypeText ?? null, tg.giToleranceVal ?? null,
          tg.formulaRateNote ?? null, tg.tubeFlushSkinNote ?? null, tg.swallowAspirationNote ?? null,
          tg.org ?? null, tg.note ?? null, tg.private ? 1 : 0,
        )
      }
      for (const im of p.inflammationMetabolicLogs || []) {
        insInflam.run(
          p.id, im.loggedOn, im.crpMgl ?? null, im.albuminGl ?? null, im.prealbuminMgl ?? null,
          im.phosphateMmol ?? null, im.potassiumMmol ?? null, im.magnesiumMmol ?? null,
          im.refeedingGuardNote ?? null, im.org ?? null, im.note ?? null, im.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.kind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? seed.TODAY, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? '患者', f.private === false ? 0 : 1)
      }
      for (const r of p.reports || []) {
        insReport.run(p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null, r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记', d.filePath ?? null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, 1, seed.TODAY)
      }
      for (const tr of p.savedTrials || []) {
        insTrial.run(
          p.id, tr.nctId, tr.recordId || `CTGOV:${tr.nctId}`, seed.TODAY,
          tr.tierLabel || '字段都对得上', tr.matchedCount ?? 3, tr.checkedCount ?? 3, tr.unknownCount ?? 1,
          JSON.stringify(tr.evidence || []), tr.statusNote || '登记状态，未核实', seed.TODAY,
        )
      }
      if (Array.isArray(p.emergencyHospitals) && p.emergencyHospitals.length) {
        insFact.run(p.id, 'emergency_hospitals_v2', JSON.stringify(p.emergencyHospitals), seed.TODAY)
      }
      if (p.scoreInputs && typeof p.scoreInputs === 'object') {
        insFact.run(p.id, 'unified_score_inputs_v2', JSON.stringify(p.scoreInputs), seed.TODAY)
      }
    }

    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  const seedMap = {}
  try {
    for (const d of (loadDemoSeed().METRIC_DEFS || [])) seedMap[d.key] = d
  } catch { /* ignore */ }
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((r) => ({
    key: r.key,
    title: r.title,
    shortTitle: seedMap[r.key]?.shortTitle || r.title,
    category: r.category,
    unit: r.unit,
    decimals: r.decimals,
    chartMode: r.chart_mode,
    discrete: r.chart_mode === 'dots' || r.chart_mode === 'discrete_node',
    changeMode: r.change_mode,
    color: r.color,
    ctcaeTerm: r.ctcae_term,
    note: r.note,
  }))
}

export function readMetricGroups(db) {
  const rows = db.prepare('SELECT DISTINCT category, title, ord FROM metric_group_titles ORDER BY ord, rowid').all()
  if (!rows.length) return DEFAULT_METRIC_GROUPS
  const seen = new Set()
  const out = []
  for (const r of rows) {
    if (seen.has(r.category)) continue
    seen.add(r.category)
    out.push({ key: r.category, title: r.title })
  }
  return out
}

export function readSubject(db, profileKey) {
  const s = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!s) return null
  const parseJson = (str, fallback) => { try { return str ? JSON.parse(str) : fallback } catch { return fallback } }
  const baseRow = db.prepare('SELECT * FROM cachexia_baseline WHERE profile_key = ? ORDER BY rowid DESC LIMIT 1').get(profileKey)
  const subtypeFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'cachexia_subtype_label' ORDER BY ver DESC LIMIT 1").get(profileKey)
  const cachexiaRecord = baseRow ? {
    assessedDate: baseRow.assessed_date,
    primaryCancerText: baseRow.primary_cancer_text,
    weightHistoryVerbatim: baseRow.weight_history_verbatim,
    cachexiaStageVerbatim: baseRow.cachexia_stage_verbatim,
    glimVerbatimText: baseRow.glim_verbatim_text,
    pgsgaVerbatimText: baseRow.pgsga_verbatim_text,
    sarcopeniaImagingText: baseRow.sarcopenia_imaging_text,
    nutritionRouteText: baseRow.nutrition_route_text,
    assessmentOrg: baseRow.assessment_org,
    reportRef: baseRow.report_ref,
    subtypeLabel: subtypeFact?.fact_value || baseRow.cachexia_stage_verbatim || '',
  } : null

  const nutritionAssessments = db.prepare('SELECT * FROM nutrition_assessments WHERE profile_key = ? ORDER BY assessed_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    assessedOn: r.assessed_on,
    timepointLabel: r.timepoint_label,
    bodyWeightKg: r.body_weight_kg,
    weightLoss6mPct: r.weight_loss_6m_pct,
    pgsgaScore: r.pgsga_score,
    anorexiaEarlySatietyGrade: r.anorexia_early_satiety_grade,
    handgripKg: r.handgrip_kg,
    sarcopeniaFunctionGrade: r.sarcopenia_function_grade,
    prealbuminMgl: r.prealbumin_mgl,
    reportNoteVerbatim: r.report_note_verbatim,
    labOrg: r.lab_org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const treatments = db.prepare('SELECT * FROM treatment_courses WHERE profile_key = ? ORDER BY start_date, rowid').all(profileKey).map((r) => ({
    id: r.id,
    courseKind: r.course_kind,
    title: r.title,
    regimenText: r.regimen_text,
    startDate: r.start_date,
    endDate: r.end_date,
    doseAdjustCnt: r.dose_adjust_cnt,
    cycleCount: r.cycle_count,
    cumulativeNote: r.cumulative_note,
    statusText: r.status_text,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    metricKey: r.metric_key,
    date: r.measured_on,
    carePhase: r.care_phase,
    value: r.value,
    valueText: r.value_text,
    unit: r.unit,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    method: r.method,
    org: r.org,
    reportId: r.report_id,
    private: Boolean(r.is_private),
    note: r.note,
  }))

  const intakeEnergyLogs = db.prepare('SELECT * FROM intake_energy_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    energyKcalKg: r.energy_kcal_kg,
    proteinGKg: r.protein_g_kg,
    onsDailyKcal: r.ons_daily_kcal,
    anorexiaGradeVal: r.anorexia_grade_val,
    mealPatternNote: r.meal_pattern_note,
    appetiteMedNote: r.appetite_med_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const sarcopeniaMuscleLogs = db.prepare('SELECT * FROM sarcopenia_muscle_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    handgripKg: r.handgrip_kg,
    calfCircCm: r.calf_circ_cm,
    l3SmiVal: r.l3_smi_val,
    sarcopeniaGradeVal: r.sarcopenia_grade_val,
    kpsScore: r.kps_score,
    exerciseRehabNote: r.exercise_rehab_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const tubeGiCareLogs = db.prepare('SELECT * FROM tube_gi_care_logs WHERE profile_key = ? ORDER BY assessed_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    assessedOn: r.assessed_on,
    accessTypeText: r.access_type_text,
    giToleranceVal: r.gi_tolerance_val,
    formulaRateNote: r.formula_rate_note,
    tubeFlushSkinNote: r.tube_flush_skin_note,
    swallowAspirationNote: r.swallow_aspiration_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const inflammationMetabolicLogs = db.prepare('SELECT * FROM inflammation_metabolic_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    crpMgl: r.crp_mgl,
    albuminGl: r.albumin_gl,
    prealbuminMgl: r.prealbumin_mgl,
    phosphateMmol: r.phosphate_mmol,
    potassiumMmol: r.potassium_mmol,
    magnesiumMmol: r.magnesium_mmol,
    refeedingGuardNote: r.refeeding_guard_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    schedule: r.schedule_text,
    since: r.since_on,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.item_kind,
    content: r.content,
    sourceRef: r.source_ref,
    selectedForExport: Boolean(r.selected_for_export),
    addedOn: r.added_on,
    answeredOn: r.answered_on,
    private: Boolean(r.is_private),
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? ORDER BY noted_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.kind,
    notedOn: r.noted_on,
    topic: r.topic,
    body: r.body,
    author: r.author,
    private: Boolean(r.is_private),
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? ORDER BY reported_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    reportKey: r.report_key,
    title: r.title,
    kind: r.kind,
    reportedOn: r.reported_on,
    sourceState: r.source_state,
    keyFinding: r.key_finding,
    private: Boolean(r.is_private),
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    docType: r.doc_type,
    docDate: r.doc_date,
    state: r.state,
    filePath: r.file_path,
    private: Boolean(r.is_private),
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    dept: r.dept,
    contact: r.contact,
  }))

  const emergHospFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'emergency_hospitals_v2' ORDER BY ver DESC, rowid DESC LIMIT 1").get(profileKey)
  const scoreInputsFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'unified_score_inputs_v2' ORDER BY ver DESC, rowid DESC LIMIT 1").get(profileKey)

  const savedTrials = db.prepare('SELECT * FROM trials_matches WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    nctId: r.nct_id,
    recordId: r.record_id,
    snapshotDate: r.snapshot_date,
    tierLabel: r.tier_label,
    matchedCount: r.matched_count,
    checkedCount: r.checked_count,
    unknownCount: r.unknown_count,
    evidence: parseJson(r.evidence_json, []),
    statusNote: r.status_note,
    userTrackState: r.user_track_state,
    savedOn: r.saved_on,
  }))

  const profile = {
    id: s.profile_key,
    name: s.name,
    ageYears: s.age_years,
    tag: s.meta || '',
    headline: s.headline || '',
    anchorDate: s.anchor_date,
    anchorLabel: s.anchor_label || '',
    actionPlan: s.action_plan,
    dashKeys: parseJson(s.dash_keys, ['WEIGHT_LOSS_6M_PCT', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE']),
    isDemo: Boolean(s.is_demo),
    cachexiaRecord,
    nutritionAssessments,
    treatments,
    labs,
    intakeEnergyLogs,
    sarcopeniaMuscleLogs,
    tubeGiCareLogs,
    inflammationMetabolicLogs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    emergencyHospitals: parseJson(emergHospFact?.fact_value, []),
    scoreInputs: parseJson(scoreInputsFact?.fact_value, null),
    savedTrials,
  }
  profile.privateCount = countPrivateRecords(profile)
  return profile
}

export function readBootstrap(db) {
  const keys = db.prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC, rowid ASC').all().map((r) => r.profile_key)
  const profiles = keys.map((k) => readSubject(db, k)).filter(Boolean)
  const seed = (() => { try { return loadDemoSeed() } catch { return { TODAY: '2026-11-28' } } })()
  return {
    TODAY: seed.TODAY || '2026-11-28',
    METRIC_DEFS: readMetricDefs(db),
    METRIC_GROUPS: readMetricGroups(db),
    profiles,
  }
}

export function bootstrapForExit(db, exit = 'export') {
  const raw = readBootstrap(db)
  if (exit === 'raw') return raw
  return stripPrivateFromBootstrap(raw)
}

export function readDerivedStatus(db, profileKey, today = '2026-11-28') {
  const p = readSubject(db, profileKey)
  if (!p) return null
  const publicLabs = filterPublicRecords(p.labs)
  const latestByKey = {}
  for (const l of publicLabs) latestByKey[l.metricKey] = l
  const anchorDays = p.anchorDate ? Math.round((Date.parse(today + 'T00:00:00') - Date.parse(p.anchorDate + 'T00:00:00')) / 86400000) : null
  return {
    profileKey: p.id,
    name: p.name,
    anchorDate: p.anchorDate,
    anchorDays,
    privateCount: countPrivateRecords(p),
    latest: latestByKey,
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY is_demo DESC, rowid ASC').all()
}

export function createSubject(db, input = {}) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('患者姓名/称呼不能为空')
  const key = String(input.profileKey || ('cachexia-' + Date.now().toString(36))).replace(/[^a-zA-Z0-9_-]/g, '')
  const today = new Date().toISOString().slice(0, 10)
  const ageYears = input.ageYears != null && input.ageYears !== '' ? Number(input.ageYears) : null
  const meta = String(input.meta || input.tag || '新建恶病质与临床营养随访档案').trim()
  const headline = String(input.headline || `${name} 的本机营养随访档案，可陆续登记体重丢失率、PG-SGA 自评、每日蛋白能量打卡与 ONS/肠内通路护理。`).trim()
  const anchorDate = input.anchorDate ? String(input.anchorDate).trim() : today
  const anchorLabel = String(input.anchorLabel || '首次营养建档起点').trim()

  db.prepare(`INSERT INTO subjects
    (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
    VALUES (?,?,?,?,?,?,?,NULL,?,?,0)`)
    .run(key, name, Number.isFinite(ageYears) ? ageYears : null, meta, headline, anchorDate, anchorLabel, JSON.stringify(['WEIGHT_LOSS_6M_PCT', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE']), today)

  const insGroupTitle = db.prepare('INSERT OR REPLACE INTO metric_group_titles (profile_key, category, title, ord) VALUES (?,?,?,?)')
  DEFAULT_METRIC_GROUPS.forEach((g, idx) => insGroupTitle.run(key, g.key, g.title, idx))

  if (input.primaryCancerText || input.weightHistoryVerbatim || input.cachexiaStageVerbatim) {
    db.prepare(`INSERT INTO cachexia_baseline
      (profile_key, assessed_date, primary_cancer_text, weight_history_verbatim, cachexia_stage_verbatim, pgsga_verbatim_text, created_on)
      VALUES (?,?,?,?,?,?,?)`)
      .run(key, anchorDate, String(input.primaryCancerText || '待补充原发肿瘤原话'), String(input.weightHistoryVerbatim || '待补充6个月体重与BMI原话'), input.cachexiaStageVerbatim ?? null, input.pgsgaVerbatimText ?? null, today)
  }
  return { ok: true, profileKey: key, profile: readSubject(db, key) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const row = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!row) throw new Error('档案不存在：' + key)
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    const batches = db.prepare('SELECT id FROM import_batches WHERE profile_key = ?').all(key).map((b) => b.id)
    for (const bid of batches) {
      db.prepare('DELETE FROM import_conflicts WHERE batch_id = ?').run(bid)
      db.prepare('DELETE FROM import_candidates WHERE batch_id = ?').run(bid)
    }
    db.prepare('DELETE FROM import_batches WHERE profile_key = ?').run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(key)
    db.exec('COMMIT')
    return { ok: true, deleted: key }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function saveHospital(db, input = {}) {
  const key = String(input.profileKey || '').trim()
  const name = String(input.name || '').trim()
  if (!key || !name) throw new Error('缺少 profileKey 或医院名称')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,1,?)')
    .run(key, name, input.dept ? String(input.dept).trim() : null, input.contact ? String(input.contact).trim() : null, today)
  return { ok: true, id: Number(info.lastInsertRowid) }
}

export function addRecord(db, input = {}) {
  const kind = String(input.kind || '').trim()
  const key = String(input.profileKey || '').trim()
  const p = input.payload || {}
  if (!key) throw new Error('缺少 profileKey')
  if (!db.prepare('SELECT 1 FROM subjects WHERE profile_key = ?').get(key)) throw new Error('档案不存在：' + key)
  const today = new Date().toISOString().slice(0, 10)

  if (kind === 'lab') {
    const metricKey = String(p.metricKey || '').trim()
    if (!metricKey) throw new Error('缺少指标代码 metricKey')
    const val = p.value !== undefined && p.value !== null && p.value !== '' ? Number(p.value) : null
    const info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, metricKey, p.date || today, p.carePhase || '随访期',
        Number.isFinite(val) ? val : null, p.valueText ?? null, p.unit ?? null,
        p.refLow != null ? Number(p.refLow) : null, p.refHigh != null ? Number(p.refHigh) : null,
        p.method || '手工登记', p.org || '患者自录', p.reportId ?? null, p.private ? 1 : 0, p.note ?? null,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'treatment') {
    const title = String(p.title || '').trim()
    if (!title) throw new Error('营养干预/治疗名称不能为空')
    const info = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, dose_adjust_cnt, cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.courseKind || 'other', title, p.regimenText ?? null, p.startDate || today,
        p.endDate || null, p.doseAdjustCnt ? Number(p.doseAdjustCnt) : null, p.cycleCount ? Number(p.cycleCount) : null,
        p.cumulativeNote ?? null, p.statusText || '进行中', p.org ?? null, p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'intake_energy') {
    const info = db.prepare(`INSERT INTO intake_energy_logs
      (profile_key, logged_on, energy_kcal_kg, protein_g_kg, ons_daily_kcal, anorexia_grade_val, meal_pattern_note, appetite_med_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.energyKcalKg != null && p.energyKcalKg !== '' ? Number(p.energyKcalKg) : null,
        p.proteinGKg != null && p.proteinGKg !== '' ? Number(p.proteinGKg) : null,
        p.onsDailyKcal != null && p.onsDailyKcal !== '' ? Number(p.onsDailyKcal) : null,
        p.anorexiaGradeVal != null && p.anorexiaGradeVal !== '' ? Number(p.anorexiaGradeVal) : null,
        p.mealPatternNote ?? null, p.appetiteMedNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'sarcopenia_muscle') {
    const info = db.prepare(`INSERT INTO sarcopenia_muscle_logs
      (profile_key, logged_on, handgrip_kg, calf_circ_cm, l3_smi_val, sarcopenia_grade_val, kps_score, exercise_rehab_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.handgripKg != null && p.handgripKg !== '' ? Number(p.handgripKg) : null,
        p.calfCircCm != null && p.calfCircCm !== '' ? Number(p.calfCircCm) : null,
        p.l3SmiVal != null && p.l3SmiVal !== '' ? Number(p.l3SmiVal) : null,
        p.sarcopeniaGradeVal != null && p.sarcopeniaGradeVal !== '' ? Number(p.sarcopeniaGradeVal) : null,
        p.kpsScore != null && p.kpsScore !== '' ? Number(p.kpsScore) : null,
        p.exerciseRehabNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'tube_gi_care') {
    const info = db.prepare(`INSERT INTO tube_gi_care_logs
      (profile_key, assessed_on, access_type_text, gi_tolerance_val, formula_rate_note, tube_flush_skin_note, swallow_aspiration_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.assessedOn || today, p.accessTypeText ?? null,
        p.giToleranceVal != null && p.giToleranceVal !== '' ? Number(p.giToleranceVal) : null,
        p.formulaRateNote ?? null, p.tubeFlushSkinNote ?? null, p.swallowAspirationNote ?? null,
        p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'inflammation_metabolic') {
    const info = db.prepare(`INSERT INTO inflammation_metabolic_logs
      (profile_key, logged_on, crp_mgl, albumin_gl, prealbumin_mgl, phosphate_mmol, potassium_mmol, magnesium_mmol, refeeding_guard_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.crpMgl != null && p.crpMgl !== '' ? Number(p.crpMgl) : null,
        p.albuminGl != null && p.albuminGl !== '' ? Number(p.albuminGl) : null,
        p.prealbuminMgl != null && p.prealbuminMgl !== '' ? Number(p.prealbuminMgl) : null,
        p.phosphateMmol != null && p.phosphateMmol !== '' ? Number(p.phosphateMmol) : null,
        p.potassiumMmol != null && p.potassiumMmol !== '' ? Number(p.potassiumMmol) : null,
        p.magnesiumMmol != null && p.magnesiumMmol !== '' ? Number(p.magnesiumMmol) : null,
        p.refeedingGuardNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'visit_prep') {
    const content = String(p.content || '').trim()
    if (!content) throw new Error('复诊问题内容不能为空')
    const info = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,1,?,NULL,?,1)`)
      .run(key, p.itemKind || 'question', content, p.sourceRef ?? null, p.addedOn || today, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'feeling') {
    const body = String(p.body || '').trim()
    if (!body) throw new Error('感受内容不能为空')
    const info = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'feel', p.notedOn || today, p.topic ?? null, body, p.author || '患者', p.private === false ? 0 : 1)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'med') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('营养制剂/药物名称不能为空')
    const info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(key, name, p.schedule ?? null, p.since || today, p.note ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'doc') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('文件名称不能为空')
    const info = db.prepare('INSERT INTO documents (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on) VALUES (?,?,?,?,?,?,?,?)')
      .run(key, name, p.docType || '营养/检查报告原件', p.docDate || today, p.state || '已登记', p.filePath ?? null, p.private ? 1 : 0, today)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'emergency_hospitals') {
    const list = Array.isArray(p.hospitals) ? p.hospitals : (Array.isArray(p) ? p : [])
    const info = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)
      .run(key, 'emergency_hospitals_v2', JSON.stringify(list), p.date || today)
    return { ok: true, kind, id: Number(info.lastInsertRowid), count: list.length }
  }

  if (kind === 'unified_score') {
    const inputs = p.inputs && typeof p.inputs === 'object' ? p.inputs : p
    const info = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)
      .run(key, 'unified_score_inputs_v2', JSON.stringify(inputs), inputs.date || today)
    const labsToSave = Array.isArray(p.labsToSave) ? p.labsToSave : []
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const hasMetric = db.prepare('SELECT unit FROM metric_defs WHERE key = ?')
    let savedLabs = 0
    for (const l of labsToSave) {
      if (!l || !l.metricKey) continue
      const numVal = l.value !== undefined && l.value !== null && l.value !== '' ? Number(l.value) : null
      if (numVal == null || !Number.isFinite(numVal)) continue
      const defRow = hasMetric.get(l.metricKey)
      if (!defRow) continue
      insLab.run(
        key, l.metricKey, l.date || inputs.date || today, l.carePhase || '评分试算联动',
        numVal, null, l.unit ?? defRow.unit ?? null,
        null, null, l.method || '统一评分录入', l.org || '患者自录', null, 0, l.note ?? null,
      )
      savedLabs += 1
    }
    return { ok: true, kind, id: Number(info.lastInsertRowid), savedLabs }
  }

  throw new Error('未知的记录类型：' + kind)
}
