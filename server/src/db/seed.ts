import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { db } from '../db/index.js'
import { admins, settings } from '../db/schema.js'
import { config } from '../env.js'
import {
  ADMIN_PASSWORD_CUSTOMIZED_KEY,
  shouldApplyEnvPasswordOnBoot,
} from '../lib/password-policy.js'
import { writeLog } from '../services/logger.js'

/**
 * 初始化管理员账号（单管理员模型，ADR-002；TASK-083 启动覆盖策略）。
 *
 * 行为由 `shouldApplyEnvPasswordOnBoot` 决定：
 * - 无管理员：用 `ADMIN_PASSWORD` 创建
 * - 未通过界面改密（或显式开启 `RESET_ADMIN_PASSWORD_ON_START=true`）：
 *   环境变量与库内哈希不匹配时按环境变量更新
 * - 已通过界面改密且未开启应急重置：保持库内口令不受 `.env` 覆盖
 */
export function seedAdmin(): void {
  const existing = db.select().from(admins).where(eq(admins.username, config.adminUsername)).get()
  const customized = db
    .select()
    .from(settings)
    .where(eq(settings.key, ADMIN_PASSWORD_CUSTOMIZED_KEY))
    .get()
  const customizedFlag = customized?.value === 'true'

  const decision = shouldApplyEnvPasswordOnBoot({
    userExists: !!existing,
    passwordMatchesEnv: existing
      ? bcrypt.compareSync(config.adminPassword, existing.passwordHash)
      : false,
    customizedFlag,
    resetOnStart: config.resetAdminPasswordOnStart,
  })

  if (decision.action === 'create') {
    const passwordHash = bcrypt.hashSync(config.adminPassword, 10)
    db.insert(admins).values({ username: config.adminUsername, passwordHash }).run()
    console.log(`[seed] 已创建管理员账号：${config.adminUsername}`)
    void writeLog('info', 'auth', `初始化管理员账号（${config.adminUsername}）`)
    return
  }

  if (decision.action === 'update-env' && existing) {
    const passwordHash = bcrypt.hashSync(config.adminPassword, 10)
    db.update(admins)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(admins.id, existing.id))
      .run()
    console.log(
      config.resetAdminPasswordOnStart
        ? `[seed] 已按应急开关重置管理员密码：${config.adminUsername}`
        : `[seed] 已按环境变量更新管理员密码：${config.adminUsername}`
    )
    void writeLog(
      'info',
      'auth',
      config.resetAdminPasswordOnStart
        ? `管理员密码已按应急开关重置（${config.adminUsername}）`
        : `管理员密码已更新（${config.adminUsername}）`
    )
    return
  }

  // keep：零写入，不覆盖库内口令
}
