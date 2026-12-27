import { describe, expect, it } from 'vitest'
import { changePasswordSchema } from '@repo/shared'
import {
  ADMIN_PASSWORD_CUSTOMIZED_KEY,
  computePasswordVersion,
  shouldApplyEnvPasswordOnBoot,
} from './password-policy.js'

describe('shouldApplyEnvPasswordOnBoot', () => {
  it('保留键名与契约一致', () => {
    expect(ADMIN_PASSWORD_CUSTOMIZED_KEY).toBe('auth.password_customized')
  })

  it('不存在用户 → create', () => {
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: false,
        passwordMatchesEnv: false,
        customizedFlag: false,
        resetOnStart: false,
      })
    ).toEqual({ action: 'create' })
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: false,
        passwordMatchesEnv: true,
        customizedFlag: true,
        resetOnStart: true,
      })
    ).toEqual({ action: 'create' })
  })

  it('未定制且哈希匹配 → keep', () => {
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: true,
        passwordMatchesEnv: true,
        customizedFlag: false,
        resetOnStart: false,
      })
    ).toEqual({ action: 'keep' })
  })

  it('未定制且哈希不匹配 → update-env（向后兼容）', () => {
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: true,
        passwordMatchesEnv: false,
        customizedFlag: false,
        resetOnStart: false,
      })
    ).toEqual({ action: 'update-env' })
  })

  it('已定制且未开启应急重置 → 恒 keep，不受 env 变化影响', () => {
    for (const passwordMatchesEnv of [true, false]) {
      expect(
        shouldApplyEnvPasswordOnBoot({
          userExists: true,
          passwordMatchesEnv,
          customizedFlag: true,
          resetOnStart: false,
        })
      ).toEqual({ action: 'keep' })
    }
  })

  it('已定制且应急重置开启 → 按是否匹配返回 update-env / keep', () => {
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: true,
        passwordMatchesEnv: false,
        customizedFlag: true,
        resetOnStart: true,
      })
    ).toEqual({ action: 'update-env' })
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: true,
        passwordMatchesEnv: true,
        customizedFlag: true,
        resetOnStart: true,
      })
    ).toEqual({ action: 'keep' })
  })

  it('未定制且应急重置开启 → 同样按是否匹配决策', () => {
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: true,
        passwordMatchesEnv: false,
        customizedFlag: false,
        resetOnStart: true,
      })
    ).toEqual({ action: 'update-env' })
    expect(
      shouldApplyEnvPasswordOnBoot({
        userExists: true,
        passwordMatchesEnv: true,
        customizedFlag: false,
        resetOnStart: true,
      })
    ).toEqual({ action: 'keep' })
  })
})

describe('changePasswordSchema', () => {
  const valid = {
    currentPassword: 'OldPass#2026',
    newPassword: 'NewPass#2026',
    confirmPassword: 'NewPass#2026',
  }

  it('当前密码为空 → 400 文案', () => {
    const result = changePasswordSchema.safeParse({ ...valid, currentPassword: '' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('请输入当前密码')
    }
  })

  it('确认密码为空 → 对应文案', () => {
    const result = changePasswordSchema.safeParse({ ...valid, confirmPassword: '' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('请确认新密码')
    }
  })

  it.each([7, 73])('新密码长度 %i 越界被拦截', (length) => {
    const candidate = 'A'.repeat(length)
    const result = changePasswordSchema.safeParse({
      ...valid,
      newPassword: candidate,
      confirmPassword: candidate,
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        length < 8 ? '新密码长度至少为 8 位' : '新密码长度不能超过 72 个字符'
      )
    }
  })

  it.each([8, 72])('新密码长度 %i 合法通过', (length) => {
    const candidate = 'A'.repeat(length)
    const result = changePasswordSchema.safeParse({
      ...valid,
      newPassword: candidate,
      confirmPassword: candidate,
    })
    expect(result.success).toBe(true)
  })

  it('两次新密码不一致 → path confirmPassword', () => {
    const result = changePasswordSchema.safeParse({
      ...valid,
      confirmPassword: 'AnotherPass#2026',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('两次输入的新密码不一致')
      expect(result.error.issues[0]?.path).toEqual(['confirmPassword'])
    }
  })

  it('新密码与当前密码相同 → path newPassword', () => {
    const result = changePasswordSchema.safeParse({
      ...valid,
      newPassword: valid.currentPassword,
      confirmPassword: valid.currentPassword,
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('新密码不能与当前密码相同')
      expect(result.error.issues[0]?.path).toEqual(['newPassword'])
    }
  })

  it('合法输入通过', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true)
  })
})

describe('computePasswordVersion', () => {
  it('同一哈希稳定产出非空定长 16 位十六进制', () => {
    const hash = '$2b$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    const version = computePasswordVersion(hash)
    expect(version).toMatch(/^[0-9a-f]{16}$/)
    expect(computePasswordVersion(hash)).toBe(version)
  })

  it('不同哈希产生不同版本', () => {
    const a = computePasswordVersion('$2b$10$aaaaaaaaaaaaaaaaaaaaaa')
    const b = computePasswordVersion('$2b$10$bbbbbbbbbbbbbbbbbbbbbb')
    expect(a).toMatch(/^[0-9a-f]{16}$/)
    expect(b).toMatch(/^[0-9a-f]{16}$/)
    expect(a).not.toBe(b)
  })
})
