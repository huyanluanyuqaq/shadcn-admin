import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { getConnInfo } from '@hono/node-server/conninfo'
import { Hono, type Context } from 'hono'
import { loginInputSchema } from '@repo/shared'
import { db } from '../db/index.js'
import { admins } from '../db/schema.js'
import { attemptLogin } from '../lib/login-attempt.js'
import { createLoginRateLimiter } from '../lib/login-rate-limit.js'
import { signToken, verifyToken, type AuthPayload } from '../middleware/auth.js'
import { writeLog } from '../services/logger.js'
import { publish } from '../services/notifications.js'

/** 注入到上下文的认证信息 */
type AuthEnv = { Variables: { auth: AuthPayload } }

export const authRoutes = new Hono<AuthEnv>()

/** 进程内登录失败限流（TASK-076 AC-1；阈值集中定义于 lib/login-rate-limit.ts） */
const loginRateLimiter = createLoginRateLimiter()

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

/** 登录：限流检查 → 校验密码 → 签发 JWT */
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

  const { token, expiresAt } = await signToken(outcome.user.username, outcome.user.id)
  return c.json({ token, username: outcome.user.username, expiresAt })
})

/** 登出：JWT 无状态，服务端仅记录日志，客户端丢弃 token */
authRoutes.post('/logout', async (c) => {
  const payload = c.get('auth') as AuthPayload | undefined
  if (payload) await writeLog('info', 'auth', `管理员登出（${payload.username}）`)
  return c.body(null, 204)
})

/** 当前登录者 */
authRoutes.get('/me', async (c) => {
  const header = c.req.header('authorization')
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null
  const payload = token ? await verifyToken(token) : null
  if (!payload) return c.json({ error: 'Unauthorized', message: '令牌无效或已过期' }, 401)
  return c.json({ username: payload.username })
})
