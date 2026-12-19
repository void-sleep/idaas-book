# Git

Git 操作规范。

## 分支

Conventional Commits：`<type>(<scope>): <description>`。`type`：`feat` / `fix` / `docs` / `chore` / `ci` / `build`。`scope`：小写 kebab-case。

## Worktree

linked worktree 只放本仓 `.worktrees/<slug>/`。`<slug>` 用分支语义。

## 提交信息

- 英文（header 与 body；Issue 放页脚 `Refs:` / `Closes:`）
- 写主要变更和原因，不写逐文件流水账
- 一件事一次 commit，同一件事的多次 commit 主动 rebase 成一次。
- 禁止 agent 署名后缀（`Co-Authored-By`、`Generated with ...`）

## main 分支清洁

- 构建产物、日志、缓存、临时文件、依赖目录等中间产物一律不入库
- 排除规则写进仓库 `.gitignore`
- 提交前 `git status`，确认无多余文件
