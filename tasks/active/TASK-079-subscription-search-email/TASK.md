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
订阅管理页（/subscriptions）顶部搜索框除现有「订阅名称 / 订阅地址 / 绑定客户名称」外，增加按邮箱模糊搜索；服务端 GET /api/subscriptions?q 的匹配范围扩展为四字段 OR，前端 placeholder 同步体现。邮箱口径定义为订阅自身的 subscriptions.email（详情面板「关联邮箱」，2026-12-17 人类裁决必填），沿用 SQLite LIKE 默认语义与 300ms 防抖，服务端执行筛选。

**范围（File Scope）：**

- `resources.ts`（/subscriptions 的 searchCols 增加 subscriptions.email；复用现有 crud.ts 的 searchCondition，不改工厂）——实际路径 `server/src/routes/resources.ts`
- `subscriptions-table.tsx`（placeholder 改为「搜索订阅名称、地址、客户名称或邮箱…」）——`src/features/subscriptions/components/subscriptions-table.tsx`
- `subscriptions-table.test.tsx`（placeholder 属性断言更新）——`src/features/subscriptions/components/subscriptions-table.test.tsx`
- `smoke.ts`（正向 + 负向冒烟各 1 项、文件头覆盖说明补 TASK-079）——`server/scripts/smoke.ts`
- `api-contract.md`（订阅 q 匹配字段说明更新为四字段）——`docs/technical/api-contract.md`
- `tasks/active/TASK-079-subscription-search-email/TASK.md`（执行位建单与状态迁移）

**非范围：**

crud.ts、server/src/db/**（无 schema / 迁移）、shared/**、api.ts（SubscriptionListParams 已有 q）、src/components/data-table/**、匹配 customers.email 或 emailBindings.email、前端全量拉取本地过滤、其他资源搜索字段、CI 与受保护规则。

**验收标准：**

- [ ] AC-1：冒烟新增项「按订阅邮箱关键字搜索订阅」通过——目标订阅的 name / url / 绑定客户名均不含该片段，命中只能来自 subscriptions.email；验证：SMOKE_BASE_URL=... pnpm --filter server smoke；期望 200 且 items 含目标订阅 id。
- [ ] AC-2：冒烟新增项「按不存在的关键字搜索订阅返回 0 条」通过（total === 0，防 OR 条件恒真）；且 q 与 customerId / poolId / syncStatus / enabled、排序、分页叠加为 AND，既有冒烟项无回归（失败集与基线逐字相同）。
- [ ] AC-3：subscriptions-table.test.tsx 断言通过——搜索框 input[placeholder] 属性值为「搜索订阅名称、地址、客户名称或邮箱…」；输入邮箱关键字经防抖后 useSubscriptionsQuery 收到 q；既有用例不删不改语义。
- [ ] AC-4：pnpm exec vitest run --browser.headless src/features/subscriptions/components/subscriptions-table.test.tsx 通过；pnpm exec eslint / pnpm exec prettier --check / pnpm exec tsc -b / pnpm --filter server typecheck 通过。
- [ ] AC-5：PR 最新 head 的 install-lint-build、audit、traceability 全绿，每个提交含 Refs: TASK-079；git status --short 仅含 File Scope 内文件与任务档案自身。
- [ ] AC-6：验证只允许用快照库（VACUUM INTO 到 E:/AiData/），禁止向 server/data/app.db 写测试行；冒烟服务端保持调度器启用（不设 ENABLE_SCHEDULER=false）。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 起点：`origin/main`（0b608c5）。

## 当前交接

Next action: 主控位：核对任务契约并回复 START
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