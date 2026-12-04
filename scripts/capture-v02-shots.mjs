import { mkdtempSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone } from '../dsh/server.js'
import { version, displayVersion, build as buildDate } from '../lib/version.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'docs', 'screenshots')
const EXTRA_DIR = process.env.EXTRA_SHOT_DIR || ''

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean).find(existsSync)

const reqFromNpx = createRequire('/Users/qinxiaoqiang/.npm/_npx/9833c18b2d85bc59/node_modules/playwright/index.js')
const { chromium } = reqFromNpx('playwright')

const tmpData = mkdtempSync(join(tmpdir(), 'cachexia-shots-'))
const wb = new Workbench({ root: tmpData })
wb.open()

const handler = createHandler({
  apiBase: '',
  publicDir: join(ROOT, 'public'),
  services: {
    version,
    displayVersion,
    buildDate,
    capabilities: ['health', 'bootstrap', 'trials', 'records', 'subjects', 'hospitals'],
    bootstrap: () => wb.bootstrap(),
    trialMatch: (kw) => wb.trialMatch(kw),
    addRecord: (body) => wb.addRecord(body),
    listSubjects: () => wb.listSubjects(),
    createSubject: (body) => wb.createSubject(body),
    deleteSubject: (key) => wb.deleteSubject(key),
    saveHospital: (body) => wb.saveHospital(body),
  },
})

const server = await serveStandalone({ port: 0, handler })
const port = server.address().port
const baseUrl = `http://127.0.0.1:${port}/`

mkdirSync(OUT_DIR, { recursive: true })
if (EXTRA_DIR) mkdirSync(EXTRA_DIR, { recursive: true })

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

try {
  const context = await browser.newContext({
    viewport: { width: 1360, height: 1080 },
    deviceScaleFactor: 2,
  })
  const page = await context.newPage()
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.waitForSelector('#btn-er-card')
  await page.waitForTimeout(300)

  // Extra visual audit shots for User Rule #2.3: Dashboard + 3D flip card + One-Chart
  if (EXTRA_DIR) {
    await page.screenshot({ path: join(EXTRA_DIR, 'audit-01-dashboard.png') })
    await page.evaluate(() => {
      window.CACHEXIA_APP.state.page = 'metrics'
      window.CACHEXIA_APP.state.sub.metrics = 'cards'
      window.CACHEXIA_APP.render()
    })
    await page.waitForTimeout(200)
    await page.click('[data-flip="WEIGHT_LOSS_6M_PCT"]')
    await page.waitForTimeout(650)
    await page.screenshot({ path: join(EXTRA_DIR, 'audit-02-flip-cards.png') })

    await page.evaluate(() => {
      window.CACHEXIA_APP.state.page = 'timeline'
      window.CACHEXIA_APP.state.sub.timeline = 'chart'
      window.CACHEXIA_APP.render()
    })
    await page.waitForTimeout(300)
    await page.screenshot({ path: join(EXTRA_DIR, 'audit-03-one-chart.png') })

    await page.evaluate(() => {
      window.CACHEXIA_APP.state.page = 'dashboard'
      window.CACHEXIA_APP.state.sub.dashboard = 'overview'
      window.CACHEXIA_APP.render()
    })
    await page.waitForTimeout(200)
  }

  // 1. v0.2-01-er-card.png: Topbar 🚑 急诊医生接手卡 modal
  await page.click('#btn-er-card')
  await page.waitForTimeout(300)
  const erText = await page.textContent('#dialog-body')
  assert.ok(erText.includes('① 患者与原发肿瘤基线'), '急诊接手卡须包含5框交接项')
  assert.ok(!erText.includes('抹眼泪'), '急诊接手卡严禁泄露私密感受记录')
  await page.screenshot({ path: join(OUT_DIR, 'v0.2-01-er-card.png') })
  console.log('✓ saved docs/screenshots/v0.2-01-er-card.png')

  await page.click('#dialog-close')
  await page.waitForTimeout(200)

  // 2. v0.2-02-modality-cards.png: 4张救治/营养干预路径管理卡 + 点击卡片 + 6维对比表
  await page.click('[data-nav="treatment"]')
  await page.click('[data-sub="modality_cards"]')
  await page.waitForTimeout(200)
  // Click second pathway card (肠内管饲 NG/PEG) to verify card-click spotlight update
  await page.click('[data-pathway="ENTERAL_TUBE_NG_PEG"]')
  await page.waitForTimeout(250)
  const focusTitle = await page.textContent('#pathway-focus-panel')
  assert.ok(focusTitle.includes('肠内管饲 (NG/PEG)'), '点击路径卡应更新详情区')
  await page.screenshot({ path: join(OUT_DIR, 'v0.2-02-modality-cards.png'), fullPage: true })
  console.log('✓ saved docs/screenshots/v0.2-02-modality-cards.png')

  // 3. v0.2-03-emergency-hospitals.png: 跳转到应急医院 + 防送错医院强制打勾门禁校验
  await page.click('#pathway-focus-panel [data-action="jump-hospitals"]')
  await page.waitForTimeout(250)
  // Switch to 'all' filter so multiple pathway groups + verified/unverified gates are visible
  await page.click('[data-action="filter-hosp-group"][data-group="all"]')
  await page.waitForTimeout(250)
  // Test mandatory gate: clicking set-hosp-primary on unverified eh-a-2 must NOT promote it to rank 1
  await page.click('[data-action="set-hosp-primary"][data-hosp-id="eh-a-2"]')
  await page.waitForTimeout(250)
  const toastMsg = await page.textContent('#toast')
  assert.ok(toastMsg.includes('防送错医院救治能力强制打勾门禁'), '未打勾医院设首选应被强制门禁拦截')
  await page.waitForTimeout(2700) // let toast fade cleanly before screenshot
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(150)
  await page.screenshot({ path: join(OUT_DIR, 'v0.2-03-emergency-hospitals.png') })
  console.log('✓ saved docs/screenshots/v0.2-03-emergency-hospitals.png')

  // 4. v0.2-04-unified-scores.png: GBS级统一多评分工作台（手工输入保留焦点 + 待补展示）
  await page.click('[data-nav="care"]')
  await page.click('[data-sub="scores_unified"]')
  await page.waitForTimeout(250)
  // Verify typing preserves focus in input while updating #score-live-area & #score-live-badge, and clearing shows 待补
  const wlInput = page.locator('#unified-score-form input[name="weightLoss6mPct"]')
  await wlInput.focus()
  await wlInput.fill('')
  await page.waitForTimeout(100)
  const activeNameAfterClear = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'))
  assert.equal(activeNameAfterClear, 'weightLoss6mPct', '清空重算时输入框焦点必须保留')
  const missingTxt = await page.textContent('#score-live-area')
  assert.ok(missingTxt.includes('待补'), '缺项必须显示待补而非0分')
  // Leave one field blank (recent2wLoss = '') or restore + show live badge? Let's restore first, then type 8.5 so live calculation & 待补/badge work cleanly, or restore saved values for clean baseline shot 04!
  await page.click('[data-action="reset-unified-score"]')
  await page.waitForTimeout(2800)
  // Clear recent2wLoss on one field? No, wait: let's clear refractoryResponse or keep profile-a's clean values — wait: let's check if showing 1 missing item (`待补`) or full saved values looks better! Actually let's clear `refractoryResponse` to `''` only during assertion, and in Shot 04 show either clean synced state OR 1 `待补` item — let's check `pain-crisis` / `irae`: Shot 04 shows the clean initial `scores_unified` view!
  await page.screenshot({ path: join(OUT_DIR, 'v0.2-04-unified-scores.png'), fullPage: true })
  console.log('✓ saved docs/screenshots/v0.2-04-unified-scores.png')

  // 5. v0.2-05-scores-after-voice.png: 语音口述填入示例 + 保存并评分落库 SQLite
  await page.click('[data-action="score-mode"][data-mode="voice"]')
  await page.waitForTimeout(200)
  await page.click('[data-action="fill-voice-score-demo"]')
  await page.waitForTimeout(200)
  await page.click('[data-action="parse-save-voice-score"]')
  await page.waitForTimeout(400)
  const liveAfterVoice = await page.textContent('#score-live-area')
  assert.ok(liveAfterVoice.includes('19 分'), '口述示例解析后 PG-SGA 应重算为 19 分（≥9 重度参考窗）')
  assert.ok(liveAfterVoice.includes('0.72 mmol/L'), '口述示例解析后应体现血磷 0.72 再喂养低磷预警')
  await page.screenshot({ path: join(OUT_DIR, 'v0.2-05-scores-after-voice.png'), fullPage: true })
  console.log('✓ saved docs/screenshots/v0.2-05-scores-after-voice.png')
} finally {
  await browser.close()
  server.close()
  wb.close()
  rmSync(tmpData, { recursive: true, force: true })
}
