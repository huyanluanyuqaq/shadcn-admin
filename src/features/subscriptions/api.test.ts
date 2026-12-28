import { useEffect, createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { SubscriptionInput } from '@shared/index'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { dashboardKeys } from '@/features/dashboard/queries'
import {
  invalidateSubscriptionRelatedQueries,
  useBulkDeleteSubscriptions,
  useCreateSubscription,
  useDeleteSubscription,
  useSyncSubscription,
  useSyncSubscriptions,
  useUpdateSubscription,
} from './api'

const { apiMock } = vi.hoisted(() => ({
  apiMock: {
    post: vi.fn(),
    patch: vi.fn(),
    deleteRequest: vi.fn(),
    delete: vi.fn(),
    get: vi.fn(),
  },
}))

vi.mock('@/lib/api', () => ({ api: apiMock }))

/**
 * TASK-084：订阅同步/写操作成功后，仪表盘「存在同步失败的订阅」警示必须
 * 随失败数动态失效。
 *
 * 失效域固定为 `dashboardKeys.stats` + `subscriptionKeys.root`，使用精确
 * queryKey；同步失效放在 `onSettled`，保证成功或失败结果都在接口 resolve 后触发。
 */
type SubscriptionMutation = {
  mutateAsync: (input: unknown) => Promise<string | undefined>
}

const HOOKS: Record<string, () => SubscriptionMutation> = {
  create: useCreateSubscription as unknown as () => SubscriptionMutation,
  update: useUpdateSubscription as unknown as () => SubscriptionMutation,
  delete: useDeleteSubscription as unknown as () => SubscriptionMutation,
  bulkDelete:
    useBulkDeleteSubscriptions as unknown as () => SubscriptionMutation,
  sync: useSyncSubscription as unknown as () => SubscriptionMutation,
  syncMany: useSyncSubscriptions as unknown as () => SubscriptionMutation,
}

function RunSubscriptionMutation({
  hookName,
  variables,
  onRun,
  onLog,
}: {
  hookName: string
  variables: unknown
  onRun: (promise: Promise<string | undefined>) => void
  onLog: (event: string) => void
}) {
  const hook = HOOKS[hookName] as () => SubscriptionMutation
  const mutation = hook()
  useEffect(() => {
    onLog('mutationStart')
    const promise = mutation.mutateAsync(variables).catch(() => undefined)
    onRun(promise)
    onLog('mutationReady')
  }, [mutation, variables, onRun, onLog])

  return null as ReactNode
}

type HarnessResult = {
  eventLog: string[]
  promise: Promise<string | undefined>
}

let runPromise: Promise<string | undefined>

async function renderMutation(harness: {
  hookName: string
  variables: unknown
}): Promise<HarnessResult> {
  const eventLog: string[] = []
  const onRun = (promise: Promise<string | undefined>) => {
    runPromise = promise
  }

  render(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RunSubscriptionMutation, {
        hookName: harness.hookName,
        variables: harness.variables,
        onRun,
        onLog: (event) => eventLog.push(event),
      })
    )
  )

  await vi.waitFor(() => {
    expect(runPromise).toBeDefined()
  })
  return { eventLog, promise: runPromise }
}

const invalidateKeys = (): string[][] =>
  invalidateSpy.mock.calls.map((call) => {
    const first = call[0] as
      | { queryKey?: Array<string> | undefined }
      | undefined
    return first?.queryKey?.map(String) ?? []
  })

async function assertExactSyncKeys() {
  await vi.waitFor(() => {
    expect(invalidateSpy.mock.calls.length).toBeGreaterThan(0)
  })

  const keys = invalidateKeys()
  expect(keys).toContainEqual(['dashboard', 'stats'])
  expect(keys).toContainEqual(['subscriptions'])
  invalidateSpy.mock.calls.forEach((call) => {
    const first = call[0] as
      | { queryKey?: Array<string> | undefined }
      | undefined
    expect(first?.queryKey).toBeDefined()
  })
}

async function assertMutationSyncKeys() {
  await vi.waitFor(() => {
    expect(invalidateSpy.mock.calls.length).toBeGreaterThan(0)
  })
  await assertExactSyncKeys()
}

const createSubscriptionInput: SubscriptionInput = {
  name: '订阅-A',
  url: 'https://example.com/sub',
  email: 'sync@example.com',
  enabled: true,
  trafficUsed: 0,
  cronExpr: '0 */6 * * *',
  skipTlsVerify: false,
}

let queryClient: QueryClient
let invalidateSpy: {
  mock: { calls: Array<(unknown | string | Array<string>)[]> }
}

beforeEach(() => {
  vi.clearAllMocks()

  queryClient = new QueryClient()
  invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

  apiMock.post.mockResolvedValue({
    id: 1,
    ok: true,
    changed: true,
    lastError: null,
  })
  apiMock.patch.mockResolvedValue({
    id: 1,
    ok: true,
    changed: true,
    lastError: null,
  })
  apiMock.delete.mockResolvedValue(undefined)
})

describe('invalidateSubscriptionRelatedQueries', () => {
  it('debug-key-integrity', () => {
    expect(dashboardKeys.stats).toBeDefined()
    expect(dashboardKeys.stats).toEqual(['dashboard', 'stats'])
  })

  it('精确失效仪表盘统计与订阅列表，不使用全量失效', async () => {
    await invalidateSubscriptionRelatedQueries(queryClient)
    assertExactSyncKeys()
  })
})

describe('订阅写操作后的精确失效', () => {
  it('AC-5：新建成功后失效 dashboard/stats 与 subscriptions', async () => {
    const { eventLog, promise } = await renderMutation({
      hookName: 'create',
      variables: createSubscriptionInput,
    })
    await promise.catch(() => undefined)

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })

  it('AC-5：更新成功后失效 dashboard/stats 与 subscriptions', async () => {
    const { eventLog, promise } = await renderMutation({
      hookName: 'update',
      variables: {
        id: 1,
        input: { name: '订阅-A-更新' },
      },
    })
    await promise.catch(() => undefined)

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })

  it('AC-5：删除成功后失效 dashboard/stats 与 subscriptions', async () => {
    const { eventLog, promise } = await renderMutation({
      hookName: 'delete',
      variables: { id: 1 },
    })
    await promise.catch(() => undefined)

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })

  it('AC-5：批量删除成功后失效 dashboard/stats 与 subscriptions', async () => {
    const { eventLog, promise } = await renderMutation({
      hookName: 'bulkDelete',
      variables: { ids: [1, 2] },
    })
    await promise.catch(() => undefined)

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })
})

describe('同步后的精确失效', () => {
  it('AC-1 / AC-2：单条同步成功后失效 dashboard/stats 与 subscriptions', async () => {
    const { eventLog, promise } = await renderMutation({
      hookName: 'sync',
      variables: 1,
    })
    await promise.catch(() => undefined)

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })

  it('AC-1：批量同步成功后失效 dashboard/stats 与 subscriptions', async () => {
    const { eventLog, promise } = await renderMutation({
      hookName: 'syncMany',
      variables: [1, 2],
    })
    await promise.catch(() => undefined)

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })

  it('AC-3 / AC-4：同步失败结果仍失效 dashboard/stats 与 subscriptions', async () => {
    apiMock.post.mockRejectedValueOnce(new Error('同步失败：上游超时'))

    const { eventLog, promise } = await renderMutation({
      hookName: 'sync',
      variables: 1,
    })
    await promise

    expect(eventLog).toContain('mutationStart')
    expect(eventLog).toContain('mutationReady')
    await assertMutationSyncKeys()
  })
})
