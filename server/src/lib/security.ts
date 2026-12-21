import type { MiddlewareHandler } from 'hono'

/**
 * 安全响应头与 CORS 收紧（TASK-076 AC-4）。
 *
 * - 所有响应都带基础安全头；
 * - CSP 允许 Google Fonts（`index.html` 引用了 Inter / Manrope 字体），
 *   同时保留 Radix/sonner 需要的行内样式；
 * - 生产环境未配置 `CORS_ORIGIN` 时不注册 CORS（响应不带 `Access-Control-Allow-Origin: *`），
 *   配置后只回显该来源；开发环境保留 `*`，Vite 代理与本地直连均可用。
 */

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data:",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self'",
].join('; ')

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
}

/** 为所有响应（含静态资源与 404）补安全头 */
export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next()
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    c.header(name, value)
  }
}

/**
 * 解析 CORS 允许来源。
 *
 * @returns `'*'`（开发环境未配置）、具体来源，或 `null`（生产环境未配置，不注册 CORS）
 */
export function resolveCorsOrigin(
  raw: string | undefined,
  production: boolean,
): string | null {
  const configured = raw?.trim()
  if (configured) return configured
  return production ? null : '*'
}

/** 仅回显配置的来源；其他来源不返回 `Access-Control-Allow-Origin` */
export function createCorsOriginMatcher(
  configured: string,
): (origin: string) => string | undefined {
  return (origin) => (origin === configured ? origin : undefined)
}
