import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ADMIN_PASSWORD,
  resolveAdminPassword,
  type AdminPasswordInput,
} from './startup-config.js'

function resolve(input: AdminPasswordInput): string {
  return resolveAdminPassword(input)
}

/**
 * TASK-076 AC-2：生产环境缺少 ADMIN_PASSWORD 时拒绝启动；非生产保留默认口令。
 */

describe('resolveAdminPassword', () => {
  it('生产环境缺失 ADMIN_PASSWORD 时抛错并指明变量', () => {
    expect(() => resolve({ nodeEnv: 'production' })).toThrow(/ADMIN_PASSWORD/)
  })

  it('生产环境空串或纯空白同样拒绝启动', () => {
    expect(() => resolve({ nodeEnv: 'production', adminPassword: '' })).toThrow(
      /ADMIN_PASSWORD/,
    )
    expect(() => resolve({ nodeEnv: 'production', adminPassword: '   ' })).toThrow(
      /ADMIN_PASSWORD/,
    )
  })

  it('生产环境提供非空口令时原样返回', () => {
    expect(resolve({ nodeEnv: 'production', adminPassword: 's3cret-pass' })).toBe(
      's3cret-pass',
    )
  })

  it('非生产缺失或为空时回退默认口令', () => {
    expect(resolve({ nodeEnv: 'development' })).toBe(DEFAULT_ADMIN_PASSWORD)
    expect(resolve({ nodeEnv: 'test', adminPassword: '' })).toBe(
      DEFAULT_ADMIN_PASSWORD,
    )
  })

  it('非生产提供自定义口令时生效', () => {
    expect(resolve({ nodeEnv: 'development', adminPassword: 'local-pass' })).toBe(
      'local-pass',
    )
  })
})
