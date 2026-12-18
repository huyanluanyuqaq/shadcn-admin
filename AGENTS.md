# AGENTS.md — shadcn-admin

> 本项目级 Agent 入口协议。
> **两种工作模式：**
> - **Workspace 模式**（项目位于 Workspace 的 `projects/` 下）：本文件 + Workspace `AGENTS.md` + Task 规则共同生效。
> - **Standalone 模式**（项目被单独 clone，无 Workspace）：本文件 + Task 规则生效，见 §12。
>
> **框架基线（v2.0.0，2026-11-04）：** 公共 Agent 规范已入仓 —— `.agent-framework/` 存放 7 篇规范
> （collaboration / git / github / quality / rule-precedence / permissions / change-safety），
> 源为中央规范仓 `huyanluanyuqaq/agent-framework`，由 `shared/scripts/sync-framework.py` 同步，
> 独立 clone 后完整可用（见 §4 / §12）。

---

## 1. Project Identity

```yaml
Project: shadcn-admin
Slug: shadcn-admin
Version: 2.2.1
Status: active
Owner: huyanluanyuqaq
Repository: https://github.com/huyanluanyuqaq/shadcn-admin.git
Created: 2026-10-09
Upstream: satnaing/shadcn-admin（本仓库为其 fork，接入时尚无自定义提交）
```

**二次开发目标：** 以本仓库为**前端基座**，扩展出一套可通过 `docker compose` 自托管部署的
**用户订阅管理系统**，功能范围：订阅管理、客户管理、邮箱管理、仪表盘、通知、日志、套餐。

---

## 2. Project Purpose

一个以 shadcn/ui 组件体系构建的 Admin Dashboard 前端，现作为用户订阅管理系统的 UI 基座进行二次开发。

**目标用户：** 需要自托管、可离线运行的订阅业务运营者。

**核心价值：** 复用成熟的后台 UI 交互范式（数据表格、批量操作、对话框、命令面板、主题切换），
将开发投入集中在业务后端与领域模型上。

---

## 3. Technology Stack

| 类别 | 选型 |
|------|------|
| 语言 | TypeScript ~6.0 |
| 前端 | React 19.2 + Vite 8 |
| 路由 | TanStack Router 1.168（文件路由，`routeTree.gen.ts` 自动生成） |
| 样式 | Tailwind CSS 4.2（**注意：v4，非 3.x**） |
| UI 组件 | shadcn/ui（Radix UI 原语），30 个组件位于 `src/components/ui/` |
| 数据请求 | TanStack Query 5.99 + axios 1.15 |
| 表格 | TanStack Table 8.21 + `@tanstack/react-table` 封装（`src/components/data-table/`） |
| 图表 | Recharts 3.8 |
| 表单 | react-hook-form 7 + zod 4 |
| 状态 | zustand 5 |
| **后端** | **Hono 4（Node，自建 REST API + SPA 静态托管，:3000）—— 已建设（TASK-001）** |
| **数据库** | **SQLite（better-sqlite3 ^12.4.1，WAL）+ Drizzle ORM —— 已建设（TASK-001），迁移见 `server/drizzle/`** |
| **认证** | **自建 JWT（jose + bcryptjs）—— 已移除 Clerk（TASK-002，ADR-002）** |
| 测试 | Vitest 4 + `@vitest/browser-playwright`（浏览器模式）+ Testing Library |
| 包管理 | **pnpm**（`pnpm-lock.yaml`，**不要用 npm/yarn**） |
| 容器化 | **Dockerfile + docker-compose.yml（单容器 + SQLite 数据卷，:3000）—— 已建设（TASK-005）** |
| CI/CD | GitHub Actions（`.github/`） |

**核心依赖：** 见 `package.json`。

---

## 4. Project Structure

> 本节记录项目的**实际**结构，不是模板结构。

```
shadcn-admin/
├── AGENTS.md              ← 本文件
├── README.md              ← 上游原文 + 末尾「Agent 协作」章节（TASK-039 追加；其中 Auth/Clerk/Sponsor 等主体表述描述上游状态，本仓库已移除 Clerk，见 §13.3）
├── .agent-framework/        ← 公共 Agent 规范只读副本（7 篇，由中央仓同步，勿在本项目内直接改）
├── shared/scripts/          ← audit-project.py（项目级框架合规审计）
├── docs/                  ← 协调层（新增）
│   ├── requirements/  architecture/  technical/  decisions/  operations/
├── tasks/                 ← 协调层（新增）：backlog/ active/ review/ done/
├── src/
│   ├── assets/  config/  context/  hooks/  lib/  stores/  styles/
│   ├── components/
│   │   ├── ui/             ← shadcn 原语组件（勿手改，用 shadcn CLI 增删）
│   │   ├── data-table/     ← TanStack Table 封装：分页/列显隐/排序/faceted 筛选/批量操作
│   │   └── layout/ command-menu.tsx theme-switch.tsx ...
│   ├── features/           ← 按领域分包（二次开发的主要战场）
│   │   ├── auth/           ← 登录 UI
│   │   ├── customers/  plans/  subscriptions/  emails/   ← 业务模块（CRUD 完整范式）
│   │   ├── dashboard/      ← 图表（Recharts）
│   │   └── errors/  logs/  settings/
│   ├── routes/             ← 文件路由
│   │   ├── (auth)/         ← sign-in
│   │   ├── (errors)/       ← 401 / 403 / 404 / 500 / 503
│   │   └── _authenticated/ ← 需登录访问：customers/ plans/ subscriptions/ emails/ settings/ help-center/
│   ├── routeTree.gen.ts    ← **自动生成，禁止手改**
│   └── test-utils/
├── server/                 ← 【新增】Hono 后端（TASK-001）
│   ├── src/
│   │   ├── index.ts        # 入口：API 路由 + SPA 静态托管（:3000）
│   │   ├── routes/         # 按领域：auth / customers / subscriptions / plans / email-bindings / dashboard ...
│   │   ├── db/             # schema.ts, migrate.ts, seed.ts
│   │   ├── middleware/     # auth (JWT), error handler
│   │   ├── lib/            # CRUD 工厂等通用能力
│   │   └── services/       # 业务逻辑（订阅解析、到期计算、通知）
│   ├── drizzle/            # 迁移 SQL + meta 快照
│   ├── scripts/            # smoke.ts 端到端冒烟（189 项）
│   └── package.json
├── shared/                 ← 双语义：① pnpm 包 @repo/shared（src/ 前后端共享类型与 zod schema）
│   ├── src/                 ② 【TASK-039】框架脚本与共享资源（scripts/ tools/ knowledge/，逐字复制自模板仓库）
│   ├── scripts/  tools/  knowledge/
├── Dockerfile              ← 【新增】单容器构建（TASK-005）
├── docker-compose.yml      ← 【新增】单容器 + SQLite 数据卷（TASK-005）
├── netlify.toml            ← 上游遗留静态部署配置（已被 docker compose 取代，保留未删）
└── vite.config.ts
```

**关键目录说明：**

| 目录 | 用途 |
|------|------|
| `src/features/<domain>/` | 领域模块。含 `components/`、`index.tsx`；`data/`（zod `schema.ts`，无 mock 数据）仅存于 customers / notifications / subscriptions |
| `src/components/data-table/` | 通用表格能力，所有列表页复用 |
| `src/components/ui/` | shadcn 原语，**通过 CLI 管理，不手写修改** |
| `src/routes/` | TanStack Router 文件路由，新增页面后需重新生成 `routeTree.gen.ts` |

---

## 5. Development Commands

```bash
# 安装依赖（pnpm，非 npm）
pnpm install

# 本地运行（Vite dev server）
pnpm dev

# 类型检查 + 构建
pnpm build          # tsc -b && vite build

# 预览构建产物
pnpm preview

# Lint
pnpm lint

# 格式化
pnpm format         # 写入
pnpm format:check   # 仅检查

# 未使用导出检查
pnpm knip
```

**后端：**

```bash
# 安装（含 server 与 shared 两个 workspace 包）
pnpm install

# 开发
pnpm dev:server                    # tsx watch，默认 :3000
pnpm --filter server typecheck     # 类型检查

# 构建（shared 必须先于 server 构建，server 依赖其 dist 产物）
pnpm build:shared
pnpm build:server

# 数据库
pnpm db:generate      # 由 schema.ts 生成迁移 SQL 到 server/drizzle/
pnpm db:migrate       # 应用迁移到 data/app.db

# 端到端冒烟测试（需服务已启动）
pnpm --filter server smoke
```

**本地开发需同时起两个进程：**

```bash
pnpm dev:server       # 后端 Hono，:3000
pnpm dev              # 前端 Vite，:5173（已配置 /api 代理到 :3000）
```

前端通过 `vite.config.ts` 的 proxy 访问后端，因此 `VITE_API_BASE_URL` 保持默认 `/api` 即可。

**环境变量：**

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `DATABASE_URL` | `./data/app.db`（相对 server 工作目录） | SQLite 文件路径 |
| `PORT` | `3000` | 后端监听端口 |
| `VITE_API_BASE_URL` | `/api` | 前端 API 前缀 |

---

## 6. Testing Commands

```bash
# 首次需安装浏览器
pnpm test:browser:install     # playwright install chromium --with-deps

# 运行全部测试（浏览器模式，headless）
pnpm test

# 监听模式
pnpm test:watch

# 覆盖率
pnpm test:coverage
```

**测试要求：**
- 测试为 Vitest **浏览器模式**（`@vitest/browser-playwright`），非 jsdom —— 组件测试在真实 Chromium 中运行。
- 测试文件与源码同目录，命名 `*.test.tsx`（如 `features/customers/components/customers-action-dialog.test.tsx`）。
- 新增业务模块时，至少为「对话框表单校验」与「表格行操作」补测试，参照 `features/customers/components/` 现有测试。

---

## 7. Build Commands

```bash
# 构建前端产物（输出 dist/）
pnpm build

# 构建容器镜像（Dockerfile 已落地，TASK-005）
docker build -t subscription-admin:latest .
```

---

## 8. Deployment Commands

```bash
# 当前：Docker Compose 自托管（TASK-005 已落地；netlify.toml 为上游遗留，不再使用）
docker compose up -d --build
```

**部署约束：** 目标形态为**单容器 + SQLite 数据卷**的 `docker compose` 部署；
生产部署需人类批准（见 `.agent-framework/change-safety.md`）。

---

## 9. Documentation Locations

| 文档类型 | 位置 |
|----------|------|
| 需求文档 | `docs/requirements/` |
| **架构文档（后端与容器化方案）** | `docs/architecture/overview.md` |
| 技术文档 | `docs/technical/` |
| 架构决策记录 | `docs/decisions/` |
| 运维文档 | `docs/operations/`（含 `agent-constraints.md`、`github-capability.md`、`negative-assertion-review.md`） |
| **协作体系审计（时点性事实记录）** | `docs/operations/collaboration-audit.md`（TASK-056，含发现清单与复现命令） |
| **协作效率度量口径** | `docs/operations/collaboration-metrics.md`（TASK-056，仅定义与采集方法） |
| **协作场景验证清单** | `docs/operations/collaboration-scenarios.md`（TASK-056，A~G 场景与结论等级） |
| **Agent 协作流程** | `docs/agent-collaboration.md` |
| **Git 工作流** | `docs/git-workflow.md` |
| **GitHub 平台能力记录** | `docs/operations/github-capability.md` |
| **公共 Agent 规范（7 篇）** | `.agent-framework/`（只读副本，由中央仓同步） |
| **中央规范仓（源）** | `huyanluanyuqaq/agent-framework` |
| 任务 | `tasks/` |

**按需读取的公共规范：**

| 场景 | 读哪篇 |
|------|--------|
| 写代码 / 测试 / 文档 / 安全 | `.agent-framework/quality.md` |
| 分支、提交、合并、冲突、回滚 | `.agent-framework/git.md` |
| PR、检查、平台配置 | `.agent-framework/github.md` |
| 角色职责、任务分级 S/M/L、拆分、交接 | `.agent-framework/collaboration.md` |
| 权限边界、职责分离 | `.agent-framework/permissions.md` |
| 规则冲突裁决 | `.agent-framework/rule-precedence.md` |
| 删除 / 迁移 / 生产变更 | `.agent-framework/change-safety.md` |

以上 7 篇自 TASK-039 起已随仓库版本化，Workspace 与 Standalone 两种模式下均直接可读。

---

## 10. Project-specific Rules

- [补充] **Adoption 铁律**：本项目为「就地接入」的既有仓库。协调层（`AGENTS.md`/`docs/`/`tasks/`）为新增；
  在架构方案获得人类确认前，**不得改动代码层**（`src/`、`package.json`、`vite.config.ts` 等）。
- [补充] 包管理器固定为 **pnpm**；新增依赖一律 `pnpm add`，不得生成 `package-lock.json` 或 `yarn.lock`。
- [补充] `src/routeTree.gen.ts` 与 `src/components/ui/` 为生成/托管文件，禁止手工编辑。
- [补充] 数据层已接后端（TASK-003 起）：前端经 TanStack Query 调用真实 API；
  `@faker-js/faker` 与 `features/*/data/data.ts` **均已移除**（复核命令见
  `docs/operations/negative-assertion-review.md`）。新增领域模块时数据源**必须是真实 API**，
  不得重新引入 mock 数据。
- [补充] **公共规范只读（v2.0.0）**：`.agent-framework/` 是中央规范仓的只读副本，**不得在本项目内直接修改**；项目级规则覆盖一律通过本文件 §10 的 [覆盖] / [补充] / [增强] 标记表达（优先级见 `.agent-framework/rule-precedence.md`）。规范演进在中央仓进行，通过 `shared/scripts/sync-framework.py` 同步到本项目并走交付请求。规范版本由 `framework-version.json` 记录，`shared/scripts/audit-project.py` 的 A1/A2/A3 门禁校验其在位性与版本一致性。
- [增强] 涉及认证（Clerk → JWT 迁移）、密钥、数据库迁移的变更，必须经 **Security 角色**审查后方可合入。

---

## 11. Rule Composition（规则组合）

```
Workspace 规则（通用默认）
        │ 可被本项目覆盖（非受保护部分）
        ▼
Project 规则（本文件 §10）
        │ 可被 Task 覆盖
        ▼
Task 规则（TASK.md 的 Task Rules 节）
        │
        ▼
受保护规则始终生效，不可被以上任何一层削弱
```

---

## 12. Standalone Mode（独立运行）

本项目被单独 `git clone` 后，**没有 Workspace**。自 **v2.0.0（2026-11-04）** 起，公共 Agent 规范
已随仓库版本化，Standalone 与 Workspace 两种模式下的规范供给**完全相同**。

**两种模式下均有效：** 本文件（项目规则）、`.agent-framework/`（7 篇公共规范）、
`tasks/` 中的任务与交接记录、`docs/` 中的全部文档。

**Workspace 模式额外生效：** Workspace 根 `AGENTS.md`（多项目 Discovery 与跨项目要求）。

**要点摘要：** `docs/operations/agent-constraints.md` 是受保护规则的摘要；与 `.agent-framework/quality.md`
等原文不一致时**以原文为准**，摘要不得作为削弱受保护规则的依据。

**最小工作流：**

```
读本文件 → 按需读 .agent-framework/ 的对应规范
        → 读任务文件 → 按 §3 技术栈与 §5-§8 命令实施
        → 遵守 §10 项目规则 → 按任务级别写交接记录
```

---

## 13. Project Agent Notes

> 项目特有的易错点。

1. **Tailwind 版本隔离（重要）**：本项目为 **Tailwind CSS 4.2 + Vite 8**；
   同 Workspace 下的 `projects/business-manager` 为 **Tailwind 3.4**。
   **两边组件不可互相复制粘贴** —— Tailwind 4 使用 CSS-first 配置与 `@theme`，
   且 shadcn 组件结构在两个大版本间不兼容。跨项目借鉴只能参考交互模式，必须重写实现。
2. **持久层已落地，判定标准随之改变**：后端（Hono + SQLite + Drizzle，迁移见 `server/drizzle/`）
   自 TASK-001 已建设，数据持久化、刷新不丢（TASK-002 移除 Clerk 改自建 JWT，TASK-005 落地
   单容器部署）。因此任何"功能已完成"的断言，判定标准是**端到端可用**
   （API + 持久化 + 测试通过），不再是「只看 UI 存在」。
   **注意反向失真：** 不得再把本项目描述为「纯前端 / 无持久层 / mock 数据」——
   那描述的是接入时的基线（`docs/architecture/overview.md` §1 已按历史快照声明保留）。
3. **Clerk 已移除（TASK-002，ADR-002）**：Clerk 是 SaaS 认证，依赖外网与
   `VITE_CLERK_PUBLISHABLE_KEY`，与 `docker compose` 自托管目标冲突 —— 迁移**已完成**：
   现为自建 JWT（`jose` + `bcryptjs`，见 §3）。迁移前曾存在 `src/routes/clerk/` 与
   `features/auth/` 两套认证路由，现已统一为后者 + `(auth)` 路由组。
   两个 logo 资产已于 TASK-036 清理（2026-10-15）；死代码登记与复核命令见
   `docs/operations/negative-assertion-review.md` §4 D1。
4. **测试方法特殊**：Vitest 浏览器模式需 Playwright Chromium。沙箱/CI 环境下若未执行
   `pnpm test:browser:install`，测试全部失败 —— 这不是代码缺陷。
5. **上游同步**：本仓库是 `satnaing/shadcn-admin` 的 fork。若需跟进上游更新，
   应通过 upstream remote 合并，不要直接从上游网页复制文件（会破坏 Git 历史）。
6. **better-sqlite3 是原生模块，正常安装即可，但有两个前提**：
   它依赖预编译二进制（由 `prebuild-install` 从 GitHub Releases 拉取），
   取不到时才回退 `node-gyp` 源码编译（需 MSVC 工具链，本机没有，必然失败）。
   因此必须同时满足：
   1. **版本限定在 `^12.4.1`** —— **v13 起官方不再发布预编译资源**，装 v13 必然走到源码编译并失败；
   2. **允许 pnpm 执行构建脚本** —— pnpm 默认阻止依赖的 build scripts。
      本项目在根 `pnpm-workspace.yaml` 声明 `allowBuilds: { better-sqlite3: true, esbuild: true }`，
      直接 `pnpm install` 即可；若改用其他包管理器，需自行放行这两个包的 install 脚本。

   > ⚠️ **配置位置已变更（2026-10-10 修正）**：原写法是在根 `package.json` 里放
   > `"pnpm": { "onlyBuiltDependencies": [...] }`，**较新版本 pnpm 不再读取该字段**
   > （CI 原文：`The "pnpm" field in package.json is no longer read by pnpm`；
   > 实测本地 pnpm 10.29.3 仍读取，故本地不复现、只在 CI 暴露），
   > 且 `onlyBuiltDependencies` 列表语法**自 pnpm 11 起被移除**，由 `allowBuilds`
   > 映射（v10.26.0 引入，10.29.3 与 12 均支持）取代。
   > 配置放错位置会让 `pnpm install` 直接以 `ERR_PNPM_IGNORED_BUILDS` 中断，
   > 且 better-sqlite3 / esbuild 的构建脚本不执行。**新配置必须写在 `pnpm-workspace.yaml`。**

   **不要使用 `pnpm install --ignore-scripts`**（会跳过预编译下载，导致运行时报
   `Could not locate the bindings file`）。若已误装，执行 `pnpm rebuild better-sqlite3` 或
   删除 `node_modules/.pnpm/better-sqlite3@*` 后重装。

   **仅在极端情况下才手工放置二进制**：从
   `https://github.com/WiseLibs/better-sqlite3/releases/download/v<ver>/better-sqlite3-v<ver>-node-v<ABI>-win32-x64.tar.gz`
   下载（`<ABI>` 取 `node -p "process.versions.modules"`），解压 `better_sqlite3.node` 到
   `node_modules/.pnpm/better-sqlite3@<ver>/node_modules/better-sqlite3/build/Release/`。
   实测（2026-10-09，Node 22.22.2 / ABI 127 / win32-x64）：`pnpm install` 可自动完成，无需此步骤。
7. **shared 是编译产物消费**：后端以包 `@repo/shared` 引入其 `dist/`，
   因此**改动 shared 后必须先 `pnpm build:shared`**，否则后端 typecheck 用的是旧产物。
   前端则通过 Vite alias `@shared` 直接引入源码，无需构建。

## 14. GitHub Collaboration（GitHub 协作）

> **本仓库启用 GitHub 协作规则。** 本节的声明是**本项目的权威口径**，
> 与 `docs/operations/github-capability.md`、`docs/agent-collaboration.md` 必须保持一致。

### 14.1 必需检查（分支保护应选定这些作业名）

| 检查名 | 来源工作流 | 类别 | 是否必需 |
| --- | --- | --- | --- |
| `install-lint-build` | `.github/workflows/ci.yml` | 静态 / 格式 / 测试 / 构建 | 是 |
| `audit` | `.github/workflows/ci.yml` | 仓库级框架一致性审计 | 是 |
| `traceability` | `.github/workflows/ci.yml` | 交付可追溯性：PR 内每个提交必须引用真实存在的任务 | 是（2026-11-02 起） |

作业名**必须与工作流文件中的名称完全一致**，否则必需检查会永远处于「待处理」状态。
`shared/scripts/audit-project.py` 会在 CI 中校验本节与工作流实际作业名是否一致。

> ✅ **`traceability` 已于 2026-11-02 由主控位加入必需检查。**
> 判据是 `gh api repos/huyanluanyuqaq/shadcn-admin/branches/main/protection/required_status_checks`
> 的当前实测值：`contexts` = `["audit", "install-lint-build", "traceability"]`（三项齐全），
> `strict = false`、`enforce_admins.enabled = true`、`required_approving_review_count = 0`。
> 改动前后的原始输出见 `tasks/done/TASK-056-collaboration-upgrade/handoffs/HANDOFF-002-implementer-to-coordinator.md`；
> 逐字段终态见 `docs/operations/github-capability.md` §2 / §3。
>
> **启用顺序不可颠倒（历史说明，保留）：** 该作业是**先随 TASK-056 合并进入 `main`、之后才加入必需检查**的。
> 若顺序颠倒（作业尚不在默认分支就加入必需检查），所有 PR 会永久等待一个不存在的作业，
> 而 `enforce_admins=true` 没有绕过通道。后续新增任何检查作业仍须遵守该顺序：
> **先在默认分支落地作业并确认它确实上报状态，再加入必需检查。**

### 14.2 合并策略

- **默认合并策略：`rebase-merge`**（保持 `main` 线性 + 保留可追溯的提交粒度）。
- 本条**覆盖**上层通用 Git 规范中「优先 squash」的默认值，理由见 `docs/git-workflow.md` §4。
- 合并后删除工作分支，并回写 `tasks/**/TASK.md` 的 `Merge Record`。
  **★ 回写路径（v2.0.0 起）：** 回写在**同一个交付请求内**完成（合并前把状态改为 `DONE`），
  **不再**延后到下一个任务。原 D13-C「下一个任务回填」机制已废弃 —— 它导致任务长期滞留
  `review/` 并产生跨任务债务（TASK-055/057/058/059 四轮欠账）。
  历史档案中的相关记录**不回溯修改**。
  规范来源：`.agent-framework/github.md` §5（`.agent-framework/**` 已在本仓库内，独立 clone 后同样可读）。

### 14.3 构建与发布（重要）

`.github/workflows/docker.yml` 由**两类事件**触发：

- **推送/合并到 `main`** → 自动构建并推送 `sha-<短SHA>` 镜像（把「某次合并」对应到一个可追溯镜像），
  **不推进** `latest` 与版本号；
- **推送版本 tag（`v*`）** → 对外发布，推进 `latest` + 版本号 + `sha`。

因此「合并」与「对外发布」是**两件不同的事**：普通合并**会**产出镜像，但**不会**改变 `latest`。
保证这一点的**不是触发器**（触发器对两者都开），而是 metadata-action 的
`enable=${{ github.ref_type == 'tag' }}` 门禁（见 `docker.yml` 的 tags 段）。
发布仍是需要单独授权的显式动作（打 tag），且工作流内**不含**任何自动打 tag 逻辑。

> **历史沿革（防止再次误读）：** TASK-031 期的方案（D8）曾把触发器改为 tag-only；
> **TASK-045 起改为「合并即构建」**，以保留合并级的镜像追溯能力，`latest` 的语义未变。
> 本段与 `docs/operations/docker-release.md` §1/§3 必须一致；**两处不一致时以实现为准**。
> 实测：`gh run list --workflow=docker.yml --limit 5` 可见 `event=push`、`headBranch=main` 的成功运行。

### 14.4 平台门禁现状（务必如实理解）

> **自 2026-10-14 起，本仓库已配置经典分支保护**（作用于 `main`）：
> 要求合并前必须经过 PR、必需检查 `install-lint-build` + `audit` + `traceability`（三项，2026-11-02 实测）、必需批准数 **0**、
> **不允许绕过**（对管理员与所有者同样生效）、禁强制推送、禁删除分支。
> 逐字段终态与实测证据见 `docs/operations/github-capability.md` §2 / §4。

因此：

- 「禁止直推 `main`」「合并前必须通过必需检查」**已由平台强制** ——
  已实测：以**所有者身份**直推被 `GH006` 拒绝；红灯 PR 的合并被服务端以 **HTTP 405** 拒绝；
- 「实现者 ≠ 批准者」在单一平台身份下**仍无平台强制**（必需批准数固定为 0，平台不提供第二人批准）——
  靠换会话审查 + `Known Issues` 披露；
- 「合并策略为 `rebase-merge`」**仍无平台强制**（`required_linear_history` 未启用，见能力记录 §2 / §5）。

**禁止**把「计划配置」写成「已配置」，**禁止**声称平台已强制某项实际未被强制的约定。
**反向的失真同样禁止** —— 已生效的配置不得继续被描述为「未配置」。

> ⚠️ **平台配置不在版本历史内**，可能在版本控制之外被改动。
> 跨会话引用本节前，须按 `docs/operations/github-capability.md` §8 的复核命令重新实测。
>
> ⚠️ **自锁风险（本配置下已真实具备）**：门禁的有效性依赖 `ci.yml` **自身可运行**。
> 若某次改动破坏 `ci.yml`（YAML 非法 → 检查永不上报），则**合并与直推会被同时阻断**，
> 唯一逃生是所有者从网页端修改或停用该规则。详见 `docs/operations/github-capability.md` §8 末。

### 14.5 交付请求模板与审计脚本

- 交付请求模板：`.github/PULL_REQUEST_TEMPLATE.md`（字段来源见 `docs/agent-collaboration.md` §5，**不得双写**）。
- 仓库级框架审计：`shared/scripts/audit-project.py`（只读、无网络、可在本地直接运行）。
- **可追溯性检查**：`scripts/check-traceability.py`（TASK-056；只读、无网络）
  —— 校验 PR 内每个提交的 `Refs: TASK-NNN` 且该任务真实存在，判据区间为 `base..HEAD`，**不追溯历史**。
- 依赖更新：`.github/dependabot.yml`（npm / github-actions / docker）。
- **不设** `.github/CODEOWNERS`：单一平台身份且必需批准数为 0 时它**不具备强制力**——
  它只自动请求审查者，不创建独立身份、不启用审批、不阻止合并。
- **Issue 通道：已关闭**（TASK-056）。任务台账一律是 `tasks/**/TASK.md`，平台上不存在第二套状态来源。
- 「刻意不采用」项（CODEOWNERS / Merge Queue / 会话解决 / `strict`）的逐项理由见
  `docs/operations/github-capability.md` §9 —— **不得把「未采用」读成「欠账」**。

### 14.6 上游遗留资产（保留但**不适用**本仓库）

本仓库是 `satnaing/shadcn-admin` 的 fork。以下文件为上游内容，**与本项目的协作制度无关**，
保留以避免制造无意义的差异：

`.github/ISSUE_TEMPLATE/`（指向上游 Discussions）、`.github/CODE_OF_CONDUCT.md`、`.github/FUNDING.yml`、`netlify.toml`（静态部署配置，已被 docker compose 取代）。

> **`ISSUE_TEMPLATE/` 自 TASK-056 起完全惰性**：该任务已关闭本仓库的 Issues
> （原状态是「开启但唯一入口指向上游、无法建单」，属「名义有、实际无」）。
> 模板文件刻意保留，仅为避免与上游产生无意义差异；**不得**据其存在推断 Issues 可用。

`stale.yml` **已处置**（TASK-033）：上游原配置为「每日定时运行 + 同时处理 Issue 与 PR」，
本项目已移除 `schedule` 触发器（仅保留手动 `workflow_dispatch`）、PR 侧处理置 `-1` 禁用、
移除 `pull-requests: write` 权限（最小权限）。依据与登记见
`docs/operations/github-capability.md` §7 与 `stale.yml` 文件头注释。
**该文件当前无任何无人值守自动运行**；恢复上游行为须走交付请求。

> **下列条目属于受保护约定，本文件不得削弱：**
> ① 禁止直接推送 `main`；② 由实现者批准自己提交的交付物；③ 伪造或绕过检查；
> ④ 未经授权合并、发布或执行破坏性操作。

---

*本文件是项目级 Agent 入口。修改前请确认不削弱受保护规则。*
