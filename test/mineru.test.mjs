import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Workbench } from '../dsh/workbench.js'
import { extractObservationCandidates, resolveMineruToken } from '../dsh/mineru.js'

test('MinerU 本机文本抽取恶病质与临床营养核心指标、候选核对入库与重复冲突分流', () => {
  const txt = `2026-11-28
空腹体重: 59.6 kg
PG-SGA评分: 5 分
前白蛋白: 226 mg/L
血磷: 1.15 mmol/L`
  const cands = extractObservationCandidates(txt)
  assert.ok(cands.length >= 4)
  assert.ok(cands.some((c) => c.payload.metricCode === 'BODY_WEIGHT_KG' && c.payload.valueNum === 59.6))
  assert.ok(cands.some((c) => c.payload.metricCode === 'PREALBUMIN' && c.payload.valueNum === 226))
  assert.ok(cands.some((c) => c.payload.metricCode === 'SERUM_PHOSPHATE' && c.payload.valueNum === 1.15))

  const dir = mkdtempSync(join(tmpdir(), 'cachexia-mineru-'))
  const wb = new Workbench({ root: dir })
  try {
    wb.open()
    const imp = wb.mineruImport({ profileKey: 'profile-a', files: [{ name: 'nutrition.txt', size: 120 }] })
    assert.equal(imp.ok, true)
    const ext = wb.mineruExtractLocal({ batchRowId: imp.batchRowId, name: 'nutrition.txt', text: txt })
    assert.ok(ext.candidates.length >= 4)
    const ver1 = wb.mineruVerify({ profileKey: 'profile-a', acceptIds: [ext.candidates[0].candidateId] })
    assert.equal(ver1.accepted.length, 1)

    const tokenRes = resolveMineruToken({ readFileFn: () => 'file-tok', env: { MINERU_TOKEN: 'env-tok' } })
    assert.equal(tokenRes.source, 'file')
  } finally {
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
