import { describe, expect, it } from 'vitest'
import {
  createLoginRateLimiter,
  LOGIN_RATE_LIMIT,
  type LoginRateLimitOptions,
} from './login-rate-limit.js'

/**
 * TASK-076 AC-1：登录失败限流（可注入时钟）。
 */

function setup(options: LoginRateLimitOptions = {}) {
  let now = 1_700_000_000_000
  const limiter = createLoginRateLimiter({ ...options, now: () => now })
  return {
    limiter,
    advance: (ms: number) => {
      now += ms
    },
  }
}

describe('登录失败限流', () => {
  it('默认窗口 15 分钟、阈值 5 次（集中定义）', () => {
    expect(LOGIN_RATE_LIMIT.windowMs).toBe(15 * 60 * 1000)
    expect(LOGIN_RATE_LIMIT.maxFailures).toBe(5)
  })

  it('阈值前放行，达到阈值即拒绝并给出 Retry-After', () => {
    const { limiter } = setup()

    for (let i = 0; i < LOGIN_RATE_LIMIT.maxFailures - 1; i++) {
      expect(limiter.check('1.1.1.1').allowed).toBe(true)
      expect(limiter.recordFailure('1.1.1.1').allowed).toBe(true)
    }

    const reached = limiter.recordFailure('1.1.1.1')
    expect(reached.allowed).toBe(false)
    if (reached.allowed) throw new Error('unreachable')
    expect(reached.retryAfterSeconds).toBe(15 * 60)

    const blocked = limiter.check('1.1.1.1')
    expect(blocked.allowed).toBe(false)
  })

  it('Retry-After 随窗口推进递减，窗口结束后恢复', () => {
    const { limiter, advance } = setup()
    for (let i = 0; i < 5; i++) limiter.recordFailure('ip')

    advance(5 * 60 * 1000)
    const blocked = limiter.check('ip')
    expect(blocked.allowed).toBe(false)
    if (!blocked.allowed) expect(blocked.retryAfterSeconds).toBe(10 * 60)

    advance(10 * 60 * 1000 + 1)
    expect(limiter.check('ip').allowed).toBe(true)
  })

  it('不同 IP 互不影响', () => {
    const { limiter } = setup()
    for (let i = 0; i < 5; i++) limiter.recordFailure('10.0.0.1')

    expect(limiter.check('10.0.0.1').allowed).toBe(false)
    expect(limiter.check('10.0.0.2').allowed).toBe(true)
  })

  it('成功登录重置计数', () => {
    const { limiter } = setup()
    for (let i = 0; i < 4; i++) limiter.recordFailure('ip')
    limiter.reset('ip')

    for (let i = 0; i < 4; i++) {
      expect(limiter.recordFailure('ip').allowed).toBe(true)
    }
    expect(limiter.check('ip').allowed).toBe(true)
  })

  it('窗口外的旧失败不累计', () => {
    const { limiter, advance } = setup()
    for (let i = 0; i < 4; i++) limiter.recordFailure('ip')

    advance(15 * 60 * 1000)
    limiter.recordFailure('ip')
    expect(limiter.check('ip').allowed).toBe(true)
  })
})
