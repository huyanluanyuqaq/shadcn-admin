# shared/scripts

本目录只包含 `shadcn-admin` 自己的开发期检查脚本，不参与应用运行时、不依赖外部规范仓。

| 脚本 | 用途 |
| ---- | ---- |
| `audit-project.py` | 本地仓库审计：自包含性、任务状态与编号、密钥扫描、工作流、PR 模板、必需检查表与文档链接 |

## 用法

```bash
python shared/scripts/audit-project.py
python shared/scripts/audit-project.py --json
```

检查项（R1–R9）：

| 编号 | 检查内容 |
| ---- | -------- |
| R1 | 无旧框架副本/中央仓引用（不依赖外部规范仓） |
| R2 | 任务 `Status` 与目录一致、`Owner` 字段齐全 |
| R3 | 任务编号可解析且无未登记重复（历史豁免/断号仅提示） |
| R4 | 明文密钥 FAIL；疑似硬编码凭据 WARN（经人工复核的测试夹具按整行哈希登记白名单） |
| R5 | 核心文档无未填充占位符 |
| R6 | 所有工作流声明 `on:` 与 `permissions:` |
| R7 | PR 模板保留必需字段 |
| R8 | `AGENTS.md` 必需检查表与工作流作业名一致 |
| R9 | 核心文档相对 Markdown 链接有效 |

退出码：存在 `FAIL` 时为 1，否则为 0。脚本只读、无网络、只用标准库，不修改任何文件。
