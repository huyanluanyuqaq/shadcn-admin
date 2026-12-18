# TASK-067 — 文档与代码漂移审计（2026-12-18）

> **本文件是 Task 的唯一事实来源。**

---

## Meta

```yaml
Task ID: TASK-067
Title: 文档与代码漂移审计（2026-12-18）
Workflow: docs
Status: DONE
Priority: P3
Level: S
Owner: ""
Owner Since: ""
Assigned Role: developer
Created: 2026-12-18
Updated: 2026-12-18
Branch: docs/TASK-067-doc-code-drift
Requires Human Approval: false
```

> **Level 判定为 S 的理由：** 仅文档修正，无代码/接口/数据变更，验收标准 ≤ 3 条。

---

## Objective

对照最新 `main`（`07c9bb9`）的代码与 schema，审计仓库文档中的过时描述并修正，
消除「文档说 A、代码是 B」的失真。

## Findings（审计结果）

| # | 文档位置 | 过时描述 | 代码事实（证据） |
|---|---------|---------|-----------------|
| F-1 | `docs/technical/api-contract.md` 筛选段 | TASK-066 插入的「订阅 email 必填」段落插在「订阅 q 匹配字段」句子中间，括号说明「（三者 OR 模糊匹配…）」被孤立 | 纯格式错位，由本次 TASK-066 文档改动引入 |
| F-2 | `docs/architecture/overview.md:144` | `email_bindings` 关键字段写 `email(唯一)` | `server/src/db/schema.ts:184` `uniqueIndex('uq_email_bindings_email_pool').on(t.email, t.poolId)`（迁移 0008） |
| F-3 | `docs/architecture/overview.md:158` | 「`email` 建唯一索引 —— 一对一，同一邮箱同一时间只属于一条订阅」 | 同上：复合唯一 `(email, pool_id)`；同一邮箱可绑定不同供应商（TASK-052，2026-11-01 修订） |
| F-4 | `AGENTS.md:109` | 「smoke.ts 端到端冒烟（31 项）」 | 当前 smoke 实跑 189 项（最近一次输出 `结果：189 通过 / 0 失败`） |
| F-5 | `docs/architecture/overview.md:142` | `subscriptions` 关键字段未列 `email` | `subscriptionInputSchema.email` 创建必填（人类裁决 2026-12-17） |

## Non-Scope

- 不回溯修改 `tasks/**` 历史档案（框架规定历史记录不回溯）。
- 不改代码、schema、迁移。
- `README.md` 为上游原文（AGENTS.md §4 已声明），其 Clerk 等表述属历史快照，不在本次范围。

## Acceptance Criteria

- [x] AC-1: F-1~F-5 全部修正，且修正后与代码/schema 一致
- [x] AC-2: `prettier --check` 通过；`audit-project.py` FAIL=0；`check-traceability.py` PASS
- [x] AC-3: PR [#59](https://github.com/huyanluanyuqaq/shadcn-admin/pull/59) 已以 rebase-merge 合入 `main`（`2ee86a0`）

## Changed Files

| 文件 | 变更类型 | 说明 |
|------|---------|------|
| docs/technical/api-contract.md | 修改 | 恢复筛选段与 q 匹配说明的段落顺序 |
| docs/architecture/overview.md | 修改 | 复合唯一索引（2 处）+ subscriptions 补 email 字段 |
| AGENTS.md | 修改 | smoke 项数 31 → 189 |
| tasks/review/TASK-067-doc-code-drift/TASK.md | 新增 | 本档案 |

## Verification

```text
$ pnpm exec prettier --check docs/technical/api-contract.md docs/architecture/overview.md AGENTS.md tasks/review/TASK-067-doc-code-drift
All matched files use Prettier code style!

$ python shared/scripts/audit-project.py
PASS=9 FAIL=0 WARN=5 SKIP=0

$ python scripts/check-traceability.py --base origin/main
[traceability] PASS
```

## Merge Record

| 要素 | 值 |
|------|-----|
| PR | [#59](https://github.com/huyanluanyuqaq/shadcn-admin/pull/59) |
| 合并策略 | rebase-merge（`AGENTS.md` §14.2 默认） |
| 提交数 | 1（rebase 后 `2ee86a0`） |
| merged_at | `2026-12-18T03:16:23Z` |
| merge_commit_sha | `2ee86a0eccc383fabe2a968918d440acce8e5c8a`（40 位） |
| 合并后 CI run | PR 侧 run（head `eb43d2a3`）：`audit` / `traceability` / `install-lint-build` / `smoke` 全 success |
| 审查记录 | 无独立审查记录（会话内自查） |

## Known Issues

1. 审计为**抽样式**（聚焦 email 契约、归属互斥、唯一索引、计数类表述），未逐字全量校对 22 份文档。
2. `overview.md` §5.4 的「邮箱模块语义（2026-10-10 用户确认修正）」标题保留原始日期，正文已按 TASK-052 口径更新。
