# TASK-084 — 订阅同步成功后仪表盘「存在同步失败的订阅」警示即时失效

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../agent-collaboration.md)。

## Meta

Task ID: TASK-084
Status: ACTIVE
Owner: executor@codex
Risk: normal
Branch: fix/TASK-084-dashboard-sync-failure-invalidation
PR: 待创建
Updated: 2026-12-28

## 任务契约

**目标：** 订阅同步/订阅写操作成功后立即精确失效 `dashboardKeys.stats`，使仪表盘「存在同步失败的订阅」警示随失败数动态更新，无需手动刷新或等待缓存过期。

**范围（File Scope）：**

- `src/features/subscriptions/api.ts`
- `src/features/subscriptions/api.test.ts`（新建）
- `tasks/active/TASK-084-dashboard-sync-failure-invalidation/TASK.md`

**非范围：**

- 不改后端统计与写库逻辑
- 不改全局 `staleTime` / 预加载 / 轮询策略
- 不改 `customers` 与 `dashboard` 既有实现
- 不重构失效域，不新增依赖，不碰生成文件与受保护规则
- 不部署

**验收标准：**

- [ ] AC-1：批量同步成功后精确失效 `['dashboard', 'stats']` 与 `['subscriptions']`
- [ ] AC-2：单条立即同步成功后同样失效
- [ ] AC-3：失效发生在同步接口 `resolve` 之后
- [ ] AC-4：同步返回失败结果时仍失效
- [ ] AC-5：订阅增/改/删/批量删成功后均失效
- [ ] AC-6：仪表盘警示随同步成功即时消失，数量与 `/api/dashboard/stats` 一致，不手动刷新、不等 10s
- [ ] AC-7：`install-lint-build` / `audit` / `traceability` 全绿，且 `pnpm test`、`pnpm build`、`pnpm format:check` 通过

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；无额外约束写「无」。
- 失效必须使用 React Query 的精确查询键失效（`queryClient.invalidateQueries`），而不是放宽全局缓存策略。

## 当前交接

Next action: 执行位：按上述契约修改订阅 API 与新增 API 测试
Blocked by: 无

## 交付与验证

**变更文件：**

- `src/features/subscriptions/api.ts`
- `src/features/subscriptions/api.test.ts`
- `tasks/active/TASK-084-dashboard-sync-failure-invalidation/TASK.md`

**验证证据：**

- `<命令>` → `<结果>`

**偏差与遗留：**

- 无

## 审核与收口

Verdict: 待审核
阻断项: 无
收口: 无

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-28 | 主控位 | ISSUED | 发出任务契约 |
