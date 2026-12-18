# TASK-070 — 清理 ADR 模板过时的 Workspace 同步说明

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-070
Status: ACTIVE
Owner: executor@office-raccoon
Risk: normal
Branch: docs/TASK-070-adr-template-sync-note
PR: 待创建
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

- [ ] AC-1：ADR 模板不再出现 `templates/project` 路径；验证：`grep -rn 'templates/project' docs/decisions/ADR-000-template.md`；期望：无输出
- [ ] AC-2：模板顶部仍保留可执行的使用说明（复制到 `docs/decisions/ADR-<NNN>.md`、替换 `{{...}}`、编号从 `001` 单调递增且不复用）；验证：读 `docs/decisions/ADR-000-template.md` 顶部引用块
- [ ] AC-3：`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，退出码 0
- [ ] AC-4：`python scripts/check-traceability.py --base origin/main` → PASS
- [ ] AC-5：`pnpm format:check` 通过；`git diff --check` 无输出
- [ ] AC-6：PR 最新 head 的 `audit` / `install-lint-build` / `traceability` 全绿；每个提交含 `Refs: TASK-070`

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 发令来源：主控位 2026-12-19 发令（人类指令「处理任务单遗留」，主控位送达「task70 已发布」）；任务号取现有最大 069 + 1。
- 实测前提：工作区无 `templates/` 目录；`AGENTS.md` 第 8 行与 §12 声明规则自包含、同步机制已移除。
- 不纳入工作区未跟踪文件 `.box-agent/`、`.box-agent-scratch/`、`pr-description-email-required.md`。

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
| 2026-12-19 | 主控位 | ISSUED | 发令处理 TASK-069 遗留：ADR 模板顶部 Workspace 同步说明；范围限定该模板 |
| 2026-12-19 | 执行位 | ACTIVE | 建单：Status→ACTIVE、写 Owner、建分支 `docs/TASK-070-adr-template-sync-note` |
