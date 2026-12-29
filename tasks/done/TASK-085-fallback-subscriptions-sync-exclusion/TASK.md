# TASK-085 — 回落邮箱管理的订阅退出定时同步与仪表盘失败统计

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../agent-collaboration.md)。

## Meta

Task ID: TASK-085
Status: DONE
Owner: executor@session-2026-12-29
Risk: normal
Branch: fix/TASK-085-fallback-subscriptions-sync-exclusion
PR: #82
Updated: 2026-12-29
Verdict: PASS

## 任务契约

**目标：** 已回落到邮箱管理（`fallbackToEmailCondition()` 命中）的订阅不再参与定时同步与全量同步，仪表盘 `subscriptionsFailed` 与同步范围同口径（排除回落订阅、真实失败仍计数），回落保持纯派生、不写库，续费后自动恢复同步与统计。

**范围（File Scope）：**

- `server/src/services/scheduler.ts`
- `server/src/services/subscription-sync.ts`
- `server/src/routes/dashboard.ts`
- `server/scripts/smoke.ts`
- `tasks/active/TASK-085-fallback-subscriptions-sync-exclusion/TASK.md`

**非范围：**

- 不改 `fallbackToEmailCondition` 判据本身
- 不写库改 `enabled` / `sync_status` 或存量数据，不做迁移
- 不改显式 `ids` 同步分支
- 不改前端与全局缓存策略
- 不新增依赖
- 不碰生成文件与受保护规则
- 不部署，不操作 151 服务器

**验收标准：**

- [ ] AC-1：定时同步注册数等于 `enabled=1` 且非回落订阅数；验证：`server/scripts/smoke.ts` 断言 + 本地 smoke 运行；期望：注册数只统计 `enabled=1` 且未命中 `fallbackToEmailCondition()` 的订阅。
- [ ] AC-2：同步全部不选中回落订阅，且显式 `ids` 分支保持原语义；验证：`server/scripts/smoke.ts` 断言 + 本地 smoke 运行；期望：无 `ids` 的全量同步不拉取/不更新回落订阅，显式 `ids` 仍按传入 id 同步。
- [ ] AC-3：仪表盘 `subscriptionsFailed` 排除回落订阅，非回落真实失败仍正确计数；验证：`server/scripts/smoke.ts` 新增断言；期望：`sync_status='failed'` 的回落订阅不计入，非回落失败订阅计入。
- [ ] AC-4：续费后自动恢复同步与统计，`enabled` / `sync_status` 未被本实现改写；验证：smoke 断言 + 代码审阅；期望：续费（`expire_at` 回到宽限期内或无客户状态解除）后该订阅重新被调度/全量同步/失败统计覆盖，同步与统计路径不写 `enabled` 或 `sync_status` 以标记回落。
- [ ] AC-5：`install-lint-build` / `audit` / `traceability` 全绿，且 `smoke`、`typecheck:server`、`build:server`、`lint`、`format:check`、`test` 通过。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；回落判定复用 `server/src/services/subscription-ownership.ts` 的 `fallbackToEmailCondition()`，不得另立判据。
- 全部改动限于 File Scope；如需越界或改判据/写库停用，立即停手并回报。

## 当前交接

Next action: 主控位：核对记录提交 diff 仅含任务记录且最新 head 必需检查仍绿后执行 rebase-merge（执行位不合并）
Blocked by: 无（Verdict: PASS）

## 交付与验证

**变更文件：**

- `server/src/services/scheduler.ts`（修改）：`loadFromDatabase()` 注册条件由 `enabled = true` 改为 `enabled = true AND NOT fallbackToEmailCondition()`。
- `server/src/services/subscription-sync.ts`（修改）：全量同步（无 `ids`）条件追加 `NOT fallbackToEmailCondition()`；显式 `ids` 分支 `inArray(subscriptions.id, ids)` 原样保留。
- `server/src/routes/dashboard.ts`（修改）：`subscriptionsFailed` 改为 `sync_status = 'failed' AND NOT fallbackToEmailCondition()` 计数（复用同一判据，不再用独立 SQL 字面量）。
- `server/scripts/smoke.ts`（修改）：新增 12.11 段（19 项断言）覆盖 AC-1～AC-4 与对照/清理。
- `tasks/review/TASK-085-fallback-subscriptions-sync-exclusion/TASK.md`（由 `tasks/active/` 移入）

**AC 自检：**

- AC-1：通过。smoke 12.11 断言「回落后定时任务注册数不含回落订阅（-1）」（先验证 `expireAt=null` 时仍注册，设 `expireAt` 超宽限后 job 数回落）与「定时同步注册数 = enabled=1 且非回落订阅数」（与 `GET /api/subscriptions?includeFallenBack=true` 全量列表按同一判据过滤后的数量相等）。
- AC-2：通过。smoke 断言「同步全部不选中回落订阅（非回落仍被选中）」、`results` 不含回落订阅 id 且「全量同步未触碰回落订阅（到期/失败态/用量保持）」；显式 `ids` 分支断言「显式 ids 分支仍同步回落订阅（保持原语义）」（`total=1, failed=1, results[0].id` 为该回落订阅）。代码上 `buildSyncQuery` 显式 `ids` 分支未改动。
- AC-3：通过。smoke 断言「仪表盘 subscriptionsFailed 排除回落订阅、计入非回落真实失败」：回落订阅显式同步失败（`sync_status='failed'`）后计数只 +1（来自非回落对照订阅），回落订阅本身不计入。
- AC-4：通过。smoke 断言「回落期间 enabled / sync_status 未被本实现改写（纯派生）」；续费（`PATCH expireAt` 到未来）后断言：定时注册 +1、`subscriptionsFailed` 重新计入（+1）、全量同步重新选中该订阅、同步成功后恢复 `success` 且 `enabled` 保持 `true`。三处实现均为只读条件派生，无任何 `UPDATE ... enabled/sync_status` 写入。
- AC-5：通过。本地 `smoke`、`typecheck:server`、`build:server`、`lint`、`format:check`、`test`、`audit-project.py`、`check-traceability.py` 全部通过；PR #82 最新 head 的必需检查 `install-lint-build` / `audit` / `traceability`（及 `smoke` 作业）全绿。

**验证证据：**

- `SMOKE_BASE_URL=http://localhost:3011 SMOKE_DB_DIR=<scratch> pnpm --filter server smoke`（新迁移库 + `RESTORE_AUTO_EXIT=false` 服务端）→ `结果：232 通过 / 0 失败`（新增 12.11 段 19 项全 ✓）
- `pnpm typecheck:server` → 通过
- `pnpm build:server` → 通过
- `pnpm lint` → 通过
- `pnpm format:check` → `All matched files use Prettier code style!`
- `pnpm test` → `39 passed (39)` 测试文件、`430 passed (430)` 测试
- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`
- `python scripts/check-traceability.py --base origin/main` → `PASS`
- PR #82 CI（head `ae97cdd`）→ `install-lint-build` pass、`audit` pass、`traceability` pass、`smoke` pass

**偏差与遗留：**

- 无偏差；未越出 File Scope，未改 `fallbackToEmailCondition` 判据，未写库改 `enabled` / `sync_status`，未改显式 `ids` 分支。
- 说明：定时任务注册在写入/重载时求值；订阅因时间流逝变为回落时，需下一次 `reload`（任何订阅写入或服务启动）才会退出已注册任务，本次未改调度触发路径（超出 AC-1 范围）。

## 审核与收口

Verdict: PASS
阻断项: 无
非阻断: N-1（时间流逝触发回落需下一次 reload 才退出已注册任务，执行位已在 TASK.md 与 PR 描述如实登记，不阻塞合并）
收口: 2026-12-29 记录提交，`Status: DONE`，任务移入 `tasks/done/`；验收结果：AC-1～AC-5 全部通过，非阻断 N-1 明确不阻塞合并。待主控位核对最后提交 diff 仅含任务记录、最新 head 必需检查仍绿后执行 rebase-merge（执行位不合并）

**验收结果（主控位）：**

- PR 号：#82（分支 `fix/TASK-085-fallback-subscriptions-sync-exclusion`，必需检查全绿）
- AC-1～AC-5：全部通过
- 阻断项：无
- 非阻断：N-1（时间流逝触发回落需下一次 reload 才退出已注册任务，已如实登记，不阻塞合并）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-29 | 主控位 | ISSUED | 发出任务契约 |
| 2026-12-29 | 执行位 | 建单 | 从最新 `origin/main` 建分支并创建 `TASK.md`，建立 Draft PR #82，等待主控位 START |
| 2026-12-29 | 主控位 | START | 契约冻结（head 044f376），按 AC-1～AC-5 开始实施 |
| 2026-12-29 | 执行位 | 实施 | scheduler / subscription-sync / dashboard 复用 `fallbackToEmailCondition()`；smoke 新增 12.11 段 19 项断言 |
| 2026-12-29 | 执行位 | 验证 | 本地 smoke 232/0、typecheck/build/lint/format/test/audit/traceability 全绿；PR #82 CI 全绿（install-lint-build / audit / traceability / smoke） |
| 2026-12-29 | 执行位 | 交付 | 任务移入 `tasks/review/`，`Status: REVIEW`，填 AC 自检与验证证据，PR #82 可审查 |
| 2026-12-29 | 主控位 | PASS | AC-1～AC-5 核验通过，阻断项无，非阻断 N-1 明确不阻塞合并 |
| 2026-12-29 | 执行位 | 收口 | PR #82 内记录提交，`Status: DONE` 并移入 `tasks/done/`；待主控位核对记录 diff 与必需检查后 rebase-merge（执行位不合并） |
