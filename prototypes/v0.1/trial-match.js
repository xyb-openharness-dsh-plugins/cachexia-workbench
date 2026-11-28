/* 35 号 · 肿瘤恶病质与营养不良临床试验粗筛纯函数（小营宝 CachexPal · 仅展示层计算）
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

  var RELEVANT = /cancer\s+cachexia|cachexia|anorexia[-\s]?cachexia|malnutrition|sarcopenia|unintentional\s+weight\s+loss|malignancy[-\s]?associated\s+weight\s+loss|gdf[-\s]?15|ponsegromab|anamorelin|ghrelin|olanzapine.*anorexia|menac|oral\s+nutritional\s+supplement|\bons\b|enteral\s+nutrition|gastrostomy|\bpeg\b|pg[-\s]?sga|refeeding|恶病质|营养不良|肌少症|厌食|早饱|体重丢失|胃饥饿素|奥氮平|口服营养补充|肠内营养|胃造瘘|再喂养/i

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
      label: '与本台疾病相关（肿瘤相关恶病质 / 营养不良 / 肌少症 / 厌食早饱 / 肠内营养支持）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含 Cancer Cachexia / Malnutrition / Sarcopenia / Anorexia / GDF-15 / Anamorelin / ONS / Enteral Nutrition 相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是肿瘤恶病质患者干预研究 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack + ' ' + title) &&
      !/therapeutic|treatment of|cachexia|malnutrition|治疗性|恶病质|营养不良/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为肿瘤相关恶病质或营养不良患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/入排字段提示：接受健康志愿者或属于预防性疫苗研究',
        req: '本台只对照肿瘤相关恶病质与临床营养支持患者研究；健康人群或预防性疫苗试验不适用已确诊患者'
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
        state: /INTERVENTIONAL|OBSERVATIONAL|干预|观察/i.test(rawType) ? '✓' : '?',
        label: '已登记明确研究类型',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '登记库具备明确研究类型字段'
      })
    }

    /* ③ 地区/中国中心偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国/港澳台研究中心',
        hard: false,
        got: hasChina ? '快照地区字段含中国/港澳台中心（待核实地开组状态）' : '快照地区字段未见中国中心',
        req: '建档偏好：优先查看含中国/港澳台中心的登记研究'
      })
    }

    /* ④ 恶病质与营养支持亚型精准偏好 */
    if (prefSubtype === 'cachexia_gdf15_targeted') {
      var mGdf = /gdf[-\s]?15|ponsegromab|visugromab|monoclonal\s+antibody|抗\s*gdf|单克隆抗体/i.test(haystack)
      out.push({
        state: mGdf ? '✓' : '?',
        label: '登记词条涉及抗 GDF-15 单克隆抗体（Ponsegromab 等）靶向恶病质治疗',
        hard: false,
        got: mGdf ? '标题/适应症含 GDF-15 阻断或 Ponsegromab 相关词条' : '快照摘要未结构化标注 GDF-15 靶向要求，标为待确认',
        req: '档案关注 GDF-15 靶向抗恶病质新药研究，以方案原文为准'
      })
    } else if (prefSubtype === 'cachexia_appetite_rx') {
      var mApp = /anamorelin|ghrelin|olanzapine|anorexia|appetite|奥氮平|胃饥饿素|厌食|食欲/i.test(haystack)
      out.push({
        state: mApp ? '✓' : '?',
        label: '登记词条涉及促食欲药物（低剂量奥氮平 / Anamorelin 胃饥饿素激动剂）改善厌食早饱',
        hard: false,
        got: mApp ? '标题/适应症含奥氮平、Anamorelin 或厌食食欲干预词条' : '快照摘要未结构化标注促食欲药物要求，标为待确认',
        req: '档案关注癌性厌食与早饱药物干预研究'
      })
    } else if (prefSubtype === 'cachexia_multimodal_ons') {
      var mOns = /menac|multimodal|exercise|sarcopenia|epa|oral\s+nutritional|\bons\b|多模式|抗阻|肌少症|鱼油/i.test(haystack)
      out.push({
        state: mOns ? '✓' : '?',
        label: '登记词条涉及多模式干预（含 EPA 高蛋白 ONS + 抗阻运动 + 抗炎）保留瘦体重与肌力',
        hard: false,
        got: mOns ? '标题/适应症含多模式营养、EPA ONS、抗阻运动或肌少症词条' : '快照摘要未结构化标注多模式干预要求，标为待确认',
        req: '档案关注 ONS 联合抗阻运动与肌少症干预研究，以方案原文为准'
      })
    } else if (prefSubtype === 'cachexia_enteral_peg') {
      var mPeg = /enteral|gastrostomy|\bpeg\b|dysphagia|esophageal|esophagitis|peptide|refeeding|管饲|胃造瘘|吞咽困难|短肽|再喂养/i.test(haystack)
      out.push({
        state: mPeg ? '✓' : '?',
        label: '登记词条涉及食管/头颈放化疗吞咽困难、早期 PEG 胃造瘘/肠内短肽通路与再喂养护航',
        hard: false,
        got: mPeg ? '标题/适应症含 PEG、肠内营养、短肽或吞咽困难词条' : '快照摘要未结构化标注肠内管饲通路要求，标为待确认',
        req: '档案关注吞咽梗阻与早期 PEG/肠内营养通路研究'
      })
    }

    /* ⑤ 招募状态（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当前招募与入排资格（待核官方登记页）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态一律未核实，条目无法结构化替代入排审核，标为待确认，需核方案原文 · 快照 2026-11-28）',
      req: '实时在招且符合全部体重丢失率、原发灶、KPS/ECOG 与肝肾电解质入排标准——以 ClinicalTrials.gov 官方登记页与主诊医师核实为准'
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
