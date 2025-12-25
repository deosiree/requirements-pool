/**
 * 筛选相关路由模块
 * 
 * 包含按状态、优先级等条件筛选需求的路由
 */

/**
 * 注册筛选相关路由
 * 
 * @param {Object} apiRouter - ApiRouter 实例
 * @param {Object} manager - RequirementsManager 实例
 */
function registerFiltersRoutes(apiRouter, manager) {
  /**
   * 根据状态筛选需求
   * GET /api/requirements/status/:status
   */
  apiRouter.get('/api/requirements/status/:status', {
    handler: async (params) => await manager.getRequirementsByStatus(params.status),
    includeCount: true,
    errorStatus: 500
  });

  /**
   * 根据优先级筛选需求
   * GET /api/requirements/priority/:priority
   */
  apiRouter.get('/api/requirements/priority/:priority', {
    handler: async (params) => await manager.getRequirementsByPriority(params.priority),
    includeCount: true,
    errorStatus: 500
  });
}

module.exports = { registerFiltersRoutes };

