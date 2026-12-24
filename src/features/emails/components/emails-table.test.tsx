import type { EmailBinding } from '@shared/index'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { getEmailBindingColumns } from './emails-columns'
import { EmailsProvider } from './emails-provider'
import { EmailsTable } from './emails-table'

/**
 * TASK-080：邮箱管理列表默认每页 100 行 + 「绑定订阅」列宽 `w-64`。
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
  it('列宽为 w-64（不再为 w-44）', () => {
    const columns = getEmailBindingColumns({
      subscriptionLabels: new Map(),
      customerIdBySubscription: new Map(),
      customerNames: new Map(),
      poolNames: new Map(),
      subscriptionUrls: new Map(),
    })

    const column = columns.find((c) => c.id === 'subscriptionId')
    expect(column).toBeDefined()
    expect(column?.meta?.className).toBe('w-64')
  })
})
