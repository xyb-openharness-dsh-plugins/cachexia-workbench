/* 36 号 · 疾病概要（肿瘤相关恶病质与营养不良 Cancer Cachexia & Malnutrition · 小营宝 CachexPal · CX-012）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '肿瘤相关恶病质与营养不良（Cancer Cachexia & Malnutrition · ICD-10: R64 / E43–E46）',
  brand: '小营宝 CachexPal',
  updated: '2026-11-28',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供伴体重丢失、厌食早饱、肌少症或肠内营养支持的肿瘤患者及照护家属复诊沟通准备，不构成诊断或个体营养处方推荐。安全边界：如出现持续呕吐/消化道梗阻、严重脱水少尿、进食/管饲呛咳窒息、持续高热或再喂养期突发心悸/四肢无力/呼吸困难，请立即急诊就医！',
  sections: [
    {
      id: 'definition',
      title: '1. 定义、ESMO 2021 分期与四大核心追踪轴',
      intro: '肿瘤相关恶病质（Cancer Cachexia）是一种由全身慢性炎症反应与代谢紊乱驱动的多因素综合征，以骨骼肌持续丢失（伴或不伴脂肪减少）为核心特征，单纯常规饮食难以完全逆转。国际 Fearon 共识与 ESMO 2021 指南将其病历原话划分为三连续阶段：恶病质前期（Pre-cachexia：体重丢失 ≤5% 伴厌食/代谢改变）、恶病质期（Cachexia：6 个月非自愿体重丢失 >5%，或 BMI <20 kg/m² 伴体重丢失 >2%，或 CT 提示肌少症伴体重丢失 >2%）以及难治性恶病质（Refractory Cachexia）。',
      points: [
        '急诊与安全红旗边界：若出现严重吞咽困难滴水不进、反复梗阻性呕吐、管饲呛咳误吸发热、造口红肿渗液或重度营养不良重新进食初期突发心悸/乏力/意识模糊（警惕再喂养综合征低磷血症），必须立即前往急诊或主诊医院处理。',
        'GLIM 营养不良标准与 PG-SGA 患者主观整体评估：GLIM 需同时具备至少 1 项表现型原话（非自愿体重丢失、低 BMI、肌肉量减少）和 1 项病因型原话（摄入/吸收减少或肿瘤高炎症负荷）；PG-SGA 评分 0–1 分为常规随访，2–3 分需饮食宣教，4–8 分需临床营养师介入，≥9 分提示急需强化症状控制与结构化营养支持。',
        '五大患者侧长期追踪轴：6 个月体重丢失率与 BMI 曲线、每日蛋白质（目标 1.2–1.5 g/kg/d）与热量（25–30 kcal/kg/d）打卡、厌食/早饱与吞咽困难离散分级、肌少症握力/小腿围/L3-SMI 追踪以及 ONS 口服营养与 PEG/鼻肠管通路护理。'
      ],
      sources: [
        {
          org: 'European Society for Medical Oncology (ESMO)',
          doc: 'Cancer Cachexia in Adult Patients: ESMO Clinical Practice Guidelines',
          version: '2021',
          original: false,
          secondaryUrl: 'https://www.esmo.org/guidelines/supportive-and-palliative-care',
          note: 'ESMO 成人癌症恶病质支持与姑息治疗临床实践指南官方入口'
        },
        {
          org: 'European Society for Clinical Nutrition and Metabolism (ESPEN)',
          doc: 'ESPEN Practical Guideline: Clinical Nutrition in Cancer',
          version: '2021',
          original: false,
          secondaryUrl: 'https://www.espen.org/guidelines-home/espen-guidelines',
          note: 'ESPEN 肿瘤临床营养热量蛋白目标与肠内/肠外营养路径官方入口'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台严格对照 ESMO 2021、ESPEN 2021、ASCO 肿瘤恶病质指南与 GLIM/AWGS 2019 共识整理客观记录字段，仅原话照录营养科/肿瘤科评估结论与处方医嘱，所有营养制剂处方、管饲置管及药物调整决策均归主诊医生与注册临床营养师。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['ESMO', 'Cancer Cachexia in Adult Patients: ESMO Clinical Practice Guidelines', '2021', { url: 'https://www.esmo.org/guidelines/supportive-and-palliative-care', kind: 'hub', text: '官方入口（需官网查阅）↗', note: 'ESMO 支持治疗指南栏目入口，本台未随包分发原件' }, '对齐 6 个月体重丢失率 >5%、BMI <20 伴 >2% 阈值、多模式营养与药物边界'],
          ['ESPEN / GLIM', 'ESPEN Clinical Nutrition in Cancer & GLIM Criteria', '2019–2021 国际共识', { url: 'https://www.espen.org/guidelines-home/espen-guidelines', kind: 'hub', text: '官方指南入口 ↗', note: 'ESPEN 官方指南列表页，非单个 PDF 原件' }, '对齐 25–30 kcal/kg/d 热量与 1.2–1.5 g/kg/d 蛋白目标、ONS/PEG 阶梯与再喂养电解质监测'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '厌食（Anorexia）、体重下降（Weight loss）、吞咽困难与低磷/低钾/低镁血症客观分级对照'],
          ['ClinicalTrials.gov', '肿瘤恶病质与营养支持临床研究离线快照（6 项代表性研究）', '2026-11-28', { url: 'https://clinicaltrials.gov/search?cond=Cancer+Cachexia', kind: 'hub', text: '官方检索入口 ↗', note: '官方检索入口，本台仅保存离线快照供粗筛对账' }, '展示研究三要素与登记字段符合度（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'ESMO',
          doc: 'ESMO Supportive and Palliative Care Guidelines',
          version: '官方入口',
          entry: true,
          url: 'https://www.esmo.org/guidelines/supportive-and-palliative-care',
          note: 'ESMO 官网支持治疗指南目录（全文需官网查阅）'
        },
        {
          org: 'NCI CTCAE',
          doc: 'CTCAE v5.0 Quick Reference',
          version: 'v5.0',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          note: '公开 PDF 原件'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 五阶梯临床营养版图与再喂养安全防线',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://www.espen.org/guidelines-home/espen-guidelines',
        rationale: '严格按照 ESPEN 2021 与 ESMO 2021 公开指南的五阶梯临床营养路径与再喂养监测顺序呈现客观手段，不作个体排序推荐。'
      },
      intro: '国际临床营养指南强调「只要肠道有功能，就优先使用肠道」的阶梯原则，将膳食强化、口服营养补充（ONS）、肠内管饲（EN）、肠外营养（PN）、症状与抗恶病质药物以及居家抗阻运动整合为多模式协同照护。',
      points: [
        '第一至第三阶梯（饮食宣教 → 饮食强化 + 高蛋白 ONS → 全肠内管饲 EN）：当常规饮食不足目标的 60% 持续 >7–10 天时，临床营养师常引入高能量密度（1.5–2.0 kcal/mL）、高蛋白（含亮氨酸/EPA 鱼油）口服营养补充剂（ONS，400–600 kcal/d）；食管/头颈癌放化疗伴重度吞咽梗阻者常由团队评估鼻肠管（NJ）或经皮内镜胃造瘘（PEG）短肽/整蛋白管饲。',
        '第四至第五阶梯（部分/全肠外营养 SPN/TPN）与再喂养综合征（Refeeding Syndrome）红线：重度消瘦（BMI <16 或 >10 天极低摄入）患者重启高热卡营养时，前 5–7 天须由医生团队按低热量阶梯递增、预先补充维生素 B1（硫胺素）并严密监测血清无机磷（<0.81 mmol/L 预警）、钾与镁，防范致命性电解质骤降。',
        '症状控制与抗恶病质药物边界：胰腺癌外分泌功能不全需核对胰酶随餐替代；重度厌食/早饱在 ESMO/ASCO 指南中列有低剂量奥氮平（2.5 mg/d）、短期糖皮质激素、孕激素类等循证选项，并配合弹力带低中等强度居家抗阻训练保留骨骼肌。',
        '以上仅为公开指南中的常见临床营养与支持手段框架，不代表任何一项适合你；具体营养配方、置管时机与药物选择需要问你的医生。'
      ],
      sources: [
        {
          org: 'ESPEN',
          doc: 'ESPEN Practical Guideline: Clinical Nutrition in Cancer',
          version: '2021',
          original: false,
          url: 'https://www.espen.org/guidelines-home/espen-guidelines',
          secondaryUrl: 'https://www.espen.org/guidelines-home/espen-guidelines',
          note: 'ESPEN 肿瘤临床营养五阶梯支持、蛋白能量目标与再喂养电解质监测指南'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 前沿靶向研究与家庭照护减压支持',
      intro: '近年来肿瘤恶病质迎来了机制突破：靶向生长分化因子-15（GDF-15）的单克隆抗体（如 Ponsegromab，NEJM 2024 II 期研究显示显著剂量依赖性体重增加与食欲/活动改善）、口服胃饥饿素受体激动剂（Anamorelin，SCALA 研究）以及 MENAC 多模式联合干预正重塑临床实践。',
      points: [
        '精准监测肌肉质量与炎症轴：腹部随访 CT 顺带提取第三腰椎骨骼肌指数（L3-SMI）、居家电子握力计与前白蛋白（半衰期 2–3 天）联合 CRP 追踪，可比单纯称重更早发现隐性肌少症与营养改善信号。',
        '管饲通路居家精细护理：保留 PEG/鼻肠管患者坚持脉冲式温开水冲管、泵注时抬高床头 30–45° 及每日检查外固定刻度与造口皮肤，可大幅降低堵管、渗漏与误吸风险。',
        '情绪与餐桌压力私密隔离：因吃不下饭产生的自责、家人反复劝食引发的餐桌冲突与照护倦怠记录默认开启三出口私密隔离，不进入复诊导出与 AI 上下文。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'Cancer Cachexia & Clinical Nutrition Trials Registry',
          version: '2026-11-28 快照',
          original: false,
          url: 'https://clinicaltrials.gov/search?cond=Cancer+Cachexia',
          secondaryUrl: 'https://clinicaltrials.gov/search?cond=Cancer+Cachexia',
          note: '登记状态一律未核实，请以官方登记页与主诊医生核实为准'
        }
      ]
    }
  ]
}
