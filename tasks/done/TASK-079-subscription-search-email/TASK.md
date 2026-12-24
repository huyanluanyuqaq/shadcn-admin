# TASK-079 — 订阅管理搜索框增加邮箱搜索

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-079
Status: DONE
Owner: executor@box-agent-2026-12-24
Risk: normal
Branch: feat/TASK-079-subscription-search-email
PR: #75
Updated: 2026-12-24

## 任务契约

**目标：**
订阅管理页（/subscriptions）顶部搜索框除现有「订阅名称 / 订阅地址 / 绑定客户名称」外，增加按邮箱模糊搜索；服务端 GET /api/subscriptions?q 的匹配范围扩展为五字段 OR（订阅名称 / 订阅地址 / 订阅邮箱 / 绑定客户名称 / 绑定客户邮箱），前端 placeholder 同步体现。

**邮箱口径（REV-2，2026-12-24）：** 人类澄清变更，REV-1 的「仅 customers.email」口径由 REV-2 取代。

- `GET /api/subscriptions?q` 匹配范围 = 订阅名称（`subscriptions.name`）、订阅地址（`subscriptions.url`）、订阅邮箱（`subscriptions.email`）、绑定客户名称（`customers.name`）、绑定客户邮箱（`customers.email`），**五字段** OR 模糊匹配。
- 理由：业务上邮箱 / 供应商 / 订阅强绑定、两者应一致，同时匹配两处邮箱可兼容历史或绕过表单产生的不一致数据；同一邮箱在多个供应商下的订阅均能被搜到。
- 沿用 SQLite LIKE 默认语义与 300ms 防抖，服务端执行筛选，`q` 与各筛选 / 排序 / 分页仍为 AND。
- `emailBindings.email` 不直接纳入（邮箱绑定表不属于订阅列表查询）。

**范围（File Scope）：**

- `resources.ts`（`searchCols` 增加 `subscriptions.email`；现有 `searchCondition` 的 `exists()` 子查询内把客户匹配扩展为 `or(like(customers.name, ...), like(customers.email, ...))`，保持单一 EXISTS，避免重复子查询；crud.ts 仍在非范围）——实际路径 `server/src/routes/resources.ts`
- `subscriptions-table.tsx`（placeholder 维持「搜索订阅名称、地址、客户名称或邮箱…」，已体现邮箱，无需再改文案）——`src/features/subscriptions/components/subscriptions-table.tsx`
- `subscriptions-table.test.tsx`（placeholder 属性断言维持现值；补充 / 确认 q 防抖用例不改语义）——`src/features/subscriptions/components/subscriptions-table.test.tsx`
- `smoke.ts`（新增「按邮箱关键字搜索订阅」（含同一邮箱注册不同供应商的两条订阅均命中）与「按不存在关键字返回 0 条」两项；文件头覆盖说明改为 TASK-079 对应口径）——`server/scripts/smoke.ts`
  - 注（执行位记录，主控位已在 START 报文确认）：REV-1 曾要求增负向项「未绑定客户的订阅（其 `subscriptions.email` 含该邮箱片段）不被客户邮箱关键字命中」，REV-2 的 AC-2 已撤回该负向断言；本单按 REV-2 口径不再纳入该项。
- `api-contract.md`（q 的匹配字段更新为「订阅名称、订阅地址、订阅邮箱、绑定客户的名称、绑定客户的邮箱（五者 OR 模糊匹配）」）——`docs/technical/api-contract.md`
- `tasks/active/TASK-079-subscription-search-email/TASK.md`（执行位建单与状态迁移）

**非范围：**

crud.ts、server/src/db/**（无 schema / 迁移）、shared/**、api.ts（SubscriptionListParams 已有 q）、src/components/data-table/**、emailBindings.email（邮箱绑定表不属于订阅列表查询）、前端全量拉取本地过滤、其他资源搜索字段、CI 与受保护规则。

**验收标准：**

- [x] AC-1：冒烟新增项「按邮箱关键字搜索订阅」通过——目标订阅的 name / url 与绑定客户 name 均不含该邮箱片段，命中来自 subscriptions.email 或 customers.email；验证：SMOKE_BASE_URL=... pnpm --filter server smoke；期望 200 且 items 含目标订阅 id；并断言同一邮箱注册不同供应商的两条订阅均出现在结果中（对应「邮箱可注册多个供应商」的强绑定语义）。
- [x] AC-2：冒烟新增项「按不存在的关键字搜索订阅返回 0 条」通过（total === 0，防 OR 条件恒真）；且 q 与 customerId / poolId / syncStatus / enabled、排序、分页叠加为 AND，既有冒烟项无回归（失败集与基线逐字相同）。撤回 REV-1 的「未绑定客户不因客户邮箱命中」负向断言。
- [x] AC-3：subscriptions-table.test.tsx 断言通过——搜索框 input[placeholder] 属性值为「搜索订阅名称、地址、客户名称或邮箱…」；输入邮箱关键字经防抖后 useSubscriptionsQuery 收到 q；既有用例不删不改语义。
- [x] AC-4：pnpm exec vitest run --browser.headless src/features/subscriptions/components/subscriptions-table.test.tsx 通过；pnpm exec eslint / pnpm exec prettier --check / pnpm exec tsc -b / pnpm --filter server typecheck 通过。
- [x] AC-5：PR 最新 head 的 install-lint-build、audit、traceability 全绿，每个提交含 Refs: TASK-079；git status --short 仅含 File Scope 内文件与任务档案自身。
- [x] AC-6：验证只允许用快照库（VACUUM INTO 到 E:/AiData/），禁止向 server/data/app.db 写测试行；冒烟服务端保持调度器启用（不设 ENABLE_SCHEDULER=false）。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13。
- 起点：`origin/main`（0b608c5）。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务单与状态目录后，以 rebase-merge 合并 PR #75（执行位不合并）
Blocked by: 无

## 交付与验证

**变更文件：**

- `server/src/routes/resources.ts`（`/subscriptions`：`searchCols` 增加 `subscriptions.email`；`searchCondition` 的单一 `exists()` 内客户匹配扩为 `or(like(customers.name), like(customers.email))`）
- `src/features/subscriptions/components/subscriptions-table.tsx`（`searchPlaceholder` 改为「搜索订阅名称、地址、客户名称或邮箱…」）
- `src/features/subscriptions/components/subscriptions-table.test.tsx`（placeholder 属性断言更新；新增「输入邮箱关键字防抖后进入 q 参数」用例；既有用例未删）
- `server/scripts/smoke.ts`（文件头覆盖说明补 TASK-079；新增 12 项检查：2 项前置、1 项邮箱关键字命中（同邮箱跨供应商 A/B + 仅客户邮箱含关键字 C 共 3 条）、1 项不存在邮箱关键字 total=0、4 项 q 与 customerId / poolId / enabled+syncStatus / 排序+分页叠加为 AND、4 项清理；无撤回后的负向项）
- `docs/technical/api-contract.md`（订阅 `q` 匹配字段改为五字段 OR：订阅名称、订阅地址、订阅邮箱、绑定客户的名称、绑定客户的邮箱）
- `tasks/review/TASK-079-subscription-search-email/TASK.md`（本任务单；由 `tasks/active/` 移入）

**验证证据：**

- AC-1 / AC-2（冒烟，快照库）：快照源 = `DATABASE_URL=<scratch>/base.db pnpm db:migrate` 后 `VACUUM INTO`；分支服务端 `DATABASE_URL=<scratch>/smoke-branch.db PORT=3001 RESTORE_AUTO_EXIT=false TELEGRAM_API_BASE=http://127.0.0.1:3998 FEISHU_API_BASE=http://127.0.0.1:4000 node --import tsx src/index.ts`（**未设 ENABLE_SCHEDULER=false**，启动日志 `[scheduler] 已注册 0 个订阅同步任务`）；`SMOKE_BASE_URL=http://localhost:3001 SMOKE_DB_DIR=<scratch> pnpm --filter server smoke` → **205 通过 / 0 失败**；其中新增项全 ✓：`按邮箱关键字搜索订阅（订阅邮箱 / 绑定客户邮箱五字段 OR，同邮箱跨供应商均命中）`（items 含 A/B/C，total=3）、`按不存在的邮箱关键字搜索订阅返回 0 条`（total=0）、`邮箱关键字 + customerId / poolId / enabled 与 syncStatus / 排序分页 叠加为 AND` 4 项、2 项前置、4 项清理。
- AC-2（基线对照）：同源全新快照 + 同启动参数，`origin/main`（暂存并恢复 `server/scripts/smoke.ts` + `server/src/routes/resources.ts` 后）→ **193 通过 / 0 失败**；`comm -23 <(基线 ✓ 清单) <(分支 ✓ 清单)` 为空（无基线独有项，即失败集与既有项逐字相同）；分支新增 12 项均为 TASK-079 项。
- AC-3 / AC-4：`pnpm exec vitest run --browser.headless src/features/subscriptions/components/subscriptions-table.test.tsx` → `Test Files 1 passed (1) / Tests 11 passed (11)`；`pnpm lint`（eslint .）→ 退出码 0；`pnpm format:check` → `All matched files use Prettier code style!`；`pnpm exec tsc -b` → 退出码 0；`pnpm --filter server typecheck` → 退出码 0。
- AC-6：未触碰 `server/data/app.db`（本机不存在）；快照与临时目录均在工作区 scratch `.box-agent/t079-smoke/`（gitignored）下。
- 其他本地门禁：`git diff --check` → 无输出；`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`；`python scripts/check-traceability.py --base origin/main` → PASS。
- CI：PR #75 交付 head `3da9fdc` 的 `install-lint-build` / `audit` / `traceability` / `smoke` 全部通过（run [51600587084](https://github.com/huyanluanyuqaq/shadcn-admin/actions/runs/51600587084)；上一交付 head `339d51e` 的 run 51599790355 亦全绿）；`python scripts/check-traceability.py --base origin/main` → PASS（交付时 6 个提交均含 `Refs: TASK-079`）；本记录提交只改任务单。

**偏差与遗留：**

- AC-6 的 `E:/AiData/` 在本机不可用（`wmic logicaldisk` 仅 C: / D:），快照库改放工作区 scratch `.box-agent/t079-smoke/`（VACUUM INTO 自 `base.db`），仍为隔离快照、未触碰任何真实库；冒烟服务端保持调度器启用。
- `subscriptions-table.tsx` 按 REV-2 已体现邮箱，无需再改文案（与契约注一致）；placeholder 测试断言由旧三字段文案改为四字段文案（AC-3 要求的属性值）。
- REV-1 的「未绑定客户不被客户邮箱命中」负向断言按 REV-2 AC-2 撤回，不纳入。

## 审核与收口

Verdict: PASS（主控位 2026-12-24 审核通过；AC-1～AC-6 逐条核验通过，无阻断项；N-1 / N-2 为非阻断项）
阻断项: 无
收口: 本记录提交仅改任务单与状态目录（`Status`→`DONE`、`tasks/review/`→`tasks/done/`、写入判决与验收结果、N-2 补正），不含任何代码或测试改动；待主控位核对后以 rebase-merge 合并 PR #75（执行位不合并）

**验收结果：**

- AC-1：`resources.ts` 的 `searchCols` 增加 `subscriptions.email`，`searchCondition` 保持单一 EXISTS 子查询并将客户匹配扩为 `or(like(customers.name), like(customers.email))`，与 `crud.ts` 的 OR 组构成五字段 OR；冒烟新增项全 ✓（同邮箱跨两供应商 A/B + 仅客户邮箱含关键字的 C 共 3 条全部命中、total=3；前置断言确认 name/url/客户名均不含关键字）。
- AC-2：不存在关键字 total=0；q 与 customerId / poolId / enabled+syncStatus / 排序分页 4 项 AND 叠加均 ✓；基线 193/0 vs 分支 205/0，分支新增 12 项全为 TASK-079 项，无回归；REV-1 负向断言按 REV-2 撤回，未纳入。
- AC-3：placeholder 属性值为「搜索订阅名称、地址、客户名称或邮箱…」，新增邮箱关键字防抖进入 q 用例，既有用例未删。
- AC-4：PR #75 最新 head `3da9fdc` 的 install-lint-build（含 `pnpm test` 全量浏览器测试）、audit、traceability、smoke 四项全 green（run 51600587084）；主控位本地复核 prettier --check、eslint、tsc -b、server typecheck 全退出码 0。
- AC-5：7 个提交 footer 均含 `Refs: TASK-079`；`git diff --stat origin/main..HEAD` 仅 5 个 File Scope 文件 + 任务单；`git status --short` 干净；`check-traceability.py --base origin/main` PASS；`audit-project.py` PASS=9 FAIL=0。
- AC-6：冒烟使用隔离快照（本机无 E: 盘，改 `.box-agent/t079-smoke/` 已登记偏差），未触碰真实库，调度器保持启用。

**非阻断（主控位）：**

- N-1：主控位本机复跑单文件浏览器测试出现 No QueryClient set 全 11 例失败，系本机 Vite 预构建缓存清理被沙箱拦截导致 `vi.mock('../api')` 未命中（全量 `pnpm test` 同样被缓存删除守卫阻断），与本次 diff 无关；同 head 的 CI install-lint-build 已 `pnpm test` 全绿，接受为环境差异。
- N-2（已在本记录提交补正）：File Scope 中 `smoke.ts` 的「待主控位确认」注已由主控位在 START 报文确认；CI 记录已从上一交付 head `339d51e`（run 51599790355）改为最终 head `3da9fdc`（run 51600587084）。

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-24 | 主控位 | ISSUED | 发出 TASK-079 契约（订阅管理搜索框增加邮箱搜索） |
| 2026-12-24 | 执行位 | CREATED | 从 `origin/main`（0b608c5）新建分支 `feat/TASK-079-subscription-search-email`，创建本任务单（Status: ACTIVE）；Draft PR #75 已创建 |
| 2026-12-24 | 执行位 | WAITING | 建单回执发出后等待主控位 START；未收到 START 前不实施 |
| 2026-12-24 | 主控位 | REV-1 | 人类澄清邮箱口径为绑定客户邮箱 `customers.email`（`subscriptions.email` 口径作废）；修订目标 / File Scope / 非范围 / AC-1（并关联 AC-2、AC-3 措辞）；AC-1–AC-3 保持未勾 |
| 2026-12-24 | 执行位 | REVISED | 已将 REV-1 写入任务单并同步 PR #75 描述；等待主控位核对后 START，未实施 |
| 2026-12-24 | 主控位 | REV-2 | 邮箱口径改为五字段 OR（subscriptions.email + customers.email 同时纳入）；searchCols 增加 subscriptions.email；客户匹配扩为 name/email 的 OR；撤回 REV-1 未绑定客户负向断言；AC-1 / AC-2 更新，AC-3–AC-6 不变 |
| 2026-12-24 | 执行位 | REVISED | 已将 REV-2 写入任务单并同步 PR #75 描述；就 smoke.ts 负向项与 api-contract.md 文案的投影口径向主控位提出确认；等待 START，未实施 |
| 2026-12-24 | 主控位 | START | 契约自此刻冻结；要求按 TASK.md 最新内容实施、完成后按 §4.3 转 REVIEW 并发交付回执（自检结果） |
| 2026-12-24 | 执行位 | IMPLEMENTED | 按 REV-2 五字段 OR 口径实现：`resources.ts` searchCols + EXISTS 内 name/email 的 OR；placeholder 与测试断言；smoke 新增 12 项；api-contract 更新；本地门禁与快照冒烟（205/0，基线 193/0 无回归）均通过 |
| 2026-12-24 | 执行位 | DELIVERED | 任务目录转 `tasks/review/`（Status: REVIEW），推送 PR #75 并发 [交付] 回执 |
| 2026-12-24 | 主控位 | PASS | 审核通过（AC-1–AC-6 逐条核验通过；四项检查全绿；无阻断项；N-1 环境差异、N-2 CI 记录补正为非阻断） |
| 2026-12-24 | 执行位 | DONE | 记录提交：写入 PASS 判决与验收结果、N-2 补正、`Status`→`DONE`、移入 `tasks/done/`；仅改任务单与状态目录；待主控位核对后 rebase-merge 合并 PR #75 |

**未发生事件（不得虚构）：** 主控位 rebase-merge 合并尚未发生（执行位不合并）。