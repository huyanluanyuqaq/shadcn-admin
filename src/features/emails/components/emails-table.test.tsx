import type { EmailBinding } from '@shared/index'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { getEmailBindingColumns } from './emails-columns'
import { EmailsProvider } from './emails-provider'
import { EmailsTable } from './emails-table'

/**
 * TASK-080：邮箱管理列表默认每页 100 行。
 * TASK-081：订阅两列收窄 —— 「绑定订阅」列宽 `w-40` + 单元格改 `LongText`；
 * 「订阅链接」列 `max-w-40 font-mono text-xs`。
 *
 * 断言口径沿用 customers-table.test.tsx（TASK-048）：分页两条分别覆盖
 * 「状态初值 → 请求参数」与「分页组件展示 + 下拉可选项」——缺任一条都会漏掉
 * 「默认值改了但下拉里没有 100」这类错位。
 */
const {
  useEmailBindingsQuery,
  useSubscriptionOptionsQuery,
  useCustomerOptionsQuery,
  useBulkDeleteEmailBindings,
} = vi.hoisted(() => ({
  useEmailBindingsQuery: vi.fn(),
  useSubscriptionOptionsQuery: vi.fn(),
  useCustomerOptionsQuery: vi.fn(),
  // 经 data-table-bulk-actions → emails-multi-delete-dialog 被拉进模块图
  useBulkDeleteEmailBindings: vi.fn(() => ({
    isPending: false,
    mutateAsync: vi.fn(),
  })),
}))

vi.mock('../queries', () => ({
  useEmailBindingsQuery,
  useSubscriptionOptionsQuery,
  useCustomerOptionsQuery,
  useBulkDeleteEmailBindings,
}))

vi.mock('@/features/subscriptions/api', () => ({
  usePoolOptions: () => ({ data: { items: [] }, isPending: false }),
}))

function makeBinding(overrides: Partial<EmailBinding>): EmailBinding {
  return {
    id: 0,
    email: '',
    subscriptionId: null,
    poolId: null,
    status: 'active',
    remark: null,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}

const items: EmailBinding[] = [
  makeBinding({
    id: 1,
    email: 'a@example.com',
    subscriptionId: 11,
    poolId: 1,
  }),
  makeBinding({
    id: 2,
    email: 'b@example.com',
    subscriptionId: null,
    poolId: null,
    status: 'disabled',
  }),
]

/** 列表相关 hook 的默认返回值（两个 describe 共用，避免重复） */
function setupListMocks() {
  useEmailBindingsQuery.mockReturnValue({
    data: { items, total: items.length },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  })
  useSubscriptionOptionsQuery.mockReturnValue({
    data: {
      items: [
        {
          id: 11,
          name: '订阅甲',
          url: 'https://sub.example.com/a',
          customerId: 1,
        },
      ],
    },
    isPending: false,
  })
  useCustomerOptionsQuery.mockReturnValue({
    data: { items: [{ id: 1, name: '张三' }] },
    isPending: false,
  })
}

describe('EmailsTable 默认每页行数', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setupListMocks()
  })

  it('初始分页为 100 行，并进入列表请求参数', async () => {
    await render(
      <EmailsProvider>
        <EmailsTable search={{}} navigate={vi.fn()} />
      </EmailsProvider>
    )

    expect(useEmailBindingsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 100 })
    )
  })

  it('分页组件展示 100，且下拉提供 100 选项', async () => {
    await render(
      <EmailsProvider>
        <EmailsTable search={{}} navigate={vi.fn()} />
      </EmailsProvider>
    )

    const trigger = document.querySelector('[data-slot="select-trigger"]')
    expect(trigger?.textContent).toBe('100')

    await userEvent.click(trigger as HTMLElement)
    await vi.waitFor(() => {
      const options = Array.from(
        document.querySelectorAll('[data-slot="select-item"]')
      ).map((el) => el.textContent?.trim())
      expect(options).toContain('100')
    })
  })
})

describe('EmailsTable 「绑定订阅」列宽', () => {
  it('列宽为 w-40（不再为 w-64）', () => {
    const columns = getEmailBindingColumns({
      subscriptionLabels: new Map(),
      customerIdBySubscription: new Map(),
      customerNames: new Map(),
      poolNames: new Map(),
      subscriptionUrls: new Map(),
    })

    const column = columns.find((c) => c.id === 'subscriptionId')
    expect(column).toBeDefined()
    expect(column?.meta?.className).toBe('w-40')
  })
})

/** 按表头文案取该行单元格（非排序列表头为纯文本 div） */
function cellByHeader(row: Element | undefined, title: string) {
  if (!row) return undefined
  const headers = Array.from(document.querySelectorAll('thead th')).map(
    (th) => th.textContent?.trim() ?? ''
  )
  const index = headers.indexOf(title)
  if (index < 0) return undefined
  return row.querySelectorAll('td')[index] as HTMLElement | undefined
}

/**
 * TASK-081：订阅两列保留独立显示（不删列、不合并），且收窄后完整内容仍可读：
 * 「绑定订阅」单元格用 LongText（truncate + max-w-40），未绑定仍显示「未绑定」；
 * 「订阅链接」单元格 class 为 max-w-40 font-mono text-xs（不再 max-w-56），未绑定仍显示「-」。
 */
describe('EmailsTable 订阅两列收窄与 LongText', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setupListMocks()
  })

  it('「绑定订阅」单元格用 LongText 渲染（truncate + max-w-40），未绑定仍显示「未绑定」', async () => {
    await render(
      <EmailsProvider>
        <EmailsTable search={{}} navigate={vi.fn()} />
      </EmailsProvider>
    )

    const rows = Array.from(document.querySelectorAll('tbody tr'))
    const boundRow = rows.find((tr) =>
      tr.textContent?.includes('a@example.com')
    )
    const labelCell = cellByHeader(boundRow, '绑定订阅')
    expect(labelCell?.textContent?.trim()).toBe('订阅甲')
    const labelNode = labelCell?.querySelector('div') as HTMLElement | null
    expect(labelNode).not.toBeNull()
    expect(labelNode?.className).toContain('truncate')
    expect(labelNode?.className).toContain('max-w-40')

    const unboundRow = rows.find((tr) =>
      tr.textContent?.includes('b@example.com')
    )
    expect(cellByHeader(unboundRow, '绑定订阅')?.textContent?.trim()).toBe(
      '未绑定'
    )
  })

  it('「订阅链接」单元格 class 含 max-w-40 与 font-mono text-xs、不含 max-w-56，未绑定仍显示「-」', async () => {
    await render(
      <EmailsProvider>
        <EmailsTable search={{}} navigate={vi.fn()} />
      </EmailsProvider>
    )

    const rows = Array.from(document.querySelectorAll('tbody tr'))
    const boundRow = rows.find((tr) =>
      tr.textContent?.includes('a@example.com')
    )
    const urlCell = cellByHeader(boundRow, '订阅链接')
    expect(urlCell?.textContent?.trim()).toBe('https://sub.example.com/a')
    const urlNode = urlCell?.querySelector('div') as HTMLElement | null
    expect(urlNode).not.toBeNull()
    const cls = urlNode?.className ?? ''
    expect(cls).toContain('max-w-40')
    expect(cls).toContain('font-mono')
    expect(cls).toContain('text-xs')
    expect(cls).not.toContain('max-w-56')

    const unboundRow = rows.find((tr) =>
      tr.textContent?.includes('b@example.com')
    )
    expect(cellByHeader(unboundRow, '订阅链接')?.textContent?.trim()).toBe('-')
  })

  it('两列定义均保留（subscriptionId / subscriptionUrl），宽度均为 10rem（w-40 / max-w-40 ⇒ 合计 320px）', () => {
    const columns = getEmailBindingColumns({
      subscriptionLabels: new Map(),
      customerIdBySubscription: new Map(),
      customerNames: new Map(),
      poolNames: new Map(),
      subscriptionUrls: new Map(),
    })

    expect(columns.map((c) => c.id)).toContain('subscriptionId')
    expect(columns.map((c) => c.id)).toContain('subscriptionUrl')
    expect(
      columns.find((c) => c.id === 'subscriptionId')?.meta?.className
    ).toBe('w-40')
  })
})
