# TASK-078 — 修正 known-pitfalls.md 中 Dockerfile pnpm 版本的过时陈述

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-078
Status: ACTIVE
Owner: executor@box-agent-2026-12-21
Risk: normal
Branch: docs/TASK-078-known-pitfalls-pnpm-version
PR: 待创建
Updated: 2026-12-21

## 任务契约

**目标：**
清除 TASK-074 发令时登记的遗留 B-1——已知坑点文档中唯一一处已确认的事实漂移，使「Dockerfile 锁定 pnpm 版本」的陈述与 Dockerfile 实际内容一致；纯文档单点修正。

**范围（File Scope）：**

- `docs/operations/known-pitfalls.md`（仅第 210 行所在的「已落地的规避」第 3 条，及文件头「更新」日期）
- `tasks/active/TASK-078-known-pitfalls-pnpm-version/TASK.md`（建单；交付时移入 `tasks/review/`）

**非范围：**

- 不修改其他任何「10.29.3」表述——第 32 行（本地 pnpm 实测）、136 行（本机/CI 版本对照表）、198 行（store 版本对照）均为准确的历史/环境事实，保留。
- 不修改 `AGENTS.md` §13.6 与 `pnpm-workspace.yaml` 注释中的同类历史陈述。
- 不改代码、工作流、Dockerfile 本身。

**验收标准：**

- [ ] AC-1：第 210 行所在条目不再声称「Dockerfile 本就用 corepack 锁 `pnpm@10.29.3`」。验证：`grep -n "10.29.3" docs/operations/known-pitfalls.md` 与 `grep -n "corepack" Dockerfile` 对照；期望：该条目改为当前事实——Dockerfile 自 TASK-045（2026-10-18，提交 604017d「pnpm 统一」）起由 corepack 锁 `pnpm@12.10.1`，并保留可复核命令；文件头「更新」日期同步为 2026-12-21。
- [ ] AC-2：其余历史陈述零改动。验证：`git diff` 中 `known-pitfalls.md` 的变更仅限 AC-1 所述两处；期望：第 32/136/198 行及 §11 对照表逐字不变。
- [ ] AC-3：纯文档最低验证集全绿。验证：`pnpm format:check`；`python shared/scripts/audit-project.py`；期望：全部通过（R9 链接无断链）。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；只改任务所需的文档文件。
- 分支起点：`origin/main`（9516ecc，含 TASK-077 合并）。

## 当前交接

Next action: 执行位：建单后按契约实施并交付 REVIEW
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
| 2026-12-21 | 主控位 | ISSUED | 发出任务契约（known-pitfalls.md Dockerfile pnpm 版本过时陈述修正，Risk: normal） |
| 2026-12-21 | 执行位 | CREATED | 从 `origin/main`（9516ecc）建分支并创建任务单 |
