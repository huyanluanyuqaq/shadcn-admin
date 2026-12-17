# Handoff 001 — TASK-066 实现与验证

- **日期：** 2026-12-17
- **From：** developer
- **To：** reviewer
- **分支：** `feat/TASK-066-subscription-email-required`

## 已完成

1. **契约收紧**：`subscriptionInputSchema.email` 改为 `z.string().email()` 创建必填；
   缺失/`null` 用 zod 4 `error` 函数给出「邮箱不能为空」；输出侧保持 `string | null`。
2. **归属互斥**：新增 `subscription-ownership.ts`，订阅管理取 `not(回落判据)`，
   邮箱管理沿用同一判据；`?includeFallenBack=true` 仅内部全量查找使用。
3. **归档双时钟**：客户到期只看 `customers.expire_at`，归档按链接时钟分流计数。
4. **前端**：订阅表单必填；客户表单「有链接必有邮箱」（对象级 superRefine）；
   映射函数不产出 `null`；对话框 PATCH 回落匹配订阅原邮箱；下拉全量查找。
5. **测试与脚本**：smoke 12 处载荷补 email + 8c 契约段；email-binding-check 场景 13~17；
   表单/对话框单测补必填用例；`api-contract.md` 补契约小节。
6. **CI 修复**：收敛 `EMAIL_FALLBACK_GRACE_MS` / `CustomerArchiveResult` 两个未使用导出
   （knip 红灯）；补建本任务档案（traceability 红灯）。

## 验证证据（原始输出摘要）

```text
$ pnpm build
✓ built in 2.48s

$ pnpm --filter server typecheck
（0 错误）

$ pnpm knip
（0 未使用导出）

$ pnpm vitest run
Test Files  27 passed (27)
     Tests  351 passed (351)

$ pnpm --filter server email-binding-check
[email-binding-check] 通过 99 / 失败 0

$ pnpm --filter server smoke
结果：189 通过 / 0 失败

$ pnpm lint
（0 问题）

$ pnpm exec prettier --check <改动文件>
All matched files use Prettier code style!
```

CI 实测（`4a40e50`）：install-lint-build / audit / smoke 通过；traceability 因缺任务档案
失败，本提交补齐档案后应转绿。

## 未完成 / 风险

- PR 待创建（本地无 gh CLI）；创建后需回填 Merge Record 的 PR 字段。
- 历史 `email IS NULL` 行不回填（人类裁决），编辑时由表单引导补填。
- 旧 API 客户端不带 `email` 创建订阅会 400（预期行为，已在契约文档登记）。

## Next Action

Reviewer 复核 diff 与证据 → CI 四项全绿 → rebase-merge → 回填 Merge Record。
