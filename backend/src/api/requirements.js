/**
 * 需求 CRUD 路由模块
 * 
 * 包含需求的增删改查操作
 */

/**
 * 注册需求 CRUD 路由
 * 
 * @param {Object} apiRouter - ApiRouter 实例
 * @param {Object} manager - RequirementsManager 实例
 */
function registerRequirementsRoutes(apiRouter, manager) {
  /**
   * 获取所有需求
   * GET /api/requirements
   */
  apiRouter.get('/api/requirements', {
    handler: async () => await manager.getAllRequirements(),
    includeCount: true,
    errorStatus: 500
  });

  /**
   * 根据 ID 获取单个需求
   * GET /api/requirements/:id
   */
  apiRouter.get('/api/requirements/:id', {
    handler: async (params) => await manager.getRequirementById(params.id),
    checkNotFound: true,
    notFoundStatus: 404,
    notFoundMessage: '需求不存在',
    errorStatus: 500
  });

  /**
   * 添加新需求
   * POST /api/requirements
   */
  apiRouter.post('/api/requirements', {
    handler: async (params, body) => await manager.addRequirement(body),
    successStatus: 201,
    successMessage: '需求添加成功',
    errorStatus: 400
  });

  /**
   * 更新需求
   * PUT /api/requirements/:id
   */
  apiRouter.put('/api/requirements/:id', {
    handler: async (params, body) => await manager.updateRequirement(params.id, body),
    successMessage: '需求更新成功',
    errorStatus: 400
  });

  /**
   * 删除需求
   * DELETE /api/requirements/:id
   */
  apiRouter.delete('/api/requirements/:id', {
    handler: async (params) => {
      await manager.deleteRequirement(params.id);
      return null; // 删除操作不返回数据
    },
    responseTransform: () => undefined, // 删除操作不返回 data 字段
    successMessage: '需求删除成功',
    errorStatus: 400
  });
}

module.exports = { registerRequirementsRoutes };

