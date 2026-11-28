# 小营宝 CachexPal 开发计划（DEV-PLAN）

> 与 `docs/TASKS.md` 的分工：TASKS 记当前任务状态与交接，本文件记工程排期、实施顺序、完成定义（DoD）与门禁验证判据。
> 版本：v0.1.0 · 编制日期：2026-11-28 · 当前闸口：G1 ✅ / G2 🟡 / G3 ⬜

---

## 一、总原则

1. **闸口先行**：G1（SPEC/需求边界对齐）✅ → G2（原型与 9 组指标卡交互确认）🟡 → G3（冻结 25 张 SQLite 表结构）⬜ → 才写 `src/` 与迁移。
2. **原型即合同**：`prototypes/v0.1/` 与 `prototypes/index.html` 是布局、文案、二级导航与视觉交互的唯一合同，parity 目标 100%。
3. **口径可执行**：ESMO 2021 恶病质 6 个月体重丢失率 >5.0%、BMI<20 伴丢失 >2.0%、PG-SGA 0–1/2–3/4–8/≥9 分级、每日热量 25–30 kcal/kg/d、蛋白质 1.2–1.5 g/kg/d、冲管防堵 20–30 mL 温水脉冲式冲洗、床头抬高 30°–45° 维持 30–60min 防误吸等核心医学规则，全部纳入静态断言与单测。
4. **双门禁前置**：`package.json` 的 `check` 首两项必为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`（未定义 CSS 类 ≤ 2）。
5. **数据事实源唯一**：25 张 SQLite 数据表一律 0 主观判断列，无 `diagnosis`、`risk_level`、`severity` 等派生列；私密记录严格三出口隔离。

---

## 二、工作分解与实施阶段（P0–P6）

| 阶段 | 单元 | 产出与目标 | 进入条件 | 完成判据 (DoD) |
| --- | --- | --- | --- | --- |
| **P0 结构** | 家族一致性与规范 | `docs/G1-SPEC.md`、`docs/DEV-PLAN.md`、`README.md`、`lib/identity.js` 统一前缀 | 启动简报 | `node scripts/check-css-classes.mjs` 0 缺失类，链接检查 0 失败 |
| **P1 骨架** | 原型与静态交付 | `prototypes/index.html`、`prototypes/v0.1/` 全套 9 个核心文件就绪 | P0 | 原型可直接在浏览器运行，双 Demo 档案切换流畅，3D 翻转卡无缝动作 |
| **P2 数据** | 25 张 SQLite 表与迁移 | `schema/0001_initial.sql`、`src/store/`、种子数据初始化 | **G3 签认** | 25 张表结构健全，`check-schema-words.mjs` 0 违规命名，迁移可重放 |
| **P3 算法** | 临床试验粗筛与指标纯函数 | `src/trial-match.js`、指标格式化与多指标一图秀算法 | T02 | `check-trial-matching.mjs` 通过，`check-trial-chain.mjs` 四段齐备 |
| **P4 页面** | 生产版 public/ 与 client | 移植 public/ 8 大业务 Tab、3D 翻转卡、一图秀（padR=168）、原生 AI 面板接入 | T02+T03 | `check-ui-parity.mjs` 绿，`check-wording.mjs` 0 命中 |
| **P5 集成** | 门禁与自测套件 | `test/*.test.mjs` 全套单测（16/16 PASS）与 `npm run check`（25/25 PASS） | P4 | `npm test` 与 `npm run check` 全绿，无告警与报错 |
| **P6 验收** | 视觉走查与交付 | 截取看板、指标翻转、一图秀实渲截图并核验 | P5 | Auditor 截图完成，交付物就绪 |

---

## 三、P4 业务模块实施顺序（先硬后软 · 聚焦并发症核心）

1. **care（安全专护）**：
   - 包含冲管防堵脉冲手法、30°–45° 床头抬高防误吸体位、胃潴留警戒线及早饱少食多餐策略；
   - 确立并发症工作台的安全生命防线，严守急诊红旗。
2. **metrics（9 组指标卡与 3D 翻转卡）**：
   - 实现 27 项临床指标卡片，正面展示最新值、较前次变动、状态标签；
   - 点击 3D 翻转至背面，呈现 ESMO/ESPEN 临床标准原话及近 4 次历史测量。
3. **timeline（多指标一图秀与离散分级轨）**：
   - 5 刻度时间轴 + 顶部 3 泳道干预历程；
   - padR = 168 右侧末端标签防重叠算法；
   - 3 项离散散点轨：`ANOREXIA_EARLY_SATIETY_GRADE`、`SARCOPENIA_FUNCTION_GRADE`、`GI_TOLERANCE_GRADE`。
4. **treatment（营养支持与通路方案）**：
   - 记录管饲肠内营养（PEJ/PEG）、口服全营养补充（ONS）及胃动力调理方案；
   - 恶病质临床分期原话与 PG-SGA 自评历史。
5. **trials（临床研究粗筛）**：
   - 6 项恶病质快照研究与符合度纯函数匹配；
   - 健康志愿者硬排除与登记状态未核实声明。
6. **dashboard / records / visits**：
   - 看板全景与危急征象；
   - 资料原件与药物备忘；
   - 复诊问题清单与私密三出口隔离。

---

## 四、每个单元完成定义（DoD）

- **语法与代码**：`node scripts/check-frontend-syntax.mjs .` 绿，全部 JS/MJS 语法合规。
- **外观与 CSS**：`node scripts/check-css-classes.mjs . --max-missing 2` 绿，未定义类 ≤ 2（当前为 0 类）。
- **链接与资料**：`node scripts/check-primer-links.mjs` 绿，ESMO/ESPEN/NCI CTCAE 链接合法声明。
- **文案红线**：`node scripts/check-wording.mjs` 0 命中，绝不出现断言诊断、分级结论、用药建议或生存期预后。
- **三出口隔离**：私密日记绝对不进入 AI 对话输入框、不进入导出单、不进入汇总摘要。

---

## 五、风险防范与对策

| 风险点 | 表现与潜在隐患 | 严格防范对策 |
| --- | --- | --- |
| 误吸窒息风险 | 卧床患者平卧喂养致吸入性肺炎 | 工作台全局高亮「床头抬高 30°–45° 维持 30–60 分钟」黄金体位要求 |
| 导管结垢堵管 | 未及时冲管致造瘘管报废拔管 | 每日脉冲冲管打卡（20–30 mL 温水），单药单独研磨冲洗 |
| 强迫进食加重呕吐 | 家属因恶病质焦虑强迫进食 | 宣教少食多餐（每日 5–6 次）、餐间慢饮 ONS、必要时管饲的阶梯理念 |
| 底本病种残留 | 复制模板留下其他病种名 | `check-derivative-leftovers.mjs` 扫描 83 个文件，确保 0 残留 |
| 派生判断落库 | 把 C 级重度当诊断列写入 SQLite | 严格遵循 0 主观判断列，分级与达标率只在展示层函数动态计算 |
