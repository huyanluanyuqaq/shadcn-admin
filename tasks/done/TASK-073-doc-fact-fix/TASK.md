# TASK-073 — 修正正式项目文档中与代码不符的事实断言

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-073
Status: DONE
Owner: executor@session-2026-12-20
Risk: normal
Branch: docs/TASK-073-doc-fact-fix
PR: #67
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

- [x] AC-1：`AGENTS.md:105` 改为「180 项」。验证：`grep -n 'smoke' AGENTS.md`；期望 180 且与
  `grep -c 'check(' server/scripts/smoke.ts` 输出一致。
- [x] AC-2：正式文档数字/版本断言系统核查完成。验证：交付回执附扫描清单——逐条列出
  `AGENTS.md` §3/§4 与 `docs/` 现行文档中的具体数字/版本断言、核对命令、实测值、结论
  （相符/已修正）；期望每条都有机器证据，无「凭印象判定相符」。
- [x] AC-3：未被证据支持的断言一律不改。验证：`git diff` 中除 `AGENTS.md:105` 外的每处改动
  都能对应一条「断言→实测不符」证据；期望无基于 evaluation 错误断言的改动。
- [x] AC-4：`docs/analysis/` 下 4 份草稿已删除（本地操作，不进 commit）。验证：`ls docs/analysis/` 无输出、
  `git status` 无 `docs/analysis/`；期望 4 份草稿全部清除。
- [x] AC-5：审计与格式不回退。验证：`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、
  `pnpm format:check`（通过）、`python scripts/check-traceability.py --base origin/main`（通过）、
  `git diff --check`（无输出）。
- [x] AC-6：diff 不越界。验证：`git diff origin/main...HEAD --stat`；期望仅 `AGENTS.md` 及
  AC-3 允许的正式文档，无 `src/server/shared/` 依赖/代码，无 `docs/analysis/`（本就 untracked）。
- [x] AC-7：所有提交 footer 含 `Refs: TASK-073`（traceability 门禁要求）。

**额外约束 / 依赖：**

- 起点：最新 `origin/main`（TASK-072 收口后 `49f5a7e`）。
- 停止条件：若发现正式文档存在预审未覆盖的、确凿与代码不符的断言，且修正会改变规则语义或超出
  `File Scope`，停手并回报，不静默扩范围；若某断言无法用命令取证，标为「存疑」并回报，不擅自
  判定相符或不符。
- 遵循 `AGENTS.md` §10、§13。
- 纯文档事实修正 + 删除未跟踪草稿，风险 normal，不涉及规则精神、门禁或代码。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务记录与目录移动、必需检查仍绿后，以 rebase-merge 合并 PR #67
Blocked by: 无

## 交付与验证

**变更文件：**

- `AGENTS.md`（仅第 105 行）：`smoke.ts 端到端冒烟（189 项）` → `（180 项）`
- `tasks/review/TASK-073-doc-fact-fix/TASK.md`（本文件；任务目录 `tasks/active/` → `tasks/review/`，`Status: REVIEW`）
- `docs/analysis/` 下 4 份临时草稿（本地删除，不进 commit）

**AC-2 扫描清单：**

> 以下均在本机仓库根实跑（Windows Git Bash）；「实测值」为交付前逐条执行输出的摘录。

| 断言（`AGENTS.md`） | 核对命令 | 实测值 | 结论 |
| --- | --- | --- | --- |
| §1「Version: 2.2.1」 | `node -p "require('./package.json').version"` | `2.2.1` | 相符 |
| §3「TypeScript ~6.0」 | `node -p "require('./package.json').devDependencies.typescript"` | `~6.0.3` | 相符 |
| §3「React 19.2」 | `node -p "require('./package.json').dependencies.react"` | `^19.2.5` | 相符 |
| §3「Vite 8」 | `node -p "require('./package.json').devDependencies.vite"` | `^8.0.8` | 相符 |
| §3「TanStack Router 1.168」 | `node -p "require('./package.json').dependencies['@tanstack/react-router']"` | `^1.168.22` | 相符 |
| §3「Tailwind CSS 4.2」 | `node -p "require('./package.json').devDependencies.tailwindcss"` | `^4.2.2` | 相符 |
| §3「30 个组件位于 src/components/ui/」 | `node -e "console.log(require('fs').readdirSync('src/components/ui').length)"` | `30` | 相符 |
| §3「TanStack Query 5.99」 | `node -p "require('./package.json').dependencies['@tanstack/react-query']"` | `^5.99.0` | 相符 |
| §3「axios 1.15」 | `node -p "require('./package.json').dependencies.axios"` | `^1.15.0` | 相符 |
| §3「TanStack Table 8.21」 | `node -p "require('./package.json').dependencies['@tanstack/react-table']"` | `^8.21.3` | 相符 |
| §3「Recharts 3.8」 | `node -p "require('./package.json').dependencies.recharts"` | `^3.8.1` | 相符 |
| §3「react-hook-form 7」 | `node -p "require('./package.json').dependencies['react-hook-form']"` | `^7.72.1` | 相符 |
| §3「zod 4」 | `node -p "require('./package.json').dependencies.zod"` | `^4.3.6` | 相符 |
| §3「zustand 5」 | `node -p "require('./package.json').dependencies.zustand"` | `^5.0.12` | 相符 |
| §3「Hono 4」 | `node -p "require('./server/package.json').dependencies.hono"` | `^4.13.13` | 相符 |
| §3「SQLite（better-sqlite3 ^12.4.1，WAL）」 | `node -p "require('./server/package.json').dependencies['better-sqlite3']"` | `^12.4.1` | 相符 |
| §3「Vitest 4」 | `node -p "require('./package.json').devDependencies.vitest"` | `^4.1.4` | 相符 |
| §3「…（SPA 静态托管，:3000）」 | `grep -n 'PORT' server/src/env.ts` | `52: port: Number(process.env.PORT ?? 3000)` | 相符 |
| §4「smoke.ts 端到端冒烟（180 项）」 | `grep -c 'check(' server/scripts/smoke.ts` | `180` | 已修正（189 → 180） |
| §4「(errors)/ ← 401 / 403 / 404 / 500 / 503」 | `node -e "console.log(require('fs').readdirSync('src/routes/(errors)').join(','))"` | `401.tsx,403.tsx,404.tsx,500.tsx,503.tsx` | 相符 |
| §4「data/ 仅存于 customers / notifications / subscriptions」 | `ls -d src/features/*/data` | 3 个（customers / notifications / subscriptions） | 相符 |
| §4「tasks/ ← 任务单：backlog/ active/ review/ done/」 | `ls tasks` | `active backlog done review` | 相符 |
| 契约预审项「11 表 / 11 迁移」 | `grep -c 'sqliteTable(' server/src/db/schema.ts`；`ls server/drizzle/*.sql` | `11` / `11` | 相符 |

| 断言（`docs/` 现行文档） | 核对命令 | 实测值 | 结论 |
| --- | --- | --- | --- |
| `operations/known-pitfalls.md`「better-sqlite3 ^12.4.1（解析到 12.11.1）」 | `node -p "require('./server/node_modules/better-sqlite3/package.json').version"` | `12.11.1` | 相符 |
| `operations/known-pitfalls.md`「Dockerfile 使用 node:22-bookworm-slim」 | `grep -n '^FROM' Dockerfile` | `10:FROM node:22-bookworm-slim AS base` | 相符 |
| `operations/known-pitfalls.md`「ci.yml 改为 pnpm@12.10.1」 | `grep -c 'pnpm@12.10.1' .github/workflows/ci.yml` | `2` | 相符 |
| `operations/agent-constraints.md`「Tailwind 4.2」 | `node -p "require('./package.json').devDependencies.tailwindcss"` | `^4.2.2` | 相符 |
| `technical/customer-expire-required.md`「zod 4.3.6」 | `node -p "require('./node_modules/zod/package.json').version"` | `4.3.6` | 相符 |
| `technical/customer-renewal.md`「30 / 90 / 180 / 360 天」 | `grep -n 'days:' shared/src/schema/entities.ts` | `50–53` 四档 `days: 30 / 90 / 180 / 360` | 相符 |
| `operations/backup-restore.md`「默认 7 份」 | `grep -n 'BACKUP_KEEP' server/src/env.ts` | `76: backupKeep: Number(process.env.BACKUP_KEEP ?? 7)` | 相符 |
| `operations/backup-restore.md`「64 MiB 上限」 | `grep -n 'IMPORT_MAX_BYTES =' server/src/routes/backups.ts` | `37: const IMPORT_MAX_BYTES = 64 * 1024 * 1024` | 相符 |
| `operations/backup-restore.md`「延迟约 1.2s」 | `grep -n 'RESTORE_EXIT_DELAY_MS =' server/src/routes/backups.ts` | `43: const RESTORE_EXIT_DELAY_MS = 1200` | 相符 |
| `technical/api-contract.md`「pageSize 1–200，默认 20」 | `grep -n 'pageSize' shared/src/schema/common.ts` | `12: ... .min(1).max(200).default(20)` | 相符 |
| `agent-collaboration.md`「上表 5 个状态」 | `sed -n '44,48p' docs/agent-collaboration.md` | 5 行（READY / ACTIVE / REVIEW / DONE / CANCELLED） | 相符 |
| `agent-collaboration.md`「R1–R9」 | `python shared/scripts/audit-project.py` | 输出含 R1～R9 共 9 条 | 相符 |
| `operations/github-capability.md`「必需检查 3 项（audit / install-lint-build / traceability）」 | `grep -nE '^  (install-lint-build\|audit\|traceability):' .github/workflows/ci.yml` | `17 / 81 / 101`（作业名一致，R8 PASS） | 相符 |
| `operations/docker-release.md`「总尝试 3 次、退避 30s / 60s」 | `grep -nE 'MAX_ATTEMPTS=\|BACKOFFS=' .github/workflows/docker.yml` | `125: MAX_ATTEMPTS=3`；`126: BACKOFFS=(30 60)` | 相符 |
| `decisions/ADR-003`「并发上限默认 5 / 10s 超时 / jitter 0–10 分钟」 | `grep -nE 'SYNC_CONCURRENCY\|DEFAULT_TIMEOUT =\|JITTER_MAX_MS =' server/src/services/*.ts` | `?? 5` / `10_000` / `10 * 60 * 1000` | 相符 |

> 未采信项（非范围）：evaluation 报告的三处断言（ADR-004 周期 365、`schema.ts:56` 注释漂移、`reminderTypeSchema` 契约漂移）经复核不成立或正式文档无此断言，未据此改动正式文档。

**验证证据：**

- `grep -n 'smoke' AGENTS.md` → 命中 `105: │   ├── scripts/            # smoke.ts 端到端冒烟（180 项）` 与 `173: pnpm --filter server smoke`
- `grep -c 'check(' server/scripts/smoke.ts` → `180`
- `ls docs/analysis/` → 无输出；`git status --short` 无 `docs/analysis/`
- `python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`
- `pnpm format:check` → `All matched files use Prettier code style!`
- `python scripts/check-traceability.py --base origin/main` → `PASS`
- `git diff --check` → 无输出
- `git diff origin/main...HEAD --stat` → 仅 `AGENTS.md`（2 ±）与 `tasks/review/TASK-073-doc-fact-fix/TASK.md`（新增）；无 `src/`、`server/`、`shared/`、`.github/` 改动

**偏差与遗留：**

- 偏差：无
- 遗留（N-1，主控位判定不阻塞合并）：`docs/operations/known-pitfalls.md` §11「规避（已于 2026-10-10 落地）」第 3 条称 Dockerfile 锁 `pnpm@10.29.3`，实测 Dockerfile:16 为 `corepack prepare pnpm@12.10.1 --activate`（TASK-045 与 CI 对齐）。该句属 2026-10-10 时点的历史事件记录，不是现状数字/版本断言，本轮未改；按主控位判决记入遗留，如需跟进由主控位另发任务。

## 审核与收口

Verdict: PASS（主控位 2026-12-20 审核通过；AC-1～AC-7 均有交付证据，无阻断项）

- AC 核验：AC-1（`AGENTS.md:105` 为 180 项，与 `grep -c 'check(' server/scripts/smoke.ts`=180 一致）；AC-2（交付回执 AC-2 扫描清单逐条机器证据）；AC-3（`git diff` 除 `AGENTS.md:105` 外无基于 evaluation 错误断言的改动）；AC-4（`docs/analysis/` 4 份草稿已删，`git status` 无相关项）；AC-5（audit `PASS=9 FAIL=0 WARN=0 SKIP=0`、`pnpm format:check` 通过、traceability PASS、`git diff --check` 无输出）；AC-6（diff 仅 `AGENTS.md` 与任务单，无代码改动）；AC-7（提交 footer 含 `Refs: TASK-073`）。证据位置见「交付与验证」。
- 实际 diff：仅 `AGENTS.md:105`（189→180）与任务单，完全在 File Scope 内，无代码/测试改动。
- 非阻断项 N-1：`known-pitfalls.md` §11 `pnpm@10.29.3` 历史陈述（非现状断言），不阻塞合并，已记入「遗留」。

阻断项: 无

非阻断项及回应:

- **N-1：** 上述 `known-pitfalls.md` §11 历史陈述，超出本轮「现状数字/版本断言」范围，本轮不改，记入遗留；如需跟进由主控位另发任务。

收口: 记录提交完成（仅 `TASK.md` 状态/判决/事件与 `tasks/review/` → `tasks/done/` 移动）；PR #67 由主控位核对本提交只改任务记录、必需检查仍绿后以 `rebase-merge` 合并，合并事实由平台记录，不做合并后回写

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-20 | 主控位 | ISSUED | 发出任务契约：以 project-evaluation-2026-12-20.md 为线索、以实际代码为准，系统修正正式文档事实断言，并删除 docs/analysis/ 4 份草稿 |
| 2026-12-20 | 执行位 | CREATED | 从 `origin/main`（`49f5a7e`）建分支 `docs/TASK-073-doc-fact-fix`，创建本任务单（Status: ACTIVE），开 Draft PR |
| 2026-12-20 | 主控位 | START | 核对契约一致，回复 START；`TASK.md` 契约冻结 |
| 2026-12-20 | 执行位 | IMPLEMENTED | 修正 `AGENTS.md:105`（189 → 180）；补 AC-2 扫描清单；任务目录 `tasks/active/` → `tasks/review/`，`Status: REVIEW` |
| 2026-12-20 | 执行位 | DELIVERED | 推送 `docs/TASK-073-doc-fact-fix`（PR #67）并发 [交付] 回执：AC-1～AC-7 自检 + AC-2 扫描清单 + 验证证据 |
| 2026-12-20 | 主控位 | PASS | 审核通过（AC-1～AC-7 均有交付证据，无阻断项；N-1 非阻断，记入遗留） |
| 2026-12-20 | 执行位 | DONE | 记录提交：写入判决、`Status`→`DONE`、移入 `tasks/done/`、填 PR #67 验收结果、N-1 记入遗留；待主控位合并 |

**未发生事件（不得虚构）：** 主控位 rebase-merge 合并尚未发生（执行位不合并）。
