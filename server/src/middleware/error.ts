import type { Context, ErrorHandler } from 'hono'

/**
 * 全局错误处理（TASK-076 AC-3）。
 *
 * - 完整错误始终 `console.error`（含堆栈），供服务端排查；
 * - 生产环境响应只给通用文案，不泄漏 `err.message`；
 * - 非生产保留原始消息，便于本地定位。
 */

export const INTERNAL_ERROR_MESSAGE = '服务器内部错误，请稍后重试'

function defaultLog(err: unknown): void {
  console.error('[server] unhandled error:', err)
}

function respond(
  err: unknown,
  c: Context,
  production: boolean,
  log: (err: unknown) => void,
) {
  log(err)
  const message = production
    ? INTERNAL_ERROR_MESSAGE
    : err instanceof Error
      ? err.message
      : String(err)
  return c.json({ error: 'Internal Server Error', message }, 500)
}

export function createErrorHandler(options: {
  production: boolean
  /** 测试可注入；默认写服务端 stderr */
  log?: (err: unknown) => void
}): ErrorHandler {
  const log = options.log ?? defaultLog
  return (err, c) => respond(err, c, options.production, log)
}

/** 进程级错误处理；生产判定在调用时读取，避免测试环境导入即触碰 process */
export const errorHandler: ErrorHandler = (err, c) =>
  respond(err, c, process.env.NODE_ENV === 'production', defaultLog)
