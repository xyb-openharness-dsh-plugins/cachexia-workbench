/* 小营宝 CachexPal · 恶病质/营养不良（Cancer Cachexia & Malnutrition · CX-012）演示数据（prototypes/v0.1 & SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 临床审核；以下双档案（赵德明、孙雅琴）均为高度贴合 ESMO 2021 / ESPEN 2021 / GLIM / PG-SGA 指南的虚构合成随访示例。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-28'

  var METRIC_GROUPS = [
    { key: 'weight_body_comp', title: '1. 体重丢失率与体成分核心' },
    { key: 'pgsga_intake_targets', title: '2. PG-SGA 自评与每日蛋白能量打卡' },
    { key: 'anorexia_appetite', title: '3. 厌食、早饱与进食症状追踪' },
    { key: 'sarcopenia_muscle', title: '4. 肌少症、肌肉量与躯体功能' },
    { key: 'ons_enteral_tolerance', title: '5. ONS 口服营养、肠内通路与胃肠耐受' },
    { key: 'systemic_inflammation', title: '6. 全身炎症反应与恶病质驱动' },
    { key: 'visceral_protein_anemia', title: '7. 内脏蛋白、造血与营养储备' },
    { key: 'refeeding_electrolytes', title: '8. 再喂养综合征电解质安全防线' },
    { key: 'qol_activity_rehab', title: '9. 体力状态与日常活动能力' }
  ]

  var METRIC_DEFS = [
    /* 组 1：体重丢失率与体成分核心 */
    {
      key: 'BODY_WEIGHT_KG',
      title: '晨起空腹体重',
      shortTitle: '空腹体重',
      category: 'weight_body_comp',
      unit: 'kg',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c6e58',
      ctcaeTerm: 'Weight loss',
      note: '固定每周 2–3 次晨起排便后穿单衣称重，需与腹水/水肿情况一并核对以排除“隐性掉肉”。'
    },
    {
      key: 'WEIGHT_LOSS_6M_PCT',
      title: '6 个月非自愿体重丢失率',
      shortTitle: '6月丢重率',
      category: 'weight_body_comp',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: 'Weight loss',
      note: 'ESMO 2021 / Fearon 核心阈值：6 个月丢重 >5%（或 BMI <20 伴 >2%）即提示需临床营养科正式介入。'
    },
    {
      key: 'BMI',
      title: '体质指数（BMI）',
      shortTitle: 'BMI指数',
      category: 'weight_body_comp',
      unit: 'kg/m²',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: null,
      note: '亚洲成人正常参考 18.5–23.9 kg/m²；<20.0 伴 >2% 丢重达到恶病质警戒，高 BMI 者仍可能合并肌少性肥胖。'
    },

    /* 组 2：PG-SGA 自评与每日蛋白能量打卡 */
    {
      key: 'PGSGA_SCORE',
      title: 'PG-SGA 患者主观整体营养评估总分',
      shortTitle: 'PG-SGA评分',
      category: 'pgsga_intake_targets',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b7791f',
      ctcaeTerm: null,
      note: '0–1 常规随访 · 2–3 饮食宣教 · 4–8 营养师与症状介入 · ≥9 急需强化症状管理与临床营养支持。'
    },
    {
      key: 'DAILY_ENERGY_KCAL_KG',
      title: '每日实际热量摄入（膳食 + ONS/管饲）',
      shortTitle: '每日热量',
      category: 'pgsga_intake_targets',
      unit: 'kcal/kg/d',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: 'ESPEN 2021 肿瘤营养常规目标 25–30 kcal/kg/d；极重度营养不良重启喂养前 5 天需按医嘱低热量阶梯递增。'
    },
    {
      key: 'DAILY_PROTEIN_G_KG',
      title: '每日实际蛋白质摄入',
      shortTitle: '每日蛋白',
      category: 'pgsga_intake_targets',
      unit: 'g/kg/d',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e5a8a',
      ctcaeTerm: null,
      note: 'ESPEN 肿瘤患者蛋白目标 1.2–1.5 g/kg/d（肾功正常前提），优先优质蛋白与含亮氨酸/乳清蛋白制剂。'
    },

    /* 组 3：厌食、早饱与进食症状追踪 */
    {
      key: 'FAACT_ACS_SCORE',
      title: 'FAACT-A/CS 厌食与恶病质量表得分',
      shortTitle: 'FAACT食欲分',
      category: 'anorexia_appetite',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: 'Anorexia',
      note: '总分 0–48 分（分数越高食欲越好）；≤37 分（或 ≤30 分）常作为临床试验与门诊显著厌食追踪基线。'
    },
    {
      key: 'ANOREXIA_EARLY_SATIETY_GRADE',
      title: '厌食与早饱症状分级（0–3 级）',
      shortTitle: '厌食早饱分级',
      category: 'anorexia_appetite',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#d97706',
      ctcaeTerm: 'Anorexia',
      note: '离散散点（0–3 级）：0=进食正常 · 1=轻度纳差未明显减量 · 2=明显早饱进食减半需 ONS · 3=重度厌食伴显著体重丢失或需管饲。'
    },

    /* 组 4：肌少症、肌肉量与躯体功能 */
    {
      key: 'HANDGRIP_KG',
      title: '优势手电子握力（HGS）',
      shortTitle: '优势手握力',
      category: 'sarcopenia_muscle',
      unit: 'kg',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#3182ce',
      ctcaeTerm: 'Muscle weakness',
      note: 'AWGS 2019 肌力下降警戒：男性 <28.0 kg、女性 <18.0 kg；建议同侧坐位测 2 次取最大值纵向比对。'
    },
    {
      key: 'CALF_CIRC_CM',
      title: '非水肿小腿最大周径（小腿围）',
      shortTitle: '小腿围',
      category: 'sarcopenia_muscle',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c7a7b',
      ctcaeTerm: null,
      note: 'AWGS 2019 肌少症筛查警戒：男性 <34.0 cm、女性 <33.0 cm；下肢水肿明显时须备注避免高估肌肉量。'
    },
    {
      key: 'L3_SMI',
      title: '腹部 CT 第三腰椎骨骼肌指数（L3-SMI）',
      shortTitle: 'CT L3-SMI',
      category: 'sarcopenia_muscle',
      unit: 'cm²/m²',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#5a67d8',
      ctcaeTerm: null,
      note: '复用复查腹部 CT 的第三腰椎层面骨骼肌面积/身高²，无额外辐射即可精准追踪隐性肌肉丢失。'
    },
    {
      key: 'SARCOPENIA_FUNCTION_GRADE',
      title: '肌少症与起立行走功能分级（0–3 级）',
      shortTitle: '肌少症分级',
      category: 'sarcopenia_muscle',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#6b4c9a',
      ctcaeTerm: 'Muscle weakness',
      note: '离散散点（0–3 级）：0=肌力步速正常 · 1=SARC-F≥4 轻度乏力 · 2=五次起坐>12s 或握力/肌量低于阈值 · 3=重度肌少症需扶行。'
    },

    /* 组 5：ONS 口服营养、肠内通路与胃肠耐受 */
    {
      key: 'ONS_DAILY_KCAL',
      title: '每日 ONS / 肠内制剂补充热量',
      shortTitle: 'ONS/管饲热量',
      category: 'ons_enteral_tolerance',
      unit: 'kcal/d',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: null,
      note: '餐间小口慢饮高能量高蛋白 ONS（400–600 kcal/d）或 PEG/鼻肠管泵注（1200–1600 kcal/d），记录真实喝完/泵完量。'
    },
    {
      key: 'GI_TOLERANCE_GRADE',
      title: '胃肠耐受与吞咽/管饲反应分级（0–3 级）',
      shortTitle: '胃肠耐受分级',
      category: 'ons_enteral_tolerance',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#e53e3e',
      ctcaeTerm: 'Dysphagia / Diarrhea',
      note: '离散散点（0–3 级）：0=耐受良好无腹胀腹泻 · 1=轻度腹胀稀便 · 2=中度恶心腹泻或吞咽痛需调速/换短肽 · 3=重度梗阻/呛咳/不耐受须就医。'
    },

    /* 组 6：全身炎症反应与恶病质驱动 */
    {
      key: 'CRP',
      title: 'C 反应蛋白（CRP · mGPS 炎症轴）',
      shortTitle: 'CRP炎症',
      category: 'systemic_inflammation',
      unit: 'mg/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#c53030',
      ctcaeTerm: null,
      note: '正常 <5.0 mg/L；>10.0 mg/L 为改良格拉斯哥预后评分（mGPS）炎症阳性项，反映恶病质高分解代谢驱动。'
    },
    {
      key: 'NLR',
      title: '中性粒细胞/淋巴细胞比值（NLR）',
      shortTitle: '炎症比NLR',
      category: 'systemic_inflammation',
      unit: '比值',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#9c4221',
      ctcaeTerm: null,
      note: '由血常规客观计算，常用于纵向观察全身炎症反应与肿瘤控制后代谢负荷缓解趋势。'
    },

    /* 组 7：内脏蛋白、造血与营养储备 */
    {
      key: 'SERUM_ALBUMIN',
      title: '血清白蛋白（ALB）',
      shortTitle: '白蛋白ALB',
      category: 'visceral_protein_anemia',
      unit: 'g/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: 'Hypoalbuminemia',
      note: '正常 35.0–50.0 g/L；半衰期约 20 天，易受炎症与水肿稀释影响，须与 CRP 与前白蛋白联合解读。'
    },
    {
      key: 'PREALBUMIN',
      title: '血清前白蛋白（PA）',
      shortTitle: '前白蛋白PA',
      category: 'visceral_protein_anemia',
      unit: 'mg/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0b7285',
      ctcaeTerm: null,
      note: '正常 200–400 mg/L；半衰期仅 2–3 天，是评估近期 1–2 周蛋白能量干预是否见效的灵敏客观窗口。'
    },
    {
      key: 'HB',
      title: '血红蛋白浓度（Hb）',
      shortTitle: '血红蛋白Hb',
      category: 'visceral_protein_anemia',
      unit: 'g/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#805ad5',
      ctcaeTerm: 'Anemia',
      note: '正常 115–160 g/L；同时关注铁蛋白、叶酸与维生素 B12 等造血原料储备。'
    },

    /* 组 8：再喂养综合征电解质安全防线 */
    {
      key: 'SERUM_PHOSPHATE',
      title: '血清无机磷（再喂养综合征首防线）',
      shortTitle: '血磷(再喂养)',
      category: 'refeeding_electrolytes',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b7791f',
      ctcaeTerm: 'Hypophosphatemia',
      note: '正常 0.85–1.51 mmol/L；重度营养不良重启喂养初期跌破 <0.81 mmol/L 为再喂养低磷预警，须即刻核对补磷与维生素 B1。'
    },
    {
      key: 'SERUM_POTASSIUM',
      title: '血清钾（K⁺）',
      shortTitle: '血钾K⁺',
      category: 'refeeding_electrolytes',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#975a16',
      ctcaeTerm: 'Hypokalemia',
      note: '正常 3.50–5.30 mmol/L；反复呕吐腹泻或再喂养期低钾可诱发心律失常与肌无力。'
    },
    {
      key: 'SERUM_MAGNESIUM',
      title: '血清镁（Mg²⁺）',
      shortTitle: '血镁Mg²⁺',
      category: 'refeeding_electrolytes',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#744210',
      ctcaeTerm: 'Hypomagnesemia',
      note: '正常 0.75–1.02 mmol/L；低镁常与难治性低钾并存，启动肠内/肠外营养时需同步复核。'
    },

    /* 组 9：体力状态与日常活动能力 */
    {
      key: 'ECOG_KPS_SCORE',
      title: 'KPS 卡氏功能状态评分',
      shortTitle: 'KPS体力分',
      category: 'qol_activity_rehab',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c6e58',
      ctcaeTerm: null,
      note: '0–100 分（10 分一档）：≥80 正常活动无明显症状 · 70 生活自理 · ≤50 需较多照护协助。'
    }
  ]

  function buildSeries(dates, phases, org, map) {
    var out = []
    var defMap = {}
    for (var i = 0; i < METRIC_DEFS.length; i++) defMap[METRIC_DEFS[i].key] = METRIC_DEFS[i]
    Object.keys(map).forEach(function (k) {
      var spec = map[k]
      var def = defMap[k] || {}
      for (var j = 0; j < dates.length; j++) {
        out.push({
          metricKey: k,
          date: dates[j],
          carePhase: phases[j],
          value: spec.vals[j],
          unit: def.unit || '',
          refLow: spec.refLow != null ? spec.refLow : null,
          refHigh: spec.refHigh != null ? spec.refHigh : null,
          method: spec.method || '标准检验/自评',
          org: org,
          note: (spec.notes && spec.notes[j]) || ''
        })
      }
    })
    return out
  }

  var DATES_A = ['2026-06-15', '2026-07-13', '2026-08-18', '2026-10-12', '2026-11-20']
  var PHASES_A = ['恶病质营养基线建档', '第4周（再喂养低磷护航）', '第8周（EPA-ONS+奥氮平起效）', '满4月（体重止跌回升）', '满5月（稳态维持随访）']

  var DATES_B = ['2026-06-20', '2026-07-18', '2026-08-22', '2026-10-16', '2026-11-22']
  var PHASES_B = ['吞咽梗阻与重度消瘦基线', 'PEG置管阶梯起步第4周', '放化疗期全量短肽泵注', '放疗后黏膜愈合经口过渡', '满5月（口服+ONS稳定）']

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT05546476',
      recordId: 'CTGOV:NCT05546476',
      title: 'Ponsegromab（抗 GDF-15 单克隆抗体）用于肺癌/胰腺癌/结直肠癌恶病质患者体重与体力改善 II 期随机研究',
      fullTitle: 'A Phase 2 Randomized Study to Assess the Safety and Efficacy of Ponsegromab (Anti-GDF-15 Monoclonal Antibody) in Patients With Cancer Cachexia and Elevated GDF-15',
      conditions: ['Cancer Cachexia', 'Anorexia-Cachexia Syndrome', 'Unintentional Weight Loss', 'Pancreatic Cancer / NSCLC / Colorectal Cancer'],
      interventions: ['Ponsegromab 100 / 200 / 400 mg SC Q4W', 'Placebo'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isCachexiaSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT05546476',
      summary: '纳入伴血清 GDF-15 升高及显著非自愿体重丢失（6 个月 >5% 或 BMI <20 伴 >2%）的实体瘤恶病质患者，评估体重增加、FAACT 食欲评分与日常活动量改善。'
    },
    {
      nctId: 'NCT03743064',
      recordId: 'CTGOV:NCT03743064',
      title: 'Anamorelin（口服胃饥饿素受体激动剂，SCALA-1）用于非小细胞肺癌相关恶病质瘦体重与食欲改善 III 期研究',
      fullTitle: 'A Randomized, Double-Blind, Placebo-Controlled Phase 3 Study of Anamorelin HCl for the Treatment of Malignancy-Associated Weight Loss and Anorexia in Patients With Advanced NSCLC (SCALA-1)',
      conditions: ['Cancer Cachexia', 'Malignancy-Associated Weight Loss', 'Anorexia', 'Non-Small Cell Lung Cancer'],
      interventions: ['Anamorelin HCl 100 mg PO QD × 24 weeks', 'Placebo'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isCachexiaSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03743064',
      summary: '针对 BMI <20 或 6 个月体重丢失 >5% 伴 FAACT-A/CS 显著厌食的晚期 NSCLC 恶病质患者，评估瘦体重（LBM）、体重及厌食症状复合终点。'
    },
    {
      nctId: 'NCT04675021',
      recordId: 'CTGOV:NCT04675021',
      title: '低剂量奥氮平（Olanzapine 2.5 mg qd）对比安慰剂用于晚期实体瘤厌食与恶病质体重增加 III 期随机研究',
      fullTitle: 'Low-Dose Olanzapine (2.5 mg Daily) Versus Placebo for Chemotherapy-Related Anorexia and Cancer Cachexia in Patients With Advanced Solid Tumors',
      conditions: ['Cancer-Related Anorexia', 'Cancer Cachexia', 'Malnutrition During Chemotherapy'],
      interventions: ['Olanzapine 2.5 mg PO QHS × 12 weeks', 'Placebo'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isCachexiaSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT04675021',
      summary: '纳入胃癌、胰腺癌、肺癌等化疗期伴明显厌食/早饱与体重下降患者，证实低剂量奥氮平 2.5 mg/d 可显著提高体重增幅 ≥5% 比例与食欲评分且镇静耐受可控。'
    },
    {
      nctId: 'NCT02330926',
      recordId: 'CTGOV:NCT02330926',
      title: 'MENAC 多模式恶病质干预（含 EPA 鱼油 ONS + 抗炎药 + 居家抗阻运动）对比标准治疗 III 期随机研究',
      fullTitle: 'Multimodal Exercise, Nutrition and Anti-inflammatory Medication for Cachexia (MENAC): A Randomized Phase III Trial in Patients With Lung or Pancreatic Cancer',
      conditions: ['Cancer Cachexia', 'Sarcopenia', 'Multimodal Nutritional Support', 'Pancreatic Cancer / Lung Cancer'],
      interventions: ['EPA-Enriched High-Protein ONS + Ibuprofen + Home-Based Resistance Exercise', 'Standard Oncology Care'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isCachexiaSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT02330926',
      summary: '在启动化疗的胰腺癌与肺癌患者中整合高蛋白含 EPA 口服营养补充剂（ONS）、居家抗阻训练与全身抗炎策略，评估 6 周体重稳定与肌肉量保留。'
    },
    {
      nctId: 'NCT04803305',
      recordId: 'CTGOV:NCT04803305',
      title: '抗 GDF-15 抗体联合临床营养支持用于消化道恶性肿瘤合并恶病质与肌少症多中心临床研究',
      fullTitle: 'Multicenter Study of GDF-15 Neutralization Combined With Structured Clinical Nutrition in Gastrointestinal Cancer Cachexia and Sarcopenia',
      conditions: ['Gastrointestinal Cancer Cachexia', 'Sarcopenia', 'Malnutrition', 'PG-SGA >= 4'],
      interventions: ['Anti-GDF-15 Antibody + Structured High-Protein ONS / Enteral Nutrition'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isCachexiaSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT04803305',
      summary: '聚焦胃癌、食管癌、胰腺癌伴 PG-SGA ≥4 分及 CT L3-SMI 肌少症患者，联合 GDF-15 靶向干预与结构化蛋白能量营养支持，追踪体重、握力与生活质量。'
    },
    {
      nctId: 'NCT03670030',
      recordId: 'CTGOV:NCT03670030',
      title: '食管癌/头颈癌放化疗期早期经皮胃造瘘（PEG）/肠内营养联合高蛋白短肽对比常规饮食多中心前瞻研究',
      fullTitle: 'Early Percutaneous Endoscopic Gastrostomy (PEG) and Peptide-Based Enteral Nutrition Versus Routine Dietary Counseling During Chemoradiotherapy for Esophageal and Head-Neck Cancer',
      conditions: ['Esophageal Cancer Malnutrition', 'Dysphagia and Radiation Esophagitis', 'Enteral Nutrition / PEG Tube', 'Refeeding Syndrome Monitoring'],
      interventions: ['Prophylactic/Early PEG Tube + High-Protein Peptide Enteral Formula (25-30 kcal/kg/d)', 'Standard Oral Dietary Counseling'],
      studyType: 'OBSERVATIONAL',
      phase: 'PROSPECTIVE',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isCachexiaSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03670030',
      summary: '追踪食管癌/头颈癌同步放化疗伴吞咽疼痛与放射性食管炎患者的早期 PEG 管饲介入时机、再喂养电解质（磷/钾/镁）安全护航、放疗完成率与体重保留率。'
    }
  ]

  var profiles = [
    {
      id: 'profile-a',
      name: '赵德明（模拟档案 A）',
      ageYears: 64,
      tag: '64岁男 · 胰腺体尾部癌III期 · 6月减重11.8% BMI 18.6 · EPA高蛋白ONS+胰酶+低剂量奥氮平',
      headline: '胰腺体尾部腺癌 mFOLFIRINOX 化疗期伴显著厌食早饱与脂肪泻，6 个月体重由 63.7 kg 降至 56.2 kg（丢重 11.8%，PG-SGA 13 分）；经营养科 MDT 介入高蛋白含 EPA 鱼油 ONS + 胰酶随餐替代 + 低剂量奥氮平 2.5 mg qn 及居家弹力带抗阻训练，度过第 4 周轻度低磷再喂养预警后，体重稳步回升至 59.6 kg，PG-SGA 降至 5 分，握力回升至 28.6 kg。',
      anchorDate: '2026-06-15',
      anchorLabel: '胰腺癌恶病质多模式营养支持启治',
      actionPlan: '【临床营养科与肿瘤主诊医生原话照录】1）保持每日 5–6 顿少量多餐 + 餐间小口慢饮高蛋白含 EPA 口服营养补充剂（ONS，2 瓶/日共 600 kcal），维持每日总热量 ≥28 kcal/kg、蛋白 ≥1.35 g/kg；2）每餐及加餐严格随餐第一口服用胰酶肠溶胶囊以控脂肪泻；3）每周 3 次居家轻中度弹力带抗阻训练，如出现持续呕吐、脂肪泻加重或周丢重 >1.5 kg 提前复诊。',
      dashKeys: ['WEIGHT_LOSS_6M_PCT', 'PGSGA_SCORE', 'ANOREXIA_EARLY_SATIETY_GRADE', 'SARCOPENIA_FUNCTION_GRADE'],
      isDemo: true,
      cachexiaRecord: {
        assessedDate: '2026-06-15',
        primaryCancerText: '胰腺体尾部中分化导管腺癌 cT4N1M0 III 期（局部进展期），行 mFOLFIRINOX 转化化疗（已完成 6 周期），伴胰腺外分泌功能不全（PEI）',
        weightHistoryVerbatim: '身高 174 cm，6 个月前常态体重 63.7 kg；基线晨起空腹体重 56.2 kg（6 个月非自愿体重丢失 7.5 kg，丢失率 11.8%，基线 BMI 18.6 kg/m²）',
        cachexiaStageVerbatim: 'ESMO 2021 / Fearon 病历原话：符合癌症恶病质期（6 个月非自愿体重丢失 >5% 且 BMI <20 伴肌肉量减少与高 CRP 炎症负荷）',
        subtypeLabel: '胰腺癌恶病质（EPA 高蛋白 ONS + 胰酶 + 低剂量奥氮平 + 抗阻康复）',
        glimVerbatimText: 'GLIM 原话记录：表现型（6 月丢重 11.8% >10% + CT L3-SMI 39.2 cm²/m² 低于男性阈值）+ 病因型（经口摄入 <50% 需求 >2 周 + CRP 28.4 mg/L 系统性炎症）',
        pgsgaVerbatimText: 'PG-SGA 初始总分 = 13 分（体重下降 + 进食明显减少 + 早饱/厌食/轻度腹泻症状 + 握力与小腿围下降），临床营养师定为需强化多模式介入',
        sarcopeniaImagingText: '基线腹部增强 CT 第三腰椎骨骼肌指数 L3-SMI = 39.2 cm²/m²（男性参考低限 43.0），优势手握力 24.0 kg（<28 kg），小腿围 32.4 cm（<34 cm）',
        nutritionRouteText: '胃肠道解剖通畅无机械性梗阻：首选经口强化膳食 + 高能量密度高蛋白含 EPA（2.0 g/d）口服营养补充剂（ONS），同步监测再喂养血磷/钾/镁',
        assessmentOrg: '示范中心医院 · 临床营养科与胰腺肿瘤 MDT',
        reportRef: 'NUT-2026-0615-01 / CT-L3SMI-2026-0614'
      },
      nutritionAssessments: [
        { assessedOn: '2026-06-15', timepointLabel: '营养基线建档', bodyWeightKg: 56.2, weightLoss6mPct: 11.8, pgsgaScore: 13, anorexiaEarlySatietyGrade: 2, handgripKg: 24.0, sarcopeniaFunctionGrade: 2, prealbuminMgl: 128, reportNoteVerbatim: '明显早饱与餐后油花便，每日实际热量仅 16.5 kcal/kg，启动 EPA 高蛋白 ONS 阶梯加量与胰酶替代', labOrg: '示范中心医院临床营养科' },
        { assessedOn: '2026-07-13', timepointLabel: '第4周复评', bodyWeightKg: 56.6, weightLoss6mPct: 11.1, pgsgaScore: 10, anorexiaEarlySatietyGrade: 2, handgripKg: 24.8, sarcopeniaFunctionGrade: 2, prealbuminMgl: 158, reportNoteVerbatim: '体重初步止跌；血磷一度降至 0.74 mmol/L 触发再喂养低磷预警，及时口服补磷+维生素 B1 后 5 天恢复正常', labOrg: '示范中心医院临床营养科' },
        { assessedOn: '2026-08-18', timepointLabel: '第8周复评', bodyWeightKg: 57.8, weightLoss6mPct: 9.3, pgsgaScore: 8, anorexiaEarlySatietyGrade: 1, handgripKg: 26.2, sarcopeniaFunctionGrade: 1, prealbuminMgl: 192, reportNoteVerbatim: '加用低剂量奥氮平 2.5 mg qn 后厌食明显缓解，每日热量升至 26.8 kcal/kg，脂肪泻基本消失', labOrg: '示范中心医院临床营养科' },
        { assessedOn: '2026-10-12', timepointLabel: '满4月复评', bodyWeightKg: 58.9, weightLoss6mPct: 7.5, pgsgaScore: 6, anorexiaEarlySatietyGrade: 1, handgripKg: 27.5, sarcopeniaFunctionGrade: 1, prealbuminMgl: 214, reportNoteVerbatim: '复查腹部 CT 示 L3-SMI 回升至 42.1 cm²/m²，未再继续掉肌，坚持每周 3 次弹力带训练', labOrg: '示范中心医院临床营养科' },
        { assessedOn: '2026-11-20', timepointLabel: '满5月稳态随访', bodyWeightKg: 59.6, weightLoss6mPct: 5.4, pgsgaScore: 5, anorexiaEarlySatietyGrade: 0, handgripKg: 28.6, sarcopeniaFunctionGrade: 0, prealbuminMgl: 226, reportNoteVerbatim: '空腹体重较最低点净增 +3.4 kg，握力重回 ≥28 kg 安全线，PG-SGA 降至 5 分，顺利完成第 6 周期化疗', labOrg: '示范中心医院临床营养科' }
      ],
      treatments: [
        {
          courseKind: 'ons_high_protein_oral',
          title: '高蛋白含 EPA 鱼油 ONS（400→600 kcal/d）',
          regimenText: '肿瘤专用高能量密度高蛋白口服营养补充剂（含 EPA 2.0 g/d、乳清蛋白与支链氨基酸），餐间及睡前分次小口慢饮，第 1 周 1 瓶过渡至 2 瓶/日',
          startDate: '2026-06-15',
          endDate: null,
          doseAdjustCnt: 2,
          cycleCount: 22,
          cumulativeNote: '每日稳定贡献 600 kcal 与 36 g 优质蛋白，耐受良好无腹泻',
          statusText: '进行中',
          org: '示范中心医院临床营养科'
        },
        {
          courseKind: 'appetite_anti_cachexia_rx',
          title: '胰酶肠溶胶囊随餐 + 低剂量奥氮平 2.5mg qn',
          regimenText: '胰酶肠溶胶囊 30,000–45,000 U 随主餐第一口服用纠正胰腺外分泌不全；加用低剂量奥氮平 2.5 mg 睡前口服改善癌性厌食与早饱（原话医嘱照录）',
          startDate: '2026-07-01',
          endDate: '2026-10-15',
          doseAdjustCnt: 1,
          cycleCount: 15,
          cumulativeNote: 'FAACT 食欲分由 22 分升至 38 分，大便成形油花消失，无明显日间嗜睡',
          statusText: '已完成',
          org: '示范中心医院肿瘤内科'
        },
        {
          courseKind: 'resistance_exercise_rehab',
          title: '居家弹力带抗阻训练 + 餐后蛋白协同',
          regimenText: '体重止跌且血磷稳定后启动每周 3 次、每次 20 分钟弹力带坐姿划船/深蹲起坐训练，训练后 30 分钟内补充高蛋白 ONS',
          startDate: '2026-08-18',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 14,
          cumulativeNote: '优势手握力由 24.0 kg 升至 28.6 kg，CT L3-SMI 由 39.2 升至 42.8 cm²/m²',
          statusText: '进行中',
          org: '示范中心医院康复医学科'
        }
      ],
      labs: buildSeries(DATES_A, PHASES_A, '示范中心医院检验科/临床营养科', {
        BODY_WEIGHT_KG: { vals: [56.2, 56.6, 57.8, 58.9, 59.6], refLow: 58.0, refHigh: 72.0, method: '晨起空腹称重', notes: ['较6月前丢失7.5kg', '体重止跌', '稳步回升+1.6kg', '持续增长', '净增+3.4kg'] },
        WEIGHT_LOSS_6M_PCT: { vals: [11.8, 11.1, 9.3, 7.5, 5.4], refLow: 0, refHigh: 5.0, method: '6个月体重丢失率计算', notes: ['>10% 重度丢失', '止跌企稳', '丢失率收窄', '收窄至7.5%', '趋近5%边界'] },
        BMI: { vals: [18.6, 18.7, 19.1, 19.5, 19.7], refLow: 18.5, refHigh: 23.9, method: '体重/身高²', notes: ['低BMI<20警戒', '平稳', '回升', '接近20', '19.7稳态'] },
        PGSGA_SCORE: { vals: [13, 10, 8, 6, 5], refLow: 0, refHigh: 3, method: 'PG-SGA 患者自评+营养师复核', notes: ['≥9 急需强化介入', '降至10分', '降至8分中度', '降至6分', '降至5分稳步改善'] },
        DAILY_ENERGY_KCAL_KG: { vals: [16.5, 22.0, 26.8, 28.5, 29.2], refLow: 25.0, refHigh: 30.0, method: '3日膳食+ONS打卡折算', notes: ['不足需求60%', '再喂养阶梯过渡', '跨过25kcal/kg达标线', '稳定达标', '达标29.2'] },
        DAILY_PROTEIN_G_KG: { vals: [0.78, 1.12, 1.32, 1.40, 1.44], refLow: 1.20, refHigh: 1.50, method: '每日蛋白打卡折算', notes: ['蛋白严重不足', '逐步加量', '达标≥1.2g/kg', '理想高蛋白窗', '1.44g/kg达标'] },
        FAACT_ACS_SCORE: { vals: [22, 27, 34, 38, 40], refLow: 38, refHigh: 48, method: 'FAACT-A/CS 12题量表', notes: ['显著厌食早饱', '轻度改善', '奥氮平起效', '突破37分阈值', '食欲平稳'] },
        ANOREXIA_EARLY_SATIETY_GRADE: { vals: [2, 2, 1, 1, 0], refLow: 0, refHigh: 0, method: '症状离散分级', notes: ['2级 吃两口即饱胀', '2级 偶有早饱', '1级 轻度纳差可完成5餐', '1级 偶尔纳差', '0级 进食规律'] },
        HANDGRIP_KG: { vals: [24.0, 24.8, 26.2, 27.5, 28.6], refLow: 28.0, refHigh: 46.0, method: '电子握力计（右手2次最大值）', notes: ['<28kg 肌力下降', '止跌', '抗阻训练起步', '接近28kg', '重回≥28kg正常线'] },
        CALF_CIRC_CM: { vals: [32.4, 32.6, 33.1, 33.6, 34.1], refLow: 34.0, refHigh: 40.0, method: '坐位小腿最大周径', notes: ['<34cm 肌少症警戒', '企稳', '缓慢回升', '接近34cm', '重回34.1cm'] },
        L3_SMI: { vals: [39.2, 39.5, 40.8, 42.1, 42.8], refLow: 43.0, refHigh: 60.0, method: '腹部增强CT L3层面测算', notes: ['肌少症影像基线', '稳定未流失', '肌肉量止跌', '显著回升', '趋近43正常限'] },
        SARCOPENIA_FUNCTION_GRADE: { vals: [2, 2, 1, 1, 0], refLow: 0, refHigh: 0, method: 'SARC-F+五次起坐分级', notes: ['2级 五次起坐14.8s', '2级 起坐13.5s', '1级 起坐11.4s', '1级 日常步行30分钟', '0级 肌力功能恢复'] },
        ONS_DAILY_KCAL: { vals: [150, 400, 600, 600, 600], refLow: 400, refHigh: 600, method: 'ONS瓶数每日核对', notes: ['初试半瓶', '每日1.5瓶过渡', '稳定2瓶含EPA', '依从率95%', '稳定2瓶'] },
        GI_TOLERANCE_GRADE: { vals: [2, 1, 1, 0, 0], refLow: 0, refHigh: 0, method: '胃肠耐受离散分级', notes: ['2级 脂肪泻腹胀', '1级 胰酶后大便明显好转', '1级 偶有轻微腹胀', '0级 耐受良好', '0级 耐受良好'] },
        CRP: { vals: [28.4, 18.2, 11.4, 7.6, 5.8], refLow: 0, refHigh: 5.0, method: '免疫比浊法', notes: ['>10 高炎症驱动', '炎症回落', '持续回落', '降至<10', '接近正常'] },
        NLR: { vals: [4.60, 3.85, 3.10, 2.65, 2.38], refLow: 1.0, refHigh: 3.0, method: '血常规中性/淋巴比值' },
        SERUM_ALBUMIN: { vals: [33.4, 34.8, 36.6, 38.4, 39.5], refLow: 35.0, refHigh: 50.0, method: '生化肝功', notes: ['<35 低白蛋白', '临界回升', '恢复>35正常', '稳定', '39.5良好'] },
        PREALBUMIN: { vals: [128, 158, 192, 214, 226], refLow: 200, refHigh: 400, method: '免疫透射比浊', notes: ['明显偏低', '2周即显改善信号', '快速回升', '恢复>200正常', '226良好'] },
        HB: { vals: [104, 108, 114, 118, 122], refLow: 120, refHigh: 160, method: '血常规' },
        SERUM_PHOSPHATE: { vals: [0.92, 0.74, 1.04, 1.12, 1.15], refLow: 0.85, refHigh: 1.51, method: '生化电解质', notes: ['基线正常', '跌破<0.81再喂养低磷预警！及时补磷+B1', '补磷后恢复正常', '平稳', '平稳'] },
        SERUM_POTASSIUM: { vals: [3.62, 3.45, 3.98, 4.15, 4.20], refLow: 3.50, refHigh: 5.30, method: '生化电解质', notes: ['正常偏低', '同步轻度低钾及时口服补钾', '正常', '正常', '正常'] },
        SERUM_MAGNESIUM: { vals: [0.78, 0.72, 0.84, 0.88, 0.89], refLow: 0.75, refHigh: 1.02, method: '生化电解质' },
        ECOG_KPS_SCORE: { vals: [60, 70, 70, 80, 80], refLow: 80, refHigh: 100, method: 'KPS卡氏功能评分', notes: ['乏力需协助', '生活自理改善', '可户外散步', '80分日常活动良好', '80分稳定'] }
      }),
      intakeEnergyLogs: [
        { loggedOn: '2026-07-13', energyKcalKg: 22.0, proteinGKg: 1.12, onsDailyKcal: 400, anorexiaGradeVal: 2, mealPatternNote: '少量多餐 5 顿（早中晚软饭+鸡蛋鱼肉，上下午各半瓶高蛋白 ONS），餐间小口慢饮避免胀肚', appetiteMedNote: '每餐第一口随餐服胰酶肠溶胶囊 30,000 U；低剂量奥氮平 2.5 mg 睡前口服第 2 周', org: '患者与家属打卡' },
        { loggedOn: '2026-11-20', energyKcalKg: 29.2, proteinGKg: 1.44, onsDailyKcal: 600, anorexiaGradeVal: 0, mealPatternNote: '规律 5 餐 + 每日 2 瓶含 EPA 高蛋白 ONS 全部喝完，主食肉蛋耐受良好', appetiteMedNote: '继续胰酶随餐维持；奥氮平已按主诊医生评估于 10 月平稳停用无反弹', org: '患者与家属打卡' }
      ],
      sarcopeniaMuscleLogs: [
        { loggedOn: '2026-06-15', handgripKg: 24.0, calfCircCm: 32.4, l3SmiVal: 39.2, sarcopeniaGradeVal: 2, kpsScore: 60, exerciseRehabNote: '基线五次起坐耗时 14.8 秒，暂以床边坐站与缓步为主，待热量达标后启动抗阻', org: '示范中心医院康复医学科' },
        { loggedOn: '2026-11-20', handgripKg: 28.6, calfCircCm: 34.1, l3SmiVal: 42.8, sarcopeniaGradeVal: 0, kpsScore: 80, exerciseRehabNote: '每周 3 次弹力带坐姿划船+靠墙静蹲 20 分钟，练后即喝 1 瓶 ONS，五次起坐缩至 9.8 秒', org: '患者自录与康复复评' }
      ],
      tubeGiCareLogs: [
        { assessedOn: '2026-06-15', accessTypeText: '经口膳食 + 高蛋白 ONS（无管饲通路）', giToleranceVal: 2, formulaRateNote: '初饮 ONS 偏快时轻度腹胀，改为室温 35–40℃、每次 50 mL 慢饮 20 分钟', tubeFlushSkinNote: '未置管', swallowAspirationNote: '吞咽通畅无呛咳，餐后油花便提示胰酶不足', org: '示范中心医院临床营养科' },
        { assessedOn: '2026-11-20', accessTypeText: '经口膳食 + 含 EPA 高蛋白 ONS', giToleranceVal: 0, formulaRateNote: '每日 2 瓶 ONS 完全耐受，大便每日 1 次成形无油花', tubeFlushSkinNote: '未置管', swallowAspirationNote: '吞咽顺畅无反酸早饱', org: '患者自录' }
      ],
      inflammationMetabolicLogs: [
        { loggedOn: '2026-07-13', crpMgl: 18.2, albuminGl: 34.8, prealbuminMgl: 158, phosphateMmol: 0.74, potassiumMmol: 3.45, magnesiumMmol: 0.72, refeedingGuardNote: '热量上调初期出现血磷 0.74 + 血钾 3.45 + 血镁 0.72 轻度再喂养偏移，立即按医嘱口服补磷/补钾/补镁并加维生素 B1 100 mg/d，暂停加量 3 天后电解质完全回正', org: '示范中心医院检验科' },
        { loggedOn: '2026-11-20', crpMgl: 5.8, albuminGl: 39.5, prealbuminMgl: 226, phosphateMmol: 1.15, potassiumMmol: 4.20, magnesiumMmol: 0.89, refeedingGuardNote: '前白蛋白与白蛋白双双回归正常，磷/钾/镁全程稳定在正常中段', org: '示范中心医院检验科' }
      ],
      meds: [
        { name: '肿瘤专用高蛋白含 EPA 口服营养补充剂（ONS）', schedule: '200 mL/瓶（300 kcal · 18 g 蛋白 · EPA 1.0 g），每日 2 瓶餐间小口慢饮', since: '2026-06-15', note: '不可替代正餐，建议上午 10 点与晚间睡前分次饮用' },
        { name: '胰酶肠溶胶囊（胰脂肪酶微粒）', schedule: '主餐 30,000–45,000 U、加餐 15,000 U，随第一口食物整粒吞服', since: '2026-06-18', note: '切勿嚼碎，忌用过热开水送服' }
      ],
      visitPrep: [
        { kind: 'question', content: '目前空腹体重已稳步回升至 59.6 kg（较最低点 +3.4 kg），前白蛋白 226 mg/L、握力 28.6 kg，下周期化疗期间是否继续维持每日 2 瓶含 EPA ONS，还是调整为 1–2 瓶弹性补充？', sourceRef: '满 5 月营养稳态复评', selectedForExport: true, addedOn: '2026-11-24' },
        { kind: 'checklist', content: '携带近 5 次晨起空腹体重曲线、PG-SGA 评分单、10 月腹部 CT L3-SMI 肌肉测算单及最新磷钾镁/前白蛋白化验单', sourceRef: '营养科复诊必带资料', selectedForExport: true, addedOn: '2026-11-24' }
      ],
      feelings: [
        { kind: 'eating_distress', notedOn: '2026-06-22', topic: '吃两口就顶到嗓子眼，看着老伴炖的汤很愧疚', body: '知道不吃就没力气扛化疗，可闻到油烟就反胃。老伴每天变着花样煲汤，我喝两口就咽不下，她背地里抹眼泪，我心里比胃还难受。后来营养师说不用硬灌油汤、改喝小瓶营养液，家里气氛才缓过来。', author: '患者', private: true },
        { kind: 'caregiver_burnout', notedOn: '2026-11-21', topic: '体重秤终于重回 59 公斤多，心里踏实了', body: '这五个月每天记热量和握力数字，看着它一点点爬回来，化疗副反应也轻了不少，全家都觉得坚持科学营养是对的。', author: '家属', private: true }
      ],
      reports: [
        { reportKey: 'RPT-A-01', title: '临床营养科首诊评估 + 腹部 CT L3-SMI 基线报告', kind: '临床营养评估 / CT L3-SMI', reportedOn: '2026-06-15', sourceState: '原件已登记', keyFinding: '6 个月体重丢失 11.8%，PG-SGA 13 分，L3-SMI 39.2 cm²/m²，CRP 28.4 mg/L，启动 EPA 高蛋白 ONS + 胰酶' },
        { reportKey: 'RPT-A-02', title: '再喂养第 4 周电解质（磷/钾/镁）预警与复查单', kind: '电解质与蛋白生化', reportedOn: '2026-07-13', sourceState: '原件已登记', keyFinding: '血磷 0.74 mmol/L、血钾 3.45 mmol/L 轻度再喂养下降，补磷补钾+维生素 B1 后 5 日恢复正常' },
        { reportKey: 'RPT-A-03', title: '满 5 月临床营养复评与肌力体成分汇总', kind: 'PG-SGA 与体成分', reportedOn: '2026-11-20', sourceState: '原件已登记', keyFinding: '体重 59.6 kg（+3.4 kg），PG-SGA 5 分，握力 28.6 kg，前白蛋白 226 mg/L，白蛋白 39.5 g/L' }
      ],
      docs: [
        { name: '2026-06-15_临床营养科首诊PG-SGA与L3SMI原件.pdf', docType: '营养评估原件', docDate: '2026-06-15', state: '已核对' },
        { name: '2026-07-13_再喂养磷钾镁化验与补液记录.pdf', docType: '检验原件', docDate: '2026-07-13', state: '已核对' },
        { name: '2026-11-20_满5月体成分与前白蛋白复查单.pdf', docType: '检验原件', docDate: '2026-11-20', state: '已核对' }
      ],
      hospitals: [
        { name: '示范中心医院', dept: '临床营养科 / 胰腺肿瘤内科 MDT 门诊', contact: '肿瘤临床营养专病团队' }
      ],
      savedTrials: [
        { nctId: 'NCT05546476', recordId: 'CTGOV:NCT05546476', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' },
        { nctId: 'NCT04675021', recordId: 'CTGOV:NCT04675021', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    },
    {
      id: 'profile-b',
      name: '孙雅琴（模拟档案 B）',
      ageYears: 58,
      tag: '58岁女 · 食管胸中段鳞癌同步放化疗 · 吞咽困难 · PEG 胃造瘘短肽肠内营养通路护航',
      headline: '局部晚期食管胸中段鳞癌同步放化疗期因肿瘤狭窄叠加 2–3 级放射性食管炎吞咽剧痛，6 个月体重由 52.0 kg 降至 45.2 kg（丢重 13.1%，BMI 17.6，PG-SGA 15 分）；早期行经皮内镜胃造瘘（PEG）置管，经 5 天低热量阶梯起步与维生素 B1/磷钾镁护航零再喂养事件，全量短肽泵注 1400 kcal/d 保障放化疗零中断，放疗后黏膜愈合顺利重启半流质+ONS，体重回升至 49.4 kg，白蛋白 40.5 g/L。',
      anchorDate: '2026-06-20',
      anchorLabel: '食管癌 PEG 胃造瘘置管与肠内营养启治',
      actionPlan: '【临床营养科与放疗科医生原话照录】1）目前经口软食+半流质已达每日 1000 kcal，配合 2 瓶高蛋白 ONS（600 kcal）即可满足目标，PEG 管每日早晚各用 30 mL 温开水脉冲冲管保持通畅，待下月胃镜复查确认食管通畅且经口稳定达标 ≥4 周后评估拔管；2）保持 PEG 造口周围皮肤清洁干燥，每次观察外固定刻度（当前 3.5 cm）无移位渗液；3）如再次出现吞咽梗阻、发烧或造口红肿渗液立即返院。',
      dashKeys: ['BODY_WEIGHT_KG', 'ONS_DAILY_KCAL', 'GI_TOLERANCE_GRADE', 'PREALBUMIN'],
      isDemo: true,
      cachexiaRecord: {
        assessedDate: '2026-06-20',
        primaryCancerText: '食管胸中段高-中分化鳞状细胞癌 cT3N1M0 III 期，行根治性同步放化疗（紫杉醇+顺铂联合调强放疗 50.4 Gy/28F）',
        weightHistoryVerbatim: '身高 160 cm，6 个月前常态体重 52.0 kg；基线晨起空腹体重 45.2 kg（6 个月非自愿体重丢失 6.8 kg，丢失率 13.1%，基线 BMI 17.6 kg/m²）',
        cachexiaStageVerbatim: 'ESMO 2021 / Fearon 病历原话：符合重度营养不良合并癌性恶病质（吞咽机械梗阻 + 放射性食管炎致经口摄入不足 30%）',
        subtypeLabel: '食管癌吞咽梗阻与放化疗营养不良（早期 PEG 胃造瘘短肽肠内营养通路）',
        glimVerbatimText: 'GLIM 原话记录：重度表现型（BMI 17.6 <18.5 + 6 月丢重 13.1% >10%）+ 病因型（食管狭窄与放射性黏膜炎致进食受限 >2 周）',
        pgsgaVerbatimText: 'PG-SGA 初始总分 = 15 分（重度体重丢失 + 仅能抿少许流质 + 吞咽剧痛/口腔黏膜痛），放疗前 MDT 果断评估建立 PEG 肠内通路',
        sarcopeniaImagingText: '基线腹部 CT L3-SMI = 31.8 cm²/m²（女性参考低限 34.0），优势手握力 15.6 kg（<18 kg），小腿围 30.2 cm（<33 cm）',
        nutritionRouteText: '【肠内营养通路原话】2026-06-22 内镜下顺利行经皮内镜胃造瘘（PEG，15Fr 硅胶管，外固定刻度 3.5 cm），放化疗期泵注短肽型肠内营养乳剂，放疗后黏膜愈合顺利过渡至经口半流质+高蛋白 ONS',
        assessmentOrg: '示范肿瘤中心 · 放疗科与临床营养科 MDT',
        reportRef: 'PEG-2026-0622-04 / NUT-2026-0620-08'
      },
      nutritionAssessments: [
        { assessedOn: '2026-06-20', timepointLabel: '吞咽梗阻基线', bodyWeightKg: 45.2, weightLoss6mPct: 13.1, pgsgaScore: 15, anorexiaEarlySatietyGrade: 3, handgripKg: 15.6, sarcopeniaFunctionGrade: 2, prealbuminMgl: 112, reportNoteVerbatim: '吞咽剧痛仅能抿温水，重度消瘦伴再喂养高风险；行 PEG 胃造瘘置管，前 5 天低热量起步+静滴维生素 B1', labOrg: '示范肿瘤中心临床营养科' },
        { assessedOn: '2026-07-18', timepointLabel: 'PEG阶梯第4周', bodyWeightKg: 46.0, weightLoss6mPct: 11.5, pgsgaScore: 11, anorexiaEarlySatietyGrade: 2, handgripKg: 16.4, sarcopeniaFunctionGrade: 2, prealbuminMgl: 164, reportNoteVerbatim: '短肽肠内泵注稳定升至 1200 kcal/d（80 mL/h），再喂养磷钾镁全程达标零并发症，放疗如期推进', labOrg: '示范肿瘤中心临床营养科' },
        { assessedOn: '2026-08-22', timepointLabel: '放化疗期全量泵注', bodyWeightKg: 47.4, weightLoss6mPct: 8.8, pgsgaScore: 8, anorexiaEarlySatietyGrade: 1, handgripKg: 17.5, sarcopeniaFunctionGrade: 1, prealbuminMgl: 204, reportNoteVerbatim: '全量短肽+整蛋白泵注 1400 kcal/d，同步放化疗全程零中断完成，造口皮肤干燥无渗液', labOrg: '示范肿瘤中心临床营养科' },
        { assessedOn: '2026-10-16', timepointLabel: '放疗后经口过渡', bodyWeightKg: 48.6, weightLoss6mPct: 6.5, pgsgaScore: 5, anorexiaEarlySatietyGrade: 1, handgripKg: 18.6, sarcopeniaFunctionGrade: 1, prealbuminMgl: 224, reportNoteVerbatim: '放射性食管炎愈合，顺利重启半流质软食经口进食，PEG 减量仅作晚间补充，握力突破 18 kg', labOrg: '示范肿瘤中心临床营养科' },
        { assessedOn: '2026-11-22', timepointLabel: '满5月口服+ONS稳定', bodyWeightKg: 49.4, weightLoss6mPct: 5.0, pgsgaScore: 4, anorexiaEarlySatietyGrade: 0, handgripKg: 19.4, sarcopeniaFunctionGrade: 0, prealbuminMgl: 238, reportNoteVerbatim: '纯经口软食 + 2 瓶高蛋白 ONS 稳定达标，体重较谷底净增 +4.2 kg，下月胃镜复查后评估拔除 PEG', labOrg: '示范肿瘤中心临床营养科' }
      ],
      treatments: [
        {
          courseKind: 'enteral_tube_peg_nj',
          title: 'PEG 胃造瘘置管 + 短肽型肠内营养泵注（阶梯至 1400 kcal/d）',
          regimenText: '2026-06-22 内镜下置入 15Fr PEG 胃造瘘管；前 5 天按 15 kcal/kg/d 低热卡慢速泵注（40 mL/h）配合维生素 B1 静滴及每日查磷钾镁防再喂养，逐步加量至短肽型 1400 kcal/d + 蛋白粉',
          startDate: '2026-06-22',
          endDate: '2026-10-15',
          doseAdjustCnt: 3,
          cycleCount: 16,
          cumulativeNote: '全程 0 堵管、0 造口感染、0 误吸肺炎，保障同步放化疗 28 次放疗零中断完成',
          statusText: '已完成',
          org: '示范肿瘤中心放疗科与营养科'
        },
        {
          courseKind: 'ons_high_protein_oral',
          title: '经口软食恢复 + 高蛋白 ONS 600 kcal/d 过渡（PEG 保留冲管）',
          regimenText: '放射性食管炎消退后恢复经口蒸蛋、鱼蓉粥、软面等半流质，餐间口服高蛋白 ONS 2 瓶/日（600 kcal/d），PEG 管每日早晚温水脉冲冲管备用至复查拔管',
          startDate: '2026-10-16',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 6,
          cumulativeNote: '纯经口+ONS 热量稳定 29.8 kcal/kg、蛋白 1.42 g/kg，体重升至 49.4 kg',
          statusText: '进行中',
          org: '示范肿瘤中心临床营养科'
        },
        {
          courseKind: 'resistance_exercise_rehab',
          title: '吞咽功能训练 + 居家轻量抗阻步行',
          regimenText: '放疗结束后启动吞咽肌群冷刺激训练与每日 25 分钟缓步+弹力带轻抗阻练习',
          startDate: '2026-09-01',
          endDate: null,
          doseAdjustCnt: 0,
          cycleCount: 12,
          cumulativeNote: '握力由 15.6 kg 升至 19.4 kg（恢复 ≥18 kg 女性正常线）',
          statusText: '进行中',
          org: '示范肿瘤中心康复科'
        }
      ],
      labs: buildSeries(DATES_B, PHASES_B, '示范肿瘤中心检验科/临床营养科', {
        BODY_WEIGHT_KG: { vals: [45.2, 46.0, 47.4, 48.6, 49.4], refLow: 47.4, refHigh: 61.0, method: '晨起空腹称重', notes: ['重度消瘦谷底', 'PEG起步止跌', '放化疗期反增+2.2kg', '经口恢复增长', '净增+4.2kg'] },
        WEIGHT_LOSS_6M_PCT: { vals: [13.1, 11.5, 8.8, 6.5, 5.0], refLow: 0, refHigh: 5.0, method: '6个月体重丢失率计算', notes: ['>10% 重度丢失', '止跌回落', '显著收窄', '持续改善', '回落至5.0%'] },
        BMI: { vals: [17.6, 18.0, 18.5, 19.0, 19.3], refLow: 18.5, refHigh: 23.9, method: '体重/身高²', notes: ['<18.5 消瘦', '回升', '重回≥18.5正常下限', '稳步改善', '19.3良好'] },
        PGSGA_SCORE: { vals: [15, 11, 8, 5, 4], refLow: 0, refHigh: 3, method: 'PG-SGA 评估', notes: ['重度营养不良', 'PEG支持后下降', '中度改善', '黏膜愈合大降', '4分轻度随访'] },
        DAILY_ENERGY_KCAL_KG: { vals: [11.2, 23.5, 29.5, 29.0, 29.8], refLow: 25.0, refHigh: 30.0, method: '泵注量+膳食打卡', notes: ['吞咽梗阻极低摄入', '安全阶梯递增', 'PEG全量达标', '经口过渡稳态', '达标29.8'] },
        DAILY_PROTEIN_G_KG: { vals: [0.55, 1.15, 1.45, 1.38, 1.42], refLow: 1.20, refHigh: 1.50, method: '泵注蛋白+膳食折算', notes: ['严重负氮平衡', '短肽阶梯加量', '高蛋白达标', '经口过渡达标', '1.42g/kg良好'] },
        FAACT_ACS_SCORE: { vals: [18, 25, 32, 37, 41], refLow: 38, refHigh: 48, method: 'FAACT-A/CS 量表', notes: ['吞咽剧痛拒食', '疼痛缓解', '逐步改善', '接近正常', '41分良好'] },
        ANOREXIA_EARLY_SATIETY_GRADE: { vals: [3, 2, 1, 1, 0], refLow: 0, refHigh: 0, method: '症状离散分级', notes: ['3级 严重吞咽痛无法进食', '2级 管饲为主', '1级 吞咽痛明显减轻', '1级 可吃软饭蒸蛋', '0级 经口进食正常'] },
        HANDGRIP_KG: { vals: [15.6, 16.4, 17.5, 18.6, 19.4], refLow: 18.0, refHigh: 32.0, method: '电子握力计（右手）', notes: ['<18kg 女性肌力下降', '止跌', '逐步恢复', '突破18kg正常线', '19.4kg良好'] },
        CALF_CIRC_CM: { vals: [30.2, 30.6, 31.5, 32.4, 33.2], refLow: 33.0, refHigh: 38.0, method: '坐位小腿围', notes: ['<33cm 警戒', '止跌', '缓慢增粗', '接近33cm', '重回33.2cm'] },
        L3_SMI: { vals: [31.8, 32.1, 33.2, 34.1, 34.8], refLow: 34.0, refHigh: 48.0, method: '腹部CT L3-SMI', notes: ['低于女性34阈值', '稳住未流失', '回升', '重回>34正常', '34.8良好'] },
        SARCOPENIA_FUNCTION_GRADE: { vals: [2, 2, 1, 1, 0], refLow: 0, refHigh: 0, method: 'SARC-F+起坐分级', notes: ['2级 明显肌无力', '2级 体力企稳', '1级 可独立散步', '1级 家务基本自理', '0级 功能恢复'] },
        ONS_DAILY_KCAL: { vals: [100, 1200, 1400, 800, 600], refLow: 400, refHigh: 1500, method: 'PEG泵注/ONS统计', notes: ['经口难以下咽', 'PEG短肽泵注1200', '全量泵注1400', '经口恢复PEG减半', '纯口服ONS 600'] },
        GI_TOLERANCE_GRADE: { vals: [3, 1, 0, 0, 0], refLow: 0, refHigh: 0, method: '吞咽与管饲耐受分级', notes: ['3级 梗阻吞咽剧痛须置PEG', '1级 初泵轻度稀便，降速至60mL/h缓解', '0级 短肽泵注完全耐受', '0级 半流质无呛咳', '0级 完全耐受'] },
        CRP: { vals: [32.0, 19.5, 12.0, 6.4, 4.2], refLow: 0, refHigh: 5.0, method: '免疫比浊法', notes: ['放疗前梗阻伴炎症', '回落', '持续回落', '接近正常', '恢复正常<5'] },
        NLR: { vals: [4.90, 4.10, 3.20, 2.45, 2.15], refLow: 1.0, refHigh: 3.0, method: '血常规比值' },
        SERUM_ALBUMIN: { vals: [31.2, 34.0, 36.8, 39.2, 40.5], refLow: 35.0, refHigh: 50.0, method: '生化肝功', notes: ['低白蛋白血症', '快速回升', '恢复>35正常', '良好', '40.5优秀'] },
        PREALBUMIN: { vals: [112, 164, 204, 224, 238], refLow: 200, refHigh: 400, method: '免疫透射比浊', notes: ['极低营养储备', 'PEG后敏锐回升', '重回>200正常', '持续改善', '238良好'] },
        HB: { vals: [98, 104, 110, 116, 120], refLow: 115, refHigh: 150, method: '血常规' },
        SERUM_PHOSPHATE: { vals: [0.88, 0.94, 1.08, 1.14, 1.18], refLow: 0.85, refHigh: 1.51, method: '生化电解质', notes: ['提前预防性补磷+B1', '零再喂养低磷发生', '稳定', '稳定', '稳定'] },
        SERUM_POTASSIUM: { vals: [3.58, 3.86, 4.08, 4.16, 4.22], refLow: 3.50, refHigh: 5.30, method: '生化电解质' },
        SERUM_MAGNESIUM: { vals: [0.76, 0.82, 0.86, 0.88, 0.90], refLow: 0.75, refHigh: 1.02, method: '生化电解质' },
        ECOG_KPS_SCORE: { vals: [60, 70, 80, 80, 90], refLow: 80, refHigh: 100, method: 'KPS评分', notes: ['消瘦乏力', '营养改善', '放化疗耐受良好', '生活自理', '90分恢复良好'] }
      }),
      intakeEnergyLogs: [
        { loggedOn: '2026-07-18', energyKcalKg: 23.5, proteinGKg: 1.15, onsDailyKcal: 1200, anorexiaGradeVal: 2, mealPatternNote: 'PEG 肠内泵注短肽型营养液 1200 kcal/d，恒温加热器 38℃、速度 60–80 mL/h，床头全程抬高 35°', appetiteMedNote: '放疗科同步予黏膜保护剂与止痛漱口液，保障休息睡眠', org: '家属与营养师共同记录' },
        { loggedOn: '2026-11-22', energyKcalKg: 29.8, proteinGKg: 1.42, onsDailyKcal: 600, anorexiaGradeVal: 0, mealPatternNote: '经口软食 5 顿（鱼蓉粥、嫩豆腐、蒸蛋羹）+ 2 瓶高蛋白 ONS 完全达标，吞咽顺畅无呛咳', appetiteMedNote: '无需止痛药，PEG 仅保留冲管维护', org: '患者自录' }
      ],
      sarcopeniaMuscleLogs: [
        { loggedOn: '2026-06-20', handgripKg: 15.6, calfCircCm: 30.2, l3SmiVal: 31.8, sarcopeniaGradeVal: 2, kpsScore: 60, exerciseRehabNote: '基线明显乏力，优先解决热卡与蛋白缺口', org: '示范肿瘤中心临床营养科' },
        { loggedOn: '2026-11-22', handgripKg: 19.4, calfCircCm: 33.2, l3SmiVal: 34.8, sarcopeniaGradeVal: 0, kpsScore: 90, exerciseRehabNote: '每日散步 25 分钟 + 轻抗阻训练，握力与 L3-SMI 双双回归女性正常区间', org: '患者自录' }
      ],
      tubeGiCareLogs: [
        { assessedOn: '2026-07-18', accessTypeText: '经皮内镜胃造瘘（PEG 15Fr，刻度 3.5 cm）', giToleranceVal: 1, formulaRateNote: '短肽型肠内营养液 1200 kcal/d；首日 100 mL/h 略稀便，调降至 60–80 mL/h 后大便成形', tubeFlushSkinNote: '每次泵注前后 30 mL 温开水脉冲冲管；生理盐水清洁造口，皮肤干燥无红肿渗液，刻度稳定 3.5 cm', swallowAspirationNote: '泵注期间及结束后 30 分钟保持床头抬高 35°，0 呛咳误吸', org: '示范肿瘤中心静疗/营养护理门诊' },
        { assessedOn: '2026-11-22', accessTypeText: '经口软食 + ONS（PEG 留置备用冲管）', giToleranceVal: 0, formulaRateNote: '经口软食+2 瓶高蛋白 ONS 零腹胀腹泻', tubeFlushSkinNote: '早晚各 30 mL 温水脉冲冲管通畅，外固定刻度 3.5 cm，皮肤完好', swallowAspirationNote: '吞咽完全无痛无梗阻感', org: '患者自录' }
      ],
      inflammationMetabolicLogs: [
        { loggedOn: '2026-06-20', crpMgl: 32.0, albuminGl: 31.2, prealbuminMgl: 112, phosphateMmol: 0.88, potassiumMmol: 3.58, magnesiumMmol: 0.76, refeedingGuardNote: 'BMI 17.6 属再喂养高风险：置管前即静滴维生素 B1 100 mg/d，前 5 天严格 15→20→25 kcal/kg 阶梯泵注，磷/钾/镁全程平稳零骤降', org: '示范肿瘤中心检验科' },
        { loggedOn: '2026-11-22', crpMgl: 4.2, albuminGl: 40.5, prealbuminMgl: 238, phosphateMmol: 1.18, potassiumMmol: 4.22, magnesiumMmol: 0.90, refeedingGuardNote: '白蛋白 40.5 g/L、前白蛋白 238 mg/L、CRP 恢复正常，各项电解质平稳', org: '示范肿瘤中心检验科' }
      ],
      meds: [
        { name: '高蛋白口服营养补充剂（ONS，香草/原味）', schedule: '每日 2 瓶（共 600 kcal · 36 g 蛋白），餐间分次温热慢饮', since: '2026-10-16', note: '替代此前 PEG 泵注热量，维持体重稳定' },
        { name: '复方维生素 B 族与钙/维生素 D 补充剂', schedule: '按营养科医嘱随餐口服 qd', since: '2026-07-01', note: '补充放化疗期微量营养素储备' }
      ],
      visitPrep: [
        { kind: 'question', content: '纯经口软食加 2 瓶 ONS 已稳定达标满 5 周，体重升至 49.4 kg、白蛋白 40.5 g/L，下月胃镜复查确认食管通畅后是否可以安排拔除 PEG 造瘘管？', sourceRef: 'PEG 拔管时机评估', selectedForExport: true, addedOn: '2026-11-24' },
        { kind: 'checklist', content: '携带近 1 月每日蛋白热量打卡汇总、PEG 冲管与造口刻度核对记录、最新前白蛋白与白蛋白化验单', sourceRef: '放疗与营养复诊必带', selectedForExport: true, addedOn: '2026-11-24' }
      ],
      feelings: [
        { kind: 'eating_distress', notedOn: '2026-06-21', topic: '听说要在肚子上打孔放胃管，一晚上没睡着', body: '一开始特别抗拒 PEG 胃造瘘，觉得身上挂根管子没尊严。可喝口水都像吞刀片，医生说饿垮了放疗根本扛不完。真正用上才发现藏在衣服里别人看不见，也不再为了喝粥流泪了。', author: '患者', private: true },
        { kind: 'weight_anxiety', notedOn: '2026-11-23', topic: '又能自己吃一碗热乎乎的鸡蛋羹了', body: '体重涨回快 100 斤，放疗一次没耽误，真庆幸当初听医生的话早早把营养通路建起来。', author: '患者', private: true }
      ],
      reports: [
        { reportKey: 'RPT-B-01', title: '经皮内镜胃造瘘（PEG）置管术记录与再喂养防线医嘱', kind: '临床营养评估 / 内镜置管', reportedOn: '2026-06-22', sourceState: '原件已登记', keyFinding: '15Fr PEG 管置入顺利，刻度 3.5 cm；前 5 天低热量阶梯泵注+维生素 B1 护航零再喂养异常' },
        { reportKey: 'RPT-B-02', title: '同步放化疗结束营养科阶段总结', kind: 'PG-SGA 与体成分', reportedOn: '2026-08-22', sourceState: '原件已登记', keyFinding: '放疗 28 次零中断；体重反增至 47.4 kg，前白蛋白 204 mg/L，白蛋白 36.8 g/L' },
        { reportKey: 'RPT-B-03', title: '满 5 月经口恢复与拔管前营养评估', kind: '电解质与蛋白生化', reportedOn: '2026-11-22', sourceState: '原件已登记', keyFinding: '体重 49.4 kg，PG-SGA 4 分，白蛋白 40.5 g/L，前白蛋白 238 mg/L，握力 19.4 kg' }
      ],
      docs: [
        { name: '2026-06-22_PEG胃造瘘置管与阶梯喂养方案.pdf', docType: '手术/营养原件', docDate: '2026-06-22', state: '已核对' },
        { name: '2026-08-22_放化疗期全量肠内营养复查单.pdf', docType: '检验原件', docDate: '2026-08-22', state: '已核对' },
        { name: '2026-11-22_满5月经口恢复与白蛋白化验单.pdf', docType: '检验原件', docDate: '2026-11-22', state: '已核对' }
      ],
      hospitals: [
        { name: '示范肿瘤中心', dept: '放疗科 / 临床营养科 / 内镜置管护理门诊', contact: '食管癌营养支持 MDT' }
      ],
      savedTrials: [
        { nctId: 'NCT03670030', recordId: 'CTGOV:NCT03670030', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' },
        { nctId: 'NCT04803305', recordId: 'CTGOV:NCT04803305', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    }
  ]

  /* v0.2.0：应急医院分组、四大营养干预与恶病质救治路径、演示档案的应急医院与统一评分输入 */
  var EMERGENCY_HOSPITAL_GROUPS = [
    { key: 'clin_nutr_ons', label: '临床营养科 ONS/代谢门诊组' },
    { key: 'endoscopy_peg_tube', label: '内镜/介入管饲 (NG/PEG) 置管组' },
    { key: 'iv_tpn_er', label: '肠外营养 TPN 与急诊电解质组' },
    { key: 'palliative_mdts', label: '姑息减症与代谢调控 MDT 组' }
  ]

  var CACHEXIA_INTERVENTION_PATHWAYS = [
    {
      key: 'ONS_ORAL_SUPPLEMENT',
      title: 'ONS 口服营养补充',
      subtitle: '胃肠道通畅患者的一线高能量高蛋白（含 EPA 鱼油/乳清蛋白）餐间慢饮路径',
      badge: '一线首选 · 经口强化',
      linkedGroup: 'clin_nutr_ons',
      dims: {
        indication: '胃肠道解剖与吸收基本通畅，经口常规膳食不足目标需求 75% 或 6 个月非自愿体重丢失 >5%（PG-SGA ≥4 分）',
        safetyRule: '合并完全性肠梗阻、频繁喷射性呕吐或吞咽重度呛咳误吸时严禁强行经口灌喂，须先急诊排查通路',
        refeedingRule: 'BMI <16 或 >10 天极低进食者起步前先核对血磷/血钾/血镁与维生素 B1，第 1–5 天按低热卡阶梯递增',
        targetWindow: '每日餐间分次补充 400–600 kcal（含优质蛋白 20–36 g、EPA 1.5–2.2 g/d），使全天达 25–30 kcal/kg、蛋白 1.2–1.5 g/kg',
        accessCare: '保持 35–40℃ 温热，每次 50–100 mL 餐间小口慢饮（20–30 分钟喝完），切勿空腹猛喝以免渗透性腹胀腹泻',
        monitoringKey: '每周 2 次晨起空腹体重、每日蛋白能量打卡、前白蛋白 PA（2–3 天半衰期）、大便性状与脂肪泻核对'
      },
      reminders: [
        'ONS 是餐间「加餐型医学营养」，请在两餐之间及睡前小口温热慢饮，不要顶替正餐主食肉蛋',
        '胰腺/胃术后患者若大便浮油花或腹胀，复诊核对胰酶肠溶微粒是否随餐第一口整粒吞服'
      ],
      doctorQuestions: [
        '以我目前的空腹体重和前白蛋白水平，每日 ONS 目标补充热量定在 400 还是 600 kcal 更合适？',
        '当前适合整蛋白高能量配方、含 EPA 鱼油免疫营养配方，还是低脂短肽型口服配方？'
      ]
    },
    {
      key: 'ENTERAL_TUBE_NG_PEG',
      title: '肠内管饲 (NG/PEG)',
      subtitle: '吞咽梗阻/放化疗黏膜炎但远端肠道有功能时的鼻胃肠管（NG/NJ）或胃造瘘（PEG）路径',
      badge: '通路护航 · 护肠黏膜',
      linkedGroup: 'endoscopy_peg_tube',
      dims: {
        indication: '食管癌/头颈癌吞咽梗阻、重度放射性黏膜炎或神经性吞咽呛咳，经口 + ONS 连续 >1 周不足需求 50% 且远端肠道通畅',
        safetyRule: '泵注全程及结束后 30–60 分钟床头必须抬高 30–45° 防反流吸入性肺炎；造口剧烈腹痛/板状腹/导管滑脱即刻急诊',
        refeedingRule: '置管首周高危再喂养窗：启动前补足维生素 B1，首 3–5 天从 10–15 kcal/kg/d 慢速起步（30–40 mL/h），隔日复查血磷/钾/镁',
        targetWindow: '预计管饲 <4 周常选鼻胃/鼻空肠管（NG/NJ）；预计 ≥4 周（如根治性同步放化疗）优先评估经皮内镜胃造瘘（PEG）达 1200–1600 kcal/d',
        accessCare: '给药与泵注前后一律用 20–30 mL 温开水脉冲式冲管防堵；每日核对 PEG 外固定刻度与造口皮肤干燥度，严禁将缓释片研碎冲管',
        monitoringKey: '胃残余量/腹胀腹泻耐受分级（0–3 级）、导管外露刻度（cm）、体温与造口渗液、体重与白蛋白/前白蛋白'
      },
      reminders: [
        '堵管防线：营养液与口服药液前后务必用 30 mL 温开水脉冲冲管；一旦发现导管脱出请用无菌纱布覆盖造口立即返院重放',
        '误吸红旗：管饲中突发剧烈呛咳、呼吸急促、发热或血氧下降，立即暂停营养泵并前往急诊排查误吸'
      ],
      doctorQuestions: [
        '结合我接下来的放化疗周期（是否超过 4 周），目前选择鼻肠管（NJ）还是早期经皮内镜胃造瘘（PEG）更稳妥？',
        '居家肠内营养泵的起始滴速（mL/h）、加温温度以及出现稀便腹胀时的调速边界是什么？'
      ]
    },
    {
      key: 'PARENTERAL_TPN',
      title: '肠外营养 TPN',
      subtitle: '恶性肠梗阻/重度吸收不良/短肠或肠道无法耐受时的补充性（SPN）与全肠外（TPN）静脉路径',
      badge: '红线监护 · 静脉通路',
      linkedGroup: 'iv_tpn_er',
      dims: {
        indication: '完全性或不完全性恶性肠梗阻、重度放射性肠炎、高流量肠瘘或肠内营养连续 >5–7 天无法达到 50% 能量目标的肠道衰竭状态',
        safetyRule: '高渗全合一营养袋（三腔袋）须经中心静脉（PICC / 输液港 PORT / CVC）输注；突发寒战高热高度警惕导管相关血流感染（CRBSI）即刻急诊抽血培养',
        refeedingRule: '静脉葡萄糖快速输注极易诱发致命性再喂养低磷血症（血磷 <0.81 mmol/L 致心律失常/呼吸肌无力）：首周必须每日/隔日严密监测磷、钾、镁与血糖',
        targetWindow: '优先补充性肠外营养（SPN）填补肠内缺口；全肠外营养（TPN）按 20–25 kcal/kg/d 精细配比氨基酸、脂肪乳、葡萄糖与水脂溶性维生素/微量元素',
        accessCare: '严格无菌维护中心静脉导管敷贴，输注脂肪乳前后规范冲封管；一旦肠道功能部分恢复，尽早由营养科评估阶梯回退至肠内营养',
        monitoringKey: '血磷（<0.81 红线）、血钾、血镁、指尖血糖、甘油三酯（防高脂血症）、肝胆酶谱（防 PNALD 淤胆）与出入量平衡'
      },
      reminders: [
        '再喂养与感染双红旗：输注 TPN 期间若出现突发心慌乏力、四肢麻木抽搐（低磷/低钾）或寒战高热 ≥38.3℃（导管感染），请立即前往有急诊静脉营养能力的医院',
        '保留肠道生机：只要医生评估无完全梗阻，哪怕每日抿几口温水或米汤也有助于保护肠黏膜屏障'
      ],
      doctorQuestions: [
        '我目前的梗阻或腹泻程度是需要全肠外营养（TPN）禁食休息，还是联合小剂量短肽肠内营养 + 补充性肠外营养（SPN）？',
        '输注静脉营养期间多久复查一次血磷、血钾、血镁、甘油三酯与肝功？现有的输液港/PICC 通路能否直接使用？'
      ]
    },
    {
      key: 'PALLIATIVE_METABOLIC',
      title: '姑息减症与代谢调控',
      subtitle: '多模式抗炎促食欲医嘱、消化酶替代、轻量抗阻保肌与难治期餐桌减压舒适照护路径',
      badge: '多模式 MDT · 减症护肌',
      linkedGroup: 'palliative_mdts',
      dims: {
        indication: '伴高 CRP 全身炎症驱动、显著癌性厌食早饱（FAACT ≤37）、胰腺外分泌不全脂肪泻，或处于高分解难治期需优先减轻进食痛苦的患者',
        safetyRule: '促食欲药（如低剂量奥氮平、短期孕激素/糖皮质激素医嘱）各有嗜睡、血糖波动或血栓风险边界，严禁自行购药或更改医嘱剂量；难治期避免强迫灌食加重水肿腹水',
        refeedingRule: '合并腹水/胸水或心肾功能不全时控制钠水负荷，区分「真实肌肉增长」与「液体潴留假性增重」，按医嘱温和纠治低钾低镁',
        targetWindow: '恶病质期采取「营养支持 + 症状药物医嘱 + 每周 2–3 次轻量抗阻运动」三联窗口；难治期转向口腔湿润、止吐通便与减轻患者及家属「催饭内疚感」',
        accessCare: '优先处理可逆进食阻碍（口腔溃疡止痛漱口、胃排空延迟促动力、便秘通便、抑郁失眠干预、油腻气味规避），冷食或室温清淡小份摆盘减轻恶心',
        monitoringKey: '厌食早饱分级（0–3 级）、CRP 与白蛋白（mGPS 炎症轴）、优势手握力 HGS、小腿围、ECOG/KPS 体力分与餐桌心理压力'
      },
      reminders: [
        '先除症状再谈吃饭：恶心、便秘、口腔痛、腹胀或胰酶不足没解决前，硬逼自己吃肥腻炖汤只会加重呕吐和自责，先把具体卡点记下来交给医生',
        '难治期温柔原则：当病情处于高分解晚期时，强行大量输液或灌食反而容易加重水肿、胸腹水和呼吸负担，舒适无痛与家人陪伴本身就是重要治疗'
      ],
      doctorQuestions: [
        '我的厌食早饱有没有可逆诱因（如胃排空慢、隐性便秘、口腔真菌或胰酶不足）可以先针对性缓解？',
        '以我当前的体力和血磷稳定情况，康复科有哪些安全的坐姿弹力带或踝泵训练能帮我守住握力和小腿肌肉？'
      ]
    }
  ]

  profiles[0].emergencyHospitals = [
    { id: 'eh-a-1', group: 'clin_nutr_ons', rank: 1, name: '示范中心医院（临床营养科 MDT）', dept: '临床营养科 / 胰腺肿瘤内科', doctor: '林志远 主任（肿瘤营养与PEI专病）', phone: '010-86001101', distanceKm: 3.6, capabilityVerified: true, note: '可开具肿瘤高蛋白含 EPA 特医 ONS、体成分与 L3-SMI 复评门诊' },
    { id: 'eh-a-2', group: 'clin_nutr_ons', rank: 2, name: '市第一人民医院营养门诊', dept: '临床营养科', doctor: '张敏 副主任医师', phone: '010-86002108', distanceKm: 6.2, capabilityVerified: false, note: '肿瘤特医制剂品类与再喂养快速检验通道待核实' },
    { id: 'eh-a-3', group: 'endoscopy_peg_tube', rank: 1, name: '示范中心医院（消化内镜与管饲中心）', dept: '消化内镜中心 / 营养护理门诊', doctor: '周建华 主任（PEG/NJ 置管）', phone: '010-86001135', distanceKm: 3.6, capabilityVerified: true, note: '具备 24h 内镜下鼻空肠管 NJ / PEG 胃造瘘置管与堵管疏通能力' },
    { id: 'eh-a-4', group: 'endoscopy_peg_tube', rank: 2, name: '区中西医结合医院外科门诊', dept: '普外科', doctor: '王鹏 主治医师', phone: '010-86003210', distanceKm: 2.0, capabilityVerified: false, note: '距家最近，但内镜 PEG 置管能力待核实' },
    { id: 'eh-a-5', group: 'iv_tpn_er', rank: 1, name: '示范中心医院（急诊抢救与静脉营养中心）', dept: '急诊内科 / 静脉营养配置中心（PIVAS）', doctor: '陈海波 主任（肠梗阻与再喂养急救）', phone: '010-86001199', distanceKm: 3.6, capabilityVerified: true, note: '24h 急诊血磷/钾/镁危急值纠正、PICC/PORT 维护与个体化 TPN 配置' },
    { id: 'eh-a-6', group: 'iv_tpn_er', rank: 2, name: '市第一人民医院急诊科', dept: '急诊科', doctor: '刘洋 副主任', phone: '010-86002199', distanceKm: 6.2, capabilityVerified: false, note: '夜间个体化全合一 TPN 调配能力待核实' },
    { id: 'eh-a-7', group: 'palliative_mdts', rank: 1, name: '示范中心医院（肿瘤姑息与代谢康复科）', dept: '肿瘤支持与姑息医学科 / 康复科', doctor: '许芳 主任（厌食恶病质多模式管理）', phone: '010-86001166', distanceKm: 3.6, capabilityVerified: true, note: '癌性厌食早饱症状调控、胰酶指导与抗阻运动处方联动' },
    { id: 'eh-a-8', group: 'palliative_mdts', rank: 2, name: '社区安宁与营养支持中心', dept: '全科 / 居家护理站', doctor: '赵琳 护师长', phone: '010-86004120', distanceKm: 1.5, capabilityVerified: false, note: '恶病质专科用药评估能力待核实' }
  ]
  profiles[0].scoreInputs = {
    date: '2026-11-20',
    ageYears: 64,
    bodyWeightKg: 59.6,
    weightLoss6mPct: 5.4,
    recent2wLoss: '0',
    bmi: 19.7,
    intakeRatioCode: '0',
    energyKcalKg: 29.2,
    pgsgaSymptomPts: 2,
    ecogPs: '1',
    diseaseStress: '1',
    sarcopeniaFlag: '0',
    crpMgl: 5.8,
    phosphateMmol: 1.15,
    refractoryResponse: '0'
  }

  profiles[1].emergencyHospitals = [
    { id: 'eh-b-1', group: 'clin_nutr_ons', rank: 1, name: '示范肿瘤中心（放疗临床营养门诊）', dept: '临床营养科', doctor: '宋文静 主任', phone: '010-87005101', distanceKm: 4.5, capabilityVerified: true, note: '食管癌放化疗期 ONS 与经口过渡评估' },
    { id: 'eh-b-2', group: 'endoscopy_peg_tube', rank: 1, name: '示范肿瘤中心（内镜 PEG 置管与造口门诊）', dept: '内镜科 / 静疗造口护理门诊', doctor: '郑国强 主任（PEG 维护绿色通道）', phone: '010-87005128', distanceKm: 4.5, capabilityVerified: true, note: '原置管医院（15Fr PEG 管），24h 处理堵管、脱管与造口感染' },
    { id: 'eh-b-3', group: 'iv_tpn_er', rank: 1, name: '示范肿瘤中心（急诊与肠外营养组）', dept: '急诊综合科 / 营养科', doctor: '胡敏 副主任', phone: '010-87005199', distanceKm: 4.5, capabilityVerified: true, note: '24h 再喂养电解质抢救、吸入性肺炎急诊处置与 TPN 支持' },
    { id: 'eh-b-4', group: 'palliative_mdts', rank: 1, name: '市肿瘤康复医院吞咽与姑息门诊', dept: '吞咽康复科 / 支持治疗科', doctor: '唐蕾 主任', phone: '010-87006150', distanceKm: 7.8, capabilityVerified: false, note: '吞咽训练与黏膜止痛支持，急诊绿色通道待核实' }
  ]
  profiles[1].scoreInputs = {
    date: '2026-11-22',
    ageYears: 58,
    bodyWeightKg: 49.4,
    weightLoss6mPct: 5.0,
    recent2wLoss: '0',
    bmi: 19.3,
    intakeRatioCode: '0',
    energyKcalKg: 29.8,
    pgsgaSymptomPts: 1,
    ecogPs: '1',
    diseaseStress: '1',
    sarcopeniaFlag: '0',
    crpMgl: 4.2,
    phosphateMmol: 1.18,
    refractoryResponse: '0'
  }

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    EMERGENCY_HOSPITAL_GROUPS: EMERGENCY_HOSPITAL_GROUPS,
    CACHEXIA_INTERVENTION_PATHWAYS: CACHEXIA_INTERVENTION_PATHWAYS,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
