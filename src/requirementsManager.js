const fs = require('fs-extra');
const path = require('path');
const dayjs = require('dayjs');

class RequirementsManager {
  constructor(requirementsDir = './requirements') {
    this.requirementsDir = requirementsDir;
    this.requirementsFile = path.join(requirementsDir, 'requirements.json');
    this.ensureDirectory();
  }

  ensureDirectory() {
    fs.ensureDirSync(this.requirementsDir);
    if (!fs.existsSync(this.requirementsFile)) {
      fs.writeJsonSync(this.requirementsFile, {
        requirements: [],
        metadata: {
          createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
          lastUpdated: dayjs().format('YYYY-MM-DD HH:mm:ss'),
          totalCount: 0
        }
      }, { spaces: 2 });
    }
  }

  // 添加新需求
  async addRequirement(requirement) {
    const data = this.loadRequirements();
    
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

    this.saveRequirements(data);
    return newRequirement;
  }

  // 更新需求
  updateRequirement(id, updates) {
    const data = this.loadRequirements();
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
    this.saveRequirements(data);
    return data.requirements[index];
  }

  // 获取所有需求
  getAllRequirements() {
    const data = this.loadRequirements();
    return data.requirements;
  }

  // 根据ID获取需求
  getRequirementById(id) {
    const data = this.loadRequirements();
    return data.requirements.find(req => req.id === id);
  }

  // 根据状态筛选需求
  getRequirementsByStatus(status) {
    const data = this.loadRequirements();
    return data.requirements.filter(req => req.status === status);
  }

  // 根据优先级筛选需求
  getRequirementsByPriority(priority) {
    const data = this.loadRequirements();
    return data.requirements.filter(req => req.priority === priority);
  }

  // 加载需求数据
  loadRequirements() {
    try {
      return fs.readJsonSync(this.requirementsFile);
    } catch (error) {
      console.error('加载需求数据失败:', error);
      return { requirements: [], metadata: {} };
    }
  }

  // 保存需求数据
  saveRequirements(data) {
    fs.writeJsonSync(this.requirementsFile, data, { spaces: 2 });
  }

  // 生成唯一ID
  generateId() {
    const data = this.loadRequirements();
    const maxId = data.requirements.length > 0
      ? Math.max(...data.requirements.map(req => parseInt(req.id) || 0))
      : 0;
    return String(maxId + 1).padStart(4, '0');
  }

  // 删除需求
  deleteRequirement(id) {
    const data = this.loadRequirements();
    const index = data.requirements.findIndex(req => req.id === id);
    
    if (index === -1) {
      throw new Error(`需求 ID ${id} 不存在`);
    }

    data.requirements.splice(index, 1);
    data.metadata.totalCount = data.requirements.length;
    data.metadata.lastUpdated = dayjs().format('YYYY-MM-DD HH:mm:ss');
    this.saveRequirements(data);
    return true;
  }
}

module.exports = RequirementsManager;

