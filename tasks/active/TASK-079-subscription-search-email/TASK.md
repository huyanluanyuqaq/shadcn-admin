# TASK-079 — 订阅管理搜索框增加邮箱搜索

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-079
Status: ACTIVE
Owner: executor@box-agent-2026-12-24
Risk: normal
Branch: feat/TASK-079-subscription-search-email
PR: #75
Updated: 2026-12-24

## 任务契约

**目标：**
订阅管理页（/subscriptions）顶部搜索框除现有「订阅名称 / 订阅地址 / 绑定客户名称」外，增加按邮箱模糊搜索；服务端 GET /api/subscriptions?q 的匹配范围扩展为四字段 OR，前端 placeholder 同步体现。

**邮箱口径（REV-1，人类澄清，2026-12-24）：** 邮箱指「订阅所绑定客户的邮箱」`customers.email`，**不是**订阅自身的 `subscriptions.email`（原契约按 `subscriptions.email` 定义已作废）。

- `GET /api/subscriptions?q` 匹配范围 = 订阅名称（`subscriptions.name`）、订阅地址（`subscriptions.url`）、绑定客户名称（`customers.name`）、绑定客户邮箱（`customers.email`），四字段 OR 模糊匹配。
- 沿用 SQLite LIKE 默认语义与 300ms 防抖，服务端执行筛选；`q` 与各筛选、排序、分页仍为 AND。
- 订阅自身 `subscriptions.email` 不纳入匹配；`emailBindings.email` 不纳入；未绑定客户（`customer_id IS NULL`）的订阅不因邮箱 / 客户名关键字命中（但可被自身名称 / 地址命中）。

**范围（File Scope）：**

- `resources.ts`（**不改 searchCols**；在现有 `searchCondition` 内把客户匹配扩展为 `customers.name` 与 `customers.email` 的 OR，保持单一 EXISTS 关联子查询，避免重复子查询；具体写法由执行位定；crud.ts 仍在非范围）——实际路径 `server/src/routes/resources.ts`
- `subscriptions-table.tsx`（placeholder 维持「搜索订阅名称、地址、客户名称或邮箱…」，已体现邮箱，无需再改文案）——`src/features/subscriptions/components/subscriptions-table.tsx`
- `subscriptions-table.test.tsx`（placeholder 属性断言维持现值；补充 / 确认 q 防抖用例不改语义）——`src/features/subscriptions/components/subscriptions-table.test.tsx`
- `smoke.ts`（新增「按绑定客户邮箱关键字搜到订阅」与「按不存在关键字返回 0 条」两项；另增负向项「未绑定客户的订阅（其 subscriptions.email 含该邮箱片段）不被客户邮箱关键字命中」；文件头覆盖说明改为 TASK-079 对应口径）——`server/scripts/smoke.ts`
- `api-contract.md`（q 的匹配字段更新为「订阅名称、订阅地址、绑定客户的名称、绑定客户的邮箱（四者 OR 模糊匹配；未绑定客户的订阅只参与前两者）」）——`docs/technical/api-contract.md`
- `tasks/active/TASK-079-subscription-search-email/TASK.md`（执行位建单与状态迁移）

**非范围：**

crud.ts、server/src/db/**（无 schema / 迁移）、shared/**、api.ts（SubscriptionListParams 已有 q）、src/components/data-table/**、匹配订阅自身 subscriptions.email 或 emailBindings.email、前端全量拉取本地过滤、其他资源搜索字段、CI 与受保护规则。

**验收标准：**

- [ ] AC-1：冒烟新增项「按绑定客户邮箱关键字搜索订阅」通过——目标订阅必须绑定一个客户，且订阅 name / url / subscriptions.email 及客户 name 均不含该邮箱片段，命中只能来自 customers.email；验证：SMOKE_BASE_URL=... pnpm --filter server smoke；期望 200 且 items 含目标订阅 id；并附负向断言：未绑定客户的订阅即使 subscriptions.email 含该片段也不在结果中。
- [ ] AC-2：冒烟新增项「按不存在的关键字搜索订阅返回 0 条」通过（total === 0，防 OR 条件恒真）；且 q 与 customerId / poolId / syncStatus / enabled、排序、分页叠加为 AND，既有冒烟项无回归（失败集与基线逐字相同）。
- [ ] AC-3：subscriptions-table.test.tsx 断言通过——搜索框 input[placeholder] 属性值为「搜索订阅名称、地址、客户名称或邮箱…」；输入邮箱关键字经防抖后 useSubscriptionsQuery 收到 q；既有用例不删不改语义。
- [ ] AC-4：pnpm exec vitest run --browser.headless src/features/subscriptions/components/subscriptions-table.test.tsx 通过；pnpm exec eslint / pnpm exec prettier --check / pnpm exec tsc -b / pnpm --filter server typecheck 通过。
- [ ] AC-5：PR 最新 head 的 install-lint-build、audit、traceability 全绿，每个提交含 Refs: TASK-079；git status --short 仅含 File Scope 内文件与任务档案自身。
- [ ] AC-6：验证只允许用快照库（VACUUM INTO 到 E:/AiData/），禁止向 server/data/app.db 写测试行；冒烟服务端保持调度器启用（不设 ENABLE_SCHEDULER=false）。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 起点：`origin/main`（0b608c5）。

## 当前交接

Next action: 主控位：核对 REV-1 修订后的任务契约并回复 START
Blocked by: 无

## 交付与验证

**变更文件：**

- 待实施

**验证证据：**

- 待实施

**偏差与遗留：**

- 无

## 审核与收口

Verdict: 待审核
阻断项: 无
收口: 无

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-24 | 主控位 | ISSUED | 发出 TASK-079 契约（订阅管理搜索框增加邮箱搜索） |
| 2026-12-24 | 执行位 | CREATED | 从 `origin/main`（0b608c5）新建分支 `feat/TASK-079-subscription-search-email`，创建本任务单（Status: ACTIVE）；Draft PR #75 已创建 |
| 2026-12-24 | 执行位 | WAITING | 建单回执发出后等待主控位 START；未收到 START 前不实施 |
| 2026-12-24 | 主控位 | REV-1 | 人类澄清邮箱口径为绑定客户邮箱 `customers.email`（`subscriptions.email` 口径作废）；修订目标 / File Scope / 非范围 / AC-1（并关联 AC-2、AC-3 措辞）；AC-1–AC-3 保持未勾 |
| 2026-12-24 | 执行位 | REVISED | 已将 REV-1 写入任务单并同步 PR #75 描述；等待主控位核对后 START，未实施 |