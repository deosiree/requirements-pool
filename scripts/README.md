# MD 文件压缩/解压缩脚本

这些脚本用于管理 `backend/src/requirements/descriptions/` 目录中的 Markdown 文件，通过压缩减少 Git 提交时的文件干扰。

## 功能说明

- **compress-md.js**: 压缩所有主 `.md` 文件为 `requirements-md.zip`
  - 自动清理快照文件（`.snapshot.md`）
  - 只压缩主 `.md` 文件，不包括快照和临时文件
  - 生成 `requirements-md.zip` 文件

- **decompress-md.js**: 解压 `requirements-md.zip` 文件
  - 恢复所有主 `.md` 文件
  - 快照文件将在首次读取时自动生成

- **install-git-hooks.js**: 安装/卸载 Git Hooks
  - 自动安装 `pre-commit`、`post-merge`、`post-checkout` hooks
  - 提供卸载功能

## 安装步骤

### 1. 安装依赖

```bash
cd backend
npm install adm-zip
```

### 2. 安装 Git Hooks

```bash
node scripts/install-git-hooks.js
```

### 3. 首次使用（如果 .md 文件已被 Git 跟踪）

```bash
git rm --cached backend/src/requirements/descriptions/*.md
git commit -m "停止跟踪 MD 文件，改用压缩方式"
```

## 使用方法

### 手动压缩

```bash
node scripts/compress-md.js
```

### 手动解压

```bash
node scripts/decompress-md.js
```

### 卸载 Git Hooks

```bash
node scripts/install-git-hooks.js uninstall
```

## 工作流程

1. **提交前（pre-commit hook）**：
   - 自动清理所有 `.snapshot.md` 文件
   - 压缩所有主 `.md` 文件为 `requirements-md.zip`
   - 将 zip 文件添加到暂存区

2. **拉取/合并后（post-merge hook）**：
   - 自动解压 `requirements-md.zip`
   - 恢复所有 `.md` 文件

3. **切换分支后（post-checkout hook）**：
   - 自动解压 `requirements-md.zip`
   - 恢复所有 `.md` 文件

## 注意事项

- 快照文件（`.snapshot.md`）不会被版本控制，每次压缩前会被清理
- 快照文件会在首次读取时自动从主文件重新生成
- 删除快照文件不会影响正在读取的文件（文件系统保证）
- 如果压缩失败，Git 提交会被取消



