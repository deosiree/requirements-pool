/**
 * Web API 服务器示例
 * 将 CLI 工具转换为 Web API，可以部署到服务器并通过域名访问
 * 
 * 使用方法:
 * 1. 安装依赖: npm install express cors
 * 2. 启动服务器: node server.js
 * 3. 访问: http://localhost:3000/api/requirements
 */

const express = require('express');
const cors = require('cors');
const RequirementsManager = require('./src/requirementsManager');
const RequirementsAnalyzer = require('./src/analyzer');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors()); // 允许跨域请求
app.use(express.json()); // 解析 JSON 请求体

// 初始化管理器
const manager = new RequirementsManager();
const analyzer = new RequirementsAnalyzer(manager);

// API 路由

// 获取所有需求
app.get('/api/requirements', (req, res) => {
  try {
    const requirements = manager.getAllRequirements();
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

// 根据ID获取需求
app.get('/api/requirements/:id', (req, res) => {
  try {
    const requirement = manager.getRequirementById(req.params.id);
    if (!requirement) {
      return res.status(404).json({
        success: false,
        error: '需求不存在'
      });
    }
    res.json({
      success: true,
      data: requirement
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 添加新需求
app.post('/api/requirements', async (req, res) => {
  try {
    const requirement = await manager.addRequirement(req.body);
    res.status(201).json({
      success: true,
      data: requirement,
      message: '需求添加成功'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// 更新需求
app.put('/api/requirements/:id', (req, res) => {
  try {
    const requirement = manager.updateRequirement(req.params.id, req.body);
    res.json({
      success: true,
      data: requirement,
      message: '需求更新成功'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// 删除需求
app.delete('/api/requirements/:id', (req, res) => {
  try {
    manager.deleteRequirement(req.params.id);
    res.json({
      success: true,
      message: '需求删除成功'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// 分析需求
app.get('/api/requirements/:id/analyze', (req, res) => {
  try {
    const requirement = manager.getRequirementById(req.params.id);
    if (!requirement) {
      return res.status(404).json({
        success: false,
        error: '需求不存在'
      });
    }

    const impact = analyzer.analyzeImpact(requirement);
    const priorityEval = analyzer.evaluatePriority(requirement);
    const archSuggestions = analyzer.generateArchitectureSuggestions(requirement);
    const dependencies = analyzer.analyzeDependencies(requirement);

    res.json({
      success: true,
      data: {
        requirement,
        analysis: {
          impact,
          priorityEval,
          archSuggestions,
          dependencies
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 根据状态筛选需求
app.get('/api/requirements/status/:status', (req, res) => {
  try {
    const requirements = manager.getRequirementsByStatus(req.params.status);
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

// 根据优先级筛选需求
app.get('/api/requirements/priority/:priority', (req, res) => {
  try {
    const requirements = manager.getRequirementsByPriority(req.params.priority);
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

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString()
  });
});

// 根路径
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
      'GET /api/requirements/:id/analyze': '分析需求',
      'GET /api/requirements/status/:status': '按状态筛选',
      'GET /api/requirements/priority/:priority': '按优先级筛选',
      'GET /health': '健康检查'
    }
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  console.log(`📖 API 文档: http://localhost:${PORT}`);
  console.log(`💚 健康检查: http://localhost:${PORT}/health`);
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    success: false,
    error: '服务器内部错误',
    message: err.message
  });
});

module.exports = app;

