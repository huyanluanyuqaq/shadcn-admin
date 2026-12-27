# 管理员密码运维说明

单管理员系统的口令来源有两条：管理界面修改密码、部署目录 `.env` 的 `ADMIN_PASSWORD` 初始化与应急重置。本文给出可操作步骤与行为说明。

## 界面修改密码

1. 使用当前管理员账号登录系统。
2. 点击顶栏头像菜单或侧栏底部用户菜单中的「修改密码」。
3. 依次填写「当前密码」「新密码」「确认新密码」（新密码 8–72 个字符，且与当前密码不同）。
4. 点击「确认修改」。成功后浏览器会提示「密码已修改，请使用新密码重新登录」并自动退出跳转登录页。
5. 用新密码重新登录。

改密成功后，改密前签发的 JWT（含 `/api/auth/me` 与其余受保护接口）均失效，需重新登录获取新令牌。服务端同时写入内部标记 `auth.password_customized='true'`，用于记录口令已由界面自定义。

## 启动期口令策略

- 首次建号（库中无管理员）：用 `ADMIN_PASSWORD` 创建管理员账号。
- 尚未通过界面改密（`auth.password_customized` 未设为 `'true'`）且 `RESET_ADMIN_PASSWORD_ON_START=false`（默认）时，若环境变量 `ADMIN_PASSWORD` 与库内口令不一致，启动时会按 `ADMIN_PASSWORD` 更新库内口令（与改造前的环境变量改密习惯保持兼容）。
- 已通过界面改密（`auth.password_customized='true'`）且 `RESET_ADMIN_PASSWORD_ON_START=false`（默认）时，库内口令在启动时保持原样：普通重启与备份恢复均延续库内当前口令，不会被 `.env` 覆盖。
- `RESET_ADMIN_PASSWORD_ON_START=true`：下次启动用当前 `ADMIN_PASSWORD` 覆盖库内管理员口令，用于应急找回。
- 生产环境 `ADMIN_PASSWORD` 缺失或为空时，服务启动即拒绝（fail-fast）。

`RESET_ADMIN_PASSWORD_ON_START` 只在严格等于 `true` 时生效，其他取值按 `false` 处理。

## 应急找回步骤

忘记界面修改后的密码时，按以下顺序操作：

1. 在部署目录的 `.env` 中确认或设置目标口令 `ADMIN_PASSWORD=<新口令>`，并设置 `RESET_ADMIN_PASSWORD_ON_START=true`。
2. 执行 `docker compose up -d` 重启容器。
3. 用 `.env` 中的 `ADMIN_PASSWORD` 登录管理界面，验证可正常进入。
4. 建议立即在界面「修改密码」中设置自用新密码。
5. 将 `RESET_ADMIN_PASSWORD_ON_START` 改回 `false`，再次执行 `docker compose up -d` 使配置恢复默认。

第 4 步与第 5 步期间，若开关仍保持 `true`，下一次重启仍会按 `ADMIN_PASSWORD` 覆盖库内口令，因此务必先完成第 5 步。

## 回滚注意点

- 本功能只写 `admins.password_hash` 与 `settings.auth.password_customized`，未改动数据库表结构；回滚代码时直接回退版本即可，无需执行迁移。
- 若需撤销一次界面改密，可通过上述应急找回步骤用 `ADMIN_PASSWORD` 重置口令，随后把开关恢复 `false`。
- 备份文件随库保存 `admins` 与 `settings`，恢复备份后以备份内记录的口令为准；恢复后用新密码登录验证，再按需调整 `.env` 与 `RESET_ADMIN_PASSWORD_ON_START`。
