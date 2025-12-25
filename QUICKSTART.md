# 快速开始指南

## 🎯 两种使用方式

### 方式一：终端 CLI（简单快速）

适合快速记录和管理需求，无需浏览器。

```bash
# 1. 安装依赖
npm install

# 2. 启动
npm start
```

### 方式二：Web 前端（推荐）

提供现代化的 Web 界面，功能更丰富，体验更好。

## 📦 完整安装步骤（Web 版本）

### 1. 安装后端依赖

```bash
npm install
npm install express cors
```

### 2. 安装前端依赖

```bash
cd frontend
npm install
cd ..
```

### 3. 启动服务

#### Windows 用户

双击运行 `start-dev.bat`，或手动执行：

```bash
# 终端1: 启动后端
npm run server

# 终端2: 启动前端
cd frontend
npm run dev
```

#### Mac/Linux 用户

```bash
chmod +x start-dev.sh
./start-dev.sh
```

或手动执行：

```bash
# 终端1: 启动后端
npm run server

# 终端2: 启动前端
cd frontend
npm run dev
```

### 4. 访问应用

- 前端界面: http://localhost:5173
- 后端 API: http://localhost:3000

## 🚀 生产环境部署

### 构建前端

```bash
cd frontend
npm run build
```

构建产物在 `frontend/dist` 目录。

### 部署步骤

1. **上传代码到服务器**
2. **安装依赖**
   ```bash
   npm install
   npm install express cors
   cd frontend && npm install && npm run build
   ```
3. **启动后端服务**
   ```bash
   npm install -g pm2
   pm2 start server.js --name requirements-pool
   ```
4. **配置 Nginx**
   - 静态文件指向 `frontend/dist`
   - API 代理到 `http://localhost:3000`

详细部署说明请参考 `DEPLOYMENT.md`。

## 📝 常见问题

### Q: 前端无法连接后端？

A: 确保后端服务器正在运行（`cd backend && npm run server`），检查端口 3000 是否被占用。

### Q: 如何修改 API 地址？

A: 在 `frontend/vite.config.js` 中修改 `proxy.target`，或创建 `.env` 文件设置 `VITE_API_URL`。

### Q: 端口冲突怎么办？

A: 
- 后端端口：修改 `server.js` 中的 `PORT` 变量
- 前端端口：修改 `frontend/vite.config.js` 中的 `server.port`

### Q: 数据存储在哪里？

A: 所有需求数据存储在 `requirements/requirements.json` 文件中，可以随时备份。

## 🎨 功能演示

### 添加需求
1. 点击"添加需求"
2. 填写需求信息
3. 提交后可选择立即分析

### 分析需求
1. 在需求列表中点击"查看"
2. 切换到"分析报告"标签
3. 点击"分析需求"按钮
4. 查看详细的分析报告

### 管理需求
- 搜索：在搜索框输入关键词
- 筛选：按状态、优先级筛选
- 编辑：点击"编辑"按钮
- 删除：点击"删除"按钮（需确认）

## 💡 提示

- 首次使用建议先添加几个测试需求，熟悉功能
- 分析报告会给出优先级建议，可以根据建议调整
- 依赖关系分析可以帮助你合理安排需求实施顺序
- 定期备份 `requirements/requirements.json` 文件

