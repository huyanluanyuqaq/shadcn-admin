# GitHub 能力记录 — shadcn-admin

> **本文件是事实陈述，不是规则。** 它记录本仓库在 GitHub 上的**实际**能力与实测结论。
> 不得写入未验证的假设，**不得把「计划配置」写成「已配置」**。
>
> 协作规则见 [`../agent-collaboration.md`](../agent-collaboration.md) 与 [`../../AGENTS.md`](../../AGENTS.md) §14；本文件只记录平台事实，不复制规则。

**最后更新：** 2026-12-21（TASK-077：复核 `required_status_checks.contexts` 仍为 3 项，`ci.yml` 第 4 个作业 `smoke` 未入列；见 §3 / §8）；2026-11-02（TASK-056 合并后收口：`traceability` **已由主控位加入必需检查**，`contexts` 实测含 3 项；Issues 已关闭、自动删分支已开启）；2026-12-18 仅同步协作规程引用，未重新实测平台状态
**更新者：** 执行位（TASK-056）；文档引用调整随协作规程重构；2026-12-21 由执行位（TASK-077）补记 `smoke` 并复核平台状态

> ⚠️ **平台事实会漂移，且改动不进入版本历史。** 本文中所有「可变事实」在跨会话引用前
> 都应重新实测；已发现的漂移记录在 [§8](#8-平台事实漂移记录)。

---

## 1. 仓库可见性与计划等级

| 项 | 值 |
| ---- | ---- |
| 仓库可见性 | **public**（`satnaing/shadcn-admin` 的 fork，本仓库 `huyanluanyuqaq/shadcn-admin`） |
| 所属计划等级 | 未确认（个人账号） |
| 可否启用分支保护 / 规则集 | **已实测可用**（2026-10-14 启用**经典分支保护**并生效，见 §2；`rulesets` 仍为 `[]` —— 本次刻意走经典版，因其字段名与本制度一致且行为更可预期） |
| 例外名单可否配置 | **未实测**（本次**未配置任何 bypass**；`enforce_admins = true` 意味着已显式选择「不允许绕过」） |
| Issues 是否启用 | **否**（`has_issues=false`，2026-11-02 实测，由 TASK-056 关闭）。**本项曾经历 `false → true → false`**，见 §8 漂移记录 |
| Projects 是否启用 | 是（`has_projects=true`） |
| 合并后自动删除源分支 | **是**（`delete_branch_on_merge=true`，2026-11-02 实测；TASK-056 将其改为 `true`，**前值未取证** —— 本任务首次以原始输出记录该项） |

---

## 2. 默认分支保护配置

**复核命令：** `gh api repos/huyanluanyuqaq/shadcn-admin/branches/main/protection`
（2026-10-15 实测：返回 **200**；配置前为 **404 Branch not protected**）

| 设置项 | 应设值 | 本项目实际状态（2026-10-15 实测；2026-11-02 逐字段复核） | 对应 API 字段 |
| ------ | ------ | -------------- | ------------- |
| 要求合并前必须经过 PR | 启用 | **✅ 已启用** | `required_pull_request_reviews` 为**对象**（非 `null`） |
| 要求批准 | **0** | **✅ `0`** | `required_pull_request_reviews.required_approving_review_count` |
| 要求状态检查通过 | 启用（选定 §3 的检查） | **✅ 已启用**，选定 `install-lint-build` + `audit` + `traceability`（共 **3** 项；第 3 项于 2026-11-02 由主控位加入） | `required_status_checks.checks[].context` |
| 要求分支为最新 | 启用 | ⚪ **未启用**（`strict = false`） | `required_status_checks.strict` |
| 不允许绕过上述设置 | 启用 | **✅ 已启用** | `enforce_admins.enabled = true` |
| 允许强制推送 | 禁用 | **✅ 已禁用** | `allow_force_pushes.enabled = false` |
| 允许删除分支 | 禁用 | **✅ 已禁用** | `allow_deletions.enabled = false` |
| 线性历史 / 会话解决 / 锁定分支 | 不启用 | ⚪ 均未启用 | `required_linear_history` / `required_conversation_resolution` / `lock_branch` |

> **两项刻意偏离，及理由（本节不写"应设但未做"以外的任何含糊表述）：**
> - **「要求分支为最新」未启用**：勾选后每次合并前都必须先同步 `main`。
>   在单实例串行流程中它只增加往返、不增加安全性（`pull_request` 触发的检查本就针对**合并后的结果**运行）。
>   留作后续可选项。
> - **线性历史未启用**：`rebase-merge` 已在 `AGENTS.md` §14.2 **文档化**，但暂不交由平台强制 ——
>   以便在确需 merge commit 时不被锁死。**这是一处已知的「文档有、平台无」项**（见 §5）。

> ⚠️ **配置分支保护时最容易踩的坑（本次已实测踩中，务必保留）：**
> 网页上 `Require approvals` 的下拉**只有 1–6，没有 `0`**。「0 次审批」的**唯一 UI 表达是不勾该子项**
> （父项 `Require a pull request before merging` **保持勾选**）。若在此处填了任意 ≥1 的值，
> **单账号仓库的所有 PR 将永久无法合并** —— 协作者仅一人（作者不能自审）⇒ 无人可提供批准。
>
> **判据（勿混）：** `required_pull_request_reviews` 返回 **`null`** = PR 要求**未启用**；
> 返回**带 `url` 的对象**（哪怕 `count = 0`）= PR 要求**已启用**。**不能只看 count 是否为 0。**

**2026-11-02 逐字段复核结论：** 本节除「要求状态检查通过」一行的**选定项**由 2 项增至 3 项
（`traceability`）外，其余字段与 2026-10-15 实测**逐字段一致** —— `strict=false`、
`enforce_admins.enabled=true`、`required_approving_review_count=0`、`allow_force_pushes.enabled=false`、
`allow_deletions.enabled=false`、`required_linear_history=false`、`lock_branch=false`。
复核原始输出见 TASK-056 合并后收口的 `handoffs/HANDOFF-002-implementer-to-coordinator.md`。

**配置方式：** 网页界面 / 命令行 / 接口 —— **均无法通过提交文件完成**。
本次由用户在网页端完成；**Agent 亦具备该权限**（见 §6），是否代做属授权问题而非能力问题。

**生效证据：** 见 §4 的 V1 / V2 / V4 / V5 / V6 实测结果 —— 本节描述的是**已生效**的配置，
不是计划。**自锁风险**（见 §8 末）在本次配置下**已真实具备**。

---

## 3. 必需检查清单

选定为必需检查的作业名（与工作流文件中的作业名**必须一致**）：

| 检查名 | 来源工作流 | 类别 | 是否必需 |
| ------ | ---------- | ---- | -------- |
| `install-lint-build` | [`../../.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | 静态 / 格式 / 测试 / 构建 | **是** |
| `audit` | [`../../.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | 本地仓库审计（R1–R9） | **是** |
| `traceability` | [`../../.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | 交付可追溯性（PR 内提交须引用真实任务） | **是**（2026-11-02 起，`gh api` 实测已在 `contexts` 中） |
| `smoke` | [`../../.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | 端到端冒烟（隔离快照库） | **否**（仅 PR 上报；2026-11-02 / 2026-12-21 实测 `contexts` 均不含它） |

**权威声明位置：** [`../../AGENTS.md`](../../AGENTS.md) §14（本节与其保持一致）。
`shared/scripts/audit-project.py` 的 R8 会校验 `AGENTS.md` 声明的必需检查名与对应工作流的实际作业名一致。

**实测（2026-11-02，主控位把它加入必需检查之后复跑）：**
`required_status_checks.contexts` = `["audit", "install-lint-build", "traceability"]`（三项齐全），
`strict = false`，`checks` 中三项的 `app_id` 均为 `15368`。因此 `traceability` **当前是门禁**，
红灯会阻止合并。原始输出见 TASK-056 合并后收口的 Handoff。

**复核（2026-12-21，TASK-077，只读）：** `ci.yml` 共 4 个作业：`install-lint-build`、`audit`、`traceability`、`smoke`。
`smoke` 于 2026-11-04 随 TASK-060 加入，仅 `pull_request` 触发；`required_status_checks.contexts` 仍为
`["audit", "install-lint-build", "traceability"]`（3 项），`smoke` **不在必需检查内**，红灯不阻止合并。
平台事实会漂移，跨会话引用前按 §8 重新实测。

> **启用顺序（不可颠倒；本任务已按此顺序执行完毕，本条作为历史说明保留）：**
> ① 本作业先随 TASK-056 合并进 `main`（PR #29，`merge_commit_sha` `4958eb1`）；
> ② 2026-11-02 由主控位把它加入必需检查。
> 若颠倒，所有 PR 会永久等待一个在默认分支上不存在的作业，
> 而 `enforce_admins=true` 没有绕过通道 —— 与 §8 末的自锁风险同源。
> 后续新增任何检查作业仍须遵守该顺序：**先在默认分支落地作业，再加入必需检查。**

**检查的触发条件：** `pull_request` 到 `main` **与** `push` 到 `main`

**检查是否在合并之前运行：** **是**（V3 实测成立，2026-10-14）
**必需检查是否真的阻止合并：** **是**（V4 实测成立，2026-10-14 —— 见 §4）

> ✅ 分支保护**已配置**（见 §2），故上述两项检查**已构成门禁**：
> 合并被平台强制、直推 `main` 被平台拒绝（§4 的 V1 / V2 有原始输出）。
>
> ⚠️ 但门禁的有效性**依赖 `ci.yml` 自身可运行**。若某次改动破坏 `ci.yml`
> （YAML 非法 → 检查永不上报），则**合并与直推会同时被阻**，
> 唯一逃生是所有者从网页端修改或停用规则 —— 即**自锁风险**，见 §8 末。

---

## 4. 待验证项实测结果

**未实测前一律填「未实测」，不得默认成立。**

| 编号 | 待验证项 | 实测结论 | 实测日期 | 若不成立的影响 |
| ---- | -------- | -------- | -------- | -------------- |
| V1 | 状态检查能否拦截**直接推送**到默认分支（兴趣项） | **是** —— 拒绝消息**同时明列** `2 of 2 required status checks are expected`（完整输出见下） | 2026-10-14 | 检查退化为提示（本设计主要由「要求 PR」承担，非成立条件） |
| V2 | 例外名单为空时，**所有者**是否仍受约束 | **是** —— 以**仓库所有者身份**（SSH `huyanluanyuqaq`）直推被拒；同一时期推送**非 `main` 分支成功** | 2026-10-14 | 禁强制推送 / 禁删分支对所有者无强制力 |
| V3 | 检查是否在合并前于工作分支运行 | **是**（run [`38531690034`](https://github.com/huyanluanyuqaq/shadcn-admin/actions/runs/38531690034)：`pull_request` 事件、发布在 PR 分支、两作业全绿） | 2026-10-14 | 检查无法构成门禁 |
| V4 | 必需检查未通过时，合并是否确实被阻止 | **是** —— 探针 PR [#3](https://github.com/huyanluanyuqaq/shadcn-admin/pull/3)（install-lint-build 失败）→ mergeable_state: blocked；PUT /pulls/3/merge 返回 **HTTP 405** Required status check "install-lint-build" is failing.；main 未变动 | 2026-10-14 | 门禁失效 |
| V5 | 必需检查**全绿**时，所有者（批准数 = 0）能否正常合并**自己的 PR**（阳性对照，与 V4 成对） | **是** —— TASK-033 的 PR [#4](https://github.com/huyanluanyuqaq/shadcn-admin/pull/4) 全绿时合并，PUT /pulls/4/merge 返回 merged: true ⇒ 门禁**不误伤**合规交付 | 2026-10-15 | 门禁误伤合规交付（见 §2 的 UI 陷阱：批准数误配 ≥ 1 会让单账号仓库所有 PR 永久无法合并） |
| V6 | 必需检查**traceability** 未通过时，合并是否确实被阻止 | **是** —— 探针 PR [#35](https://github.com/huyanluanyuqaq/shadcn-admin/pull/35)（提交信息故意无 `Refs` footer）→ `mergeable_state: blocked`；`PUT /pulls/35/merge` 返回 **HTTP 405** `Required status check "traceability" is failing.`；`origin/main` SHA 前后不变（`ea95b89`） | 2026-11-03 | 门禁失效 |

**V6 的原始输出**（探针 PR #35，`traceability` 失败时）：

```
gh pr view 35 --json mergeable,mergeStateStatus
  → {"mergeable":"MERGEABLE","mergeStateStatus":"BLOCKED"}

gh api -X PUT repos/huyanluanyuqaq/shadcn-admin/pulls/35/merge
  → HTTP 405
     {"message":"Required status check \"traceability\" is failing.",
      "documentation_url":"https://docs.github.com/articles/about-protected-branches",
      "status":"405"}

git rev-parse origin/main（合并尝试前） → ea95b8978c4957c7804b66aedec72eea6a058a82
git rev-parse origin/main（合并尝试后） → ea95b8978c4957c7804b66aedec72eea6a058a82（相同 ✅）
```

> **V5 编号裁决（TASK-034，2026-10-15）：** 本节 V5 原义为「直推被拒」，与 V1/V2 实质重复；现已裁决：V5 = 「绿灯可合并」阳性对照（本行所载义），「直推被拒」旧义由 V1 / V2 承载。原 V5 义已迁移至 V6（`traceability` 拦截实证）。


**V5 的原始输出**（探针 PR #4，2026-10-15，全绿时）：

```
PUT /repos/.../pulls/4/merge  → {"merged": true}
main                          → 正常推进（0ea1916）
```

**V4 的原始输出**（探针 PR #3，install-lint-build 失败时）：

> **V1 与 V2 不可合并成一条：** 两者出自**同一次直推测试**（同一份 `GH006` 拒绝输出），但**所问不同** ——
> V2 问「所有者是否受约束」（`enforce_admins` 生效），V1 问「必需检查自身是否参与拦截」
> （检查名**同时**出现在拒绝理由中）。两者都成立，但**不能混为一条结论**，
> 也**不能据此声称「仅靠必需检查即可拦住直推」** —— 本项目的直推防线以「要求 PR」为主。

**实测方法（已执行）：** ① 用一个**纯文档的最小变更**走完整流程（分支 → PR → CI → 审查 → 合并），
验证「流程可用」；② 用**两次刻意触发的被拒操作**验证「门禁真拦」——
一次直推尝试、一个故意让 CI 红灯的探针 PR。两者均在用户**单独授权**后执行。

> **执行记录：** ① 由 PR [#1](https://github.com/huyanluanyuqaq/shadcn-admin/pull/1) 与
> [#2](https://github.com/huyanluanyuqaq/shadcn-admin/pull/2) 完成（V3 成立）；
> ② 于 2026-10-14 分支保护配置完成**之后**执行 —— **直推被拒**（V1 / V2）、
> **红灯 PR 的合并被服务端拒绝**（V4）；**绿灯 PR 正常合并**（V5（阳性对照），2026-10-15，PR #4）。探针 PR #3 已关闭、其分支已删除、`main` 未受影响。
>
> 注意：V1 / V2 需要一次**刻意失败的直推尝试**，属破坏性操作。本次经授权后执行，
> 因**未成功推送，故未产生任何远端残留**（本地探针分支亦已删除）。

**首次真实交付的实测结果（2026-10-14，载体 = TASK-031 的 PR #1）：**

| 观察项 | 实测结果 | 证据 |
| ------ | -------- | ---- |
| 交付请求可创建、可审查、可合并 | **成立** | PR #1（本仓库**首个 PR**）：`merged_at` = `2026-10-14T08:42:46Z`，`merge_commit_sha` = `da93f4b`，`merged_by` = `huyanluanyuqaq` |
| 检查在**合并前**运行 | **成立**（V3） | 三次 `pull_request` 运行（`38531690034` / `38532099210` / `38536855765`）均在合并之前、发布在 PR 分支、全部绿 |
| 合并落点正确、提交可追溯 | **成立** | `main` 由 `05bf884` → `da93f4b`（rebase-merge）；每个提交 footer 含 `Refs: TASK-031` |
| 合并**不**触发对外发布（D8 解耦） | **成立** | 合并后 `main` 上**只有** `Continuous Integration`（run `38537067337`），**无** `Build and Push Docker Image`；对照历史：TASK-028 / 029 / 030 合并到 `main` 时**均有**该运行 |
| 合并**被门禁拦截**（V4） | **当时不适用** → **现已成立** | 该次合并发生在分支保护配置**之前**：当时 `gh api .../branches/main/protection` 返回 **404 Branch not protected**、`rulesets` → `[]`，故它是**人工判断**的结果、**不是**平台强制的结果。**此结论已被本节 V4 的 2026-10-14 实测取代**（现为「成立」） |

> ⚠️ **本记录的要点：** 该次合并**证明了流程可用**，但**没有证明门禁有效** ——
> 那时分支保护尚未配置。**门禁有效性由本节 V1 / V2 / V4 于同日稍后单独实测、
> V5（阳性对照）于 2026-10-15 经 PR #4 取得阳性对照，结论为全部成立。**
> 两者是**两件不同的结论**，不得混为一谈。

---

## 5. 制度-平台落差披露

记录**未被平台强制**的文档约定。本表是平台落差事实的唯一口径，规则见 [`../agent-collaboration.md`](../agent-collaboration.md)。
「**保证来源**」列区分三类：**平台设置**（由 GitHub 强制）；**仓库文件**（随版本化，
不由平台强制但**不依赖人的自觉**）；**自觉（约定）**（既不平台强制、也不由文件保证）。
**判据（2026-11-02 起）：**「平台设置」一列的值一律以
`gh api repos/huyanluanyuqaq/shadcn-admin/branches/main/protection/required_status_checks`
（以及 `/protection` 全量）的**实测输出**为准，**不得**以本文档的既有陈述代替实测 ——
本表曾因只改一侧而发生过一次不实断言（TASK-031）。

| 文档约定 | 平台是否强制 | 保证来源 | 说明与补救 |
| -------- | ------------ | -------- | ---------- |
| 禁止直接推送默认分支 | **是**（2026-10-14 起） | **平台设置**（经典分支保护：「要求合并前必须经过 PR」） | 已实测：以**所有者身份**直推被 `GH006` 拒绝（§4 V1 / V2）。⚠️ **平台配置不在版本历史内**，其新鲜度无法自证，见 §8 |
| 合并前必须通过必需检查 | **是**（2026-10-14 起；必需检查集于 2026-11-02 由 2 项扩为 3 项） | **平台设置**（`gh api …/protection/required_status_checks` 实测 `contexts` = `install-lint-build` + `audit` + `traceability`） | 已实测：红灯 PR 的合并被服务端以 **HTTP 405** 拒绝（§4 V4）；`traceability` 入列见 TASK-056 合并后收口 |
| 合并策略为 `rebase-merge`（不留 merge commit） | **否** | 自觉（约定）+ 仓库文档 | `required_linear_history` **未启用**，平台不会阻止 merge commit；如需强制须另开该选项（§2） |
| 实现者 ≠ 批准者 | **否**（单一平台身份） | 自觉（约定） | 必需批准数固定为 **0**，平台**不提供**第二人批准；由主控位与执行位两个独立会话 + `TASK.md` 审查记录保证 |
| 合并前必须经过实质审查 | **否** | 自觉（约定） | 审核结论写入 `TASK.md` 的审核段并随 PR 合并；不设独立审查文件 |
| 提交信息 / 分支命名规范 | **否** | 自觉（约定） | 由约定和 `traceability` 检查承担 |
| 合并与对外发布解耦 | **否**（平台不强制任何发布行为） | **仓库文件**（`docker.yml` 的 metadata `enable=${{ github.ref_type == 'tag' }}` 门禁） | 合并**会**产出 `sha-*` 镜像，但 `latest` 仅在 tag 时前进；拦截点是 metadata 门禁，**不是触发器**（触发器对 `main` 与 tag 均开启）。实测见 §4 |
| 高风险操作需人类批准 | **否** | 自觉（制度门禁） | 审批必须人类显式给出，主控位只能发起 |

> **固定披露项：** 平台审计**无法区分**「执行位的自我确认」与「主控位的独立审查」，
> 因为两者在审计记录中是同一个平台身份。因此独立性靠两个独立会话与席位边界保证，
> 不把平台当作独立审查的强制来源。

---

## 6. 自动化能力现状

| 能力 | 现状 | 前置条件 |
| ---- | ---- | -------- |
| Git 分支 / 提交 / 推送 | **可用**（SSH 身份 `huyanluanyuqaq`，仓库所有者） | — |
| Actions 运行 CI | **可用**（已在 `push main` 与 `pull_request` 上运行） | — |
| `gh` CLI 创建 / 合并 PR | **可用**（2026-10-14 把 `gh` 重新认证为 `huyanluanyuqaq` 后实测：`permissions` 为 `admin: true, maintain: true, push: true, pull: true, triage: true`） | — |
| `gh` 读取仓库 / 运行记录 | 可用 | — |
| `gh workflow run` / 重跑作业 | **不可用（且已裁决不再补救，HD-2，2026-10-21）**：token scopes 为 `gist, read:org, repo`，**缺 `workflow`**；人类已裁决**不补、接受限制**（不再留 open TODO，详见 §7 #6）。仅影响手动触发工作流与重跑作业，不影响 PR / 推送 / 分支保护 | ~~`gh auth refresh -h github.com -s workflow`~~（**不得擅自执行**——属 HD-2 裁决范围外的人力动作） |
| 修改分支保护 / 规则集 | **权限具备，但 Agent 侧未实测**：`admin: true`（实测），且同一账号已成功在网页端完成配置 ⇒ 权限成立；**但 Agent 调用写接口（`PUT .../protection`）从未实际执行过** | 管理员权限 + 网页端或 API |
| 由平台事件自动触发本地 Agent | **否** | 需可达的 Agent 运行时（本项目未建设） |
| 受控自动合并 | **否（刻意不启用）** | 前置条件（分支保护 + 必需检查 + 合并与发布解耦）**已于 2026-10-14 全部满足**；但本设计的合并属层 3（人类授权）动作，故**不自动化** |

**当前自动化级别：** Level 1（手动协作）

**当前活动 `gh` 身份：** `huyanluanyuqaq`（凭据存于系统 keyring）；`ndldsn` 仍保留为**非活动**账号，
可用 `gh auth switch --user <login>` 切换。

> **★ 历史教训（保留）**：2026-10-14 曾出现「Git 推送可用 / `gh` 不可用」的分裂状态，
> 原因是二者使用**不同的凭据**——推送走 SSH 密钥（`huyanluanyuqaq`），
> 而 `gh` 走 OAuth token（当时是另一个对本仓库只有只读权限的身份 `ndldsn`）。
> 现已把 `gh` 重新认证为同一身份；但**「能推分支」与「能建 PR」始终是两套凭据，不能互相推断**。

---

## 7. 未决与待办

> **历史说明：** 下表中 D13「回写并入下一个任务」的旧裁决已于 2026-12-18 被现行协作规程取代。
> 现在任务在同一个 PR 内收口（PASS 后任务单改为 DONE 并移入 `done/`），**不做任何合并后回写**；
> 此处保留原文仅作审计留痕，以 [`../agent-collaboration.md`](../agent-collaboration.md) 为准。

| # | 事项 | 责任人 | 阻塞什么 |
| - | ---- | ------ | -------- |
| 1 | ~~**裁决 D13**：合并后的回写路径（§4 禁止直推 ⟷ §6 要求合并后回写）~~ → ✅ **已裁决（2026-10-15）：用户选定「乙」= 选项 C** —— 回写**并入下一个任务的交付请求**；**回归终止于深度 1**（永不产生「回写专用请求」⇒ 选项 D「终端豁免」在 C 下**不再需要**）。原选项 B（直推豁免）因与真门禁冲突已失效；选项 A 因**每任务审查成本翻倍**（实测）已弃用。落地载体 = TASK-035 | 用户 | ——（**已闭环**） |
| 2 | ~~**确认交付请求模板在网页端的渲染**（阶段 2 遗留的唯一验收项）~~ → ✅ **已确认关闭（2026-10-15）**：用户打开 `compare/main...chore/TASK-033-stage3-record?expand=1` 目视确认模板**已正确预填**且未提交 | 用户 | ——（**已闭环**） |
| 3 | ~~**V5 的阳性对照**（必需检查全绿时，所有者能否正常合并自己的 PR）~~ → ✅ **已取得（2026-10-15，TASK-033 的 PR [#4](https://github.com/huyanluanyuqaq/shadcn-admin/pull/4)）**：绿灯时 `PUT /pulls/4/merge` 返回 `merged: true` ⇒ 「审批数 = 0 **不会**卡住合并」，与 V4（红灯 → HTTP 405）互为对照 | 用户 + Agent | ——（**已闭环**）。※ 注：本项标题中的「**V5**」曾有编号冲突，**已经 TASK-034 裁决（2026-10-15）**：V5 = 本项所问的「绿灯可合并」阳性对照义；「直推被拒」旧义由 V1 / V2 承载（见 §4 裁决注） |
| 4 | ~~**D12**：删除已并入 `main` 的远端分支~~ → ✅ **已授权并执行（2026-10-15）**：删除 **7** 条（TASK-028/029/030 三条 + TASK-031 两条 + TASK-033 两条）。**执行前逐条核验**：3 条 `feat/TASK-02x` 为 `main` 祖先；4 条 `chore/TASK-03x-*` 有已合并 PR 且 head SHA 与分支 tip 一致 ⇒ 无内容丢失。远端在**D12 执行时点**仅剩 `main`（本任务自身的分支除外） | 用户 | ——（**已闭环**） |
| 5 | 依赖漏洞审计是否纳入 CI（需评估外部网络带来的噪声） | 主控位 | 供应链 CVE 门禁（当前仅 Dependabot 覆盖「有更新时提 PR」） |
| 6 | ~~补 `workflow` scope~~ → ❌ **已裁决不补（HD-2，2026-10-21，人类最终决定，不再留作 open TODO）**：接受「经 HTTPS 推送含 `.github/workflows/**` 的改动会失败」这一限制（实测补救命令为 `gh auth refresh -h github.com -s workflow`，**不得擅自执行**）。当前 `gh` 的 Git 操作协议为 **SSH**，推送不受该 scope 影响；若推送被拒**立即停工上报**，禁止改用网页手动改文件绕过 PR 门禁 | 用户 | 手动 `workflow_dispatch` 与重跑作业**不可用**（此为本裁决接受的限制，非缺陷）；不影响创建 / 合并 PR 与分支保护配置 |
| 7 | ~~升级 `actions/checkout@v4` → `v5`~~ → ✅ **已完成（2026-10-21，TASK-047）**：`docker.yml` 的 checkout 已由 v4 升 v5（`ci.yml` 两处此前已是 v5），`grep -rn "actions/checkout@" .github/workflows/` 全部命中 `@v5`；并由 Dependabot 的 `github-actions` 生态（weekly，TASK-047 将 monthly 提频）持续跟进后续版本 —— Node 20 弃用告警不再出现于本仓工作流 | 执行位 | ——（**已闭环**） |
| 8 | 可选：启用「要求分支为最新」或线性历史（理由见 §2） | 用户 | 更严格的门禁；当前**刻意未启用** |

> **已完成 —— 2026-10-14（阶段 2 收口）：**
> ① `gh` 以仓库所有者身份重新认证（详见 §8）；
> ② 修正框架文档中 4 处「Issues 关闭」的过时表述（详见 §8）；
> ③ **首个真实交付请求 PR #1 走通全流程**（创建 → 三次 CI → 独立审查 + 3 轮复审 → rebase-merge 合入 `main`），实测结果见 §4；
> ④ TASK-031 的归档（`Status = DONE` + 移入 `tasks/done/`）随 PR [#2](https://github.com/huyanluanyuqaq/shadcn-admin/pull/2) 合并生效。
>
> **已完成 —— 2026-10-14（阶段 3 第一件：平台门禁）：**
> ⑤ **分支保护配置完成**（用户在网页端操作，逐字段见 §2）。`gh api .../branches/main/protection` 由 **404 → 200**；
> ⑥ **V1 / V2 / V4 实测全部成立**（§4）。探针 PR #3 已关闭、其远端与本地分支均已删除，`main` 未受影响
> （V5 阳性对照属 2026-10-15，见下方 ⑨）；
> ⑦ **`stale.yml` 已处置**（见该文件内注释：去除定时触发 + 禁用 PR 侧处理）。
>
> **已完成 —— 2026-10-15（阶段 3 收口）：**
> ⑧ **TASK-033 闭环**：主体交付请求 PR [#4](https://github.com/huyanluanyuqaq/shadcn-admin/pull/4)
> （`main` `e3231e7`→`0ea1916`）与归档回写 PR [#5](https://github.com/huyanluanyuqaq/shadcn-admin/pull/5)
> （→`94c5880`）均已 **rebase-merge**；门禁结论落到 §1–§8，`stale.yml` 已处置，两处反向失真已修正；
> ⑨ **本表第 1–4 项全部闭环**（见上方各行）—— D13 裁决为 **C**、模板渲染已确认、**V5 阳性对照已取得**、D12 已执行；
> ⑩ **D8 解耦第四次独立复现**（合并后 `main` 仍无 `Build and Push Docker Image` 运行）。
>
> **★ D13 裁决的落地（2026-10-15 · 选项 C）：** 合并后的回写**并入下一个任务的交付请求**，
> **不再开「回写专用」分支** —— TASK-031 的 `chore/TASK-031-archive-record` 与
> TASK-033 的 `chore/TASK-033-archive-record` 属**选项 A 期的历史做法**，此后不再产生。
> 当时相关规范曾进入旧公共规范副本；该副本及旧同步体系已在 2026-12-18 协作机制重构中移除，
> 现行规则见 [`../agent-collaboration.md`](../agent-collaboration.md) 与 [`../git-workflow.md`](../git-workflow.md)。
> **已接受的代价：** 在下一个任务出现之前，最近完成的任务**保持 `Status = REVIEW`、留在 `tasks/review/`**
> —— 即协议 §9 的「状态与目录一致」检查**在该窗口内不成立**。这是**已裁决的代价，不是缺陷**。
> **回归终止于深度 1**：任何 `Merge Record` 至多**延后一个任务**补记，不会无限套娃；
> 原选项 D（终端豁免）因此在 C 下**不再需要**。
>
> **⚠️ 本表为何「就地标记 ✅」而不重排编号：** 表中项目编号被**多处交叉引用**
> （TASK-033 的 `Known Issues` 10 / 11 与 `handoffs/2026-10-15-archive-review.md` 均引用「§7 第 3 项」）。
> 重排会**静默破坏**那些引用 ⇒ 故**保留编号、就地标记**。这是**刻意的取舍**，不是遗漏。

---

## 8. 平台事实漂移记录

平台设置可以**在版本控制之外被改动**，且改动不会留下任何可追溯的证据
（个人账号的审计日志不通过 API 开放）。因此本文中任何**可变事实**都属于易腐信息，
跨会话引用前应重新实测。下表记录已发现的漂移。

| 事实 | 原记录（附原始输出） | 实测值（最新实测） | 影响 |
| ---- | --------------------------------- | -------------------- | ---- |
| `has_issues` | `false`（Issues 关闭） | **`true`** | 阶段 1 问题清单 P-01「Issue 载体不可用」不再成立。**D2 决策不变**，但其理由须改写为「避免双写 + 独立 clone 后任务状态仍完整」，而**不能**再引用「Issues 不可用」 |
| `gh` 身份 | `ndldsn`（对本仓库 `pull` 只读） | **`huyanluanyuqaq`**（`admin: true`） | §6「`gh` 不可用」的结论作废；「由 Agent 创建 / 合并 PR」的阻塞解除 |
| 分支保护状态 | **无**（`GET /branches/main/protection` → **404 Branch not protected**、`protected: false`、`rulesets: []`） | **已配置**（`protection` → **200**，逐字段见 §2） | ⚠️ **本行是唯一一条「有意改动」而非「漂移」的记录**：2026-10-14 阶段 3 由用户在网页端完成，属**已知且已登记**的变更。列于此处是因为它同样属**不在版本历史内的可变事实** —— 若某天它变回 404，那才是漂移 |

| `has_issues` | `false`（阶段 1）→ `true`（2026-10-14，**漂移**） | **`false`**（2026-11-02 实测，TASK-056 **有意关闭**） | 关闭原因不是「不需要」：关闭前该通道实际不可用 —— 唯一入口是指向上游 Discussions 的 `contact_link`，且 `blank_issues_enabled: false`，建不出任何 Issue。**D2 决策不变**，其理由不依赖 Issues 的开关状态 |
| `delete_branch_on_merge` | **未实测（本任务首次记录该项）** —— 改动前未执行 `gh api` 取证，PR 前的能力记录亦无该项留痕 | **`true`**（2026-11-02 实测，TASK-056 **有意开启**） | 分支清理从「靠人记得」变为平台自动执行，制度与实践的落差消除 |

| `required_status_checks.contexts` | `["audit", "install-lint-build"]`（2026-10-14 配置时 2 项；TASK-056 合并前由执行位与主控位各自实测，原始输出见 TASK-056 的 `HANDOFF-001`） | **`["audit", "install-lint-build", "traceability"]`**（2026-11-02 实测，TASK-056 合并**之后**由**主控位**加入） | 平台门禁的**集合**扩增：`traceability` 由「非门禁」变为「门禁」。`AGENTS.md` §14.1/§14.4、`agent-collaboration.md` §4/§6、本文件 §2/§3/§5 中相关陈述已逐处更正，清单见 TASK-056 合并后收口的 Handoff |

> **本表 2026-11-02 的各项均为「有意改动」而非漂移**（执行载体 TASK-056 / 其合并后收口，用户已裁决）。
> 列于本节的理由与 2026-10-14 那次相同：它们同样是**不在版本历史内**的可变事实；
> 若某天变回原值，那才是漂移。
>
> ⚠️ 其中 `delete_branch_on_merge` 的**改动前值未取证**（见上行「原记录」列）：
> 本任务未在改动前执行 `gh api`，PR 前的能力记录亦无该项留痕。
> 因此**不得**据此断言「此前为 `false`」—— 此处只记录「已实测为 `true`」这一事实。

**漂移的取证方法：** 同一批读取中 `has_projects` 与 `has_wiki` 与阶段 1 记录**逐项一致**，
仅 `has_issues` 不同——**逐字段对照**才能区分「设置被改动」与「当初读错」。
只对比单一字段会得出错误结论。

**复核命令（引用本文件前请重跑）：**

```bash
gh api repos/huyanluanyuqaq/shadcn-admin \
  --jq '{has_issues, has_projects, has_wiki, has_discussions, private, permissions}'
```

**结论：** 能力记录的价值取决于**新鲜度**，而新鲜度无法靠文档自身保证。
这是「制度 ≠ 平台」在**时间维度**上的表现：不仅「计划的配置」不等于「已生效的配置」，
**「上个月实测过的配置」同样不等于「今天的配置」**。

> **自锁风险提示：** 若同时启用「要求状态检查通过」与「不允许绕过」，
> 而某次提交破坏了 `ci.yml` 自身（YAML 非法 → 检查永不上报），
> 则「合并被阻」与「直推被阻」同时成立，**无法用常规手段修复 `main`**，
> 唯一逃生是所有者从网页端修改或停用规则。

---

## 9. 刻意不采用的能力与理由

> **本节的目的：** 让后人能把「决定不做」与「还没做」区分开。
> 缺了这节，每个新 Agent 都会重新提议同一批能力，而每次否决都不会留下理由（审计 F-10）。
>
> **判定：** 下表均为**已评估、决定不采用**，不是待办。若未来条件变化，按「重启条件」列重新评估。

| 能力 | 结论 | 理由 | 重启条件 |
|------|------|------|---------|
| **CODEOWNERS** | 不采用 | 单一平台身份 + 必需批准数 0 时它**不具备强制力**：只自动请求审查者，不创建独立身份、不启用审批、不阻止合并。启用它会制造「已有模块责任人」的假象 | 出现第二个真实平台身份，且必需批准数 ≥ 1 |
| **Merge Queue** | 不采用 | 它的价值在于「多 PR 高频并发合并」时避免互相破坏。本仓库至今**串行开发**（`tasks/active/` 恒为 1 个任务），没有并发合并需求 | 同一天出现 ≥ 2 个并行 PR 且相互阻塞 |
| **Required Conversation Resolution** | 不采用 | 审核结论落在任务单与 PR 摘要中，不依赖逐个点击 PR 评论 Resolve。开启它只会产生形式动作 | 审查改为在 PR 评论区逐条对话时 |
| **`strict`（要求分支为最新）** | 不采用 | 单实例串行流程下只增加往返，不增加安全性 —— `pull_request` 触发的检查本就针对合并后的结果运行 | 出现并行 PR 且 main 频繁前进 |
| **Rulesets（替代经典分支保护）** | 不采用 | 经典分支保护的字段名与本制度逐项对应，且行为已在 §4 实测。迁移只带来重测成本 | 需要按路径/分支名做差异化规则 |
| **Issue 作为任务载体（Issue-driven）** | 不采用 | ① 与「文件为唯一事实来源」冲突，必然双写；② 独立 clone 后状态不完整；③ 单身份下 Issue 无法表达「谁批准了谁」；④ 关闭前它实际不可用（见 §1） | 出现多人、多组织协作，且需要平台侧看板时 —— 届时也只能作为**只读投影** |
| **第二平台账号（拆分实现者/批准者身份）** | 不采用 | 曾被评估为满足 I2（实现者≠批准者）的手段。代价是凭据管理与身份归属复杂化，收益仅是「审计日志可区分」——而 I2 的判定依据是**视角独立**，换会话即可达成 | 需要平台级审计而非流程级证据时 |

> **一条纪律：** 上表任何一项被重新提议时，**先读理由**，再判断「重启条件」是否成立。
> 若成立，修改本节并说明依据；若不成立，不得以「更严格总是更好」为由强行启用 ——
> 无效的严格只会训练出绕过习惯。



