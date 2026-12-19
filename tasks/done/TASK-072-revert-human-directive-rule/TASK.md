# TASK-072 — 撤销 AGENTS.md 人类指令元规则

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-072
Status: DONE
Owner: executor@session-2026-12-19
Risk: normal
Branch: docs/TASK-072-revert-human-directive-rule
PR: #66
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

- [x] AC-1：`AGENTS.md` 恢复原样。验证：`grep -n '人类指令元规则' AGENTS.md` 无输出；§11 从「## 11. Rule Composition」直接接「1. 安全与高风险底线…」。
- [x] AC-2：`TASK-071` 目录已删除。验证：`ls tasks/done/ | grep 071` 无输出。
- [x] AC-3：审计与格式不回退。验证：`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、`pnpm format:check`（通过）、`git diff --check`（无输出）。
- [x] AC-4：traceability 通过。验证：`python scripts/check-traceability.py --base origin/main`；提交 footer 含 `Refs: TASK-072`（指向本任务，不可用已删的 071）。
- [x] AC-5：diff 不越界。验证：`git diff origin/main...HEAD --stat`；期望仅 `AGENTS.md`、TASK-071 删除、TASK-072 新增。

**额外约束 / 依赖：**

- 起点：最新 `origin/main`（含 PR #65 的合并提交 `9cec9f19`）。
- 停止条件：若发现撤销后 `AGENTS.md` 与其他文档出现不一致断言，停手并回报，不静默扩范围。
- 遵循 `AGENTS.md` §10、§13。

## 当前交接

Next action: 主控位：核对记录提交（仅任务记录）并 rebase-merge 收口
Blocked by: 无

## 交付与验证

**变更文件：**

- `AGENTS.md`（修改，删除 §11 元规则引用块 6 行）
- `tasks/done/TASK-071-human-directive-priority/TASK.md`（删除）
- `tasks/done/TASK-072-revert-human-directive-rule/TASK.md`（新增，收口时移入 `tasks/done/`）

**验证证据：**

- `grep -n '人类指令元规则' AGENTS.md` → 无输出（exit=1）；`sed -n '281,285p' AGENTS.md` → `## 11. Rule Composition` 后直接接 `1. 安全与高风险底线…`
- `ls tasks/done/ | grep 071` → 无输出（exit=1）
- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`（R3 提示 071 为历史断号，符合删除预期）
- `pnpm format:check` → `All matched files use Prettier code style!`
- `git diff --check` → 无输出（exit=0）
- `python scripts/check-traceability.py --base origin/main` → `PASS —— 3 个提交均引用了真实存在的任务。`
- `git diff origin/main...HEAD --stat` → 仅 `AGENTS.md`（-6）、`tasks/done/TASK-071.../TASK.md`（-33）、`tasks/.../TASK-072.../TASK.md`（+77）

**偏差与遗留：**

- 无

## 审核与收口

Verdict: PASS（主控位 2026-12-19 回复「主控审核已过」；AC-1～AC-5 均有交付证据，无阻断项）
阻断项: 无
收口: PR #66 记录提交后由主控位 rebase-merge

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-19 | 主控位 | ISSUED | 发出任务契约：撤销 PR #65 合入的 §11 元规则并删除 TASK-071 档案 |
| 2026-12-19 | 执行位 | CREATED | 从 `origin/main`（`9cec9f19`）建分支并创建本任务单，开 Draft PR #66 |
| 2026-12-19 | 主控位 | START | 核对契约一致，回复 START |
| 2026-12-19 | 执行位 | IMPLEMENTED | `71093b7` 删除 §11 元规则引用块；`0f42a97` 删除 TASK-071 档案 |
| 2026-12-19 | 执行位 | DELIVERED | 任务单转 REVIEW 并移入 `tasks/review/`，PR #66 标记可审查 |
| 2026-12-19 | 主控位 | PASS | 主控位回复「主控审核已过」，无阻断项 |
| 2026-12-19 | 执行位 | DONE | 记录提交：写入判决、转 DONE 并移入 `tasks/done/`，等待主控位合并 |
