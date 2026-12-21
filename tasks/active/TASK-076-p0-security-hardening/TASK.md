# TASK-076 — P0 安全基线加固（登录限流 / 生产默认口令 / 错误脱敏 / 安全响应头 / 日志保留）

> 本文件是任务唯一事实来源。流程见 [`../../docs/agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-076
Status: ACTIVE
Owner: executor@session-20261221
Risk: high
Branch: fix/TASK-076-p0-security-hardening
PR: #70（Draft）
Updated: 2026-12-21

## 任务契约

**目标：**
补齐公网暴露与长期自托管前的 5 项 P0 安全基线缺口，全部收口在服务端：登录端点失败限流、生产环境缺失管理员口令拒绝启动、生产错误响应脱敏、全局安全响应头与生产 CORS 收紧、`logs` 表保留清理。不引入新依赖，不做数据库迁移，不改业务功能语义。

**范围（File Scope）：**

- `server/src/routes/auth.ts`
- `server/src/env.ts`
- `server/src/index.ts`
- `server/src/middleware/error.ts`
- `server/src/routes/logs.ts`
- `server/src/services/scheduler.ts`
- `server/src/services/logger.ts`
- 新增的限流/安全配置辅助模块（仅限 `server/src/lib/` 或 `server/src/middleware/` 下的必要文件）
- `server/src/**/*.test.ts`（新增或补充服务端测试）
- `server/scripts/smoke.ts`（如需补充端到端断言）
- 任务单 `tasks/active/TASK-076-p0-security-hardening/TASK.md`

**非范围：**

- 不引入任何第三方依赖（限流必须用内存滑动窗口/计数实现，不得新增 `hono-rate-limiter`、`express-rate-limit` 等）
- 不做数据库 schema 迁移；不改 `shared/`、`src/` 前端代码与 UI 行为
- 不处理 P1/P2 问题：`syncMany` 单飞锁、日志模块命名统一、`updatedAt`、`nextRunAt`、`syncing` 状态、`subscriptions.url` 唯一索引、遗留 auth-store 等
- 不修改 CI 工作流、分支保护、必需检查；不删除或弱化既有测试与 smoke 断言
- 不顺手重构无关代码；不修改 `docs/` 与 `AGENTS.md` 规则条文（新环境变量在代码注释与交付说明中登记即可）

**验收标准：**

- [ ] AC-1（登录限流）：`POST /api/auth/login` 对同一来源 IP 在窗口内连续失败达到阈值（默认 15 分钟 5 次，常量集中定义；允许执行位在范围内微调并记录）后返回 429 且带 `Retry-After`，窗口内即使口令正确也拒绝；成功登录会清零该来源失败计数；窗口过后恢复；不同来源 IP 互不影响；被限流的请求不得再执行 bcrypt 比对或写入登录成功日志。验证：新增服务端自动化测试（可注入时钟或可配置窗口/阈值）覆盖「失败达阈值 → 429」「窗口内正确口令仍 429」「成功登录重置计数」「窗口后恢复」，并跑通；期望：断言全部通过。
- [ ] AC-2（生产默认口令）：`NODE_ENV=production` 且 `ADMIN_PASSWORD` 未设置或为空时，服务启动阶段抛错并拒绝启动（与既有 `JWT_SECRET` fail-fast 语义一致）；非生产环境保持现有默认口令行为不变；`docker-compose.yml` 既有 `:?` 校验行为不被破坏。验证：新增/扩展测试（或子进程启动断言）证明生产缺失口令时启动失败、非生产可启动；期望：断言通过，原 compose 配置无需修改。
- [ ] AC-3（错误脱敏）：生产环境（`NODE_ENV=production`）下 `errorHandler` 返回客户端的 500 响应不包含 `err.message` 原文（统一通用文案），完整错误仍在服务端 `console.error` 输出；非生产可保留详细消息。验证：针对 `errorHandler` 的测试断言生产响应 `message` 为通用文案且不含内部错误文本；期望：断言通过。
- [ ] AC-4（安全响应头与 CORS）：所有响应带 `X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy`、基础 CSP（或等价最小安全头，不得破坏 SPA 静态资源与 API 正常访问）；生产环境未配置 `CORS_ORIGIN` 时响应不再带 `Access-Control-Allow-Origin: *`，配置了 `CORS_ORIGIN` 时仅放行该来源；开发环境既有 Vite 代理流程保持可用。验证：新增测试或 smoke 断言检查响应头与生产/开发 CORS 行为；期望：断言通过，健康检查与页面访问不被破坏。
- [ ] AC-5（日志保留治理）：`logs` 表按天数自动清理（默认 30 天，可由 `LOG_RETENTION_DAYS` 配置；非正数可禁用清理），接入每日定时任务（复用现有 croner 调度）并在启动时执行一次清理；只删除超出保留期的 `logs` 行，不影响其它表与备份保留策略；`DELETE /api/logs` 全量清空语义保持不变。验证：新增测试覆盖过期行被删、保留期内行保留、禁用时不清空；smoke 或测试断言通过；期望：断言通过。
- [ ] AC-6（不越界与门禁）：`git diff origin/main...HEAD --stat` 仅包含上述 File Scope 内文件；无新依赖（`server/package.json` 与 lockfile 未改）；`pnpm build:shared` + `pnpm typecheck:server`、`pnpm lint`、`pnpm format:check`、`pnpm build`、`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）通过；涉及服务端与 API 路径的验证含 `smoke` 结果（若本机无真实库快照按文档说明原因并交由 CI smoke 验证）。验证：逐条执行命令记录输出；期望：全部通过。
- [ ] AC-7（追溯）：所有提交 footer 含 `Refs: TASK-076`。验证：`python scripts/check-traceability.py --base origin/main` 或 `git log origin/main..HEAD --format=%B`；期望：每个提交均含引用。

**额外约束 / 依赖：**

- **Risk: high**：涉及认证（登录限流、口令启动校验）、安全策略（响应头/CORS/错误脱敏）与数据删除（日志清理），按 `docs/operations/agent-constraints.md` §2/§5 必须取得**人类显式批准**后方可实施；主控位发起审批并把批准记录写入本任务单后回复 `START`。无批准不得实施、不得 PASS。
- 审批需说明：影响面（登录响应可能新增 429、生产未配 `ADMIN_PASSWORD` 将无法启动、旧日志超过 30 天会被删除）、备份与回滚方案（回滚为 revert PR；日志清理上线前建议先备份数据库/确认 `backup-*` 可用；不回滚已删除日志，故保留天数默认值需人类确认）。
- 遵循 `AGENTS.md` §10、§13；不新增依赖；不改生成文件。
- 起点：`origin/main`（`4366158`，TASK-075 已收口）；`tasks/active/`、`tasks/review/` 在发令时为空。
- 停止条件：若实现需越出 File Scope、需数据库迁移/新依赖、或 ACL/审批要求变化，停手回报，不静默扩范围。

## 当前交接

Next action: 主控位：核对任务契约，向人类发起高风险审批（认证/安全策略/数据删除）并在批准后回复 START
Blocked by: 人类显式批准（Risk: high，尚未取得）

## 交付与验证

**变更文件：**

- 待实施

**验证证据：**

- 待实施

**偏差与遗留：**

- 无

## 审核与收口

Verdict: 待审核
阻断项: 无
收口: 无

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-21 | 主控位 | ISSUED | 发布 TASK-076 契约：P0 安全基线加固（AC-1～AC-7，Risk: high，待人类审批后 START） |
| 2026-12-21 | 执行位 | CREATED | 从 `origin/main`（`4366158`）建分支 `fix/TASK-076-p0-security-hardening`，创建本任务单（Status: ACTIVE），开 Draft PR #70，待主控位核对与人类审批 |
