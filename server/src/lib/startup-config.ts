/**
 * 启动期安全配置校验（TASK-076 AC-2）。
 *
 * 与 `JWT_SECRET` 的 fail-fast 保持一致：生产环境缺失或为空的 `ADMIN_PASSWORD`
 * 必须拒绝启动，而不是带着默认口令上线。非生产保留默认口令，便于本地开发与冒烟。
 *
 * 纯函数、无 Node 依赖，便于在测试中直接断言（`env.ts` 只负责传值）。
 */

export const DEFAULT_ADMIN_PASSWORD = 'admin123'

export type AdminPasswordInput = {
  nodeEnv?: string
  adminPassword?: string
}

/**
 * 解析管理员口令。
 *
 * - 提供了非空白值：原样返回；
 * - 生产环境（`NODE_ENV=production`）缺失或为空：抛错拒绝启动；
 * - 非生产：回退默认口令。
 */
export function resolveAdminPassword(input: AdminPasswordInput): string {
  const provided = input.adminPassword?.trim() ? input.adminPassword : undefined
  if (provided !== undefined) return provided

  if (input.nodeEnv === 'production') {
    throw new Error('环境变量 ADMIN_PASSWORD 缺失或为空，生产环境拒绝使用默认口令，服务拒绝启动')
  }
  return DEFAULT_ADMIN_PASSWORD
}
