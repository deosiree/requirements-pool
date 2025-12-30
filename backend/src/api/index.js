/**
 * API 主入口
 * 
 * 初始化 Express 应用，配置中间件，注册所有路由模块
 */

const express = require('express');
const cors = require('cors');
const RequirementsManager = require('../requirementsManager');
const RequirementsAnalyzer = require('../analyzer');
const errorHandler = require('../middleware/errorHandler');
const ApiRouter = require('../routes/ApiRouter');
const AnalysisTaskManager = require('../services/AnalysisTaskManager');

// 导入路由模块
const { registerRequirementsRoutes } = require('./requirements');
const { registerAnalysisRoutes } = require('./analysis');
const { registerFiltersRoutes } = require('./filters');
const { registerSystemRoutes } = require('./system');

/**
 * 创建并配置 Express 应用
 * 
 * @returns {Object} Express 应用实例
 */
function createApp() {
  // 创建 Express 应用实例
  const app = express();

  // ==================== 配置中间件 ====================
  
  // cors 中间件：允许跨域请求
  app.use(cors());
  
  // express.json() 中间件：解析 JSON 格式的请求体
  // Express 5.x 的 express.json() 应该支持所有HTTP方法，包括DELETE
  app.use(express.json());
  
  // 调试中间件：打印DELETE请求的详细信息（开发环境）
  if (process.env.NODE_ENV !== 'production') {
    app.use((req, res, next) => {
      if (req.method === 'DELETE' && req.path.includes('/batch')) {
        console.log('DELETE请求调试信息:', {
          path: req.path,
          contentType: req.headers['content-type'],
          body: req.body,
          bodyType: typeof req.body,
          bodyKeys: req.body ? Object.keys(req.body) : [],
          query: req.query
        });
      }
      next();
    });
  }

  // ==================== 初始化业务逻辑模块 ====================
  
  // 创建需求管理器实例
  const manager = new RequirementsManager();
  
  // 创建需求分析器实例
  const analyzer = new RequirementsAnalyzer(manager);
  
  // 创建分析任务管理器实例
  const analysisTaskManager = new AnalysisTaskManager(analyzer);
  
  // 创建通用 API 路由处理器实例
  const apiRouter = new ApiRouter(manager);

  // ==================== 注册路由模块 ====================
  
  // 注册需求 CRUD 路由
  registerRequirementsRoutes(apiRouter, manager);
  
  // 注册分析相关路由
  registerAnalysisRoutes(apiRouter, manager, analysisTaskManager);
  
  // 注册筛选相关路由
  registerFiltersRoutes(apiRouter, manager);
  
  // 将所有 ApiRouter 路由注册到 Express app
  apiRouter.registerRoutes(app);
  
  // 注册系统路由（不使用 ApiRouter）
  registerSystemRoutes(app);

  // ==================== 全局错误处理 ====================
  
  // 错误处理中间件（必须放在所有路由之后）
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

