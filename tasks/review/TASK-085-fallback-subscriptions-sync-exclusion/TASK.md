# TASK-085 — 回落邮箱管理的订阅退出定时同步与仪表盘失败统计

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../agent-collaboration.md)。

## Meta

Task ID: TASK-085
Status: ACTIVE
Owner: executor@session-2026-12-29
Risk: normal
Branch: fix/TASK-085-fallback-subscriptions-sync-exclusion
PR: #82
Updated: 2026-12-29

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

Next action: 主控位：核对任务契约并回复 START
Blocked by: 无

## 交付与验证

**变更文件：**

- `tasks/active/TASK-085-fallback-subscriptions-sync-exclusion/TASK.md`（本提交）

**验证证据：**

- 待实施后填写

**偏差与遗留：**

- 无

## 审核与收口

Verdict: 待审核
阻断项: 无
收口: 无

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-29 | 主控位 | ISSUED | 发出任务契约 |
| 2026-12-29 | 执行位 | 建单 | 从最新 `origin/main` 建分支并创建 `TASK.md`，建立 Draft PR #82，等待主控位 START |
