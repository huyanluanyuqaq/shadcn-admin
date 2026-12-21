import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
// env 必须在任何读取 process.env 的项目模块之前求值（见 env.ts 头部注释）；
// 命名导入本身即触发 env.js 求值，无需额外的副作用导入。
import { config, isProduction } from './env.js'
import { errorHandler } from './middleware/error.js'
import { authMiddleware } from './middleware/auth.js'
import {
  createCorsOriginMatcher,
  resolveCorsOrigin,
  securityHeaders,
} from './lib/security.js'
import { authRoutes } from './routes/auth.js'
import { backupRoutes } from './routes/backups.js'
import { dashboardRoutes } from './routes/dashboard.js'
import { feishuRoutes } from './routes/feishu.js'
import { healthRoutes } from './routes/health.js'
import { logRoutes } from './routes/logs.js'
import { reminderRoutes } from './routes/reminders.js'
import { resourceRoutes } from './routes/resources.js'
import { settingRoutes } from './routes/settings.js'
import { syncRoutes } from './routes/sync.js'
import { telegramRoutes } from './routes/telegram.js'
import { webhookRoutes } from './routes/webhooks.js'
import { seedAdmin } from './db/seed.js'
import { restoreOutcome } from './db/index.js'
import {
  loadFromDatabase,
  runLogRetention,
  startBackupJob,
  startCustomerArchiveJob,
  startLogRetentionJob,
  startReminderScanJob,
} from './services/scheduler.js'
import { startBindPoller } from './services/telegram.js'
import { writeLog } from './services/logger.js'

const app = new Hono()

app.onError(errorHandler)

// 安全响应头（TASK-076 AC-4）：所有响应统一补齐
app.use('*', securityHeaders)

// CORS（TASK-076 AC-4）：
// - 开发环境（Vite :5173 代理 / 本地直连）允许任意来源；
// - 生产环境未配置 CORS_ORIGIN 时不注册 CORS，响应不再带 Access-Control-Allow-Origin: *；
// - 配置后仅回显该来源。
const corsOrigin = resolveCorsOrigin(process.env.CORS_ORIGIN, isProduction)
if (corsOrigin === '*') {
  app.use('/api/*', cors({ origin: '*' }))
} else if (corsOrigin) {
  app.use('/api/*', cors({ origin: createCorsOriginMatcher(corsOrigin) }))
}

// —— 无需鉴权 ——
app.route('/api', healthRoutes)
app.route('/api/auth', authRoutes)

// —— 需要鉴权 ——
app.use('/api/*', authMiddleware)
app.route('/api', resourceRoutes)
app.route('/api/subscriptions', syncRoutes)
app.route('/api/dashboard', dashboardRoutes)
app.route('/api/logs', logRoutes)
app.route('/api/reminders', reminderRoutes)
app.route('/api/settings', settingRoutes)
app.route('/api/telegram', telegramRoutes)
app.route('/api/feishu', feishuRoutes)
app.route('/api/webhooks', webhookRoutes)
app.route('/api/backups', backupRoutes)

app.notFound((c) => {
  if (c.req.path.startsWith('/api')) return c.json({ error: 'Not Found', path: c.req.path }, 404)
  // 非 API 路径：生产环境由上方的 serveStatic + SPA 回退处理，
  // 开发环境由 Vite dev server 处理，此处直接返回纯 404。
  // 注意：不可调用 c.notFound()——会重新进入本处理函数造成无限递归，
  // 最终以 500「Maximum call stack size exceeded」收场（2026-10-10 修复）。
  return c.text('Not Found', 404)
})

// —— 静态托管前端产物（生产环境；开发时该目录可能不存在）——
if (existsSync(config.clientDist)) {
  app.use('/*', serveStatic({ root: config.clientDist }))
  app.get('/*', async (c) => {
    // 未命中的 API 路径仍返回 JSON 404，只有页面路径才回退到 SPA
    if (c.req.path.startsWith('/api')) {
      return c.json({ error: 'Not Found', path: c.req.path }, 404)
    }
    const html = await readFile(join(config.clientDist, 'index.html'), 'utf8')
    return c.html(html)
  })
}

seedAdmin()

// 启动时执行一次过期日志清理（TASK-076 AC-5）：关闭调度器也执行，失败不影响启动
runLogRetention()

if (config.enableScheduler) {
  const count = loadFromDatabase()
  console.log(`[scheduler] 已注册 ${count} 个订阅同步任务`)
  // 每日提醒扫描（到期 / 流量用尽 / 流量阈值穿越通知，TASK-013）
  startReminderScanJob()
  // 每日数据库备份（VACUUM INTO 在线备份 + 保留策略，TASK-015）
  startBackupJob()
  // 每日客户到期自动归档（订阅转未分配，TASK-053；CUSTOMER_AUTO_ARCHIVE=false 可停用）
  startCustomerArchiveJob()
  // 每日日志保留清理（TASK-076；启动时的一次性清理已在上面执行）
  startLogRetentionJob()
}

// Telegram 已启用但未绑定 Chat ID 时，恢复 /start 绑定长轮询（重启不丢绑定流程）
void startBindPoller()

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`[server] listening on http://localhost:${info.port}`)
  console.log(`[server] database: ${config.databaseUrl}`)
})

// 恢复结果落日志（TASK-050）。db/index.ts 禁止 import logger（成环），故在此消费。
if (restoreOutcome) {
  if (restoreOutcome.status === 'applied') {
    void writeLog(
      'warn',
      'restore',
      `已应用备份恢复：${restoreOutcome.filename}（回退副本 ${restoreOutcome.preRestoreCopy}）`
    )
    console.log(
      `[restore] 已应用备份 ${restoreOutcome.filename}，原库留作 ${restoreOutcome.preRestoreCopy}`
    )
  } else {
    void writeLog(
      'error',
      'restore',
      `备份恢复失败：${restoreOutcome.filename}（${restoreOutcome.error}）`
    )
    console.error(`[restore] 备份恢复失败：${restoreOutcome.filename} → ${restoreOutcome.error}`)
  }
}

void writeLog('info', 'system', '服务启动')

export default app
