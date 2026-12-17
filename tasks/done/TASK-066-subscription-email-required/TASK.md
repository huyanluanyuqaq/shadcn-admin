# TASK-066 — 订阅 email 创建必填与到期回落归属互斥

> **本文件是 Task 的唯一事实来源。** 任何 Agent 接手此 Task 前必须先读完本文件。

---

## Meta

```yaml
Task ID: TASK-066
Title: 订阅 email 创建必填与到期回落归属互斥
Workflow: feature
Status: DONE
Priority: P1
Level: L
Owner: ""
Owner Since: ""
Assigned Role: developer
Created: 2026-12-17
Updated: 2026-12-18
Branch: feat/TASK-066-subscription-email-required
Requires Human Approval: false
```

> **Level 判定为 L 的理由：** 跨模块（shared 契约 / server / 前端 / 测试脚本 / 契约文档），
> 且属**破坏性契约变更**——API 入参收紧，旧客户端创建订阅不带 `email` 会收到 400。

---

## Objective

所有订阅都必须关联邮箱（人类裁决 2026-12-17）。此前 `email` 可空，订阅到期回落到
邮箱管理时可能没有 `email_bindings` 行可承接，出现「订阅管理隐藏、邮箱管理也查不到」
两边都看不到的记录。本任务把入参 `email` 收紧为 `z.string().email()` 创建必填，并配套
归属互斥过滤，保证同一条订阅只在一侧可见。

---

## Background

TASK-053 引入的「到期回落」判据原本只在邮箱管理侧生效：回落记录**同时**仍出现在订阅管理。
2026-12-17 人类裁决两条：① 订阅 email 创建必填，回落必然有绑定行承接；② 两个列表互斥，
同一条订阅只在一侧可见。两项裁决共同消除了「两边都显示」与「两边都看不到」的空窗。

---

## Scope

- `shared/src/schema/entities.ts`：`subscriptionInputSchema.email` 创建必填；
  输出 `subscriptionSchema.email` 保持 `string | null`（历史 null 行不回填）。
- `server/src/services/subscription-ownership.ts`（新增）：两列表共用的回落判据。
- `server/src/routes/resources.ts` / `lib/crud.ts`：订阅列表排除已回落订阅；
  `?includeFallenBack=true` 逃生口仅供内部全量查找。
- `server/src/services/customer-archive.ts`：归档按双时钟分流计数与日志。
- 前端：订阅表单必填、客户表单条件必填、映射函数与对话框载荷、下拉全量查找。
- 测试与脚本：smoke 载荷与 8c 契约段、email-binding-check 场景 13~17、表单/对话框单测。
- 文档：`docs/technical/api-contract.md` 契约小节。

## Non-Scope

- 不回填、不迁移历史 `email IS NULL` 订阅行（人类裁决）。
- 不改数据库 schema / 迁移（约束在入参层，列保持可空）。
- 不动 `src/components/ui/`、`src/routeTree.gen.ts` 等生成/托管文件。
- 不改认证、密钥相关代码。

---

## Requirements

1. `POST /subscriptions` 缺失或 `null` 的 `email` → 400「邮箱不能为空」；
   空串/非法邮箱 → 400「邮箱格式不正确」。
2. `PATCH` 经 `.partial()`：`email` 可省略；显式 `null`/空串/非法一律 400（禁止清空）。
3. zod 4 写法约束：不得使用已移除的 `required_error`/`invalid_type_error`；
   不得对会被 `.partial()` 的 schema 加对象级 refinement。
4. 两个列表互斥：订阅管理与邮箱管理共用同一回落判据，`?includeFallenBack=true`
   仅用于内部下拉/URL 匹配。
5. 客户到期归档只看 `customers.expire_at`；归档后按订阅链接时钟分流并计数。
6. 前端：填了订阅链接必须填邮箱；仅注册态可无邮箱；映射函数不产出会被 400 拒绝的 null。
7. 每个提交的 footer 含 `Refs: TASK-066`；CI 四项作业全绿（install-lint-build / audit /
   traceability / smoke）。

---

## Acceptance Criteria

- [x] AC-1: 创建缺/`null` email → 400「邮箱不能为空」；空串/非法 → 400「邮箱格式不正确」（真实路由实测）
- [x] AC-2: PATCH 省略 email → 200 且保持原值；`null`/空串/非法 → 400（场景 17 实测）
- [x] AC-3: 输出 `Subscription.email` 类型为 `string | null`，历史 null 行不回填
- [x] AC-4: 回落订阅仅出现在邮箱管理；`includeFallenBack=true` 全量查找可用（场景 14 实测）
- [x] AC-5: 客户归档只按 `customers.expire_at` 判定，链接到期不误触发（场景 15 实测）
- [x] AC-6: 前端条件必填在真实 Chromium 中拦截提交（对话框用例实测）
- [x] AC-7: `tsc -b` / server typecheck / knip / lint / prettier 全过
- [x] AC-8: 全量 vitest 351 项、email-binding-check 99 项、smoke 189 项全过
- [ ] AC-9: PR 合并（本 PR 内完成）

---

## File Scope

```yaml
File Scope:
  - shared/src/schema/entities.ts
  - server/src/services/subscription-ownership.ts
  - server/src/services/customer-archive.ts
  - server/src/routes/resources.ts
  - server/src/lib/crud.ts
  - server/scripts/smoke.ts
  - server/scripts/email-binding-sync-check.ts
  - src/features/subscriptions/**
  - src/features/customers/**
  - src/features/emails/queries.ts
  - docs/technical/api-contract.md
  - tasks/review/TASK-066-subscription-email-required/**
Non-Scope (files):
  - src/components/ui/**            # shadcn 托管组件
  - src/routeTree.gen.ts            # 生成文件
  - server/drizzle/**               # 无迁移
  - .agent-framework/**             # 只读副本
```

---

## Implementation Plan

1. 修复上一轮遗留的 zod 4 兼容问题（`.partialKey` 不存在、`required_error` 被移除、
   字段级 refine 无 `ctx.parent`）。
2. 落地共享契约与归属互斥判据。
3. 前端表单、映射与载荷适配。
4. 更新 smoke / email-binding-check / 单测与契约文档。
5. 修复 CI：收敛未使用导出（knip）；补建本档案使 traceability 通过。

---

## Verification Plan

| 验证项 | 方式 | 命令 / 步骤 |
|--------|------|------------|
| AC-1/AC-2 | 实跑 | `pnpm --filter server email-binding-check`（场景 17，10 项断言） |
| AC-3 | 类型 | `pnpm build:shared && pnpm --filter server typecheck` |
| AC-4/AC-5 | 实跑 | email-binding-check 场景 13~16 |
| AC-6 | 浏览器 | `pnpm vitest run`（Chromium 真实浏览器） |
| AC-7 | 静态 | `pnpm knip` / `pnpm lint` / `pnpm exec prettier --check` |
| AC-8 | 实跑 | `pnpm vitest run`；`pnpm --filter server smoke`（隔离库 + mock 上游） |
| AC-9 | 平台 | PR 必需检查全绿后 rebase-merge |

---

## Current State

**已合并（DONE）。** PR #57 于 `2026-12-17T16:14:31Z` 以 rebase-merge 合入 `main`
（合并后 head `ff6caea5a77dbb3c7e014724dced194ee0a597bf`）；合并后 CI run `50098234058`
与 Docker run `50098234040` 均 **success**。任务目录已归档至 `tasks/done/`。

---

## Changed Files

| 文件 | 变更类型 | 说明 |
|------|---------|------|
| shared/src/schema/entities.ts | 修改 | email 创建必填 + 输出侧 nullable 覆写 |
| server/src/services/subscription-ownership.ts | 新增 | 回落判据（两列表共用） |
| server/src/routes/resources.ts | 修改 | 订阅列表排除回落 + includeFallenBack 逃生口 |
| server/src/lib/crud.ts | 修改 | listCondition 接收 query |
| server/src/services/customer-archive.ts | 修改 | 双时钟分流计数与日志；收敛导出 |
| server/scripts/smoke.ts | 修改 | 12 处载荷补 email + 8c 契约段 + 通知断言重算 |
| server/scripts/email-binding-sync-check.ts | 修改 | 场景 13~17 |
| src/features/subscriptions/data/schema.ts（+test） | 修改 | 表单必填 + 映射不归一 null |
| src/features/subscriptions/components/subscriptions-action-dialog.tsx | 修改 | 占位文案「必填」 |
| src/features/subscriptions/api.ts | 修改 | URL 匹配全量查找 |
| src/features/customers/data/schema.ts（+test） | 修改 | 条件必填 superRefine + 映射省略键 |
| src/features/customers/components/customers-action-dialog.tsx（+test） | 修改 | PATCH 邮箱回落 + 夹具/用例适配 |
| src/features/emails/queries.ts | 修改 | 订阅下拉全量查找 |
| docs/technical/api-contract.md | 修改 | email 必填契约 + 归属互斥口径 |
| tasks/review/TASK-066-*/TASK.md | 新增 | 本档案 |
| tasks/review/TASK-066-*/handoffs/2026-12-17-implementation.md | 新增 | 交接记录 |

---

## Test Evidence

```text
$ pnpm build                      # tsc -b && vite build
✓ built in 2.48s

$ pnpm --filter server typecheck
（0 错误）

$ pnpm knip
（0 未使用导出）

$ pnpm vitest run
Test Files  27 passed (27)
     Tests  351 passed (351)

$ pnpm --filter server email-binding-check     # 隔离临时库
[email-binding-check] 通过 99 / 失败 0

$ pnpm --filter server smoke                   # 隔离库 + mock 上游
结果：189 通过 / 0 失败

$ pnpm lint && pnpm exec prettier --check ...
（0 问题；All matched files use Prettier code style!）
```

---

## Known Issues

1. 历史 `email IS NULL` 订阅行保留不回填，编辑时表单要求补填；输出类型保持 `string | null`。
2. smoke 中「该订阅暂未使用」通知断言按新规则重算：email 必填后该分支对新数据不可达，
   历史 null 场景仍由 `notification-format.test.ts` 单测覆盖。
3. 直接调 API 的旧客户端不带 email 会收到 400（契约收紧，预期行为）。

---

## Handoff

| # | From | To | 日期 | 摘要 |
|---|------|----|------|------|
| 001 | developer | reviewer | 2026-12-17 | 实现与本地验证完成，移交审查；证据见 handoffs/2026-12-17-implementation.md |
| 002 | developer | coordinator | 2026-12-18 | 合并后回填 Merge Record（merged_at / merge_commit_sha / CI / Docker / 镜像 tag）并归档到 tasks/done/ |

**Next Action：** Reviewer 复核 diff 与证据；CI 全绿后 rebase-merge。

---

## Merge Record

| 要素 | 值 |
|------|-----|
| PR | [#57](https://github.com/huyanluanyuqaq/shadcn-admin/pull/57)，分支 `feat/TASK-066-subscription-email-required`；rebase-merge 后 head：`af3a3aa`（实现）+ `ff6caea`（Merge Record 回填） |
| 合并策略 | rebase-merge（`AGENTS.md` §14.2 默认） |
| 提交数 | 2（`af3a3aa` 实现 + `ff6caea` Merge Record 回填；均为 rebase 后 SHA） |
| merged_at | `2026-12-17T16:14:31Z`（`merged_by=huyanluanyuqaq`） |
| merge_commit_sha | `ff6caea5a77dbb3c7e014724dced194ee0a597bf`（40 位） |
| 合并后 CI run | `50098234058` —— Continuous Integration / `event=push` / `head_sha=ff6caea…` / **success**；作业 `install-lint-build` / `audit` / `traceability` / `smoke` 全 success |
| 合并后 Docker run | `50098234040` —— Build and Push Docker Image / `event=push` / `head_sha=ff6caea…` / **success** |
| 镜像 tag | `sha-ff6caea` —— 由 `docker.yml` 的 metadata-action 规则 `type=sha,format=short` 对 `head_sha=ff6caea…` 推导（run 日志需认证拉取，本次未取日志行）；`latest` 未推进 |
| 审查记录 | 无独立审查记录（会话内自查，证据见 handoffs/2026-12-17-implementation.md）；如需独立审查可补 |

---

## Task Rules

- [补充] 不得回填历史 `email IS NULL` 行（人类裁决）；不得为通过检查而放宽断言。
- [补充] 禁止直推 `main`；合并走 PR + rebase-merge。

---

## Notes

- 本任务由 2026-12-17 会话直接裁决立项；`Level: L` 因跨模块 + 破坏性契约变更。
- 上一轮 CI 红灯（knip 未使用导出）已在本任务内修复；traceability 红因缺任务档案，
  由本档案补齐。
