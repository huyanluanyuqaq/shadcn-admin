import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { changePasswordSchema, type ChangePasswordInput } from '@shared/index'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, api } from '@/lib/api'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { PasswordInput } from '@/components/password-input'

type ChangePasswordDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const emptyValues: ChangePasswordInput = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
}: ChangePasswordDialogProps) {
  const { logout } = useAuth()
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: emptyValues,
  })

  // 弹窗关闭时清空已输入密码，不在 state/DOM 中长期残留
  useEffect(() => {
    if (!open) form.reset(emptyValues)
  }, [open, form])

  const onSubmit = async (values: ChangePasswordInput) => {
    setSubmitting(true)
    try {
      await api.changePassword(values)
      toast.success('密码已修改，请使用新密码重新登录')
      onOpenChange(false)
      form.reset(emptyValues)
      try {
        await logout()
      } catch {
        // logout 内部已忽略接口失败；此处兜底避免未处理拒绝
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '修改密码失败，请稍后重试'
      const isWrongCurrent =
        message === '当前密码不正确' ||
        (error instanceof ApiError &&
          error.status === 400 &&
          message !== '请输入当前密码' &&
          message !== '新密码长度至少为 8 位' &&
          message !== '新密码长度不能超过 72 个字符' &&
          message !== '请确认新密码' &&
          message !== '两次输入的新密码不一致' &&
          message !== '新密码不能与当前密码相同')
      if (isWrongCurrent) {
        form.setError('currentPassword', { type: 'server', message })
      }
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(state) => {
        if (!state) form.reset(emptyValues)
        onOpenChange(state)
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader className='text-start'>
          <DialogTitle>修改密码</DialogTitle>
          <DialogDescription>
            输入当前密码与新密码完成修改。修改成功后需要重新登录，旧会话立即失效。
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id='change-password-form'
            onSubmit={form.handleSubmit(onSubmit)}
            className='space-y-4'
          >
            <FormField
              control={form.control}
              name='currentPassword'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>当前密码</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder='请输入当前密码'
                      autoComplete='current-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='newPassword'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>新密码</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder='至少 8 位，最多 72 个字符'
                      autoComplete='new-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='confirmPassword'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>确认新密码</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder='请再次输入新密码'
                      autoComplete='new-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type='submit'
            form='change-password-form'
            disabled={submitting}
          >
            {submitting && <Loader2 className='animate-spin' />}
            确认修改
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
