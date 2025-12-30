/**
 * 通用 API 路由处理类
 * 
 * 这个类封装了 CRUD 操作的通用逻辑，包括：
 * - 统一的错误处理
 * - 统一的响应格式
 * - 参数提取（params, body, query）
 * - 可配置的 HTTP 状态码和响应消息
 * 
 * 使用方式：
 * const apiRouter = new ApiRouter(manager);
 * apiRouter.get('/api/requirements', {
 *   handler: async () => await manager.getAllRequirements(),
 *   includeCount: true
 * });
 * apiRouter.registerRoutes(app);
 */

class ApiRouter {
  /**
   * 构造函数
   * @param {Object} manager - 业务逻辑管理器实例（如 RequirementsManager）
   */
  constructor(manager) {
    this.manager = manager;
    // 存储所有注册的路由配置
    this.routes = {
      get: [],
      post: [],
      put: [],
      delete: []
    };
  }

  /**
   * 注册 GET 路由
   * @param {String} path - 路由路径（如 '/api/requirements' 或 '/api/requirements/:id'）
   * @param {Object} config - 路由配置对象
   */
  get(path, config) {
    this.routes.get.push({ path, ...config });
  }

  /**
   * 注册 POST 路由
   * @param {String} path - 路由路径
   * @param {Object} config - 路由配置对象
   */
  post(path, config) {
    this.routes.post.push({ path, ...config });
  }

  /**
   * 注册 PUT 路由
   * @param {String} path - 路由路径
   * @param {Object} config - 路由配置对象
   */
  put(path, config) {
    this.routes.put.push({ path, ...config });
  }

  /**
   * 注册 DELETE 路由
   * @param {String} path - 路由路径
   * @param {Object} config - 路由配置对象
   */
  delete(path, config) {
    this.routes.delete.push({ path, ...config });
  }

  /**
   * 创建通用的路由处理函数
   * @param {Object} routeConfig - 路由配置对象
   * @returns {Function} Express 路由处理函数
   */
  createHandler(routeConfig) {
    return async (req, res) => {
      try {
        // 从请求中提取参数
        const params = req.params || {};
        const body = req.body || {};
        const query = req.query || {};

        // 调试日志（仅在开发环境）
        if (process.env.NODE_ENV !== 'production' && req.method === 'DELETE' && req.path.includes('/batch')) {
          console.log('批量删除请求调试:', {
            method: req.method,
            path: req.path,
            body: body,
            bodyType: typeof body,
            bodyKeys: body ? Object.keys(body) : [],
            query: query,
            contentType: req.headers['content-type'],
            rawBody: req.body
          });
        }

        // 调用业务逻辑处理函数
        const result = await routeConfig.handler(params, body, query);

        // 检查资源是否存在（用于 GET /:id 等场景）
        if (routeConfig.checkNotFound && !result) {
          return res.status(routeConfig.notFoundStatus || 404).json({
            success: false,
            error: routeConfig.notFoundMessage || '资源不存在'
          });
        }

        // 应用响应数据转换函数（如果提供）
        const transformedData = routeConfig.responseTransform
          ? routeConfig.responseTransform(result)
          : result;

        // 构建响应对象
        const response = {
          success: true
        };

        // 只有当 transformedData 不是 undefined 时才添加 data 字段
        // 这样删除操作可以不返回 data 字段
        if (transformedData !== undefined) {
          response.data = transformedData;
        }

        // 如果配置了成功消息，添加到响应中
        if (routeConfig.successMessage) {
          response.message = routeConfig.successMessage;
        }

        // 如果配置了包含 count，且数据是数组，添加 count 字段
        if (routeConfig.includeCount && Array.isArray(transformedData)) {
          response.count = transformedData.length;
        }

        // 发送响应
        res.status(routeConfig.successStatus || 200).json(response);
      } catch (error) {
        // 统一错误处理
        // 如果错误对象有 statusCode 属性，使用它（用于自定义状态码，如 404）
        const statusCode = error.statusCode || routeConfig.errorStatus || 500;
        res.status(statusCode).json({
          success: false,
          error: error.message
        });
      }
    };
  }

  /**
   * 将所有注册的路由注册到 Express app
   * @param {Object} app - Express 应用实例
   */
  registerRoutes(app) {
    // 注册 GET 路由
    this.routes.get.forEach(route => {
      app.get(route.path, this.createHandler(route));
    });

    // 注册 POST 路由
    this.routes.post.forEach(route => {
      app.post(route.path, this.createHandler(route));
    });

    // 注册 PUT 路由
    this.routes.put.forEach(route => {
      app.put(route.path, this.createHandler(route));
    });

    // 注册 DELETE 路由
    this.routes.delete.forEach(route => {
      app.delete(route.path, this.createHandler(route));
    });
  }
}

module.exports = ApiRouter;

