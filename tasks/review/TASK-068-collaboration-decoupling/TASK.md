# TASK-068 — 协作机制重构与原体系脱钩

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-068
Status: REVIEW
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
- [ ] AC-4：主控位审核通过后，由独立记录提交更新为 `DONE` 并合并

**额外约束 / 依赖：**

- 不纳入工作区内无关的 `.box-agent/` 与 `pr-description-email-required.md`

## 当前交接

Next action: 主控位：复审 B-1 整改并给出 PASS/FAIL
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

- 无

## 审核与收口

Verdict: FAIL（第 1 轮；B-1 已整改，待复审）

阻断项:

- **B-1（已整改，待复审）：** 核心运维文档 `docs/operations/github-capability.md:280-281` 仍断言 `.agents/**` 旧框架副本已在本仓库内可读，且 R1 的 LEGACY_TOKENS 未覆盖 `.agents/`，AC-1 的“现行入口/规则/脚本不再引用旧框架副本”未闭合；需改写过时断言并把 `.agents/` 纳入 R1 后复跑审计。
  - 回应：已改写该段历史说明（不再声称旧副本在仓库内可读）；`shared/scripts/audit-project.py` 的 `LEGACY_TOKENS` 增加 `.agents`；复跑 `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，R1 通过。

非阻断项及回应:

- **N-1：** 任务单 Meta `PR: 待创建` 与 PR #61 不符（记录提交补 #61）。→ 本提交已改为 `PR: #61`。
- **N-2：** `docs/decisions/ADR-000-template.md:133` 与 `docs/operations/known-pitfalls.md:304` 仍有 `.agents/` 历史引用，超出本次 File Scope，建议另立任务。→ 确认在本次范围之外，本次不改；建议另立后续任务清理。

收口: 未收口（等待主控位复审）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-18 | 人类 | ISSUED | 要求重构协作机制并与原体系彻底脱钩 |
| 2026-12-18 | 执行位 | DELIVER | 完成文档、模板、审计脚本与旧资产清理，提交主控位审核 |
| 2026-12-18 | 主控位 | FAIL | 第 1 轮：B-1（github-capability 过时断言与 R1 漏扫 `.agents/`）；另 2 项非阻断 |
| 2026-12-18 | 执行位 | FIX | 整改 B-1 并回应 N-1/N-2；提交待主控位复审 |
