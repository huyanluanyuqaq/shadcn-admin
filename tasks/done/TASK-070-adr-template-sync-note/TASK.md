# TASK-070 — 清理 ADR 模板过时的 Workspace 同步说明

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-070
Status: DONE
Owner: executor@office-raccoon
Risk: normal
Branch: docs/TASK-070-adr-template-sync-note
PR: #63
Updated: 2026-12-19

## 任务契约

**目标：**
删除 `docs/decisions/ADR-000-template.md` 顶部要求同步 Workspace `templates/project/...` 副本的过时说明，使模板与 Standalone 形态一致、不再指向不存在的路径。

**范围（File Scope）：**

- `docs/decisions/ADR-000-template.md`（顶部「同步说明」块）
- `tasks/active/TASK-070-adr-template-sync-note/**`（交付时移至 `tasks/review/`）

**非范围：**

- 不改 ADR 模板其余章节（Status/Context/Decision/References/何时必须创建 ADR）与既有 ADR 档案
- 不改 `AGENTS.md`、`docs/agent-collaboration.md` 等现行规程，不改 R1 扫描清单与审计脚本
- 不改 `tasks/done/**` 历史档案与 handoffs 中的 `templates/project` 历史记录（历史快照不回溯）
- 不动业务代码、依赖、CI 工作流与平台分支保护

**验收标准：**

- [x] AC-1：ADR 模板不再出现 `templates/project` 路径；验证：`grep -rn 'templates/project' docs/decisions/ADR-000-template.md`；期望：无输出。**实测：无输出（grep exit=1）**
- [x] AC-2：模板顶部仍保留可执行的使用说明（复制到 `docs/decisions/ADR-<NNN>.md`、替换 `{{...}}`、编号从 `001` 单调递增且不复用）；验证：读 `docs/decisions/ADR-000-template.md` 顶部引用块。**实测：两条说明完整保留，删除后顶部引用块为 2 行**
- [x] AC-3：`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，退出码 0。**实测：一致，exit=0**
- [x] AC-4：`python scripts/check-traceability.py --base origin/main` → PASS。**实测：`[traceability] PASS`，基线 `origin/main` 的全部提交均引用了真实存在的任务（exit=0）**
- [x] AC-5：`pnpm format:check` 通过；`git diff --check` 无输出。**实测：`All matched files use Prettier code style!`；`git diff --check` 无输出**
- [x] AC-6：PR 最新 head 的 `audit` / `install-lint-build` / `traceability` 全绿；每个提交含 `Refs: TASK-070`。**实测：所有提交 footer 均含 `Refs: TASK-070`（traceability PASS）；head `70067a9`（含全部文档改动）run 50339962754 的 `audit` / `install-lint-build` / `traceability` 全 pass（`smoke` 亦 pass）。其后仅任务单记录提交，合并前以 PR 最新 head 为准**

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 发令来源：主控位 2026-12-19 发令（人类指令「处理任务单遗留」，主控位送达「task70 已发布」）；任务号取现有最大 069 + 1。
- 实测前提：工作区无 `templates/` 目录；`AGENTS.md` 第 8 行与 §12 声明规则自包含、同步机制已移除。
- 不纳入工作区未跟踪文件 `.box-agent/`、`.box-agent-scratch/`、`pr-description-email-required.md`。

## 当前交接

Next action: 主控位：核对记录提交（仅任务记录与目录移动）并合并 PR #63
Blocked by: 无

## 交付与验证

**变更文件：**

- `docs/decisions/ADR-000-template.md`：删除顶部「同步说明」引用块（4 行），保留复制位置与编号规则两条可执行说明
- `tasks/done/TASK-070-adr-template-sync-note/TASK.md`：任务单（本文件；交付时位于 `tasks/review/`，收口时移入 `tasks/done/`）

**验证证据：**

- `grep -rn 'templates/project' docs/decisions/ADR-000-template.md` → 无输出（exit 1）
- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，exit=0
- `python scripts/check-traceability.py --base origin/main` → `PASS`，基线 `origin/main` 的全部提交均引用真实存在的任务
- `pnpm format:check` → `All matched files use Prettier code style!`
- `git diff --check` → 无输出
- PR #63 head `70067a9`（run 50339962754）与 head `5e8ba31`（run 50340404209）：`audit` / `install-lint-build` / `traceability` / `smoke` 全 pass

**偏差与遗留：**

- 改动内容无偏差，未越出 File Scope。
- 遗留：无。本任务即 TASK-069 收口时登记的 N-1 遗留，已在本 PR 内闭合。

## 审核与收口

Verdict: PASS（主控位 2026-12-19 第 1 轮审核，经聊天送达；无阻断项、无遗留）

- AC 核验：AC-1 ~ AC-6 均以任务单「交付与验证」的证据与 PR #63 head `5e8ba31`（run 50340404209，`audit` / `install-lint-build` / `traceability` / `smoke` 全 pass）为准；主控位独立复跑 `grep templates/project`（exit 1）、audit、traceability、format:check、`git diff --check` 均通过。
- 实际 diff：`docs/decisions/ADR-000-template.md` 删 4 行过时「同步说明」+ 任务单，完全在 File Scope 内。
- 非阻断项及回应：无。
- 收口：记录提交完成（仅 `TASK.md` 状态/判决/事件与 `tasks/review/` → `tasks/done/` 移动）；PR #63 由主控位核对本提交只改任务记录、必需检查仍绿后以 `rebase-merge` 合并，合并事实由平台记录，不做合并后回写。

阻断项: 无
收口: 记录提交已完成；合并待主控位执行（执行位不合并）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-19 | 主控位 | ISSUED | 发令处理 TASK-069 遗留：ADR 模板顶部 Workspace 同步说明；范围限定该模板 |
| 2026-12-19 | 执行位 | ACTIVE | 建单：Status→ACTIVE、写 Owner、建分支 `docs/TASK-070-adr-template-sync-note` |
| 2026-12-19 | 执行位 | DELIVER | 删除模板顶部 4 行过时同步说明并本地验证；任务单转 REVIEW、移入 `tasks/review/`，PR #63 待主控位审核 |
| 2026-12-19 | 主控位 | PASS | 第 1 轮审核通过，无阻断项、无遗留；TASK-069 的 N-1 在本任务闭合 |
| 2026-12-19 | 执行位 | DONE | 记录提交：Status→DONE、判决落盘、移入 `tasks/done/`；合并待主控位执行 |
