# TASK-082 — 移除侧栏错误示例与帮助中心

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-082
Status: DONE
Owner: executor@subagent-TASK-082
Risk: normal
Branch: refactor/TASK-082-remove-demo-nav
PR: #78
Updated: 2026-12-27

## 任务契约

**目标：**
移除侧边栏「其他」分组中的「错误示例」（含 401/403/404/500/维护中 5 个子项）与「帮助中心」入口，同步清理仅服务于这些演示入口的路由、孤立组件与命令面板测试，保持真实业务导航、命令面板导航和全局错误兜底（404/500 等）完整可用。

**范围（File Scope）：**
- `src/components/layout/data/sidebar-data.ts` — 删除整个「其他」`navGroup`（移除其中「错误示例」「帮助中心」后该组已无其他项，不得留下空标题分组）及其专用 lucide 图标导入（`Bug`/`FileX`/`HelpCircle`/`Lock`/`ServerOff`/`UserX`/`Construction` 等不再使用的导入）；可同步更新文件头注释；保留「概览」「业务管理」「系统」三组全部既有项与顺序
- `src/components/layout/data/sidebar-data.test.ts` — 新增数据层测试，断言 `navGroups` 标题恰为 `['概览', '业务管理', '系统']`，且全部菜单项（含子项）不含「错误示例」「帮助中心」，URL 不等于 `/help-center`、不以 `/errors` 开头
- `src/context/search-provider.test.tsx` — 原「错误示例 401 未授权」嵌套导航用例已不可用，替换为：断言命令面板不出现「错误示例」「帮助中心」，且剩余导航项（如「系统备份」→ `/backups`）可正常点击跳转并关闭面板；既有其余用例不删除、不弱化，本文件用例总数不少于 7
- 删除 `src/routes/_authenticated/help-center/index.tsx`（帮助中心 ComingSoon 占位路由）
- 删除 `src/routes/_authenticated/errors/$error.tsx`（仅服务侧栏 `/errors/unauthorized` 等演示 URL 的动态演示路由）
- 删除 `src/components/coming-soon.tsx`（经全仓检索仅被帮助中心路由引用；删除以免触发 CI `knip` 未使用文件失败，禁止改为加入 knip 白名单）
- `src/routeTree.gen.ts` — **仅允许**在删除路由文件后由 Vite / TanStack Router 插件自动生成（禁止任何手工编辑）
- `AGENTS.md` — 仅更新 §4 目录树 `_authenticated/` 一行（第 95 行附近），从路由目录列举中去掉 `help-center/` 与 `errors/`，其余内容不动
- `tasks/active/TASK-082-remove-demo-nav/TASK.md` — 本任务单（交付时由执行位移入 `tasks/review/` 并改 `Status: REVIEW`；PASS 后记录提交再移入 `tasks/done/` 并改 `Status: DONE`）

**非范围：**
- 保留 `src/routes/(errors)/401.tsx`、`403.tsx`、`404.tsx`、`500.tsx`、`503.tsx`（尤其 `/500` 被 `src/main.tsx:63` 全局 Axios 500 处理跳转引用）及 `src/features/errors/**`、`src/routes/__root.tsx` 的 `notFoundComponent` / `errorComponent`
- 不改 `src/main.tsx`、`src/components/command-menu.tsx`、`src/components/layout/app-sidebar.tsx`、`src/components/layout/nav-group.tsx`、`src/components/ui/**`、`src/features/**`（除删除 `src/components/coming-soon.tsx` 外不动其它组件）
- 不改 `knip.config.ts`（不得通过新增白名单掩盖未使用文件）、不改 `package.json` / lockfile、不新增依赖
- 不改 `server/**`、`shared/**`、`docs/**`、`.github/**`、任何备份/恢复代码或配置
- 不触碰系统备份实现（备份改进方案由主控位另行分析，不在本任务内实施）

**验收标准：**
- [x] AC-1：侧栏仅保留「概览」「业务管理」「系统」三个分组（无空「其他」组），不再包含「错误示例」「帮助中心」及 `/help-center`、`/errors/*` 菜单 URL；未使用的 lucide 导入已清理。验证：新增 `sidebar-data.test.ts` 与源码 diff 核对；期望：测试通过，三组原有菜单项和顺序不变。
- [x] AC-2：命令面板（`CommandMenu` 复用 `sidebarData`）不再出现「错误示例」「帮助中心」；点击剩余业务/系统项仍能正确导航并关闭面板。验证：`pnpm build:shared` 后运行 `pnpm exec vitest run --browser.headless src/components/layout/data/sidebar-data.test.ts src/context/search-provider.test.tsx`；期望：两个文件全部用例通过，`search-provider.test.tsx` 用例数 ≥ 7。
- [x] AC-3：演示/占位路由与孤立组件已删除，全局真实错误页保留：`src/routes/_authenticated/help-center/index.tsx`、`src/routes/_authenticated/errors/$error.tsx`、`src/components/coming-soon.tsx` 均不存在；`src/routes/(errors)/` 下 5 个路由文件与 `src/features/errors/` 下 5 个组件均保留；`src/routeTree.gen.ts` 已由插件重新生成且不含 `help-center` 或 `_authenticated/errors/$error`（访问旧 `/help-center`、`/errors/unauthorized` URL 将落入根路由 `notFoundComponent`）。验证：`ls` 与 `grep` 核对；期望：被删路径不存在、保留路径存在、`routeTree.gen.ts` 无上述两条路由残留。
- [x] AC-4：无未使用文件/导出残留，未用白名单掩盖。验证：`pnpm knip` 退出码 0 且 `knip.config.ts` 零改动。期望：通过。
- [x] AC-5：文档与实际路由目录同步：`AGENTS.md` §4 `_authenticated/` 行不再列 `help-center/`、`errors/`；`pnpm exec prettier --check AGENTS.md` 通过，`pnpm format:check` 通过。
- [x] AC-6：本地质量门禁全过（顺序执行）：`pnpm build:shared`、`pnpm lint`、`pnpm knip`、`pnpm format:check`、`pnpm exec prettier --check AGENTS.md`、`pnpm test`（全量浏览器测试，若本机缺 Chromium 先执行 `pnpm test:browser:install`）、`pnpm build`、`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、`python scripts/check-traceability.py --base origin/main`（PASS）。期望：全部退出码 0。
- [x] AC-7：交付时 PR 处于 `REVIEW`（任务单在 `tasks/review/`、`Status: REVIEW`，PR 已标记 Ready for review 非 Draft），PR 最新 head 的必需检查 `install-lint-build`、`audit`、`traceability` 全部 `pass`（同时报告非必需检查 `smoke` 的实际状态），每个提交 footer 含 `Refs: TASK-082`，`git diff --name-only origin/main...HEAD` 仅包含 File Scope 内文件（含任务单移动），工作区干净。

**额外约束 / 依赖：**
- 遵循 `AGENTS.md` §10、§13、§14 与 `docs/agent-collaboration.md`；包管理器固定 pnpm，不生成 `package-lock.json` / `yarn.lock`。
- 删除路由文件后 `routeTree.gen.ts` 仍是旧的（仍 import 已删路由），直接 `pnpm build`（`tsc -b && vite build`）会在 `tsc -b` 阶段因旧生成文件引用缺失模块而失败。**正确顺序**：先运行 `pnpm exec vite build`（Vite 插件在 `configResolved` 阶段自动重新生成 `routeTree.gen.ts`，无需手改），确认生成文件不含已删路由后，再运行完整 `pnpm build`。严禁用编辑器手改 `src/routeTree.gen.ts`。
- 修改过的 `src/**/*.ts(x)` 与 `AGENTS.md` 如有格式差异，用 `pnpm exec prettier --write <明确文件列表>` 格式化，不要运行会改动无关文件的命令。
- 建单后必须停手等主控位 `START`；收到 `START` 前不得改动任何 `src/**` 或 `AGENTS.md`。
- 测试为 Vitest 浏览器模式（Chromium）；mock 数据 hooks 的既有测试方式保持，不连后端、不写真实数据库。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务单与状态目录且必需检查全绿后，以 rebase-merge 合并 PR #78（执行位不合并）
Blocked by: 无

## 交付与验证

**变更文件：**

- `src/components/layout/data/sidebar-data.ts`（修改）：删除「其他」`navGroup`（含「错误示例」5 个子项与「帮助中心」）及专用 lucide 图标导入（`Bug`/`FileX`/`HelpCircle`/`Lock`/`ServerOff`/`UserX`/`Construction`），文件头注释补移除说明；保留「概览」「业务管理」「系统」三组及 11 个一级菜单项与顺序
- `src/components/layout/data/sidebar-data.test.ts`（新增）：3 个数据层测试，断言分组标题恰为 `['概览', '业务管理', '系统']`、一级与子项不含「错误示例」「帮助中心」且 URL 不为 `/help-center`、不以 `/errors` 开头、原有 11 个一级菜单 title 与 url 序列不变
- `src/context/search-provider.test.tsx`（修改）：将原「错误示例 401 未授权」嵌套导航用例替换为 2 个用例（命令面板不含「错误示例」「帮助中心」且搜索「错误」「帮助中心」显示空态；点击「系统备份」导航到 `/backups` 并关闭面板），执行用例数由 8 增至 9（`it`/`it.each` 定义数 7→8），其余用例未删改
- `src/routes/_authenticated/help-center/index.tsx`（删除）
- `src/routes/_authenticated/errors/$error.tsx`（删除）
- `src/components/coming-soon.tsx`（删除）
- `src/routeTree.gen.ts`（自动生成）：仅通过 `pnpm exec vite build` 由 TanStack Router 插件重新生成，`git diff` 核对仅删除 `help-center` 与 `_authenticated/errors/$error` 相关 import/类型/路由注册，无其他业务路由变动，未手工编辑
- `AGENTS.md`（修改）：仅 §4 目录树 `_authenticated/` 一行去掉 `help-center/`、`errors/`
- `tasks/review/TASK-082-remove-demo-nav/TASK.md`（由 `tasks/active/TASK-082-remove-demo-nav/TASK.md` 经 `git mv` 移入并更新交付记录，`Status: REVIEW`，`Verdict: 待审核`）

**验证证据：**

- `pnpm build:shared`：退出码 0（`tsc -p tsconfig.json` 通过）
- `pnpm exec vite build`（先触发插件重新生成 `routeTree.gen.ts`）：退出码 0（`✓ built in 8.34s`）；随后 `grep -E "help-center|_authenticated/errors/\$error"` 检查 `src/routeTree.gen.ts` 无匹配（exit 1）
- `pnpm exec vitest run --browser.headless src/components/layout/data/sidebar-data.test.ts src/context/search-provider.test.tsx`：退出码 0，Test Files 2 passed (2)，Tests 12 passed (12)（`sidebar-data.test.ts` 3 个、`search-provider.test.tsx` 9 个执行用例，≥7）
- `pnpm lint`：退出码 0（`eslint .` 无告警/错误）
- `pnpm knip`：退出码 0（未修改 `knip.config.ts`，`git diff` 为空）
- `pnpm format:check`：退出码 0（`All matched files use Prettier code style!`）
- `pnpm exec prettier --check AGENTS.md`：退出码 0（`All matched files use Prettier code style!`）
- `pnpm test`（全量 Chromium 浏览器模式）：退出码 0，Test Files 35 passed (35)，Tests 394 passed (394)，Duration 11.03s
- `pnpm build`（`tsc -b && vite build`）：退出码 0（`✓ built in 742ms`）
- `ls src/routes/(errors)/ src/features/errors/` 与路径存在性检查：保留目录各 5 个文件齐全，3 个被删路径均不存在（`DELETED_PATHS_ABSENT_OK`）
- `python shared/scripts/audit-project.py`：退出码 0，`PASS=9  FAIL=0  WARN=0  SKIP=0`（移入 `tasks/review/` 且 `Status: REVIEW` 后复跑同样 `PASS=9  FAIL=0`）
- 实现提交 `5a0dadb53cf25382d6c45f34bce034ea5ee9d47f` 已推送远端，footer 含 `Refs: TASK-082`；推送后运行 `python scripts/check-traceability.py --base origin/main`：退出码 0（`[traceability] PASS —— 3 个提交均引用了真实存在的任务`，基线 `origin/main` = `ed326d971fd0012a6704c0603074bf9df7076194`）
- AC-7 CI 结果：PR #78 已 `gh pr ready` 标为 Ready for review（`isDraft: false`）；交付提交 `b8d7d4ac8bcca0d8bcd6f44c2a5fc788cf6c2720` 的 CI（run `52050091320`）四项检查全部 `pass`：`install-lint-build`（job `160938828038`，1m33s）、`audit`（job `160938828618`，3s）、`traceability`（job `160938828245`，6s）三项必需检查均 pass，非必需检查 `smoke`（job `160938828285`，19s）亦 pass。本 CI 记录提交推送后，最终 head 的检查结果以该 head 的 GitHub Checks 为准并在交付回执中报告。
- 范围核对：`git diff --name-only origin/main...HEAD` 仅含本任务 File Scope 内文件（含任务单 `tasks/active/` → `tasks/review/` 移动），未改 `knip.config.ts`、`src/components/ui/**`、`src/routeTree.gen.ts` 以外生成文件或任何非范围文件。

**偏差与遗留：**

- 偏差：无（未越出 File Scope，未改 `knip.config.ts`，未手改 `src/routeTree.gen.ts`，未写验收 PASS 或 DONE）。
- 遗留：无。旧 `/help-center` 与 `/errors/unauthorized` 等演示 URL 按预期落入根路由 `notFoundComponent`（`src/routes/__root.tsx`）。

## 审核与收口

Verdict: PASS（主控位 2026-12-27 审核通过；AC-1～AC-7 逐条核验通过，无阻断项）
阻断项: 无
收口: PR #78；任务单改为 DONE 并移入 tasks/done/（记录提交只改任务单与状态目录，不含代码或测试改动）；待主控位核对后以 rebase-merge 合并 PR #78（执行位不合并）

**验收结果：**

- AC-1：`src/components/layout/data/sidebar-data.ts` 已删除整个「其他」`navGroup` 与 7 个未用 lucide 导入；`navGroups` 仅为「概览」「业务管理」「系统」，11 个一级菜单项及 URL 顺序未变。
- AC-2：主控位本地复跑 `pnpm exec vitest run --browser.headless src/components/layout/data/sidebar-data.test.ts src/context/search-provider.test.tsx` → 2 个文件 12 个用例全部通过（`search-provider.test.tsx` 9 个执行用例 ≥ 7）；新增断言直接覆盖命令面板不出现「错误示例」「帮助中心」及「系统备份」导航关闭面板。
- AC-3：`src/routes/_authenticated/help-center/index.tsx`、`src/routes/_authenticated/errors/$error.tsx`、`src/components/coming-soon.tsx` 均已删除；`src/routes/(errors)/` 5 个路由与 `src/features/errors/` 5 个组件全部保留；`src/routeTree.gen.ts` diff 仅纯删除上述两路由相关 44 行、无手改痕迹。
- AC-4：主控位复跑 `pnpm knip` 退出码 0，`knip.config.ts` 不在 diff 中（零改动）。
- AC-5：`AGENTS.md` diff 仅 §4 `_authenticated/` 一行去掉 `help-center/`、`errors/`；`pnpm format:check` 与 `prettier --check AGENTS.md` 复跑退出码 0。
- AC-6：主控位本地复跑 `pnpm test` → 35 个测试文件 / 394 个用例全部通过（退出码 0）；`pnpm build` 退出码 0；`pnpm lint`、`pnpm knip` 退出码 0；`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0`；`python scripts/check-traceability.py --base origin/main` → PASS。
- AC-7：主控位以 `gh pr view 78 --json ...` 核实 head `46480fefbd55def818efea5afc60ba28b8b41902` `isDraft=false`、`mergeStateStatus=CLEAN`，`install-lint-build`（job 160939672455）、`audit`（job 160939672470）、`traceability`（job 160939672152）三项必需检查及非必需 `smoke`（job 160939672423）全部 `SUCCESS`（run 52050346816）；5 个提交 footer 均含 `Refs: TASK-082`；diff 仅 9 个文件，全部在 File Scope 内。

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-27 | 主控位 | ISSUED | 发出 TASK-082 契约（移除侧栏错误示例与帮助中心） |
| 2026-12-27 | 执行位 | CREATED | 从 `origin/main`（ed326d9）新建分支 `refactor/TASK-082-remove-demo-nav`，创建本任务单（Status: ACTIVE）；Draft PR #78 已创建，等待主控位 START |
| 2026-12-27 | 主控位 | START | 主控位核对建单回执与任务单契约一致，回复 START；契约冻结，开始实施 |
| 2026-12-27 | 执行位 | IMPLEMENTED | 在 File Scope 内完成侧栏「其他」组移除、数据层测试新增、命令面板测试替换（9 个执行用例）、演示路由与 `coming-soon.tsx` 删除、`routeTree.gen.ts` 插件再生成与 `AGENTS.md` 同步；本地门禁全部通过 |
| 2026-12-27 | 执行位 | DELIVERED | 实现提交推送后将任务单移入 `tasks/review/` 并改 `Status: REVIEW`（`Verdict: 待审核`），交付主控位审核 PR #78（AC-1～AC-6 自检通过，AC-7 待最新 head CI 确认） |
| 2026-12-27 | 执行位 | VERIFIED | PR #78 标记 Ready for review；交付 head `b8d7d4a` 的 CI 三项必需检查（`install-lint-build`/`audit`/`traceability`）与非必需 `smoke` 全部 pass（run `52050091320`），自检勾选 AC-7 |
| 2026-12-27 | 主控位 | PASS | 主控位独立复核 AC-1～AC-7（本地复跑 394 用例全过、build/门禁/审计全过，远端 head 46480fe CI 四项全绿）后给出 PASS；指令执行位做记录提交收口 |
