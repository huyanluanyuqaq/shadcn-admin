# TASK-075 — 将本地 agent/工具临时目录加入 .gitignore

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-075
Status: ACTIVE
Owner: executor@session-8cd6ffab
Risk: normal
Branch: chore/TASK-075-ignore-local-agent-dirs
PR: #69（Draft）
Updated: 2026-12-21

## 任务契约

**目标：**
把三个本地工具临时目录的忽略规则正式入库，使 `git status` 不再将其列为未跟踪；不删除磁盘上的目录本身，不改动其它文件。

**范围（File Scope）：**

- `.gitignore`
- 任务单 `TASK.md`

**非范围：**

- 不得删除/移动 `.box-agent/`、`.box-agent-scratch/`、`.loomy-skill-learned-*/` 磁盘目录本身（只加 ignore 规则，目录保留）
- 不动 `src/`、`server/`、`shared/`、`.github/`、`docs/`、`AGENTS.md` 及任何代码/配置
- 不重复添加已有规则（起点说明：本地工作区 `.gitignore` 已有一处未提交改动，内容正是本任务目标，建分支后保留在工作区，待 START 后直接提交，勿重复追加、勿 revert 后重写）

**验收标准：**

- [ ] AC-1：`.gitignore` 末尾含 `.box-agent/`、`.box-agent-scratch/`、`.loomy-skill-learned-*/` 三条规则；验证：`git check-ignore -v` 三个目录均命中，输出指向 `.gitignore` 对应行。
- [ ] AC-2：`git status --short` 不再列出这三个目录为未跟踪；验证：`git status --short` 仅有任务相关文件（建单期）或无未跟踪目录。
- [ ] AC-3：不越界。验证：`git diff origin/main...HEAD --stat` 仅含 `.gitignore` 与任务单。
- [ ] AC-4：门禁不回退。验证：`python shared/scripts/audit-project.py` 输出 PASS=9 FAIL=0；`pnpm format:check` 通过；`python scripts/check-traceability.py --base origin/main` 通过；`git diff --check` 无输出。
- [ ] AC-5：提交 footer 含 `Refs: TASK-075`（traceability 门禁）。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；无额外约束。
- 起点说明（发令原文要点）：起点 `origin/main`（`8f7125e`，TASK-074 已收口）；建单前已核对工作区 `.gitignore` 未提交改动与目标逐字一致（注释 + 三条规则），停止条件未触发。

## 当前交接

Next action: 主控位：核对任务契约并回复 START
Blocked by: 无

## 交付与验证

**变更文件：**

- 待实施后填写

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
| 2026-12-21 | 主控位 | ISSUED | 发出任务契约：将 `.box-agent/`、`.box-agent-scratch/`、`.loomy-skill-learned-*/` 三条 ignore 规则正式入库，目录保留不删 |
| 2026-12-21 | 执行位 | CREATED | 核对起点 `origin/main`（`8f7125e`）与工作区 `.gitignore` 未提交改动（与目标逐字一致）；从 `origin/main` 建分支 `chore/TASK-075-ignore-local-agent-dirs`，创建本任务单（Status: ACTIVE），开 Draft PR #69，待 START |
