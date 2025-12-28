/**
 * 分析相关路由模块
 * 
 * 包含需求分析的异步任务处理
 */

/**
 * 注册分析相关路由
 * 
 * @param {Object} apiRouter - ApiRouter 实例
 * @param {Object} manager - RequirementsManager 实例
 * @param {Object} analysisTaskManager - AnalysisTaskManager 实例
 */
function registerAnalysisRoutes(apiRouter, manager, analysisTaskManager) {
  /**
   * 提交分析任务（异步）
   * POST /api/requirements/:id/analyze
   */
  apiRouter.post('/api/requirements/:id/analyze', {
    handler: async (params) => {
      // 首先获取要分析的需求
      const requirement = await manager.getRequirementById(params.id);
      
      // 如果需求不存在，抛出错误（会被 ApiRouter 捕获并返回 404）
      if (!requirement) {
        const error = new Error('需求不存在');
        error.statusCode = 404;
        throw error;
      }

      // 提交分析任务（异步执行，不阻塞）
      const taskInfo = await analysisTaskManager.startAnalysis(params.id, requirement);
      
      return taskInfo;
    },
    errorStatus: 500,
    notFoundStatus: 404,
    notFoundMessage: '需求不存在'
  });

  /**
   * 查询分析结果
   * GET /api/requirements/:id/analyze/result
   */
  apiRouter.get('/api/requirements/:id/analyze/result', {
    handler: async (params) => {
      // 获取任务状态和结果
      const taskInfo = await analysisTaskManager.getTaskStatusAndResult(params.id);
      
      // 如果任务不存在，返回 not_found
      if (taskInfo.status === 'not_found') {
        const error = new Error('分析任务不存在');
        error.statusCode = 404;
        throw error;
      }
      
      return taskInfo;
    },
    errorStatus: 500,
    notFoundStatus: 404,
    notFoundMessage: '分析任务不存在'
  });
}

module.exports = { registerAnalysisRoutes };






























