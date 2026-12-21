/**
 * 登录失败限流（TASK-076 AC-1）。
 *
 * 纯内存实现：按来源 IP 记录窗口内的失败时间戳，不依赖数据库或框架，
 * 时钟可注入，便于单元测试。默认阈值集中定义在本文件，路由只消费本模块。
 *
 * 语义（与 AC-1 对应）：
 * - 窗口内失败次数达到阈值后，该次失败即返回限流（调用方转 429 + Retry-After）；
 * - 之后窗口内的任何请求（含正确口令）都被拒绝，直到最早一次失败滑出窗口；
 * - 成功登录调用 `reset` 清零。
 */

export const LOGIN_RATE_LIMIT = {
  /** 失败计数窗口：15 分钟 */
  windowMs: 15 * 60 * 1000,
  /** 窗口内允许的失败次数上限 */
  maxFailures: 5,
} as const

export type LoginRateLimitOptions = {
  windowMs?: number
  maxFailures?: number
  now?: () => number
}

export type LoginRateLimitDecision =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number }

export type LoginRateLimiter = {
  /** 请求进入时检查是否已被限流（不得执行口令校验） */
  check(ip: string): LoginRateLimitDecision
  /** 记录一次认证失败；返回记录后的状态（达到阈值时即拒绝） */
  recordFailure(ip: string): LoginRateLimitDecision
  /** 成功登录后清零该 IP 的失败计数 */
  reset(ip: string): void
}

export function createLoginRateLimiter(
  options: LoginRateLimitOptions = {},
): LoginRateLimiter {
  const windowMs = options.windowMs ?? LOGIN_RATE_LIMIT.windowMs
  const maxFailures = options.maxFailures ?? LOGIN_RATE_LIMIT.maxFailures
  const now = options.now ?? Date.now

  if (!(windowMs > 0)) throw new Error('登录限流窗口必须为正数')
  if (!(maxFailures > 0)) throw new Error('登录限流阈值必须为正数')

  const failures = new Map<string, number[]>()

  /** 取窗口内的失败时间戳，顺带清掉过期记录与空条目 */
  function recent(ip: string): number[] {
    const current = now()
    const kept = (failures.get(ip) ?? []).filter((at) => current - at < windowMs)
    if (kept.length === 0) failures.delete(ip)
    else failures.set(ip, kept)
    return kept
  }

  /** 距最早一次失败滑出窗口的秒数（向上取整，至少 1） */
  function retryAfterSeconds(list: number[]): number {
    const current = now()
    return Math.max(1, Math.ceil((list[0] + windowMs - current) / 1000))
  }

  return {
    check(ip) {
      const list = recent(ip)
      if (list.length >= maxFailures) {
        return { allowed: false, retryAfterSeconds: retryAfterSeconds(list) }
      }
      return { allowed: true }
    },

    recordFailure(ip) {
      const list = recent(ip)
      list.push(now())
      failures.set(ip, list)
      if (list.length >= maxFailures) {
        return { allowed: false, retryAfterSeconds: retryAfterSeconds(list) }
      }
      return { allowed: true }
    },

    reset(ip) {
      failures.delete(ip)
    },
  }
}
