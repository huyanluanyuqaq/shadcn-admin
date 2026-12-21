import { describe, expect, it } from 'vitest'
import { Hono } from 'hono'
import {
  CONTENT_SECURITY_POLICY,
  createCorsOriginMatcher,
  resolveCorsOrigin,
  SECURITY_HEADERS,
  securityHeaders,
} from './security.js'

/**
 * TASK-076 AC-4：安全响应头与 CORS 收紧。
 */

describe('安全响应头', () => {
  it('所有响应带 nosniff / DENY / Referrer-Policy / CSP', async () => {
    const app = new Hono()
    app.use('*', securityHeaders)
    app.get('/api/health', (c) => c.json({ status: 'ok' }))

    const res = await app.request('/api/health')
    expect(res.status).toBe(200)
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('x-frame-options')).toBe('DENY')
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')

    const csp = res.headers.get('content-security-policy') ?? ''
    expect(csp).toBe(CONTENT_SECURITY_POLICY)
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain('https://fonts.googleapis.com')
    expect(csp).toContain('https://fonts.gstatic.com')
    expect(SECURITY_HEADERS['X-Frame-Options']).toBe('DENY')
  })
})

describe('CORS 来源解析', () => {
  it('生产环境未配置时不放行任何来源', () => {
    expect(resolveCorsOrigin(undefined, true)).toBeNull()
    expect(resolveCorsOrigin('   ', true)).toBeNull()
  })

  it('生产环境配置后只使用该来源', () => {
    expect(resolveCorsOrigin('https://admin.example.com', true)).toBe(
      'https://admin.example.com',
    )
  })

  it('开发环境未配置时保留通配（Vite 代理 / 本地直连）', () => {
    expect(resolveCorsOrigin(undefined, false)).toBe('*')
    expect(resolveCorsOrigin('https://admin.example.com', false)).toBe(
      'https://admin.example.com',
    )
  })

  it('配置来源后仅回显该来源，其他来源返回空', () => {
    const matcher = createCorsOriginMatcher('https://admin.example.com')
    expect(matcher('https://admin.example.com')).toBe('https://admin.example.com')
    expect(matcher('https://evil.example.com')).toBeUndefined()
  })
})
