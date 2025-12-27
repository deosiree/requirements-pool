# API 路由通用类封装、异步分析任务与模块化重构

## 目标

1. **统一路由处理**：将所有路由（包括筛选路由）都使用 ApiRouter，实现完全统一的响应格式和错误处理
2. **异步任务模式**：将分析需求改为异步任务模式，避免长时间计算导致请求超时
3. **业务逻辑分离**：业务逻辑通过中间函数处理，API 层只负责接收请求和返回响应
4. **模块化架构**：将 server.js 重构为模块化的 API 路由结构，按功能将路由分组到不同的文件中，提高可维护性和可扩展性

## 架构设计

### 第一阶段：通用 API 路由处理类（已完成）

**文件**: `backend/src/routes/ApiRouter.js`

创建一个 `ApiRouter` 类，封装以下功能：

- 统一的错误处理（try-catch）
- 统一的响应格式（success, data, message, count）
- 支持从 req.params、req.body、req.query 获取参数
- 支持自定义 HTTP 状态码
- 支持自定义响应数据转换

### 第二阶段：异步分析任务（已完成）

**文件**:

- `backend/src/services/AnalysisTaskManager.js` - 分析任务管理器
- `backend/src/services/analysisService.js` - 分析服务函数

实现了异步任务模式，避免长时间计算导致请求超时。

### 第三阶段：模块化重构（进行中）

**目录结构**:

````javascript
backend/
├── server.js                    # 入口文件（简化，调用 api/index.js）
├── src/
│   ├── api/                     # API 路由模块目录（新建）
│   │   ├── index.js            # API 主入口，初始化 Express 并注册所有路由
│   │   ├── requirements.js     # 需求 CRUD 路由
│   │   ├── analysis.js         # 分析相关路由
│   │   ├── filters.js          # 筛选相关路由
│   │   └── system.js           # 系统路由（健康检查、API 文档）
│   ├── routes/
│   │   └── ApiRouter.js        # 通用路由处理类（已存在）
│   └── ...
```

**模块划分**:

1. **requirements.js** - 需求 CRUD 操作
            - `GET /api/requirements` - 获取所有需求
            - `GET /api/requirements/:id` - 根据 ID 获取需求
            - `POST /api/requirements` - 添加新需求
            - `PUT /api/requirements/:id` - 更新需求
            - `DELETE /api/requirements/:id` - 删除需求

2. **analysis.js** - 分析相关路由
            - `POST /api/requirements/:id/analyze` - 提交分析任务
            - `GET /api/requirements/:id/analyze/result` - 获取分析结果

3. **filters.js** - 筛选相关路由
            - `GET /api/requirements/status/:status` - 按状态筛选
            - `GET /api/requirements/priority/:priority` - 按优先级筛选

4. **system.js** - 系统路由
            - `GET /health` - 健康检查
            - `GET /` - API 文档

5. **index.js** - API 主入口
            - 创建 Express 应用
            - 配置中间件
            - 初始化业务逻辑模块
            - 注册所有路由模块
            - 导出 app 实例

**模块接口设计**:

每个路由模块导出一个函数，接收依赖作为参数：

```javascript
// requirements.js
function registerRequirementsRoutes(apiRouter, manager) {
  apiRouter.get('/api/requirements', { ... });
  // ...
}

module.exports = { registerRequirementsRoutes };
```
```javascript
// index.js
const { registerRequirementsRoutes } = require('./requirements');
const { registerAnalysisRoutes } = require('./analysis');
// ...

// 初始化后注册所有路由
registerRequirementsRoutes(apiRouter, manager);
registerAnalysisRoutes(apiRouter, manager, analysisTaskManager);
// ...
```

## 实施步骤

### 已完成

1. ✅ **创建 ApiRouter 类** (`backend/src/routes/ApiRouter.js`)
2. ✅ **创建分析服务函数** (`backend/src/services/analysisService.js`)
3. ✅ **创建分析任务管理器** (`backend/src/services/AnalysisTaskManager.js`)
4. ✅ **重构分析路由为异步任务模式**
5. ✅ **重构筛选路由使用 ApiRouter**

### 进行中

6. **创建 API 目录结构**
            - 创建 `backend/src/api/` 目录

7. **创建路由模块文件**
            - `requirements.js` - 提取需求 CRUD 路由
            - `analysis.js` - 提取分析路由
            - `filters.js` - 提取筛选路由
            - `system.js` - 提取系统路由

8. **创建 API 主入口**
            - `index.js` - 初始化 Express，配置中间件，注册所有路由

9. **重构 server.js**
            - 简化为只调用 `api/index.js` 并启动服务器

10. ✅ **模块化重构完成**
                - 创建了所有路由模块文件
                - 重构了 server.js 为入口文件

11. **测试验证**（进行中）
                - 重写测试文件，覆盖所有 API 路由
                - 测试 CRUD 操作
                - 测试异步分析任务
                - 测试筛选功能
                - 测试错误处理
                - 验证模块化结构工作正常

## 文件变更清单

### 已完成
- ✅ `backend/src/routes/ApiRouter.js` - 通用 API 路由处理类
- ✅ `backend/src/services/AnalysisTaskManager.js` - 分析任务管理器
- ✅ `backend/src/services/analysisService.js` - 分析服务函数
- ✅ `backend/src/requirements/analysis_results/` - 分析结果存储目录
- ✅ `backend/server.js` - 已使用 ApiRouter 重构所有路由

### 已完成
- ✅ `backend/src/api/index.js` - API 主入口
- ✅ `backend/src/api/requirements.js` - 需求 CRUD 路由
- ✅ `backend/src/api/analysis.js` - 分析路由
- ✅ `backend/src/api/filters.js` - 筛选路由
- ✅ `backend/src/api/system.js` - 系统路由
- ✅ `backend/server.js` - 简化为入口文件，调用 api/index.js

### 测试计划

**测试文件**: `backend/src/test/test-api.js`

**测试覆盖范围**:

1. **系统路由测试**
            - ✅ GET /health - 健康检查
            - ✅ GET / - API 文档

2. **需求 CRUD 测试**
            - ✅ GET /api/requirements - 获取所有需求
            - ✅ GET /api/requirements/:id - 根据 ID 获取需求
            - ✅ POST /api/requirements - 添加新需求
            - ✅ PUT /api/requirements/:id - 更新需求
            - ✅ DELETE /api/requirements/:id - 删除需求
            - ✅ 错误处理：404（需求不存在）、400（数据验证失败）

3. **分析任务测试**
            - ✅ POST /api/requirements/:id/analyze - 提交分析任务
            - ✅ GET /api/requirements/:id/analyze/result - 查询分析结果
            - ✅ 异步任务状态流转（pending → processing → completed）
            - ✅ 错误处理：404（需求不存在、任务不存在）

4. **筛选功能测试**
            - ✅ GET /api/requirements/status/:status - 按状态筛选
            - ✅ GET /api/requirements/priority/:priority - 按优先级筛选

5. **响应格式验证**
            - ✅ 统一响应格式（success, data, message, count）
            - ✅ HTTP 状态码正确性
            - ✅ 错误响应格式

**测试方法**:
- 使用 Node.js 原生 http 模块进行 HTTP 请求测试
- 测试前需要启动服务器
- 测试结果输出到控制台，包含通过/失败统计

**测试步骤**:
1. 启动服务器（在一个终端）:
   ```bash
   cd backend
   npm run server
   ```

2. 运行测试（在另一个终端）:
   ```bash
   node backend/src/test/test-api.js
   ```

**测试覆盖**:
- ✅ 13 个测试用例
- ✅ 系统路由（2个）
- ✅ 需求 CRUD（5个）
- ✅ 分析任务（2个）
- ✅ 筛选功能（2个）
- ✅ 错误处理（2个）

**测试文件位置**: `backend/src/test/test-api.js`

### 问题诊断与解决

**问题**: 前端代理错误 `ECONNREFUSED` - 无法连接到后端服务器

**原因分析**:
1. 后端服务器未启动或启动失败
2. 启动脚本等待时间不足（3秒可能不够）
3. 启动脚本没有检查服务器是否真正就绪
4. 端口被占用或其他启动错误

**解决方案**:
1. ✅ **改进启动脚本** (`start-dev.bat` 和 `start-dev.sh`)
            - 增加等待时间（从3秒增加到5秒）
            - 添加健康检查轮询（最多10次，每次1秒）
            - 检查 `/health` 端点确认服务器就绪
            - 显示启动状态和警告信息

2. ✅ **增强服务器错误处理** (`backend/server.js`)
            - 添加应用创建错误处理
            - 添加端口占用错误处理
            - 提供清晰的错误提示

**诊断步骤**:
1. 检查后端服务器是否运行：
   ```bash
   curl http://localhost:3000/health
   # 或
   # 在浏览器访问 http://localhost:3000/health
   ```

2. 手动启动后端服务器检查错误：
   ```bash
   cd backend
   npm run server
   ```

3. 检查端口是否被占用：
   ```bash
   # Windows
   netstat -ano | findstr :3000
   # Linux/Mac
   lsof -i :3000
   ```

4. 查看后端服务器窗口的错误信息

## 数据流

```
前端请求分析
  ↓
POST /api/requirements/:id/analyze
  ↓
AnalysisTaskManager.startAnalysis()
  ↓
后台异步执行 analysisService.performRequirementAnalysis()
  ↓
存储结果（内存+文件）
  ↓
前端轮询查询
  ↓
GET /api/requirements/:id/analyze/result
  ↓
返回任务状态和结果
```

## 优势

1. **避免超时**：长时间分析在后台执行，不会阻塞 HTTP 请求
2. **统一规范**：所有路由使用相同的响应格式和错误处理
3. **业务分离**：业务逻辑与 API 层完全分离，易于测试和维护
4. **代码复用**：消除重复的 try-catch 和响应格式代码
5. **易于维护**：路由配置集中管理，修改响应格式只需改一处
6. **可扩展性**：可以轻松添加其他异步任务（如批量分析、导出等）
7. **持久化**：分析结果保存到文件，服务器重启后仍可查询
8. **模块化**：按功能分组，每个文件职责单一，便于团队协作

````