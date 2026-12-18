# Git 工作流

> 分支、提交与合并规则。协作角色、审核判决与收口方式见
> [`agent-collaboration.md`](./agent-collaboration.md)；平台门禁事实见
> [`operations/github-capability.md`](./operations/github-capability.md)。

## 1. 分支模型

一个任务一个分支：

```text
<type>/TASK-<NNN>-<short-slug>
```

`<type>` 取 Conventional Commits 的 type 集合：
`feat` | `fix` | `docs` | `refactor` | `test` | `chore` | `perf` | `build` | `ci`。

- `main` 保持可构建、线性历史；**禁止直接推送 `main`**，一律经 PR 合并。
- 工作分支从最新 `origin/main` 派生并推送到远端。
- 同一分支只服务一个任务；同一任务只对应一个 PR。一个任务一次只允许一个执行位写入。
- 本仓库启用经典分支保护（禁止直推、必需检查、不允许绕过）；具体实测值以
  [`operations/github-capability.md`](./operations/github-capability.md) 为准。

## 2. 提交信息

采用 Conventional Commits：

```text
<type>(<scope>): <subject>

<body>

<footer>
```

- `subject` 用祈使句、不超过 72 字符、不以句号结尾。
- `body` 说明为什么改。
- `footer` **必须**包含任务引用：`Refs: TASK-<NNN>`。
- 任务单的首个提交先创建 `tasks/active/TASK-NNN-slug/TASK.md`，再创建 Draft PR；
  `traceability` 检查会在分支上找到对应任务。

## 3. 原子提交

- 一个提交只做一件事；重构与功能变更不要混在同一提交。
- 每个提交应能独立理解和回滚。
- 提交前确认：相关检查通过、无调试残留、无密钥、无大体积二进制。
- 交付前保持工作区干净；中断时把 WIP 推送到任务分支，不留在本地。

## 4. 合并与收口

合并前置条件：主控位审核 `PASS` + 三个必需检查在最新 head 通过 + 必要的人类批准。

1. 审核 `PASS` 后，执行位在**同一 PR** 内做最后一次记录提交：把任务单改为 `DONE` 并移入
   `tasks/done/`，写明 PR 号和验收结果。
2. 主控位核对这次提交只改任务记录、必需检查仍绿后，以 **`rebase-merge`** 合并。
3. 合并后 GitHub 删除工作分支；**不再回写任务文件**。不补 Merge Record，不把合并 SHA 或合并后
   CI 运行号写回任务单——这些事实由 PR 页面保存，任务单只保留 PR 号、判决和验收时已知的结果。
4. 主分支在任务存活期间前进时：
   - 无冲突：由平台 `rebase-merge` 直接处理；
   - 有冲突：不自行 rebase 或强推已推送的历史。主控位决定关闭旧 PR、从最新 `main` 新建
     分支（同一任务号）重放并重验，或提交人类按受保护规则处理。
5. 收敛后不再记录临时分支 SHA；需要引用时只用任务号、PR 号。合并记录里的旧 SHA 不补映射表。

> 合并不等于发布。`.github/workflows/docker.yml` 对 `main` 推送构建 `sha-*` 镜像但不推进 `latest`；
> 只有推送版本 tag 才对外发布。拦截点是 metadata 的 `enable=${{ github.ref_type == 'tag' }}` 门禁。
> 细节见 [`operations/docker-release.md`](./operations/docker-release.md)。

## 5. 禁止操作

| 操作 | 原因 |
| ---- | ---- |
| 直接推送 `main` | 绕过交付与检查门禁 |
| 对共享分支强制推送 | 覆盖他人工作 |
| 改写已推送的历史（rebase / amend 后强推） | 破坏他人本地历史；确有需要走高风险审批 |
| `git reset --hard` / `git clean -fdx` | 丢失未提交或未跟踪内容 |
| 删除未确认已合并的分支 | 丢失工作 |
| 跳过检查或钩子（`--no-verify`）使提交通过 | 绕过质量门禁，人类明确要求除外 |

**绝对禁止：** 提交密钥、令牌、密码或证书；在共享分支强推；未经确认删除他人分支。
若密钥已被提交，**先轮换密钥**，仅删除文件不够。

## 6. 冲突与回滚

- 解决冲突前先理解双方意图，禁止盲目选择 `ours` / `theirs`；解决后重跑相关测试。
- 无法判断时交主控位或人类澄清。
- 合并后发现问题的回退优先用新 PR 做 `git revert`，不重写 `main` 历史；源码回滚与数据回滚分别记录。
