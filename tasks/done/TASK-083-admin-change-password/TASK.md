# TASK-083 — 增加管理员修改密码功能

> 本文件是任务唯一事实来源。流程见 [`agent-collaboration.md`](../../../docs/agent-collaboration.md)。

## Meta

Task ID: TASK-083
Status: DONE
Owner: executor@01a2b68b
Risk: high
Branch: feat/TASK-083-admin-change-password
PR: #79
Updated: 2026-12-27

## 任务契约

**目标：**
为单管理员系统增加「修改密码」能力：已登录管理员可在界面上输入当前密码与新密码完成修改；界面改密后普通容器重启不会被 `.env` 的 `ADMIN_PASSWORD` 覆盖，同时保留运维通过显式开关用环境变量应急找回密码的能力；改密成功后强制当前浏览器重新登录，并使改密前签发的所有旧 JWT 立即失效（含 `/api/auth/me`）。

**范围（File Scope）：**
- `shared/src/schema/entities.ts` — 在认证段新增 `changePasswordSchema`（字段 `currentPassword`：`z.string().min(1, '请输入当前密码')`；`newPassword`：`z.string().min(8, '新密码长度至少为 8 位').max(72, '新密码长度不能超过 72 个字符')`；`confirmPassword`：`z.string().min(1, '请确认新密码')`；通过 `.refine` 校验两次新密码一致（错误提示「两次输入的新密码不一致」，path `['confirmPassword']`）以及新密码与当前密码不相同（错误提示「新密码不能与当前密码相同」，path `['newPassword']`））并导出类型 `ChangePasswordInput`（`shared/src/index.ts` 已 `export * from './schema/entities.js'`，无需改 `index.ts`）
- `server/src/env.ts` — `config` 新增布尔项 `resetAdminPasswordOnStart: process.env.RESET_ADMIN_PASSWORD_ON_START === 'true'`（默认 `false`；只在严格等于 `'true'` 时开启）
- `server/src/lib/password-policy.ts` — 新建纯函数模块（零项目内依赖、不 import `db` / `logger` / `bcrypt`、**不得 import `node:crypto` 或任何 `node:` 内置模块**，只用纯 JS，便于在 Vitest 浏览器模式下直接测试），导出：
  - 常量 `ADMIN_PASSWORD_CUSTOMIZED_KEY = 'auth.password_customized'`
  - 纯函数 `shouldApplyEnvPasswordOnBoot(input: { userExists: boolean; passwordMatchesEnv: boolean; customizedFlag: boolean; resetOnStart: boolean }): { action: 'create' | 'update-env' | 'keep' }`：
    - `!userExists` → `create`
    - `userExists && (input.resetOnStart || !input.customizedFlag)` → 若 `passwordMatchesEnv` 为 true 返回 `keep`，否则返回 `update-env`
    - `userExists && input.customizedFlag && !input.resetOnStart` → 恒返回 `keep`（无论 `.env` 的 `ADMIN_PASSWORD` 是否与库中匹配）
  - 纯函数 `computePasswordVersion(passwordHash: string): string`：必须用纯 JS 实现（不得 import `node:crypto` 或任何 `node:` 内置模块；可直接取 `passwordHash.slice(-16)` 或使用纯 JS 字符串哈希算法转 hex，返回非空定长字符串即可）；由 `server/src/middleware/auth.ts` 与 `server/src/routes/auth.ts` 作为生产代码从 `../lib/password-policy.js` import 使用，确保 knip 不报未使用导出
- `server/src/db/seed.ts` — 改造 `seedAdmin()` 使用上述 `shouldApplyEnvPasswordOnBoot` 决策：读取 `settings` 表中 `ADMIN_PASSWORD_CUSTOMIZED_KEY` 的值（`'true'` 视为 true，其余视为 false），用 `bcrypt.compareSync(config.adminPassword, existing.passwordHash)` 计算 `passwordMatchesEnv`；`create` 分支照旧插入新管理员并写日志，`update-env` 分支照旧更新 `password_hash` / `updatedAt` 并写日志（当 `resetOnStart=true` 触发覆盖时也写日志，但不打印任何密码明文），`keep` 分支零写入不覆盖；**保留生产环境 `ADMIN_PASSWORD` 缺失/为空仍拒绝启动的现有 `env.ts` fail-fast 行为不变**
- `server/src/middleware/auth.ts` — JWT 增加口令版本声明 `pv`：
  - `AuthPayload` 扩展 `{ sub: string; username: string; pv: string }`（如既有外部构造 `AuthPayload` 对象处编译报错，允许给 `pv` 设为必填并同步最小范围修正引用，但只允许改 File Scope 内文件）
  - 从 `../lib/password-policy.js` import `computePasswordVersion`（REV-1：纯 JS 实现，不放本文件、不得在纯模块中引入 `node:crypto`）
  - `signToken` 改为 `signToken(username: string, id: number, passwordHash: string)`，JWT claims 增加 `pv: computePasswordVersion(passwordHash)`
  - `verifyToken` 解析 JWT 后除原有校验外，要求 `typeof payload.pv === 'string' && payload.pv.length > 0`，返回 `{ sub, username, pv }`；无 `pv` 的旧 token 一律视为无效返回 `null`（实现改密/升级后强制重新登录）
  - **注意依赖边界**：`authMiddleware` 需要校验 token 的 `pv` 与数据库当前管理员 `password_hash` 是否一致。为避免 `middleware/auth.ts` 静态 import `../db/index.js` 引起不必要的模块耦合/循环风险，允许在 `middleware/auth.ts` 内通过**动态 `await import('../db/index.js')` + `drizzle-orm` 的 `eq` 与 `schema.admins` 查询（或注入查询函数）**完成比对：查 `admins` 中 `id = Number(payload.sub)`（或 `username = payload.username`，优先按 id 查且核对 username 一致）的记录，若记录不存在或 `computePasswordVersion(record.passwordHash) !== payload.pv`，返回 401 `{ error: 'Unauthorized', message: '令牌已失效，请重新登录' }`；比对通过后 `c.set('auth', payload)`
- `server/src/routes/auth.ts` — 挂载并实现改密端点（**极重要：`server/src/index.ts` 中 `app.route('/api/auth', authRoutes)` 位于全局 `app.use('/api/*', authMiddleware)` 之前，因此 `POST /change-password` 必须显式挂载路由级中间件 `authMiddleware`，不可裸奔；同理 `GET /me` 需补上密码版本校验**，可在 `GET /me` 中也复用同一套 token 版本核对逻辑：解析 Bearer token → `verifyToken` → 查库比对 `pv` 与 `passwordHash`，不匹配返回 401）：
  - 新增 `POST /change-password`（挂 `authMiddleware`）：
    - 用 `changePasswordSchema.safeParse` 校验 JSON body，失败返回 `400` `{ error: 'Bad Request', message: '<首个校验错误信息>' }`（不得调用 `writeLog` 记录 body 内容）
    - 防爆破限流：**新建独立的 `createLoginRateLimiter()` 实例**（`changePasswordRateLimiter`，同样 15 分钟窗口 5 次失败，不复用登录的 `loginRateLimiter`，避免改密输错连坐锁死登录）。检查键使用 `change-password:<ip>`（或复用 `clientIp(c)` 配独立实例）；被限流时返回 `429` 并设置 `Retry-After` 响应头，**限流检查必须在 bcrypt 校验之前执行**
    - 按 `c.get('auth').sub` 查 `admins` 记录（查不到返回 401）
    - `await bcrypt.compare(currentPassword, user.passwordHash)` 为 false 时：记录一次改密限流失败；若已达阈值返回 `429 + Retry-After`；否则写一条 `warn` 级 `auth` 日志（内容如 `修改密码失败：当前密码不正确（${username}）`，不含明文）并返回 **`400`** `{ error: 'Bad Request', message: '当前密码不正确' }`（**绝对禁止对原密码错误返回 401**，因为前端 `src/lib/api.ts` 遇 401 会清空 token 强制退出）
    - 校验通过后：清空该限流键失败计数（`reset`），用 `bcrypt.hash(newPassword, 10)` 生成新哈希，在 Drizzle 事务中更新 `admins`（`passwordHash`、`updatedAt: new Date()`，按 `id` 匹配）并 upsert `settings`（`key: ADMIN_PASSWORD_CUSTOMIZED_KEY, value: 'true'`，`onConflictDoUpdate` 更新 `value` 与 `updatedAt`）
    - 写 `info` 级 `auth` 审计日志（`修改管理员密码成功（${username}）`，不含任何密码或哈希值）
    - 返回 `200` `{ changed: true }`（重新登录由前端执行 `logout` + 跳转 `/sign-in` 完成；若改密后旧 JWT 因 `pv` 变化已失效，前端 `logout()` 调 `/auth/logout` 若带新鉴权或无鉴权均不影响本地清理——前端调用前可先本地清理或容忍 logout 请求失败，确保本地一定清理并跳登录页）
  - 同步更新 `POST /login` 调用 `signToken` 时传入 `outcome.user.passwordHash`；确保 `login-attempt.ts` 返回的 `user` 含 `passwordHash`（已包含，确认类型通过）
- `server/src/routes/settings.ts` — 保护内部标志键不被通用设置接口篡改：`PUT /` 的入参数组中若包含 `key === 'auth.password_customized'`（或任何以 `'auth.'` 为前缀的保留 key），直接返回 `400` `{ error: 'Bad Request', message: '该设置项由系统内部维护，不支持通过此接口修改' }`，且不执行任何写入
- `server/scripts/smoke.ts` — 新增改密冒烟段落，并在 `main()` 中**插在 `await securityBaseline()` 之前**（`securityBaseline()` 的末尾段会把来源 IP 登录失败计数打满导致 15 分钟 429，任何后续登录类断言放在它后面都会假失败）：
  - 使用独立的改密限流验证或控制在 5 次失败以内；为保证冒烟结束后服务端仍能正常登录执行后续清理，按以下顺序组织并确保段落结束时清理痕迹、恢复正常口令可用：
    1. 未带 token 调 `POST /api/auth/change-password` → 401
    2. 带合法 token 但 `newPassword` 与 `confirmPassword` 不一致、`newPassword` 长度 < 8、或新旧密码相同 → 各返回 400（schema 层拦截，不触发限流计数，不计失败）
    3. 错误的 `currentPassword`（合法格式）→ 返回 **400**（断言非 401），且随后用原 token 调 `GET /api/auth/me` 仍返回 200（证明未被误清退/未失效）
    4. `PUT /api/settings` 传 `[{ key: 'auth.password_customized', value: 'false' }]` → 返回 400 且未篡改该键
    5. 正确原密码 + 新密码（测试临时口令，如 `SmokePass#<suffix>`）→ 返回 200 `{ changed: true }`；`logs?module=auth` 存在 `修改管理员密码成功` 记录且不含明文密码
    6. 改密后用**旧 token** 调 `GET /api/auth/me` 和 `GET /api/backups` → 均返回 **401**（验证 `pv` 版本失效在 `/auth/me` 与 `authMiddleware` 两条路径都生效）
    7. 用**旧密码**登录 → 401；用**新密码**登录 → 200 取得新 token
    8. 在新 token 下再次调 `POST /api/auth/change-password` 把密码**改回冒烟原始 `PASSWORD`** → 200（恢复现场，保证后续 `securityBaseline` 与清理逻辑不受影响）；并断言此时 `settings` 表中 `auth.password_customized` 仍为 `'true'`（或记录更新状态符合预期）
- `server/scripts/password-seed-check.ts` — 新建隔离临时库验证脚本（参照 `server/scripts/restore-apply-check.ts` / `restore-e2e-check.ts` 的隔离做法：用 `mkdtempSync` 建在系统临时目录或 `AI_DATA_DIR` 下，绝不触碰 `server/data/app.db`；用子进程 `spawnSync` 跑 `node --import tsx src/db/migrate.ts` 与应用 `seedAdmin` 逻辑或启动入口），验证以下 6 个启动场景并以非零退出码报告失败：
  1. 全新空库（无管理员）→ `seedAdmin` 用 `ADMIN_PASSWORD` 创建账号，可 `bcrypt.compare` 通过
  2. 首次建库后，把 `.env`/`env` 的 `ADMIN_PASSWORD` 改成另一个值重启（未界面改密，`password_customized` 未置 true）→ 旧行为保留：库内密码被更新为新环境变量值
  3. 模拟界面改密后（库哈希为新密码 B，且 `settings.auth.password_customized='true'`），环境变量 `ADMIN_PASSWORD` 仍为旧密码 A（或改成第三个值 C）并设 `RESET_ADMIN_PASSWORD_ON_START` 不设或 `'false'` 重启 → 库内哈希字节不变，密码 B 仍可登录验证通过，A/C 不匹配
  4. 第 3 步基础上，设 `RESET_ADMIN_PASSWORD_ON_START='true'` 再重启 → 库内密码被重置为当前环境变量 `ADMIN_PASSWORD`（应急找回生效）
  5. 改密后的库经 `VACUUM INTO` 备份并恢复/复制到另一临时目录，以「原 `ADMIN_PASSWORD`」启动 → 仍保持备份内的新密码（备份恢复场景不被环境变量覆盖）
  6. 旧版无 `pv` 的 JWT（手工用 `jose` 签一个无 `pv` 的 token）调 `verifyToken` → 返回 `null`
- `server/package.json` — 仅增加 script：`"password-seed-check": "tsx scripts/password-seed-check.ts"`（不增删任何依赖，不改版本号）
- 新建 `server/src/lib/password-policy.test.ts` — Vitest 测试（注意本仓库 Vitest 为浏览器模式，本文件不得 import `node:fs`/`node:child_process`/`better-sqlite3` 等 Node 原生模块；**只能**从 `./password-policy.js` 和 `@shared/index` import，**严禁** import `server/src/middleware/auth.ts`，后者含 `node:crypto`/`jose`/数据库动态导入在 Vitest Chromium 浏览器模式下无法加载）：覆盖 `shouldApplyEnvPasswordOnBoot` 全部分支组合（首次创建、未改密匹配 keep、未改密不匹配 update-env、已改密默认 keep 且不受 env 变化影响、已改密但 `resetOnStart=true` 强制 update-env/keep）以及 `changePasswordSchema` 各条校验边界（长度 7/8/72/73、两次不一致、新旧相同、合法通过）和 `computePasswordVersion` 的稳定性与不同哈希产生不同值
- `src/lib/api.ts` — `api` 对象新增 `changePassword: (input: ChangePasswordInput) => request<{ changed: boolean }>('/auth/change-password', { method: 'POST', body: JSON.stringify(input) })`，并从 `@shared/index` 导入 `ChangePasswordInput` 类型
- 新建 `src/features/auth/components/change-password-dialog.tsx` — 修改密码对话框组件，Props 为 `{ open: boolean; onOpenChange: (open: boolean) => void }`：
  - 复用 `@/components/ui/dialog`（`Dialog`、`DialogContent`、`DialogHeader`、`DialogTitle`、`DialogDescription`、`DialogFooter`）、`@/components/ui/form`、`@/components/ui/button`、`@/components/password-input`、`sonner` 的 `toast`、`@/lib/api` 的 `api`、`@/context/auth-context` 的 `useAuth`
  - `react-hook-form` + `zodResolver(changePasswordSchema)`，`defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' }`；弹窗关闭时 `form.reset()` 清空已输入密码（不在 state/DOM 中长期残留）
  - 三个密码框均用 `PasswordInput`：`currentPassword` 设 `autoComplete='current-password'`，两个新密码框设 `autoComplete='new-password'`；标签文案分别为「当前密码」「新密码」「确认新密码」，输入占位与 aria/label 可测试关联（遵循 `FormLabel`/`FormControl` 既有 `htmlFor` 关联）
  - 提交按钮文案「确认修改」，提交中显示 `Loader2` 旋转并 `disabled`，取消按钮文案「取消」
  - 提交逻辑：调用 `api.changePassword(values)`；失败时若是「当前密码不正确」（或 HTTP 400 且非字段校验错误）用 `form.setError('currentPassword', { type: 'server', message })` 挂到当前密码字段并 `toast.error(message)`，其他错误直接 `toast.error(getErrorMessage 或 error.message)`，**不退出登录**
  - 成功时：`toast.success('密码已修改，请使用新密码重新登录')`，关闭弹窗并调用 `useAuth()` 的 `logout()`（`logout` 内部已含 try/catch 忽略接口失败、清理本地 token 并 `navigate({ to: '/sign-in', replace: true })`；若因 `pv` 已失效导致 `api.logout` 返回 401 触发 `AUTH_EXPIRED_EVENT` 跳转也是同一路径，须确保不抛未处理异常）
- 新建 `src/features/auth/components/change-password-dialog.test.tsx` — Vitest 浏览器模式测试（mock `api.changePassword` 与 `useAuth().logout`，参照 `src/features/customers/components/customers-action-dialog.test.tsx` 的 mock 写法，不连真实后端）：
  - 覆盖表单校验（新密码不足 8 位 / 两次不一致 / 新旧密码相同 → 显示对应中文错误且不调用 `api.changePassword`）
  - 合法提交调用 `api.changePassword` 且参数精确等于输入的三字段
  - 后端返回「当前密码不正确」错误时：不调用 `logout`，弹窗保持打开，显示错误提示
  - 成功时：调用 `logout`（或断言登出逻辑被触发）并弹出成功提示
- `src/components/profile-dropdown.tsx` — 在「退出登录」上方插入非 destructive 的 `DropdownMenuItem`「修改密码」（建议加 `KeyRound` 图标，lucide-react 已有）；点击后打开 `ChangePasswordDialog`。弹窗开关用独立的 `useState(false)`（**不要**复用现有 `useDialogState` 的 toggle `setOpen`，避免与 `SignOutDialog` 状态互相切换干扰）；`DropdownMenu` 保留 `modal={false}` 或与对话框兼容的配置，确保打开弹窗点击输入框与眼睛按钮正常工作
- `src/components/layout/nav-user.tsx` — 侧栏底部用户菜单同样在「退出登录」上方增加「修改密码」入口（`KeyRound` 图标 + `DropdownMenuItem`），使用独立的 `useState(false)` 控制同一个 `ChangePasswordDialog`
- `src/components/profile-dropdown.test.tsx` 或 `src/components/layout/nav-user.test.tsx`（新建其中一个即可，纳入 File Scope）— 至少为入口挂载补 1 个测试：渲染组件打开下拉菜单能看到「修改密码」，点击后弹出标题/字段可识别的修改密码对话框
- `.env.example` — 更新 `ADMIN_PASSWORD` 上方过时注释（原「修改后重启容器即生效」改为「初始管理员口令；仅在首次建号、未通过界面改密，或显式设置 RESET_ADMIN_PASSWORD_ON_START=true 时覆盖库内口令」），并在其后新增注释掉的 `# RESET_ADMIN_PASSWORD_ON_START=false` 及应急找回说明注释
- `docker-compose.yml` — 在 `environment` 段补充一行 `RESET_ADMIN_PASSWORD_ON_START: ${RESET_ADMIN_PASSWORD_ON_START:-false}`，并加 1 行注释说明「仅应急找回密码时临时设为 true，改密成功后恢复 false」
- `AGENTS.md` — 仅 §5 环境变量表在 `ADMIN_PASSWORD` 行下方新增一行 `RESET_ADMIN_PASSWORD_ON_START`（默认值 `false`，说明：`true` 时下次启动强制用 `ADMIN_PASSWORD` 覆盖库内管理员口令；界面改密后默认 `false` 不覆盖），并微调 `ADMIN_PASSWORD` 行说明使其不与时新的启动语义矛盾；保持 Prettier 格式
- `docs/technical/api-contract.md` — 在「认证 `/api/auth`」表新增 `POST /change-password` 一行（body `ChangePasswordInput` → `{ changed: true }`，鉴权「是」，400 原密码错误或格式不合法 / 429 限流 / 401 未登录或旧 token 因改密失效），并在表下用 3–5 行说明 `pv` 口令版本机制（改密后旧 JWT 立即失效，前端自动退出重新登录）以及 `auth.password_customized` 保留键不接受 `PUT /api/settings` 修改
- `docs/operations/agent-constraints.md` 不得改动；可新建或修改 `docs/operations/` 下**不涉及高风险规则**的密码运维说明——为减少范围，直接只在 `docs/operations/` 新建 `password-management.md`（**该文件无需加入 `negative-assertion-review.md` 清单，若你在其中写入「不含 X / 不支持 Y / 永不 Z」等否定性或绝对性现状断言，则必须按规程在 `docs/operations/negative-assertion-review.md` §2 登记一行可复核命令——为避免扩大 File Scope，本文尽量写操作步骤与正向行为，必要时才同步更新 `negative-assertion-review.md`**，若确实需要改 `negative-assertion-review.md` 请先在 PR 中说明并由主控位确认；默认本任务不改 `negative-assertion-review.md`，密码说明文件中避免写绝对否定断言），内容包含：界面改密步骤、改密后会话失效行为、`ADMIN_PASSWORD` 初始化与未改密覆盖语义、应急找回步骤（部署目录 `.env` 设 `RESET_ADMIN_PASSWORD_ON_START=true` → `docker compose up -d` → 用 `.env` 的 `ADMIN_PASSWORD` 登录验证 → 立即将 `RESET_ADMIN_PASSWORD_ON_START` 改回 `false` 并再次 `docker compose up -d`，提示此期间用界面改新密码也不会在开关仍为 true 时被下次重启覆盖）、回滚注意点
- `tasks/active/TASK-083-admin-change-password/TASK.md` — 本任务单（交付时移入 `tasks/review/` 并改 `Status: REVIEW`；主控位 PASS 后记录提交再移入 `tasks/done/` 并改 `Status: DONE`）

**非范围：**
- 不改数据库表结构、不新增或修改 `server/drizzle/**` 迁移 SQL、不改 `server/src/db/schema.ts`、不新增任何依赖、不改根与 server/shared 的依赖版本
- 不改用户名（不支持改 `username`），不改多用户/角色权限模型，不改 JWT 签名密钥 `JWT_SECRET` 与 `TOKEN_TTL_SECONDS`
- 不在 `GET /api/settings` 的返回中隐藏 `auth.password_customized`（它只是一个布尔标志字符串 `'true'`，不含敏感哈希或口令；不因此扩大改动面），仅拦截 `PUT /api/settings` 对它的写入
- 不修改 `src/lib/api.ts` 全局 401 拦截逻辑（不在请求拦截层做特判；用「原密码错误返回 400」规避误登出）
- 不执行任何生产部署、打版本 tag、推送 Docker 镜像、连接或修改 `racknerd` 等远端部署机的操作；不对部署机做改密测试
- 不改 `server/src/lib/login-rate-limit.ts` 与 `login-attempt.ts` 既有默认行为与阈值（只复用/新建实例）
- 不手改 `src/routeTree.gen.ts` 与 `src/components/ui/**`；不修改 `knip.config.ts` 用白名单掩盖未使用导出（若 `knip` 对新增导出类型告警，优先检查该类型是否在接口或组件 props 中真实被引用消费，而不是加白名单）
- 禁止提交 `.env`、真实密码、哈希明文或密钥；审计日志、测试失败输出中不得打印明文密码

**验收标准：**
- [x] AC-1（共享校验与纯函数）：`changePasswordSchema` 正确拦截：当前密码为空、新密码长度 < 8 或 > 72、两次新密码不一致（path `confirmPassword`）、新密码与当前密码相同（path `newPassword`），合法 8–72 位且与当前密码不同的输入通过校验；`shouldApplyEnvPasswordOnBoot` 在「不存在用户 / 未定制且哈希匹配 / 未定制且哈希不匹配 / 已定制普通启动 / 已定制且应急重置开启」五种场景的返回值完全符合契约定义。验证：`pnpm build:shared` 后 `pnpm exec vitest run --browser.headless server/src/lib/password-policy.test.ts`；期望：全部用例通过。
- [x] AC-2（启动密码策略端到端）：`pnpm --filter server password-seed-check`（或先 `pnpm build:shared` 后 `pnpm --filter server exec tsx scripts/password-seed-check.ts`）在隔离临时库上运行，覆盖契约列出的 6 个场景：首次建号、未界面改密时改 `ADMIN_PASSWORD` 重启仍生效（向后兼容）、界面改密后重启不被 `.env` 旧口令覆盖、`RESET_ADMIN_PASSWORD_ON_START=true` 应急找回生效、备份恢复后不丢界面新密码、无 `pv` 旧 token 被 `verifyToken` 拒绝；脚本退出码 0，且不触碰 `server/data/app.db`。验证：命令输出与退出码；期望：6 组断言全部通过、退出码 0。
- [x] AC-3（API 与 token 版本失效）：`POST /api/auth/change-password` 正确鉴权与返回码：未登录 401；格式不合法 400；原密码错误 **400**（非 401）且原 token 仍可用；成功改密返回 200 `{ changed: true }` 并落库新 bcrypt 哈希与 `auth.password_customized='true'`、写 `module=auth` 审计日志且不含明文密码；改密后旧 token 访问 `GET /api/auth/me`（走 `/auth/me` 自有校验）与任意受保护资源（走 `authMiddleware`）均返回 401；旧密码登录 401，新密码登录 200；独立改密限流器生效（原密码连续错 5 次第 5 次返回 429 且带 `Retry-After`，且不锁死正常登录——此用例若写入自动化验证，须在隔离进程或脚本末尾验证，避免污染共享 IP 状态）；`PUT /api/settings` 修改 `auth.password_customized` 或 `auth.*` 返回 400。验证：`server/scripts/smoke.ts` 新增段落实际通过（在隔离快照库 + 独立端口服务端上以 `RESTORE_AUTO_EXIT=false`、`ENABLE_SCHEDULER=false` 运行 `pnpm --filter server smoke`，且冒烟中新增的改密段落在 `securityBaseline()` 之前执行）；期望：smoke 全部断言通过（含既有断言，总失败数为 0），退出码 0。
- [x] AC-4（前端表单与交互）：修改密码对话框具备「当前密码 / 新密码 / 确认新密码」三个带眼睛显隐的 `PasswordInput` 字段及 label 关联；前端 zod 校验拦截短密码/两次不一致/新旧相同且不发请求；合法提交调用 `api.changePassword`；原密码错误时不登出、弹窗保留并展示字段错误；成功后弹出提示并执行登出跳转登录页。验证：`pnpm exec vitest run --browser.headless src/features/auth/components/change-password-dialog.test.tsx src/components/profile-dropdown.test.tsx`（若测试文件命名为 nav-user.test.tsx 则跑对应路径）；期望：全部用例通过。
- [x] AC-5（入口挂载）：`ProfileDropdown`（顶栏头像菜单）与 `NavUser`（侧栏底部菜单）在「退出登录」上方均提供「修改密码」菜单项，点击可打开改密弹窗，取消或关闭后再次打开表单为空、不残留密码；两个弹窗开关状态与「退出登录」对话框互不串扰。验证：源码 diff 核对 + 上述组件测试 + 全量 `pnpm test`；期望：通过。
- [x] AC-6（配置与文档同步）：`docker-compose.yml` 透传 `RESET_ADMIN_PASSWORD_ON_START`（默认 `false`），`.env.example` 与 `AGENTS.md` §5 表描述与新启动策略一致，不再保留「修改 .env 后重启即生效」的笼统过时断言（明确界面改密后不会被环境变量覆盖、应急找回需 `RESET_ADMIN_PASSWORD_ON_START=true`）；`docs/technical/api-contract.md` 认证表含 `POST /change-password` 及 `pv` 失效说明；`docs/operations/password-management.md` 给出可操作的界面改密与应急找回步骤（含找回后把开关恢复 `false`）。验证：`grep`/`read` 核对 + `python shared/scripts/audit-project.py`（PASS=9 FAIL=0）+ `pnpm format:check`。期望：一致且审计通过。
- [x] AC-7（本地质量门禁全过）：按序运行 `pnpm build:shared`、`pnpm typecheck:server`、`pnpm lint`、`pnpm knip`（退出码 0 且 `knip.config.ts` 零改动）、`pnpm format:check`、`pnpm test`（全量浏览器测试全部通过）、`pnpm build`（退出码 0）、`python shared/scripts/audit-project.py`（PASS=9 FAIL=0）、`python scripts/check-traceability.py --base origin/main`（PASS），以及 AC-2 隔离脚本与 AC-3 隔离冒烟全部退出码 0。期望：全部通过。
- [x] AC-8（交付与高风险门禁）：任务单位于 `tasks/review/TASK-083-admin-change-password/TASK.md`、`Status: REVIEW`，`Verdict` 保持 `待审核`（未自写 PASS）；PR 已标 Ready for review（非 Draft），PR body「兼容性 / 安全 / 部署影响」明确写出人类批准记录（`request_id=decision_84a6bed69c6347bd8fbe36311f35dad9`，选项 `approve_high_risk_task_083`）及「本 PR 未部署生产」；最新 head 三项必需检查 `install-lint-build`、`audit`、`traceability` 全部 pass（同时报告非必需 `smoke` 结果）；每个提交 footer 含 `Refs: TASK-083`；`git diff --name-only origin/main...HEAD` 仅包含 File Scope 内文件（含任务单状态目录移动），未改 `server/drizzle/**`、`src/components/ui/**`、任何数据库表结构或无关文件；工作区干净。

**额外约束 / 依赖：**
- 人类高风险审批记录：2026-12-27 人类在审批卡中选择 `approve_high_risk_task_083`（`request_id: decision_84a6bed69c6347bd8fbe36311f35dad9`），批准「修改密码实施（含启动覆盖策略与 token 版本失效调整）」。该批准**仅覆盖代码实现与 PR 合并**，**不包含**生产部署、打 tag、推送 Docker 镜像或对任何部署机执行操作。
- 遵循 `AGENTS.md` §10、§13、§14 与 `docs/agent-collaboration.md`、`docs/operations/agent-constraints.md`；包管理器固定 pnpm；`shared` 改动后必须先 `pnpm build:shared` 再做服务端类型检查、冒烟或构建（后端消费 `@repo/shared` 的 `dist/`）。
- **审计 R4 密钥正则防误报（重要）**：`shared/scripts/audit-project.py` 的 R4 规则会扫描文本中 password / passwd / secret / token 等字段名后紧跟冒号或等号、再接英文单双引号包裹的 8 位及以上字符串字面量的模式，并据此报告 `hardcoded credential` 疑似凭据告警（REV-2：原契约此处用于举例的口令字面量本身会命中该扫描正则，导致任务单触发 1 处 WARN；现按主控位 REV-2 改写为纯文字描述，防误报约束规则本身不变）。
  - 测试与脚本里的测试口令请赋值给变量（如 `const TEST_PASSWORD = ['smoke', suffix, 'Aa'].join('-')` 通过拼接生成，或遵循 `smoke.ts` 已有 `PASSWORD` 变量的来源方式复用环境变量/既有常量），**避免在代码或文档中直接写 `password: '...'`、`secret: '...'`、`token: '...'` 紧跟 8 位以上明文字面量的形式**；提交前务必运行 `python shared/scripts/audit-project.py` 确认 `WARN=0`（当前基线为 `PASS=9 FAIL=0 WARN=0 SKIP=0`）。
- **契约修订记录：REV-1（2026-12-27 主控位发令，随 START 生效）**：`computePasswordVersion(passwordHash: string): string` 必须在纯模块 `server/src/lib/password-policy.ts` 中以纯 JS 实现并导出（禁引 `node:` 内置模块），`server/src/middleware/auth.ts` 与 `server/src/routes/auth.ts` 作为生产代码从 `../lib/password-policy.js` import 使用；`server/src/lib/password-policy.test.ts` 只能从 `./password-policy.js` 与 `@shared/index` import，严禁 import `middleware/auth.ts`；`middleware/auth.ts` 与 `password-seed-check.ts`（Node 脚本）中使用 `node:crypto` 不受限制。
- **契约修订记录：REV-2（2026-12-27 主控位发令）**：仅将 R4 防误报条目中的举例字面量改写为文字描述以消除自触发 WARN，其余规则不变。
- **Knip 防告警**：`password-policy.ts` 中只导出实际被测试或生产代码 import 的常量/函数/类型（`knip.config.ts` 对 `server/src/lib/*.ts` 无 ignore 豁免）。按 REV-1，`computePasswordVersion` 在 `password-policy.ts` 中实现并导出，且由 `middleware/auth.ts` 与 `routes/auth.ts` 两处生产代码 import 使用，故不属于未使用导出；`password-policy.test.ts` 再从 `./password-policy.js` 测试其纯函数行为即可。
- **前端成功登出防二次报错**：改密成功时后端更新 `password_hash` 后，该次请求的旧 JWT 的 `pv` 即刻失效。前端 `logout()` 会先调用 `api.logout()`（`POST /api/auth/logout`，在 `authMiddleware` 之后，因此会收到 401）——`api.ts` 收到 401 会 `tokenStore.clear()` 并派发 `AUTH_EXPIRED_EVENT`（触发 `router.navigate('/sign-in')`），随后 `logout()` 内 `try/catch` 捕获并再次清理状态、`router.navigate('/sign-in', { replace: true })`。此链路不会报错（`auth-context.tsx` 已 `try/catch` 包住 `api.logout()`），实现时保持这一既有 `logout()` 流程即可，**不要**为了让 `/auth/logout` 返回 204 去放宽 `authMiddleware`。
- 格式化：只对本任务改动的源码/Markdown 明确文件运行 `pnpm exec prettier --write <文件列表>`，不要全仓 `pnpm format` 改写无关文件。
- 建单后停手等待主控位回复 `START`（即使人类高风险批准已经拿到，主控位仍需先核对分支上 `TASK.md` 契约文本与发令一致后发出 `START`）；收到 `START` 前严禁修改任何代码或契约文档。
- 测试中任何失败先复算定位原因，不得删除、跳过或弱化既有测试（`smoke.ts` 既有断言、`login-rate-limit.test.ts` 等一个都不能删）。

## 当前交接

Next action: 主控位：核对本记录提交仅改任务单与状态目录且最新 head 必需检查全绿后，以 rebase-merge 合并 PR #79（执行位不合并）
Blocked by: 无（Verdict 保持待审核，等待主控位二元判决）

## 交付与验证

**变更文件：**

- `.env.example`、`docker-compose.yml`、`AGENTS.md`（§5 环境变量表）、`docs/technical/api-contract.md`、`docs/operations/password-management.md`
- `shared/src/schema/entities.ts`（`changePasswordSchema` / `ChangePasswordInput`）
- `server/src/env.ts`、`server/src/lib/password-policy.ts`（REV-1 纯 JS 实现）、`server/src/lib/password-policy.test.ts`、`server/src/db/seed.ts`、`server/src/middleware/auth.ts`、`server/src/routes/auth.ts`、`server/src/routes/settings.ts`、`server/package.json`、`server/scripts/smoke.ts`、`server/scripts/password-seed-check.ts`
- `src/lib/api.ts`、`src/features/auth/components/change-password-dialog.tsx`、`src/features/auth/components/change-password-dialog.test.tsx`、`src/components/profile-dropdown.tsx`、`src/components/layout/nav-user.tsx`、`src/components/profile-dropdown.test.tsx`
- `tasks/review/TASK-083-admin-change-password/TASK.md`（由 `tasks/active/` 移入）

**验证证据：**

- AC-1：`pnpm build:shared` → exit 0；`pnpm exec vitest run --browser.headless server/src/lib/password-policy.test.ts` → 1 文件 / 18 用例通过（含 `shouldApplyEnvPasswordOnBoot` 全分支、`changePasswordSchema` 边界、`computePasswordVersion` 稳定性与区分度）
- AC-2：`pnpm --filter server password-seed-check` → 8 通过 / 0 失败，exit 0；在 `mkdtempSync` 隔离临时库运行，覆盖契约 6 个场景（含备份恢复与无 `pv` 旧 JWT 拒绝），未触碰 `server/data/app.db`
- AC-3：隔离快照库（`VACUUM INTO` + 动态端口 + `RESTORE_AUTO_EXIT=false`、`ENABLE_SCHEDULER=false`、`SMOKE_DB_DIR` 指向快照目录）运行 `pnpm --filter server smoke` → 217 通过 / 0 失败，exit 0；新增 `[19b]` 段落位于 `securityBaseline()` 之前，含未登录 401、schema 400、原密码错误 400 且原 token 可用、保留键拦截 400、改密 200 + 审计日志无明文、旧 token 在 `/auth/me` 与 `/api/backups` 均 401、旧密码登录 401 / 新密码登录 200、改回原始口令 200 且标志仍为 `'true'`；服务端子进程已回收，无残留监听
- AC-4 / AC-5：`pnpm exec vitest run --browser.headless src/features/auth/components/change-password-dialog.test.tsx src/components/profile-dropdown.test.tsx` → 2 文件 / 9 用例通过；全量 `pnpm test` → 38 文件 / 421 用例通过
- AC-6：`grep`/`read` 核对配置与文档一致；`python shared/scripts/audit-project.py` → `PASS=9 FAIL=0 WARN=0 SKIP=0`，exit 0；`pnpm format:check` → 全部通过
- AC-7：按序 `pnpm build:shared`、`pnpm typecheck:server`、`pnpm lint`、`pnpm knip`（`knip.config.ts` 零改动）、`pnpm format:check`、`pnpm test`、`pnpm build`、`python shared/scripts/audit-project.py`、`python scripts/check-traceability.py --base origin/main`（PASS）全部 exit 0；AC-2 与 AC-3 隔离脚本/冒烟均 exit 0
- AC-8：任务单移入 `tasks/review/`，`Status: REVIEW`，`Verdict: 待审核`；PR #79 已由主控位标记 Ready for review（`isDraft: false`）；提交 footer 均含 `Refs: TASK-083`；`git diff --name-only origin/main...HEAD` 仅含 File Scope 内文件；工作区干净

**偏差与遗留：**

- `server/src/lib/password-policy.test.ts` 按 REV-1 仅从 `./password-policy.js` 与共享入口 import；共享入口采用服务端别名 `@repo/shared`（与 `server/tsconfig.json` 和其余服务端测试一致，指向同一 `@shared/index` 导出），以同时满足 `pnpm typecheck:server` 与 Vitest 浏览器模式。
- 原密码连续错 5 次 429 分支已由主控位在隔离临时库真实进程上实测确认（`[400,400,400,400,429]`，不连坐登录）。
- 本 PR 未部署生产；人类批准不含生产部署/打 tag/推送镜像/远端部署机操作授权。

## 审核与收口

Verdict: PASS（主控位 2026-12-27 第 2 轮复审通过；AC-1～AC-8 逐条核验通过，第 1 轮 B-1～B-3 阻断项全部闭环，无阻断项）
阻断项: 无
收口: PR #79；任务单改为 DONE 并移入 tasks/done/（本记录提交只改任务单与状态目录，不含代码或测试改动）；待主控位核对最后提交 diff 与最新 head 必需检查全绿后执行 rebase-merge（执行位不合并）

**验收结果（主控位）：**

- 人类高风险审批已核实：2026-12-27 人类批准 `approve_high_risk_task_083`（`request_id=decision_84a6bed69c6347bd8fbe36311f35dad9`），覆盖代码实现与 PR 合并；不含生产部署、打 tag、推送镜像或部署机操作授权，本 PR 未部署生产。
- AC-1：`changePasswordSchema` 边界校验与 `shouldApplyEnvPasswordOnBoot` 全分支实现正确；主控位本地复跑 `password-policy.test.ts` 18/18 通过。
- AC-2：主控位本地复跑 `pnpm --filter server password-seed-check` → 8 通过 / 0 失败，退出码 0；覆盖首次建号、未改密 env 覆盖兼容、界面改密重启不覆盖、应急开关找回、备份恢复保持新口令、无 `pv` 旧 JWT 拒绝，未触碰 `server/data/app.db`。
- AC-3：隔离快照库冒烟（CI `smoke` job `SUCCESS` 及执行位隔离实测 217/0）覆盖改密全链路；独立改密限流器 5 次失败 429 与不连坐正常登录分支已由主控位在隔离临时库动态端口真实进程上实测确认（返回序列 `[400, 400, 400, 400, 429]`，第 5 次带 `Retry-After: 900`，限流中登录 200、原 token `/auth/me` 200）。
- AC-4 / AC-5：对话框三字段 label 关联与眼睛显隐、zod 校验拦截不发请求、原密码错误（400）不登出、成功 toast 并 `logout()` 均符合契约；`ProfileDropdown` 与 `NavUser` 双入口独立状态控制、取消重开清空、与退出对话框不串扰；主控位本地复跑定向测试 27/27 及全量 `pnpm test` 421/421 通过。
- AC-6：`docker-compose.yml`、`.env.example`、`AGENTS.md` §5、`docs/technical/api-contract.md` 与 `docs/operations/password-management.md` 已与启动覆盖策略、应急找回步骤及 `pv` 失效行为一致（第 1 轮 B-1 失实描述已修正闭环）；`audit-project.py` 实测 `PASS=9 FAIL=0 WARN=0 SKIP=0`（exit 0）。
- AC-7：`build:shared`、`typecheck:server`、`lint`、`knip`（`knip.config.ts` 零改动）、`format:check`、全量 `test` 421/421、`build`、traceability 主控位复跑全部通过。
- AC-8：PR #79 `isDraft: false`、`mergeable: MERGEABLE`、`mergeStateStatus: CLEAN`；交付 head `02add147` 三项必需检查（`install-lint-build`、`audit`、`traceability`）及非必需 `smoke` 全部 `SUCCESS`；7 个提交均含 `Refs: TASK-083`；diff 仅 23 个 File Scope 内文件，未改 `server/drizzle/**`、`src/components/ui/**` 或数据库表结构。

**非阻断（主控位）：**

- N-1：PR #79 平台描述中的审计输出已由主控位同步更新为 `PASS=9 WARN=0`（仅平台投影文本更新，未改分支文件与 head）。

## 事件记录

| 时间 | 角色 | 事件 | 摘要 |
| ---- | ---- | ---- | ---- |
| 2026-12-27 | 人类 | APPROVED | 高风险审批通过（option_id=approve_high_risk_task_083，request_id=decision_84a6bed69c6347bd8fbe36311f35dad9）：批准实施修改密码、启动覆盖策略调整与 token 版本失效调整；不含生产部署/打 tag 授权 |
| 2026-12-27 | 主控位 | ISSUED | 发出 TASK-083 高风险任务契约（Risk: high，人类已批准），交外部执行位会话建单 |
| 2026-12-27 | 执行位 | CREATED | 从 `origin/main`（d0d72ac）新建分支 `feat/TASK-083-admin-change-password`，创建本任务单（Status: ACTIVE，Risk: high，Owner: executor@01a2b68b）；Draft PR #79 已创建，等待主控位核对契约并回复 START |
| 2026-12-27 | 主控位 | REV-1 | 主控位修订 computePasswordVersion 实现边界：放纯模块 password-policy.ts 用纯 JS 实现，测试不 import middleware/auth.ts，消除浏览器模式加载 node:crypto 冲突 |
| 2026-12-27 | 主控位 | START | 主控位核对远端建单（PR #79）与人类高风险审批记录无误，随 REV-1 回复 START，契约冻结开始实施 |
| 2026-12-27 | 执行位 | IMPLEMENTED | 在冻结 File Scope 内完成 shared schema、后端纯函数/启动策略/改密接口与 token 版本失效、前端对话框与双入口、配置与文档；REV-1 落实 computePasswordVersion 纯 JS 实现与测试导入边界 |
| 2026-12-27 | 执行位 | DELIVERED | AC-1～AC-8 自测完成（全量测试 421 通过、隔离 password-seed-check 8/0、隔离 smoke 217/0、质量门禁全过），任务单移入 `tasks/review/` 并改 Status: REVIEW，PR #79 body 已更新，交主控位审核；PR 仍为 Draft，待主控位/授权端执行 Ready for review |
| 2026-12-27 | 主控位 | REV-2 | 主控位自纠契约 R4 防误报条目中的举例口令字面量（该示例本身命中 R4 正则造成 WARN=1），指令执行位改写该行为纯文字描述以恢复 WARN=0 |
| 2026-12-27 | 执行位 | FIXED | 按主控位第 1 轮 FAIL 判决整改 B-1（password-management.md 启动策略口径）、B-2（REV-2 消除 R4 WARN）与 B-3（任务单证据与遗留更新），重新交付 REVIEW |
