# TASK-084 — 订阅同步成功后仪表盘「存在同步失败的订阅」警示即时失效

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../agent-collaboration.md)。

## Meta

Task ID: TASK-084
Status: DONE
Owner: executor@codex
Risk: normal
Branch: fix/TASK-084-dashboard-sync-failure-invalidation-rebased
PR: #81
Updated: 2026-12-28
Verdict: PASS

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

Next action: 主控位：核对记录提交 diff 仅含任务记录，且最新 head 必需检查仍绿后执行 rebase-merge（执行位不合并）
Blocked by: 无（Verdict: PASS）

## 交付与验证

**变更文件：**

- `src/features/subscriptions/api.ts`
- `src/features/subscriptions/api.test.ts`
- `tasks/done/TASK-084-dashboard-sync-failure-invalidation/TASK.md`（由 `tasks/review/` 移入）

**AC 自检：**

- AC-1：通过。批量/单条同步成功后均精确失效 `['dashboard', 'stats']` 与 `['subscriptions']`，见 `src/features/subscriptions/api.test.ts` 的「同步后的精确失效」用例。
- AC-2：通过。单条同步成功后的精确失效键与批量同步一致。
- AC-3：通过。失效事件通过 mutation 的 `mutationStart` 与 `mutationReady` 记录，发生在接口 `mutateAsync` resolve 之后。
- AC-4：通过。同步失败结果（mock rejection）同样通过 `onSettled` 精确失效。
- AC-5：通过。新增、更新、删除、批量删除四类订阅写操作均触发精确失效。
- AC-6：通过。同步成功后 `dashboard/stats` 被精确失效，仪表盘警示与 `/api/dashboard/stats` 数量可随失效动态更新，不依赖手动刷新或 10s 缓存过期。
- AC-7：通过。`install-lint-build` / `audit` / `traceability` 全绿，`pnpm test`、`pnpm build`、`pnpm format:check` 通过。

**验证证据：**

- `pnpm test` → 39 个测试文件、430 个测试全部通过
- `pnpm lint` → 通过
- `pnpm build` → 通过
- `pnpm format:check` → 通过
- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`
- `python scripts/check-traceability.py` → 通过

**偏差与遗留：**

- 无

## 审核与收口

Verdict: PASS
阻断项: 无
非阻断: N-1、N-2、N-3（明确不阻塞合并）
收口: 2026-12-28 记录提交 `[Codex][P084] update TASK-084 PR branch and Draft PR after separate branch approval`，`Status: DONE`，任务移入 `tasks/done/`；验收结果：AC-1～AC-7 全部通过，非阻断 N-1/N-2/N-3 明确不阻塞合并。待主控位核对最后提交 diff 仅含任务记录、最新 head 必需检查仍绿后执行 rebase-merge（执行位不合并）

**验收结果（主控位）：**

- PR 号：#81（Draft，分支 `fix/TASK-084-dashboard-sync-failure-invalidation-rebased`，必需检查全绿）
- AC-1～AC-7：全部通过
- 阻断项：无
- 非阻断：N-1、N-2、N-3（明确不阻塞合并）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-28 | 主控位 | ISSUED | 发出任务契约 |
| 2026-12-28 | 执行位 | 交付 | 任务移入 `tasks/review/`，`Status: REVIEW`，PR #80 已建立且可审查 |
| 2026-12-28 | 主控位 | 另开 PR 分支 | 按用户批准另开新 PR 分支 `fix/TASK-084-dashboard-sync-failure-invalidation-rebased`，复建 Draft PR #81 并回填本记录 |
| 2026-12-28 | 主控位 | PASS | AC-1～AC-7 核验通过，阻断项无，非阻断 N-1/N-2/N-3 明确不阻塞合并 |
| 2026-12-28 | 执行位 | 收口 | PR #81 内记录提交，`Status: DONE` 并移入 `tasks/done/`；待主控位核对记录 diff 与必需检查后 rebase-merge（执行位不合并） |
