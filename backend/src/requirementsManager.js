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
    const newRequirement = {
      id: this.generateId(),
      title: requirement.title,
      description: requirement.description || '',
      category: requirement.category || '功能',
      priority: requirement.priority || '中',
      status: '待评估',
      impact: requirement.impact || {},
      affectedProjects: requirement.affectedProjects || [],
      difficulty: requirement.difficulty || '中',
      dependencies: requirement.dependencies || [],
      tags: requirement.tags || [],
      createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      notes: requirement.notes || ''
    };

    // 检测存储类型：如果支持 insert 方法，使用单条操作
    if (this.storage.insert) {
      // 数据库存储：使用单条插入
      return await this.storage.insert(newRequirement);
    } else {
      // 文件存储：使用全量操作
      const data = await this.storage.loadAll();
      data.requirements.push(newRequirement);
      data.metadata.totalCount = data.requirements.length;
      data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');
      await this.storage.saveAll(data);
      return newRequirement;
    }
  }

  // 更新需求
  async updateRequirement(id, updates) {
    // 检测存储类型：如果支持 update 方法，使用单条操作
    if (this.storage.update) {
      // 数据库存储：使用单条更新
      updates.updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss');
      return await this.storage.update(id, updates);
    } else {
      // 文件存储：使用全量操作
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
  }

  // 获取所有需求
  async getAllRequirements() {
    // 检测存储类型：如果支持 insert 方法，说明是数据库存储
    if (this.storage.insert) {
      // 数据库存储：不读取 description，提升列表查询性能
      const data = await this.storage.loadAll(false);
      return data.requirements;
    } else {
      // 文件存储：保持原有逻辑
      const data = await this.storage.loadAll();
      return data.requirements;
    }
  }

  // 根据ID获取需求
  async getRequirementById(id) {
    // 如果存储适配器支持直接查询，使用优化查询
    if (this.storage.queryById) {
      return await this.storage.queryById(id);
    }
    // 否则使用通用方法
    const data = await this.storage.loadAll();
    const requirement = data.requirements.find(req => req.id === id);
    
    // 如果是数据库存储，description 已经在 loadAll 中从文件读取
    // 如果是文件存储，description 已经在数据中
    return requirement;
  }

  // 根据状态筛选需求
  async getRequirementsByStatus(status) {
    // 如果存储适配器支持直接查询，使用优化查询
    if (this.storage.queryByStatus) {
      return await this.storage.queryByStatus(status);
    }
    // 否则使用通用方法
    const data = await this.storage.loadAll();
    return data.requirements.filter(req => req.status === status);
  }

  // 根据优先级筛选需求
  async getRequirementsByPriority(priority) {
    // 如果存储适配器支持直接查询，使用优化查询
    if (this.storage.queryByPriority) {
      return await this.storage.queryByPriority(priority);
    }
    // 否则使用通用方法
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
    // 检测存储类型：如果支持 delete 方法，使用单条操作
    if (this.storage.delete) {
      // 数据库存储：使用单条删除
      return await this.storage.delete(id);
    } else {
      // 文件存储：使用全量操作
      const data = await this.storage.loadAll();
      const index = data.requirements.findIndex(req => req.id === id);
      
      if (index === -1) {
        throw new Error(`需求 ID ${id} 不存在`);
      }

      data.requirements.splice(index, 1);
      data.metadata.totalCount = data.requirements.length;
      data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');
      await this.storage.saveAll(data);
      
      // 删除对应的 Markdown 文件
      if (this.storage.deleteDescription) {
        await this.storage.deleteDescription(id);
      }
      
      return true;
    }
  }
}

module.exports = RequirementsManager;
