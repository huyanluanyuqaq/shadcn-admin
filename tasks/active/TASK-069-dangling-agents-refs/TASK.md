# TASK-069 — 清理两处 `.agents/` 悬空引用

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-069
Status: ACTIVE
Owner: executor@office-raccoon
Risk: normal
Branch: docs/TASK-069-dangling-agents-refs
PR: 待创建
Updated: 2026-12-18

## 任务契约

**目标：**
清理 TASK-068 审查 N-2 指出的两处 `.agents/` 悬空引用，使这两份现行文档不再把已删除的旧公共规范副本当作可引用的现行路径。

**范围（File Scope）：**

- `docs/decisions/ADR-000-template.md`（「何时必须创建 ADR」节的外部章节引用）
- `docs/operations/known-pitfalls.md`（HD-1 裁决理由中列举的旧副本路径）
- `tasks/active/TASK-069-dangling-agents-refs/**`

**非范围：**

- 不改 `shared/scripts/audit-project.py` 的扫描清单与 `LEGACY_TOKENS`，R1 判据保持原样
- 不改 `AGENTS.md`、`docs/agent-collaboration.md` 等现行规程，不新增流程约束
- 不回溯改写历史任务档案、handoffs 与已合并提交
- 不动业务代码、依赖、CI 工作流与平台分支保护
- 不处理同文件内与 `.agents/` 无关的其他陈旧表述（见「偏差与遗留」）

**验收标准：**

- [ ] AC-1：两文件不再出现 `.agents` 路径；验证：`grep -rn '\.agents' docs/decisions/ADR-000-template.md docs/operations/known-pitfalls.md`；期望：无输出
- [ ] AC-2：ADR 模板「何时必须创建 ADR」节自足；验证：读该节；期望：四种「必须」与三种「不需要」条目完整，不依赖已删除文档的章节
- [ ] AC-3：`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，退出码 0
- [ ] AC-4：`python scripts/check-traceability.py --base origin/main` → PASS
- [ ] AC-5：`pnpm format:check` 通过；`git diff --check` 无输出
- [ ] AC-6：`shared/scripts/audit-project.py` 零改动；验证：`git diff --stat origin/main -- shared/scripts/audit-project.py`；期望：空
- [ ] AC-7：PR 最新 head 的 `audit` / `install-lint-build` / `traceability` 全绿；每个提交含 `Refs: TASK-069`

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 发令来源：主控位 2026-12-18 发令（记录于 `.workbuddy/memory/2026-12-18.md`），人类指令「走第 1 条，清理 N-2 那两处引用」；任务号取现有最大 068 + 1。
- 不纳入工作区未跟踪文件 `.box-agent/`、`pr-description-email-required.md`。

## 当前交接

Next action: 执行位：按契约实施并交付主控位审核
Blocked by: 无

## 交付与验证

**变更文件：**

- 待填

**验证证据：**

- 待填

**偏差与遗留：**

- 待填

## 审核与收口

Verdict: 待审核
阻断项: 无
收口: 无

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-18 | 主控位 | ISSUED | 发令清理 N-2 的两处 `.agents/` 悬空引用；范围限定两份文档 |
| 2026-12-18 | 执行位 | ACTIVE | 建单：Status→ACTIVE、写 Owner、建分支 `docs/TASK-069-dangling-agents-refs` |
