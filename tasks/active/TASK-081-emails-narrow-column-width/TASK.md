# TASK-081 — 邮箱管理页收窄「绑定订阅」与「订阅链接」列宽

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-081
Status: ACTIVE
Owner: executor@box-agent-2026-12-25
Risk: normal
Branch: feat/TASK-081-emails-narrow-column-width
PR: #77
Updated: 2026-12-25

## 任务契约

**目标：**
邮箱管理页（`/emails`）保留「绑定订阅」与「订阅链接」两列独立显示（不删列、不合并），将两列收窄到合适宽度：绑定订阅列 `w-64`（256px）→ `w-40`（160px）并改用 `LongText` 包裹（截断时可查看完整订阅名）；订阅链接列由 `max-w-56`（224px）→ `max-w-40`（160px），并采用 `font-mono text-xs`（与订阅管理页 URL 写法一致）；两列合计 480px → 320px。

**范围（File Scope）：**

- `src/features/emails/components/emails-columns.tsx` — 「绑定订阅」列 `meta.className: 'w-64' → 'w-40'`、单元格改用 `LongText`（保留「未绑定」/ 名称优先回退 URL 口径）；「订阅链接」列 `LongText className: 'max-w-56' → 'max-w-40 font-mono text-xs'`
- `src/features/emails/components/emails-table.test.tsx` — 更新列宽断言 `w-64 → w-40` 及用例名；补充订阅链接列 `max-w-40` + `font-mono text-xs` 断言；既有 3 用例其余断言不删除、不弱化
- `tasks/active/TASK-081-emails-narrow-column-width/TASK.md` — 任务单（交付时移入 `tasks/review/`）

**非范围：**

- 不删除、不合并「绑定订阅」与「订阅链接」两列，不改列顺序、表头文案、取值口径（名称优先、空名回退 URL、未绑定「未绑定」/「-」）
- 不改其它列宽（邮箱、供应商、所属客户、状态、备注）与筛选器、排序、编辑弹窗、查询逻辑
- 不改 TASK-080 已落地的默认每页 100 行与路由 `.catch(100)`
- 不改 `shared/**`、`server/**`、API 契约、`docs/**`、`src/components/data-table/**`、`src/hooks/**`
- 不引入新依赖、不手改 `src/components/ui/` 与 `src/routeTree.gen.ts`

**验收标准：**

- [ ] AC-1：「绑定订阅」列 `meta.className === 'w-40'`（不再为 `w-64`），单元格使用 `LongText` 渲染（超长名称截断时可悬浮 / 弹层查看完整文本）；未绑定仍显示「未绑定」，名称优先 / 回退 URL 口径不变。验证：`emails-columns.tsx` diff 核对 + `emails-table.test.tsx` 断言 `id === 'subscriptionId'` 的列 `meta.className === 'w-40'`；期望：通过。
- [ ] AC-2：「订阅链接」列 `LongText` 的 className 为 `max-w-40 font-mono text-xs`（不再含 `max-w-56`）；未绑定行仍显示 `-`。验证：`emails-columns.tsx` diff 核对 + 测试断言渲染后该单元格 class 含 `max-w-40` 与 `font-mono text-xs`、不含 `max-w-56`；期望：通过。
- [ ] AC-3：两列宽度合计由 480px 降至 320px（`w-40` / `max-w-40` = 10rem = 160px），单元格仍单行省略、不换行。验证：类名 / 宽度断言通过，且两列定义均保留（`id: 'subscriptionId'`、`id: 'subscriptionUrl'` 仍在列数组中）；期望：符合。
- [ ] AC-4：本地门禁全通过：`pnpm exec vitest run --browser.headless src/features/emails/components/emails-table.test.tsx`、`pnpm lint`、`pnpm format:check`、`pnpm exec tsc -b`、`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、`python scripts/check-traceability.py --base origin/main`（PASS）。期望：全部通过。
- [ ] AC-5：PR 最新 head 的 CI 四项作业（`install-lint-build` / `audit` / `traceability` / `smoke`）全绿；每个提交 footer 含 `Refs: TASK-081`；`git status --short` 仅含 File Scope 文件与任务档案。期望：满足。

**额外约束 / 依赖：**

- 遵循 `AGENTS.md` §10、§13；包管理器固定 pnpm；测试用 Vitest 浏览器模式，mock 数据 hooks，不连后端、不写任何数据库。
- 保留两列的依据：订阅链接是到期回落（E4）订阅在 UI 中唯一能看到 URL 的位置（`/subscriptions` 默认排除、编辑弹窗无 URL 字段），因此不得删列；仅收窄并加 `LongText` 保证完整内容可读。
- 起点：`origin/main`（`8fbbe5e`，TASK-080 合并后 main）；分支 `feat/TASK-081-emails-narrow-column-width`，任务目录 `tasks/active/TASK-081-emails-narrow-column-width/`。
- 建单后停手等主控位 `START`；事件记录不得预写未发生事件。

## 当前交接

Next action: 主控位：核对任务契约并回复 START
Blocked by: 无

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
| 2026-12-25 | 主控位 | ISSUED | 发出 TASK-081 契约（邮箱管理页收窄「绑定订阅」与「订阅链接」列宽） |
| 2026-12-25 | 执行位 | CREATED | 从 `origin/main`（8fbbe5e）新建分支 `feat/TASK-081-emails-narrow-column-width`，创建本任务单（Status: ACTIVE）；Draft PR #77 已创建 |
| 2026-12-25 | 执行位 | WAITING | 建单回执发出后等待主控位 START；未收到 START 前不实施 |