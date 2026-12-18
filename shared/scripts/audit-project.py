#!/usr/bin/env python3
"""audit-project.py — shadcn-admin 本地仓库审计。

只检查本仓库自身，不依赖 Workspace、中央规范仓或网络：
  R1 自包含：无旧框架副本/中央仓引用
  R2 任务状态与目录一致，Owner 字段齐全
  R3 任务编号可解析且唯一（历史豁免与断号只作提示）
  R4 密钥与疑似凭据扫描
  R5 核心文档无未填充占位符
  R6 工作流均声明 on 与 permissions
  R7 PR 模板保留必需字段
  R8 AGENTS.md 必需检查表与工作流作业名一致
  R9 核心文档相对链接有效

用法：
  python shared/scripts/audit-project.py
  python shared/scripts/audit-project.py --json

退出码：存在 FAIL 时为 1，否则为 0。只读、不修改文件。
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

PASS, FAIL, WARN, SKIP = "PASS", "FAIL", "WARN", "SKIP"
ROOT = Path(__file__).resolve().parent.parent.parent
WORKFLOW_DIR = ".github/workflows"

TASK_STATES = {
    "backlog": {"BACKLOG", "READY"},
    "active": {"ACTIVE", "DESIGN", "BLOCKED", "CHANGES_REQUESTED", "TEST_FAILED", "REQUIREMENT_CHANGED"},
    "review": {"REVIEW"},
    "done": {"DONE", "CANCELLED"},
}
ALL_STATES = set().union(*TASK_STATES.values())
DUPLICATE_ID_EXEMPTIONS = {
    "045": "TASK-045-docker-pipeline-hardening 与 TASK-045-review-record-naming 于 2026-10-21 裁决共存",
}

CORE_DOCS = [
    "AGENTS.md",
    "README.md",
    "docs/agent-collaboration.md",
    "docs/task-template.md",
    "docs/git-workflow.md",
    "docs/operations/agent-constraints.md",
    "docs/operations/github-capability.md",
    "docs/operations/negative-assertion-review.md",
    ".github/CONTRIBUTING.md",
]

# R1 只扫描现行入口与规则文件；tasks/** 与带归档声明的历史快照不属于运行依赖。
DECOUPLED_SCAN_FILES = CORE_DOCS + [
    ".github/workflows/ci.yml",
    "scripts/check-traceability.py",
]
LEGACY_TOKENS = (
    ".agent-framework",
    ".agents",
    "framework-version.json",
    "sync-framework.py",
    "huyanluanyuqaq/agent-framework",
    "agent-framework",
)

SECRET_PATTERNS_HARD = [
    (r"ghp_[A-Za-z0-9]{20,}", "GitHub PAT"),
    (r"github_pat_[A-Za-z0-9_]{20,}", "GitHub fine-grained PAT"),
    (r"gho_[A-Za-z0-9]{20,}", "GitHub OAuth token"),
    (r"AKIA[0-9A-Z]{16}", "AWS access key"),
    (r"sk-[A-Za-z0-9]{24,}", "generic secret key"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "private key block"),
]
SECRET_PATTERNS_SUSPECT = [
    (r"(?i)\b(password|passwd|secret|token)\s*[:=]\s*['\"][^'\"]{8,}['\"]", "hardcoded credential"),
]

# 经人工复核的测试夹具疑似项：只豁免 suspect WARN，不豁免上面的 HARD 规则。
# 键为 (相对路径, 行号, 整行 SHA-256 前 16 位)，行内容变化即重新告警。
REVIEWED_SUSPECTS = {
    ("server/scripts/smoke.ts", 803, "ba7f9842ef7507a1"): "smoke 负向测试：错误口令登录应返回 401",
    ("tasks/done/TASK-061-adopt-agent-framework/handoffs/2026-11-05-review.md", 84, "a92c2f1577e7a9fd"): "历史审查记录引用同一测试夹具",
}

PLACEHOLDER_RE = re.compile(r"\{\{[A-Za-z0-9_]+\}\}")
TASK_META_ID = re.compile(
    r"^(?:Task ID:\s*(TASK-\d{3,})\s*|"
    r"\|\s*Task ID\s*\|\s*`(TASK-\d{3,})`\s*\|)\s*$",
    re.M,
)
DECLARED_CHECK_ROW = re.compile(
    r"^\|\s*`([A-Za-z0-9_][A-Za-z0-9_-]*)`\s*\|"
    r"\s*`([^`]+\.ya?ml)`\s*\|",
    re.M,
)
LINK_RE = re.compile(r"\[[^\]]*\]\(([^)]+)\)")


class Result:
    def __init__(self, cid: str, status: str, msg: str, detail: list[str] | None = None):
        self.cid = cid
        self.status = status
        self.msg = msg
        self.detail = detail or []

    def render(self) -> str:
        icon = {PASS: "[PASS]", FAIL: "[FAIL]", WARN: "[WARN]", SKIP: "[SKIP]"}[self.status]
        out = f"{icon} {self.cid}  {self.msg}"
        for item in self.detail[:12]:
            out += f"\n         - {item}"
        return out


def read(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        return ""


def r1_self_contained(root: Path) -> Result:
    problems = []
    for rel in DECOUPLED_SCAN_FILES:
        path = root / rel
        if not path.is_file():
            continue
        text = read(path)
        for token in LEGACY_TOKENS:
            if token in text:
                problems.append(f"{rel} 仍引用旧框架：{token}")
    if problems:
        return Result("R1", FAIL, f"{len(problems)} 处旧框架依赖", problems)
    detail = []
    for legacy_path in (".agent-framework", "framework-version.json"):
        if (root / legacy_path).exists():
            detail.append(f"旧框架残留仅作存档，不参与规则或检查：{legacy_path}")
    return Result("R1", PASS, f"现行入口/规则/脚本无旧框架或中央仓引用（检查 {len(DECOUPLED_SCAN_FILES)} 个文件）", detail)


def r2_task_consistency(root: Path) -> Result:
    problems, checked = [], 0
    for state, allowed in TASK_STATES.items():
        base = root / "tasks" / state
        if not base.is_dir():
            continue
        for d in sorted(base.iterdir()):
            tf = d / "TASK.md"
            if not tf.is_file():
                continue
            checked += 1
            text = read(tf)
            m = re.search(r"^Status:\s*([A-Z_]+)", text, re.M)
            if not m:
                problems.append(f"{d.name}: 无 Status 字段")
                continue
            st = m.group(1)
            if st not in ALL_STATES:
                problems.append(f"{d.name}: 非法状态 {st}")
            elif st not in allowed:
                problems.append(f"{d.name}: Status={st} 但位于 tasks/{state}/")
            if not re.search(r"^Owner:", text, re.M):
                problems.append(f"{d.name}: 无 Owner 字段")
    if not checked:
        return Result("R2", SKIP, "未找到任务档案")
    if problems:
        return Result("R2", FAIL, f"{len(problems)} 处状态/字段问题（共 {checked} 个档案）", problems)
    return Result("R2", PASS, f"{checked} 个档案的 Status 与目录一致、Owner 齐全")


def r3_task_ids(root: Path) -> Result:
    ids: dict[str, list[str]] = {}
    unparseable: list[str] = []
    base = root / "tasks"
    if not base.is_dir():
        return Result("R3", SKIP, "无 tasks/ 目录")
    for tf in sorted(base.rglob("TASK.md")):
        if not TASK_META_ID.search(read(tf)):
            unparseable.append(f"{tf.parent.name}：Meta 缺少可解析的 `Task ID: TASK-XXX` 行")
        m = re.match(r"TASK-(\d+)-", tf.parent.name)
        if m:
            ids.setdefault(m.group(1), []).append(tf.parent.name)
    if unparseable:
        return Result("R3", FAIL, f"{len(unparseable)} 个档案的 Task ID 不可解析", unparseable)
    if not ids:
        return Result("R3", SKIP, "未找到可解析编号的任务档案")

    detail: list[str] = []
    problems: list[str] = []
    for key, names in sorted(ids.items()):
        if len(names) <= 1:
            continue
        if key in DUPLICATE_ID_EXEMPTIONS:
            detail.append(f"编号 {key} 重复（历史豁免）：{DUPLICATE_ID_EXEMPTIONS[key]}")
        else:
            problems.append(f"未登记的编号重复：{key} -> {', '.join(names)}")
    nums = sorted(int(k) for k in ids)
    gaps = [n for n in range(nums[0], nums[-1] + 1) if str(n).zfill(3) not in ids]
    if gaps:
        detail.append(f"历史断号（仅提示）：{', '.join(str(n).zfill(3) for n in gaps)}")
    if problems:
        return Result("R3", FAIL, f"{len(problems)} 组未登记的编号重复", problems + detail)
    return Result("R3", PASS, f"{len(ids)} 个编号可解析且无未登记重复", detail)


def r4_secrets(root: Path) -> Result:
    targets = [
        p for p in root.rglob("*")
        if p.is_file()
        and "node_modules" not in p.parts
        and ".git" not in p.parts
        and ".box-agent" not in p.parts
        and p.suffix in {".md", ".py", ".ts", ".tsx", ".js", ".json", ".yml", ".yaml", ".sh", ".env"}
    ]
    hard, suspect, reviewed = [], [], []
    for p in targets:
        rel = p.relative_to(root).as_posix()
        for i, line in enumerate(read(p).splitlines(), 1):
            for pat, name in SECRET_PATTERNS_HARD:
                if re.search(pat, line):
                    hard.append(f"{rel}:{i} {name}")
            for pat, name in SECRET_PATTERNS_SUSPECT:
                if re.search(pat, line):
                    key = (rel, i, hashlib.sha256(line.encode("utf-8")).hexdigest()[:16])
                    if key in REVIEWED_SUSPECTS:
                        reviewed.append(f"{rel}:{i} 已复核：{REVIEWED_SUSPECTS[key]}")
                    else:
                        suspect.append(f"{rel}:{i} {name}")
    if hard:
        return Result("R4", FAIL, f"{len(hard)} 处明文密钥", hard)
    if suspect:
        return Result("R4", WARN, f"{len(suspect)} 处疑似凭据，需人工复核", suspect + reviewed)
    msg = f"未发现明文密钥或未复核的疑似凭据（扫描 {len(targets)} 个文件）"
    if reviewed:
        msg += f"；{len(reviewed)} 处测试夹具已复核"
    return Result("R4", PASS, msg, reviewed)


def r5_placeholders(root: Path) -> Result:
    found = []
    for rel in CORE_DOCS:
        path = root / rel
        if not path.is_file():
            continue
        for i, line in enumerate(read(path).splitlines(), 1):
            if PLACEHOLDER_RE.search(line):
                found.append(f"{rel}:{i}")
    files = [rel for rel in CORE_DOCS if (root / rel).is_file()]
    if found:
        return Result("R5", FAIL, f"{len(found)} 处占位符残留", found)
    return Result("R5", PASS, f"无未填充占位符（检查 {len(files)} 个核心文档）")


def r6_workflows(root: Path) -> Result:
    wd = root / WORKFLOW_DIR
    if not wd.is_dir():
        return Result("R6", SKIP, "无 .github/workflows/")
    bad, checked = [], 0
    for f in sorted(wd.glob("*.y*ml")):
        checked += 1
        text = read(f)
        if not re.search(r"^on:", text, re.M):
            bad.append(f"{f.name}: 无 on: 触发器")
        if not re.search(r"^\s*permissions:", text, re.M):
            bad.append(f"{f.name}: 无 permissions: 声明（违反最小权限）")
    if bad:
        return Result("R6", FAIL, f"{len(bad)} 处不合格（共 {checked} 个工作流）", bad)
    return Result("R6", PASS, f"{checked} 个工作流均已声明 on 与 permissions")


def r7_pr_template(root: Path) -> Result:
    pt = root / ".github" / "PULL_REQUEST_TEMPLATE.md"
    if not pt.is_file():
        return Result("R7", FAIL, "缺少 PR 模板")
    required = ["关联任务", "变更摘要", "包含范围", "排除范围", "测试结果",
                "未执行的测试", "兼容性", "回滚方案", "遗留问题", "自检"]
    missing = [k for k in required if k not in read(pt)]
    if missing:
        return Result("R7", FAIL, f"PR 模板缺少字段：{missing}")
    return Result("R7", PASS, "PR 模板覆盖必需字段")


def workflow_job_names(text: str) -> list[str]:
    jobs, in_jobs = [], False
    for line in text.splitlines():
        if re.match(r"^jobs:\s*$", line):
            in_jobs = True
            continue
        if in_jobs:
            if re.match(r"^\S", line):
                break
            m = re.match(r"^  ([A-Za-z0-9_-]+):", line)
            if m:
                jobs.append(m.group(1))
    return jobs


def r8_required_checks(root: Path) -> Result:
    agents = root / "AGENTS.md"
    if not agents.is_file():
        return Result("R8", FAIL, "缺少 AGENTS.md")
    declared = DECLARED_CHECK_ROW.findall(read(agents))
    if not declared:
        return Result("R8", FAIL, "AGENTS.md 未声明必需检查表")
    problems = []
    for job, wf in declared:
        wf_path = root / wf
        if not wf_path.is_file():
            problems.append(f"声明的工作流不存在：{wf}（作业 {job}）")
            continue
        actual = workflow_job_names(read(wf_path))
        if job not in actual:
            problems.append(f"{wf} 中不存在作业 {job}（实际：{', '.join(actual) or '无'}）")
    if problems:
        return Result("R8", FAIL, f"{len(problems)} 处不一致", problems)
    return Result("R8", PASS, f"{len(declared)} 个必需检查名与工作流作业名一致")


def r9_doc_links(root: Path) -> Result:
    problems = []
    for rel in CORE_DOCS:
        path = root / rel
        if not path.is_file():
            problems.append(f"缺失核心文档：{rel}")
            continue
        for raw in LINK_RE.findall(read(path)):
            target = raw.strip()
            if target.startswith(("http://", "https://", "mailto:", "#")):
                continue
            target = target.split("#", 1)[0].strip()
            if target and not (path.parent / target).resolve().exists():
                problems.append(f"{rel}：链接目标不存在 -> {raw}")
    if problems:
        return Result("R9", FAIL, f"{len(problems)} 个文档链接问题", problems)
    return Result("R9", PASS, f"{len(CORE_DOCS)} 个核心文档存在且相对链接有效")


CHECKS = [
    r1_self_contained,
    r2_task_consistency,
    r3_task_ids,
    r4_secrets,
    r5_placeholders,
    r6_workflows,
    r7_pr_template,
    r8_required_checks,
    r9_doc_links,
]


def main() -> int:
    parser = argparse.ArgumentParser(description="shadcn-admin 本地仓库审计")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    results = [check(ROOT) for check in CHECKS]
    if args.json:
        print(json.dumps(
            [{"id": r.cid, "status": r.status, "msg": r.msg, "detail": r.detail} for r in results],
            indent=2, ensure_ascii=False,
        ))
    else:
        print(f"模式：本地仓库审计（{ROOT.name}）")
        for r in results:
            print(r.render())
        print("\n" + "=" * 60)
        counts = {s: sum(1 for r in results if r.status == s) for s in (PASS, FAIL, WARN, SKIP)}
        print(f"PASS={counts[PASS]}  FAIL={counts[FAIL]}  WARN={counts[WARN]}  SKIP={counts[SKIP]}")
    return 1 if any(r.status == FAIL for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
