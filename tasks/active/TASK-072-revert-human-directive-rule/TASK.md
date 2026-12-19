# TASK-072 — 撤销 AGENTS.md 人类指令元规则

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-072
Status: ACTIVE
Owner: executor@session-2026-12-19
Risk: normal
Branch: docs/TASK-072-revert-human-directive-rule
PR: 待创建
Updated: 2026-12-19

## 任务契约

**目标：**
撤销 PR #65 合入的 `AGENTS.md` §11 元规则，恢复修改前状态；删除为过 traceability 门禁补建的
`TASK-071` 最小任务单。默认流程恢复为协作流程。

**范围（File Scope）：**

- `AGENTS.md`（§11 Rule Composition 顶部，删除新增的「人类指令元规则」引用块 6 行）
- `tasks/done/TASK-071-human-directive-priority/`（整目录删除）
- 新建 `tasks/active/TASK-072-revert-human-directive-rule/TASK.md`（Status: ACTIVE）

**非范围：**

- 不改 `AGENTS.md` 其余章节、`docs/` 下规程、审计脚本与门禁
- 不动业务代码、依赖、CI 工作流与平台分支保护
- 不处理其他历史任务档案

**验收标准：**

- [ ] AC-1：`AGENTS.md` 恢复原样。验证：`grep -n '人类指令元规则' AGENTS.md` 无输出；§11 从「## 11. Rule Composition」直接接「1. 安全与高风险底线…」。
- [ ] AC-2：`TASK-071` 目录已删除。验证：`ls tasks/done/ | grep 071` 无输出。
- [ ] AC-3：审计与格式不回退。验证：`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、`pnpm format:check`（通过）、`git diff --check`（无输出）。
- [ ] AC-4：traceability 通过。验证：`python scripts/check-traceability.py --base origin/main`；提交 footer 含 `Refs: TASK-072`（指向本任务，不可用已删的 071）。
- [ ] AC-5：diff 不越界。验证：`git diff origin/main...HEAD --stat`；期望仅 `AGENTS.md`、TASK-071 删除、TASK-072 新增。

**额外约束 / 依赖：**

- 起点：最新 `origin/main`（含 PR #65 的合并提交 `9cec9f19`）。
- 停止条件：若发现撤销后 `AGENTS.md` 与其他文档出现不一致断言，停手并回报，不静默扩范围。
- 遵循 `AGENTS.md` §10、§13。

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
| 2026-12-19 | 主控位 | ISSUED | 发出任务契约：撤销 PR #65 合入的 §11 元规则并删除 TASK-071 档案 |
| 2026-12-19 | 执行位 | CREATED | 从 `origin/main`（`9cec9f19`）建分支并创建本任务单，开 Draft PR 等待 START |
