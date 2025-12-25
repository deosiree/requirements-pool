/**
 * 系统路由模块
 * 
 * 包含健康检查、API 文档等系统级路由
 */

/**
 * 注册系统路由
 * 
 * @param {Object} app - Express 应用实例
 */
function registerSystemRoutes(app) {
  /**
   * 健康检查
   * GET /health
   */
  app.get('/health', (req, res) => {
    res.json({
      success: true,
      message: '服务运行正常',
      timestamp: new Date().toISOString()
    });
  });

  /**
   * 根路径（API 文档）
   * GET /
   */
  app.get('/', (req, res) => {
    res.json({
      name: '需求缓冲池管理系统 API',
      version: '1.0.0',
      endpoints: {
        'GET /api/requirements': '获取所有需求',
        'GET /api/requirements/:id': '获取指定需求',
        'POST /api/requirements': '添加新需求',
        'PUT /api/requirements/:id': '更新需求',
        'DELETE /api/requirements/:id': '删除需求',
        'POST /api/requirements/:id/analyze': '提交分析任务（异步）',
        'GET /api/requirements/:id/analyze/result': '获取分析结果',
        'GET /api/requirements/status/:status': '按状态筛选',
        'GET /api/requirements/priority/:priority': '按优先级筛选',
        'GET /health': '健康检查'
      }
    });
  });
}

module.exports = { registerSystemRoutes };

