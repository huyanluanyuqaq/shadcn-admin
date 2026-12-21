import { describe, expect, it, vi } from 'vitest'
import {
  attemptLogin,
  type LoginAttemptDeps,
  type LoginAttemptOutcome,
} from './login-attempt.js'
import { createLoginRateLimiter } from './login-rate-limit.js'

/**
 * TASK-076 AC-1：登录尝试编排。
 *
 * 覆盖四类场景：达阈值 429（limited）、窗口内正确口令也拒绝、成功重置、窗口后恢复；
 * 并断言被限流请求不执行口令校验（bcrypt）、不触发成功回调（登录成功日志）。
 */

const HASH = '$2b$10$fake-hash'

type Deps = LoginAttemptDeps<{ username: string; id: number; passwordHash: string }>

function setup(options: { windowMs?: number; maxFailures?: number; passwordOk?: boolean } = {}) {
  let now = 1_700_000_000_000
  const limiter = createLoginRateLimiter({
    windowMs: options.windowMs,
    maxFailures: options.maxFailures,
    now: () => now,
  })
  const verifyPassword = vi.fn(async () => options.passwordOk ?? false)
  const onFailure = vi.fn()
  const onSuccess = vi.fn()

  const deps: Deps = {
    limiter,
    findUser: (name) =>
      name === 'admin'
        ? { username: 'admin', id: 1, passwordHash: HASH }
        : undefined,
    verifyPassword,
    onFailure,
    onSuccess,
  }

  return {
    deps,
    verifyPassword,
    onFailure,
    onSuccess,
    advance: (ms: number) => {
      now += ms
    },
  }
}

function login(
  deps: Deps,
  ip = '1.1.1.1',
  username = 'admin',
  password = 'secret',
): Promise<LoginAttemptOutcome<{ username: string; id: number; passwordHash: string }>> {
  return attemptLogin(deps, { ip, username, password })
}

describe('登录尝试编排', () => {
  it('阈值前的失败返回 unauthorized', async () => {
    const { deps, verifyPassword } = setup()

    for (let i = 0; i < 4; i++) {
      const outcome = await login(deps)
      expect(outcome.status).toBe('unauthorized')
    }
    expect(verifyPassword).toHaveBeenCalledTimes(4)
  })

  it('第 5 次失败达到阈值，返回 limited + Retry-After', async () => {
    const { deps } = setup()

    for (let i = 0; i < 4; i++) await login(deps)
    const outcome = await login(deps)

    expect(outcome.status).toBe('limited')
    if (outcome.status === 'limited') {
      expect(outcome.retryAfterSeconds).toBe(15 * 60)
    }
  })

  it('窗口内正确口令也被拒绝，且不执行口令校验、不写成功日志', async () => {
    const { deps, onSuccess } = setup({ passwordOk: false })

    for (let i = 0; i < 5; i++) await login(deps)
    expect((await login(deps)).status).toBe('limited')

    const correctVerify = vi.fn(async () => true)
    deps.verifyPassword = correctVerify
    onSuccess.mockClear()

    const outcome = await login(deps, '1.1.1.1', 'admin', 'correct-password')
    expect(outcome.status).toBe('limited')
    expect(correctVerify).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('成功登录重置失败计数', async () => {
    const { deps, onSuccess } = setup({ passwordOk: true })

    // 4 次失败后成功一次
    deps.verifyPassword = vi.fn(async () => false)
    for (let i = 0; i < 4; i++) await login(deps)
    deps.verifyPassword = vi.fn(async () => true)
    const success = await login(deps)
    expect(success.status).toBe('success')
    expect(onSuccess).toHaveBeenCalledTimes(1)

    // 计数已清零：再失败 4 次仍未被限流
    deps.verifyPassword = vi.fn(async () => false)
    for (let i = 0; i < 4; i++) {
      expect((await login(deps)).status).toBe('unauthorized')
    }
  })

  it('窗口结束后恢复（正确口令可登录）', async () => {
    const { deps, advance } = setup({ passwordOk: false })

    for (let i = 0; i < 5; i++) await login(deps)
    expect((await login(deps)).status).toBe('limited')

    advance(15 * 60 * 1000 + 1)
    deps.verifyPassword = vi.fn(async () => true)
    expect((await login(deps)).status).toBe('success')
  })

  it('未知用户按失败计数，不执行口令校验', async () => {
    const { deps, verifyPassword, onFailure } = setup()

    for (let i = 0; i < 5; i++) {
      await login(deps, '2.2.2.2', 'ghost')
    }
    const outcome = await login(deps, '2.2.2.2', 'ghost')

    expect(outcome.status).toBe('limited')
    expect(verifyPassword).not.toHaveBeenCalled()
    expect(onFailure).toHaveBeenCalledTimes(5)
    expect(onFailure).toHaveBeenCalledWith('ghost', 'unknown-user')
  })
})
