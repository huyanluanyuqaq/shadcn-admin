/**
 * 管理员口令启动策略与口令版本（TASK-083，REV-1）。
 *
 * 本模块为纯 JS 模块：零项目内依赖、不 import 任何 `node:` 内置模块，
 * 因此可在 Vitest 浏览器模式下直接测试；生产代码（seed / auth middleware /
 * routes）与测试共享同一套决策逻辑。
 */

/** 系统内部维护的设置键：标记管理员口令已通过界面自定义 */
export const ADMIN_PASSWORD_CUSTOMIZED_KEY = 'auth.password_customized'

/**
 * 决定启动期如何处理 `ADMIN_PASSWORD` 与库内管理员口令的关系。
 *
 * - 无管理员：创建（`create`）
 * - 有管理员且未通过界面改密，或显式开启应急重置：按环境变量对齐（`keep` / `update-env`）
 * - 有管理员且已通过界面改密、未开启应急重置：保持库内口令（`keep`）
 */
export function shouldApplyEnvPasswordOnBoot(input: {
  userExists: boolean
  passwordMatchesEnv: boolean
  customizedFlag: boolean
  resetOnStart: boolean
}): { action: 'create' | 'update-env' | 'keep' } {
  if (!input.userExists) return { action: 'create' }
  if (input.resetOnStart || !input.customizedFlag) {
    return { action: input.passwordMatchesEnv ? 'keep' : 'update-env' }
  }
  return { action: 'keep' }
}

/**
 * 从管理员密码哈希计算口令版本（JWT `pv` 声明）。
 *
 * 纯 JS 双路 FNV-1a 混合 → 定长 16 位十六进制串；口令变化必使哈希变化，
 * 从而令改密前签发的 JWT 立即失效。不依赖 `node:crypto`，便于浏览器模式测试。
 */
export function computePasswordVersion(passwordHash: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < passwordHash.length; i++) {
    const code = passwordHash.charCodeAt(i)
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')
}
