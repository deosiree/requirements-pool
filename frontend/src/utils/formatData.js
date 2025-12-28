/**
 * 格式化需求数据，确保数组字段正确
 * 统一处理 category、tags、affectedProjects 的数组化逻辑
 * 
 * @param {Object} data - 原始需求数据
 * @param {Object} defaultValues - 默认值对象
 * @returns {Object} 格式化后的数据
 */
export const formatRequirementData = (data, defaultValues = {}) => {
  // 如果 data 为空，直接返回默认值
  if (!data) return defaultValues
  
  // ✅ 优化：明确复制字段，避免循环引用和保留不必要的引用关系
  // 只复制需要的字段，创建新对象，确保可以安全序列化
  // 同时保留其他原始值字段（字符串、数字等），但不保留对象引用
  // 处理descriptionItems：如果存在则使用，否则从description转换（向后兼容）
  const generateId = () => `desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  let descriptionItems = null;
  
  if (data.descriptionItems && Array.isArray(data.descriptionItems) && data.descriptionItems.length > 0) {
    // 新格式：使用descriptionItems
    descriptionItems = data.descriptionItems.map(item => ({
      id: item.id || generateId(),
      title: item.title || `描述项 ${data.descriptionItems.indexOf(item) + 1}`,
      filePath: item.filePath || '',
      content: null // 懒加载，初始不包含内容
    }));
  } else if (data.description) {
    // 向后兼容：从description转换为descriptionItems格式
    descriptionItems = [{
      id: generateId(),
      title: '描述项 1',
      filePath: '',
      content: data.description
    }];
  } else {
    // 空数据：默认创建一个描述项
    descriptionItems = [{
      id: generateId(),
      title: '描述项 1',
      filePath: '',
      content: ''
    }];
  }

  const result = {
    id: data.id,
    title: data.title,
    description: data.description || '',  // 保持向后兼容
    descriptionItems: descriptionItems,  // 新增：描述项数组
    category: Array.isArray(data.category)
      ? [...data.category]  // 创建新数组，避免引用
      : data.category
        ? [data.category]
        : defaultValues.category || ['功能'],
    
    // 处理标签：确保是数组格式
    // 如果 tags 是字符串，尝试按逗号分割（兼容旧数据）
    tags: Array.isArray(data.tags)
      ? [...data.tags]  // 创建新数组，避免引用
      : data.tags
        ? (typeof data.tags === 'string' && data.tags.includes(','))
          ? data.tags.split(',').map(t => t.trim()).filter(Boolean)
          : [data.tags]
        : defaultValues.tags || [],
    
    // 处理影响项目：确保是数组格式
    affectedProjects: Array.isArray(data.affectedProjects)
      ? [...data.affectedProjects]  // 创建新数组，避免引用
      : data.affectedProjects
        ? [data.affectedProjects]
        : defaultValues.affectedProjects || [],
    
    // 复制其他已知字段，如果为空则使用默认值
    priority: data.priority || defaultValues.priority,
    status: data.status || defaultValues.status,
    difficulty: data.difficulty || defaultValues.difficulty,
    notes: data.notes || defaultValues.notes || '',
    impact: data.impact ? { ...data.impact } : {},  // 浅拷贝对象，避免引用
    dependencies: Array.isArray(data.dependencies)
      ? [...data.dependencies]  // 创建新数组，避免引用
      : data.dependencies || [],
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }
  
  // ✅ 保留其他原始值字段（字符串、数字、布尔值），但不保留对象/数组引用
  // 这样可以保留自定义字段，同时避免循环引用
  const knownFields = new Set([
    'id', 'title', 'description', 'descriptionItems', 'category', 'tags', 'affectedProjects',
    'priority', 'status', 'difficulty', 'notes', 'impact', 'dependencies',
    'createdAt', 'updatedAt'
  ])
  
  for (const key in data) {
    if (!knownFields.has(key)) {
      const value = data[key]
      // 只复制原始值（字符串、数字、布尔值、null、undefined），不复制对象/数组
      if (value === null || value === undefined || 
          typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        result[key] = value
      }
      // 忽略对象和数组，避免循环引用
    }
  }
  
  return result
}

// 格式化提交数据，处理 tags/category 等特殊字段
export const formatSubmitData = (values) => {
  // 处理分类（tags 模式可能返回数组，取第一个；如果是空数组，取 undefined）
  const category = Array.isArray(values.category)
    ? values.category[0] 
    : values.category

  // 处理影响项目（已经是数组格式）
  const affectedProjects = Array.isArray(values.affectedProjects)
    ? values.affectedProjects.filter(p => p)
    : values.affectedProjects
      ? [values.affectedProjects]
      : []

  // 处理标签
  let tags = Array.isArray(values.tags)
    ? values.tags
    : values.tags
      ? [values.tags]
      : []

  // 自动将影响项目名称添加为标签（如果还没有的话）
  affectedProjects.forEach(project => {
    if (project && !tags.includes(project)) {
      tags.push(project)
    }
  })

  // 处理descriptionItems：转换为后端格式（只包含元数据，不包含content）
  let descriptionItems = null;
  if (values.descriptionItems && Array.isArray(values.descriptionItems)) {
    descriptionItems = values.descriptionItems.map(item => ({
      id: item.id,
      title: item.title || `描述项 ${values.descriptionItems.indexOf(item) + 1}`,
      filePath: item.filePath || '',
      content: item.content || '' // 提交时包含content，用于创建/更新文件
    }));
  }

  return {
    ...values,
    category,
    tags,
    affectedProjects,
    descriptionItems: descriptionItems, // 新增：描述项数组
  }
}
