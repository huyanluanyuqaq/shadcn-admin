/**
 * 日志保留策略（TASK-076 AC-5）。
 *
 * - 默认保留 30 天，可由 `LOG_RETENTION_DAYS` 覆盖；
 * - 非正数（含 0）表示禁用清理；
 * - 只处理 `logs` 表的过期行，具体 SQL 由调用方以 `LogRetentionStore` 注入，
 *   因此本模块保持纯逻辑、可单测（过期删除 / 保留期内保留 / 禁用不清空）。
 */

export const LOG_RETENTION_DEFAULT_DAYS = 30

const MS_PER_DAY = 86_400_000

/** 解析 `LOG_RETENTION_DAYS`；空值或非法值回退默认天数，非正数返回 0（禁用） */
export function resolveLogRetentionDays(raw: string | undefined): number {
  const text = raw?.trim()
  if (!text) return LOG_RETENTION_DEFAULT_DAYS

  const days = Number(text)
  if (!Number.isFinite(days)) return LOG_RETENTION_DEFAULT_DAYS
  if (days <= 0) return 0
  return Math.max(1, Math.floor(days))
}

/** 过期分界时间戳（毫秒）；禁用时返回 null */
export function logRetentionCutoffMs(nowMs: number, days: number): number | null {
  if (!(days > 0)) return null
  return nowMs - days * MS_PER_DAY
}

/** 日志清理所需的最小存储能力（真实实现走 drizzle，测试用内存实现） */
export type LogRetentionStore = {
  /** 删除早于分界时间戳的行，返回删除行数 */
  deleteBefore(cutoffMs: number): number
}

/** 按保留天数清理过期日志；禁用时不触碰存储 */
export function purgeExpiredLogs(
  store: LogRetentionStore,
  options: { nowMs: number; days: number },
): number {
  const cutoff = logRetentionCutoffMs(options.nowMs, options.days)
  if (cutoff === null) return 0
  return store.deleteBefore(cutoff)
}
