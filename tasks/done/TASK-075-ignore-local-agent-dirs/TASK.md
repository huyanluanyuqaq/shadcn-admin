# TASK-075 — 将本地 agent/工具临时目录加入 .gitignore

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-075
Status: DONE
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

Next action: 主控位：核对本记录提交仅改任务记录与目录移动、必需检查仍绿后，以 rebase-merge 合并 PR #69
Blocked by: 无

## 交付与验证

**变更文件：**

- `.gitignore`（末尾追加注释 + 三条 ignore 规则，+5 行；未重复追加、未 revert 重写，与发令目标逐字一致）
- `tasks/active/` → `tasks/review/` 任务目录移动 + 本任务单状态/记录更新

**验证证据：**

- `git check-ignore -v .box-agent/ .box-agent-scratch/ .loomy-skill-learned-*/` → 分别命中 `.gitignore:49` / `.gitignore:50` / `.gitignore:51`
- `git status --short`（实施提交后）→ 无任何输出（三个目录不再列为未跟踪）
- `git diff origin/main...HEAD --stat` → 仅 `.gitignore` 与任务单（见交付提交后 diff）
- `python shared/scripts/audit-project.py` → PASS=9 FAIL=0 WARN=0 SKIP=0
- `pnpm format:check` → All matched files use Prettier code style!
- `python scripts/check-traceability.py --base origin/main` → PASS（提交均引用真实任务）
- `git diff --check` → 无输出

**偏差与遗留：**

- 无

## 审核与收口

Verdict: PASS（主控位 2026-12-21 审核通过，并直接指示执行位做记录提交；AC-1～AC-5 交付证据见「交付与验证」，无阻断项）

阻断项: 无

收口: 本记录提交仅改任务记录（`Status`→`DONE`、移入 `tasks/done/`、写入判决与事件），待主控位以 rebase-merge 合并 PR #69

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-21 | 主控位 | ISSUED | 发出任务契约：将 `.box-agent/`、`.box-agent-scratch/`、`.loomy-skill-learned-*/` 三条 ignore 规则正式入库，目录保留不删 |
| 2026-12-21 | 执行位 | CREATED | 核对起点 `origin/main`（`8f7125e`）与工作区 `.gitignore` 未提交改动（与目标逐字一致）；从 `origin/main` 建分支 `chore/TASK-075-ignore-local-agent-dirs`，创建本任务单（Status: ACTIVE），开 Draft PR #69，待 START |
| 2026-12-21 | 主控位 | START | 回复 START：契约冻结，可直接提交工作区 `.gitignore` 改动 |
| 2026-12-21 | 执行位 | IMPLEMENTED | 提交工作区 `.gitignore` 改动（`595cba1`，与发令目标逐字一致、未重复追加/未 revert）；三个磁盘目录原位保留；AC-1～AC-4 逐条验证通过 |
| 2026-12-21 | 执行位 | DELIVERED | 任务目录转 `tasks/review/`（Status: REVIEW），推送 `chore/TASK-075-ignore-local-agent-dirs`（PR #69）并发 [交付] 回执：AC-1～AC-5 逐条证据 |
| 2026-12-21 | 主控位 | PASS | 审核通过并指示执行位做记录提交（AC-1～AC-5 已有交付证据，无阻断项） |
| 2026-12-21 | 执行位 | DONE | 记录提交：写入判决、`Status`→`DONE`、移入 `tasks/done/`；待主控位核对后 rebase-merge 合并 PR #69 |

**未发生事件（不得虚构）：** 主控位 rebase-merge 合并尚未发生（执行位不合并）。
