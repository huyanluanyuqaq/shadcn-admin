import { describe, expect, it } from 'vitest'
import {
  LOG_RETENTION_DEFAULT_DAYS,
  logRetentionCutoffMs,
  purgeExpiredLogs,
  resolveLogRetentionDays,
  type LogRetentionStore,
} from './log-retention.js'

/**
 * TASK-076 AC-5：日志保留清理。
 *
 * 用内存存储模拟 `logs` 表：只删除早于分界时间的行；保留期内保留；禁用时不触碰存储。
 */

const DAY = 86_400_000
const NOW = 1_700_000_000_000

function setup(rows: number[]) {
  const state = { rows: [...rows], calls: [] as number[] }
  const store: LogRetentionStore = {
    deleteBefore(cutoffMs) {
      state.calls.push(cutoffMs)
      const kept = state.rows.filter((at) => at >= cutoffMs)
      const deleted = state.rows.length - kept.length
      state.rows = kept
      return deleted
    },
  }
  return { state, store }
}

describe('resolveLogRetentionDays', () => {
  it('默认 30 天', () => {
    expect(LOG_RETENTION_DEFAULT_DAYS).toBe(30)
    expect(resolveLogRetentionDays(undefined)).toBe(LOG_RETENTION_DEFAULT_DAYS)
    expect(resolveLogRetentionDays('')).toBe(30)
    expect(resolveLogRetentionDays('   ')).toBe(30)
  })

  it('正数按配置生效', () => {
    expect(resolveLogRetentionDays('7')).toBe(7)
    expect(resolveLogRetentionDays(' 14 ')).toBe(14)
  })

  it('非正数禁用清理', () => {
    expect(resolveLogRetentionDays('0')).toBe(0)
    expect(resolveLogRetentionDays('-3')).toBe(0)
  })

  it('非法值回退默认天数', () => {
    expect(resolveLogRetentionDays('abc')).toBe(30)
  })
})

describe('purgeExpiredLogs', () => {
  it('删除过期行，保留期内保留（分界点本身保留）', () => {
    const { state, store } = setup([
      NOW - 31 * DAY,
      NOW - 30 * DAY,
      NOW - 29 * DAY,
      NOW,
    ])

    const deleted = purgeExpiredLogs(store, { nowMs: NOW, days: 30 })

    expect(deleted).toBe(1)
    expect(state.calls).toEqual([NOW - 30 * DAY])
    expect(state.rows).toEqual([NOW - 30 * DAY, NOW - 29 * DAY, NOW])
  })

  it('禁用（days<=0）时不清空、不调用存储', () => {
    const { state, store } = setup([NOW - 100 * DAY, NOW])

    expect(purgeExpiredLogs(store, { nowMs: NOW, days: 0 })).toBe(0)
    expect(state.calls).toEqual([])
    expect(state.rows).toEqual([NOW - 100 * DAY, NOW])
  })

  it('无过期行时删除 0 条', () => {
    const { state, store } = setup([NOW - 1 * DAY, NOW])
    expect(purgeExpiredLogs(store, { nowMs: NOW, days: 30 })).toBe(0)
    expect(state.rows).toHaveLength(2)
  })

  it('分界时间计算', () => {
    expect(logRetentionCutoffMs(NOW, 0)).toBeNull()
    expect(logRetentionCutoffMs(NOW, -1)).toBeNull()
    expect(logRetentionCutoffMs(NOW, 1)).toBe(NOW - DAY)
  })
})
