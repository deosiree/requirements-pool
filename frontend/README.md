# 需求缓冲池管理系统 - 前端

基于 React + Vite + Ant Design 构建的现代化前端界面。

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

前端将在 `http://localhost:5173` 启动。

### 构建生产版本

```bash
npm run build
```

构建产物在 `dist` 目录。

### 预览生产版本

```bash
npm run preview
```

## 📋 前置要求

确保后端 API 服务器正在运行：

```bash
# 在项目根目录
npm run server
```

后端 API 默认运行在 `http://localhost:3000`

## 🛠️ 技术栈

- **React 18**: UI 框架
- **Vite**: 构建工具，快速开发体验
- **Ant Design 5**: UI 组件库
- **React Router**: 路由管理
- **Axios**: HTTP 客户端
- **Day.js**: 日期处理
- **Recharts**: 图表库（可选）

## 📁 项目结构

```
frontend/
├── src/
│   ├── components/        # 公共组件
│   │   ├── AppHeader.jsx  # 顶部导航
│   │   ├── AppSider.jsx   # 侧边栏
│   │   └── AnalysisView.jsx # 分析报告视图
│   ├── pages/            # 页面组件
│   │   ├── HomePage.jsx  # 首页
│   │   ├── RequirementsPage.jsx # 需求列表
│   │   ├── RequirementDetailPage.jsx # 需求详情
│   │   └── AddRequirementPage.jsx # 添加需求
│   ├── services/         # API 服务
│   │   └── api.js       # API 封装
│   ├── styles/          # 样式文件
│   ├── App.jsx          # 根组件
│   └── main.jsx         # 入口文件
├── index.html
├── vite.config.js
└── package.json
```

## 🎨 功能特性

- ✅ 需求列表展示（支持搜索、筛选）
- ✅ 添加/编辑/删除需求
- ✅ 需求详情查看
- ✅ 智能分析报告（技术影响、业务影响、风险评估）
- ✅ 依赖关系可视化
- ✅ 优先级评估建议
- ✅ 架构设计建议
- ✅ 响应式设计

## 🔧 配置

### API 地址配置

在 `vite.config.js` 中配置代理，或创建 `.env` 文件：

```env
VITE_API_URL=http://localhost:3000/api
```

### 开发代理

Vite 已配置开发代理，所有 `/api` 请求会自动转发到后端服务器。

## 📱 页面说明

### 首页
- 显示需求统计信息
- 功能特性介绍

### 需求列表
- 表格展示所有需求
- 支持按标题/描述搜索
- 支持按状态、优先级筛选
- 快速操作：查看、编辑、删除

### 需求详情
- 完整的需求信息展示
- 分析报告（需要点击"分析需求"按钮）
- 编辑功能

### 添加需求
- 表单输入需求信息
- 提交后可选立即分析

## 🚀 部署

### 构建

```bash
npm run build
```

### 部署到 Nginx

1. 将 `dist` 目录内容复制到 Nginx 静态文件目录
2. 配置 Nginx：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 部署到云服务器

参考根目录的 `DEPLOYMENT.md` 文档。

## 🔍 开发建议

1. 使用 React DevTools 调试
2. 使用 Ant Design 组件库文档：https://ant.design
3. API 接口文档在 `src/services/api.js`

## 📝 注意事项

- 确保后端 API 服务器运行正常
- 跨域问题已通过 Vite 代理解决
- 生产环境需要配置正确的 API 地址

