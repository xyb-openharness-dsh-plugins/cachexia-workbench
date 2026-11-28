/* 36 号 · 疾病概要（恶病质/营养不良 Cancer Cachexia & Malnutrition · 小营宝 CachexPal · CX-012）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '肿瘤恶病质与营养不良（Cancer Cachexia & Malnutrition · ICD-10: R64 / E43-E46）',
  brand: '小营宝 CachexPal',
  updated: '2026-11-28',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供恶性肿瘤合并恶病质、消瘦或营养不良患者与家属复诊沟通准备，不构成诊断、处方推荐或治疗调整建议。急诊安全边界：如出现重度吞咽呛咳、严重误吸呼吸困难、剧烈腹痛吐血、造瘘管脱出或意识淡漠嗜睡，请立即拨打 120 或就近急诊救治！',
  sections: [
    {
      id: 'definition',
      title: '1. 定义与核心临床场景',
      intro: '肿瘤恶病质（Cancer Cachexia）是一种由肿瘤代谢亢进与机体慢性消耗共同介导的多因素综合征，特征为骨骼肌质量持续消耗（伴或不伴脂肪组织减少），常规营养支持难以完全逆转，导致进行性机能衰竭。ESMO 2021 癌症恶病质临床实践指南与 ESPEN 肿瘤临床营养指南将病程分为前恶病质、恶病质及难治性恶病质三大阶段。',
      points: [
        '恶病质诊断核心判据：6 个月内无意识体重丢失 >5.0%；或基线 BMI <20.0 kg/m² 且体重丢失 >2.0%；或伴随骨骼肌减少症（CT L3 截面 SMI 男 <41 cm²/m²，女 <34.3 cm²/m²）且体重丢失 >2.0%。',
        'PG-SGA 患者主观营养状况自评：包含体重变动、摄食改变、症状影响及活动能力自评。0–1 分维持常规；2–3 分需营养宣教；4–8 分需营养师/医护联合对症干预；≥9 分急需重度营养干预与危重支持。',
        '每日能量与蛋白质目标：ESPEN 推荐能量目标 25–30 kcal/kg/d，蛋白质 1.2–1.5 g/kg/d（高分解代谢状态达 1.5–2.0 g/kg/d），强调经口进食不足时及时联合口服营养补充（ONS）及肠内管饲通路。',
        '肠内通路（PEG/PEJ/鼻肠管）安全红线：喂养期间及喂养后 30–60 分钟保持床头抬高 30°–45° 半卧位以严防胃食管反流与吸入性肺炎；每次喂养及给药前后以 20–30 mL 温开水脉冲冲管防堵。'
      ],
      sources: [
        {
          org: 'European Society for Medical Oncology (ESMO)',
          doc: 'Cancer cachexia in adult patients: ESMO Clinical Practice Guideline',
          version: '2021',
          original: false,
          secondaryUrl: 'https://www.esmo.org/guidelines/guidelines-by-topic/supportive-and-palliative-care',
          note: 'ESMO 支持与姑息治疗权威指南目录入口'
        },
        {
          org: 'European Society for Clinical Nutrition and Metabolism (ESPEN)',
          doc: 'ESPEN practical guideline: Clinical nutrition in cancer',
          version: '2021',
          original: false,
          secondaryUrl: 'https://www.espen.org/guidelines-home/espen-guidelines',
          note: 'ESPEN 肿瘤临床营养指南官方入口'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台严格对照 ESMO 2021、ESPEN、CSCO 肿瘤恶病质诊治专家共识与 CSPEN 临床营养指南整理客观随访记录，客观呈现体重变化曲线、PG-SGA 评分、热量与蛋白质缺口及肠内管路护理记录，所有营养处方与药物调整均归临床主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['ESMO', 'Cancer cachexia in adult patients: ESMO Clinical Practice Guideline', '2021', { url: 'https://www.esmo.org/guidelines/guidelines-by-topic/supportive-and-palliative-care', kind: 'hub', text: '官方入口（需注册）↗', note: 'ESMO 支持治疗指南目录入口，本台未随包分发原件' }, '对齐恶病质三大分期标准、体重丢失率判据与多学科干预边界'],
          ['ESPEN', 'ESPEN practical guideline: Clinical nutrition in cancer', '2021', { url: 'https://www.espen.org/guidelines-home/espen-guidelines', kind: 'hub', text: '官方入口 ↗', note: 'ESPEN 肿瘤临床营养指南官方入口' }, '明确每日 25–30 kcal/kg 能量与 1.2–1.5 g/kg 蛋白质摄入基准'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '厌食（Anorexia）、吞咽困难（Dysphagia）与低白蛋白血症（Hypoalbuminemia）分级标准对照'],
          ['ClinicalTrials.gov', '肿瘤恶病质/营养不良临床研究离线快照（6 项代表性研究）', '2026-11-28', { url: 'https://clinicaltrials.gov/search?cond=Cancer+Cachexia', kind: 'hub', text: '官方检索入口 ↗', note: '官方检索入口，本台仅保存离线快照供粗筛对账' }, '展示研究三要素与粗筛符合度（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'ESMO',
          doc: 'Cancer cachexia in adult patients: ESMO Clinical Practice Guideline',
          version: '官方入口',
          entry: true,
          url: 'https://www.esmo.org/guidelines/guidelines-by-topic/supportive-and-palliative-care',
          note: 'ESMO 官网支持治疗指南目录（需注册）'
        },
        {
          org: 'ESPEN',
          doc: 'ESPEN practical guideline: Clinical nutrition in cancer',
          version: '官方入口',
          entry: true,
          url: 'https://www.espen.org/guidelines-home/espen-guidelines',
          note: 'ESPEN 官网指南目录'
        },
        {
          org: 'NCI',
          doc: 'Common Terminology Criteria for Adverse Events (CTCAE) v5.0',
          version: 'v5.0',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          kind: 'pdf'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 临床支持与干预全景',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://www.espen.org/guidelines-home/espen-guidelines',
        rationale: '严格按照 ESPEN / ESMO 公开指南结构，依次呈现阶梯营养干预、高能高蛋白配方、症状应对与胃动力维护、造瘘管路居家规范维护，不作个体排序推荐。'
      },
      intro: '癌症恶病质的临床营养干预遵循阶梯营养治疗（Dietary Counseling → ONS → Tube Feeding → PN）原则。早期识别厌食、早饱及味觉障碍等进食阻碍症状，结合规范口服营养补充（ONS）及适度抗阻力身体机能锻炼，有助于减缓肌少症进程。',
      points: [
        '阶梯营养干预模式：经口摄食能达到目标 60% 以上者首选饮食指导联合 ONS；经口摄入不足目标 60% 持续 1–2 周者，在消化道功能允许下首选管饲肠内营养（鼻肠管、PEG、PEJ）；肠功能严重衰竭时方考虑肠外营养（PN）。',
        '高能高蛋白配方与特殊营养素：推荐高能量密度（1.2–1.5 kcal/mL）、高乳清蛋白及富含 ω-3 多不饱和脂肪酸（EPA 2.0 g/d / DHA）配方制剂，对抗肿瘤慢性炎性分解代谢。',
        '症状应对与胃动力维护：针对早饱与腹胀，推荐少食多餐（每日 5–6 次）、餐间慢饮 ONS；在医生指导下合理应用胃肠动力药或食欲刺激药物，规避高油高糖刺激。',
        '造瘘管路居家规范维护：每日晨起检查造口固定刻度防移位；观察造口周围皮肤有无发红破溃渗液；给药前后必须单独充分温水冲洗，严禁粗暴研磨压碎缓释控释片剂注入。',
        '以上仅为公开指南中的常见营养支持与护理框架，不代表任何一项适合你；具体方案、配方选择与管路处置需要问你的医生。'
      ],
      sources: [
        {
          org: 'ESPEN',
          doc: 'ESPEN practical guideline: Clinical nutrition in cancer',
          version: '2021',
          original: false,
          url: 'https://www.espen.org/guidelines-home/espen-guidelines',
          secondaryUrl: 'https://www.espen.org/guidelines-home/espen-guidelines',
          note: '肿瘤临床营养指南官方入口'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 前沿药物与多模态研究趋势',
      intro: '国际前沿正积极探索靶向代谢与食欲中枢的创新机制，包括生长分化因子 15（GDF-15）单克隆抗体（如 Ponsegromab）、生长素受体激动剂（如 Anamorelin 阿那莫林）以及抗炎营养运动多模态联合方案（如 MENAC 研究），力图突破传统单纯补给热量的局限。',
      points: [
        'GDF-15 靶向抗体：GDF-15 与后脑区 GFRAL 受体结合是恶病质厌食恶心与体重丢失的关键驱动因素，靶向单抗临床研究显示出恢复瘦体重与改善食欲的潜力。',
        '胃生长素（Ghrelin）类似物：Anamorelin 通过刺激生长激素释放与中枢摄食神经元，在晚期肺癌及消化道肿瘤恶病质患者中呈现食欲评分与瘦体重增加。',
        '多模态综合干预（Multimodal Therapy）：以抗炎药物（NSAIDs）抑制系统性高炎症代谢 + 靶向高蛋白营养支持 + 针对性抗阻运动构筑三联防线，成为晚期恶病质延缓机能衰竭的主流探索方向。'
      ]
    }
  ]
}
