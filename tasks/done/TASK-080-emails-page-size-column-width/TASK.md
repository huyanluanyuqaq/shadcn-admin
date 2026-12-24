# TASK-080 — 邮箱管理页默认每页 100 行并调整「绑定订阅」列宽

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-080
Status: DONE
Owner: executor@box-agent-2026-12-24
Risk: normal
Branch: feat/TASK-080-emails-page-size-column-width
PR: #76
Updated: 2026-12-24

## 任务契约

**目标：**
邮箱管理页（`/emails`）的默认每页行数由 10 改为 100，与客户 / 订阅列表 TASK-048 的默认值保持一致；「绑定订阅」列宽由 `w-44`（11rem）调整为 `w-64`（16rem / 256px），使订阅名或回退 URL 展示更充分，长文本保持单行省略，不挤压相邻列。

**范围（File Scope）：**

- `src/features/emails/components/emails-table.tsx` — `useTableUrlState` 的 `pagination.defaultPageSize: 10 → 100`（现 L98）
- `src/routes/_authenticated/emails/index.tsx` — search schema 的 `pageSize` 非法值回落 `.catch(10) → .catch(100)`（现 L7）
- `src/features/emails/components/emails-columns.tsx` — 「绑定订阅」列 `meta.className: 'w-44' → 'w-64'`（现 L110）
- `src/features/emails/components/emails-table.test.tsx`（新增，浏览器模式测试：默认每页 100 行、分页条展示 100 且候选含 100、绑定订阅列宽 `w-64`）
- `tasks/active/TASK-080-emails-page-size-column-width/TASK.md` — 任务单（交付时移入 `tasks/review/`）

**非范围：**

- 不改 `src/components/data-table/pagination.tsx`（候选已含 100，L55）与 `src/hooks/use-table-url-state.ts`
- 不改 customers / subscriptions / logs / notifications / plans 的默认每页行数
- 不改 shared / server / API 契约（`shared/src/schema/common.ts:12` 上限 200，100 合法）与数据库，不改 `docs/**`
- 不改邮箱管理页其它列宽、列顺序、列内容、筛选器与文案；不改骨架屏行数策略
- 不引入新依赖、不做共享列宽抽象、不做用户偏好持久化；不手改 `src/components/ui/` 与 `src/routeTree.gen.ts`

**验收标准：**

- [x] AC-1：无 `pageSize` 参数进入 `/emails` 时，分页状态 `pageSize=100`，`useEmailBindingsQuery` 首个请求参数含 `{ page: 1, pageSize: 100 }`。验证：新增 `emails-table.test.tsx` 断言 `expect(useEmailBindingsQuery).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: 100 }))`；期望：通过。
- [x] AC-2：分页条「每页行数」初始显示 `100`，下拉候选中含 `100`。验证：同测试断言 `[data-slot="select-trigger"]` 文本为 `100`，点击后 `[data-slot="select-item"]` 含 `100`；期望：通过。
- [x] AC-3：路由 search schema 的 `pageSize` 兜底与默认值一致：`src/routes/_authenticated/emails/index.tsx` 中为 `pageSize: z.number().optional().catch(100)`；显式 `?pageSize=10` 的读取行为不变。验证：`git diff` 该文件仅此一处改动 + `grep -n "pageSize"` 显示 `.catch(100)`；期望：一致。
- [x] AC-4：「绑定订阅」列 `meta.className` 为 `w-64`（不再为 `w-44`），列其余定义与单元格 `truncate` 不变，其它列 `meta` 不变。验证：`emails-columns.tsx` diff + 测试断言 `getEmailBindingColumns(...)` 中 `id === 'subscriptionId'` 的列 `meta.className === 'w-64'`；期望：通过。
- [x] AC-5：本地门禁全通过：`pnpm exec vitest run --browser.headless src/features/emails/components/emails-table.test.tsx`、`pnpm lint`、`pnpm format:check`、`pnpm exec tsc -b`、`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、`python scripts/check-traceability.py --base origin/main`（PASS）。期望：全部通过。
- [x] AC-6：PR 最新 head 的 CI 四项作业（`install-lint-build` / `audit` / `traceability` / `smoke`）全绿；每个提交 footer 含 `Refs: TASK-080`；`git status --short` 仅含 File Scope 文件与任务档案；既有测试未删除、未弱化。期望：满足。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；包管理器固定 pnpm；测试用 Vitest 浏览器模式，mock 数据 hooks，不连后端、不写任何数据库。
- 新增表格测试参考 `customers-table.test.tsx` 的 TASK-048 断言范式：mock `../queries`（`useEmailBindingsQuery` / `useSubscriptionOptionsQuery` / `useCustomerOptionsQuery` / `useBulkDeleteEmailBindings`）与 `@/features/subscriptions/api`（`usePoolOptions`），外包 `EmailsProvider`。
- 起点：`origin/main`（`72bb1684`）；建议分支 `feat/TASK-080-emails-page-size-column-width`，任务目录 `tasks/active/TASK-080-emails-page-size-column-width/`。
- 「合适大小」以本契约 `w-64` 为准；如需偏离先停手回报等主控位 `[REV-n]`，不得自行改其它宽度或列内容。
- 建单后停手等 `START`；事件记录不得预写未发生事件。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务单与状态目录后，以 rebase-merge 合并 PR #76（执行位不合并）
Blocked by: 无

## 交付与验证

**变更文件：**

- `src/features/emails/components/emails-table.tsx`（`useTableUrlState` 的 `pagination.defaultPageSize: 10 → 100`）
- `src/routes/_authenticated/emails/index.tsx`（search schema 的 `pageSize` `.catch(10) → .catch(100)`）
- `src/features/emails/components/emails-columns.tsx`（「绑定订阅」列 `meta.className: 'w-44' → 'w-64'`）
- `src/features/emails/components/emails-table.test.tsx`（新增，3 个用例：默认 100 行进入请求参数 / 分页条展示 100 且候选含 100 / 列宽 `w-64`）
- `tasks/review/TASK-080-emails-page-size-column-width/TASK.md`（任务单由 `tasks/active/` 移入，Status: REVIEW）

**验证证据：**

- `git diff origin/main...HEAD --stat` → 3 个 File Scope 文件各 1 行改动 + 新增测试文件（整个分支共 5 个文件：代码/测试 4 个 + 任务单 1 个）
- AC-1：`emails-table.test.tsx` 「初始分页为 100 行，并进入列表请求参数」 ✓（`useEmailBindingsQuery` 收到 `objectContaining({ page: 1, pageSize: 100 })`）
- AC-2：同测试「分页组件展示 100，且下拉提供 100 选项」 ✓（`select-trigger` 文本 `100`，展开后 `select-item` 含 `100`）
- AC-3：`git diff` 对 `src/routes/_authenticated/emails/index.tsx` 仅 `pageSize` 一行 `.catch(10)` → `.catch(100)`；`grep -n "pageSize"` → 该行为 `.catch(100)`；显式 `?pageSize=10` 由 `useTableUrlState` 按数值直接读取，行为不变
- AC-4：`emails-columns.tsx` 仅 `meta: { className: 'w-44' }` → `'w-64'` 一行；测试「列宽为 w-64（不再为 w-44）」 ✓；单元格 `truncate` 与其它列 `meta` 未动
- AC-5：`pnpm exec vitest run --browser.headless src/features/emails/components/emails-table.test.tsx` → 1 文件 / 3 用例通过；`pnpm lint` → 退出码 0；`pnpm format:check` → 通过；`pnpm exec tsc -b` → 退出码 0；`python shared/scripts/audit-project.py` → PASS=9 FAIL=0 WARN=0 SKIP=0；`python scripts/check-traceability.py --base origin/main` → PASS
- AC-6：PR #76 交付 head `06a64b8` 的 `install-lint-build` / `audit` / `traceability` / `smoke` 四项全 `success`（run [51619623706](https://github.com/huyanluanyuqaq/shadcn-admin/actions/runs/51619623706)）；交付时 4 个提交 footer 均含 `Refs: TASK-080`（后续记录提交亦含）；`git diff --name-only origin/main...HEAD` 仅 4 个 File Scope 文件 + 任务单；既有测试未删、未弱化（仅新增文件）

**偏差与遗留：**

- 无

## 审核与收口

Verdict: PASS（主控位 2026-12-25 审核通过；AC-1～AC-6 逐条核验通过，无阻断项）
阻断项: 无
收口: PR #76；任务单改为 `DONE` 并移入 `tasks/done/`（记录提交只改任务单与状态目录，不含代码或测试改动）；待主控位核对后以 rebase-merge 合并 PR #76（执行位不合并）

**验收结果：**

- AC-1：`emails-table.tsx` 的 `useTableUrlState` 的 `pagination.defaultPageSize: 10 → 100`；`emails-table.test.tsx`「初始分页为 100 行，并进入列表请求参数」通过（`useEmailBindingsQuery` 收到 `objectContaining({ page: 1, pageSize: 100 })`）。
- AC-2：同测试「分页组件展示 100，且下拉提供 100 选项」通过（`[data-slot="select-trigger"]` 文本 `100`，展开后 `[data-slot="select-item"]` 含 `100`）。
- AC-3：`src/routes/_authenticated/emails/index.tsx` 仅 `pageSize` 一行 `.catch(10)` → `.catch(100)`；`grep -n "pageSize"` → 第 7 行 `.catch(100)`；显式 `?pageSize=10` 读取行为未动。
- AC-4：`emails-columns.tsx` 仅「绑定订阅」列 `meta.className` `'w-44'` → `'w-64'` 一行；测试「列宽为 w-64（不再为 w-44）」通过；单元格 `truncate` 与其它列 `meta` 未动。
- AC-5：本地门禁全通过——单文件浏览器测试 1 文件 / 3 用例通过；`pnpm lint`、`pnpm format:check`、`pnpm exec tsc -b` 通过；`audit-project.py` PASS=9 FAIL=0 WARN=0 SKIP=0；`check-traceability.py --base origin/main` PASS。
- AC-6：PR #76 head `a24f94c` 的 `install-lint-build` / `audit` / `traceability` / `smoke` 全 `success`（run 51626042989）；6 个提交 footer 均含 `Refs: TASK-080`；`git diff --name-only origin/main...HEAD` 仅 4 个 File Scope 文件 + 任务单；既有测试未删、未弱化（仅新增文件）。

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-24 | 主控位 | ISSUED | 发出 TASK-080 契约（邮箱管理页默认每页 100 行并调整「绑定订阅」列宽） |
| 2026-12-24 | 执行位 | CREATED | 从 `origin/main`（72bb168）新建分支 `feat/TASK-080-emails-page-size-column-width`，创建本任务单（Status: ACTIVE）；Draft PR #76 已创建 |
| 2026-12-24 | 执行位 | WAITING | 建单回执发出后等待主控位 START；未收到 START 前不实施 |
| 2026-12-24 | 主控位 | START | 契约冻结；要求按 TASK.md 实施、完成后转 `tasks/review/`（Status: REVIEW）并等 CI 全绿后发 [交付] 回执 |
| 2026-12-24 | 执行位 | IMPLEMENTED | 4 处改动落地：`defaultPageSize` 10 → 100、`pageSize` `.catch(10)` → `.catch(100)`、列宽 `w-44` → `w-64`、新增 `emails-table.test.tsx`（3 用例）；AC-1–AC-5 自检通过 |
| 2026-12-24 | 执行位 | DELIVERED | 任务目录移入 `tasks/review/`（Status: REVIEW），推送 PR #76，发 [交付] 回执（自检结果）；等主控位审核 |
| 2026-12-24 | 执行位 | CI | 记录 PR #76 head `06a64b8` 的 CI 结果：四项检查全绿（run 51619623706），AC-6 勾选 |
| 2026-12-25 | 主控位 | PASS | 审核通过（AC-1–AC-6 逐条核验通过；四项检查全绿；无阻断项）；指令执行位在同一 PR 内做记录提交 |
| 2026-12-25 | 执行位 | DONE | 记录提交：写入 PASS 判决与验收结果、`Status`→`DONE`、移入 `tasks/done/`；仅改任务单与状态目录；待主控位核对后 rebase-merge 合并 PR #76 |

**未发生事件（不得虚构）：** 主控位 rebase-merge 合并尚未发生（执行位不合并）。