# 小营宝 CachexPal · 肿瘤恶病质与营养不良专业医学与产品规格（G1-SPEC）

> **工作台定位**：并发症线 CX-012 恶病质/营养不良（Cancer Cachexia & Malnutrition，`cachexia-workbench`，**小营宝 CachexPal**）
> **诚实声明**：**0 患者/家属访谈 · 0 临床审核**。本工作台所含 ESMO 2021 癌症恶病质临床实践指南（Cancer cachexia in adult patients: ESMO Clinical Practice Guideline）、ESPEN 肿瘤临床营养实践指南（ESPEN practical guideline: Clinical nutrition in cancer）及 CSCO 肿瘤恶病质诊治专家共识口径，**仅用于患者与家属复诊资料整理、日常营养与体重打卡归档及医患沟通准备**。
> **患者安全红线**：**如出现严重吞咽呛咳、吸入性呼吸急促、呕血便血、造瘘管脱出移位或嗜睡意识淡漠，请立即拨打 120 或就近急诊科救治！本工具不提供在线自诊、不给出营养处方建议或擅自停药/调药指导；所有肠内营养液配方、滴注速度及对症药物均须由主诊肿瘤科、胃肠外科或临床营养科医生评估决定。**

---

## 1. 硬性工程契约与命名空间（供 `@cachex-builder` 与 `@cachex-auditor` 对齐）

- `API_PREFIX = 'cachexia'`
- `PLUGIN_ID = 'cachexia-main'`
- `DB_FILE = 'cachexia_workbench.sqlite'`
- 前端全局命名空间：`window.CACHEXIA_APP`
- 临床试验粗筛全局导出：`globalThis.TRIAL_MATCH`（同时兼容 `TRIAL_MATCH.score(facts, prefs)` 与 `TRIAL_MATCH.items(facts, prefs)`）
- 路由入口：`dsh/index.js` 注册 `'/' + API_PREFIX` 与 `'/api/' + API_PREFIX`，`src/client.js` 中 `UI_ENTRY = '/cachexia/'`
- 门禁前置首两项：`package.json` 的 `check` 首两项必为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`（未定义 CSS 类 ≤ 2）
- 25 张 SQLite 表结构严守**0 主观判断列**（无 `diagnosis`、`risk_level`、`severity`、`judgment` 等派生判定列）。

---

## 2. 肿瘤恶病质与营养不良临床指南原话与患者侧边界（ESMO 2021 / ESPEN）

恶性肿瘤恶病质（Cancer Cachexia）是由高代谢亢进与机体慢性全身性炎症（IL-6, TNF-α, GDF-15）共同介导的多器官消耗综合征。其本质区别于单纯饥饿，单纯补给普通热量不能完全逆转肌肉分解。

### 2.1 ESMO 2021 恶病质三大临床分期与诊断金标准原话

1. **前恶病质（Pre-cachexia，第 1 阶段）**：
   - 临床表现：无意体重丢失率 ≤5.0%，伴随早期食欲减退（厌食）、进餐早饱感与代谢改变。
   - 干预意义：可逆转黄金窗口期，首选营养宣教、个体化高密度膳食及口服营养补充（ONS）。
2. **癌症恶病质（Cancer Cachexia，第 2 阶段）**：
   - 满足以下三项标准之一即可确诊：
     - **6 个月内无意识体重丢失率 >5.0%**（排除单纯脱水或禁食）；
     - **基线体质指数 BMI <20.0 kg/m² 且 6 个月内体重丢失率 >2.0%**；
     - **伴随四肢骨骼肌减少症（CT L3 截面骨骼肌指数 SMI 男 <41.0 cm²/m²，女 <34.3 cm²/m²，或握力男 <28 kg / 女 <18 kg）且体重丢失率 >2.0%**。
   - 临床表现：进行性骨骼肌衰减、厌食加重、全身慢性炎症反应（CRP 升高、前白蛋白走低）。
3. **难治性恶病质（Refractory Cachexia，第 3 阶段）**：
   - 临床特征：极重度分解代谢亢进、抗肿瘤抗癌治疗耐受失败、ECOG 身体状态评分 3–4 分、预期生存期 <3 个月。
   - 干预意义：转向姑息舒适支持，缓解腹胀口干等痛苦症状，减轻家属对强迫进食的焦虑。

### 2.2 PG-SGA 患者主观营养状况自评（Scored PG-SGA）患者端记录口径

PG-SGA 是国际肿瘤临床营养公认的评估标准，工作台患者自评记录 Box 1–4 客观事实：
- **Box 1 体重历史（Weight History）**：记录患病前基线健康体重、1 个月前体重与 6 个月前体重，自动呈现 6 个月丢失率绝对值与趋势。
- **Box 2 摄食情况（Food Intake）**：记录进食量（如常、比平时少、仅半流质、仅流质、主要靠 ONS、依靠管饲肠内营养）。
- **Box 3 症状影响（Symptoms）**：记录厌食（食欲减退 VAS）、进食早饱感（进食数口即饱胀）、吞咽困难（固食/流质）、味觉异常（金属味/苦味）、恶心腹胀。
- **Box 4 活动能力与机能（Activities and Function）**：记录正常活动、轻微受限、步履缓慢需休息、卧床时间。
- **分级处置标准**：
  - `0–1 分`：维持常规营养监测与健康随访；
  - `2–3 分`：患者及家属营养宣教与进食对症调整；
  - `4–8 分`：需临床营养师与专科医护联合介入干预（启动 ONS 补充与药物调理）；
  - `≥9 分`：急需启动危重多学科营养支持（评估肠内造瘘或强化医学肠内营养）。

### 2.3 每日热量与蛋白质摄入目标与打卡计算（ESPEN 临床标准）

- **每日总热量（Energy）**：ESPEN 推荐肿瘤患者每日能量目标为 **25–30 kcal/kg/d**。
  - 示例：54 kg 患者每日需求为 `1350–1620 kcal/d`（均值基准约 1500 kcal/d）。
  - 摄入缺口计算：`ENERGY_DEFICIT = 目标需求 - 实际摄入总热量`。
  - 达标警戒线：若连续 1–2 周经口摄入不足目标需求的 **60%**，为启动医学营养管饲的硬性临床指征。
- **每日蛋白质（Protein）**：ESPEN 推荐肿瘤患者蛋白质供给量为 **1.2–1.5 g/kg/d**（高分解代谢时可达 1.5–2.0 g/kg/d）。
  - 示例：54 kg 患者每日蛋白需求为 `65–81 g/d`。
  - 强化要求：鼓励摄入高生物价优质蛋白质（鱼禽肉蛋奶）及富含支链氨基酸（BCAA）与乳清蛋白的医用制剂。

### 2.4 口服营养补充（ONS）规范与进食障碍应对

- **医用 ONS 处方规范**：推荐高能量密度（1.2–1.5 kcal/mL）、高蛋白、富含 ω-3 多不饱和脂肪酸（EPA 1.5–2.0 g/d）的特医食品（FSMP）。
- **服用技巧**：少量多次，安排在两餐之间（上午 10:00、下午 15:30）慢饮啜饮，严禁餐前快速暴饮避免加重早饱。
- **化疗味觉障碍**：餐前以淡盐水或柠檬片薄荷水漱口，多用非金属餐具，利用天然香料刺激嗅觉。

### 2.5 肠内营养通路（PEG/PEJ/鼻肠管）安全与防误吸四大护理规范

1. **脉冲温水冲管（Push-Pause Technique）**：
   - 每次连续输注前后、每次管内给药前后，必须使用 **20–30 mL 温开水（37–40℃）**以脉冲式手法冲洗导管（推一下停一下），防止蛋白质沉淀结垢堵管。
2. **黄金体位床头抬高 30°–45°（严防吸入性肺炎）**：
   - 无论是经口进食呛咳患者还是管饲患者，输注期间及输注后必须保持**床头抬高 30°–45° 半卧位**，输注完毕后**维持半卧位至少 30–60 分钟**，绝对禁止立即平卧！
3. **胃潴留监测**：
   - 经胃造瘘或胃管喂养者，喂养前抽吸胃残留量若 **>150–200 mL**，应暂停或减速，警惕胃瘫与反流误吸。
4. **造口周围皮肤与刻度核对**：
   - 每日晨起核查导管外露刻度标记（如赵德明 PEJ 固定 12 cm）；观察造口有无渗液、发红、肉芽肿；敷料潮湿立即更换。

---

## 3. 9 组指标体系定义（全量 27 项指标 · 含 3 项离散散点）

| 序号 | 分组 Key 与标题 | 指标 Code | 指标名称与单位 | 图表模式 | 离散散点 | 临床参考与判定标准 |
| --- | --- | --- | --- | --- | --- | --- |
| **组 1** | `weight_loss_bmi_trend`<br>1. 体重丢失率与体质指数 | `WEIGHT_LOSS_6M_PCT` | 6个月体重丢失率 (%) | curve | 否 | ≤5.0% 稳定，>5.0% 提示恶病质风险 |
| | | `CURRENT_WEIGHT` | 晨起空腹体重 (kg) | curve | 否 | 每日晨起排空后轻衣称重 |
| | | `BODY_MASS_INDEX` | 身体质量指数 BMI (kg/m²) | curve | 否 | <18.5 消瘦，<20.0 营养不良高危切点 |
| **组 2** | `sarcopenia_body_composition`<br>2. 骨骼肌消耗与机能储备 | `SARCOPENIA_FUNCTION_GRADE` | 肌少症躯体机能分级 (0–3 级) | **dots** | **是** | 0=正常 · 1=起坐缓慢 · 2=需搀扶 · 3=卧床虚弱 |
| | | `GRIP_STRENGTH` | 优势手握力 (kg) | curve | 否 | 男 >28.0 kg，女 >18.0 kg 为正常线 |
| | | `SMI_SKELETAL_MUSCLE_INDEX` | CT L3骨骼肌指数 (cm²/m²) | curve | 否 | 男 <41.0，女 <34.3 确诊肌少症 |
| | | `MID_ARM_CIRCUMFERENCE` | 上臂围 MAC (cm) | curve | 否 | 评估外周肌群与皮下脂肪消耗 |
| **组 3** | `pg_sga_assessment`<br>3. PG-SGA 主观营养评估 | `PG_SGA_TOTAL_SCORE` | PG-SGA 患者自评总分 (分) | curve | 否 | 0–1常规，2–3宣教，4–8干预，≥9急需危重支持 |
| | | `PG_SGA_STAGE_SCORE` | PG-SGA 营养等级分级 (1–3 级) | curve | 否 | 1=A级(良好)，2=B级(中度)，3=C级(重度) |
| **组 4** | `caloric_energy_intake`<br>4. 每日热量摄入与目标缺口 | `DAILY_ENERGY_INTAKE` | 每日实际摄入热量 (kcal/d) | curve | 否 | ESPEN 推荐 25–30 kcal/kg/d |
| | | `ENERGY_TARGET_ACHIEVEMENT_PCT` | 热量目标达标率 (%) | curve | 否 | <60% 持续1–2周为管饲指征 |
| | | `ENERGY_DEFICIT` | 每日热量亏空缺口 (kcal/d) | curve | 否 | 需求量 - 实际摄入量 |
| **组 5** | `protein_nitrogen_balance`<br>5. 蛋白质摄入与氮平衡 | `DAILY_PROTEIN_INTAKE` | 每日实际蛋白摄入总量 (g/d) | curve | 否 | 优质蛋白与高蛋白 ONS 总和 |
| | | `PROTEIN_PER_KG` | 单位体重蛋白摄入 (g/kg/d) | curve | 否 | ESPEN 推荐 1.2–1.5 g/kg/d |
| | | `PROTEIN_DEFICIT` | 每日蛋白质摄入缺口 (g/d) | curve | 否 | 目标蛋白量 - 实际摄入量 |
| **组 6** | `anorexia_satiety_dysphagia`<br>6. 厌食/早饱/吞咽困难 | `ANOREXIA_EARLY_SATIETY_GRADE` | 厌食与早饱临床分级 (0–3 级) | **dots** | **是** | 0=无 · 1=轻微 · 2=进餐半碗即胀 · 3=严重拒食 |
| | | `ANOREXIA_VAS` | 食欲减退自评 VAS (0–10 分) | curve | 否 | 0 分食欲佳，10 分极度厌食 |
| | | `DYSPHAGIA_GRADE` | 吞咽困难功能分级 (0–4 级) | curve | 否 | 0=普食 · 1=细嚼 · 2=半流 · 3=全流 · 4=无法咽下 |
| **组 7** | `serum_protein_inflammation`<br>7. 血清白蛋白与系统炎症 | `SERUM_ALBUMIN` | 血清白蛋白 Albumin (g/L) | curve | 否 | 正常 35–50，<30 显著低蛋白血症水肿 |
| | | `PREALBUMIN` | 血清前白蛋白 (mg/L) | curve | 否 | 正常 200–400，反映近 2–3 天急性代谢 |
| | | `CRP_OR_NLR` | C 反应蛋白 CRP (mg/L) | curve | 否 | 正常 <8.0，高值提示高代谢炎症亢进 |
| **组 8** | `ons_intake_tolerance`<br>8. 口服营养 ONS 依从耐受 | `GI_TOLERANCE_GRADE` | 胃肠喂养耐受分级 (0–3 级) | **dots** | **是** | 0=良好 · 1=排气腹胀 · 2=稀便减速 · 3=腹泻换型 |
| | | `ONS_ACTUAL_DOSE_ML` | 每日 ONS 实际饮用量 (mL/d) | curve | 否 | 医用高能高蛋白口服营养液 |
| | | `ONS_COMPLIANCE_PCT` | ONS 目标摄入完成率 (%) | curve | 否 | 实际服用量 / 医嘱推荐量 × 100% |
| **组 9** | `enteral_access_safety`<br>9. 肠内通路安全与防误吸 | `TUBE_FLUSH_COMPLIANCE_PCT` | 脉冲温水冲管依从率 (%) | curve | 否 | 每次喂养/给药前后温水冲管打卡 |
| | | `ASPIRATION_PREVENTION_CHECK` | 床头抬高 30–45° 维持率 (%) | curve | 否 | 喂养中及喂养后 30–60min 维持半卧位 |
| | | `STOMA_SITE_HEALTH_SCORE` | 造口周围皮肤健康评分 (0–3 级) | curve | 否 | 0=干燥清洁 · 1=轻红 · 2=渗液肉芽 · 3=感染 |

---

## 4. 双 Demo 画像临床规格

### 4.1 画像 A：赵德明（胃窦腺癌术后晚期癌症恶病质 · PEJ 空肠造瘘管饲）

- **基本信息**：男，67 岁。胃窦低分化腺癌根治术（毕 II 式空肠吻合）后，辅助 FOLFOX4 化疗中。
- **恶病质诊断**：恶病质（ESMO 2021 分期第 2–3 阶段）。
- **体重基线**：患病前平素健康体重 65.0 kg，6 个月内体重骤降至 53.5 kg（绝对丢失 11.5 kg，丢失率 17.7%）；当前 BMI 18.1 kg/m²。
- **症状与机能**：严重早饱（进餐数口即上腹膨隆闷胀）、厌食 VAS 7.5 分、吞咽干燥食物胸骨后哽噎感；骨骼肌机能分级 2 级（步态迟缓需搀扶），握力 19.2 kg。
- **营养评估**：基线 PG-SGA 14 分（C 级重度营养不良），白蛋白 27.2 g/L（低蛋白水肿），前白蛋白 98 mg/L，CRP 28.5 mg/L。
- **通路与支持**：留置 PEJ 经皮内镜下空肠造瘘管（14Fr，外露刻度固定 12 cm），使用肠内营养泵恒温（38℃）匀速泵注整蛋白全营养液 1000 mL/d + 餐间啜饮高蛋白 ONS 200 mL/d。
- **随访演进（满 5 月）**：通过每日脉冲冲管（100% 依从）与 35°–45° 床头抬高（98% 依从），热量摄入达到 1580 kcal/d（达标率 98.8%），蛋白质达 78 g/d（1.41 g/kg/d），体重回升并巩固在 55.4 kg，白蛋白达到 31.8 g/L，PG-SGA 改善至 6 分，造口干燥愈合良好。

### 4.2 画像 B：孙雅琴（肺腺癌靶向联合化疗期前恶病质 · 全经口 + 高蛋白 ONS）

- **基本信息**：女，58 岁。右肺腺癌（EGFR 19del 突变），三代 TKI 联合培美曲塞化疗期。
- **恶病质诊断**：前恶病质阶段（Pre-cachexia，ESMO 2021 分期第 1 阶段，可逆窗口期）。
- **体重基线**：健康体重 56.0 kg，近半年降至 52.8 kg（丢失 3.2 kg，丢失率 5.7%）；BMI 20.6 kg/m²。
- **症状与机能**：化疗后味觉减退与口腔金属异味、肉类恶心、轻度早饱（进餐量减少 1/3）、无吞咽障碍；握力 18.5 kg。
- **营养评估**：基线 PG-SGA 6 分（B 级中度营养不良），白蛋白 34.2 g/L，前白蛋白 175 mg/L，CRP 8.5 mg/L。
- **通路与支持**：全经口饮食，无需置管；启动高蛋白富含 ω-3 EPA 配方医用 ONS 每日 2 瓶（400 mL/d），配合淡盐水/柠檬片餐前漱口及少食多餐。
- **随访演进（满 5 月）**：每日摄入热量达到 1500 kcal/d（100% 达标），蛋白质摄入达到 70 g/d（1.32 g/kg/d），体重稳定在 53.2 kg 未再下滑，白蛋白恢复至 36.5 g/L，前白蛋白 215 mg/L，握力达 21.4 kg，PG-SGA 降至 2 分（A 级营养良好）。

---

## 5. 25 张 SQLite 数据表架构规划（0 主观判断列）

供 `@cachex-builder` 生产构建 100% 对齐：

1. `subjects` / `profiles`：患者档案主表（id, name, age_years, tag, headline, anchor_date, is_demo, created_at）
2. `cachexia_records`：恶病质初诊与临床分期原话表（primary_cancer_text, cachexia_stage_text, weight_baseline_text, symptoms_text, access_route_text）
3. `metric_defs`：27 项指标元数据表（metric_key, title, short_title, category, unit, decimals, chart_mode, is_discrete, color, note）
4. `metric_groups`：9 大指标分组字典表（group_key, title, sort_order）
5. `metric_observations`：时间轴测量流水事实表（profile_id, metric_key, assessed_on, val_numeric, unit, care_phase, note, org）
6. `daily_energy_logs`：每日热量摄入明细表（profile_id, logged_date, oral_kcal, ons_kcal, enteral_kcal, total_kcal, target_kcal, deficit_kcal）
7. `daily_protein_logs`：每日蛋白质摄入打卡表（profile_id, logged_date, dietary_protein_g, ons_protein_g, total_protein_g, per_kg_g, deficit_g）
8. `pg_sga_assessments`：PG-SGA 综合自评表（profile_id, assessed_date, box1_wt_score, box2_intake_score, box3_symptom_score, box4_func_score, total_score, stage_score）
9. `anorexia_symptom_logs`：早饱厌食症状跟踪表（profile_id, logged_date, anorexia_grade, vas_score, satiety_grade, early_full_note）
10. `dysphagia_logs`：吞咽困难程度随访表（profile_id, logged_date, dysphagia_grade, solid_food_status, liquid_aspiration_risk, note）
11. `body_composition_measurements`：人体成分测定表（profile_id, measured_date, current_weight, height_cm, bmi, grip_kg, smi_cm2_m2, mac_cm）
12. `enteral_access_routes`：肠内管路基本档案表（profile_id, route_type, tube_french_size, insertion_date, fixed_mark_cm, stoma_location）
13. `tube_care_logs`：管路脉冲冲管与护理记录表（profile_id, logged_date, flush_volume_ml, flush_compliance, stoma_score, patency_status）
14. `aspiration_prevention_logs`：防误吸体位打卡表（profile_id, logged_date, bed_elevation_degree, duration_minutes, gastric_residual_ml, compliance_flag）
15. `gi_tolerance_logs`：胃肠喂养耐受记录表（profile_id, logged_date, tolerance_grade, diarrhea_frequency, stool_form, infusion_speed_mlh）
16. `ons_prescriptions`：口服营养补充配方处方表（profile_id, formula_name, target_daily_ml, target_protein_g, epa_mg, instructions）
17. `ons_intake_logs`：ONS 每日实际摄入打卡表（profile_id, intake_date, actual_ml, compliance_pct, timing_note）
18. `treatments`：营养支持方案与历程表（profile_id, course_kind, title, regimen_text, start_date, end_date, status_text, org）
19. `medications`：在用辅助药物表（profile_id, name, schedule, since_date, purpose_note）
20. `clinical_trials_snapshot`：恶病质临床研究离线快照表（nct_id, title, conditions, interventions, study_type, phase, overall_status, has_china_site）
21. `saved_trials`：患者收藏临床研究表（profile_id, nct_id, tier_label, status_note, matched_count, checked_count）
22. `documents`：医学报告与检验原件归档表（profile_id, file_name, doc_type, doc_date, state, org）
23. `hospitals`：就诊医院与专科门诊联络备忘表（profile_id, hospital_name, dept_name, contact_person）
24. `consult_questions`：门诊复诊问题清单表（profile_id, question_text, added_date, status, answer_note）
25. `private_feelings`：私密感受隔离记录表（profile_id, logged_date, feeling_text, is_private TINYINT DEFAULT 1）
