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
      descriptionItems: requirement.descriptionItems || null,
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

  // 批量删除需求
  async deleteRequirements(ids) {
    // 参数验证
    if (!Array.isArray(ids)) {
      throw new Error('ids 必须是一个数组');
    }

    // 空数组直接返回
    if (ids.length === 0) {
      return { deletedCount: 0, failedIds: [], totalRequested: 0 };
    }

    // 去重
    const uniqueIds = [...new Set(ids)];
    const failedIds = [];
    let deletedCount = 0;

    // 检测存储类型：如果支持 deleteBatch 方法，使用批量删除
    if (this.storage.deleteBatch) {
      // 数据库存储：使用批量删除方法（性能优化）
      const result = await this.storage.deleteBatch(uniqueIds);
      return result;
    } else if (this.storage.delete) {
      // 如果存储适配器不支持批量删除，但支持单条删除，循环调用（向后兼容）
      for (const id of uniqueIds) {
        try {
          await this.deleteRequirement(id);
          deletedCount++;
        } catch (error) {
          failedIds.push(id);
          console.warn(`删除需求失败 (${id}):`, error.message);
        }
      }
    } else {
      // 文件存储：一次性加载、过滤、保存，避免多次文件操作
      const data = await this.storage.loadAll();
      const idsSet = new Set(uniqueIds);
      const requirementsToDelete = [];
      
      // 过滤出需要删除的需求
      const filteredRequirements = data.requirements.filter(req => {
        if (idsSet.has(req.id)) {
          requirementsToDelete.push(req);
          return false; // 从数组中移除
        }
        return true; // 保留
      });

      deletedCount = requirementsToDelete.length;
      
      // 更新 requirements 数组
      data.requirements = filteredRequirements;
      
      // 更新元数据
      data.metadata.totalCount = data.requirements.length;
      data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');
      
      // 保存更新后的数据
      await this.storage.saveAll(data);
      
      // 删除对应的 Markdown 文件
      if (this.storage.deleteDescription) {
        for (const requirement of requirementsToDelete) {
          try {
            await this.storage.deleteDescription(requirement.id);
          } catch (error) {
            console.warn(`删除 Markdown 文件失败 (${requirement.id}):`, error.message);
          }
        }
      }

      // 检查是否有未找到的ID
      const foundIds = new Set(requirementsToDelete.map(req => req.id));
      for (const id of uniqueIds) {
        if (!foundIds.has(id)) {
          failedIds.push(id);
        }
      }
    }

    return {
      deletedCount,
      failedIds,
      totalRequested: uniqueIds.length
    };
  }

  // 生成描述项ID
  generateDescriptionId() {
    return `desc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  }

  // 获取描述项元数据（不读取内容，用于同步元数据更新）
  async getDescriptionMetadata(requirementId, descriptionId) {
    // 验证需求是否存在
    const requirement = await this.getRequirementById(requirementId);
    if (!requirement) {
      throw new Error(`需求 ID ${requirementId} 不存在`);
    }
    
    // 验证描述项是否存在
    if (!requirement.descriptionItems || !Array.isArray(requirement.descriptionItems)) {
      throw new Error(`需求 ${requirementId} 没有描述项`);
    }
    
    const descriptionItem = requirement.descriptionItems.find(item => item.id === descriptionId);
    if (!descriptionItem) {
      throw new Error(`描述项 ID ${descriptionId} 不存在`);
    }
    
    // 只返回元数据，不读取文件内容
    return {
      id: descriptionId,
      title: descriptionItem.title,
      filePath: descriptionItem.filePath
    };
  }

  // 获取描述项内容（懒加载）
  async getDescriptionContent(requirementId, descriptionId) {
    if (!this.storage.markdownManager) {
      throw new Error('存储适配器不支持描述项操作');
    }
    
    // 复用getDescriptionMetadata获取元数据
    const metadata = await this.getDescriptionMetadata(requirementId, descriptionId);
    
    // 读取描述项内容
    const content = await this.storage.markdownManager.readDescriptionItem(requirementId, descriptionId);
    
    return {
      ...metadata,
      content: content
    };
  }

  // 更新描述项元数据（不更新文件内容，用于标题编辑等场景）
  async updateDescriptionMetadata(requirementId, descriptionId, title) {
    // 验证需求是否存在
    const requirement = await this.getRequirementById(requirementId);
    if (!requirement) {
      throw new Error(`需求 ID ${requirementId} 不存在`);
    }
    
    // 验证描述项是否存在
    if (!requirement.descriptionItems || !Array.isArray(requirement.descriptionItems)) {
      throw new Error(`需求 ${requirementId} 没有描述项`);
    }
    
    const descriptionItem = requirement.descriptionItems.find(item => item.id === descriptionId);
    if (!descriptionItem) {
      throw new Error(`描述项 ID ${descriptionId} 不存在`);
    }
    
    // 更新需求的descriptionItems数组中的元数据
    const descriptionItems = requirement.descriptionItems.map(item => {
      if (item.id === descriptionId) {
        return {
          ...item,
          title: title || item.title
        };
      }
      return item;
    });
    
    // 更新需求
    await this.updateRequirement(requirementId, {
      descriptionItems: descriptionItems
    });
    
    // 返回更新后的元数据
    const updatedItem = descriptionItems.find(item => item.id === descriptionId);
    return {
      id: descriptionId,
      title: updatedItem.title,
      filePath: updatedItem.filePath
    };
  }

  // 更新描述项内容
  async updateDescriptionContent(requirementId, descriptionId, content) {
    if (!this.storage.markdownManager) {
      throw new Error('存储适配器不支持描述项操作');
    }
    
    // 复用updateDescriptionMetadata的验证逻辑：先获取元数据（这会验证需求ID和描述项ID是否存在）
    const metadata = await this.getDescriptionMetadata(requirementId, descriptionId);
    
    // 更新描述项内容
    await this.storage.markdownManager.writeDescriptionItem(requirementId, descriptionId, content || '');
    
    return {
      ...metadata,
      content: content || ''
    };
  }

  // 新增描述项
  async createDescriptionItem(requirementId, title, content) {
    if (!this.storage.markdownManager) {
      throw new Error('存储适配器不支持描述项操作');
    }
    
    // 验证需求是否存在
    const requirement = await this.getRequirementById(requirementId);
    if (!requirement) {
      throw new Error(`需求 ID ${requirementId} 不存在`);
    }
    
    // 生成新的描述项ID
    const descriptionId = this.generateDescriptionId();
    const filePath = this.storage.markdownManager.getDescriptionItemPath(requirementId, descriptionId);
    
    // 创建描述项文件
    await this.storage.markdownManager.writeDescriptionItem(requirementId, descriptionId, content || '');
    
    // 更新需求的descriptionItems
    const descriptionItems = requirement.descriptionItems || [];
    const newItem = {
      id: descriptionId,
      title: title || `描述项 ${descriptionItems.length + 1}`,
      filePath: filePath
    };
    descriptionItems.push(newItem);
    
    // 更新需求
    await this.updateRequirement(requirementId, {
      descriptionItems: descriptionItems
    });
    
    return {
      id: descriptionId,
      title: newItem.title,
      filePath: filePath,
      content: content || ''
    };
  }

  // 删除描述项
  async deleteDescriptionItem(requirementId, descriptionId) {
    if (!this.storage.markdownManager) {
      throw new Error('存储适配器不支持描述项操作');
    }
    
    // 验证需求是否存在
    const requirement = await this.getRequirementById(requirementId);
    if (!requirement) {
      throw new Error(`需求 ID ${requirementId} 不存在`);
    }
    
    // 验证描述项是否存在
    if (!requirement.descriptionItems || !Array.isArray(requirement.descriptionItems)) {
      throw new Error(`需求 ${requirementId} 没有描述项`);
    }
    
    // 至少保留一个描述项
    if (requirement.descriptionItems.length <= 1) {
      throw new Error('至少需要保留一个描述项');
    }
    
    const descriptionItem = requirement.descriptionItems.find(item => item.id === descriptionId);
    if (!descriptionItem) {
      throw new Error(`描述项 ID ${descriptionId} 不存在`);
    }
    
    // 删除描述项文件
    await this.storage.markdownManager.deleteDescriptionItem(requirementId, descriptionId);
    
    // 更新需求的descriptionItems
    const descriptionItems = requirement.descriptionItems.filter(item => item.id !== descriptionId);
    
    // 更新需求
    await this.updateRequirement(requirementId, {
      descriptionItems: descriptionItems
    });
    
    return true;
  }
}

module.exports = RequirementsManager;
