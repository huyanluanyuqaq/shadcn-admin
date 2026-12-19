# TASK-071 — 增加人类指令最高优先级元规则

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-071
Status: DONE
Owner: human（人类直接指令，主控位直接落实）
Risk: normal
Branch: docs/human-directive-priority-rule
PR: #65
Updated: 2026-12-19

## 任务契约

**目标：**
在 `AGENTS.md` §11 Rule Composition 顶部新增一条元规则：人类直接下达的指令优先级高于本仓库一切规则，可无视协作流程、两席位独立性、分支保护、受保护规则与门禁约束；执行前必须先向人类确认按「人类指令直接执行」还是「走协作流程」处理，未经确认不得自行选择路径；本条覆盖本文件其余全部条款。

**范围（File Scope）：**

- `AGENTS.md`（§11 Rule Composition 顶部）
- 本任务单

**非范围：** 不改 `docs/` 下规程、不改审计脚本与门禁、不动业务代码。

**来源：** 人类 2026-12-19 直接指令。按该指令自身要求，执行前已向人类确认执行路径（人类指令直接执行）；落盘因 `main` 受平台分支保护（`GH006`）无法直推，经人类二次裁决改走最小 PR，并为满足 traceability 门禁补建本任务单。本任务单是执行留痕，不代表走了发令→执行位→审核的完整协作流程。

## 事件记录

- 2026-12-19 人类下达指令，要求新增本元规则。
- 2026-12-19 主控位确认执行路径为「人类指令直接执行」，写入 AGENTS.md 并本地提交 `03ce70c`。
- 2026-12-19 直推 main 被 `GH006` 拒绝；人类裁决改走最小 PR，并裁决补建本任务单以满足 traceability。
