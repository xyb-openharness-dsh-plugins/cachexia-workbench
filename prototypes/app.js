/* 小营宝 CachexPal · 肿瘤恶病质与营养不良（Cancer Cachexia & Malnutrition · CX-012）工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 ≤ 2）；
 *  2. 9 大随访指标分组 + 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 离散散点 chartMode:'dots' 不连线）；
 *  3. 顶部与底部 add-treatment 按钮 + <dialog> 录入；
 *  4. 临床试验走 window.TRIAL_MATCH；私密记录走三出口隔离；危重红旗（严重呛咳误吸/意识淡漠）先急诊求助。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: 'v0.1.0', build: '2026-11-28' }
  var THEMES = ['healing-paper', 'warm-cream', 'night-calm']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '总览与危急征象', subs: [{ key: 'overview', label: '全景总览' }, { key: 'alerts', label: '随访提醒与待问' }] },
    { key: 'metrics', label: '指标', sub: '9大分组与3D翻转卡', subs: [{ key: 'cards', label: '9组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标趋势与离散散点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散分级轨（厌食/早饱/耐受）' }] },
    { key: 'treatment', label: '营养支持与通路', sub: 'PEJ/ONS原话与方案', subs: [{ key: 'regimen_plan', label: '营养支持与通路方案' }, { key: 'diagnosis', label: '恶病质分期与 PG-SGA 原话' }, { key: 'nutrition_milestones', label: '体重与热量恢复里程碑' }] },
    { key: 'care', label: '安全专护', sub: '厌食/早饱/冲管/误吸/耐受', subs: [{ key: 'anorexia_dysphagia', label: '厌食早饱与吞咽困难' }, { key: 'tube_flushing', label: '肠内管路 PEG/PEJ 冲管与防堵' }, { key: 'aspiration_prevention', label: '误吸防范与体位要求' }, { key: 'gi_tolerance', label: '胃肠喂养耐受与腹胀防范' }] },
    { key: 'trials', label: '临床研究', sub: '恶病质前沿粗筛', subs: [{ key: 'match', label: '恶病质临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '评估/配方/用药/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '在用营养制剂与药物' }, { key: 'hospitals', label: '就诊医院' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '问题清单与私密隔离区', subs: [{ key: 'prep', label: '复诊问题清单' }, { key: 'feelings', label: '私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'anorexia_dysphagia',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['WEIGHT_LOSS_6M_PCT', 'CURRENT_WEIGHT', 'PG_SGA_TOTAL_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SERUM_ALBUMIN', 'DAILY_ENERGY_INTAKE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'interventional', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 6,
    lastImportCandidates: []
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
    var buckets = [prof.feelings, prof.labs, prof.privateFeelings, prof.meds, prof.docs]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private || arr[j].isPrivate)) n++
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
      enteral_pej_tube_feeding: '#1f5f5b',
      ons_oral_supplement: '#2980b9',
      dietary_lifestyle_counseling: '#27ae60',
      appetite_motility_support: '#d35400'
    }
    return map[kind] || '#4a6078'
  }

  function courseKindLabel(kind) {
    var map = {
      enteral_pej_tube_feeding: 'PEJ 空肠造瘘管饲滴注',
      ons_oral_supplement: '口服全营养补充（ONS）',
      dietary_lifestyle_counseling: '高密度膳食指导与体能锻炼',
      appetite_motility_support: '胃动力与食欲调节支持'
    }
    return map[kind] || kind || '营养支持方案'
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
    var dg = prof.cachexiaRecord || {}
    var lines = [
      '【小营宝 CachexPal · 肿瘤恶病质与营养不良复诊客观摘要（已排除全部私密记录）】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '标签：' + (prof.tag || '—'),
      '恶病质分期与诊断原话：' + (dg.cachexiaStageText || '未登记') + '；' + (dg.weightBaselineText || ''),
      'PG-SGA 与症状原话：' + (dg.pgSgaBaselineText || '未登记') + '；' + (dg.symptomsText || ''),
      '最新核心随访指标：'
    ]
    var keys = ['WEIGHT_LOSS_6M_PCT', 'CURRENT_WEIGHT', 'BODY_MASS_INDEX', 'PG_SGA_TOTAL_SCORE', 'DAILY_ENERGY_INTAKE', 'DAILY_PROTEIN_INTAKE', 'SERUM_ALBUMIN', 'PREALBUMIN', 'ANOREXIA_EARLY_SATIETY_GRADE', 'GI_TOLERANCE_GRADE', 'TUBE_FLUSH_COMPLIANCE_PCT']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = (prof.consultQuestions || []).filter(function (v) { return v.state === '待问' })
    if (openQ.length) {
      lines.push('待问肿瘤内科/临床营养科医生问题：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.question) })
    }
    lines.push('请帮我整理为简洁、有条理的复诊沟通用语（不要做诊断、不给处方或停药建议）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'WEIGHT_LOSS_6M_PCT') return v <= 5.0 ? '<span class="tag ok">≤5.0% 稳定</span>' : '<span class="tag warn">' + fmtNum(v, 1) + '% 丢失过快</span>'
    if (def.key === 'CURRENT_WEIGHT') return '<span class="tag">' + fmtNum(v, 1) + ' kg</span>'
    if (def.key === 'PG_SGA_TOTAL_SCORE') return v <= 3 ? '<span class="tag ok">' + fmtNum(v, 0) + ' 分 良好/宣教</span>' : (v >= 9 ? '<span class="tag warn">' + fmtNum(v, 0) + ' 分 重度急需</span>' : '<span class="tag">' + fmtNum(v, 0) + ' 分 需干预</span>')
    if (def.key === 'SERUM_ALBUMIN') return v >= 35.0 ? '<span class="tag ok">≥35.0 正常</span>' : (v < 30.0 ? '<span class="tag warn">&lt;30.0 重度偏低</span>' : '<span class="tag">轻度偏低</span>')
    if (def.key === 'ANOREXIA_EARLY_SATIETY_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 胃纳好</span>' : (v >= 2 ? '<span class="tag warn">' + v + ' 级 · 明显早饱</span>' : '<span class="tag">1 级 · 轻度</span>')
    if (def.key === 'GI_TOLERANCE_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 良好耐受</span>' : (v >= 2 ? '<span class="tag warn">' + v + ' 级 · 稀便腹胀</span>' : '<span class="tag">1 级 · 轻度</span>')
    return '<span class="tag">' + fmtNum(v, def.decimals) + ' ' + def.unit + '</span>'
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
    var dg = prof.cachexiaRecord || {}

    if (sub === 'alerts') {
      var openPrep = (prof.consultQuestions || []).filter(function (v) { return v.state === '待问' })
      var alb = labsFor(prof, 'SERUM_ALBUMIN', 'all').pop()
      var energy = labsFor(prof, 'DAILY_ENERGY_INTAKE', 'all').pop()
      var protein = labsFor(prof, 'DAILY_PROTEIN_INTAKE', 'all').pop()
      var weight = labsFor(prof, 'CURRENT_WEIGHT', 'all').pop()
      return '<section class="card">' +
        '<div class="card-head"><div><h2>恶病质专科营养随访提醒</h2><p>严重误吸呛咳/意识淡漠请即刻就近就医；本台仅汇总非私密客观记录，处方调整归主诊医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>恶病质分期原话</span><strong>' + esc(dg.cachexiaStageText || '待补充') + '</strong><small>' + esc(dg.weightBaselineText || '病历原话照录 · 系统不推算') + '</small></div>' +
          '<div class="stat-box"><span>当前体重与血清白蛋白</span><strong>' + (weight ? fmtNum(weight.value, 1) + ' kg' : '—') + '</strong><small>白蛋白：' + (alb ? fmtNum(alb.value, 1) + ' g/L' : '—') + ' · 关注营养浮动</small></div>' +
          '<div class="stat-box"><span>能量与蛋白质打卡</span><strong>' + (energy ? fmtNum(energy.value, 0) + ' kcal' : '—') + '</strong><small>蛋白：' + (protein ? fmtNum(protein.value, 1) + ' g/d' : '—') + ' · 核对缺口</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问临床营养与肿瘤门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.question) + '</strong><small>状态：' + esc(q.state) + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['WEIGHT_LOSS_6M_PCT', 'CURRENT_WEIGHT', 'PG_SGA_TOTAL_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SERUM_ALBUMIN', 'DAILY_ENERGY_INTAKE']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    return '<section class="card hero-top">' +
      '<div class="hero-card">' +
        '<span class="hero-kicker">恶病质与营养支持随访 · CX-012</span>' +
        '<h2 class="hero-title">' + esc(prof.name) + ' · 营养与体质动态看板</h2>' +
        '<div class="hero-badges">' +
          '<span class="chip">' + esc(prof.tag || '') + '</span>' +
          '<span class="chip">建档 ' + (days != null ? days : '—') + ' 天</span>' +
          '<span class="chip ok">私密隔离保护（' + privCount + ' 条记录）</span>' +
        '</div>' +
        '<p class="hero-lead">' + esc(prof.headline || '') + '</p>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>医生行动计划（病历原话照录 · 突发呛咳误吸或腹部剧痛请即刻急诊）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度趋势曲线 + 营养通路泳道 + 厌食早饱/机能/耐受离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录新营养支持方案</strong><span>PEJ/PEG 空肠胃造瘘、高蛋白 ONS、膳食指导与胃动力调理</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入安全专护</strong><span>厌食早饱应对、肠内管路脉冲冲管防堵、30–45° 防误吸与耐受</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成专科复诊草稿</strong><span>脱敏摘要一键填入 AI 面板，私密记录严格不进入上下文</span></button>' +
      '</div>' +
    '</section>' +

    '<section class="card">' +
      '<div class="card-head"><div><h2>核心营养与恶病质指标快览（点击翻转看明细）</h2><p>点击卡片任意位置 3D 翻转查看参考标准与历史点位；包含 6 个月体重丢失率、当前体重、PG-SGA、厌食早饱及白蛋白</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 9 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记测量值</button></div></div>' +
      '<div class="cards-grid">' + quickCards + '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    if (sub === 'table') {
      var allRows = (prof.labs || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      var trs = allRows.map(function (r) {
        var d = defOf(r.metricKey)
        return '<tr>' +
          '<td>' + esc(r.date) + '</td>' +
          '<td><strong>' + esc(d ? d.title : r.metricKey) + '</strong></td>' +
          '<td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td>' +
          '<td>' + badgeForMetric(d, r) + '</td>' +
          '<td>' + esc(r.carePhase || '—') + '</td>' +
          '<td>' + esc(r.note || r.org || '—') + '</td>' +
        '</tr>'
      }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>'

      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部测量明细记录</h2><p>按日期倒序排列的所有临床营养指标客观流水</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标名称</th><th>实测值</th><th>状态判定</th><th>随访阶段</th><th>说明与机构</th></tr></thead><tbody>' + trs + '</tbody></table></div>' +
      '</section>'
    }

    var groups = metricGroups()
    var groupBlocks = groups.map(function (g) {
      var gDefs = metricDefs().filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看参考标准与近 4 次历史测量</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="cards-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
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
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.note || '') + '</p></div></div>' +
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
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#cfe0ee" stroke-dasharray="2,3"/>'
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
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#50677d" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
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
      '<div class="card-head"><div><h2>多指标恶病质与营养支持一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道干预历程；厌食早饱分级、躯体机能分级与胃肠耐受分级严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示营养通路泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="肿瘤恶病质多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      swimLegendHtml +
      pinBox +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    var dg = prof.cachexiaRecord || {}
    if (sub === 'diagnosis') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>恶病质临床分期与 PG-SGA 自评原话</h2><p>客观照录临床病历与主观营养评估表记录</p></div></div>' +
        '<ul class="list">' +
          '<li><div><strong>原发恶性肿瘤：</strong><p class="item-body">' + esc(dg.primaryCancerText || '未登记') + '</p></div></li>' +
          '<li><div><strong>恶病质分期（ESMO 2021）：</strong><p class="item-body">' + esc(dg.cachexiaStageText || '未登记') + '</p></div></li>' +
          '<li><div><strong>体重基线与丢失率：</strong><p class="item-body">' + esc(dg.weightBaselineText || '未登记') + '</p></div></li>' +
          '<li><div><strong>PG-SGA 评估原话：</strong><p class="item-body">' + esc(dg.pgSgaBaselineText || '未登记') + '</p></div></li>' +
          '<li><div><strong>食欲与消化道症状：</strong><p class="item-body">' + esc(dg.symptomsText || '未登记') + '</p></div></li>' +
          '<li><div><strong>营养支持通路类型：</strong><p class="item-body">' + esc(dg.accessRouteText || '未登记') + '</p></div></li>' +
          '<li><div><strong>诊断与评估机构：</strong><small>' + esc(dg.diagnosisOrg || '未登记') + '（' + esc(dg.reportRef || '') + '）</small></div></li>' +
        '</ul>' +
      '</section>'
    }

    if (sub === 'nutrition_milestones') {
      var ass = prof.assessments || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>体重与营养恢复里程碑</h2><p>按随访时间记录的体重变化、热量达标与管路耐受演进</p></div></div>' +
        '<ul class="list">' + (ass.map(function (a) {
          return '<li><div><strong>' + esc(a.assessedOn) + ' · ' + esc(a.phaseLabel) + '</strong>' +
            '<p class="item-body">体重：' + fmtNum(a.currentWeight, 1) + ' kg（丢失率 ' + fmtNum(a.weightLossPct, 1) + '% · BMI ' + fmtNum(a.bmiVal, 1) + '） · PG-SGA：' + fmtNum(a.pgSgaScore, 0) + ' 分</p>' +
            '<small>热量 ' + fmtNum(a.dailyEnergy, 0) + ' kcal/d（达标 ' + fmtNum(a.energyAchievePct, 1) + '%） · 蛋白质 ' + fmtNum(a.dailyProtein, 1) + ' g/d · ' + esc(a.noteVerbatim || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无里程碑记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>营养支持与通路方案历程</h2><p>管饲肠内营养（PEJ/PEG）、口服全营养补充（ONS）与对症调理</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新方案</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '执行中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.cumulativeNote ? ' · ' + esc(t.cumulativeNote) : '') + (t.org ? ' · ' + esc(t.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无方案记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新方案</button></div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'tube_flushing') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>肠内营养管路（PEG / PEJ / 鼻肠管）冲管防堵核心规范</h2><p>严格遵守临床护理五大要点，防止管路结垢阻塞与非计划拔管</p></div></div>' +
        '<ul class="list">' +
          '<li><div><strong>1. 脉冲冲管原则（Push-Pause）：</strong><p class="item-body">每次连续滴注/泵入前后、给药前后以及连续喂养期间每隔 4 小时，必须使用 <b>20–30 mL 温开水（37–40℃）</b>进行脉冲式推注冲洗（推一下停一下形成管内涡流），严禁用碳酸饮料或含糖果汁冲管。</p></div></li>' +
          '<li><div><strong>2. 药物研磨与给药隔离：</strong><p class="item-body">必须向医生/药师确认药物可研磨；缓释片/控释片严禁压碎！每种药物必须单独充分研磨溶解并分别推注，每推一种药前后均用 10–15 mL 温水充分冲洗，严防药物沉淀黏附堵管。</p></div></li>' +
          '<li><div><strong>3. 造口周围皮肤与刻度核对：</strong><p class="item-body">每日晨起观察造口边缘有无红肿、渗液或肉芽增生，保持局部无菌敷料清洁干燥；每日核对管路外露刻度（如赵德明 PEJ 固定于 12 cm），严防导管滑脱移位或向内滑入过深。</p></div></li>' +
          '<li><div><strong>4. 堵管紧急处置红线：</strong><p class="item-body">若推注阻力增大，切忌使用粗暴蛮力高压推注（严防导管破裂破溃！）；可用 20 mL 温水轻柔反复回抽再推注；如仍完全不通，请立即联系专病营养护士或就医疏通。</p></div></li>' +
        '</ul>' +
      '</section>'
    }

    if (sub === 'aspiration_prevention') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>误吸防范与体位要求（严防吸入性肺炎）</h2><p>恶病质与管饲患者最危重的并发症防范口径</p></div></div>' +
        '<div class="callout-plan">' +
          '<strong>床头抬高 30°–45° 黄金体位原话：</strong>' +
          '<p>ESPEN 临床营养指南明确要求：凡经鼻胃管、胃造瘘或经口进食呛咳患者，在进食/喂养开始前必须将<b>床头抬高 30°–45° 半卧位</b>；喂养结束或餐后必须<b>维持半卧位至少 30–60 分钟</b>，严禁喂养完毕后立刻平卧，防止胃内容物反流造成致命性吸入性肺炎！</p>' +
        '</div>' +
        '<ul class="list">' +
          '<li><div><strong>胃潴留监测警戒线：</strong><p class="item-body">经胃管/胃造瘘（PEG）喂养者，喂养前抽吸胃内容物若残余量 <b>>150–200 mL</b>，应暂停或减慢喂养速度，并汇报主诊医生评估胃排空功能。</p></div></li>' +
        '</ul>' +
      '</section>'
    }

    if (sub === 'gi_tolerance') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>胃肠喂养耐受与腹胀腹泻阶梯应对</h2><p>保障肠内营养充分吸收的胃肠道耐受口径</p></div></div>' +
        '<ul class="list">' +
          '<li><div><strong>速度循序渐进：</strong><p class="item-body">初始使用营养泵以 20–40 mL/h 起步，耐受 24–48 小时后逐步增加至 70–100 mL/h，避免短时间内大量快冲诱发肠痉挛。</p></div></li>' +
          '<li><div><strong>温度恒定适宜：</strong><p class="item-body">营养液温度保持在 37–40℃（冬季可选配营养管路加温夹），过凉易致肠道蠕动剧增引发稀便水泻。</p></div></li>' +
          '<li><div><strong>配方渗透压与乳糖：</strong><p class="item-body">化疗期肠黏膜受损患者首选无乳糖、等渗整蛋白或预消化短肽配方，减少渗透性腹泻风险。</p></div></li>' +
          '<li><div><strong>轻中重度耐受分级：</strong><p class="item-body">0级耐受平稳；1级轻度排气腹胀（减慢速度）；2级稀便每日2-3次（加用肠道益生菌）；3级水样腹泻（需医生评估暂停换型）。</p></div></li>' +
        '</ul>' +
      '</section>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>厌食、早饱与吞咽困难对症策略</h2><p>克服肿瘤相关摄食阻碍的患者居家应对指南</p></div></div>' +
      '<ul class="list">' +
        '<li><div><strong>早饱感少食多餐策略：</strong><p class="item-body">早饱患者因胃容受舒张功能减退，推荐将一日三餐拆分为<b>每日 5–6 次少量高密度进餐</b>；餐前 30 分钟不饮大量水汤以保留有效胃容积；餐间 1–2 小时啜饮高热量 ONS。</p></div></li>' +
        '<li><div><strong>化疗味觉障碍与金属味应对：</strong><p class="item-body">化疗导致味蕾萎缩与金属味时：进餐前以<b>淡盐水或柠檬片薄荷水漱口</b>；多选用陶瓷或木质餐具避免金属勺；肉类选用葱姜柠檬汁腌制除腥，或以鸡蛋、豆制品补充蛋白。</p></div></li>' +
      '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床研究（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供复诊与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + '</small></div></li>'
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
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc(r.phase || 'CLINICAL') + ' · ' + esc(r.studyType || '') + ' · ' + esc(r.overallStatus || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>肿瘤恶病质与营养支持临床研究粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照客观快照字段；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="场景偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部恶病质研究</option>' +
          '<option value="cachex_refractory_advanced"' + (state.trialPrefs.subtype === 'cachex_refractory_advanced' ? ' selected' : '') + '>晚期/胃肠道肿瘤营养支持</option>' +
          '<option value="cachex_anamorelin_ghrelin"' + (state.trialPrefs.subtype === 'cachex_anamorelin_ghrelin' ? ' selected' : '') + '>靶向食欲与代谢（Ghrelin/GDF-15）</option>' +
          '<option value="cachex_multimodal_exercise"' + (state.trialPrefs.subtype === 'cachex_multimodal_exercise' ? ' selected' : '') + '>抗炎营养运动多模态（MENAC）</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选 NCT / Anamorelin / GDF-15 / ONS…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.medications)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>在用营养制剂与辅助药物</h2><p>口服全营养液（ONS）、管饲制剂与对症药物</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 登记在用制剂</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>自 ' + esc(m.since || '—') + ' 起 · ' + esc(m.note || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无在用制剂记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>随访就诊医院与专病团队</h2><p>临床营养科与肿瘤多学科团队信息</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机客观病历与化验单文本抽取</h2><p>所有解析均在浏览器本地纯内存运行，不上传外部服务器</p></div></div>' +
        '<div class="export-box">' +
          '<textarea id="import-text" rows="5" placeholder="在此粘贴出院小结、营养会诊记录或血生化白蛋白化验单文字…"></textarea>' +
          '<div class="card-foot-actions"><button type="button" class="btn-primary" id="btn-parse-import">解析提取客观指标</button></div>' +
        '</div>' +
      '</section>'
    }

    var docs = prof.documents || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>营养评估与化验原件文档</h2><p>PG-SGA 自评表、生化全项化验单与管路护理记录</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag ok">' + esc(d.state) + '</span><small>' + esc(d.docType) + ' · 日期 ' + esc(d.docDate) + '</small></div></li>'
      }).join('') || '<li class="muted">暂无文档记录</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var pf = prof.privateFeelings || []
      return '<section class="card priv-card">' +
        '<div class="card-head"><div><h2>私密感受记录（三出口隔离）</h2><p>私密日记严格保存在本机独立区域，绝对不进入 AI 对话上下文，不进入打印摘要与导出单</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密记录</button></div>' +
        '<ul class="list">' + (pf.map(function (f) {
          return '<li><div><strong>' + esc(f.date) + '（私密标记）</strong><p class="item-body">' + esc(f.note) + '</p></div></li>'
        }).join('') || '<li class="muted">暂无私密感受记录</li>') + '</ul>' +
      '</section>'
    }

    var qs = prof.consultQuestions || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>复诊沟通问题清单</h2><p>记录下次复诊或营养门诊需要当面询问医生的客观问题</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (qs.map(function (q, idx) {
        return '<li><div><strong>' + (idx + 1) + '. ' + esc(q.question) + '</strong> <span class="tag">' + esc(q.state) + '</span></div></li>'
      }).join('') || '<li class="muted">暂无待问问题</li>') + '</ul>' +
    '</section>'
  }

  function render() {
    var prof = currentProfile()
    var ps = data().profiles || []

    /* 渲染患者下拉 */
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = ps.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === state.profileId ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.innerHTML = '<span class="tag">' + esc(prof.tag || '') + '</span>'

    /* 渲染主导航 */
    var navEl = $('#nav')
    if (navEl) {
      navEl.innerHTML = NAV_ITEMS.map(function (item) {
        var active = item.key === state.page
        return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-nav="' + esc(item.key) + '">' +
          '<strong>' + esc(item.label) + '</strong>' +
          '<small>' + esc(item.sub) + '</small>' +
        '</button>'
      }).join('')
    }

    /* 渲染二级 Tab */
    var curNav = NAV_ITEMS.find(function (n) { return n.key === state.page }) || NAV_ITEMS[0]
    var curSub = state.sub[state.page] || curNav.subs[0].key
    var subtabsEl = $('#subtabs')
    if (subtabsEl) {
      subtabsEl.innerHTML = curNav.subs.map(function (s) {
        var active = s.key === curSub
        return '<button type="button" class="subtab' + (active ? ' active' : '') + '" data-sub="' + esc(s.key) + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    /* 顶部标题 */
    var pTitle = $('#page-title'), pSub = $('#page-sub')
    if (pTitle) pTitle.textContent = curNav.label
    if (pSub) pSub.textContent = curNav.sub

    /* 主工作区路由 */
    var main = $('#main')
    if (!main) return
    if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
    else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
    else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
    else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
    else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
    else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
    else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
    else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var navBtn = e.target.closest('[data-nav]')
      if (navBtn) {
        state.page = navBtn.getAttribute('data-nav')
        render()
        return
      }

      var subBtn = e.target.closest('[data-sub]')
      if (subBtn) {
        state.sub[state.page] = subBtn.getAttribute('data-sub')
        render()
        return
      }

      var flipEl = e.target.closest('[data-flip]')
      if (flipEl && !e.target.closest('button') && !e.target.closest('input')) {
        var fk = flipEl.getAttribute('data-flip')
        state.flipped[fk] = !state.flipped[fk]
        flipEl.classList.toggle('flipped', state.flipped[fk])
        return
      }

      var actBtn = e.target.closest('[data-action]')
      if (actBtn) {
        var act = actBtn.getAttribute('data-action')
        if (act === 'draft-visit') {
          var draft = buildVisitDraft(currentProfile())
          postDraftToAgent(draft)
        } else if (act === 'go-page') {
          var to = actBtn.getAttribute('data-to')
          if (to) { state.page = to; render() }
        } else if (act === 'create-subject') {
          openCreateProfileDialog()
        } else if (act === 'add-lab') {
          openAddLabDialog(actBtn.getAttribute('data-cat'))
        } else if (act === 'add-treatment') {
          openAddTreatmentDialog()
        }
      }
    })

    var pSel = $('#profile-select')
    if (pSel) {
      pSel.addEventListener('change', function () {
        state.profileId = pSel.value
        state.flipped = {}
        render()
      })
    }

    document.addEventListener('change', function (e) {
      if (e.target.matches('[data-pick-metric]')) {
        var k = e.target.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (e.target.checked && idx < 0) state.sel.push(k)
        else if (!e.target.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (e.target.id === 'chart-range') {
        state.range = e.target.value
        render()
      } else if (e.target.id === 'toggle-episodes') {
        state.showEpisodes = e.target.checked
        render()
      } else if (e.target.id === 'trial-subtype') {
        state.trialPrefs.subtype = e.target.value
        render()
      } else if (e.target.id === 'trial-type') {
        state.trialPrefs.type = e.target.value
        render()
      } else if (e.target.id === 'trial-region') {
        state.trialPrefs.region = e.target.value
        render()
      }
    })

    document.addEventListener('input', function (e) {
      if (e.target.id === 'trial-kw') {
        state.trialPrefs.keyword = e.target.value
        render()
      }
    })

    var btnTheme = $('#btn-theme'), btnFont = $('#btn-font')
    if (btnTheme) {
      btnTheme.addEventListener('click', function () {
        state.themeIdx = (state.themeIdx + 1) % THEMES.length
        document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
        showToast('已切换主题：' + THEMES[state.themeIdx])
      })
    }
    if (btnFont) {
      btnFont.addEventListener('click', function () {
        state.largeFont = !state.largeFont
        document.body.classList.toggle('large', state.largeFont)
        showToast(state.largeFont ? '已开启大字模式' : '已恢复标准字号')
      })
    }

    var agentToggle = $('#agent-toggle'), btnAgentClose = $('#btn-agent-close'), agentPane = $('#agent-pane')
    if (agentToggle && agentPane) {
      agentToggle.addEventListener('click', function () {
        agentPane.classList.toggle('collapsed')
      })
    }
    if (btnAgentClose && agentPane) {
      btnAgentClose.addEventListener('click', function () {
        agentPane.classList.add('collapsed')
      })
    }

    var diag = $('#dialog'), diagClose = $('#dialog-close'), diagCancel = $('#dialog-cancel')
    if (diag && diagClose) diagClose.addEventListener('click', function () { diag.close() })
    if (diag && diagCancel) diagCancel.addEventListener('click', function () { diag.close() })
  }

  function openCreateProfileDialog() {
    var diag = $('#dialog')
    if (!diag) return
    $('#dialog-title').textContent = '新建患者档案'
    $('#dialog-body').innerHTML = '<div class="dialog-field"><label for="p-name">姓名</label><input type="text" id="p-name" placeholder="例如：李建国" required></div>' +
      '<div class="dialog-field"><label for="p-age">年龄</label><input type="number" id="p-age" value="60"></div>' +
      '<div class="dialog-field"><label for="p-tag">原发肿瘤与分期标签</label><input type="text" id="p-tag" placeholder="例如：胃窦癌根治术后 / 前恶病质"></div>'
    diag.showModal()
    diag.onsubmit = function (e) {
      e.preventDefault()
      var name = $('#p-name').value.trim()
      if (!name) return
      var newP = {
        id: 'prof-' + Date.now(),
        name: name,
        ageYears: Number($('#p-age').value) || 60,
        tag: $('#p-tag').value.trim() || '新建随访档案',
        headline: '自建患者档案，记录恶病质体重变化与营养打卡。',
        labs: [],
        treatments: [],
        medications: [],
        documents: [],
        hospitals: [],
        consultQuestions: [],
        privateFeelings: []
      }
      data().profiles.push(newP)
      state.profileId = newP.id
      diag.close()
      render()
      showToast('成功新建患者档案：' + name)
    }
  }

  function openAddLabDialog(catKey) {
    var diag = $('#dialog')
    if (!diag) return
    var defs = metricDefs()
    if (catKey) defs = defs.filter(function (d) { return d.category === catKey })
    $('#dialog-title').textContent = '登记营养与体成分测量值'
    $('#dialog-body').innerHTML = '<div class="dialog-field"><label for="l-key">指标项目</label><select id="l-key">' +
      defs.map(function (d) { return '<option value="' + esc(d.key) + '">' + esc(d.title) + ' (' + esc(d.unit) + ')</option>' }).join('') +
      '</select></div>' +
      '<div class="dialog-field"><label for="l-val">实测数值</label><input type="number" step="0.1" id="l-val" required></div>' +
      '<div class="dialog-field"><label for="l-date">测量日期</label><input type="date" id="l-date" value="' + (data().TODAY || '2026-11-28') + '"></div>' +
      '<div class="dialog-field"><label for="l-note">测量说明/机构</label><input type="text" id="l-note" placeholder="例如：晨起空腹自测 / 门诊复查"></div>'
    diag.showModal()
    diag.onsubmit = function (e) {
      e.preventDefault()
      var prof = currentProfile()
      var k = $('#l-key').value
      var val = Number($('#l-val').value)
      var dt = $('#l-date').value
      var nt = $('#l-note').value
      var d = defOf(k)
      prof.labs = prof.labs || []
      prof.labs.push({
        metricKey: k,
        date: dt,
        value: val,
        unit: d ? d.unit : '',
        carePhase: '日常随访记录',
        note: nt
      })
      diag.close()
      render()
      showToast('已保存测量数据')
    }
  }

  function openAddTreatmentDialog() {
    var diag = $('#dialog')
    if (!diag) return
    $('#dialog-title').textContent = '登记营养支持方案'
    $('#dialog-body').innerHTML = '<div class="dialog-field"><label for="t-title">方案名称</label><input type="text" id="t-title" placeholder="例如：ONS 口服高蛋白营养液" required></div>' +
      '<div class="dialog-field"><label for="t-kind">支持类型</label><select id="t-kind"><option value="ons_oral_supplement">口服营养补充（ONS）</option><option value="enteral_pej_tube_feeding">管饲肠内营养（PEJ/PEG）</option><option value="dietary_lifestyle_counseling">膳食指导与体能锻炼</option><option value="appetite_motility_support">胃动力与食欲调节</option></select></div>' +
      '<div class="dialog-field"><label for="t-regimen">用药与剂量频次</label><input type="text" id="t-regimen" placeholder="例如：每日 2 瓶 400 mL 餐间分服"></div>' +
      '<div class="dialog-field"><label for="t-date">启动日期</label><input type="date" id="t-date" value="' + (data().TODAY || '2026-11-28') + '"></div>'
    diag.showModal()
    diag.onsubmit = function (e) {
      e.preventDefault()
      var prof = currentProfile()
      prof.treatments = prof.treatments || []
      prof.treatments.push({
        title: $('#t-title').value.trim(),
        courseKind: $('#t-kind').value,
        regimenText: $('#t-regimen').value.trim(),
        startDate: $('#t-date').value,
        statusText: '执行中'
      })
      diag.close()
      render()
      showToast('已保存营养支持方案')
    }
  }

  function init() {
    bindEvents()
    render()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
