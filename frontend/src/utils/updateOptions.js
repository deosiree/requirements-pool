/**
 * 选项更新工具函数
 * 用于增量更新下拉选项列表，避免重新加载所有数据
 */

/**
 * 更新单个选项（如果不存在则添加）
 * 
 * @param {Array} currentOptions - 当前选项列表
 * @param {string} value - 要添加的值
 * @param {string} label - 选项标签（可选，默认使用 value）
 * @returns {Array} 更新后的选项列表
 */
export function updateSingleOption(currentOptions, value, label = null) {
  if (!value) return currentOptions;
  
  // 检查是否已存在
  const exists = currentOptions.some(opt => opt.value === value);
  if (exists) return currentOptions;
  
  // 添加新选项
  return [
    ...currentOptions,
    { label: label || value, value }
  ];
}

/**
 * 批量更新选项（从数组中提取值）
 * 
 * @param {Array} currentOptions - 当前选项列表
 * @param {Array|string} values - 要添加的值数组或单个值
 * @returns {Array} 更新后的选项列表
 */
export function updateOptionsFromArray(currentOptions, values) {
  if (!values) return currentOptions;
  
  // 统一转换为数组
  const valueArray = Array.isArray(values) ? values : [values];
  
  // 过滤出不存在的新值
  const newValues = valueArray.filter(
    value => value && !currentOptions.some(opt => opt.value === value)
  );
  
  if (newValues.length === 0) return currentOptions;
  
  // 添加新选项
  return [
    ...currentOptions,
    ...newValues.map(value => ({ label: value, value }))
  ];
}

/**
 * 从需求数据中增量更新所有选项
 * 用于保存需求后，只更新当前保存的数据中的选项，不重新加载所有数据
 * 
 * @param {Object} requirement - 需求数据对象
 * @param {Object} currentOptions - 当前所有选项
 * @param {Object} currentOptions.categoryOptions - 当前分类选项
 * @param {Object} currentOptions.tagOptions - 当前标签选项
 * @param {Object} currentOptions.projectOptions - 当前项目选项
 * @returns {Object} 更新后的选项对象
 */
export function updateOptionsFromRequirement(requirement, currentOptions) {
  const { categoryOptions, tagOptions, projectOptions } = currentOptions;
  
  return {
    categoryOptions: updateSingleOption(
      categoryOptions,
      requirement.category,
      requirement.category
    ),
    tagOptions: updateOptionsFromArray(
      tagOptions,
      requirement.tags
    ),
    projectOptions: updateOptionsFromArray(
      projectOptions,
      requirement.affectedProjects
    )
  };
}













