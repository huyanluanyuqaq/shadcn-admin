import { describe, expect, it, vi } from 'vitest'
import { createErrorHandler, INTERNAL_ERROR_MESSAGE } from './error.js'
import { Hono } from 'hono'

/**
 * TASK-076 AC-3：生产环境错误脱敏；非生产保留详细消息；完整错误仍写日志。
 */

const SECRET_DETAIL = '数据库口令 abc123 不应出现在响应中'

function makeApp(production: boolean) {
  const log = vi.fn()
  const app = new Hono()
  app.onError(createErrorHandler({ production, log }))
  app.get('/boom', () => {
    throw new Error(SECRET_DETAIL)
  })
  return { app, log }
}

describe('errorHandler', () => {
  it('生产环境返回通用 500 文案，不含 err.message，并完整记录错误', async () => {
    const { app, log } = makeApp(true)
    const res = await app.request('/boom')

    expect(res.status).toBe(500)
    const body = (await res.json()) as { error: string; message: string }
    expect(body.error).toBe('Internal Server Error')
    expect(body.message).toBe(INTERNAL_ERROR_MESSAGE)
    expect(JSON.stringify(body)).not.toContain('abc123')

    expect(log).toHaveBeenCalledTimes(1)
    const logged = log.mock.calls[0][0] as Error
    expect(logged.message).toBe(SECRET_DETAIL)
  })

  it('非生产环境保留详细消息', async () => {
    const { app } = makeApp(false)
    const res = await app.request('/boom')

    expect(res.status).toBe(500)
    const body = (await res.json()) as { message: string }
    expect(body.message).toBe(SECRET_DETAIL)
  })
})
