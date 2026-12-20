# TASK-074 — 修正运维文档中已失效的审计脚本/门禁引用

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-074
Status: DONE
Owner: executor@session-8cd6ffab
Risk: normal
Branch: docs/TASK-074-fix-stale-audit-refs
PR: #68（Draft）
Updated: 2026-12-20

## 任务契约

**目标：**
修正 `docs/operations/` 下 3 处「描述现状但与实际代码/规则不符」的断言，使读者按文档操作能命中真实存在的
脚本与现行门禁。以实际代码为准，不改写规则语义。

**范围（File Scope）：**

- `docs/operations/github-capability.md`
- `docs/operations/known-pitfalls.md`

**非范围：**

- B-1：`known-pitfalls.md:210` Dockerfile pnpm@10.29.3（历史记录过时，主控位已判 N-1，记遗留）
- B-2：`github-capability.md:284-285` Merge Record 延后一个任务补记（D13 历史记录，非现状断言）
- `known-pitfalls.md:300`「旧门禁 `scripts/audit-repo.py` 与 `shared/scripts/audit_framework.py`」——
  该句用「旧门禁」明确限定为历史描述，本身成立，不改
- 任何 C 类引用（§13.6 / 架构 §10 约束 C1/C2）——主控位已复核为有效，不得改
- 不动 `src/`、`server/`、`shared/`、`.github/`、`AGENTS.md` 及任何代码/配置

**验收标准：**

- [ ] AC-1：`github-capability.md:86` 的 `scripts/audit-repo.py` 改为 `shared/scripts/audit-project.py`，
      并点明校验由该脚本 R8 承担。验证：`grep -n 'audit-repo.py'` 该文件无现行断言残留；
      `grep -n 'audit-project.py'` 命中；`ls shared/scripts/audit-project.py` 存在；
      `python shared/scripts/audit-project.py` 输出含 R8 PASS。
- [ ] AC-2：`known-pitfalls.md:307-313` 的「落地（TASK-047）：scripts/audit-repo.py 新增两条门禁」段落
      改为与现状一致：F9 编号唯一性现由 `shared/scripts/audit-project.py` 的 R3 继承（含 045 白名单），
      F8 Merge Record 章节门禁已随现行规程废弃（doc: `agent-collaboration.md` §4.5「不补 Merge Record」）。
      必须保留 TASK-047 当时的历史事实（不虚构），用「当时…现已…」区分。
      验证：`grep -n 'audit-repo.py'` 该文件仅剩 :300 的历史描述；R3/R8 在 `audit-project.py` 存在；
      `grep -n '不补 Merge Record' docs/agent-collaboration.md` 命中。
- [ ] AC-3：`known-pitfalls.md:320` 的操作指令改为 `python shared/scripts/audit-project.py`。
      验证：`grep -n 'python scripts/audit-repo.py'` 无命中；替换后命令实跑通过（PASS=9 FAIL=0）。
- [ ] AC-4：不越界。验证：`git diff origin/main...HEAD --stat` 仅含上述两个 md 与任务单，无代码/配置。
- [ ] AC-5：审计与格式不回退。验证：`audit-project.py`（PASS=9 FAIL=0）、`pnpm format:check` 通过、
      `check-traceability.py --base origin/main` 通过、`git diff --check` 无输出。
- [ ] AC-6：提交 footer 含 `Refs: TASK-074`（traceability 门禁）。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 起点：`origin/main`（`d65be12`，TASK-073 已收口）。
- 停止条件：若发现修正会改变规则语义、或需改 File Scope 外文件，停手回报，不静默扩范围。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务记录与目录移动、必需检查仍绿后，以 rebase-merge 合并 PR #68
Blocked by: 无

## 交付与验证

**变更文件：**

- `docs/operations/github-capability.md`（:86 旧脚本引用 → `shared/scripts/audit-project.py`（R8））
- `docs/operations/known-pitfalls.md`（TASK-047 落地段改「当时…现已…」；:320 自检命令 → `python shared/scripts/audit-project.py`）
- `tasks/active/` → `tasks/review/` 目录移动 + 本任务单状态/记录更新

**验证证据：**

- `grep -n 'audit-repo.py' docs/operations/github-capability.md` → 无命中（现行断言残留清零）
- `grep -n 'audit-project.py' docs/operations/github-capability.md` → :86 命中
- `ls shared/scripts/audit-project.py` → 存在
- `python shared/scripts/audit-project.py` → `[PASS] R8 3 个必需检查名与工作流作业名一致`；汇总 PASS=9 FAIL=0 WARN=0 SKIP=0
- `grep -n 'audit-repo.py' docs/operations/known-pitfalls.md` → 仅剩 :300 历史描述
- `grep -n '"R3"\|"R8"' shared/scripts/audit-project.py` → R3/R8 实现存在（R3 含 `DUPLICATE_ID_EXEMPTIONS` 045 白名单）
- `grep -n '不补 Merge Record' docs/agent-collaboration.md` → :132 命中（§4.5）
- `grep -rn 'python scripts/audit-repo.py' docs/ AGENTS.md README.md` → 无命中；`python shared/scripts/audit-project.py` 实跑 PASS=9 FAIL=0
- `pnpm format:check` → All matched files use Prettier code style!
- `python scripts/check-traceability.py --base origin/main` → PASS，待检提交均引用真实任务
- `git diff --check` → 无输出

**偏差与遗留：**

- B-1（发令指定遗留，非本任务范围）：`docs/operations/known-pitfalls.md:210`「Dockerfile 本就用 corepack 锁 `pnpm@10.29.3`」为历史记录且已过时，主控位已判 N-1；本任务不修正，在此登记备查。
- 无其他偏差。

## 审核与收口

Verdict: PASS（主控位 2026-12-20 审核通过；AC-1～AC-6 逐条核验通过，无阻断项）

- AC 核验：主控位确认 AC-1～AC-6 全部通过（证据见「交付与验证」）；门禁：PR #68 head `1f6ba94` 四项检查（audit / traceability / install-lint-build / smoke）全 SUCCESS，MERGEABLE。
- 非阻断项 N-1（B-1，发令指定遗留）：`docs/operations/known-pitfalls.md:210` pnpm@10.29.3 历史陈述过时，已按发令登记于「偏差与遗留」，不阻塞合并。

阻断项: 无

收口: 本记录提交仅改任务记录（`Status`→`DONE`、移入 `tasks/done/`、写入判决与事件），待主控位以 rebase-merge 合并 PR #68

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-20 | 主控位 | ISSUED | 发出任务契约：修正 docs/operations/ 下 3 处失效的审计脚本/门禁引用（File Scope 两个 md，AC-1～AC-6，起点 d65be12） |
| 2026-12-20 | 执行位 | CREATED | 从 `origin/main`（`d65be12`）建分支 `docs/TASK-074-fix-stale-audit-refs`，创建本任务单（Status: ACTIVE），开 Draft PR #68，待 START |
| 2026-12-20 | 主控位 | START | 核对通过回复 START：契约冻结；B-1 为发令指定遗留项，实施后在「偏差与遗留」登记，不修正 |
| 2026-12-20 | 执行位 | IMPLEMENTED | 修正三处断言：`github-capability.md:86` → `audit-project.py`（R8）；`known-pitfalls.md` TASK-047 段改「当时…现已…」（F9→R3 继承，F8 随 §4.5 废弃）；:320 命令 → `python shared/scripts/audit-project.py`；B-1 登记于「偏差与遗留」；任务目录转 `tasks/review/`，Status: REVIEW |
| 2026-12-20 | 执行位 | DELIVERED | 推送 `docs/TASK-074-fix-stale-audit-refs`（PR #68）并发 [交付] 回执：AC-1～AC-6 逐条证据 |
| 2026-12-20 | 主控位 | PASS | 审核通过（AC-1～AC-6 逐条核验通过；四项检查全 SUCCESS，MERGEABLE；无阻断项） |
| 2026-12-20 | 执行位 | DONE | 记录提交：写入判决、`Status`→`DONE`、移入 `tasks/done/`；待主控位核对后 rebase-merge 合并 PR #68 |

**未发生事件（不得虚构）：** 主控位 rebase-merge 合并尚未发生（执行位不合并）。
