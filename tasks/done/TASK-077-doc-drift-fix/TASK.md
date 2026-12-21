# TASK-077 — 文档现状漂移修复

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-077
Status: DONE
Owner: executor@box-agent-2026-12-21
Risk: normal
Branch: docs/TASK-077-doc-drift-fix
PR: #72
Updated: 2026-12-21

## 任务契约

**目标：**
消除 TASK-048 之后功能扩张与 TASK-076 安全加固遗留的 6 处文档漂移，使描述现状的文档与 HEAD 38b727a 的实际实现一致；纯文档改动，不改任何代码。

**范围（File Scope）：**

- `AGENTS.md`（§4 结构树 / §5 环境变量表 / §8 部署命令 / §14.1 检查清单）
- `docs/technical/api-contract.md`（补通知渠道与调度状态端点）
- `docs/operations/github-capability.md`（§3 清单 + 头部「最后更新」）
- `docs/operations/negative-assertion-review.md`（复核记录与日期）
- `docs/operations/docker-release.md`（仅核对 §1/§3 与 `docker.yml` / `docker-compose.yml` 实际行为，如不一致一并修正）
- `tasks/active/TASK-077-doc-drift-fix/TASK.md`（本任务单；交付时移入 `tasks/review/`）

**非范围：**

- 不改任何代码 / 测试 / 工作流 / compose 配置。
- 不动 `src/components/ui/` 与 `routeTree.gen.ts`。
- 不回溯改写历史档案任务单。
- 不修改 `docs/agent-collaboration.md` 与 `docs/task-template.md`（不另立流程约束）。
- README 上游表述按 `AGENTS.md` §13.3 声明豁免，不改。

**验收标准：**

- [x] AC-1：`AGENTS.md` §4 结构树与实际一致。验证：`ls server/src/routes src/features src/routes/_authenticated` 并逐项比对；期望：routes 以 `resources.ts` 通用 CRUD 工厂描述 customers/subscriptions/plans/email-bindings，并列齐 12 个路由文件（auth/backups/dashboard/feishu/health/logs/reminders/resources/settings/sync/telegram/webhooks）；features 含 backups/notifications；`_authenticated` 含 notifications/backups/feishu/telegram/webhooks/logs；smoke 用例数与 `grep -c "^\s*check(" server/scripts/smoke.ts` 一致（183）。
- [x] AC-2：§5 环境变量表覆盖 `server/src/env.ts` 的 `config` 全部键及 `docker-compose.yml` 的 `environment` 全部项；期望：`JWT_SECRET` 与 `ADMIN_PASSWORD` 标注「生产缺失拒绝启动」（fail-fast），并含 `ADMIN_USERNAME` / `CLIENT_DIST` / `ENABLE_SCHEDULER` / `SYNC_CONCURRENCY` / `TELEGRAM_API_BASE` / `FEISHU_API_BASE` / `BACKUP_CRON` / `BACKUP_KEEP` / `BACKUP_DIR` / `RESTORE_AUTO_EXIT` / `LOG_RETENTION_DAYS`。
- [x] AC-3：§8 部署命令与 `docker-compose.yml` 一致。验证：读 compose 文件头注释；期望：默认为拉取 DockerHub 镜像的用法，本地源码构建给出改 `build:` 的替代写法；不再出现无 `build:` 键时的 `docker compose up --build`。
- [x] AC-4：§14.1 与 `github-capability.md` §3 记录 `ci.yml` 第 4 个作业 `smoke`（TASK-060 于 2026-11-04 加入，仅 PR 触发）；期望：注明其是否属于必需检查时引用 2026-11-02 `contexts` 实测并按 `github-capability.md` §8 标注新鲜度，不得声称平台已强制而未实测；两文件「最后更新」同步。
- [x] AC-5：`api-contract.md` 补齐 `server/src/routes` 实际公开端点。验证：对照 `telegram.ts` / `feishu.ts` / `webhooks.ts` / `sync.ts` 路由定义；期望：新增 Telegram（GET/PUT `/api/telegram`、`/test`、`/bind-status`）、飞书（GET/PUT `/api/feishu`、`/test`）、Webhooks（CRUD + `/:id/toggle` + `/:id/test`）、`GET /api/subscriptions/scheduler/status` 的方法/路径/响应说明，既有章节不回退。
- [x] AC-6：`negative-assertion-review.md` 按其自身规则全量重验并更新「上次复核」日期。验证：逐条执行清单内命令；期望：断言仍成立的落 2026-12-21 日期，不成立的修正断言并记录。
- [x] AC-7：纯文档最低验证集全绿。验证：`pnpm format:check`；`python shared/scripts/audit-project.py`（R1–R9）；期望：全部通过，R9 链接无断链。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；只改任务所需的文档文件。
- 分支起点：`origin/main`（38b727a）。

## 当前交接

Next action: 无（已收口，等待主控位合并 PR #72）
Blocked by: 无

## 交付与验证

**变更文件：**

- `AGENTS.md`（§4 结构树 / §5 环境变量表 / §8 部署命令 / §14.1 检查清单）
- `docs/technical/api-contract.md`（新增「通知渠道（Webhook / Telegram / 飞书）」；订阅同步表补 `GET /scheduler/status`）
- `docs/operations/github-capability.md`（头部「最后更新」+ §3 补 `smoke` 与 2026-12-21 复核段）
- `docs/operations/negative-assertion-review.md`（§2 全表日期 + C19/P5 登记 + §3.3 复验记录）
- `docs/operations/docker-release.md`（仅核对，未改：§1/§3 与 `docker.yml` / compose 一致）
- `tasks/done/TASK-077-doc-drift-fix/TASK.md`（本任务单；交付时在 `tasks/review/`，PASS 后移入 `tasks/done/`）

**验证证据：**

- AC-1：`ls server/src/routes` → 12 个文件（auth/backups/dashboard/feishu/health/logs/reminders/resources/settings/sync/telegram/webhooks）；`ls src/features` → 含 backups/notifications，无 settings；`ls src/routes/_authenticated` → 含 notifications/backups/feishu/telegram/webhooks/logs；`grep -c "^\s*check(" server/scripts/smoke.ts` → `183`，§4 树已写「183 项」。机械比对脚本通过。
- AC-2：脚本提取 `env.ts` config 14 个键与 compose `environment` 10 个键，§5 表覆盖全部（`MISSING config: []` / `MISSING compose: []`）；`JWT_SECRET` 标注「生产缺失拒绝启动」、`ADMIN_PASSWORD` 标注「生产缺失/为空拒绝启动」。
- AC-3：`docker-compose.yml` 头注释 → `docker compose pull && docker compose up -d`；§8 默认用法一致，并给出把 `image:` 改为 `build: .` + `image: subscription-admin:latest` 的本地构建写法。
- AC-4：`gh api .../protection/required_status_checks` → `contexts = ["audit","install-lint-build","traceability"]`（3 项），`smoke` 不在其中；`git show -s 53a80d7` → `2026-11-04 ci(TASK-060): 新增仅对 PR 生效的 smoke 冒烟作业`；§14.1 与能力记录 §3 均注明 2026-11-02 实测 + 2026-12-21 复核，且声明平台事实会漂移、不得声称已强制；`github-capability.md` 头部「最后更新」= 2026-12-21。
- AC-5：`api-contract.md` 含 `/api/telegram/bind-status`、`/api/feishu/test`、`/api/webhooks/:id/toggle`、`/api/webhooks/:id/test`、`/api/subscriptions/scheduler/status`；响应字段对照 `shared/src/schema/notifications.ts` 与路由实现。
- AC-6：逐条执行 §2 复核命令 → 26/27 条成立，日期更新为 2026-12-21；C10 因独立 clone 无 `../business-manager` 未复核并在行内注明；平台侧 P1–P5 以 `gh api` 只读重测（`has_issues=false`、`delete_branch_on_merge=true`、`enforce_admins=true`、`approvals=0`、`strict=false`）；新增 C19（CORS 生产不注册）与 P5（`smoke` 不在 contexts）。
- AC-7：`pnpm format:check` → `All matched files use Prettier code style!`；`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`（R8 识别 4 个作业，R9 9 个核心文档链接有效）。
- CI：交付提交 `b0fd98a`（PR #72）的 `install-lint-build` / `audit` / `traceability` / `smoke` 全部通过（run [50826521299](https://github.com/huyanluanyuqaq/shadcn-admin/actions/runs/50826521299)）；本记录提交只改任务单。

**偏差与遗留：**

- `docs/operations/docker-release.md` §1/§3 与 `docker.yml` / `docker-compose.yml` 实际行为一致，未修改。
- C10（`projects/business-manager` 为 Tailwind 3.4）在独立 clone 中无对应路径，未能在本次复核；已在清单行内注明，未改断言。
- 为准确描述实现，§5 表额外纳入 `CORS_ORIGIN` 与可选 cron（`REMINDER_SCAN_CRON` / `CUSTOMER_ARCHIVE_CRON` / `LOG_RETENTION_CRON`）；Webhook 章节额外记录实际的 `PATCH /:id/toggle`。均属实际行为，不扩大文件范围。

## 审核与收口

Verdict: PASS（主控位指令：在同一 PR 内做记录提交）
阻断项: 无
收口: PR #72；任务单改为 `DONE` 并移入 `tasks/done/`（记录提交只改任务单）

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-21 | 主控位 | ISSUED | 发出任务契约（文档现状漂移修复，Risk: normal） |
| 2026-12-21 | 执行位 | CREATED | 从 `origin/main`（38b727a）建分支并创建任务单；Draft PR #72 |
| 2026-12-21 | 执行位 | IMPLEMENTED | 完成 5 个文档文件核对/修改；AC-1–AC-7 自检通过 |
| 2026-12-21 | 执行位 | DELIVERED | 任务单转 REVIEW 并移入 `tasks/review/`；PR #72 标记可审查 |
| 2026-12-21 | 主控位 | RECORD-REQUEST | 指令执行位在同一 PR 内做记录提交（PASS 后收口） |
| 2026-12-21 | 执行位 | RECORDED | 任务单改为 DONE 并移入 `tasks/done/`；PR #72 记录提交 |
