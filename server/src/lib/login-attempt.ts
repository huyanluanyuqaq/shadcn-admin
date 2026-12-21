import type { LoginRateLimiter } from './login-rate-limit.js'

/**
 * 登录尝试编排（TASK-076 AC-1）。
 *
 * 把「限流检查 → 用户查询 → 口令校验 → 失败计数 / 成功清零」的顺序固定在本模块：
 * 被限流的请求在 `verifyPassword` 之前返回，因此不会执行 bcrypt，也不会触发成功回调
 * （即不写登录成功日志）。依赖全部注入，便于单元测试断言调用顺序与次数。
 */

export type LoginFailureReason = 'unknown-user' | 'bad-password'

export type LoginAttemptDeps<TUser extends { passwordHash: string }> = {
  limiter: LoginRateLimiter
  findUser(username: string): TUser | undefined
  verifyPassword(password: string, passwordHash: string): boolean | Promise<boolean>
  onFailure(username: string, reason: LoginFailureReason): void
  onSuccess(username: string): void
}

export type LoginAttemptOutcome<TUser> =
  | { status: 'limited'; retryAfterSeconds: number }
  | { status: 'unauthorized' }
  | { status: 'success'; user: TUser }

export async function attemptLogin<TUser extends { passwordHash: string }>(
  deps: LoginAttemptDeps<TUser>,
  input: { ip: string; username: string; password: string },
): Promise<LoginAttemptOutcome<TUser>> {
  const gate = deps.limiter.check(input.ip)
  if (!gate.allowed) {
    return { status: 'limited', retryAfterSeconds: gate.retryAfterSeconds }
  }

  const user = deps.findUser(input.username)
  if (!user) {
    deps.onFailure(input.username, 'unknown-user')
    return recordFailure(deps.limiter, input.ip)
  }

  const verified = await deps.verifyPassword(input.password, user.passwordHash)
  if (!verified) {
    deps.onFailure(input.username, 'bad-password')
    return recordFailure(deps.limiter, input.ip)
  }

  deps.limiter.reset(input.ip)
  deps.onSuccess(input.username)
  return { status: 'success', user }
}

function recordFailure(
  limiter: LoginRateLimiter,
  ip: string,
): LoginAttemptOutcome<never> {
  const after = limiter.recordFailure(ip)
  if (!after.allowed) {
    return { status: 'limited', retryAfterSeconds: after.retryAfterSeconds }
  }
  return { status: 'unauthorized' }
}
