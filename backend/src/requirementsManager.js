const dayjs = require('dayjs');
const crypto = require('crypto');
const StorageFactory = require('./storage/StorageFactory');

class RequirementsManager {
  constructor() {
    this.storage = StorageFactory.create();
    // 初始化存储（确保文件/表存在）
    this.storage.initialize().catch(err => {
      console.error('存储初始化失败:', err);
    });
  }

  // 添加新需求
  async addRequirement(requirement) {
    const data = await this.storage.loadAll();
    
    const newRequirement = {
      id: this.generateId(),
      title: requirement.title,
      description: requirement.description || '',
      category: requirement.category || '功能',
      priority: requirement.priority || '中',
      status: '待评估',
      impact: requirement.impact || {},
      affectedProjects: requirement.affectedProjects || [],
      estimatedEffort: requirement.estimatedEffort || '',
      dependencies: requirement.dependencies || [],
      tags: requirement.tags || [],
      createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      notes: requirement.notes || ''
    };

    data.requirements.push(newRequirement);
    data.metadata.totalCount = data.requirements.length;
    data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');

    await this.storage.saveAll(data);
    return newRequirement;
  }

  // 更新需求
  async updateRequirement(id, updates) {
    const data = await this.storage.loadAll();
    const index = data.requirements.findIndex(req => req.id === id);
    
    if (index === -1) {
      throw new Error(`需求 ID ${id} 不存在`);
    }

    data.requirements[index] = {
      ...data.requirements[index],
      ...updates,
      updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss')
    };

    data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');
    await this.storage.saveAll(data);
    return data.requirements[index];
  }

  // 获取所有需求
  async getAllRequirements() {
    const data = await this.storage.loadAll();
    return data.requirements;
  }

  // 根据ID获取需求
  async getRequirementById(id) {
    const data = await this.storage.loadAll();
    return data.requirements.find(req => req.id === id);
  }

  // 根据状态筛选需求
  async getRequirementsByStatus(status) {
    const data = await this.storage.loadAll();
    return data.requirements.filter(req => req.status === status);
  }

  // 根据优先级筛选需求
  async getRequirementsByPriority(priority) {
    const data = await this.storage.loadAll();
    return data.requirements.filter(req => req.priority === priority);
  }

  // 生成唯一ID：时间戳-UUID
  generateId() {
    // 生成时间戳（毫秒）
    const timestamp = Date.now();
    // 生成UUID（兼容不同Node.js版本）
    let uuid;
    if (crypto.randomUUID) {
      // Node.js 15.6.0+ 使用 randomUUID
      uuid = crypto.randomUUID().replace(/-/g, '').substring(0, 16);
    } else {
      // 降级方案：使用 randomBytes 生成16字节，转为32位十六进制字符串
      uuid = crypto.randomBytes(8).toString('hex');
    }
    // 格式：时间戳-16位UUID
    return `${timestamp}-${uuid}`;
  }

  // 删除需求
  async deleteRequirement(id) {
    const data = await this.storage.loadAll();
    const index = data.requirements.findIndex(req => req.id === id);
    
    if (index === -1) {
      throw new Error(`需求 ID ${id} 不存在`);
    }

    data.requirements.splice(index, 1);
    data.metadata.totalCount = data.requirements.length;
    data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');
    await this.storage.saveAll(data);
    return true;
  }
}

module.exports = RequirementsManager;
