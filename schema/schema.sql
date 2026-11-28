/* 肿瘤相关恶病质与营养不良（Cancer Cachexia & Malnutrition · 小营宝 CachexPal · CX-012）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/家属视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 恶病质与临床营养数据层红线（0 主观判读列）：
 *   A. 全库 25 张表严禁出现任何判读类、分期推算类、危险度推算类或入选资格类列名；
 *   B. ESMO 2021 / Fearon 恶病质分期原话、GLIM 营养评估原话、PG-SGA 自评与肠内营养通路适应证仅原话照录，工作台绝不推算；
 *   C. 9 大分组 23 项核心指标（含 ANOREXIA_EARLY_SATIETY_GRADE / SARCOPENIA_FUNCTION_GRADE / GI_TOLERANCE_GRADE 三项离散散点）仅存客观测量值与参考区间；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 胰腺癌III期 · 6月减重11.8% · EPA高蛋白ONS / 食管鳞癌放化疗 · PEG胃造瘘短肽）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 营养干预或恶病质建档锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「胰腺癌恶病质多模式营养启治」「食管癌 PEG 肠内营养置管起点」
  action_plan   TEXT,            -- 临床营养科/肿瘤主诊医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 9大随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE / ESPEN / GLIM 条目，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 营养基线建档 / 强化干预第4周 / 第8周复评 / 满4月稳定期 / 居家维持随访
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 晨起空腹称重 / PG-SGA 自评 / 电子握力计 / 腹部CT L3-SMI / 生化免疫
  org           TEXT,            -- 检验/临床营养科机构或「患者自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、肿瘤恶病质与营养不良专属临床实体（7） ---------- */

/* 1. 肿瘤原发灶与 ESMO/Fearon/GLIM/PG-SGA 基线原话照录 */
CREATE TABLE IF NOT EXISTS cachexia_baseline (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_date            TEXT,            -- 临床营养评估报告日期
  primary_cancer_text      TEXT NOT NULL,   -- 原发肿瘤部位、病理与当前抗肿瘤治疗原话
  weight_history_verbatim  TEXT NOT NULL,   -- 6个月体重丢失率、常态体重与当前 BMI 原话照录
  cachexia_stage_verbatim  TEXT,            -- ESMO 2021 / Fearon 病历原话照录（工作台绝不推算）
  glim_verbatim_text       TEXT,            -- GLIM 表现型与病因型标准病历原话照录
  pgsga_verbatim_text      TEXT,            -- PG-SGA 患者自评与营养科评估原话照录
  sarcopenia_imaging_text  TEXT,            -- 腹部 CT L3-SMI / DXA / 握力与小腿围基线原话
  nutrition_route_text     TEXT,            -- 经口 ONS / 鼻肠管 / PEG 胃造瘘 / 空肠造瘘 / PN 通路原话
  assessment_org           TEXT,
  report_ref               TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER,
  created_on               TEXT
);

/* 2. 纵向体重丢失率、PG-SGA 与肌少症随访里程碑记录 */
CREATE TABLE IF NOT EXISTS nutrition_assessments (
  id                           INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key                  TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on                  TEXT NOT NULL,
  timepoint_label              TEXT NOT NULL,   -- baseline / week_4 / week_8 / month_4 / month_5_followup
  body_weight_kg               REAL,            -- 晨起空腹体重（kg）
  weight_loss_6m_pct           REAL,            -- 较 6 个月前常态体重丢失百分比（%）
  pgsga_score                  INTEGER,         -- PG-SGA 总分
  anorexia_early_satiety_grade INTEGER,         -- 厌食与早饱分级（0–3 离散节点）
  handgrip_kg                  REAL,            -- 优势手握力（kg）
  sarcopenia_function_grade    INTEGER,         -- 肌少症与起立行走功能分级（0–3 离散节点）
  prealbumin_mgl               REAL,            -- 血清前白蛋白（mg/L）
  report_note_verbatim         TEXT,            -- 临床营养科随访报告原话照录
  lab_org                      TEXT,
  note                         TEXT,
  is_private                   INTEGER NOT NULL DEFAULT 0,
  ver                          INTEGER NOT NULL DEFAULT 1,
  superseded_by                INTEGER,
  created_on                   TEXT
);

/* 3. ONS 口服营养、肠内管饲通路、抗恶病质药物与抗阻康复历程 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- ons_high_protein_oral / enteral_tube_peg_nj / parenteral_nutrition_support / appetite_anti_cachexia_rx / resistance_exercise_rehab / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text     TEXT,              -- 完整营养或药物方案原话
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  dose_adjust_cnt  INTEGER,           -- 配方/滴速/剂量调整次数
  cycle_count      INTEGER,           -- 持续周数或周期数
  cumulative_note  TEXT,              -- 关键蛋白能量达标率、EPA 剂量、管路护理与电解质核对备注
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中 / 维持随访中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 每日蛋白能量打卡与 ONS 依从性专护日志 */
CREATE TABLE IF NOT EXISTS intake_energy_logs (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on                TEXT NOT NULL,
  energy_kcal_kg           REAL,            -- 每日实际热量摄入（kcal/kg/d，目标 25–30）
  protein_g_kg             REAL,            -- 每日实际蛋白摄入（g/kg/d，目标 1.2–1.5）
  ons_daily_kcal           REAL,            -- 每日 ONS / 肠内制剂补充热量（kcal/d）
  anorexia_grade_val       INTEGER,         -- 厌食与早饱分级（0–3 离散节点）
  meal_pattern_note        TEXT,            -- 少量多餐（5–6餐）、餐间口服 ONS 与加餐情况
  appetite_med_note        TEXT,            -- 胰酶随餐、低剂量奥氮平/醋酸甲地孕酮/促动力药医嘱原话
  org                      TEXT,
  note                     TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER
);

/* 5. 肌少症握力、小腿围、L3-SMI 与居家抗阻康复专护日志 */
CREATE TABLE IF NOT EXISTS sarcopenia_muscle_logs (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on                 TEXT NOT NULL,
  handgrip_kg               REAL,            -- 优势手握力 HGS（kg）
  calf_circ_cm              REAL,            -- 小腿围（cm）
  l3_smi_val                REAL,            -- 第三腰椎骨骼肌指数 L3-SMI（cm²/m²）
  sarcopenia_grade_val      INTEGER,         -- 肌少症与起立行走功能分级（0–3 离散节点）
  kps_score                 INTEGER,         -- KPS 卡氏功能状态评分（0–100）
  exercise_rehab_note       TEXT,            -- 弹力带抗阻训练、坐站练习与蛋白补充协同记录
  org                       TEXT,
  note                      TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER
);

/* 6. 肠内营养通路（PEG/鼻肠管/造瘘）护理与胃肠耐受防线日志 */
CREATE TABLE IF NOT EXISTS tube_gi_care_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on          TEXT NOT NULL,
  access_type_text     TEXT,            -- 经口 ONS / 经皮内镜胃造瘘 PEG / 鼻肠管 NJ / 空肠造瘘
  gi_tolerance_val     INTEGER,         -- 胃肠耐受与吞咽/管饲反应分级（0–3 离散节点）
  formula_rate_note    TEXT,            -- 短肽/整蛋白配方类型、泵注速度与温度记录
  tube_flush_skin_note TEXT,            -- 脉冲冲管防堵、造口皮肤干燥度、外固定刻度核对
  swallow_aspiration_note TEXT,         -- 吞咽疼痛、呛咳风险与床头抬高 30–45° 记录
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 7. 全身炎症反应与再喂养综合征（磷/钾/镁/B1）安全监护日志 */
CREATE TABLE IF NOT EXISTS inflammation_metabolic_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  crp_mgl                REAL,            -- C 反应蛋白 CRP（mg/L）
  albumin_gl             REAL,            -- 血清白蛋白 ALB（g/L）
  prealbumin_mgl         REAL,            -- 血清前白蛋白 PA（mg/L）
  phosphate_mmol         REAL,            -- 血清无机磷（mmol/L，再喂养首防线）
  potassium_mmol         REAL,            -- 血清钾（mmol/L）
  magnesium_mmol         REAL,            -- 血清镁（mmol/L）
  refeeding_guard_note   TEXT,            -- 热量阶梯递增、维生素 B1 及补磷/补钾/补镁医嘱原话
  org                    TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / eating_distress / caregiver_burnout / weight_anxiety
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 吃不下饭的自责 / 家人催饭压力 / 管饲外观心理适应
  body          TEXT NOT NULL,
  author        TEXT,            -- 患者 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 PG-SGA 评分变化 / ONS 配方耐受 / 再喂养血磷复核 / PEG 维护）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 临床营养评估 / PG-SGA与体成分 / 腹部CT L3-SMI / 电解质与蛋白生化
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱或营养制剂配方原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_cachexia_baseline_profile ON cachexia_baseline(profile_key, assessed_date);
CREATE INDEX IF NOT EXISTS idx_nutrition_assessments_profile ON nutrition_assessments(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_intake_energy_profile ON intake_energy_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_sarcopenia_muscle_profile ON sarcopenia_muscle_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_tube_gi_care_profile ON tube_gi_care_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_inflammation_metabolic_profile ON inflammation_metabolic_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
