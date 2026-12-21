import { lt } from 'drizzle-orm'
import { db } from '../db/index.js'
import { logs } from '../db/schema.js'
import { config } from '../env.js'
import {
  purgeExpiredLogs as purgeExpiredLogsFromStore,
  type LogRetentionStore,
} from '../lib/log-retention.js'

export type LogLevel = 'info' | 'warn' | 'error'

/**
 * 写日志到数据库。
 *
 * 注意：不要在事务内调用（C1：禁止事务内执行非必要 IO/副作用），
 * 日志写入始终独立成句。
 */
export function writeLog(
  level: LogLevel,
  module: string,
  message: string,
  metadata?: unknown,
): void {
  try {
    db.insert(logs)
      .values({
        level,
        module,
        message,
        metadata: metadata === undefined ? null : JSON.stringify(metadata),
      })
      .run()
  } catch (err) {
    // 日志写入失败不得影响主流程
    console.error('[logger] 写入失败:', err)
  }
}

/** 真实存储：只删 `logs` 表中早于分界时间的行（TASK-076 AC-5） */
const logRetentionStore: LogRetentionStore = {
  deleteBefore(cutoffMs) {
    return db
      .delete(logs)
      .where(lt(logs.createdAt, new Date(cutoffMs)))
      .run().changes
  },
}

/**
 * 清理过期日志。
 *
 * 保留天数来自 `LOG_RETENTION_DAYS`（默认 30，非正数禁用），只影响 `logs` 表；
 * 备份保留策略由 services/backup.ts 独立维护，不在此处改动。
 */
export function purgeExpiredLogs(nowMs = Date.now()): { deleted: number; days: number } {
  const days = config.logRetentionDays
  const deleted = purgeExpiredLogsFromStore(logRetentionStore, { nowMs, days })
  return { deleted, days }
}
