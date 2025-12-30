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
   * 批量根据ID获取需求
   * POST /api/requirements/batch-query
   */
  apiRouter.post('/api/requirements/batch-query', {
    handler: async (params, body) => {
      const { ids } = body;
      
      // 参数验证
      if (!ids || !Array.isArray(ids)) {
        throw new Error('请求体必须包含 ids 数组字段');
      }

      // 如果存储适配器支持批量查询，使用批量查询
      if (manager.storage.queryByIds) {
        return await manager.storage.queryByIds(ids);
      } else {
        // 否则循环查询（向后兼容）
        const results = [];
        for (const id of ids) {
          try {
            const requirement = await manager.getRequirementById(id);
            if (requirement) {
              results.push(requirement);
            }
          } catch (error) {
            // 忽略不存在的ID
          }
        }
        return results;
      }
    },
    errorStatus: 400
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

  /**
   * 批量删除需求（POST方式，兼容性更好）
   * POST /api/requirements/batch-delete
   */
  apiRouter.post('/api/requirements/batch-delete', {
    handler: async (params, body) => {
      const { ids } = body;
      
      // 参数验证
      if (!ids || !Array.isArray(ids)) {
        throw new Error('请求体必须包含 ids 数组字段');
      }

      const result = await manager.deleteRequirements(ids);
      
      // 返回删除结果
      return {
        deletedCount: result.deletedCount,
        failedIds: result.failedIds,
        totalRequested: result.totalRequested
      };
    },
    successMessage: '批量删除成功',
    errorStatus: 400
  });

  /**
   * 获取描述项元数据（不读取内容，用于同步元数据更新）
   * GET /api/requirements/:id/descriptions/:descId/metadata
   */
  apiRouter.get('/api/requirements/:id/descriptions/:descId/metadata', {
    handler: async (params) => await manager.getDescriptionMetadata(params.id, params.descId),
    checkNotFound: true,
    notFoundStatus: 404,
    notFoundMessage: '描述项不存在',
    errorStatus: 500
  });

  /**
   * 获取描述项内容（懒加载）
   * GET /api/requirements/:id/descriptions/:descId
   */
  apiRouter.get('/api/requirements/:id/descriptions/:descId', {
    handler: async (params) => await manager.getDescriptionContent(params.id, params.descId),
    checkNotFound: true,
    notFoundStatus: 404,
    notFoundMessage: '描述项不存在',
    errorStatus: 500
  });

  /**
   * 更新描述项元数据（不更新文件内容）
   * PUT /api/requirements/:id/descriptions/:descId/metadata
   */
  apiRouter.put('/api/requirements/:id/descriptions/:descId/metadata', {
    handler: async (params, body) => {
      const { title } = body;
      return await manager.updateDescriptionMetadata(params.id, params.descId, title);
    },
    successMessage: '描述项元数据更新成功',
    errorStatus: 400
  });

  /**
   * 更新描述项内容
   * PUT /api/requirements/:id/descriptions/:descId
   */
  apiRouter.put('/api/requirements/:id/descriptions/:descId', {
    handler: async (params, body) => {
      const { content } = body;
      return await manager.updateDescriptionContent(params.id, params.descId, content);
    },
    successMessage: '描述项更新成功',
    errorStatus: 400
  });

  /**
   * 新增描述项
   * POST /api/requirements/:id/descriptions
   */
  apiRouter.post('/api/requirements/:id/descriptions', {
    handler: async (params, body) => {
      const { title, content } = body;
      return await manager.createDescriptionItem(params.id, title, content);
    },
    successStatus: 201,
    successMessage: '描述项添加成功',
    errorStatus: 400
  });

  /**
   * 删除描述项
   * DELETE /api/requirements/:id/descriptions/:descId
   */
  apiRouter.delete('/api/requirements/:id/descriptions/:descId', {
    handler: async (params) => {
      await manager.deleteDescriptionItem(params.id, params.descId);
      return null; // 删除操作不返回数据
    },
    responseTransform: () => undefined, // 删除操作不返回 data 字段
    successMessage: '描述项删除成功',
    errorStatus: 400
  });
}

module.exports = { registerRequirementsRoutes };

