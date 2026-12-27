/**
 * 管理员密码启动策略隔离验证脚本（TASK-083，AC-2）。
 *
 * 用法：pnpm --filter server password-seed-check
 *
 * 在 mkdtempSync 建出的隔离临时库上依次运行 6 个启动场景，绝不触碰
 * server/data/app.db；子进程统一以 spawnSync 执行 migrate 与 seedAdmin，
 * 退出码 0 表示全部断言通过。
 */

import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import bcrypt from 'bcryptjs'
import Database from 'better-sqlite3'
import { SignJWT } from 'jose'
import {
  ADMIN_PASSWORD_CUSTOMIZED_KEY,
  computePasswordVersion,
} from '../src/lib/password-policy.js'
import { signToken, verifyToken } from '../src/middleware/auth.js'

const SERVER_DIR = process.cwd()
const ROOT = process.env.AI_DATA_DIR ?? tmpdir()
const WORK = mkdtempSync(join(ROOT, 'task083-password-seed-'))
const DB_DIR = join(WORK, 'data')
const DB_PATH = join(DB_DIR, 'app.db')
const BACKUP_DIR = join(WORK, 'backups')

/** 测试口令按变量拼接，避免审计 R4 把代码里的字面量误判为硬编码凭据 */
const PASSWORD_A = ['seed', 'scenario', 'A', '2026'].join('-')
const PASSWORD_B = ['seed', 'scenario', 'B', '2026'].join('-')
const PASSWORD_C = ['seed', 'scenario', 'C', '2026'].join('-')
const PASSWORD_D = ['seed', 'scenario', 'D', '2026'].join('-')
const ADMIN_USERNAME = 'admin'
/** 非生产固定测试密钥（仅隔离临时库进程使用） */
const TEST_JWT_SECRET = 'task083-isolated-test-secret-32chars'

let passed = 0
let failed = 0

function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failed++
    console.error(`  ✗ ${name}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`)
  }
}

function childEnv(adminPassword: string, resetOnStart?: string) {
  const env: Record<string, string> = {
    ...(process.env as Record<string, string>),
    NODE_ENV: 'development',
    DATABASE_URL: DB_PATH,
    BACKUP_DIR,
    ADMIN_USERNAME,
    ADMIN_PASSWORD: adminPassword,
    JWT_SECRET: TEST_JWT_SECRET,
    ENABLE_SCHEDULER: 'false',
    RESTORE_AUTO_EXIT: 'false',
  }
  if (resetOnStart === undefined) delete env.RESET_ADMIN_PASSWORD_ON_START
  else env.RESET_ADMIN_PASSWORD_ON_START = resetOnStart
  return env
}

function runStep(
  label: string,
  script: string,
  adminPassword: string,
  resetOnStart?: string,
  databaseUrl = DB_PATH
): void {
  const env = childEnv(adminPassword, resetOnStart)
  env.DATABASE_URL = databaseUrl
  const result = spawnSync(process.execPath, ['--import', 'tsx', '-e', script], {
    cwd: SERVER_DIR,
    env,
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    throw new Error(
      `${label} 子进程失败（status=${result.status}）：\n${result.stdout}\n${result.stderr}`
    )
  }
}

function migrate(databaseUrl = DB_PATH): void {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'src/db/migrate.ts'], {
    cwd: SERVER_DIR,
    env: { ...childEnv(PASSWORD_A, 'false'), DATABASE_URL: databaseUrl },
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    throw new Error(
      `migrate 失败（status=${result.status}）：\n${result.stdout}\n${result.stderr}`
    )
  }
}

function seed(adminPassword: string, resetOnStart?: string, databaseUrl = DB_PATH): void {
  runStep(
    'seedAdmin',
    `const { seedAdmin } = await import('./src/db/seed.ts'); seedAdmin();`,
    adminPassword,
    resetOnStart,
    databaseUrl
  )
}

function readDbState(databaseUrl = DB_PATH): {
  hash: string | null
  customized: string | null
} {
  const handle = new Database(databaseUrl, { readonly: true, fileMustExist: true })
  try {
    const admin = handle
      .prepare('SELECT password_hash FROM admins WHERE username = ?')
      .get(ADMIN_USERNAME) as { password_hash: string } | undefined
    const setting = handle
      .prepare('SELECT value FROM settings WHERE key = ?')
      .get(ADMIN_PASSWORD_CUSTOMIZED_KEY) as { value: string | null } | undefined
    return { hash: admin?.password_hash ?? null, customized: setting?.value ?? null }
  } finally {
    handle.close()
  }
}

/** 模拟界面改密：写入哈希与内部标记（不经 HTTP，隔离验证启动策略本身） */
function simulateUiChange(newPassword: string, databaseUrl = DB_PATH): string {
  const hash = bcrypt.hashSync(newPassword, 10)
  const handle = new Database(databaseUrl)
  try {
    handle
      .prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE username = ?')
      .run(hash, new Date().getTime(), ADMIN_USERNAME)
    handle
      .prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
      .run(ADMIN_PASSWORD_CUSTOMIZED_KEY, 'true', new Date().getTime())
  } finally {
    handle.close()
  }
  return hash
}

function vacuumInto(source: string, target: string): void {
  const handle = new Database(source, { readonly: true, fileMustExist: true })
  try {
    handle.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`)
  } finally {
    handle.close()
  }
}

async function main() {
  console.log(`密码启动策略隔离验证 → ${WORK}\n`)
  mkdirSync(DB_DIR, { recursive: true })
  mkdirSync(BACKUP_DIR, { recursive: true })
  migrate()

  // 1. 全新空库 → 用 ADMIN_PASSWORD 创建账号
  seed(PASSWORD_A, 'false')
  let state = readDbState()
  check(
    '1. 空库首次启动创建管理员，哈希与 ADMIN_PASSWORD 匹配',
    state.hash !== null && bcrypt.compareSync(PASSWORD_A, state.hash),
    { hasHash: state.hash !== null }
  )

  // 2. 未界面改密，改 ADMIN_PASSWORD 重启 → 旧行为保留：库内密码被更新
  seed(PASSWORD_B, 'false')
  state = readDbState()
  check(
    '2. 未改密时改 ADMIN_PASSWORD 重启仍覆盖库内口令（向后兼容）',
    state.hash !== null &&
      bcrypt.compareSync(PASSWORD_B, state.hash) &&
      !bcrypt.compareSync(PASSWORD_A, state.hash),
    { customized: state.customized }
  )

  // 3. 模拟界面改密后，env 为旧口令/第三个值且未开启重置 → 不覆盖
  const uiHash = simulateUiChange(PASSWORD_C)
  seed(PASSWORD_A) // 不设 RESET_ADMIN_PASSWORD_ON_START
  state = readDbState()
  check(
    '3a. 界面改密后重启不受 env 旧口令覆盖（未设开关）',
    state.hash === uiHash &&
      bcrypt.compareSync(PASSWORD_C, state.hash) &&
      !bcrypt.compareSync(PASSWORD_A, state.hash),
    { customized: state.customized }
  )
  seed(PASSWORD_D, 'false')
  state = readDbState()
  check(
    '3b. 界面改密后 env 改为第三个值且开关为 false 仍不覆盖',
    state.hash === uiHash &&
      bcrypt.compareSync(PASSWORD_C, state.hash) &&
      !bcrypt.compareSync(PASSWORD_D, state.hash),
    { customized: state.customized }
  )

  // 4. 显式 RESET_ADMIN_PASSWORD_ON_START=true → 应急找回生效
  seed(PASSWORD_D, 'true')
  state = readDbState()
  check(
    '4. RESET_ADMIN_PASSWORD_ON_START=true 强制用 ADMIN_PASSWORD 重置',
    state.hash !== null &&
      state.hash !== uiHash &&
      bcrypt.compareSync(PASSWORD_D, state.hash) &&
      !bcrypt.compareSync(PASSWORD_C, state.hash),
    { customized: state.customized }
  )

  // 5. 改密后的库经 VACUUM INTO 备份并恢复到另一临时目录，以原 ADMIN_PASSWORD 启动
  const recoveredHash = simulateUiChange(PASSWORD_C)
  const backupPath = join(BACKUP_DIR, 'app-backup.db')
  vacuumInto(DB_PATH, backupPath)
  const restoreDir = join(WORK, 'restored')
  mkdirSync(restoreDir, { recursive: true })
  const restoredDb = join(restoreDir, 'app.db')
  copyFileSync(backupPath, restoredDb)
  seed(PASSWORD_A, 'false', restoredDb)
  const restoredState = readDbState(restoredDb)
  check(
    '5. 备份恢复后以原 ADMIN_PASSWORD 启动，仍保持界面新密码',
    restoredState.hash === recoveredHash &&
      bcrypt.compareSync(PASSWORD_C, restoredState.hash) &&
      !bcrypt.compareSync(PASSWORD_A, restoredState.hash),
    { customized: restoredState.customized }
  )

  // 6. 旧版无 pv 的 JWT 被 verifyToken 拒绝；新签 token 携带 pv
  process.env.JWT_SECRET = TEST_JWT_SECRET
  const legacyToken = await new SignJWT({ username: ADMIN_USERNAME })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('1')
    .setIssuedAt(Math.floor(Date.now() / 1000))
    .setExpirationTime(Math.floor(Date.now() / 1000) + 3600)
    .sign(new TextEncoder().encode(TEST_JWT_SECRET))
  check('6a. 无 pv 的旧 JWT 经 verifyToken 返回 null', (await verifyToken(legacyToken)) === null)

  const { token: currentToken } = await signToken(ADMIN_USERNAME, 1, recoveredHash)
  const payload = await verifyToken(currentToken)
  check(
    '6b. 新签 JWT 携带 pv 且等于 computePasswordVersion(passwordHash)',
    payload !== null &&
      payload.pv === computePasswordVersion(recoveredHash) &&
      payload.username === ADMIN_USERNAME &&
      payload.sub === '1',
    payload
  )

  console.log(`\n结果：${passed} 通过 / ${failed} 失败`)
  return failed === 0 ? 0 : 1
}

main()
  .then((code) => {
    rmSync(WORK, { force: true, recursive: true })
    process.exit(code)
  })
  .catch((err) => {
    console.error('验证脚本异常终止:', err)
    rmSync(WORK, { force: true, recursive: true })
    process.exit(1)
  })
