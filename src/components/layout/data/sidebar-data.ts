import {
  LayoutDashboard,
  Package,
  Users,
  Mail,
  ScrollText,
  Radio,
  Bell,
  Webhook,
  Send,
  MessageSquare,
  DatabaseBackup,
} from 'lucide-react'
import { type SidebarData } from '../types'

/**
 * 侧边栏导航（业务化改造后）。
 * 已移除：Tasks / Apps / Chats / Users（原演示模块）与 Clerk 相关入口；
 * 2026-10-10 移除设置模块（个人资料/账户/外观/通知/显示均为模板残留，无实际功能）。
 * 2026-12-27 移除「其他」分组（错误示例与帮助中心演示入口，TASK-082）。
 */
export const sidebarData: SidebarData = {
  user: {
    name: '管理员',
    email: 'admin@example.com',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [
    {
      name: '订阅管理系统',
      logo: Radio,
      plan: '自托管版',
    },
  ],
  navGroups: [
    {
      title: '概览',
      items: [
        {
          title: '仪表盘',
          url: '/',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: '业务管理',
      items: [
        {
          title: '客户管理',
          url: '/customers',
          icon: Users,
        },
        {
          title: '订阅管理',
          url: '/subscriptions',
          icon: Radio,
        },
        {
          title: '套餐管理',
          url: '/plans',
          icon: Package,
        },
        {
          title: '邮箱管理',
          url: '/emails',
          icon: Mail,
        },
      ],
    },
    {
      title: '系统',
      items: [
        {
          title: '通知中心',
          url: '/notifications',
          icon: Bell,
        },
        {
          title: 'Webhook 管理',
          url: '/webhooks',
          icon: Webhook,
        },
        {
          title: 'Telegram 机器人',
          url: '/telegram',
          icon: Send,
        },
        {
          title: '飞书机器人',
          url: '/feishu',
          icon: MessageSquare,
        },
        {
          title: '日志',
          url: '/logs',
          icon: ScrollText,
        },
        {
          title: '系统备份',
          url: '/backups',
          icon: DatabaseBackup,
        },
      ],
    },
  ],
}
