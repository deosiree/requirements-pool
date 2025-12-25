# 后端项目说明

## 项目结构

```
backend/
├── src/
│   ├── config.js              # 配置文件（存储类型、路径等）
│   ├── storage/               # 存储层抽象
│   │   ├── StorageInterface.js
│   │   ├── FileStorageAdapter.js
│   │   ├── DatabaseStorageAdapter.js
│   │   └── StorageFactory.js
│   ├── middleware/            # 中间件
│   │   └── errorHandler.js
│   ├── requirementsManager.js # 需求管理器
│   ├── analyzer.js            # 需求分析器
│   ├── cli.js                 # CLI 工具
│   ├── requirements/          # 数据目录
│   │   └── requirements.json
│   └── test/                  # 测试脚本
│       └── test-api.js
├── logs/                      # 日志目录
├── server.js                  # Web API 服务器
├── package.json
└── README.md
```

## 快速开始

### 安装依赖

```bash
cd backend
npm install
```

### 启动服务

```bash
# 启动 API 服务器
npm run server

# 或使用开发模式（需要安装 nodemon）
npm run dev:server
```

### CLI 工具

```bash
# 交互式菜单
npm start

# 添加需求
npm run add

# 查看需求列表
npm run list

# 分析需求
npm run analyze [需求ID]
```

## 配置说明

### 环境变量

复制 `.env.example` 为 `.env` 并配置：

```env
PORT=3000
NODE_ENV=development
STORAGE_TYPE=file
```

### 存储配置

在 `src/config.js` 中配置存储类型：

- `storageType: 'file'` - 使用文件存储（当前）
- `storageType: 'database'` - 使用数据库存储（需实现 DatabaseStorageAdapter）

## API 端点

- `GET /api/requirements` - 获取所有需求
- `GET /api/requirements/:id` - 获取指定需求
- `POST /api/requirements` - 添加新需求
- `PUT /api/requirements/:id` - 更新需求
- `DELETE /api/requirements/:id` - 删除需求
- `GET /api/requirements/:id/analyze` - 分析需求
- `GET /api/requirements/status/:status` - 按状态筛选
- `GET /api/requirements/priority/:priority` - 按优先级筛选
- `GET /health` - 健康检查

## 存储层抽象

项目使用存储层抽象设计，便于后续迁移到数据库：

1. **StorageInterface** - 定义统一的存储接口
2. **FileStorageAdapter** - 文件存储实现
3. **DatabaseStorageAdapter** - 数据库存储占位（待实现）
4. **StorageFactory** - 根据配置创建存储适配器

切换存储方式只需修改 `src/config.js` 中的 `storageType` 配置。

## 测试

```bash
# 运行 API 测试
node src/test/test-api.js
```

确保后端服务已启动：`npm run server`
