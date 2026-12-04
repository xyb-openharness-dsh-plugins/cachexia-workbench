import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone } from '../dsh/server.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('v0.2.0 急症五步闭环：四大营养路径、应急医院 TOP1-3 与 PG-SGA/NRS-2002/Fearon 统一评分 HTTP 落库', async () => {
  const html = readFileSync(join(ROOT, 'public/index.html'), 'utf8')
  const appJs = readFileSync(join(ROOT, 'public/app.js'), 'utf8')
  assert.match(html, /id="btn-er-card"[^>]*>🚑 急诊医生接手卡</)
  assert.match(appJs, /score-live-area/)
  assert.match(appJs, /score-live-badge/)
  assert.match(appJs, /fill-voice-score-demo/)
  assert.match(appJs, /parse-save-voice-score/)
  assert.match(appJs, /reset-unified-score/)
  assert.match(appJs, /防送错医院救治能力强制打勾门禁/)

  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(readFileSync(join(ROOT, 'public/demo-data.js'), 'utf8'), sandbox)
  const demo = sandbox.window.DEMO_DATA
  assert.equal(demo.CACHEXIA_INTERVENTION_PATHWAYS.length, 4)
  const titles = Array.from(demo.CACHEXIA_INTERVENTION_PATHWAYS, (p) => p.title)
  assert.deepEqual(titles, [
    'ONS 口服营养补充',
    '肠内管饲 (NG/PEG)',
    '肠外营养 TPN',
    '姑息减症与代谢调控',
  ])
  for (const pw of demo.CACHEXIA_INTERVENTION_PATHWAYS) {
    assert.equal(Object.keys(pw.dims).length, 6)
    assert.ok(pw.reminders.length >= 2)
    assert.ok(pw.doctorQuestions.length >= 2)
    assert.ok(pw.linkedGroup)
  }

  const dir = mkdtempSync(join(tmpdir(), 'cachexia-v02-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: '',
    publicDir: join(ROOT, 'public'),
    services: {
      version: '0.2.0',
      displayVersion: 'v0.2.0',
      buildDate: '2026-12-04',
      capabilities: ['health', 'bootstrap', 'records'],
      bootstrap: () => wb.bootstrap(),
      addRecord: (body) => wb.addRecord(body),
    },
  })
  const server = await serveStandalone({ port: 0, handler })
  try {
    const port = server.address().port
    const baseUrl = `http://127.0.0.1:${port}`

    const rHosp = await fetch(`${baseUrl}/api/records`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'emergency_hospitals',
        profileKey: 'profile-a',
        payload: {
          hospitals: [
            { id: 'eh-top1', group: 'iv_tpn_er', rank: 1, name: '急诊肠外营养抢救中心', dept: '急诊内科/PIVAS', doctor: '陈海波 主任', phone: '010-86001199', capabilityVerified: true },
          ],
        },
      }),
    }).then((r) => r.json())
    assert.equal(rHosp.ok, true)
    assert.equal(rHosp.count, 1)

    const rScore = await fetch(`${baseUrl}/api/records`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'unified_score',
        profileKey: 'profile-a',
        payload: {
          inputs: { date: '2026-12-04', weightLoss6mPct: 12.6, bmi: 17.3, pgsgaSymptomPts: 7, phosphateMmol: 0.72 },
          labsToSave: [
            { metricKey: 'WEIGHT_LOSS_6M_PCT', value: 12.6, date: '2026-12-04' },
            { metricKey: 'SERUM_PHOSPHATE', value: 0.72, date: '2026-12-04' },
          ],
        },
      }),
    }).then((r) => r.json())
    assert.equal(rScore.ok, true)
    assert.equal(rScore.savedLabs, 2)

    const boot = await fetch(`${baseUrl}/api/bootstrap`).then((r) => r.json())
    const profA = boot.profiles.find((p) => p.id === 'profile-a')
    assert.equal(profA.emergencyHospitals.length, 1)
    assert.equal(profA.emergencyHospitals[0].name, '急诊肠外营养抢救中心')
    assert.equal(profA.scoreInputs.phosphateMmol, 0.72)
    assert.ok(profA.labs.some((l) => l.metricKey === 'SERUM_PHOSPHATE' && l.value === 0.72))
  } finally {
    server.close()
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
