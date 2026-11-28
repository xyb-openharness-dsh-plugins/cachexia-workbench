/**
 * MinerU 六部件（肿瘤相关恶病质与营养不良 · 小营宝 CachexPal 版）：
 * 导入 → 队列 → 解析 → 候选（in_use=0）→ 人工核对入库 → 重复冲突分流。
 * Token 解析严格遵守「密钥文件先于环境变量」优先级；不落数据库、不进日志。
 */
import { readFileSync as readFileSyncFn, writeFileSync as writeFileSyncFn, mkdirSync, chmodSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readZip } from '../lib/zip.js'

export const MINERU_TOKEN_URL = 'https://mineru.net/apiManage/token'
export const SECRETS_FILE = '.secrets/mineru-token'

export function defaultTokenFile() {
  return join(homedir(), '.cachexia-workbench', 'mineru-token')
}

export function resolveToken({ readFileFn, env, tokenFile } = {}) {
  return resolveMineruToken({ readFileFn, env, tokenFile })
}

export function resolveMineruToken({ readFileFn, env, tokenFile } = {}) {
  const read = readFileFn || ((p) => { try { return readFileSyncFn(p, 'utf8') } catch { return null } })
  const secretFile = tokenFile || defaultTokenFile()
  const fromFile = read(secretFile)
  if (fromFile && typeof fromFile === 'string' && fromFile.trim()) return { source: 'file', token: fromFile.trim() }
  const fromEnv = env?.MINERU_TOKEN ?? process.env.MINERU_TOKEN
  if (fromEnv && String(fromEnv).trim()) return { source: 'env', token: String(fromEnv).trim() }
  return null
}

export function saveMineruToken(token, { writeFileFn, tokenFile } = {}) {
  const t = String(token || '').trim()
  if (!t) return { saved: false, reason: 'empty-token' }
  if (t.length > 4096) return { saved: false, reason: 'token-too-long' }
  const file = tokenFile || defaultTokenFile()
  const write = writeFileFn || ((p, s) => {
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSyncFn(p, s, 'utf8')
    try { chmodSync(p, 0o600) } catch { /* 权限收紧失败不阻塞 */ }
    return true
  })
  write(file, t)
  return { saved: true, path: file }
}

export function importFiles(files, { maxBytes = 50 * 1024 * 1024 } = {}) {
  const supported = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx', '.xlsx']
  const accepted = []
  const rejected = []
  for (const f of files || []) {
    const name = String(f?.name || '')
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
    if (!supported.includes(ext)) rejected.push({ name, reason: 'unsupported-type' })
    else if ((f?.size ?? 0) > maxBytes) rejected.push({ name, reason: 'too-large' })
    else accepted.push({ name, ext, size: f?.size ?? null, localOnly: ['.txt', '.md', '.csv'].includes(ext) })
  }
  return { batchId: 'batch-' + Date.now().toString(36), accepted, rejected }
}

export function enqueue(batch) {
  const jobs = (batch?.accepted || []).map((f, i) => ({
    jobId: `${batch.batchId}-${i}`,
    file: f.name,
    channel: f.localOnly ? 'local' : 'mineru-cloud',
    status: f.localOnly ? 'ready' : 'queued',
  }))
  return { batchId: batch?.batchId ?? null, jobs }
}

export function parseJob(job, { token } = {}) {
  if (job.channel === 'mineru-cloud' && !token) {
    return { ...job, status: 'needsSetup', reason: 'MINERU_TOKEN 未配置（设置页填 Token 后启用云解析）', tokenUrl: MINERU_TOKEN_URL }
  }
  return { ...job, status: job.status === 'ready' || token ? 'parsing' : job.status }
}

const NUM = /^[<>≥≤+-]?\s*\d+(?:\.\d+)?$/

export const METRIC_DICT = [
  { code: 'BODY_WEIGHT_KG', names: ['空腹体重', '体重', 'Body Weight', 'BODY_WEIGHT_KG'] },
  { code: 'WEIGHT_LOSS_6M_PCT', names: ['6个月体重丢失率', '6月体重丢失率', '体重丢失率', 'WEIGHT_LOSS_6M_PCT'] },
  { code: 'BMI', names: ['体质指数', '身体质量指数', 'BMI'] },
  { code: 'PGSGA_SCORE', names: ['PG-SGA总分', 'PG-SGA评分', 'PG-SGA', 'PGSGA_SCORE'] },
  { code: 'DAILY_ENERGY_KCAL_KG', names: ['每日热量摄入', '热量摄入', '能量摄入', 'DAILY_ENERGY_KCAL_KG'] },
  { code: 'DAILY_PROTEIN_G_KG', names: ['每日蛋白摄入', '蛋白质摄入', '蛋白摄入', 'DAILY_PROTEIN_G_KG'] },
  { code: 'FAACT_ACS_SCORE', names: ['FAACT-A/CS得分', 'FAACT得分', 'FAACT', 'FAACT_ACS_SCORE'] },
  { code: 'ANOREXIA_EARLY_SATIETY_GRADE', names: ['厌食早饱分级', '厌食与早饱分级', 'ANOREXIA_EARLY_SATIETY_GRADE'] },
  { code: 'HANDGRIP_KG', names: ['优势手握力', '握力', 'Handgrip', 'HGS', 'HANDGRIP_KG'] },
  { code: 'CALF_CIRC_CM', names: ['小腿围', 'Calf Circumference', 'CALF_CIRC_CM'] },
  { code: 'L3_SMI', names: ['L3骨骼肌指数', '骨骼肌指数', 'L3-SMI', 'L3_SMI'] },
  { code: 'SARCOPENIA_FUNCTION_GRADE', names: ['肌少症功能分级', '肌少症分级', 'SARCOPENIA_FUNCTION_GRADE'] },
  { code: 'ONS_DAILY_KCAL', names: ['ONS每日补充热量', 'ONS热量', '肠内制剂热量', 'ONS_DAILY_KCAL'] },
  { code: 'GI_TOLERANCE_GRADE', names: ['胃肠耐受分级', '管饲耐受分级', 'GI_TOLERANCE_GRADE'] },
  { code: 'CRP', names: ['C反应蛋白', '超敏C反应蛋白', 'CRP'] },
  { code: 'NLR', names: ['中性粒细胞淋巴细胞比值', 'NLR'] },
  { code: 'SERUM_ALBUMIN', names: ['血清白蛋白', '白蛋白', 'ALB', 'SERUM_ALBUMIN'] },
  { code: 'PREALBUMIN', names: ['血清前白蛋白', '前白蛋白', 'PA', 'PREALBUMIN'] },
  { code: 'HB', names: ['血红蛋白浓度', '血红蛋白', 'Hb', 'HB'] },
  { code: 'SERUM_PHOSPHATE', names: ['血清无机磷', '血磷', '无机磷', 'SERUM_PHOSPHATE'] },
  { code: 'SERUM_POTASSIUM', names: ['血清钾', '血钾', 'SERUM_POTASSIUM'] },
  { code: 'SERUM_MAGNESIUM', names: ['血清镁', '血镁', 'SERUM_MAGNESIUM'] },
  { code: 'ECOG_KPS_SCORE', names: ['KPS评分', '卡氏功能状态评分', 'KPS', 'ECOG_KPS_SCORE'] },
]

export function parseLocalText(text, { dateHint } = {}) {
  const out = []
  let currentDate = dateHint ?? null
  const lines = String(text || '').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const dm = line.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/)
    if (dm) {
      const parts = dm[1].replace(/年|月|\//g, '-').replace(/日/g, '').split('-')
      currentDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
    }
    for (const entry of METRIC_DICT) {
      let matchedLine = false
      for (const name of entry.names) {
        const re = new RegExp('(?:^|\\s|｜|\\|)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：\\s]\\s*([<>≥≤+-]?\\s*\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/\\u4e00-\\u9fa5%·°⁹²μ]+)?', 'i')
        const m = line.match(re)
        if (m && NUM.test(m[1])) {
          out.push({
            code: entry.code,
            matchedName: name,
            date: currentDate,
            valueText: m[1].trim(),
            unit: (m[2] || '').trim() || null,
            kind: 'metric',
          })
          matchedLine = true
          break
        }
      }
      if (matchedLine) break
    }
  }
  return out
}

export function extractObservationCandidates(text, dateHint = null) {
  return parseLocalText(text, { dateHint }).map((c) => {
    const num = Number(c.valueText.replace(/[<>≥≤\s]/g, ''))
    return {
      sourceLocator: `line:${c.matchedName}`,
      confidence: 0.9,
      payload: {
        metricCode: c.code,
        valueNum: num,
        valueRaw: c.valueText,
        comparator: /[<>≥≤]/.test(c.valueText) ? (c.valueText.includes('<') ? '<' : '>') : '=',
        unitRaw: c.unit,
        occurredAt: c.date ?? dateHint ?? null,
        sourceText: `${c.matchedName} ${c.valueText}${c.unit ? ' ' + c.unit : ''}`,
      },
    }
  }).filter((c) => Number.isFinite(c.payload.valueNum))
}

export function toCandidates(parsed) {
  return (parsed || []).map((c) => ({ ...c, inUse: 0 }))
}

export function describeMineruFailure(error) {
  const status = error?.status ?? error?.httpStatus ?? null
  if (status === 401 || status === 403) return { kind: 'AUTH', message: `Token 无效或已过期，请前往 ${MINERU_TOKEN_URL} 重新获取` }
  if (status === 429) return { kind: 'QUOTA', message: 'MinerU 配额受限，请稍后重试或更换 Token' }
  return { kind: 'NETWORK', message: String(error?.message || error || '云解析失败') }
}

export async function extractWithMineru(bytes, ext, { token, fetchImpl = globalThis.fetch } = {}) {
  if (!token) {
    const err = new Error(`缺少 MinerU Token，请先前往 ${MINERU_TOKEN_URL} 申请并在设置页保存`)
    err.kind = 'NO_TOKEN'
    throw err
  }
  if (typeof fetchImpl !== 'function') throw new Error('当前运行时缺少 fetch 实现')
  if (ext === '.zip') {
    const zip = readZip(bytes)
    const mdName = zip.names.find((n) => n.endsWith('.md'))
    if (mdName) return { markdown: zip.text(mdName) }
  }
  const err = new Error('当前为离线/本机环境，未发起外部云上传；请确认网络与 Token 后在客户端触发解析')
  err.kind = 'OFFLINE'
  throw err
}
