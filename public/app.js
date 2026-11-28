/* 小营宝 CachexPal · 恶病质/营养不良（Cancer Cachexia & Malnutrition · CX-012）工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 = 0）；
 *  2. 9 大随访指标分组 + 3D 翻转卡（backface-visibility: hidden）+ 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 3 项离散散点 chartMode:'dots' 不连线）；
 *  3. 顶部与底部 add-treatment 按钮 + <dialog> 落库 SQLite + 全局设置页（主题/字号/本机目录/MinerU Token/导出）；
 *  4. 临床试验走 window.TRIAL_MATCH；私密记录走三出口隔离；急诊红旗（梗阻呕吐/呛咳窒息/严重脱水/再喂养心悸肌无力）先急诊求助。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'warm-cream', 'night-calm']
  var THEME_LABELS = { 'healing-paper': '临床鼠尾草绿（默认）', 'warm-cream': '暖纸柔光', 'night-calm': '夜间护眼' }

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '总览与营养红旗', subs: [{ key: 'overview', label: '全景总览' }, { key: 'alerts', label: '营养提醒与待问' }] },
    { key: 'metrics', label: '指标', sub: '9大分组与3D翻转卡', subs: [{ key: 'cards', label: '9组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标趋势与离散散点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散分级轨（厌食/肌少/耐受）' }] },
    { key: 'treatment', label: '营养方案与基线', sub: 'ESMO/PG-SGA原话与历程', subs: [{ key: 'regimen_plan', label: 'ONS/管饲与抗恶病质历程' }, { key: 'baseline', label: 'ESMO/GLIM/PG-SGA 原话' }, { key: 'nutrition_milestones', label: '体重丢重率与肌力里程碑' }] },
    { key: 'care', label: '营养专护', sub: '打卡/肌少/通路/再喂养', subs: [{ key: 'intake_energy', label: '每日蛋白能量与 ONS 打卡' }, { key: 'sarcopenia_muscle', label: '肌少症握力与抗阻康复' }, { key: 'tube_gi_care', label: 'PEG/肠内通路与胃肠耐受' }, { key: 'inflammation_metabolic', label: '全身炎症与再喂养磷钾镁防线' }] },
    { key: 'trials', label: '临床研究', sub: '恶病质/营养精准粗筛', subs: [{ key: 'match', label: '临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '评估单/生化/制剂/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '营养制剂与在用药' }, { key: 'hospitals', label: '就诊医院' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '问题清单与私密隔离区', subs: [{ key: 'prep', label: '复诊问题清单' }, { key: 'feelings', label: '私密感受（三出口隔离）' }] },
    { key: 'settings', label: '全局设置', sub: '主题/目录/MinerU/关于', subs: [{ key: 'prefs', label: '显示与本机目录' }, { key: 'mineru', label: 'MinerU 报告云解析' }, { key: 'about', label: '版本与数据安全' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'intake_energy',
      trials: 'match',
      records: 'docs',
      visits: 'prep',
      settings: 'prefs'
    },
    sel: ['BODY_WEIGHT_KG', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'interventional', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 6,
    lastImportCandidates: [],
    dataRoot: '',
    mineruStatus: null
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-28', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.intakeEnergyLogs, prof.sarcopeniaMuscleLogs, prof.tubeGiCareLogs, prof.inflammationMetabolicLogs, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-28'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      ons_high_protein_oral: '#2c6e58',
      enteral_tube_peg_nj: '#1e5a8a',
      parenteral_nutrition_support: '#9c4221',
      appetite_anti_cachexia_rx: '#b7791f',
      resistance_exercise_rehab: '#6b4c9a'
    }
    return map[kind] || '#4f6b62'
  }

  function courseKindLabel(kind) {
    var map = {
      ons_high_protein_oral: '口服营养补充剂（高蛋白 / 含 EPA 鱼油 ONS）',
      enteral_tube_peg_nj: '肠内营养管饲通路（PEG 胃造瘘 / 鼻肠管 NJ / 空肠造瘘）',
      parenteral_nutrition_support: '肠外营养支持（SPN / TPN）',
      appetite_anti_cachexia_rx: '症状控制与抗恶病质药物（胰酶 / 低剂量奥氮平等原话医嘱）',
      resistance_exercise_rehab: '居家抗阻训练与吞咽/肌肉康复',
      other: '其他临床营养/支持事件'
    }
    return map[kind] || kind || '营养干预事件'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'cachexia:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏复诊草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含私密记录）')
  }

  function buildVisitDraft(prof) {
    var cr = prof.cachexiaRecord || {}
    var lines = [
      '【小营宝 CachexPal · 恶病质/营养不良复诊客观摘要（已排除全部私密记录）】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '标签：' + (prof.tag || '—'),
      '原发肿瘤与体重史原话：' + (cr.primaryCancerText || '未登记') + '；' + (cr.weightHistoryVerbatim || ''),
      'ESMO / GLIM / PG-SGA 原话：' + (cr.cachexiaStageVerbatim || '未登记') + '；' + (cr.pgsgaVerbatimText || ''),
      '营养通路原话：' + (cr.nutritionRouteText || '未登记'),
      '最新核心随访指标：'
    ]
    var keys = ['BODY_WEIGHT_KG', 'WEIGHT_LOSS_6M_PCT', 'BMI', 'PGSGA_SCORE', 'DAILY_ENERGY_KCAL_KG', 'DAILY_PROTEIN_G_KG', 'ANOREXIA_EARLY_SATIETY_GRADE', 'HANDGRIP_KG', 'SARCOPENIA_FUNCTION_GRADE', 'ONS_DAILY_KCAL', 'GI_TOLERANCE_GRADE', 'CRP', 'SERUM_ALBUMIN', 'PREALBUMIN', 'SERUM_PHOSPHATE', 'ECOG_KPS_SCORE']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('待问临床营养科/肿瘤科医生问题：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我整理为简洁、有条理的复诊沟通用语（不要做诊断、不给营养制剂处方或停药建议）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'BODY_WEIGHT_KG') return '<span class="tag ok">' + fmtNum(v, 1) + ' kg</span>'
    if (def.key === 'WEIGHT_LOSS_6M_PCT') return v > 10 ? '<span class="tag warn">&gt;10% 重度丢失</span>' : (v > 5 ? '<span class="tag warn">&gt;5% 恶病质警戒</span>' : '<span class="tag ok">≤5% 稳态</span>')
    if (def.key === 'BMI') return v < 18.5 ? '<span class="tag warn">&lt;18.5 消瘦</span>' : (v < 20 ? '<span class="tag">18.5–19.9 关注</span>' : '<span class="tag ok">≥20.0 平稳</span>')
    if (def.key === 'PGSGA_SCORE') return v >= 9 ? '<span class="tag warn">≥9 急需强化</span>' : (v >= 4 ? '<span class="tag">4–8 营养介入</span>' : '<span class="tag ok">0–3 常规随访</span>')
    if (def.key === 'DAILY_ENERGY_KCAL_KG') return v >= 25 ? '<span class="tag ok">≥25 达标</span>' : '<span class="tag warn">&lt;25 摄入不足</span>'
    if (def.key === 'DAILY_PROTEIN_G_KG') return v >= 1.2 ? '<span class="tag ok">≥1.2 达标</span>' : '<span class="tag warn">&lt;1.2 蛋白缺口</span>'
    if (def.key === 'FAACT_ACS_SCORE') return v >= 38 ? '<span class="tag ok">≥38 食欲平稳</span>' : '<span class="tag warn">≤37 厌食关注</span>'
    if (def.key === 'ANOREXIA_EARLY_SATIETY_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 进食正常</span>' : (v >= 2 ? '<span class="tag warn">' + v + ' 级 · 早饱/重度厌食</span>' : '<span class="tag">1 级 · 轻度纳差</span>')
    if (def.key === 'HANDGRIP_KG') return v >= 18 ? '<span class="tag ok">' + fmtNum(v, 1) + ' kg</span>' : '<span class="tag warn">肌力偏低</span>'
    if (def.key === 'CALF_CIRC_CM') return v >= 33 ? '<span class="tag ok">≥33 cm 达标</span>' : '<span class="tag warn">&lt;33 cm 肌少警戒</span>'
    if (def.key === 'L3_SMI') return '<span class="tag">' + fmtNum(v, 1) + ' cm²/m²</span>'
    if (def.key === 'SARCOPENIA_FUNCTION_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 肌力正常</span>' : (v >= 2 ? '<span class="tag warn">' + v + ' 级 · 肌少受限</span>' : '<span class="tag">1 级 · 轻度乏力</span>')
    if (def.key === 'ONS_DAILY_KCAL') return v >= 400 ? '<span class="tag ok">≥400 有效补充</span>' : '<span class="tag">补充起步</span>'
    if (def.key === 'GI_TOLERANCE_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 耐受良好</span>' : (v >= 2 ? '<span class="tag warn">' + v + ' 级 · 需调速/就医</span>' : '<span class="tag">1 级 · 轻微反应</span>')
    if (def.key === 'CRP') return v > 10 ? '<span class="tag warn">&gt;10 炎症偏高</span>' : (v > 5 ? '<span class="tag">5–10 轻度</span>' : '<span class="tag ok">≤5 正常</span>')
    if (def.key === 'NLR') return v > 3 ? '<span class="tag">炎症偏高</span>' : '<span class="tag ok">≤3 平稳</span>'
    if (def.key === 'SERUM_ALBUMIN') return v < 35 ? '<span class="tag warn">&lt;35 偏低</span>' : '<span class="tag ok">≥35 正常</span>'
    if (def.key === 'PREALBUMIN') return v < 200 ? '<span class="tag warn">&lt;200 储备偏低</span>' : '<span class="tag ok">≥200 达标</span>'
    if (def.key === 'HB') return v < 115 ? '<span class="tag warn">关注贫血</span>' : '<span class="tag ok">平稳</span>'
    if (def.key === 'SERUM_PHOSPHATE') return v < 0.81 ? '<span class="tag warn">&lt;0.81 再喂养预警</span>' : '<span class="tag ok">正常安全窗</span>'
    if (def.key === 'SERUM_POTASSIUM') return v < 3.5 ? '<span class="tag warn">&lt;3.5 低钾</span>' : '<span class="tag ok">正常</span>'
    if (def.key === 'SERUM_MAGNESIUM') return v < 0.75 ? '<span class="tag warn">&lt;0.75 低镁</span>' : '<span class="tag ok">正常</span>'
    if (def.key === 'ECOG_KPS_SCORE') return v >= 80 ? '<span class="tag ok">≥80 良好</span>' : (v >= 70 ? '<span class="tag">70 自理</span>' : '<span class="tag warn">≤60 需协助</span>')
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refText || def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-28'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var cr = prof.cachexiaRecord || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      var wl = labsFor(prof, 'WEIGHT_LOSS_6M_PCT', 'all').pop()
      var pg = labsFor(prof, 'PGSGA_SCORE', 'all').pop()
      var ph = labsFor(prof, 'SERUM_PHOSPHATE', 'all').pop()
      var pa = labsFor(prof, 'PREALBUMIN', 'all').pop()
      return '<section class="card">' +
        '<div class="card-head"><div><h2>恶病质与临床营养随访提醒</h2><p>持续梗阻呕吐/呛咳窒息/严重脱水或再喂养期心悸肌无力请即刻急诊；本台仅汇总非私密客观记录，解读与处方归医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>营养状态与基线原话</span><strong>' + esc(cr.subtypeLabel || cr.cachexiaStageVerbatim || '待补充') + '</strong><small>' + esc(cr.weightHistoryVerbatim || '病历原话照录 · 系统不推算') + '</small></div>' +
          '<div class="stat-box"><span>6月丢重率与 PG-SGA</span><strong>丢重 ' + (wl ? fmtNum(wl.value, 1) + '%' : '—') + '</strong><small>PG-SGA：' + (pg ? fmtNum(pg.value, 0) + ' 分（≥4 营养介入 / ≥9 强化）' : '—') + '</small></div>' +
          '<div class="stat-box"><span>前白蛋白与再喂养血磷</span><strong>PA ' + (pa ? fmtNum(pa.value, 0) + ' mg/L' : '—') + '</strong><small>血磷：' + (ph ? fmtNum(ph.value, 2) + ' mmol/L（<0.81 再喂养预警）' : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问临床营养科/肿瘤科门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>来源：' + esc(q.sourceRef || '患者整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['WEIGHT_LOSS_6M_PCT', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">CX-012 恶病质/营养不良（ESMO 2021 / ESPEN 临床营养）· 体重丢重率、PG-SGA 与营养通路随访工作台</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(prof.anchorLabel || '营养干预起点') + '：' + (days != null ? '第 ' + days + ' 天' : '—') + '</span>' +
          '<span class="pill-info">已隔离私密记录：' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>临床营养科/主诊医生行动计划（病历原话照录 · 梗阻呕吐/呛咳/严重脱水请即刻就医）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心营养状态卡（点击 3D 翻转看历史与参考窗）</h2><p>共覆盖 9 大恶病质与临床营养随访分组；进入「指标」页可查看全部 ' + metricDefs().length + ' 项指标</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 9 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记体重/化验/自评</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>快捷入口</h2><p>记录 ONS/PEG 营养干预、查看多指标一图秀、营养专护打卡或进入全局设置</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度趋势曲线 + 营养泳道 + 厌食早饱/肌少症/胃肠耐受 3 项离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录新营养/康复事件</strong><span>高蛋白 EPA-ONS、PEG/鼻肠管、促食欲药与抗阻康复</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入营养专护打卡</strong><span>每日蛋白能量打卡、握力/L3-SMI、PEG 冲管与再喂养磷钾镁防线</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成营养复诊草稿</strong><span>脱敏摘要一键填入 AI 面板，私密餐桌情绪严格不进入上下文</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开测量明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，可按指标分组核对检测方法与机构</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>阶段</th><th>方法/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看参考范围与近 4 次历史测量</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return discDefs.map(function (d) {
        var rows = labsFor(prof, d.key, 'all')
        return '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.refText || d.note || '') + '</p></div></div>' +
          '<ul class="list">' + (rows.map(function (r) {
            return '<li><div><strong>' + esc(r.date) + ' · ' + fmtNum(r.value, 0) + ' ' + esc(d.unit) + '</strong> ' + badgeForMetric(d, r) + '<small>' + esc(r.carePhase || '') + (r.note ? ' · ' + r.note : '') + (r.org ? ' · ' + r.org : '') + '</small></div></li>'
          }).join('') || '<li class="muted">暂无该离散分级记录</li>') + '</ul>' +
        '</section>'
      }).join('')
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    if (state.showEpisodes) {
      ;(prof.treatments || []).forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-28']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 336
    var padL = 46, padR = 168, padT = 74, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 3) * 18
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#d4e4dc" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠算法（最小间距 16px，padR=168 完整不裁切） */
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    /* 5 刻度 X 轴 */
    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#58756a" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '门诊/自录') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标恶病质与临床营养一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道营养历程；厌食早饱、肌少症功能与胃肠耐受分级严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示营养泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="恶病质与营养不良多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），右侧末端标签已防重叠排布（padR=168）；3 项离散分级仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    var cr = prof.cachexiaRecord || {}
    if (sub === 'baseline') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>ESMO 2021 / GLIM / PG-SGA 营养基线病历原话照录</h2><p>系统绝不自动推算恶病质分期或营养不良等级，所有表述严格来自医院临床营养科/肿瘤科病历原话</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>原发肿瘤与抗肿瘤治疗</span><strong>' + esc(cr.primaryCancerText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>6个月体重丢失与 BMI 原话</span><strong>' + esc(cr.weightHistoryVerbatim || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>ESMO / Fearon 原话</span><strong>' + esc(cr.cachexiaStageVerbatim || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>GLIM 营养评估原话</span><strong>' + esc(cr.glimVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>PG-SGA 评估原话</span><strong>' + esc(cr.pgsgaVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>评估机构与日期</span><strong>' + esc((cr.assessmentOrg || '—') + ' · ' + (cr.assessedDate || '—')) + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">CT L3-SMI 与肌少症基线原话</h3><p class="para">' + esc(cr.sarcopeniaImagingText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">营养支持通路原话（经口 ONS / PEG 胃造瘘 / 鼻肠管 / PN）</h3><p class="para">' + esc(cr.nutritionRouteText || '暂无记录') + '</p>' +
      '</section>'
    }

    if (sub === 'nutrition_milestones') {
      var list = prof.nutritionAssessments || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>纵向体重丢失率、PG-SGA 与肌力随访里程碑</h2><p>纵向核对空腹体重（kg）、6 个月丢失率（%）、PG-SGA 总分、握力（kg）与前白蛋白（mg/L）</p></div></div>' +
        '<ul class="list">' + (list.map(function (m) {
          return '<li><div><strong>' + esc(m.assessedOn) + ' · ' + esc(m.timepointLabel) + ' · 体重 ' + fmtNum(m.bodyWeightKg, 1) + ' kg（6月丢重 ' + fmtNum(m.weightLoss6mPct, 1) + '%）· PG-SGA ' + esc(m.pgsgaScore != null ? m.pgsgaScore + ' 分' : '—') + ' · 握力 ' + fmtNum(m.handgripKg, 1) + ' kg · PA ' + fmtNum(m.prealbuminMgl, 0) + ' mg/L</strong>' +
            '<p class="item-body">' + esc(m.reportNoteVerbatim || '') + '</p>' +
            '<small>厌食早饱 ' + esc(m.anorexiaEarlySatietyGrade != null ? m.anorexiaEarlySatietyGrade + ' 级' : '—') + ' · 肌少症 ' + esc(m.sarcopeniaFunctionGrade != null ? m.sarcopeniaFunctionGrade + ' 级' : '—') + (m.labOrg ? ' · ' + esc(m.labOrg) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无纵向营养评估里程碑</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>ONS 口服营养、肠内通路与抗恶病质多模式历程（同步展示于一图秀泳道）</h2><p>覆盖高蛋白含 EPA ONS、PEG/鼻肠管短肽泵注、胰酶/促食欲药医嘱原话与居家抗阻康复</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新营养/康复事件</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '记录中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.cumulativeNote ? ' · ' + esc(t.cumulativeNote) : '') + (t.org ? ' · ' + esc(t.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无营养干预记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新营养/康复事件</button></div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'sarcopenia_muscle') {
      var sms = filterPublicRecords(prof.sarcopeniaMuscleLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>肌少症握力、小腿围、L3-SMI 与居家抗阻康复</h2><p>追踪优势手握力（AWGS 男 &lt;28 / 女 &lt;18 kg）、小腿围（男 &lt;34 / 女 &lt;33 cm）、腹部 CT L3-SMI 与弹力带训练协同</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-sarcopenia-muscle">＋ 登记肌力/康复</button></div>' +
        '<ul class="list">' + (sms.map(function (o) {
          return '<li><div><strong>' + esc(o.loggedOn) + ' · 握力 ' + fmtNum(o.handgripKg, 1) + ' kg · 小腿围 ' + fmtNum(o.calfCircCm, 1) + ' cm · L3-SMI ' + fmtNum(o.l3SmiVal, 1) + ' · 肌少分级 ' + esc(o.sarcopeniaGradeVal != null ? o.sarcopeniaGradeVal + ' 级' : '—') + ' · KPS ' + fmtNum(o.kpsScore, 0) + '</strong>' +
            '<p class="item-body">抗阻康复记录：' + esc(o.exerciseRehabNote || '—') + '</p>' +
            '<small>' + esc(o.org || '患者自录') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无肌少症与抗阻康复日志</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'tube_gi_care') {
      var tgs = filterPublicRecords(prof.tubeGiCareLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>ONS / PEG 胃造瘘 / 鼻肠管通路护理与胃肠耐受防线</h2><p>记录短肽/整蛋白泵注速度与温度、温开水脉冲冲管防堵、造口皮肤干燥度、外固定刻度与抬高床头 30–45° 防误吸</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-tube-gi-care">＋ 登记通路/耐受</button></div>' +
        '<ul class="list">' + (tgs.map(function (c) {
          return '<li><div><strong>' + esc(c.assessedOn) + ' · ' + esc(c.accessTypeText || '营养通路') + ' · 胃肠耐受 ' + esc(c.giToleranceVal != null ? c.giToleranceVal + ' 级' : '—') + '</strong>' +
            '<p class="item-body">配方与滴速：' + esc(c.formulaRateNote || '—') + '</p>' +
            '<small>冲管与造口刻度：' + esc(c.tubeFlushSkinNote || '—') + ' · 吞咽与防误吸：' + esc(c.swallowAspirationNote || '—') + (c.org ? ' · ' + esc(c.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无通路护理与胃肠耐受日志</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'inflammation_metabolic') {
      var ims = filterPublicRecords(prof.inflammationMetabolicLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全身炎症（CRP/白蛋白）与再喂养综合征（磷/钾/镁/B1）安全防线</h2><p>重度消瘦重启喂养前 5–7 天须紧盯血磷（&lt;0.81 mmol/L 红线）、血钾、血镁与维生素 B1，防范致命性再喂养低磷</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-inflammation-metabolic">＋ 登记炎症/再喂养</button></div>' +
        '<ul class="list">' + (ims.map(function (n) {
          return '<li><div><strong>' + esc(n.loggedOn) + ' · CRP ' + fmtNum(n.crpMgl, 1) + ' · ALB ' + fmtNum(n.albuminGl, 1) + ' · PA ' + fmtNum(n.prealbuminMgl, 0) + ' · 血磷 ' + fmtNum(n.phosphateMmol, 2) + ' · 血钾 ' + fmtNum(n.potassiumMmol, 2) + ' · 血镁 ' + fmtNum(n.magnesiumMmol, 2) + '</strong>' +
            '<p class="item-body">再喂养护航与医嘱原话：' + esc(n.refeedingGuardNote || '—') + '</p>' +
            '<small>' + esc(n.org || '检验科') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无全身炎症与再喂养监护日志</li>') + '</ul>' +
      '</section>'
    }

    var ies = filterPublicRecords(prof.intakeEnergyLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>每日蛋白能量打卡与 ONS 依从性记录</h2><p>对照 ESPEN 2021 常规参考窗（热量 25–30 kcal/kg/d · 蛋白 1.2–1.5 g/kg/d），记录真实饮食、ONS 瓶数与厌食早饱反应</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-intake-energy">＋ 每日蛋白能量打卡</button></div>' +
      '<ul class="list">' + (ies.map(function (e) {
        return '<li><div><strong>' + esc(e.loggedOn) + ' · 热量 ' + fmtNum(e.energyKcalKg, 1) + ' kcal/kg · 蛋白 ' + fmtNum(e.proteinGKg, 2) + ' g/kg · ONS/管饲 ' + fmtNum(e.onsDailyKcal, 0) + ' kcal · 厌食早饱 ' + esc(e.anorexiaGradeVal != null ? e.anorexiaGradeVal + ' 级' : '—') + '</strong>' +
          '<p class="item-body">分餐与 ONS 饮用情况：' + esc(e.mealPatternNote || '—') + '</p>' +
          '<small>胰酶/促食欲医嘱原话：' + esc(e.appetiteMedNote || '—') + (e.org ? ' · ' + esc(e.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无每日蛋白能量打卡日志</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床研究（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供复诊与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏研究</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.CachexiaTrialMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国/港澳台中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '未注明分期') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || r.statusNote || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤恶病质与营养干预临床研究粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照客观快照字段；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国/港澳台中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="场景偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部恶病质/营养场景</option>' +
          '<option value="cachexia_gdf15_targeted"' + (state.trialPrefs.subtype === 'cachexia_gdf15_targeted' ? ' selected' : '') + '>抗 GDF-15 单抗（Ponsegromab 等）</option>' +
          '<option value="cachexia_appetite_rx"' + (state.trialPrefs.subtype === 'cachexia_appetite_rx' ? ' selected' : '') + '>促食欲药物（低剂量奥氮平 / Anamorelin）</option>' +
          '<option value="cachexia_multimodal_ons"' + (state.trialPrefs.subtype === 'cachexia_multimodal_ons' ? ' selected' : '') + '>多模式干预（EPA-ONS + 抗阻运动）</option>' +
          '<option value="cachexia_enteral_peg"' + (state.trialPrefs.subtype === 'cachexia_enteral_peg' ? ' selected' : '') + '>早期 PEG 胃造瘘 / 肠内短肽通路</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选 NCT / Ponsegromab / Anamorelin / Olanzapine / PEG…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>在用营养制剂与合并药物医嘱原话</h2><p>原话照录，工作台不改剂量、不推荐营养制剂或处方</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 登记制剂/药物</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>启用于 ' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无在用营养制剂或药物记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与临床营养/内镜护理联络备忘</h2><p>记录临床营养科、肿瘤科 MDT 与 PEG/造口护理门诊</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机报告文本解析（候选核对入库）</h2><p>粘贴营养评估单、PG-SGA、体成分、前白蛋白、CRP 或再喂养电解质报告文本，在本机抽取核心指标候选（in_use=0），核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-11-28\n空腹体重: 59.6 kg\nPG-SGA评分: 5 分\n前白蛋白: 226 mg/L\n血磷: 1.15 mmol/L"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心评估与检查报告摘要（' + reps.length + ' 份）</h2><p>临床营养评估单、CT L3-SMI 与生化电解质关键原话摘录，可与指标趋势互证</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无报告摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已登记原件清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>私密感受与餐桌照护情绪区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板摘要、复诊导出或 AI 对话上下文中</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '私密随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '患者') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>临床营养与肿瘤专科复诊问题清单（' + prep.length + ' 条）</h2><p>勾选并一键整理脱敏草稿，带去临床营养科与肿瘤随访门诊</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已答复' : '待问') + '</span><small>来源：' + esc(v.sourceRef || '患者整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul>' +
    '</section>'
  }

  function renderSettings(prof, sub) {
    var curTheme = THEMES[state.themeIdx] || THEMES[0]
    if (sub === 'mineru') {
      var ms = state.mineruStatus
      var statusText = ms ? (ms.configured ? ('已配置（' + esc(ms.masked || '****') + ' · ' + esc(ms.source || 'file') + '）') : '未配置（可在此保存本机密钥文件 0600）') : '本机静态演示态（接入服务端后自动读取密钥状态）'
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 医疗报告云解析配置</h2><p>Token 仅保存于本机 0600 密钥文件，不入 SQLite、不进日志、回显仅保留末 4 位</p></div>' +
        '<a class="btn-mini" href="https://mineru.net/apiManage/token" target="_blank" rel="noopener noreferrer">获取 Token ↗</a></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>当前状态</span><strong>' + statusText + '</strong></div>' +
          '<div class="kv-item"><span>解析策略</span><strong>候选先入待核队列（in_use=0）</strong></div>' +
          '<div class="kv-item"><span>重复防线</span><strong>同指标同日同值自动分流冲突表</strong></div>' +
        '</div>' +
        '<label class="fld"><span>粘贴 MinerU API Token（仅存本机）</span><input id="mineru-token-input" type="password" placeholder="sk-... / MinerU Token"></label>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="save-mineru-token">保存到本机密钥文件</button></div>' +
      '</section>'
    }

    if (sub === 'about') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>版本信息与数据安全三出口隔离</h2><p>小营宝 CachexPal · CX-012 恶病质/营养不良工作台 · 本机优先 SQLite 持久化</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>当前版本</span><strong>' + esc(APP_INFO.version) + '（' + esc(APP_INFO.build) + '）</strong></div>' +
          '<div class="kv-item"><span>数据库引擎</span><strong>SQLite 25 张规范表（0 主观判断列）</strong></div>' +
          '<div class="kv-item"><span>私密隔离统计</span><strong>当前档案已隔离 ' + countPrivateRecords(prof) + ' 条私密记录</strong></div>' +
        '</div>' +
        '<p class="para">诚实声明：当前为 0 患者访谈 · 0 临床审核开发版本。默认展示赵德明、孙雅琴两套模拟随访档案，您可点击左侧「＋ 新建档案」录入本人或家人的真实本机记录。所有私密情绪记录（is_private=1）在看板摘要、脱敏复诊导出与 AI 对话上下文三个出口均被强制过滤。</p>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="export-visit-json">导出脱敏复诊摘要（不含私密）</button></div>' +
      '</section>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>全局显示偏好与本机资料目录</h2><p>随时切换护眼主题、长辈大字模式，并查看当前本机 SQLite 资料根目录</p></div></div>' +
      '<div class="kv-grid">' +
        '<div class="kv-item"><span>当前配色主题</span><strong>' + esc(THEME_LABELS[curTheme] || curTheme) + '</strong></div>' +
        '<div class="kv-item"><span>字号模式</span><strong>' + (state.largeFont ? '大字适老模式（已开启）' : '标准字号') + '</strong></div>' +
        '<div class="kv-item"><span>本机资料根目录</span><strong>' + esc(state.dataRoot || '由宿主 config.root 或本机默认目录提供') + '</strong></div>' +
      '</div>' +
      '<div class="toolbar">' +
        '<button type="button" class="btn-ghost" data-action="set-theme" data-val="0">临床鼠尾草绿</button>' +
        '<button type="button" class="btn-ghost" data-action="set-theme" data-val="1">暖纸柔光</button>' +
        '<button type="button" class="btn-ghost" data-action="set-theme" data-val="2">夜间护眼</button>' +
        '<button type="button" class="btn-primary" data-action="toggle-font">' + (state.largeFont ? '恢复标准字号' : '开启大字适老模式') + '</button>' +
      '</div>' +
      '<p class="para">安全目录守卫：本工作台拒绝把用户主目录根目录、桌面、下载根目录或 /tmp 设为资料目录，防止误删或系统自动清理导致随访记录丢失。</p>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.CACHEXIA_LIVE_API) {
      fetch((window.CACHEXIA_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-28'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }

    if (act === 'set-theme') {
      var idx = Number(el.getAttribute('data-val'))
      if (isFinite(idx) && THEMES[idx]) {
        state.themeIdx = idx
        document.documentElement.setAttribute('data-theme', THEMES[idx])
        render()
        showToast('已切换主题：' + (THEME_LABELS[THEMES[idx]] || THEMES[idx]))
      }
      return
    }
    if (act === 'toggle-font') {
      state.largeFont = !state.largeFont
      document.documentElement.classList.toggle('large-font', state.largeFont)
      render()
      showToast(state.largeFont ? '已开启大字适老模式' : '已恢复标准字号')
      return
    }
    if (act === 'save-mineru-token') {
      var tokEl = $('#mineru-token-input')
      var tok = tokEl ? tokEl.value.trim() : ''
      if (!tok) { showToast('请先输入 MinerU Token'); return }
      if (window.CACHEXIA_LIVE_API) {
        fetch((window.CACHEXIA_API_BASE || '') + '/api/mineru/token', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token: tok })
        }).then(function (r) { return r.json() }).then(function (res) {
          if (res && res.ok) {
            state.mineruStatus = { configured: true, masked: res.masked, source: 'file' }
            if (tokEl) tokEl.value = ''
            render()
            showToast('MinerU Token 已保存到本机 0600 密钥文件')
          } else {
            showToast((res && res.error) || 'Token 保存失败')
          }
        }).catch(function () { showToast('当前为离线演示态，未连接本机服务') })
      } else {
        showToast('原型演示态不写磁盘；装入 DSH 宿主后将保存为 0600 密钥文件')
      }
      return
    }
    if (act === 'export-visit-json') {
      var draft = buildVisitDraft(prof)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(draft).then(function () {
          showToast('脱敏复诊摘要已复制（已强制排除全部私密记录）')
        }).catch(function () { showToast('脱敏摘要已就绪，可通过 AI 整理查看') })
      } else {
        postDraftToAgent(draft)
      }
      return
    }

    if (act === 'create-subject') {
      openDialog('新建患者营养随访档案',
        '<label class="fld"><span>患者称呼/姓名 *</span><input name="name" required placeholder="如：陈建国"></label>' +
        '<label class="fld"><span>年龄（岁）</span><input name="ageYears" type="number" min="18" max="100" placeholder="如：62"></label>' +
        '<label class="fld"><span>简要肿瘤与营养场景标签</span><input name="tag" placeholder="如：胃癌化疗 · 6月减重8% · 高蛋白ONS"></label>' +
        '<label class="fld"><span>营养随访起点日期</span><input name="anchorDate" type="date" value="' + today + '"></label>',
        function (v) {
          var newId = 'cachexia-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: v.ageYears ? Number(v.ageYears) : null, isDemo: false,
            tag: v.tag || '新建恶病质与临床营养随访档案', headline: v.name.trim() + ' 的本机营养随访档案，可陆续录入 6 个月体重丢失率、PG-SGA、每日蛋白能量打卡与 9 组指标。',
            anchorDate: v.anchorDate || today, anchorLabel: '建档起点', dashKeys: ['WEIGHT_LOSS_6M_PCT', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE'],
            cachexiaRecord: {}, nutritionAssessments: [], treatments: [], labs: [], intakeEnergyLogs: [], sarcopeniaMuscleLogs: [], tubeGiCareLogs: [], inflammationMetabolicLogs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.CACHEXIA_LIVE_API) {
            fetch((window.CACHEXIA_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, ageYears: newProf.ageYears, tag: newProf.tag, anchorDate: newProf.anchorDate })
            }).then(function () { showToast('新患者档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建患者档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记随访指标测量值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>测量日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>测量数值 *</span><input name="value" type="number" step="any" required placeholder="输入客观数值"></label>' +
        '<label class="fld"><span>随访阶段</span><input name="carePhase" placeholder="如：强化干预第4周 / 满4月复评"></label>' +
        '<label class="fld"><span>检查机构/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: v.carePhase || '随访期', method: '手工登记', org: '患者自录', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录新营养/康复事件（同步显示于一图秀泳道）',
        '<label class="fld"><span>干预类别 *</span><select name="courseKind">' +
          '<option value="ons_high_protein_oral">口服营养补充剂（高蛋白 / 含 EPA 鱼油 ONS）</option>' +
          '<option value="enteral_tube_peg_nj">肠内营养管饲通路（PEG 胃造瘘 / 鼻肠管 NJ）</option>' +
          '<option value="parenteral_nutrition_support">肠外营养支持（SPN / TPN）</option>' +
          '<option value="appetite_anti_cachexia_rx">症状控制与抗恶病质药物（胰酶 / 低剂量奥氮平等）</option>' +
          '<option value="resistance_exercise_rehab">居家抗阻训练与吞咽康复</option>' +
          '<option value="other">其他临床营养/支持事件</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（用于泳道展示）*</span><input name="title" required placeholder="如：含 EPA 高蛋白 ONS 600 kcal/d / PEG 短肽泵注"></label>' +
        '<label class="fld"><span>完整方案原话</span><textarea name="regimenText" rows="2" placeholder="营养配方、每日目标热卡/蛋白、管饲滴速或医嘱原话"></textarea></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>结束日期（进行中可留空）</span><input name="endDate" type="date"></label>' +
        '<label class="fld"><span>依从与耐受备注</span><input name="cumulativeNote" placeholder="如：耐受 0 级、血磷稳定、握力回升"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', startDate: v.startDate || today, endDate: v.endDate || null, cumulativeNote: v.cumulativeNote || '', statusText: v.endDate ? '已完成' : '进行中', org: '自录' }
          persistRecord('treatment', rec, function (p) { p.treatments = (p.treatments || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-intake-energy') {
      openDialog('登记每日蛋白能量与 ONS 打卡',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>每日热量摄入 (kcal/kg/d)</span><input name="energyKcalKg" type="number" step="0.1"></label>' +
        '<label class="fld"><span>每日蛋白摄入 (g/kg/d)</span><input name="proteinGKg" type="number" step="0.01"></label>' +
        '<label class="fld"><span>ONS / 肠内制剂补充热量 (kcal/d)</span><input name="onsDailyKcal" type="number" step="10"></label>' +
        '<label class="fld"><span>厌食与早饱分级（0–3 级）</span><input name="anorexiaGradeVal" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>分餐与 ONS 饮用情况</span><input name="mealPatternNote"></label>' +
        '<label class="fld"><span>胰酶/促食欲医嘱原话</span><input name="appetiteMedNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, energyKcalKg: v.energyKcalKg !== '' ? Number(v.energyKcalKg) : null, proteinGKg: v.proteinGKg !== '' ? Number(v.proteinGKg) : null, onsDailyKcal: v.onsDailyKcal !== '' ? Number(v.onsDailyKcal) : null, anorexiaGradeVal: v.anorexiaGradeVal !== '' ? Number(v.anorexiaGradeVal) : 0, mealPatternNote: v.mealPatternNote || '', appetiteMedNote: v.appetiteMedNote || '', org: '患者自录' }
          persistRecord('intake_energy', rec, function (p) { p.intakeEnergyLogs = [rec].concat(p.intakeEnergyLogs || []) })
        })
      return
    }

    if (act === 'add-sarcopenia-muscle') {
      openDialog('登记肌少症握力、小腿围与抗阻康复',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>优势手握力 HGS (kg)</span><input name="handgripKg" type="number" step="0.1"></label>' +
        '<label class="fld"><span>小腿围 (cm)</span><input name="calfCircCm" type="number" step="0.1"></label>' +
        '<label class="fld"><span>CT L3-SMI (cm²/m²)</span><input name="l3SmiVal" type="number" step="0.1"></label>' +
        '<label class="fld"><span>肌少症功能分级（0–3 级）</span><input name="sarcopeniaGradeVal" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>KPS 评分 (0–100)</span><input name="kpsScore" type="number" step="10" min="0" max="100"></label>' +
        '<label class="fld"><span>居家弹力带抗阻训练记录</span><input name="exerciseRehabNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, handgripKg: v.handgripKg !== '' ? Number(v.handgripKg) : null, calfCircCm: v.calfCircCm !== '' ? Number(v.calfCircCm) : null, l3SmiVal: v.l3SmiVal !== '' ? Number(v.l3SmiVal) : null, sarcopeniaGradeVal: v.sarcopeniaGradeVal !== '' ? Number(v.sarcopeniaGradeVal) : 0, kpsScore: v.kpsScore !== '' ? Number(v.kpsScore) : null, exerciseRehabNote: v.exerciseRehabNote || '', org: '患者自录' }
          persistRecord('sarcopenia_muscle', rec, function (p) { p.sarcopeniaMuscleLogs = [rec].concat(p.sarcopeniaMuscleLogs || []) })
        })
      return
    }

    if (act === 'add-tube-gi-care') {
      openDialog('登记肠内通路护理与胃肠耐受',
        '<label class="fld"><span>日期 *</span><input name="assessedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>营养通路类型</span><input name="accessTypeText" required placeholder="如：经口 ONS / PEG 胃造瘘 15Fr / 鼻肠管"></label>' +
        '<label class="fld"><span>胃肠耐受分级（0–3 级）</span><input name="giToleranceVal" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>配方与滴速/温度记录</span><input name="formulaRateNote"></label>' +
        '<label class="fld"><span>脉冲冲管与造口皮肤刻度</span><input name="tubeFlushSkinNote"></label>' +
        '<label class="fld"><span>吞咽与抬高床头防误吸记录</span><input name="swallowAspirationNote"></label>',
        function (v) {
          var rec = { assessedOn: v.assessedOn || today, accessTypeText: v.accessTypeText, giToleranceVal: v.giToleranceVal !== '' ? Number(v.giToleranceVal) : 0, formulaRateNote: v.formulaRateNote || '', tubeFlushSkinNote: v.tubeFlushSkinNote || '', swallowAspirationNote: v.swallowAspirationNote || '', org: '患者自录' }
          persistRecord('tube_gi_care', rec, function (p) { p.tubeGiCareLogs = [rec].concat(p.tubeGiCareLogs || []) })
        })
      return
    }

    if (act === 'add-inflammation-metabolic') {
      openDialog('登记全身炎症与再喂养电解质防线',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>CRP (mg/L)</span><input name="crpMgl" type="number" step="0.1"></label>' +
        '<label class="fld"><span>白蛋白 ALB (g/L)</span><input name="albuminGl" type="number" step="0.1"></label>' +
        '<label class="fld"><span>前白蛋白 PA (mg/L)</span><input name="prealbuminMgl" type="number" step="1"></label>' +
        '<label class="fld"><span>血磷 (mmol/L)</span><input name="phosphateMmol" type="number" step="0.01"></label>' +
        '<label class="fld"><span>血钾 (mmol/L)</span><input name="potassiumMmol" type="number" step="0.01"></label>' +
        '<label class="fld"><span>血镁 (mmol/L)</span><input name="magnesiumMmol" type="number" step="0.01"></label>' +
        '<label class="fld"><span>再喂养阶梯与维生素 B1/补磷医嘱原话</span><input name="refeedingGuardNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, crpMgl: v.crpMgl !== '' ? Number(v.crpMgl) : null, albuminGl: v.albuminGl !== '' ? Number(v.albuminGl) : null, prealbuminMgl: v.prealbuminMgl !== '' ? Number(v.prealbuminMgl) : null, phosphateMmol: v.phosphateMmol !== '' ? Number(v.phosphateMmol) : null, potassiumMmol: v.potassiumMmol !== '' ? Number(v.potassiumMmol) : null, magnesiumMmol: v.magnesiumMmol !== '' ? Number(v.magnesiumMmol) : null, refeedingGuardNote: v.refeedingGuardNote || '', org: '患者自录' }
          persistRecord('inflammation_metabolic', rec, function (p) { p.inflammationMetabolicLogs = [rec].concat(p.inflammationMetabolicLogs || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增复诊待问问题',
        '<label class="fld"><span>问题内容 *</span><textarea name="content" rows="3" required placeholder="输入下次复诊想问临床营养师或肿瘤主诊医生的问题"></textarea></label>' +
        '<label class="fld"><span>关联来源</span><input name="sourceRef" placeholder="如：PG-SGA 变化 / ONS 配方耐受 / PEG 拔管评估"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '患者整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：吃不下饭的压力或家人照护心情"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '私密随记', body: v.body.trim(), author: '患者', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('登记营养制剂或在用药物',
        '<label class="fld"><span>制剂/药物名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>医嘱用法原话</span><input name="schedule" placeholder="如：高蛋白含 EPA ONS 每日 2 瓶餐间慢饮"></label>' +
        '<label class="fld"><span>备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记资料原件',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-11-28_临床营养科PG-SGA复查单.pdf"></label>' +
        '<label class="fld"><span>资料类型</span><input name="docType" value="营养/检查报告原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '营养/检查报告原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记就诊医院',
        '<label class="fld"><span>医院名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>科室</span><input name="dept" placeholder="如：临床营养科 / 肿瘤内科 MDT"></label>' +
        '<label class="fld"><span>门诊/联络备忘</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.CACHEXIA_LIVE_API) {
            fetch((window.CACHEXIA_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记就诊医院')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴报告文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出恶病质与临床营养核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
      else if (state.page === 'settings') main.innerHTML = renderSettings(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['BODY_WEIGHT_KG', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE']
        state.pinnedPoint = null
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
      if (state.page === 'settings') render()
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.documentElement.classList.toggle('large-font', state.largeFont)
      if (state.page === 'settings') render()
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏营养复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.CACHEXIA_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.CACHEXIA_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.CACHEXIA_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.CACHEXIA_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[cachexpal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.CACHEXIA_APP) {
      window.CACHEXIA_APP.state.trialRecords = t.records
      if (t.total) window.CACHEXIA_APP.state.trialSnapshotTotal = t.total
      if (window.CACHEXIA_APP.state.page === 'trials') window.CACHEXIA_APP.render()
    }
  }).catch(function () {})
})()
