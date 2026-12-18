# TASK-068 — 协作机制重构与原体系脱钩

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-068
Status: DONE
Owner: executor@office-raccoon
Risk: normal
Branch: chore/TASK-068-collaboration-decoupling
PR: #61
Updated: 2026-12-18

## 任务契约

**目标：**
将仓库协作机制收敛为“一个主控位 + 一个执行位”的双席位单流程，并移除中央规范仓、旧公共规范副本和旧脚手架依赖，使规则、模板与审计完全自包含。

**范围（File Scope）：**

- 协作与规则文档：`AGENTS.md`、`README.md`、`docs/agent-collaboration.md`、`docs/task-template.md`、`docs/git-workflow.md`、`docs/operations/agent-constraints.md` 及相关运营文档引用
- 交付模板与平台脚本：`.github/CONTRIBUTING.md`、`.github/PULL_REQUEST_TEMPLATE.md`、`.github/workflows/ci.yml`（仅注释）、`scripts/check-traceability.py`（仅注释）
- 本地审计与脚手架清理：`shared/scripts/audit-project.py`、`shared/scripts/README.md` 及旧框架残留文件删除

**非范围：**

- 不修改业务代码（`src/`、`server/`、`shared/src/`）、依赖和平台分支保护配置
- 不回溯改写历史任务档案与已有提交

**验收标准：**

- [x] AC-1：现行入口、规则、脚本与 CI 不再引用中央规范仓或旧框架副本；本地审计 R1 通过
- [x] AC-2：协作手册、任务单模板、Git 工作流、约束文档与 PR 模板统一为双席位单流程
- [x] AC-3：`shared/scripts/audit-project.py` 运行通过（`FAIL=0`、`WARN=0`），`pnpm format:check` 通过
- [x] AC-4：主控位审核通过后，由独立记录提交更新为 `DONE` 并合并

**额外约束 / 依赖：**

- 不纳入工作区内无关的 `.box-agent/` 与 `pr-description-email-required.md`

## 当前交接

Next action: 主控位：核对记录提交（仅任务记录与目录移动）并合并 PR #61
Blocked by: 无

## 交付与验证

**变更文件：**

- 规则与协作文档：`AGENTS.md`、`docs/agent-collaboration.md`、`docs/task-template.md`、`docs/git-workflow.md`、`docs/operations/agent-constraints.md`、`README.md`
- 模板与平台说明：`.github/PULL_REQUEST_TEMPLATE.md`、`.github/CONTRIBUTING.md`、`.github/workflows/ci.yml`
- 本地审计与脚本说明：`shared/scripts/audit-project.py`、`shared/scripts/README.md`、`scripts/check-traceability.py`
- 删除旧体系资产：`.agent-framework/**`、`framework-version.json`、`docs/operations/collaboration-{audit,metrics,scenarios}.md`、`shared/README.md`、`shared/knowledge/README.md`、`shared/tools/README.md`、`shared/scripts/{create_project.py,create_from_template.py,git-ref-repair.sh,github_setup_checklist.md}`

**验证证据：**

- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`
- `pnpm format:check` → `All matched files use Prettier code style!`
- `git diff --check` → 无输出

**偏差与遗留：**

- 无偏差。
- 遗留（超出 File Scope，建议另立任务）：`docs/decisions/ADR-000-template.md`、`docs/operations/known-pitfalls.md` 中仍有 `.agents/` 历史引用。

## 审核与收口

Verdict: PASS（第 2 轮复审；主控位经聊天送达「审核通过」）

- B-1 整改经复审关闭：`docs/operations/github-capability.md` 过时断言已改写，R1 `LEGACY_TOKENS` 已含 `.agents`
- 第 1 轮 FAIL 的 B-1（`github-capability.md` 声称 `.agents/**` 副本可读 + R1 漏扫 `.agents/`）已整改并复跑审计 `PASS=9 FAIL=0 WARN=0 SKIP=0`
- 交付证据沿用「交付与验证」：`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`；
  `pnpm format:check` → 通过；PR #61 head `ea6e735` 的 `audit` / `install-lint-build` / `smoke` / `traceability` 全绿
- N-2（`docs/decisions/ADR-000-template.md`、`docs/operations/known-pitfalls.md` 的 `.agents/` 历史引用）超出 File Scope，转后续任务

阻断项: 无（B-1 已关闭）

非阻断项及回应:

- **N-1：** 任务单 Meta `PR: 待创建` 与 PR #61 不符。→ 已改为 `PR: #61`。
- **N-2：** 上述历史引用超出本次范围，本次不改；建议另立后续任务清理。

收口: 记录提交完成（仅 `TASK.md` 状态/判决/事件与 `tasks/review/` → `tasks/done/` 移动）；
合并待主控位核对本提交后以 `rebase-merge` 执行，合并事实由平台记录，不做合并后回写

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-18 | 人类 | ISSUED | 要求重构协作机制并与原体系彻底脱钩 |
| 2026-12-18 | 执行位 | DELIVER | 完成文档、模板、审计脚本与旧资产清理，提交主控位审核 |
| 2026-12-18 | 主控位 | FAIL | 第 1 轮：B-1（github-capability 过时断言与 R1 漏扫 `.agents/`）；另 2 项非阻断 |
| 2026-12-18 | 执行位 | FIX | 整改 B-1 并回应 N-1/N-2；提交待主控位复审 |
| 2026-12-18 | 主控位 | PASS | 第 2 轮复审通过（聊天送达「审核通过」），B-1 关闭 |
| 2026-12-18 | 执行位 | DONE | 记录提交：Status→DONE、判决落盘、移入 `tasks/done/`；待主控位合并 |
