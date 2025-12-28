/**
 * 分析任务管理器
 * 
 * 管理分析任务的创建、执行和结果存储
 * 使用内存+文件混合方案：
 * - 内存：快速访问任务状态
 * - 文件：持久化分析结果
 */

const fs = require('fs-extra');
const path = require('path');
const { performRequirementAnalysis } = require('./analysisService');

class AnalysisTaskManager {
  constructor(analyzer) {
    this.analyzer = analyzer;
    // 内存中存储任务状态（快速访问）
    this.tasks = new Map();
    // 分析结果存储目录
    this.resultsDir = path.join(__dirname, '../requirements/analysis_results');
    // 确保目录存在
    fs.ensureDirSync(this.resultsDir);
  }

  /**
   * 创建并启动分析任务
   * 
   * @param {String} requirementId - 需求 ID
   * @param {Object} requirement - 需求对象
   * @returns {Object} 任务信息 { taskId, status }
   */
  async startAnalysis(requirementId, requirement) {
    // 如果任务已存在且正在处理中，返回现有任务
    const existingTask = this.tasks.get(requirementId);
    if (existingTask && (existingTask.status === 'pending' || existingTask.status === 'processing')) {
      return {
        taskId: requirementId,
        status: existingTask.status
      };
    }

    // 创建新任务
    const task = {
      requirementId,
      status: 'pending',
      createdAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
      error: null
    };

    // 存储任务状态
    this.tasks.set(requirementId, task);

    // 异步执行分析（不阻塞）
    this.executeAnalysis(requirementId, requirement).catch(error => {
      console.error(`分析任务 ${requirementId} 执行失败:`, error);
      const failedTask = this.tasks.get(requirementId);
      if (failedTask) {
        failedTask.status = 'failed';
        failedTask.error = error.message;
        failedTask.completedAt = new Date().toISOString();
      }
    });

    return {
      taskId: requirementId,
      status: 'pending'
    };
  }

  /**
   * 执行分析（内部方法，后台执行）
   * 
   * @param {String} requirementId - 需求 ID
   * @param {Object} requirement - 需求对象
   */
  async executeAnalysis(requirementId, requirement) {
    const task = this.tasks.get(requirementId);
    if (!task) {
      throw new Error(`任务 ${requirementId} 不存在`);
    }

    try {
      // 更新任务状态为处理中
      task.status = 'processing';
      task.startedAt = new Date().toISOString();

      // 执行分析
      const result = await performRequirementAnalysis(requirement, this.analyzer);

      // 保存结果到文件
      const resultPath = path.join(this.resultsDir, `${requirementId}.json`);
      await fs.writeJson(resultPath, result, { spaces: 2 });

      // 更新任务状态为已完成
      task.status = 'completed';
      task.completedAt = new Date().toISOString();
    } catch (error) {
      // 更新任务状态为失败
      task.status = 'failed';
      task.error = error.message;
      task.completedAt = new Date().toISOString();
      throw error;
    }
  }

  /**
   * 获取任务状态
   * 
   * @param {String} requirementId - 需求 ID
   * @returns {Object|null} 任务状态 { status, createdAt, startedAt, completedAt, error }
   */
  getTaskStatus(requirementId) {
    const task = this.tasks.get(requirementId);
    if (!task) {
      return null;
    }

    return {
      status: task.status,
      createdAt: task.createdAt,
      startedAt: task.startedAt,
      completedAt: task.completedAt,
      error: task.error
    };
  }

  /**
   * 获取分析结果
   * 
   * @param {String} requirementId - 需求 ID
   * @returns {Object|null} 分析结果
   */
  async getAnalysisResult(requirementId) {
    const task = this.tasks.get(requirementId);
    
    // 如果任务不存在，尝试从文件加载（可能是服务器重启后）
    if (!task) {
      const resultPath = path.join(this.resultsDir, `${requirementId}.json`);
      if (await fs.pathExists(resultPath)) {
        return await fs.readJson(resultPath);
      }
      return null;
    }

    // 如果任务未完成，返回 null
    if (task.status !== 'completed') {
      return null;
    }

    // 从文件读取结果
    const resultPath = path.join(this.resultsDir, `${requirementId}.json`);
    if (await fs.pathExists(resultPath)) {
      return await fs.readJson(resultPath);
    }

    return null;
  }

  /**
   * 获取任务状态和结果（组合方法）
   * 
   * @param {String} requirementId - 需求 ID
   * @returns {Object} { status, result }
   */
  async getTaskStatusAndResult(requirementId) {
    const status = this.getTaskStatus(requirementId);
    const result = status && status.status === 'completed' 
      ? await this.getAnalysisResult(requirementId)
      : null;

    return {
      status: status ? status.status : 'not_found',
      result,
      error: status ? status.error : null
    };
  }
}

module.exports = AnalysisTaskManager;






























