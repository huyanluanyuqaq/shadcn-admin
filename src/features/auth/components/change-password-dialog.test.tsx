import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { ApiError } from '@/lib/api'
import { ChangePasswordDialog } from './change-password-dialog'

const { changePassword, logout, toastSuccess, toastError } = vi.hoisted(() => ({
  changePassword: vi.fn(),
  logout: vi.fn(),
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
  useAuth: () => ({ logout }),
}))

function formMessages(): string[] {
  return Array.from(
    document.querySelectorAll('[data-slot="form-message"]')
  ).map((el) => el.textContent ?? '')
}

function renderDialog() {
  return render(<ChangePasswordDialog open onOpenChange={() => {}} />)
}

describe('ChangePasswordDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    changePassword.mockResolvedValue({ changed: true })
    logout.mockResolvedValue(undefined)
  })

  it('三个密码字段均可通过 label 唯一定位', async () => {
    const { getByLabelText } = await renderDialog()
    for (const label of ['当前密码', '新密码', '确认新密码']) {
      expect(getByLabelText(label, { exact: true }).elements().length).toBe(1)
    }
  })

  it('新密码不足 8 位 → 显示中文校验错误且不发请求', async () => {
    const { getByLabelText, getByRole } = await renderDialog()
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'OldPass#2026'
    )
    await userEvent.type(getByLabelText('新密码', { exact: true }), 'short')
    await userEvent.type(getByLabelText('确认新密码', { exact: true }), 'short')
    await userEvent.click(getByRole('button', { name: '确认修改' }))

    await vi.waitFor(() => {
      expect(formMessages()).toContain('新密码长度至少为 8 位')
    })
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('两次输入的新密码不一致 → 显示中文错误且不发请求', async () => {
    const { getByLabelText, getByRole } = await renderDialog()
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'OldPass#2026'
    )
    await userEvent.type(
      getByLabelText('新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.type(
      getByLabelText('确认新密码', { exact: true }),
      'OtherPass#2026'
    )
    await userEvent.click(getByRole('button', { name: '确认修改' }))

    await vi.waitFor(() => {
      expect(formMessages()).toContain('两次输入的新密码不一致')
    })
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('新密码与当前密码相同 → 显示中文错误且不发请求', async () => {
    const { getByLabelText, getByRole } = await renderDialog()
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'SamePass#2026'
    )
    await userEvent.type(
      getByLabelText('新密码', { exact: true }),
      'SamePass#2026'
    )
    await userEvent.type(
      getByLabelText('确认新密码', { exact: true }),
      'SamePass#2026'
    )
    await userEvent.click(getByRole('button', { name: '确认修改' }))

    await vi.waitFor(() => {
      expect(formMessages()).toContain('新密码不能与当前密码相同')
    })
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('合法提交调用 api.changePassword，参数精确等于三字段', async () => {
    const { getByLabelText, getByRole } = await renderDialog()
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'OldPass#2026'
    )
    await userEvent.type(
      getByLabelText('新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.type(
      getByLabelText('确认新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.click(getByRole('button', { name: '确认修改' }))

    await vi.waitFor(() => {
      expect(changePassword).toHaveBeenCalledOnce()
    })
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'OldPass#2026',
      newPassword: 'NewPass#2026',
      confirmPassword: 'NewPass#2026',
    })
  })

  it('后端返回「当前密码不正确」→ 不登出、弹窗保持打开并展示字段错误', async () => {
    changePassword.mockRejectedValue(new ApiError('当前密码不正确', 400))
    const { getByLabelText, getByRole, getByText } = await renderDialog()
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'WrongPass#2026'
    )
    await userEvent.type(
      getByLabelText('新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.type(
      getByLabelText('确认新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.click(getByRole('button', { name: '确认修改' }))

    await vi.waitFor(() => {
      expect(formMessages()).toContain('当前密码不正确')
    })
    expect(toastError).toHaveBeenCalledWith('当前密码不正确')
    expect(logout).not.toHaveBeenCalled()
    expect(getByText('修改密码').element()).toBeTruthy()
  })

  it('修改成功 → 弹出成功提示并执行登出', async () => {
    const { getByLabelText, getByRole } = await renderDialog()
    await userEvent.type(
      getByLabelText('当前密码', { exact: true }),
      'OldPass#2026'
    )
    await userEvent.type(
      getByLabelText('新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.type(
      getByLabelText('确认新密码', { exact: true }),
      'NewPass#2026'
    )
    await userEvent.click(getByRole('button', { name: '确认修改' }))

    await vi.waitFor(() => {
      expect(logout).toHaveBeenCalledOnce()
    })
    expect(toastSuccess).toHaveBeenCalledWith(
      '密码已修改，请使用新密码重新登录'
    )
  })
})
