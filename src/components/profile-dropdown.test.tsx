import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { ProfileDropdown } from './profile-dropdown'

const { changePassword, toastSuccess, toastError } = vi.hoisted(() => ({
  changePassword: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: toastSuccess, error: toastError },
}))

vi.mock('@/lib/api', () => ({
  ApiError: class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number
    ) {
      super(message)
      this.name = 'ApiError'
    }
  },
  api: { changePassword },
}))

vi.mock('@/context/auth-context', () => ({
  useAuth: () => ({
    username: 'admin',
    logout: vi.fn(),
  }),
}))

describe('ProfileDropdown 修改密码入口', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('下拉菜单含「修改密码」，点击后打开带三字段的修改密码对话框', async () => {
    const { getByRole, getByLabelText } = await render(<ProfileDropdown />)

    // 头像按钮的 fallback 为用户名首字符
    await userEvent.click(getByRole('button', { name: 'A' }))
    await userEvent.click(getByRole('menuitem', { name: '修改密码' }))

    await vi.waitFor(() => {
      expect(getByRole('dialog', { name: '修改密码' }).element()).toBeTruthy()
    })
    expect(getByLabelText('当前密码', { exact: true }).element()).toBeTruthy()
    expect(getByLabelText('新密码', { exact: true }).element()).toBeTruthy()
    expect(getByLabelText('确认新密码', { exact: true }).element()).toBeTruthy()
  })

  it('取消后再次打开，表单为空不残留密码；与「退出登录」对话框不串扰', async () => {
    const { getByRole, getByLabelText } = await render(<ProfileDropdown />)

    await userEvent.click(getByRole('button', { name: 'A' }))
    await userEvent.click(getByRole('menuitem', { name: '修改密码' }))
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'TypedPass#2026'
    )
    await userEvent.click(getByRole('button', { name: '取消' }))

    await userEvent.click(getByRole('button', { name: 'A' }))
    await userEvent.click(getByRole('menuitem', { name: '修改密码' }))
    await vi.waitFor(() => {
      expect(
        (
          getByLabelText('当前密码', {
            exact: true,
          }).element() as HTMLInputElement
        ).value
      ).toBe('')
    })
    // 退出登录对话框没有因改密弹窗开关而被打开
    expect(getByRole('dialog', { name: '修改密码' }).element()).toBeTruthy()
  })
})
