# 移动 requirements.json 到 backend 目录

## 目标
将 `requirements/requirements.json` 移动到 `backend/requirements/requirements.json`，并更新后端代码的路径引用，确保后端能够正确读取文件。

## 当前状态
- 文件位置：`requirements/requirements.json`
- `RequirementsManager` 默认路径：`./requirements`
- `server.js` 使用 `new RequirementsManager()` 未传参，使用默认路径
- `src/cli.js` 也使用 `new RequirementsManager()` 未传参

## 实施步骤

### 1. 创建 backend 目录结构
- 创建 `backend/requirements` 目录

### 2. 移动文件
- 将 `requirements/requirements.json` 移动到 `backend/requirements/requirements.json`

### 3. 更新后端路径配置
- 更新 `server.js` 中的 `RequirementsManager` 初始化，传入新路径 `./backend/requirements`

## 文件修改

### [server.js](server.js)
修改第 24 行，将：
```javascript
const manager = new RequirementsManager();
```
改为：
```javascript
const manager = new RequirementsManager('./backend/requirements');
```

## 注意事项
- `src/cli.js` 暂时不修改，保持使用原路径（如果原文件还存在）或等待后续迁移
- 移动文件后，原 `requirements` 目录可以保留（如果还有其他文件）或删除（如果只有 requirements.json）
- 测试时确保后端服务能够正常读取和写入 `backend/requirements/requirements.json`

## 测试验证
1. 启动后端服务：`npm run server`
2. 测试 API 端点：访问 `http://localhost:3000/api/requirements`
3. 验证能够正常读取需求数据
4. 测试添加/更新需求功能，确保能够正常写入文件

## 待办事项
- [ ] 创建 backend/requirements 目录结构
- [ ] 移动 requirements/requirements.json 到 backend/requirements/requirements.json
- [ ] 更新 server.js 中的 RequirementsManager 初始化，使用新路径 ./backend/requirements

