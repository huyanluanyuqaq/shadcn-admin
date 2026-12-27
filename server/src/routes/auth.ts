import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { getConnInfo } from '@hono/node-server/conninfo'
import { Hono, type Context } from 'hono'
import { changePasswordSchema, loginInputSchema } from '@repo/shared'
import { db } from '../db/index.js'
import { admins, settings } from '../db/schema.js'
import { attemptLogin } from '../lib/login-attempt.js'
import { createLoginRateLimiter } from '../lib/login-rate-limit.js'
import {
  ADMIN_PASSWORD_CUSTOMIZED_KEY,
  computePasswordVersion,
} from '../lib/password-policy.js'
import {
  authMiddleware,
  signToken,
  verifyStoredPasswordVersion,
  verifyToken,
  type AuthPayload,
} from '../middleware/auth.js'
import { writeLog } from '../services/logger.js'
import { publish } from '../services/notifications.js'

/** 注入到上下文的认证信息 */
type AuthEnv = { Variables: { auth: AuthPayload } }

export const authRoutes = new Hono<AuthEnv>()

/** 进程内登录失败限流（TASK-076 AC-1；阈值集中定义于 lib/login-rate-limit.ts） */
const loginRateLimiter = createLoginRateLimiter()

/** 改密专用限流（TASK-083）：与登录限流独立，避免改密输错连坐锁死登录 */
const changePasswordRateLimiter = createLoginRateLimiter()

/**
 * 来源 IP：优先真实连接地址。
 *
 * 不默认信任 `X-Forwarded-For`（可被客户端伪造，绕过按 IP 限流）；
 * 非 Node 适配器拿不到连接信息时，回退 `X-Real-IP` 或 `unknown`。
 */
function clientIp(c: Context<AuthEnv>): string {
  try {
    const info = getConnInfo(c)
    if (info.remote.address) return info.remote.address
  } catch {
    // 无连接信息（如测试适配器）：走回退
  }
  return c.req.header('x-real-ip')?.trim() || 'unknown'
}

/** 登录：限流检查 → 校验密码 → 签发 JWT（含口令版本 pv） */
authRoutes.post('/login', async (c) => {
  const parsed = loginInputSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    return c.json({ error: 'Bad Request', message: '用户名与密码不能为空' }, 400)
  }
  const { username, password } = parsed.data

  const outcome = await attemptLogin(
    {
      limiter: loginRateLimiter,
      findUser: (name) => db.select().from(admins).where(eq(admins.username, name)).get(),
      verifyPassword: (input, hash) => bcrypt.compare(input, hash),
      onFailure: (name, reason) => {
        void writeLog(
          'warn',
          'auth',
          reason === 'unknown-user'
            ? `登录失败：用户不存在（${name}）`
            : `登录失败：密码错误（${name}）`,
        )
      },
      onSuccess: (name) => {
        void writeLog('info', 'auth', `管理员登录成功（${name}）`)
        publish('security.user_login', {
          title: '管理员登录',
          message: `管理员 ${name} 登录成功`,
          data: { username: name },
        })
      },
    },
    { ip: clientIp(c), username, password },
  )

  if (outcome.status === 'limited') {
    c.header('Retry-After', String(outcome.retryAfterSeconds))
    return c.json({ error: 'Too Many Requests', message: '登录失败次数过多，请稍后重试' }, 429)
  }
  if (outcome.status === 'unauthorized') {
    return c.json({ error: 'Unauthorized', message: '用户名或密码错误' }, 401)
  }

  const { token, expiresAt } = await signToken(
    outcome.user.username,
    outcome.user.id,
    outcome.user.passwordHash
  )
  return c.json({ token, username: outcome.user.username, expiresAt })
})

/** 登出：JWT 无状态，服务端仅记录日志，客户端丢弃 token */
authRoutes.post('/logout', async (c) => {
  const payload = c.get('auth') as AuthPayload | undefined
  if (payload) await writeLog('info', 'auth', `管理员登出（${payload.username}）`)
  return c.body(null, 204)
})

/**
 * 修改管理员密码（TASK-083）。
 *
 * `authRoutes` 挂载在全局 `authMiddleware` 之前，因此显式挂载路由级中间件。
 * 原密码错误返回 400（绝不返回 401，避免前端 401 拦截误清空 token 强制登出）。
 */
authRoutes.post('/change-password', authMiddleware, async (c) => {
  const parsed = changePasswordSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    return c.json(
      { error: 'Bad Request', message: parsed.error.issues[0]?.message ?? '入参校验失败' },
      400
    )
  }
  const { currentPassword, newPassword } = parsed.data
  const auth = c.get('auth')
  const rateKey = `change-password:${clientIp(c)}`

  // 限流检查必须在 bcrypt 校验之前执行
  const gate = changePasswordRateLimiter.check(rateKey)
  if (!gate.allowed) {
    c.header('Retry-After', String(gate.retryAfterSeconds))
    return c.json(
      { error: 'Too Many Requests', message: '修改密码失败次数过多，请稍后重试' },
      429
    )
  }

  const id = Number(auth.sub)
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: 'Unauthorized', message: '令牌已失效，请重新登录' }, 401)
  }
  const user = db.select().from(admins).where(eq(admins.id, id)).get()
  if (!user || user.username !== auth.username) {
    return c.json({ error: 'Unauthorized', message: '令牌已失效，请重新登录' }, 401)
  }

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    const after = changePasswordRateLimiter.recordFailure(rateKey)
    void writeLog('warn', 'auth', `修改密码失败：当前密码不正确（${user.username}）`)
    if (!after.allowed) {
      c.header('Retry-After', String(after.retryAfterSeconds))
      return c.json(
        { error: 'Too Many Requests', message: '修改密码失败次数过多，请稍后重试' },
        429
      )
    }
    return c.json({ error: 'Bad Request', message: '当前密码不正确' }, 400)
  }

  changePasswordRateLimiter.reset(rateKey)
  const passwordHash = await bcrypt.hash(newPassword, 10)
  db.transaction((tx) => {
    tx.update(admins)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(admins.id, user.id))
      .run()
    tx.insert(settings)
      .values({ key: ADMIN_PASSWORD_CUSTOMIZED_KEY, value: 'true' })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: 'true', updatedAt: new Date() },
      })
      .run()
  })
  void writeLog('info', 'auth', `修改管理员密码成功（${user.username}）`)
  return c.json({ changed: true })
})

/** 当前登录者（TASK-083：同样核对 pv 与库内当前哈希，改密后旧 token 立即失效） */
authRoutes.get('/me', async (c) => {
  const header = c.req.header('authorization')
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null
  const payload = token ? await verifyToken(token) : null
  if (!payload) return c.json({ error: 'Unauthorized', message: '令牌无效或已过期' }, 401)
  if (!(await verifyStoredPasswordVersion(payload, computePasswordVersion))) {
    return c.json({ error: 'Unauthorized', message: '令牌已失效，请重新登录' }, 401)
  }
  return c.json({ username: payload.username })
})
