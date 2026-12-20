# TASK-073 — 修正正式项目文档中与代码不符的事实断言

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-073
Status: REVIEW
Owner: executor@session-2026-12-20
Risk: normal
Branch: docs/TASK-073-doc-fact-fix
PR: 待创建
Updated: 2026-12-20

## 任务契约

**目标：**
以 `docs/analysis/project-evaluation-2026-12-20.md` 为线索、以实际代码为准，系统核查并修正
`AGENTS.md` 与 `docs/` 现行文档中与代码不符的事实性断言；本轮结束后删除 `docs/analysis/` 下 4 份
临时草稿（不纳入版本库）。

**范围（File Scope）：**

- `AGENTS.md`（仅修正「有机器证据证明与代码不符」的断言）
- `docs/` 下现行文档（`agent-collaboration.md` / `git-workflow.md` / `task-template.md` /
  `operations/*.md` / `technical/*.md` / `decisions/ADR-*.md`），仅限「有机器证据证明与代码不符」的断言
- 新建 `tasks/active/TASK-073-doc-fact-fix/TASK.md`（Status: ACTIVE）

**非范围：**

- `docs/architecture/overview.md` 的历史档案头部标注，不属于本轮改动的对象
- evaluation 报告自身的错误断言（①「ADR-004 周期 30/90/180/365」——实测 ADR-004 全文为 360，报告错了；②「schema.ts:56 注释 360 与 ADR-004 365 漂移」——两者一致，无漂移；③「reminderTypeSchema 仅 expire|traffic 导致契约漂移」——正式文档无此断言，且该导出全仓无引用）
  一律不得据此改正式文档
- 技术栈版本表（12 项）、`package.json` version 2.2.1、6 资源路由、30 组件、11 表/11 迁移
  ——预审已核实全部吻合，无机器证据不得改动
- 不动 `src/`、`server/`、`shared/`、`package.json`、`pnpm-lock.yaml`、`.github/` 及任何代码
- `docs/analysis/` 草稿删除在收口前完成（本地操作，不进 commit）

**验收标准：**

- [ ] AC-1：`AGENTS.md:105` 改为「180 项」。验证：`grep -n 'smoke' AGENTS.md`；期望 180 且与
  `grep -c 'check(' server/scripts/smoke.ts` 输出一致。
- [ ] AC-2：正式文档数字/版本断言系统核查完成。验证：交付回执附扫描清单——逐条列出
  `AGENTS.md` §3/§4 与 `docs/` 现行文档中的具体数字/版本断言、核对命令、实测值、结论
  （相符/已修正）；期望每条都有机器证据，无「凭印象判定相符」。
- [ ] AC-3：未被证据支持的断言一律不改。验证：`git diff` 中除 `AGENTS.md:105` 外的每处改动
  都能对应一条「断言→实测不符」证据；期望无基于 evaluation 错误断言的改动。
- [ ] AC-4：`docs/analysis/` 下 4 份草稿已删除（本地操作，不进 commit）。验证：`ls docs/analysis/` 无输出、
  `git status` 无 `docs/analysis/`；期望 4 份草稿全部清除。
- [ ] AC-5：审计与格式不回退。验证：`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、
  `pnpm format:check`（通过）、`python scripts/check-traceability.py --base origin/main`（通过）、
  `git diff --check`（无输出）。
- [ ] AC-6：diff 不越界。验证：`git diff origin/main...HEAD --stat`；期望仅 `AGENTS.md` 及
  AC-3 允许的正式文档，无 `src/server/shared/` 依赖/代码，无 `docs/analysis/`（本就 untracked）。
- [ ] AC-7：所有提交 footer 含 `Refs: TASK-073`（traceability 门禁要求）。

**额外约束 / 依赖：**

- 起点：最新 `origin/main`（TASK-072 收口后 `49f5a7e`）。
- 停止条件：若发现正式文档存在预审未覆盖的、确凿与代码不符的断言，且修正会改变规则语义或超出
  `File Scope`，停手并回报，不静默扩范围；若某断言无法用命令取证，标为「存疑」并回报，不擅自
  判定相符或不符。
- 遵循 `AGENTS.md` §10、§13。
- 纯文档事实修正 + 删除未跟踪草稿，风险 normal，不涉及规则精神、门禁或代码。

## 当前交接

Next action: 执行位：回执已发，等待主控位 START / 审核；审核通过后按同 PR 流程记录收口提交并 rebase-merge
Blocked by: 无

## 交付与验证

**变更文件：**

- `AGENTS.md`（仅修改第 105 行 smoke.ts 冒烟项：189 项 → 180 项）
- `tasks/active/TASK-073-doc-fact-fix/TASK.md`（新增任务单）
- `docs/analysis/` 下 4 份草稿（本地删除，不进 commit，见收口）

**验证证据：**

扫描清单（AC-2）与逐条证据命令见交付回执。核心证据：

- `git grep -c 'check(' server/scripts/smoke.ts` → `server/scripts/smoke.ts:180`
- `git grep -n 'smoke' AGENTS.md` → 命中第 105 行（原 189）与第 173 行（`pnpm --filter server smoke`）
- 版本/结构计数：`node` 读取 `package.json` version = `2.2.1`；`src/components/ui` 文件数 = `30`；
  `server/drizzle` SQL 迁移数 = `11`；`server/src/db/schema.ts` 表注释与迁移均与文档一致

**偏差与遗留：**

- 无（预审未覆盖但无法以命令判定的项，若存在则在回执中列为「存疑」并回报，不擅自改动）

## 审核与收口

Verdict: REVIEW
阻断项: 无
收口: 无

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-20 | 主控位 | ISSUED | 发出任务契约：以 project-evaluation-2026-12-20.md 为线索、以实际代码为准，系统修正正式文档事实断言，并删除 docs/analysis/ 4 份草稿 |
| 2026-12-20 | 执行位 | CREATED | 从 `origin/main`（`49f5a7e`）建分支 `docs/TASK-073-doc-fact-fix`，创建本任务单（Status: ACTIVE），开 Draft PR |
| 2026-12-20 | 主控位 | START | 核对契约一致，回复 START |
| 2026-12-20 | 执行位 | IMPLEMENTED | 修正 `AGENTS.md:105`（189 → 180） |
| 2026-12-20 | 执行位 | DELIVERED | 任务单转 REVIEW，发交付回执（AC-1～AC-7 自检 + 文档扫描清单 + 验证证据） |
| 2026-12-20 | 执行位 | DELETED | 删除 `docs/analysis/` 下 4 份临时草稿（本地操作，不进 commit） |

**未发生事件（不得虚构）：** 主控位 PASS / DONE、同 PR 收口提交与 rebase-merge 尚未发生。
