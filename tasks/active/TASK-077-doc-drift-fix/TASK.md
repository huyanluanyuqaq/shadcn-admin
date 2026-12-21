# TASK-077 — 文档现状漂移修复

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-077
Status: ACTIVE
Owner: executor@box-agent-2026-12-21
Risk: normal
Branch: docs/TASK-077-doc-drift-fix
PR: 待创建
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

- [ ] AC-1：`AGENTS.md` §4 结构树与实际一致。验证：`ls server/src/routes src/features src/routes/_authenticated` 并逐项比对；期望：routes 以 `resources.ts` 通用 CRUD 工厂描述 customers/subscriptions/plans/email-bindings，并列齐 12 个路由文件（auth/backups/dashboard/feishu/health/logs/reminders/resources/settings/sync/telegram/webhooks）；features 含 backups/notifications；`_authenticated` 含 notifications/backups/feishu/telegram/webhooks/logs；smoke 用例数与 `grep -c "^\s*check(" server/scripts/smoke.ts` 一致（183）。
- [ ] AC-2：§5 环境变量表覆盖 `server/src/env.ts` 的 `config` 全部键及 `docker-compose.yml` 的 `environment` 全部项；期望：`JWT_SECRET` 与 `ADMIN_PASSWORD` 标注「生产缺失拒绝启动」（fail-fast），并含 `ADMIN_USERNAME` / `CLIENT_DIST` / `ENABLE_SCHEDULER` / `SYNC_CONCURRENCY` / `TELEGRAM_API_BASE` / `FEISHU_API_BASE` / `BACKUP_CRON` / `BACKUP_KEEP` / `BACKUP_DIR` / `RESTORE_AUTO_EXIT` / `LOG_RETENTION_DAYS`。
- [ ] AC-3：§8 部署命令与 `docker-compose.yml` 一致。验证：读 compose 文件头注释；期望：默认为拉取 DockerHub 镜像的用法，本地源码构建给出改 `build:` 的替代写法；不再出现无 `build:` 键时的 `docker compose up --build`。
- [ ] AC-4：§14.1 与 `github-capability.md` §3 记录 `ci.yml` 第 4 个作业 `smoke`（TASK-060 于 2026-11-04 加入，仅 PR 触发）；期望：注明其是否属于必需检查时引用 2026-11-02 `contexts` 实测并按 `github-capability.md` §8 标注新鲜度，不得声称平台已强制而未实测；两文件「最后更新」同步。
- [ ] AC-5：`api-contract.md` 补齐 `server/src/routes` 实际公开端点。验证：对照 `telegram.ts` / `feishu.ts` / `webhooks.ts` / `sync.ts` 路由定义；期望：新增 Telegram（GET/PUT `/api/telegram`、`/test`、`/bind-status`）、飞书（GET/PUT `/api/feishu`、`/test`）、Webhooks（CRUD + `/:id/toggle` + `/:id/test`）、`GET /api/subscriptions/scheduler/status` 的方法/路径/响应说明，既有章节不回退。
- [ ] AC-6：`negative-assertion-review.md` 按其自身规则全量重验并更新「上次复核」日期。验证：逐条执行清单内命令；期望：断言仍成立的落 2026-12-21 日期，不成立的修正断言并记录。
- [ ] AC-7：纯文档最低验证集全绿。验证：`pnpm format:check`；`python shared/scripts/audit-project.py`（R1–R9）；期望：全部通过，R9 链接无断链。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；只改任务所需的文档文件。
- 分支起点：`origin/main`（38b727a）。

## 当前交接

Next action: 执行位：建单后按契约实施并交付 REVIEW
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
| 2026-12-21 | 主控位 | ISSUED | 发出任务契约（文档现状漂移修复，Risk: normal） |
| 2026-12-21 | 执行位 | CREATED | 从 `origin/main`（38b727a）建分支并创建任务单 |
