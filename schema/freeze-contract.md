# Schema 冻结契约（小营宝 CachexPal · 肿瘤相关恶病质与营养不良 · CX-012）

- 冻结迁移文件：`schema/0001_initial.sql`
- 全量镜像文件：`schema/schema.sql`
- SHA-256：`c567d3ca19f4595aa520985b012abcb42a16dd96136af7de039c01961c451b82`
- 冻结日期：`2026-11-28`

## 不可变契约

1. `0001_initial.sql` 冻结后禁止原地修改，后续变更只能新增 `0002_*.sql` 增量迁移。
2. `schema/schema.sql` 必须与 `schema/0001_initial.sql` 保持逐字节一致。
3. 全库 25 张表严禁出现任何判读类、分期推算类、危险度推算类或入选资格类列名；ESMO 2021 / Fearon 恶病质分期原话、GLIM 营养评估原话、PG-SGA 自评与肠内营养通路适应证仅原话照录。
4. 所有私密敏感表均带 `is_private` 字段（`feelings_logs` 缺省为 `1`），看板摘要 / 复诊导出 / AI 对话上下文三出口共享 `lib/privacy.mjs` 强制隔离。
