# TASK-078 — 修正 known-pitfalls.md 中 Dockerfile pnpm 版本的过时陈述

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-078
Status: DONE
Owner: executor@box-agent-2026-12-22
Risk: normal
Branch: docs/TASK-078-known-pitfalls-pnpm-version
PR: #74
Updated: 2026-12-22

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

- [x] AC-1：第 210 行所在条目不再声称「Dockerfile 本就用 corepack 锁 `pnpm@10.29.3`」。验证：`grep -n "10.29.3" docs/operations/known-pitfalls.md` 与 `grep -n "corepack" Dockerfile` 对照；期望：该条目改为当前事实——Dockerfile 自 TASK-045（2026-10-18，提交 604017d「pnpm 统一」）起由 corepack 锁 `pnpm@12.10.1`，并保留可复核命令；文件头「更新」日期同步为 2026-12-22（START 澄清：按实际实施日执行；原发令写 2026-12-21，跨天修正）。
- [x] AC-2：其余历史陈述零改动。验证：`git diff` 中 `known-pitfalls.md` 的变更仅限 AC-1 所述两处；期望：第 32/136/198 行及 §11 对照表逐字不变。
- [x] AC-3：纯文档最低验证集全绿。验证：`pnpm format:check`；`python shared/scripts/audit-project.py`；期望：全部通过（R9 链接无断链）。

**额外约束 / 依赖：**

- 流程硬约束（重发令新增，覆盖 TASK-077/078 暴露的缺口）：
  1. 首个提交建单 + 推送 + Draft PR 后，立即发出建单回执，**然后停止一切实施动作**；
  2. 实施必须以收到主控位明确回复「START」为准，聊天中未收到 START 一律不动手；
  3. 主控位回 START 后，执行位把「主控位 | START | 核对通过」写入任务单事件记录；
  4. 事件记录须如实包含：ISSUED → CREATED →（等待）→ START → IMPLEMENTED → DELIVERED；不得省略等待环节。
- 前次尝试：PR #73 已关闭留档，其提交不得 cherry-pick 进本分支；从 `origin/main` 重新建分支、重新实现、重新自测。
- 遵循 `AGENTS.md` §10、§13；只改任务所需的文档文件。
- 分支起点：`origin/main`（9516ecc）。

## 当前交接

Next action: 无（已收口，等待主控位合并 PR #74）
Blocked by: 无

## 交付与验证

**变更文件：**

- `docs/operations/known-pitfalls.md`（文件头「更新」+ §11「已落地的规避」第 3 条）
- `tasks/done/TASK-078-known-pitfalls-pnpm-version/TASK.md`（本任务单；交付时在 `tasks/review/`，PASS 后移入 `tasks/done/`）

**验证证据：**

- AC-1：`grep -n "10.29.3" docs/operations/known-pitfalls.md` → 仅剩第 32/136/198 行（历史/环境事实）；第 210 行条目已改为 `pnpm@12.10.1`。`grep -n "corepack" Dockerfile` → 第 16 行 `RUN corepack enable && corepack prepare pnpm@12.10.1 --activate`。`git show -s 604017d` → `2026-10-18 10:44:18 +0800 chore(TASK-045): Docker 流水线四项加固（合并即构建 / pnpm 统一 / 推送重试 / 本地脚本）`。条目内保留复核命令 `grep -n "corepack prepare" Dockerfile`；文件头 `更新：2026-12-22`。
- AC-2：`git diff -- docs/operations/known-pitfalls.md` → 仅两个 hunk（文件头日期 + §11 规避第 3 条）；第 32/136/198 行与 §11 对照表逐字未动。
- AC-3：`pnpm format:check` → `All matched files use Prettier code style!`；`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`（R8 识别 4 个作业，R9 9 个核心文档链接有效）。
- CI：交付提交 `9623387`（PR #74）的 `install-lint-build` / `audit` / `traceability` / `smoke` 全部通过（run [50842686793](https://github.com/huyanluanyuqaq/shadcn-admin/actions/runs/50842686793)）；本记录提交只改任务单。

**偏差与遗留：**

- 无。§11 小节标题「规避（已于 2026-10-10 落地）」保留原样：它记录的是该轮规避的落地日期，第 3 条已另行注明 TASK-045 的版本统一时间。

## 审核与收口

Verdict: PASS
阻断项: 无
收口: PR #74；任务单改为 `DONE` 并移入 `tasks/done/`（记录提交只改任务单）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-22 | 主控位 | ISSUED | 重发 TASK-078 契约（原发令 2026-12-21 23:33；新增流程硬约束：建单后停止，等待 START） |
| 2026-12-22 | 执行位 | CREATED | 从 `origin/main`（9516ecc）新建分支 `docs/TASK-078-known-pitfalls-pnpm-version`，创建本任务单（Status: ACTIVE）；Draft PR 随后创建 |
| 2026-12-22 | 执行位 | WAITING | 建单回执发出后等待主控位 START；未收到 START 前不实施 |
| 2026-12-22 | 主控位 | START | 核对通过（含更新日期澄清：AC-1 文件头日期按实际实施日写 2026-12-22；条目内容与复核命令不变） |
| 2026-12-22 | 执行位 | IMPLEMENTED | 修正 `known-pitfalls.md` 两处：文件头 `更新：2026-12-22`；§11 规避第 3 条改为 TASK-045（604017d）起 corepack 锁 `pnpm@12.10.1` + 复核命令；AC-1–AC-3 自检通过 |
| 2026-12-22 | 执行位 | DELIVERED | 任务单转 REVIEW 并移入 `tasks/review/`；PR #74 标记可审查 |
| 2026-12-22 | 主控位 | PASS | 审核通过（AC-1–AC-3 逐条核验通过；四项检查全绿；无阻断项） |
| 2026-12-22 | 执行位 | DONE | 记录提交：写入判决、`Status`→`DONE`、移入 `tasks/done/`；待主控位核对后 rebase-merge 合并 PR #74 |

**未发生事件（不得虚构）：** 主控位 rebase-merge 合并尚未发生（执行位不合并）。
