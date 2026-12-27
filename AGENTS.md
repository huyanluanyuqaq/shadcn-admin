# AGENTS.md — shadcn-admin

> 项目级 Agent 入口协议。**协作操作只看 [`docs/agent-collaboration.md`](docs/agent-collaboration.md)**，任务单模板见 [`docs/task-template.md`](docs/task-template.md)；本文件不复述流程。
> **两种工作模式：**
> - **Workspace 模式**（项目位于 Workspace 的 `projects/` 下）：本文件 + Workspace `AGENTS.md` + 任务单规则共同生效。
> - **Standalone 模式**（项目被单独 clone，无 Workspace）：本文件 + 任务单规则生效，见 §12。
>
> **规则自包含：** 本仓库的协作、工程与安全规则全部位于仓库内：本文件、`docs/agent-collaboration.md`、`docs/task-template.md`、`docs/git-workflow.md` 与 `docs/operations/agent-constraints.md`。不依赖 Workspace、中央规范仓或外部同步。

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
├── README.md              ← 上游原文 + 末尾「Agent Collaboration」入口（其中 Auth/Clerk/Sponsor 等主体表述描述上游状态，本仓库已移除 Clerk，见 §13.3）
├── shared/scripts/        ← audit-project.py（本地仓库自检脚本，不依赖外部工具）
├── docs/                  ← 协作层：agent-collaboration.md / task-template.md / git-workflow.md + 架构/技术/决策/运维文档
├── scripts/               ← 任务可追溯性检查与仓库脚本
├── tasks/                 ← 任务单：backlog/ active/ review/ done/
├── src/
│   ├── assets/  config/  context/  hooks/  lib/  stores/  styles/
│   ├── components/
│   │   ├── ui/             ← shadcn 原语组件（勿手改，用 shadcn CLI 增删）
│   │   ├── data-table/     ← TanStack Table 封装：分页/列显隐/排序/faceted 筛选/批量操作
│   │   └── layout/ command-menu.tsx theme-switch.tsx ...
│   ├── features/           ← 按领域分包（二次开发的主要战场）
│   │   ├── auth/           ← 登录 UI
│   │   ├── customers/  plans/  subscriptions/  emails/   ← 业务模块（CRUD 完整范式）
│   │   ├── backups/        ← 备份与恢复管理（TASK-015 / TASK-050）
│   │   ├── notifications/  ← 通知中心与渠道配置（Webhook / Telegram / 飞书）
│   │   ├── dashboard/      ← 图表（Recharts）
│   │   └── errors/  logs/
│   ├── routes/             ← 文件路由
│   │   ├── (auth)/         ← sign-in
│   │   ├── (errors)/       ← 401 / 403 / 404 / 500 / 503
│   │   └── _authenticated/ ← 需登录访问：notifications/ backups/ feishu/ telegram/ webhooks/ logs/ customers/ plans/ subscriptions/ emails/
│   ├── routeTree.gen.ts    ← **自动生成，禁止手改**
│   └── test-utils/
├── server/                 ← 【新增】Hono 后端（TASK-001）
│   ├── src/
│   │   ├── index.ts        # 入口：API 路由 + SPA 静态托管（:3000）
│   │   ├── routes/         # 12 个路由文件：auth / backups / dashboard / feishu / health /
│   │   │                   #   logs / reminders / resources / settings / sync / telegram / webhooks
│   │   │                   #   （customers / subscriptions / plans / email-bindings 等由
│   │   │                   #   resources.ts 的通用 CRUD 工厂挂载）
│   │   ├── db/             # schema.ts, migrate.ts, seed.ts
│   │   ├── middleware/     # auth (JWT), error handler
│   │   ├── lib/            # CRUD 工厂等通用能力
│   │   └── services/       # 业务逻辑（订阅解析、到期计算、通知）
│   ├── drizzle/            # 迁移 SQL + meta 快照
│   ├── scripts/            # smoke.ts 端到端冒烟（183 项）
│   └── package.json
├── shared/                 ← pnpm 包 @repo/shared（src/：前后端共享类型与 zod schema；dist/ 为编译产物）
│   ├── src/
│   ├── dist/
│   └── package.json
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

> 后端启动时由 `server/src/env.ts` 统一读取；`NODE_ENV=production` 下的 fail-fast 项见下。
> `docker-compose.yml` 的 `environment` 另含 `NODE_ENV` / `TZ`；完整模板见 `.env.example`。

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `DATABASE_URL` | `./data/app.db`（相对 server 工作目录；容器内 `/app/data/app.db`） | SQLite 文件路径 |
| `PORT` | `3000` | 后端监听端口 |
| `NODE_ENV` | —（compose 设为 `production`） | `production` 时启用 fail-fast 与生产 CORS 策略 |
| `JWT_SECRET` | 非生产 `dev-only-secret-change-me-32chars` | JWT 签名密钥；**生产缺失拒绝启动**（fail-fast） |
| `ADMIN_USERNAME` | `admin` | 管理员用户名 |
| `ADMIN_PASSWORD` | 非生产 `admin123` | 管理员初始口令；**生产缺失/为空拒绝启动**（fail-fast）；仅首次建号、未通过界面改密或显式应急重置时覆盖库内口令 |
| `RESET_ADMIN_PASSWORD_ON_START` | `false` | `true` 时下次启动强制用 `ADMIN_PASSWORD` 覆盖库内管理员口令；界面改密后默认 `false` 不覆盖 |
| `CLIENT_DIST` | `./client/dist`（相对 cwd；容器内 `/app/client/dist`） | 前端构建产物目录 |
| `ENABLE_SCHEDULER` | `true`（`false` 关闭） | 是否注册内置定时任务（同步 / 提醒 / 备份 / 归档 / 日志清理） |
| `SYNC_CONCURRENCY` | `5`（1–20） | 订阅同步并发上限 |
| `TELEGRAM_API_BASE` | `https://api.telegram.org` | Telegram Bot API 基础地址（测试 mock / 自建中转用） |
| `FEISHU_API_BASE` | `https://open.feishu.cn/open-apis` | 飞书开放平台 API 基础地址（测试 mock / 自建中转用） |
| `BACKUP_CRON` | `0 3 * * *` | 每日备份 cron（5 段） |
| `BACKUP_KEEP` | `7` | 备份保留份数，超出删最旧 |
| `BACKUP_DIR` | `<数据库所在目录>/backups` | 备份目录 |
| `RESTORE_AUTO_EXIT` | `true`（`false` 只写标记不退出） | 恢复排程后是否退出进程以触发容器重启 |
| `LOG_RETENTION_DAYS` | `30`（`<=0` 禁用清理） | 日志保留天数 |
| `CORS_ORIGIN` | 未设置（生产不注册 CORS；开发允许任意来源） | 生产允许的前端来源 |
| `TZ` | `Asia/Shanghai`（compose） | 容器时区，影响 cron 执行时间 |
| `VITE_API_BASE_URL` | `/api` | 前端 API 前缀（构建期） |

> 可选调度 cron：`REMINDER_SCAN_CRON`（默认 `0 9 * * *`）、`CUSTOMER_ARCHIVE_CRON`（默认 `0 4 * * *`）、
> `LOG_RETENTION_CRON`（默认 `0 5 * * *`）；`CUSTOMER_AUTO_ARCHIVE=false` 可停用客户到期归档。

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
# 默认：拉取 DockerHub 已发布镜像（多架构 amd64/arm64）后启动
# （TASK-005 已落地；netlify.toml 为上游遗留，不再使用）
docker compose pull && docker compose up -d

# 本地从源码构建：把 docker-compose.yml 的
#   image: nomorelatenights/subscription-admin:latest
# 改为
#   build: .
#   image: subscription-admin:latest
# 然后：
docker compose up -d --build
```

**部署约束：** 目标形态为**单容器 + SQLite 数据卷**的 `docker compose` 部署；
生产部署须按 `docs/operations/agent-constraints.md` 取得人类批准。

---

## 9. Documentation Locations

| 文档类型 | 位置 |
| -------- | ---- |
| 需求 / 架构 / 技术 / 决策 | `docs/requirements/`、`docs/architecture/`、`docs/technical/`、`docs/decisions/` |
| 运维文档 | `docs/operations/`（含 `agent-constraints.md`、`github-capability.md`、`negative-assertion-review.md`） |
| **Agent 协作规程（唯一操作手册）** | `docs/agent-collaboration.md` |
| **任务单模板** | `docs/task-template.md` |
| **Git 工作流** | `docs/git-workflow.md` |
| **GitHub 平台能力与门禁记录** | `docs/operations/github-capability.md` |
| 任务 | `tasks/` |

**按需读取的规则入口：**

| 场景 | 读什么 |
| ---- | ------ |
| 协作流程、角色、任务单、审核与验收 | `docs/agent-collaboration.md` |
| 新建任务 | `docs/task-template.md` |
| 分支、提交、合并、冲突、回滚 | `docs/git-workflow.md` |
| 安全、测试、高风险与职责边界 | `docs/operations/agent-constraints.md` |
| 平台门禁事实与漂移复核 | `docs/operations/github-capability.md` |
| 文档过时断言复核 | `docs/operations/negative-assertion-review.md` |

全部规则自包含在仓库内，从外部规范仓同步的机制已移除；历史快照只作档案，不作为规则依据。

---

## 10. Project-specific Rules

- [补充] 包管理器固定为 **pnpm**；新增依赖一律 `pnpm add`，不得生成 `package-lock.json` 或 `yarn.lock`。
- [补充] `src/routeTree.gen.ts` 与 `src/components/ui/` 为生成/托管文件，禁止手工编辑。
- [补充] 数据层已接后端（TASK-003 起）：前端经 TanStack Query 调用真实 API；`@faker-js/faker` 与 `features/*/data/data.ts` 均已移除。新增领域模块的数据源必须是真实 API，不得重新引入 mock 数据。
- [补充] 协作唯一操作手册是 `docs/agent-collaboration.md`，任务单使用 `docs/task-template.md`；其他文档不得另立流程约束。
- [补充] 安全、测试与高风险底线以 `docs/operations/agent-constraints.md` 为准；任何文档或任务单不得削弱。
- [补充] 任务在**同一个 PR 内收口**：PASS 后执行位把任务单改为 `DONE` 并移入 `tasks/done/`，主控位核对记录提交后合并；不做合并后回写，不把合并 SHA 或合并后 CI run id 写回任务单。
- [增强] 涉及认证、密钥、数据库迁移、生产部署、CI 门禁、受保护规则的变更，必须取得**人类显式批准**；主控位只能发起审批，不能批准。

---

## 11. Rule Composition

1. 安全与高风险底线（`docs/operations/agent-constraints.md` §1–§5）始终优先，任何层级不得削弱。
2. 本项目协作与交付：本文件 §10 + [`docs/agent-collaboration.md`](docs/agent-collaboration.md) + [`docs/git-workflow.md`](docs/git-workflow.md)。
3. 任务单可以补充任务特有约束（写入 `TASK.md` 的任务契约），但不得降低以上规则。

---

## 12. Standalone Mode（独立运行）

本项目自包含，不依赖 Workspace 或任何外部规范仓。单独 `git clone` 后，全部规则与命令均在仓库内可读。

**生效文件：** 本文件（项目规则）、`docs/agent-collaboration.md`、`docs/task-template.md`、`docs/git-workflow.md`、`docs/operations/agent-constraints.md`、`tasks/` 和 `docs/`。若存在 Workspace 根 `AGENTS.md`，其多项目约定额外生效，但不得降低本仓库规则。

**最小工作流：**

```text
读本文件 → 读 docs/agent-collaboration.md → 建/读任务单
→ 按 §3 技术栈与 §5–§8 命令实施 → 遵守 §10 与门禁 → 主控位审核并合并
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

> 协作流程以 [`docs/agent-collaboration.md`](docs/agent-collaboration.md) 为准；本节只保留本项目的平台门禁与发布口径。
> 平台事实可能漂移，引用前按 [`docs/operations/github-capability.md`](docs/operations/github-capability.md) §8 复核。

### 14.1 必需检查与 ci.yml 作业

| 检查名 | 来源工作流 | 类别 | 是否必需 |
| --- | --- | --- | --- |
| `install-lint-build` | `.github/workflows/ci.yml` | 静态 / 格式 / 测试 / 构建 | 是 |
| `audit` | `.github/workflows/ci.yml` | 本地仓库一致性审计（R1–R9） | 是 |
| `traceability` | `.github/workflows/ci.yml` | 交付可追溯性：PR 内每个提交必须引用真实存在的任务 | 是 |
| `smoke` | `.github/workflows/ci.yml` | 端到端冒烟（隔离快照库；仅 `pull_request` 触发） | 否（仅上报，未入 `contexts`） |

- 作业名必须与工作流文件完全一致，否则必需检查会一直处于待处理状态；`shared/scripts/audit-project.py` 的 R8 会校验本表。
- 2026-11-02 记录：分支保护 `contexts` 为前 3 项，`required_approving_review_count = 0`、`strict = false`、`enforce_admins = true`。逐字段实测见 `docs/operations/github-capability.md` §2 / §3。
- `smoke` 于 2026-11-04 随 TASK-060 加入 `ci.yml`，仅 `pull_request` 触发。2026-11-02 实测 `contexts` 不含它；2026-12-21 复核 `contexts` 仍为 `["audit", "install-lint-build", "traceability"]`（3 项），`smoke` **不是**必需检查、红灯不阻止合并。平台事实会漂移，引用前按 `docs/operations/github-capability.md` §8 重新实测，不得声称平台已强制。
- 新增必需检查的顺序不可颠倒：先在默认分支落地作业并确认稳定上报，再加入必需检查；否则所有 PR 会等待一个不存在的作业。

### 14.2 合并与收口

- **默认合并策略：`rebase-merge`**（保持 `main` 线性，并保留提交粒度），理由见 `docs/git-workflow.md` §4。
- 审核 `PASS` 后，执行位在**同一个 PR** 内做最后一次记录提交（`Status: DONE` 并移入 `tasks/done/`）；主控位核对最后提交只改任务记录、必需检查仍绿后合并并删除工作分支。
- **不做合并后回写**：不补 Merge Record，不向任务单写入合并 SHA 或合并后 CI run id，不再用下一个任务承接回写。PR 页面保存合并事实，任务单保存 PR 号、判决和验收时已知结果；历史档案中的旧记录不回溯修改。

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

### 14.4 平台门禁现状与边界

- 按 2026-10-14 起的分支保护记录：`main` 必须经 PR 合并，必需检查为 `install-lint-build`、`audit`、`traceability`，必需批准数为 **0**，不允许绕过，禁止强推和删除分支。逐字段实测与新鲜度声明见 `docs/operations/github-capability.md` §2 / §4 / §8。
- **平台强制：** 禁止直推 `main`、合并前必需检查通过（已实测：所有者直推被 `GH006` 拒绝；红灯 PR 合并被 HTTP 405 拒绝）。
- **非平台强制：** 实现者 ≠ 批准者（单一平台身份、批准数 0）、`rebase-merge` 策略（`required_linear_history` 未启用）。前者靠主控位与执行位的独立会话及任务单记录保证，后者靠约定和执行动作保证；不得声称平台已强制。
- **平台事实不在版本历史内**，跨会话引用前按 `docs/operations/github-capability.md` §8 重新实测。若 `ci.yml` 被破坏导致必需检查永不上报，会同时阻断合并与直推（自锁），只能由仓库所有者从网页端修复平台规则。

### 14.5 交付请求模板与自动检查

- 交付请求模板：`.github/PULL_REQUEST_TEMPLATE.md`，是任务单的摘要投影；模板中的固定字段供审计 R7 校验，事实以 `TASK.md` 为准。
- 本地仓库审计：`shared/scripts/audit-project.py`（只读、无网络，检查 R1–R9；不依赖外部规范仓）。
- 可追溯性检查：`scripts/check-traceability.py` 校验 PR 内每个提交含 `Refs: TASK-NNN` 且任务真实存在；只查 `base..HEAD`，不追溯历史。
- 依赖更新：`.github/dependabot.yml`（npm / github-actions / docker）。
- **不设** `.github/CODEOWNERS`：单一平台身份且必需批准数为 0 时不具强制力。
- **Issues 已关闭**：任务台账一律是 `tasks/**/TASK.md`，平台上不存在第二套状态来源。
- 「刻意不采用」项（CODEOWNERS / Merge Queue / 会话解决 / `strict`）的理由见 `docs/operations/github-capability.md` §9，不得把「未采用」读成「欠账」。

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
> ① 禁止直接推送 `main`；② 禁止实现者批准自己提交的交付物；③ 禁止伪造或绕过检查；
> ④ 未经授权不得合并、发布或执行破坏性操作；⑤ 高风险操作必须取得人类批准。

---

*本文件是项目级 Agent 入口。修改前请确认不削弱受保护规则。*
