import { describe, expect, it } from 'vitest'
import { sidebarData } from './sidebar-data'

const REMOVED_TITLES = ['错误示例', '帮助中心']

describe('sidebarData', () => {
  it('contains exactly the 概览, 业务管理 and 系统 groups in order', () => {
    expect(sidebarData.navGroups.map((group) => group.title)).toEqual([
      '概览',
      '业务管理',
      '系统',
    ])
  })

  it('excludes 错误示例, 帮助中心 and their URLs from all items and sub-items', () => {
    const entries = sidebarData.navGroups.flatMap((group) =>
      group.items.flatMap((item) => [item, ...(item.items ?? [])])
    )

    for (const entry of entries) {
      for (const removedTitle of REMOVED_TITLES) {
        expect(entry.title).not.toContain(removedTitle)
      }
      if (entry.url) {
        expect(entry.url).not.toBe('/help-center')
        expect(String(entry.url).startsWith('/errors')).toBe(false)
      }
    }
  })

  it('preserves all existing business and system items and their order', () => {
    const topLevelItems = sidebarData.navGroups.flatMap((group) => group.items)

    expect(topLevelItems.map((item) => item.title)).toEqual([
      '仪表盘',
      '客户管理',
      '订阅管理',
      '套餐管理',
      '邮箱管理',
      '通知中心',
      'Webhook 管理',
      'Telegram 机器人',
      '飞书机器人',
      '日志',
      '系统备份',
    ])
    expect(topLevelItems.map((item) => item.url)).toEqual([
      '/',
      '/customers',
      '/subscriptions',
      '/plans',
      '/emails',
      '/notifications',
      '/webhooks',
      '/telegram',
      '/feishu',
      '/logs',
      '/backups',
    ])
  })
})
