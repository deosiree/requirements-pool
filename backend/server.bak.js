/**
 * Web API 服务器
 * 
 * 这个文件是整个后端系统的核心，它创建了一个 Web 服务器，提供 HTTP API 接口
 * 让前端（网页、移动应用等）可以通过网络请求来操作需求数据
 * 
 * 简单理解：
 * - 这是一个"服务员"，接收来自"客户"（前端）的请求
 * - 根据请求的类型和内容，执行相应的操作（增删改查需求）
 * - 然后把结果返回给"客户"
 * 
 * 使用方法:
 * 1. 安装依赖: npm install express cors
 * 2. 启动服务器: node server.js
 * 3. 访问: http://localhost:3000/api/requirements
 */

// ==================== 引入依赖模块 ====================

// express：Node.js 最流行的 Web 框架
// 它提供了创建服务器、处理路由、中间件等功能
// 类比：express 就像是一个"餐厅框架"，提供了桌椅、菜单、服务员等基础设施
const express = require('express');

// cors：跨域资源共享（Cross-Origin Resource Sharing）中间件
// 问题：浏览器的安全策略不允许网页从不同域名获取数据
// 解决：cors 允许服务器声明哪些域名可以访问它的资源
// 例如：前端在 http://localhost:5173，后端在 http://localhost:3000，需要 cors 才能通信
const cors = require('cors');

// RequirementsManager：需求管理器
// 负责需求的增删改查等核心业务逻辑
const RequirementsManager = require('./src/requirementsManager');

// RequirementsAnalyzer：需求分析器
// 负责分析需求的影响、优先级、架构建议等
const RequirementsAnalyzer = require('./src/analyzer');

// errorHandler：错误处理中间件
// 统一处理所有路由中可能出现的错误
const errorHandler = require('./src/middleware/errorHandler');

// ==================== 创建 Express 应用实例 ====================

// 创建一个 Express 应用实例
// 这个 app 对象就是我们的"服务器"，所有路由和中间件都挂载在它上面
const app = express();

// 设置服务器端口号
// process.env.PORT：从环境变量读取端口（部署时常用，如 Heroku、Vercel 等平台会自动设置）
// || 3000：如果环境变量没有设置，就使用默认端口 3000
// 类比：就像餐厅的地址，客户需要知道这个地址才能找到餐厅
const PORT = process.env.PORT || 3000;

// ==================== 配置中间件（Middleware）====================

/**
 * 中间件是什么？
 * 中间件就像"安检员"或"服务员"，在请求到达路由处理函数之前，先对请求进行处理
 * 每个请求都会经过所有中间件，然后才到达具体的路由处理函数
 * 
 * 执行顺序：
 * 1. 请求到达 → 2. 经过中间件1 → 3. 经过中间件2 → ... → 4. 到达路由处理函数 → 5. 返回响应
 */

// cors() 中间件：允许跨域请求
// 作用：告诉浏览器"允许其他域名的网页访问我的 API"
// 如果不加这个，前端在浏览器中调用 API 会被浏览器阻止
app.use(cors());

// express.json() 中间件：解析 JSON 格式的请求体
// 作用：当客户端发送 JSON 数据时（比如 POST 请求的 body），自动解析成 JavaScript 对象
// 例如：前端发送 { "name": "需求1" }，这个中间件会自动把字符串转换成对象
// 解析后的数据可以通过 req.body 访问
app.use(express.json());

// ==================== 初始化业务逻辑模块 ====================

// 创建需求管理器实例
// 这个 manager 对象负责所有需求相关的数据操作（增删改查）
const manager = new RequirementsManager();

// 创建需求分析器实例
// 这个 analyzer 对象负责分析需求的各种属性（影响、优先级、架构建议等）
// 需要传入 manager，因为分析时需要访问需求数据
const analyzer = new RequirementsAnalyzer(manager);

// ==================== API 路由（Routes）====================

/**
 * 路由是什么？
 * 路由就是"菜单"，定义了不同的 URL 路径对应不同的处理函数
 * 当客户端访问某个 URL 时，服务器就知道要执行哪个函数
 * 
 * HTTP 方法说明：
 * - GET：获取数据（查询操作，不会修改数据）
 * - POST：创建新数据（添加操作）
 * - PUT：更新数据（修改操作，需要提供完整数据）
 * - DELETE：删除数据（删除操作）
 * 
 * req 和 res 是什么？
 * - req（request）：请求对象，包含客户端发送的所有信息
 *   - req.params：URL 参数（如 /api/requirements/:id 中的 id）
 *   - req.body：请求体数据（POST/PUT 请求中发送的 JSON 数据）
 *   - req.query：查询参数（如 ?status=pending 中的 status）
 * - res（response）：响应对象，用于向客户端返回数据
 *   - res.json()：返回 JSON 格式的数据
 *   - res.status()：设置 HTTP 状态码（200=成功，404=未找到，500=服务器错误等）
 */

/**
 * 路由 1：获取所有需求
 * 
 * HTTP 方法：GET
 * URL：/api/requirements
 * 功能：返回系统中所有的需求列表
 * 
 * 使用场景：
 * - 前端页面加载时，需要显示所有需求
 * - 用户点击"查看所有需求"按钮时
 * 
 * 示例请求：
 * GET http://localhost:3000/api/requirements
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "data": [
 *     { "id": "1", "title": "需求1", ... },
 *     { "id": "2", "title": "需求2", ... }
 *   ],
 *   "count": 2
 * }
 */
app.get('/api/requirements', async (req, res) => {
  // async：异步函数，因为数据库操作是异步的，需要等待结果
  // try-catch：错误处理，如果代码执行出错，会被 catch 捕获
  try {
    // await：等待异步操作完成
    // manager.getAllRequirements()：调用需求管理器的方法，获取所有需求
    const requirements = await manager.getAllRequirements();
    
    // res.json()：向客户端返回 JSON 格式的响应
    // success: true：表示操作成功
    // data：实际的需求数据
    // count：需求的总数量，方便前端显示统计信息
    res.json({
      success: true,
      data: requirements,
      count: requirements.length
    });
  } catch (error) {
    // 如果发生错误（比如数据库连接失败、文件读取失败等）
    // res.status(500)：设置 HTTP 状态码为 500（服务器内部错误）
    // error.message：错误的具体信息
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 2：根据 ID 获取单个需求
 * 
 * HTTP 方法：GET
 * URL：/api/requirements/:id
 * 功能：根据需求的唯一 ID 获取该需求的详细信息
 * 
 * URL 参数说明：
 * - :id 是动态参数，会被实际的需求 ID 替换
 * - 例如：访问 /api/requirements/123，req.params.id 就是 "123"
 * 
 * 使用场景：
 * - 用户点击某个需求，查看详情页面
 * - 编辑需求前，需要先获取需求的当前数据
 * 
 * 示例请求：
 * GET http://localhost:3000/api/requirements/123
 * 
 * 示例响应（成功）：
 * {
 *   "success": true,
 *   "data": { "id": "123", "title": "需求标题", ... }
 * }
 * 
 * 示例响应（需求不存在）：
 * {
 *   "success": false,
 *   "error": "需求不存在"
 * }
 */
app.get('/api/requirements/:id', async (req, res) => {
  try {
    // req.params.id：从 URL 中提取的 ID 参数
    // 例如：URL 是 /api/requirements/123，req.params.id 就是 "123"
    const requirement = await manager.getRequirementById(req.params.id);
    
    // 如果需求不存在（返回 null 或 undefined）
    if (!requirement) {
      // return：立即返回响应，不继续执行后面的代码
      // 404：HTTP 状态码，表示"未找到"（Not Found）
      return res.status(404).json({
        success: false,
        error: '需求不存在'
      });
    }
    
    // 如果找到了需求，返回需求数据
    res.json({
      success: true,
      data: requirement
    });
  } catch (error) {
    // 捕获其他可能的错误（比如数据库错误、格式错误等）
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 3：添加新需求
 * 
 * HTTP 方法：POST
 * URL：/api/requirements
 * 功能：创建一个新的需求
 * 
 * 请求体（req.body）：
 * 前端需要发送 JSON 格式的需求数据，例如：
 * {
 *   "title": "新需求标题",
 *   "description": "需求描述",
 *   "priority": "high",
 *   "status": "pending"
 * }
 * 
 * 使用场景：
 * - 用户在表单中填写新需求，点击"提交"按钮
 * - 批量导入需求数据
 * 
 * 示例请求：
 * POST http://localhost:3000/api/requirements
 * Content-Type: application/json
 * Body: { "title": "新需求", "description": "..." }
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "data": { "id": "新生成的ID", "title": "新需求", ... },
 *   "message": "需求添加成功"
 * }
 */
app.post('/api/requirements', async (req, res) => {
  try {
    // req.body：包含前端发送的 JSON 数据
    // express.json() 中间件已经帮我们把 JSON 字符串解析成了对象
    // manager.addRequirement()：将新需求保存到数据库/文件
    const requirement = await manager.addRequirement(req.body);
    
    // 201：HTTP 状态码，表示"已创建"（Created）
    // 通常创建资源成功时使用 201，而不是默认的 200
    res.status(201).json({
      success: true,
      data: requirement, // 返回创建后的完整需求对象（包含自动生成的 ID 等）
      message: '需求添加成功'
    });
  } catch (error) {
    // 400：HTTP 状态码，表示"错误请求"（Bad Request）
    // 通常用于数据验证失败、格式错误等情况
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 4：更新需求
 * 
 * HTTP 方法：PUT
 * URL：/api/requirements/:id
 * 功能：更新指定 ID 的需求信息
 * 
 * URL 参数：:id（需求的唯一标识）
 * 请求体（req.body）：要更新的需求数据（可以是部分字段，也可以是完整数据）
 * 
 * 使用场景：
 * - 用户编辑需求后，点击"保存"按钮
 * - 批量更新需求的某个字段（如状态、优先级）
 * 
 * 示例请求：
 * PUT http://localhost:3000/api/requirements/123
 * Content-Type: application/json
 * Body: { "title": "更新后的标题", "status": "completed" }
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "data": { "id": "123", "title": "更新后的标题", ... },
 *   "message": "需求更新成功"
 * }
 */
app.put('/api/requirements/:id', async (req, res) => {
  try {
    // req.params.id：要更新的需求 ID
    // req.body：包含要更新的数据
    // manager.updateRequirement()：更新需求并返回更新后的完整对象
    const requirement = await manager.updateRequirement(req.params.id, req.body);
    
    // 200：HTTP 状态码，表示"成功"（OK），这是默认状态码，可以不写
    res.json({
      success: true,
      data: requirement, // 返回更新后的完整需求对象
      message: '需求更新成功'
    });
  } catch (error) {
    // 400：可能是 ID 不存在、数据格式错误等
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 5：删除需求
 * 
 * HTTP 方法：DELETE
 * URL：/api/requirements/:id
 * 功能：删除指定 ID 的需求
 * 
 * URL 参数：:id（要删除的需求的唯一标识）
 * 
 * 使用场景：
 * - 用户点击"删除"按钮，确认删除某个需求
 * - 批量删除需求
 * 
 * 示例请求：
 * DELETE http://localhost:3000/api/requirements/123
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "message": "需求删除成功"
 * }
 * 
 * 注意：删除操作通常不返回被删除的数据，只返回成功消息
 */
app.delete('/api/requirements/:id', async (req, res) => {
  try {
    // req.params.id：要删除的需求 ID
    // manager.deleteRequirement()：从数据库/文件中删除需求
    // 注意：这个方法可能不返回值（void），只负责删除操作
    await manager.deleteRequirement(req.params.id);
    
    // 删除成功，返回成功消息
    res.json({
      success: true,
      message: '需求删除成功'
    });
  } catch (error) {
    // 400：可能是 ID 不存在、删除失败等
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 6：分析需求
 * 
 * HTTP 方法：GET
 * URL：/api/requirements/:id/analyze
 * 功能：对指定需求进行深度分析，包括影响评估、优先级评估、架构建议、依赖分析等
 * 
 * URL 参数：:id（要分析的需求的唯一标识）
 * 
 * 使用场景：
 * - 用户点击"分析需求"按钮，查看需求的详细分析报告
 * - 帮助开发团队评估需求的复杂度和影响范围
 * 
 * 示例请求：
 * GET http://localhost:3000/api/requirements/123/analyze
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "data": {
 *     "requirement": { "id": "123", ... },
 *     "analysis": {
 *       "impact": { ... },           // 影响评估
 *       "priorityEval": { ... },    // 优先级评估
 *       "archSuggestions": { ... },  // 架构建议
 *       "dependencies": { ... }     // 依赖分析
 *     }
 *   }
 * }
 */
app.get('/api/requirements/:id/analyze', async (req, res) => {
  try {
    // 首先获取要分析的需求
    const requirement = await manager.getRequirementById(req.params.id);
    
    // 如果需求不存在，返回 404 错误
    if (!requirement) {
      return res.status(404).json({
        success: false,
        error: '需求不存在'
      });
    }

    // 并行执行多个分析任务（使用 await 等待每个任务完成）
    // 这些分析是独立的，可以同时进行，但这里使用顺序执行确保稳定性
    
    // 分析需求的影响范围（对系统、用户、业务的影响）
    const impact = await analyzer.analyzeImpact(requirement);
    
    // 评估需求的优先级（高、中、低）
    const priorityEval = await analyzer.evaluatePriority(requirement);
    
    // 生成架构建议（推荐的技术方案、架构模式等）
    const archSuggestions = await analyzer.generateArchitectureSuggestions(requirement);
    
    // 分析需求的依赖关系（依赖哪些其他需求、被哪些需求依赖）
    const dependencies = await analyzer.analyzeDependencies(requirement);

    // 返回需求数据和所有分析结果
    res.json({
      success: true,
      data: {
        requirement, // 原始需求数据
        analysis: {  // 分析结果
          impact,              // 影响评估
          priorityEval,        // 优先级评估
          archSuggestions,     // 架构建议
          dependencies         // 依赖分析
        }
      }
    });
  } catch (error) {
    // 分析过程中可能出现的错误（如分析器内部错误）
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 7：根据状态筛选需求
 * 
 * HTTP 方法：GET
 * URL：/api/requirements/status/:status
 * 功能：获取指定状态的所有需求
 * 
 * URL 参数：:status（需求状态，如：pending、in-progress、completed、cancelled）
 * 
 * 使用场景：
 * - 用户点击"待处理"标签，只显示待处理的需求
 * - 项目管理中，按状态查看不同阶段的需求
 * 
 * 示例请求：
 * GET http://localhost:3000/api/requirements/status/pending
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "data": [
 *     { "id": "1", "status": "pending", ... },
 *     { "id": "2", "status": "pending", ... }
 *   ],
 *   "count": 2
 * }
 */
app.get('/api/requirements/status/:status', async (req, res) => {
  try {
    // req.params.status：从 URL 中提取的状态参数
    // 例如：URL 是 /api/requirements/status/pending，req.params.status 就是 "pending"
    const requirements = await manager.getRequirementsByStatus(req.params.status);
    
    res.json({
      success: true,
      data: requirements,
      count: requirements.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 8：根据优先级筛选需求
 * 
 * HTTP 方法：GET
 * URL：/api/requirements/priority/:priority
 * 功能：获取指定优先级的所有需求
 * 
 * URL 参数：:priority（需求优先级，如：high、medium、low）
 * 
 * 使用场景：
 * - 用户点击"高优先级"筛选，只显示高优先级的需求
 * - 开发团队优先处理高优先级需求
 * 
 * 示例请求：
 * GET http://localhost:3000/api/requirements/priority/high
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "data": [
 *     { "id": "1", "priority": "high", ... },
 *     { "id": "3", "priority": "high", ... }
 *   ],
 *   "count": 2
 * }
 */
app.get('/api/requirements/priority/:priority', async (req, res) => {
  try {
    // req.params.priority：从 URL 中提取的优先级参数
    const requirements = await manager.getRequirementsByPriority(req.params.priority);
    
    res.json({
      success: true,
      data: requirements,
      count: requirements.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 路由 9：健康检查
 * 
 * HTTP 方法：GET
 * URL：/health
 * 功能：检查服务器是否正常运行
 * 
 * 使用场景：
 * - 部署平台（如 Docker、Kubernetes）定期检查服务是否存活
 * - 监控系统检查服务健康状态
 * - 运维人员快速检查服务是否正常
 * 
 * 示例请求：
 * GET http://localhost:3000/health
 * 
 * 示例响应：
 * {
 *   "success": true,
 *   "message": "服务运行正常",
 *   "timestamp": "2024-01-01T12:00:00.000Z"
 * }
 * 
 * 注意：这个路由不需要 async，因为它不涉及异步操作
 */
app.get('/health', (req, res) => {
  // 直接返回成功响应，表示服务正常运行
  res.json({
    success: true,
    message: '服务运行正常',
    // timestamp：当前时间戳，方便查看服务响应时间
    timestamp: new Date().toISOString()
  });
});

/**
 * 路由 10：根路径（API 文档）
 * 
 * HTTP 方法：GET
 * URL：/
 * 功能：返回 API 的基本信息和所有可用的接口列表
 * 
 * 使用场景：
 * - 用户访问服务器根路径时，显示 API 文档
 * - 帮助开发者快速了解有哪些接口可用
 * 
 * 示例请求：
 * GET http://localhost:3000/
 * 
 * 示例响应：
 * {
 *   "name": "需求缓冲池管理系统 API",
 *   "version": "1.0.0",
 *   "endpoints": {
 *     "GET /api/requirements": "获取所有需求",
 *     ...
 *   }
 * }
 */
app.get('/', (req, res) => {
  // 返回 API 的基本信息和接口列表
  res.json({
    name: '需求缓冲池管理系统 API',
    version: '1.0.0',
    // endpoints：列出所有可用的 API 接口，方便开发者查阅
    endpoints: {
      'GET /api/requirements': '获取所有需求',
      'GET /api/requirements/:id': '获取指定需求',
      'POST /api/requirements': '添加新需求',
      'PUT /api/requirements/:id': '更新需求',
      'DELETE /api/requirements/:id': '删除需求',
      'GET /api/requirements/:id/analyze': '分析需求',
      'GET /api/requirements/status/:status': '按状态筛选',
      'GET /api/requirements/priority/:priority': '按优先级筛选',
      'GET /health': '健康检查'
    }
  });
});

// ==================== 启动服务器 ====================

/**
 * app.listen()：启动 HTTP 服务器，开始监听指定端口的请求
 * 
 * 参数说明：
 * - PORT：要监听的端口号（如 3000）
 * - 回调函数：服务器启动成功后执行，用于打印启动信息
 * 
 * 执行流程：
 * 1. 服务器开始监听 PORT 端口
 * 2. 当有客户端请求到达时，Express 会根据 URL 和方法匹配对应的路由
 * 3. 执行路由处理函数，返回响应给客户端
 * 
 * 注意：
 * - 这个函数会阻塞程序，服务器会一直运行直到手动停止（Ctrl+C）
 * - 一旦服务器启动，就可以通过浏览器或 API 客户端访问了
 */
app.listen(PORT, () => {
  // console.log()：在控制台输出信息，方便开发者查看服务器状态
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  console.log(`📖 API 文档: http://localhost:${PORT}`);
  console.log(`💚 健康检查: http://localhost:${PORT}/health`);
});

// ==================== 全局错误处理 ====================

/**
 * 错误处理中间件
 * 
 * 作用：
 * - 捕获所有路由中未处理的错误
 * - 统一格式化错误响应
 * - 避免服务器因为未捕获的错误而崩溃
 * 
 * 工作原理：
 * - 如果任何路由处理函数中抛出错误，且没有被 try-catch 捕获
 * - Express 会自动将错误传递给错误处理中间件
 * - errorHandler 函数会接收错误并返回友好的错误响应
 * 
 * 注意：
 * - 错误处理中间件必须放在所有路由之后
 * - 这样它才能捕获到所有路由中的错误
 */
app.use(errorHandler);

// ==================== 导出模块 ====================

/**
 * module.exports：将 app 对象导出，供其他文件使用
 * 
 * 使用场景：
 * - 测试文件可以导入 app 进行 API 测试
 * - 其他服务器文件可以导入并复用这个 Express 应用
 * 
 * 例如：
 * const app = require('./server');
 * // 现在可以在其他文件中使用 app 对象了
 */
module.exports = app;

