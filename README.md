# 需求缓冲池管理系统

一个智能的需求管理工具，帮助你管理需求缓冲池，分析需求对项目的影响和优先级，辅助成长为架构师。

## 🛠️ 技术栈

本项目采用 **Node.js** 技术栈构建，具体技术选型如下：

### 后端技术栈
- **Node.js**: JavaScript 运行时环境，提供跨平台支持
- **CommonJS**: 模块系统，使用 `require/module.exports`
- **Express.js**: Web 框架（Web 版本）

### 前端技术栈
- **React 18**: 现代化 UI 框架
- **Vite**: 快速构建工具
- **Ant Design 5**: 企业级 UI 组件库
- **React Router**: 路由管理
- **Axios**: HTTP 客户端

### 主要依赖库
- **[inquirer](https://github.com/SBoudrias/Inquirer.js)** (^8.2.6): 交互式命令行界面库，提供丰富的终端交互体验
  - 支持列表选择、输入框、确认对话框、编辑器等多种交互方式
  - 让终端操作更加友好和直观
- **[chalk](https://github.com/chalk/chalk)** (^4.1.2): 终端字符串样式库，提供彩色输出
  - 用于美化终端输出，提升可读性
  - 支持不同颜色、粗体、下划线等样式
- **[dayjs](https://github.com/iamkun/dayjs)** (^1.11.10): 轻量级日期处理库
  - 用于处理需求创建时间、更新时间等日期操作
  - 相比 Moment.js 更轻量，API 简洁
- **[fs-extra](https://github.com/jprichardson/node-fs-extra)** (^11.2.0): 文件系统增强库
  - 扩展 Node.js 原生 `fs` 模块
  - 提供 JSON 读写、目录创建等便捷方法

### 数据存储
- **JSON 文件**: 使用 JSON 格式存储需求数据
  - 无需数据库，轻量级，易于备份和迁移
  - 数据存储在 `requirements/requirements.json`

### 为什么选择终端界面？

1. **快速启动**: 无需启动浏览器，打开终端即可使用
2. **轻量高效**: 不占用浏览器资源，运行速度快
3. **专注体验**: 终端界面简洁，减少干扰，专注于需求管理
4. **跨平台**: Node.js 支持 Windows、macOS、Linux，终端界面通用性好
5. **易于集成**: 可以轻松集成到脚本、自动化流程中
6. **低资源消耗**: 相比 Web 应用，资源占用更少

## ✨ 功能特性

- 📝 **需求管理**: 添加、查看、更新、删除需求
- 🔍 **智能分析**: 自动分析需求的技术影响、业务影响和风险
- ⭐ **优先级评估**: 基于多维度因素智能建议优先级
- 🔗 **依赖分析**: 自动识别需求之间的依赖关系
- 🏗️ **架构建议**: 提供架构设计相关的专业建议
- 💡 **成长辅助**: 通过分析报告学习架构思维

## 🚀 快速开始

### 方式一：终端 CLI 版本

#### 安装

```bash
npm install
```

#### 使用

启动交互式菜单：

```bash
npm start
```

或者直接使用命令：

```bash
# 添加新需求
npm run add

# 查看需求列表
npm run list

# 分析需求
npm run analyze [需求ID]
```

### 方式二：Web 前端版本（推荐）

#### 1. 启动后端 API 服务器

```bash
# 安装后端依赖（如果还没安装）
npm install

# 安装 Web 服务器依赖
npm install express cors

# 启动后端 API 服务器
npm run server
```

后端 API 将在 `http://localhost:3000` 启动。

#### 2. 启动前端开发服务器

```bash
# 进入前端目录
cd frontend

# 安装前端依赖
npm install

# 启动前端开发服务器
npm run dev
```

前端将在 `http://localhost:5173` 启动，自动打开浏览器。

#### 3. 访问应用

打开浏览器访问 `http://localhost:5173`，即可使用现代化的 Web 界面管理需求。

#### 前端功能

- 🎨 **现代化 UI**: 基于 Ant Design 的美观界面
- 📊 **数据可视化**: 需求统计、分析报告可视化
- 🔍 **高级搜索**: 支持搜索、筛选、排序
- 📱 **响应式设计**: 支持桌面和移动设备
- ⚡ **快速操作**: 一键分析、批量操作

## 📖 使用指南

### 1. 添加新需求

运行 `npm start` 或 `npm run add`，系统会引导你输入：

- **需求标题**: 简洁明确的需求名称
- **需求描述**: 详细描述需求的内容、背景和目标
- **需求分类**: 功能、性能、安全、架构、优化、修复、其他
- **初始优先级**: 高、中、低
- **影响的项目**: 该需求会影响哪些项目
- **预估工作量**: 如 "2周"、"1个月"
- **标签**: 用于分类和关联相关需求
- **备注**: 其他需要记录的信息

添加完成后，系统会询问是否立即分析该需求。

### 2. 分析需求

系统会自动分析需求的以下方面：

#### 🔧 技术影响分析
- **影响级别**: 高/中/低
- **影响领域**: 架构设计、数据层、接口层、性能、安全性、前端、测试等
- **建议**: 针对不同技术领域提供专业建议

#### 💼 业务影响分析
- **影响级别**: 高/中/低
- **业务价值**: 用户体验提升、商业价值、效率提升、合规性等
- **影响用户**: 终端用户、内部用户等

#### ⚠️ 风险评估
- **风险级别**: 高/中/低
- **风险因素**: 系统变更风险、外部依赖风险、数据风险等
- **缓解措施**: 针对性的风险控制建议

#### 🔗 依赖关系
- **被阻塞**: 哪些需求被当前需求阻塞
- **阻塞当前需求**: 当前需求依赖哪些需求
- **相关需求**: 基于标签和分类的关联需求

#### ⭐ 优先级评估
基于技术影响、业务影响、风险和依赖关系，智能建议优先级调整。

#### 🏗️ 架构建议
针对高影响需求，提供架构设计、数据设计、风险管理、依赖管理等方面的专业建议。

### 3. 查看需求列表

运行 `npm run list` 查看所有需求，包括：
- 需求ID和标题
- 分类、优先级、状态
- 描述摘要
- 影响的项目
- 创建时间

### 4. 更新需求

可以更新需求的以下字段：
- 优先级
- 状态（待评估、已评估、规划中、开发中、测试中、已完成、已取消）
- 分类
- 标题
- 描述

### 5. 删除需求

谨慎删除需求，系统会要求确认。

## 📁 项目结构

```
requirements-pool/
├── src/                        # 后端核心代码
│   ├── cli.js                  # CLI交互工具
│   ├── requirementsManager.js  # 需求管理器
│   └── analyzer.js             # 需求分析器
├── frontend/                   # 前端项目
│   ├── src/
│   │   ├── components/        # 公共组件
│   │   ├── pages/             # 页面组件
│   │   ├── services/          # API 服务
│   │   └── styles/            # 样式文件
│   ├── package.json
│   └── vite.config.js
├── requirements/               # 需求数据存储
│   └── requirements.json
├── server.js                   # Web API 服务器
├── package.json
└── README.md
```

## 💾 数据存储

需求数据存储在 `requirements/requirements.json` 文件中，采用JSON格式，包含：

- **requirements**: 需求列表
- **metadata**: 元数据（创建时间、更新时间、总数等）

每个需求包含以下字段：

```json
{
  "id": "0001",
  "title": "需求标题",
  "description": "需求描述",
  "category": "功能",
  "priority": "高",
  "status": "待评估",
  "impact": {},
  "affectedProjects": ["project1"],
  "estimatedEffort": "2周",
  "dependencies": [],
  "tags": ["标签1"],
  "createdAt": "2024-01-01 10:00:00",
  "updatedAt": "2024-01-01 10:00:00",
  "notes": "备注"
}
```

## 🎯 架构师成长路径

这个工具通过以下方式帮助你成长为架构师：

1. **系统性思维**: 通过多维度分析，培养全面思考问题的能力
2. **影响评估**: 学习如何评估需求对系统的技术影响和业务影响
3. **风险评估**: 识别和评估技术风险，制定缓解措施
4. **依赖管理**: 理解需求之间的依赖关系，合理安排实施顺序
5. **优先级判断**: 基于多因素综合判断优先级，培养决策能力
6. **架构设计**: 通过架构建议学习架构设计的最佳实践

## 🔍 分析关键词

系统会自动识别以下关键词进行分析：

### 技术关键词
- **架构相关**: 架构、架构设计、重构、微服务、分布式
- **数据相关**: 数据库、表结构、数据迁移、SQL
- **接口相关**: API、接口、服务、RPC
- **性能相关**: 性能、优化、缓存、并发
- **安全相关**: 安全、权限、认证、加密
- **前端相关**: 前端、UI、界面、组件
- **测试相关**: 测试、自动化、单元测试

### 业务关键词
- **用户相关**: 用户、客户、体验
- **商业相关**: 收入、付费、商业化、盈利
- **效率相关**: 效率、自动化、节省时间
- **合规相关**: 合规、法规、标准

### 风险关键词
- **变更风险**: 重构、迁移、替换
- **依赖风险**: 第三方、外部、依赖
- **数据风险**: 数据、迁移、备份

## 📝 使用示例

### 示例1: 添加并分析一个架构重构需求

```bash
npm start
# 选择 "添加新需求"
# 输入:
#   标题: 微服务架构重构
#   描述: 将单体应用拆分为微服务架构，提升系统可扩展性
#   分类: 架构
#   优先级: 高
#   影响项目: backend, frontend
#   预估工作量: 3个月
#   标签: 架构,重构,微服务
```

系统会自动识别这是一个高影响、高风险的架构需求，并提供详细的架构设计建议。

### 示例2: 分析需求依赖关系

当你添加多个相关需求后，运行分析命令，系统会自动识别：
- 哪些需求被当前需求阻塞
- 当前需求依赖哪些需求
- 相关的需求有哪些

这帮助你合理安排需求的实施顺序。

## 🤝 贡献

欢迎提出建议和改进！

## 🌐 Web 版本部署方案

虽然当前版本是终端 CLI 工具，但完全可以部署为 Web 应用。以下是几种实现方案：

### 方案一：基于 Express + React/Vue（推荐）

创建一个完整的 Web 应用，前后端分离：

**后端 (Express.js)**
- 使用现有的 `requirementsManager.js` 和 `analyzer.js` 作为业务逻辑层
- 创建 RESTful API 接口
- 提供需求 CRUD、分析等接口

**前端 (React/Vue)**
- 使用 React 或 Vue 构建现代化 UI
- 可视化展示需求列表、分析报告
- 支持图表展示依赖关系、优先级分布等

**优势**:
- 用户体验更好，支持图表可视化
- 多人协作，可以共享需求池
- 支持权限管理、评论等功能
- 可以部署到云服务器，通过域名访问

### 方案二：基于 Next.js（全栈框架）

使用 Next.js 构建全栈应用：
- 服务端渲染，性能更好
- API Routes 直接提供后端接口
- 前后端代码统一管理

### 方案三：基于 Electron（桌面应用）

将现有 CLI 工具包装为桌面应用：
- 保留现有代码逻辑
- 使用 Electron 创建桌面窗口
- 可以内嵌 Web 技术栈（HTML/CSS/JS）

### 快速 Web 版本实现示例

如果你想快速体验 Web 版本，可以：

1. **使用 Express 创建简单 API 服务器**:
```bash
npm install express cors
```

2. **创建 `server.js`**:
```javascript
const express = require('express');
const cors = require('cors');
const RequirementsManager = require('./src/requirementsManager');
const RequirementsAnalyzer = require('./src/analyzer');

const app = express();
app.use(cors());
app.use(express.json());

const manager = new RequirementsManager();
const analyzer = new RequirementsAnalyzer(manager);

// API 路由
app.get('/api/requirements', (req, res) => {
  res.json(manager.getAllRequirements());
});

app.post('/api/requirements', async (req, res) => {
  const requirement = await manager.addRequirement(req.body);
  res.json(requirement);
});

app.get('/api/requirements/:id/analyze', (req, res) => {
  const requirement = manager.getRequirementById(req.params.id);
  if (!requirement) {
    return res.status(404).json({ error: '需求不存在' });
  }
  const impact = analyzer.analyzeImpact(requirement);
  const priorityEval = analyzer.evaluatePriority(requirement);
  res.json({ impact, priorityEval });
});

app.listen(3000, () => {
  console.log('服务器运行在 http://localhost:3000');
});
```

3. **部署到云服务器**:
   - 使用 PM2 管理 Node.js 进程
   - 配置 Nginx 反向代理
   - 绑定域名和 SSL 证书

### 部署步骤（以 Express 为例）

1. **准备服务器**:
   - 购买云服务器（阿里云、腾讯云等）
   - 安装 Node.js 和 Nginx

2. **部署应用**:
```bash
# 上传代码到服务器
git clone your-repo
cd requirements-pool
npm install

# 使用 PM2 启动
npm install -g pm2
pm2 start server.js --name requirements-pool
```

3. **配置 Nginx**:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

4. **配置域名和 SSL**:
   - 在域名解析中添加 A 记录指向服务器 IP
   - 使用 Let's Encrypt 免费 SSL 证书

### 未来规划

如果社区有需求，可以考虑：
- ✅ 开发 Web 版本（React/Vue + Express）
- ✅ 支持多用户和权限管理
- ✅ 需求评论和协作功能
- ✅ 数据可视化（图表、看板）
- ✅ 导出功能（PDF、Excel）
- ✅ 移动端适配

## 📄 许可证

MIT

