# 小营宝 CachexPal · 肿瘤恶病质与营养不良工作台

跨病种并发症线 CX-012 恶病质/营养不良患者工作台：体重丢失率追踪、PG-SGA 自评、每日能量蛋白质打卡与营养通路护理

> **工作台定位**：并发症线 CX-012 恶病质/营养不良（Cancer Cachexia & Malnutrition，`cachexia-workbench`，**小营宝 CachexPal**）  
> **诚实声明**：**0 患者访谈 · 0 临床审核**。本工作台依据 ESMO 2021 癌症恶病质临床实践指南与 ESPEN 肿瘤临床营养实践指南构建，仅供患者与家属复诊沟通准备、日常营养摄入打卡与通路护理归档。  
> **患者安全红线**：如出现严重进食呛咳、吸入性呼吸急促、呕血便血、造瘘管脱出移位或意识淡漠嗜睡，请立即拨打 120 或就近急诊！本台不自诊、不给处方推荐。

---

## 核心临床场景与患者侧边界（ESMO 2021 / ESPEN）

1. **恶病质分期与 6 个月体重丢失率追踪**：
   - 追踪 6 个月内无意体重丢失率 >5.0%，或基线 BMI <20.0 kg/m² 伴丢失 >2.0%，动态绘制晨起空腹体重波动曲线。
2. **PG-SGA 患者主观营养状况自评**：
   - 记录体重变化、摄食改变、早饱厌食症状影响及活动能力（0–1 分常规随访，2–3 分营养宣教，4–8 分需医护干预，≥9 分急需重度危重支持）。
3. **每日能量与蛋白质摄入打卡**：
   - 严格对照 ESPEN 能量目标（25–30 kcal/kg/d）与蛋白质目标（1.2–1.5 g/kg/d），自动盘点膳食、ONS 及管饲总和，计算每日亏空缺口。
4. **进食阻碍症状阶梯应对**：
   - 追踪厌食 VAS 评分、早饱程度（0–3 级）、吞咽困难（0–4 级）及化疗味觉金属异味，提供少食多餐（每日 5–6 次）与柠檬淡盐水漱口对策。
5. **口服全营养（ONS）与肠内管路（PEG/PEJ）护理**：
   - 医用高蛋白 ω-3 EPA 配方 ONS 餐间啜饮指导；
   - 肠内造瘘管路**脉冲式温水冲管（20–30 mL，推一下停一下防堵）**；
   - 喂养期间及喂养后**床头抬高 30°–45° 维持 30–60 分钟防误吸**；
   - 造口周围皮肤清洁与刻度固定核对。

---

## 9 组指标体系定义（27 项指标 · 含 3 项离散散点）

- **组 1：体重丢失率与体质指数 BMI**（`WEIGHT_LOSS_6M_PCT`、`CURRENT_WEIGHT`、`BODY_MASS_INDEX`）
- **组 2：骨骼肌消耗与机能储备**（`SARCOPENIA_FUNCTION_GRADE`【离散散点 dots】、`GRIP_STRENGTH`、`SMI_SKELETAL_MUSCLE_INDEX`、`MID_ARM_CIRCUMFERENCE`）
- **组 3：PG-SGA 患者主观营养评估**（`PG_SGA_TOTAL_SCORE`、`PG_SGA_STAGE_SCORE`）
- **组 4：每日热量摄入与目标缺口**（`DAILY_ENERGY_INTAKE`、`ENERGY_TARGET_ACHIEVEMENT_PCT`、`ENERGY_DEFICIT`）
- **组 5：蛋白质摄入与氮平衡储备**（`DAILY_PROTEIN_INTAKE`、`PROTEIN_PER_KG`、`PROTEIN_DEFICIT`）
- **组 6：厌食/早饱/吞咽困难症状负荷**（`ANOREXIA_EARLY_SATIETY_GRADE`【离散散点 dots】、`ANOREXIA_VAS`、`DYSPHAGIA_GRADE`）
- **组 7：血清白蛋白与系统性炎症**（`SERUM_ALBUMIN`、`PREALBUMIN`、`CRP_OR_NLR`）
- **组 8：口服营养补充 ONS 依从与耐受**（`GI_TOLERANCE_GRADE`【离散散点 dots】、`ONS_ACTUAL_DOSE_ML`、`ONS_COMPLIANCE_PCT`）
- **组 9：肠内通路安全与防误吸规范**（`TUBE_FLUSH_COMPLIANCE_PCT`、`ASPIRATION_PREVENTION_CHECK`、`STOMA_SITE_HEALTH_SCORE`）

---

## 双 Demo 画像规格

1. **赵德明（模拟档案 A）**：67 岁男 · 胃窦腺癌术后晚期癌症恶病质（ESMO 3 期）· 6 个月体重丢失 17.7%（65.0 kg → 53.5 kg）· PG-SGA 14 分重度营养不良 · 留置 PEJ 空肠造瘘恒温滴注 + ONS 辅助 · 满 5 月热量达标 98.8%、蛋白质 1.41 g/kg/d、体重回升至 55.4 kg、白蛋白达 31.8 g/L。
2. **孙雅琴（模拟档案 B）**：58 岁女 · 肺腺癌靶向联合化疗期前恶病质 · 6 个月体重丢失 5.7%（56.0 kg → 52.8 kg）· PG-SGA 6 分中度营养不良 · 化疗金属味与轻度早饱 · 全经口高蛋白膳食 + 每日 2 瓶 400 mL 高蛋白 EPA ONS 维持 · 满 5 月热量蛋白 100% 达标、体重巩固在 53.2 kg、白蛋白 36.5 g/L。

---

## 原型访问与开发验收

```bash
# 启动本地开发原型预览
open prototypes/index.html
# 或打开版本化原型
open prototypes/v0.1/index.html

# 运行前端门禁检查（语法 + CSS覆盖率）
node scripts/check-frontend-syntax.mjs .
node scripts/check-css-classes.mjs .

# 运行疾病概要链接断言
node scripts/check-primer-links.mjs

# 运行全套门禁
npm run check
```

- 规格设计详见 [docs/G1-SPEC.md](docs/G1-SPEC.md)
- 开发实施计划详见 [docs/DEV-PLAN.md](docs/DEV-PLAN.md)
- 历史记录与交接详见 [docs/TASKS.md](docs/TASKS.md)
