# TASK-069 — 清理两处 `.agents/` 悬空引用

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-069
Status: DONE
Owner: executor@office-raccoon
Risk: normal
Branch: docs/TASK-069-dangling-agents-refs
PR: #62
Updated: 2026-12-18

## 任务契约

**目标：**
清理 TASK-068 审查 N-2 指出的两处 `.agents/` 悬空引用，使这两份现行文档不再把已删除的旧公共规范副本当作可引用的现行路径。

**范围（File Scope）：**

- `docs/decisions/ADR-000-template.md`（「何时必须创建 ADR」节的外部章节引用）
- `docs/operations/known-pitfalls.md`（HD-1 裁决理由中列举的旧副本路径）
- `tasks/active/TASK-069-dangling-agents-refs/**`（交付时随 `Status: REVIEW` 移至 `tasks/review/`）

**非范围：**

- 不改 `shared/scripts/audit-project.py` 的扫描清单与 `LEGACY_TOKENS`，R1 判据保持原样
- 不改 `AGENTS.md`、`docs/agent-collaboration.md` 等现行规程，不新增流程约束
- 不回溯改写历史任务档案、handoffs 与已合并提交
- 不动业务代码、依赖、CI 工作流与平台分支保护
- 不处理同文件内与 `.agents/` 无关的其他陈旧表述（见「偏差与遗留」）

**验收标准：**

- [x] AC-1：两文件不再出现 `.agents` 路径；验证：`grep -rn '\.agents' docs/decisions/ADR-000-template.md docs/operations/known-pitfalls.md`；期望：无输出。**实测：无输出（grep exit=1）**
- [x] AC-2：ADR 模板「何时必须创建 ADR」节自足；验证：读该节；期望：「必须」与「不需要」两类判据条目完整，不依赖已删除文档的章节。**实测：5 条「必须」+ 3 条「不需要」齐备，无外部章节引用**
- [x] AC-3：`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，退出码 0。**实测：一致，exit=0**
- [x] AC-4：`python scripts/check-traceability.py --base origin/main` → PASS。**实测：`[traceability] PASS`，基线 `origin/main` 的全部提交均引用了真实存在的任务（exit=0）**
- [x] AC-5：`pnpm format:check` 通过；`git diff --check` 无输出。**实测：`All matched files use Prettier code style!`；`git diff --check` 无输出**
- [x] AC-6：`shared/scripts/audit-project.py` 零改动；验证：`git diff --stat origin/main -- shared/scripts/audit-project.py`；期望：空。**实测：无输出**
- [x] AC-7：PR 最新 head 的 `audit` / `install-lint-build` / `traceability` 全绿；每个提交含 `Refs: TASK-069`。**实测：所有提交 footer 均含 `Refs: TASK-069`（traceability PASS）；head `b9f7e1f`（含全部文档改动）run 50326795957 与 head `58fe883` run 50327611914 的 `audit` / `install-lint-build` / `traceability` 全 pass（`smoke` 亦 pass）。其后仅任务单记录提交，合并前以 PR 最新 head 为准**

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 发令来源：主控位 2026-12-18 发令；人类指令「走第 1 条，清理 N-2 那两处引用」；任务号取现有最大 068 + 1（`find tasks -maxdepth 2 -type d -name 'TASK-*'` 实测最大为 068）。
- 不纳入工作区未跟踪文件 `.box-agent/`、`pr-description-email-required.md`。

## 当前交接

Next action: 主控位：核对记录提交（仅任务记录与目录移动）并合并 PR #62
Blocked by: 无

## 交付与验证

**变更文件：**

- `docs/decisions/ADR-000-template.md`：「何时必须创建 ADR」去掉对 `.agents/rules/documentation.md` §5 的引用，该节判据自足
- `docs/operations/known-pitfalls.md`：HD-1 裁决理由中的旧副本路径改为「已移除的旧公共规范副本」，保留历史事实、去掉悬空路径
- `tasks/done/TASK-069-dangling-agents-refs/TASK.md`：任务单（本文件；交付时位于 `tasks/review/`，收口时移入 `tasks/done/`）

**验证证据：**

- `grep -rn '\.agents' docs/decisions/ADR-000-template.md docs/operations/known-pitfalls.md` → 无输出（exit 1）
- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，exit=0
- `python scripts/check-traceability.py --base origin/main` → `PASS —— 1 个提交均引用了真实存在的任务`
- `pnpm format:check` → `All matched files use Prettier code style!`
- `git diff --check` → 无输出
- `git diff --stat origin/main -- shared/scripts/audit-project.py` → 空（审计脚本零改动）
- PR #62 head `b9f7e1f`（run 50326795957）与 head `58fe883`（run 50327611914）：`audit` / `install-lint-build` / `traceability` / `smoke` 全 pass

**偏差与遗留：**

- 改动内容无偏差，未越出 File Scope。
- 与发令提示的差异（1 项，理由如下）：发令提示 `.agents/rules/documentation.md` 的「替代目标为现行规程入口」，但 `docs/agent-collaboration.md` 与 `docs/git-workflow.md` 均无「何时创建 ADR」章节，指向它们会制造新的悬空指针；故改为让 ADR 模板该节判据自足，不引入任何外部章节依赖。
- 遗留（超出本任务范围，建议另立任务）：`docs/decisions/ADR-000-template.md` 顶部「同步说明」仍要求同步 Workspace 的 `templates/project/docs/decisions/ADR-000-template.md`，与本仓库 Standalone 形态不符；该表述与 `.agents/` 无关，本次未改。
- 说明：两文件不在 R1 扫描清单（`CORE_DOCS` + `ci.yml` + `check-traceability.py`）内，本次为悬空引用清理，非门禁修复；未改扫描清单与 `LEGACY_TOKENS`。

## 审核与收口

Verdict: PASS（主控位经聊天送达「主控审核pass」）

- AC 核验：AC-1 ~ AC-7 均以任务单「交付与验证」的证据与 PR #62 head `2949747`（run 50328242266，`audit` / `install-lint-build` / `traceability` / `smoke` 全 pass）为准；主控位未提出阻断项。
- 非阻断项及回应：无。
- 收口：记录提交完成（仅 `TASK.md` 状态/判决/事件与 `tasks/review/` → `tasks/done/` 移动）；PR #62 由主控位核对本提交只改任务记录、必需检查仍绿后以 `rebase-merge` 合并，合并事实由平台记录，不做合并后回写。

阻断项: 无
收口: 记录提交已完成；合并待主控位执行（执行位不合并）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-18 | 主控位 | ISSUED | 发令清理 N-2 的两处 `.agents/` 悬空引用；范围限定两份文档 |
| 2026-12-18 | 执行位 | ACTIVE | 建单：Status→ACTIVE、写 Owner、建分支 `docs/TASK-069-dangling-agents-refs` |
| 2026-12-18 | 执行位 | DELIVER | 完成两处引用清理并本地验证；任务单转 REVIEW、移入 `tasks/review/`，PR #62 待主控位审核 |
| 2026-12-18 | 主控位 | PASS | 审核通过（聊天送达「主控审核pass」），无阻断项 |
| 2026-12-18 | 执行位 | DONE | 记录提交：Status→DONE、判决落盘、移入 `tasks/done/`；合并待主控位执行 |
