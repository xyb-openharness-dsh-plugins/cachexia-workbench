/* 35 号 · 肿瘤恶病质/营养不良临床试验粗筛纯函数（小营宝 CachexPal · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite/healthyVolunteers）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「需补充信息」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 受试人群红线：健康人群 / 预防性疫苗试验一律判「硬性条件不满足」（pct: 0）；
 *   5. 符合度 pct 只在展示层计算，不写判读列、不称"入选资格"或"疗效预测"；
 *   6. 登记状态一律标注「未核实，以官方登记页与主诊医生为准 · 快照 2026-11-28」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /cancer[-\s]?cachexia|cachexia|malnutrition|anorexia|sarcopenia|weight\s*loss|ghrelin|anamorelin|ponsegromab|gdf[-\s]?15|nutritional\s*support|enteral\s*nutrition|parenteral\s*nutrition|oral\s*nutritional\s*supplement|\bons\b|\bpeg\b|\bpej\b|恶病质|恶病质综合征|营养不良|肌少症|肌减少症|消瘦|体重丢失|厌食|早饱|吞咽困难|阿那莫林|口服营养补充|肠内营养|管饲/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var haystack = title + ' ' + conds
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && (facts.overallStatus || facts.status)) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefSubtype = prefs && prefs.subtype ? String(prefs.subtype) : 'all'

    /* ① 疾病相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isCachexiaSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台疾病相关（肿瘤恶病质与营养不良：体重丢失 / PG-SGA / 厌食早饱 / 肠内通路）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含 Cancer Cachexia / Malnutrition / Sarcopenia / Anamorelin / GDF-15 / Enteral Nutrition 相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是肿瘤恶病质患者治疗试验 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack + ' ' + title) &&
      !/therapeutic|treatment of|cachexia|malnutrition|治疗性|恶病质|营养不良/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为肿瘤恶病质/营养不良患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/入排字段提示：接受健康志愿者或属于预防性疫苗研究',
        req: '本台只对照肿瘤恶病质与营养不良患者临床支持与新药研究；健康人群或预防性疫苗试验不适用已确诊患者'
      })
    }

    /* ② 研究类型偏好 */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|干预|介入/i.test(rawType)
      var isObs = /OBSERVATIONAL|观察/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '研究类型与偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填 studyType（待核原登记页）',
        req: '建档偏好：' + (wantInterv ? '干预性研究（INTERVENTIONAL）' : '观察性研究（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: '✓',
        label: '研究类型（干预性 / 观察性）',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '任意研究类型'
      })
    }

    /* ③ 国内中心开设情况 */
    if (prefRegion === 'china_only') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '包含中国境内临床研究中心',
        hard: false,
        got: hasChina ? '快照显示有中国境内分中心（China Site）' : '快照未列出中国境内分中心（需核方案原文）',
        req: '建档偏好仅关注在我国大陆设有临床中心的研究'
      })
    } else if (hasChina) {
      out.push({
        state: '✓',
        label: '境内研究中心（有分中心，复诊便于了解）',
        hard: false,
        got: '快照确认含中国大陆分中心',
        req: '不限地域，有国内中心更便于医患沟通'
      })
    }

    /* ④ 恶病质分型与干预方向偏好 */
    if (prefSubtype === 'cachex_refractory_advanced') {
      var mAdv = /advanced|refractory|gastrointestinal|gastric|pancreatic|colorectal|晚期|难治|胃癌|胰腺|结直肠/i.test(haystack)
      out.push({
        state: mAdv ? '✓' : '?',
        label: '登记词条涉及晚期/难治性恶病质或消化道肿瘤营养支持',
        hard: false,
        got: mAdv ? '适应症含晚期/难治恶病质或高发消化道肿瘤词条' : '快照未结构化标注恶病质严重分期，标为待确认，条目无法结构化替代入排审核',
        req: '关注晚期恶病质或胃肠肿瘤营养支持与生存质量研究'
      })
    } else if (prefSubtype === 'cachex_anamorelin_ghrelin') {
      var mGhr = /anamorelin|ghrelin|ponsegromab|gdf[-\s]?15|receptor\s*agonist|阿那莫林|生长素|受体激动剂/i.test(haystack)
      out.push({
        state: mGhr ? '✓' : '?',
        label: '登记词条涉及靶向食欲中枢与代谢（Ghrelin / Anamorelin / GDF-15 / Ponsegromab）',
        hard: false,
        got: mGhr ? '标题/干预字段包含食欲激素类似物或 GDF-15 靶向抗体' : '快照未结构化标注食欲中枢新药靶点，标为待确认，条目无法结构化替代入排审核',
        req: '关注通过靶向中枢食欲中枢改善厌食与增加瘦体重的药物试验'
      })
    } else if (prefSubtype === 'cachex_multimodal_exercise') {
      var mMulti = /multimodal|exercise|resistance|anti[-\s]?inflammatory|nsaids?|omega[-\s]?3|\bepa\b|多模态|运动|抗阻|抗炎/i.test(haystack)
      out.push({
        state: mMulti ? '✓' : '?',
        label: '登记词条涉及抗炎营养运动多模态联合干预（MENAC / EPA / 抗阻训练）',
        hard: false,
        got: mMulti ? '标题/干预包含运动、抗炎及特殊营养素多模态词条' : '快照未结构化标注多模态复合干预，标为待确认，条目无法结构化替代入排审核',
        req: '关注营养补充联合运动抗阻及系统抗炎的多学科综合干预'
      })
    }

    /* ⑤ 招募状态（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当前招募与入排资格（待核官方登记页）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态一律未核实，条目无法结构化替代入排审核，标为待确认，需核方案原文 · 快照 2026-11-28）',
      req: '实时在招且符合全部体重丢失率、PG-SGA 评分、器官机能与入排标准——以 ClinicalTrials.gov 官方登记页与主诊医师核实为准'
    })

    return out
  }

  function score(itemListOrFacts, prefs) {
    var list = Array.isArray(itemListOrFacts) ? itemListOrFacts : items(itemListOrFacts || {}, prefs || {})
    var hardFail = list.some(function (i) { return i.hard && i.state === '✕' })
    var comparable = list.filter(function (i) { return i.state !== '?' })
    var unknown = list.filter(function (i) { return i.state === '?' }).length
    if (hardFail) {
      var failReason = '未满足硬性条件（疾病相关性或受试人群为肿瘤恶病质/营养不良患者）；仅作粗筛参考，登记状态未核实 · 快照 2026-11-28'
      return {
        items: list,
        pct: 0,
        ok: 0,
        matched: 0,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '硬性条件不满足',
        reason: failReason,
        note: failReason
      }
    }
    if (comparable.length < 2) {
      var okLow = comparable.filter(function (i) { return i.state === '✓' }).length
      var lowReason = '可对照项不足 2 条，暂不出粗筛百分数；待确认项按 0 符合计，需核方案原文 · 快照 2026-11-28'
      return {
        items: list,
        pct: null,
        ok: okLow,
        matched: okLow,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '需补充信息',
        reason: lowReason,
        note: lowReason
      }
    }
    var ok = comparable.filter(function (i) { return i.state === '✓' }).length
    var pct = Math.round((ok / comparable.length) * 100)
    var okReason = '粗筛符合度仅反映已对照字段命中比例，不是入组资格，也不代表效果；登记状态未核实 · 快照 2026-11-28'
    return {
      items: list,
      pct: pct,
      ok: ok,
      matched: ok,
      m: comparable.length,
      checked: comparable.length,
      unknown: unknown,
      tier: tierOf(pct),
      reason: okReason,
      note: okReason
    }
  }

  function tierOf(pct) {
    if (pct == null) return '需补充信息'
    if (pct >= 75) return '字段都对得上'
    if (pct >= 40) return '部分对得上'
    if (pct >= 1) return '需补充信息'
    return '硬性条件不满足'
  }

  function tierLabel(pct) {
    if (pct == null) return '需补充信息（可对照不足 2 条）'
    if (pct >= 75) return '高 · 字段都对得上'
    if (pct >= 40) return '中 · 部分对得上'
    if (pct >= 1) return '低 · 少数对得上'
    return '硬性条件不满足'
  }

  var api = {
    items: items,
    score: score,
    tier: tierOf,
    tierLabel: tierLabel,
    RELEVANT: RELEVANT
  }

  global.TRIAL_MATCH = api
  global.CachexiaTrialMatch = api
})(typeof window !== 'undefined' ? window : globalThis)
