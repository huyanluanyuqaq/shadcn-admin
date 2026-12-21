# TASK-076 — P0 安全基线加固（登录限流 / 生产默认口令 / 错误脱敏 / 安全响应头 / 日志保留）

> 本文件是任务唯一事实来源。流程见 [`../../../docs/agent-collaboration.md`](../../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-076
Status: DONE
Owner: executor@session-01a29692
Risk: high
Branch: fix/TASK-076-p0-security-hardening
PR: #71（Ready for review）
Updated: 2026-12-21

## 任务契约

**目标：**
补齐公网暴露与长期自托管前的 5 项 P0 安全基线缺口（服务端），不引入新依赖、不做数据库迁移。

**范围（File Scope）：**

- `server/src/routes/auth.ts`
- `server/src/env.ts`
- `server/src/index.ts`
- `server/src/middleware/error.ts`
- `server/src/routes/logs.ts`
- `server/src/services/scheduler.ts`
- `server/src/services/logger.ts`
- `server/src/lib/**` 或 `server/src/middleware/**` 下为限流/安全配置新增的必要模块
- `server/src/**/*.test.ts`
- `server/scripts/smoke.ts`（如需）
- `tasks/**/TASK.md`

**非范围：**

- 不新增任何第三方依赖；不做数据库迁移
- 不改 `shared/`、`src/`、前端 UI
- 不处理 P1/P2：`syncMany` 单飞锁、日志模块命名、`updatedAt`、`nextRunAt`、`syncing`、`subscriptions.url` 唯一索引、遗留 auth-store
- 不改 CI/分支保护
- 不删除或弱化既有测试
- 不改 `docs/` 与 `AGENTS.md` 规则条文

**验收标准：**

- [x] AC-1：`POST /api/auth/login` 对同一来源 IP 窗口内连续失败达阈值（默认 15 分钟 5 次，集中定义）返回 429 + `Retry-After`；窗口内正确口令也拒绝；成功登录重置计数；窗口后恢复；不同 IP 互不影响；被限流请求不执行 bcrypt、不写登录成功日志。验证：服务端自动化测试（可注入时钟或可配置窗口/阈值）覆盖四类场景。期望：上述行为逐项断言通过。
- [x] AC-2：`NODE_ENV=production` 且 `ADMIN_PASSWORD` 缺失/为空时启动抛错拒绝启动（与 `JWT_SECRET` fail-fast 一致）；非生产保持默认口令；不改 `docker-compose.yml` 既有 `:?` 校验。验证：测试或子进程启动断言。期望：生产缺省时启动失败且错误指明变量，非生产可正常启动。
- [x] AC-3：生产环境 `errorHandler` 返回通用 500 文案，不含 `err.message`；完整错误仍 `console.error`；非生产可保留详细消息。验证：针对 `errorHandler` 的测试断言。期望：生产响应体无原始错误信息，日志保留完整错误。
- [x] AC-4：所有响应带 `X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy`、基础 CSP；生产未配置 `CORS_ORIGIN` 时不带 `Access-Control-Allow-Origin: *`，配置后仅放行该来源；开发 Vite 代理可用。验证：测试/smoke 断言，健康检查与页面访问不破坏。期望：响应头存在，CORS 行为符合，健康检查与页面访问正常。
- [x] AC-5：`logs` 表按天数自动清理（默认 30 天，可由 `LOG_RETENTION_DAYS` 配置，非正数禁用），接入每日 cron 并在启动时执行一次；仅删 `logs` 过期行，不影响其它表与备份保留；`DELETE /api/logs` 语义不变。验证：测试覆盖过期删除、保留期内保留、禁用不清空。期望：三种场景断言通过。
- [x] AC-6：`git diff origin/main...HEAD --stat` 仅含 File Scope；`server/package.json` 与 lockfile 未改；`pnpm build:shared && pnpm typecheck:server`、`pnpm lint`、`pnpm format:check`、`pnpm build`、`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）通过；涉及服务端/API 路径确认 smoke 结果（本机无法跑需说明原因并交 CI）。
- [x] AC-7：每个提交 footer 含 `Refs: TASK-076`；`python scripts/check-traceability.py --base origin/main` 通过。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13 与 [`../../../docs/operations/agent-constraints.md`](../../../docs/operations/agent-constraints.md)。
- Risk: high（认证/安全策略/日志数据删除）。按 `agent-constraints.md` §2/§5，须先取得人类显式批准；主控位发起审批并将批准记录写入本任务单后才可回复 `START`；无批准不得实施、不得 PASS。
- 审批需说明影响、备份与回滚：回滚为 revert PR；日志清理上线前需备份数据库并确认保留天数默认值。
- 起点：`origin/main` @ `4366158`（TASK-075 已收口；`tasks/active/`、`tasks/review/` 均空）。
- 停止条件：需越出 File Scope、需数据库迁移/新依赖、或审批要求变化时停手提问，不静默扩范围。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务记录、必需检查仍绿后，以 rebase-merge 合并 PR #71
Blocked by: 无

## 审批记录

状态: 已批准（人类，2026-12-21）
批准原文: 「批准，START」
批准范围: AC-1 登录失败限流 / AC-2 生产缺 ADMIN_PASSWORD 拒绝启动 / AC-3 生产错误脱敏 / AC-4 安全响应头与生产 CORS 收紧 / AC-5 logs 表默认 30 天保留清理
备份要求: 日志清理上线前备份 SQLite 数据库，确认 LOG_RETENTION_DAYS 默认 30 天
回滚方案: revert PR #71

- 影响：登录限流策略、生产启动校验、错误响应内容、全局响应头/CORS、日志数据定时删除
- 备份：日志清理上线前备份 SQLite 数据库，并确认 `LOG_RETENTION_DAYS` 默认值（30 天）
- 回滚：revert PR #71

## 交付与验证

**变更文件：**

- `server/src/lib/login-rate-limit.ts`、`server/src/lib/login-attempt.ts`（新增）＋对应测试
- `server/src/routes/auth.ts`（登录接入按 IP 限流，429 + Retry-After）
- `server/src/lib/startup-config.ts`（新增）＋测试、`server/src/env.ts`（生产口令 fail-fast、日志保留天数）
- `server/src/middleware/error.ts`（生产错误脱敏）＋测试
- `server/src/lib/security.ts`（新增）＋测试、`server/src/index.ts`（安全响应头、CORS、启动清理接线）
- `server/src/lib/log-retention.ts`（新增）＋测试、`server/src/services/logger.ts`、`server/src/services/scheduler.ts`
- `server/scripts/smoke.ts`（新增第 20 段：安全头 / 开发态 CORS / 登录限流）
- 任务单目录 `tasks/active/` → `tasks/review/`

**验证证据：**

- `pnpm test` → 33 个测试文件 / 383 个用例全部通过（新增 6 个文件 32 个用例）
- `pnpm build:shared && pnpm typecheck:server` → 通过
- `pnpm lint` / `pnpm format:check` / `pnpm knip` → 通过
- `pnpm build` → 通过
- `python shared/scripts/audit-project.py` → PASS=9 FAIL=0 WARN=0 SKIP=0
- `python scripts/check-traceability.py --base origin/main` → PASS
- `pnpm smoke`（隔离库、最终 head 内容）→ 193 通过 / 0 失败，含第 20 段安全基线 4 项
- AC-2 子进程断言：`NODE_ENV=production ADMIN_PASSWORD=` 启动 → exit 1，错误含「环境变量 ADMIN_PASSWORD 缺失或为空，生产环境拒绝使用默认口令」
- AC-4 生产实测：未配置 `CORS_ORIGIN` 时带 `Origin` 请求无 ACAO；`CORS_ORIGIN=https://admin.example.com` 仅回显该来源；`GET /` → 200 HTML 且带安全头
- AC-5 真实库实测：启动清理删除 31 天前日志、保留 1 天前日志、`settings` 探针行未受影响；`LOG_RETENTION_DAYS=0` 启动后旧行保留；调度器日志含「已注册每日日志清理任务（0 5 * * *）」
- `git diff origin/main...HEAD --stat` → 仅 File Scope 内文件与任务单；`server/package.json` 与 lockfile 未改

**偏差与遗留：**

- AC-1 阈值口径已由主控位在 PASS 中确认：「第 5 次失败达阈值即 429」符合 AC-1，无需口径变更。
- 本机验证使用受管 Node v24（CI 为 Node 22）；构建、测试与 smoke 已在本地通过，最终以 CI 结果为准。
- `DELETE /api/logs` 未改动，语义保持不变。

## 审核与收口

Verdict: PASS（主控位 2026-12-21 审核通过；AC-1～AC-7 逐条核验通过，无阻断项；N-1/N-2/N-3 为非阻断后续建议）
阻断项: 无
收口: 本记录提交仅改任务记录（`Status`→`DONE`、移入 `tasks/done/`、写入判决与验收结果），待主控位核对 diff 与必需检查后以 rebase-merge 合并 PR #71；执行位不合并

**验收结果：** PR #71 head `dfbdf78` 的 `install-lint-build` / `audit` / `traceability` / `smoke` 全绿；主控位独立复跑 audit（PASS=9 FAIL=0）与 traceability（PASS，12 个提交）。

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-21 | 主控位 | ISSUED | 发出任务契约：补齐 5 项 P0 安全基线缺口（登录限流 / 生产默认口令 / 错误脱敏 / 安全响应头 / 日志保留），不引入新依赖、不做数据库迁移 |
| 2026-12-21 | 执行位 | CREATED | 核对起点 `origin/main`（`4366158`）与 active/review 均空；建分支 `fix/TASK-076-p0-security-hardening`，创建本任务单（Status: ACTIVE、Risk: high），推送并开 Draft PR #71，待主控位核对与人类批准 |
| 2026-12-21 | 人类 | APPROVED | 批准原文「批准，START」：批准范围 AC-1～AC-5；备份要求（上线前备份 SQLite 并确认 30 天默认值）与回滚（revert PR #71）已记录 |
| 2026-12-21 | 主控位 | START | 回复 START：契约冻结，执行位按 AC-1～AC-7 实施 |
| 2026-12-21 | 执行位 | IMPLEMENTED | 6 个提交实现 AC-1～AC-5：登录限流 / 生产口令 fail-fast / 错误脱敏 / 安全头与 CORS / 日志保留；新增 6 组单测与 smoke 第 20 段 |
| 2026-12-21 | 执行位 | DELIVERED | 任务目录转 `tasks/review/`（Status: REVIEW），推送 PR #71 并发 [交付] 回执 |
| 2026-12-21 | 主控位 | PASS | 审核通过：AC-1～AC-7 逐条核验通过，无阻断项；N-1（限流 Map 清理）、N-2（反代后共享限流桶）列为非阻断后续建议；指示执行位做记录提交 |
| 2026-12-21 | 执行位 | DONE | 记录提交：写入判决、`Status`→`DONE`、移入 `tasks/done/`；待主控位核对后 rebase-merge 合并 PR #71 |
