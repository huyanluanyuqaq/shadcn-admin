import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { resolveLogRetentionDays } from './lib/log-retention.js'
import { resolveAdminPassword } from './lib/startup-config.js'

/**
 * 环境变量与启动配置。
 *
 * 必须在**任何**读取 process.env 的模块（尤其是 db/index.ts）之前导入，
 * 否则 .env 的值来不及生效。
 */

/** 极简 .env 加载器（避免引入 dotenv 依赖） */
function loadDotEnv(): void {
  const candidates = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '..', '.env')]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    const content = readFileSync(file, 'utf8')
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq <= 0) continue
      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (process.env[key] === undefined) process.env[key] = value
    }
    return
  }
}

loadDotEnv()

export const isProduction = process.env.NODE_ENV === 'production'

function required(name: string, fallback: string | undefined, opts: { rejectDefaultInProd?: boolean } = {}): string {
  const value = process.env[name] ?? fallback
  if (!value) {
    throw new Error(`环境变量 ${name} 缺失，服务拒绝启动`)
  }
  if (isProduction && opts.rejectDefaultInProd && process.env[name] === undefined) {
    throw new Error(`生产环境必须显式设置 ${name}，不接受默认值`)
  }
  return value
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? resolve(process.cwd(), 'data', 'app.db'),
  jwtSecret: required('JWT_SECRET', isProduction ? undefined : 'dev-only-secret-change-me-32chars', {
    rejectDefaultInProd: true,
  }),
  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  /**
   * 管理员口令（TASK-076 AC-2）：生产环境缺失/为空直接抛错拒绝启动，
   * 与 `JWT_SECRET` 的 fail-fast 一致；非生产保留默认口令。
   */
  adminPassword: resolveAdminPassword({
    nodeEnv: process.env.NODE_ENV,
    adminPassword: process.env.ADMIN_PASSWORD,
  }),
  /**
   * 应急找回开关（TASK-083）：仅严格等于 `'true'` 时开启，
   * 下次启动强制用 `ADMIN_PASSWORD` 覆盖库内管理员口令。
   */
  resetAdminPasswordOnStart: process.env.RESET_ADMIN_PASSWORD_ON_START === 'true',
  /** 前端构建产物目录；容器内 cwd 为 /app，故默认 /app/client/dist */
  clientDist: process.env.CLIENT_DIST ?? resolve(process.cwd(), 'client', 'dist'),
  /** 是否在启动时自动注册订阅同步任务 */
  enableScheduler: process.env.ENABLE_SCHEDULER !== 'false',
  /**
   * Telegram Bot API 基础地址（默认官方）。供冒烟测试指向内嵌 mock，
   * 也可用于出口受限环境下的自建中转；生产环境无需设置。
   */
  telegramApiBase: (process.env.TELEGRAM_API_BASE ?? 'https://api.telegram.org').replace(/\/+$/, ''),
  /**
   * 飞书开放平台 API 基础地址（默认官方）。供冒烟测试指向内嵌 mock，
   * 也可用于出口受限环境下的自建中转；生产环境无需设置。
   */
  feishuApiBase: (process.env.FEISHU_API_BASE ?? 'https://open.feishu.cn/open-apis').replace(/\/+$/, ''),
  /** 每日备份 cron（5 段）；默认每天 03:00（TASK-015） */
  backupCron: process.env.BACKUP_CRON?.trim() || '0 3 * * *',
  /** 备份保留份数，超出删最旧；默认 7（TASK-015） */
  backupKeep: Number(process.env.BACKUP_KEEP ?? 7),
  /** 备份目录；默认 <数据库所在目录>/backups（TASK-015） */
  backupDir: process.env.BACKUP_DIR?.trim() || undefined,
  /**
   * 恢复排程后是否自动退出进程以触发重启（TASK-050）。
   *
   * `true`（默认）：写标记、返回 202、随后 `process.exit(0)` —— 容器
   * `restart: unless-stopped` 会立即拉起，启动期应用恢复。
   * `false`：只写标记不退出，供冒烟测试在不自杀的前提下断言排程行为；
   * 本地 `tsx watch` 同样不会自启（见 docs/operations/backup-restore.md）。
   */
  restoreAutoExit: process.env.RESTORE_AUTO_EXIT !== 'false',
  /**
   * 日志保留天数（TASK-076 AC-5）：默认 30；`LOG_RETENTION_DAYS<=0` 禁用清理。
   * 每日 cron 与启动时各执行一次，只删 `logs` 表的过期行。
   */
  logRetentionDays: resolveLogRetentionDays(process.env.LOG_RETENTION_DAYS),
}

/**
 * 把默认值回写进 process.env。
 *
 * 关键：部分模块（如 middleware/auth.ts）直接读取 process.env.JWT_SECRET，
 * 若只存在 config 里会读到 undefined，导致「已配置默认值却仍报缺失」。
 */
process.env.JWT_SECRET = config.jwtSecret
process.env.DATABASE_URL = config.databaseUrl
process.env.PORT = String(config.port)
