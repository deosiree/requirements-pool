---
name: 优化 Git 提交的 MD 文件管理方案
overview: 实现自动化压缩/解压缩方案，通过 Git Hooks 在 commit 前自动压缩 requirements 目录中的 .md 文件为 .zip，在 pull/merge 后自动解压，同时在 .gitignore 中忽略 .md 文件但保留 .zip 文件，以减少 Git 提交时的文件干扰。
todos:
  - id: create-compress-script
    content: 创建压缩脚本 scripts/compress-md.js，先清理所有 .snapshot.md 文件，然后扫描并压缩所有主 .md 文件为 requirements-md.zip
    status: pending
  - id: create-decompress-script
    content: 创建解压缩脚本 scripts/decompress-md.js，解压 requirements-md.zip 到 descriptions 目录
    status: pending
  - id: update-gitignore
    content: 更新 .gitignore，忽略主 .md、.snapshot.md 和 .tmp.*.md 文件，但保留 .zip 文件
    status: pending
  - id: create-git-hooks
    content: 创建 Git Hooks（pre-commit, post-merge, post-checkout）自动执行压缩/解压
    status: pending
    dependencies:
      - create-compress-script
      - create-decompress-script
  - id: create-install-script
    content: 创建 Hook 安装脚本 scripts/install-git-hooks.js，自动安装和配置 Git Hooks
    status: pending
    dependencies:
      - create-git-hooks
---

# 优化 Git 提交的 MD 文件管理方案

## 方案概述

通过 Git Hooks 自动化管理 `backend/src/requirements/descriptions/` 目录中的 `.md` 文件：

- **pre-commit hook**：提交前自动压缩所有 `.md` 文件为 `requirements-md.zip`
- **post-merge/post-checkout hooks**：拉取/切换分支后自动解压
- **.gitignore**：忽略 `.md` 文件，但保留 `.zip` 文件进行版本控制
- **手动脚本**：提供独立的压缩/解压缩脚本供手动使用

## 实现细节

### 1. 创建压缩脚本

创建 `scripts/compress-md.js`：

- **清理快照文件**：删除所有 `.snapshot.md` 文件（避免无效快照累积）
- 快照文件使用原子替换机制，删除不会影响正在读取的文件（文件系统保证已打开的文件句柄有效）
- 下次读取时会自动从主文件重新生成快照
- 扫描 `backend/src/requirements/descriptions/` 目录
- 收集所有主 `.md` 文件（不包括 `.snapshot.md`，因为已清理）
- 压缩为 `backend/src/requirements/descriptions/requirements-md.zip`
- 保留目录结构

### 2. 创建解压缩脚本

创建 `scripts/decompress-md.js`：

- 检查 `requirements-md.zip` 是否存在
- 解压到 `descriptions` 目录
- 处理错误情况（文件不存在等）

### 3. 更新 .gitignore

在 [.gitignore](.gitignore) 中添加：

- `backend/src/requirements/descriptions/*.md` - 忽略所有主 .md 文件
- `backend/src/requirements/descriptions/*.snapshot.md` - 忽略快照文件（临时文件，无需版本控制）
- `backend/src/requirements/descriptions/*.tmp.*.md` - 忽略临时文件
- 保留 `requirements-md.zip` 不被忽略（这是版本控制的目标文件）

### 4. 创建 Git Hooks

在 `.git/hooks/` 目录创建：

- **pre-commit**：执行压缩脚本，将压缩后的 zip 文件添加到暂存区
- **post-merge**：拉取后自动解压
- **post-checkout**：切换分支后自动解压

### 5. 创建 Hook 安装脚本

创建 `scripts/install-git-hooks.js`：

- 自动安装 Git Hooks
- 设置正确的执行权限（Unix 系统）
- 提供卸载功能

## 文件清单

- `scripts/compress-md.js` - 压缩脚本
- `scripts/decompress-md.js` - 解压缩脚本
- `scripts/install-git-hooks.js` - Hook 安装脚本
- `.git/hooks/pre-commit` - 提交前自动压缩
- `.git/hooks/post-merge` - 合并后自动解压
- `.git/hooks/post-checkout` - 切换分支后自动解压
- `.gitignore` - 更新忽略规则

## 工作流程

```mermaid
graph TD
    A[开发者修改代码] --> B[git commit]
    B --> C[pre-commit hook 触发]
    C --> C1[清理所有 .snapshot.md 文件]
    C1 --> D[压缩所有主 .md 文件]
    D --> E[生成 requirements-md.zip]
    E --> F[添加到暂存区]
    F --> G[提交 zip 文件]
    
    H[git pull/merge] --> I[post-merge hook 触发]
    I --> J[解压 requirements-md.zip]
    J --> K[恢复所有 .md 文件]
    
    L[git checkout] --> M[post-checkout hook 触发]
    M --> N[解压 requirements-md.zip]
    N --> O[恢复所有 .md 文件]
```



## 快照文件管理策略

### 快照文件特性

根据 `MarkdownFileManager.js` 的实现：

- **快照文件（.snapshot.md）**：用于无锁并发读取的性能优化文件
- **原子替换机制**：写操作使用 `rename` 原子替换快照文件，不影响正在读取的旧快照
- **自动生成**：读操作时如果快照不存在，会从主文件自动生成

### 清理策略

1. **压缩前清理**：在压缩脚本中，先删除所有 `.snapshot.md` 文件

- **安全性**：文件系统保证已打开的文件句柄在删除后仍然有效（Windows/Linux 都支持）
- **自动恢复**：下次读取时会自动从主 `.md` 文件重新生成快照
- **避免累积**：防止无效快照文件（对应主文件已删除）持续存在

2. **Git 管理**：

- 快照文件完全由 `.gitignore` 忽略，不进行版本控制
- 只压缩和版本控制主 `.md` 文件
- 快照文件作为运行时临时文件，由系统自动管理

3. **并发安全**：

- 删除快照文件不会影响正在进行的读操作（文件句柄仍然有效）
- 不会影响正在进行的写操作（写操作使用原子替换，不依赖旧快照）

## 注意事项

1. **首次使用**：需要先运行 `node scripts/install-git-hooks.js` 安装 hooks
2. **已有 .md 文件**：如果 .md 文件已被 Git 跟踪，需要先执行 `git rm --cached` 移除跟踪
3. **跨平台兼容**：脚本使用 Node.js，确保跨平台兼容性