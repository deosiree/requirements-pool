# updateOptions 工具函数使用说明

## 概述

`updateOptions` 工具函数用于**增量更新**下拉选项列表，避免重新加载所有数据，大幅提升性能。

## 性能对比

### 优化前（使用 getAll）

```javascript
// ❌ 性能差：需要加载所有数据
const { data } = await requirementsAPI.getAll()  // 2-3 秒
const allCategories = new Set(['功能'])
data.forEach(req => {
  if (req.category) allCategories.add(req.category)
})
setCategoryOptions(Array.from(allCategories).map(c => ({ label: c, value: c })))
```

**问题**：
- 需要等待所有数据加载（2-3 秒）
- 网络请求大
- 用户体验差

### 优化后（使用 updateOptions）

```javascript
// ✅ 性能好：只更新当前数据
const updatedOptions = updateOptionsFromRequirement(payload, {
  categoryOptions,
  tagOptions,
  projectOptions
})
setCategoryOptions(updatedOptions.categoryOptions)
setTagOptions(updatedOptions.tagOptions)
setProjectOptions(updatedOptions.projectOptions)
```

**优势**：
- 无需网络请求
- 响应时间 < 10ms
- 用户体验好

## API 文档

### 1. `updateSingleOption(currentOptions, value, label?)`

更新单个选项（如果不存在则添加）。

**参数**：
- `currentOptions` (Array): 当前选项列表
- `value` (string): 要添加的值
- `label` (string, 可选): 选项标签，默认使用 `value`

**返回**：更新后的选项数组

**示例**：
```javascript
const options = [{ label: '功能', value: '功能' }]
const updated = updateSingleOption(options, '性能')
// 返回: [{ label: '功能', value: '功能' }, { label: '性能', value: '性能' }]
```

### 2. `updateOptionsFromArray(currentOptions, values)`

批量更新选项（从数组中提取值）。

**参数**：
- `currentOptions` (Array): 当前选项列表
- `values` (Array|string): 要添加的值数组或单个值

**返回**：更新后的选项数组

**示例**：
```javascript
const options = [{ label: '标签1', value: '标签1' }]
const updated = updateOptionsFromArray(options, ['标签2', '标签3'])
// 返回: [
//   { label: '标签1', value: '标签1' },
//   { label: '标签2', value: '标签2' },
//   { label: '标签3', value: '标签3' }
// ]
```

### 3. `updateOptionsFromRequirement(requirement, currentOptions)`

从需求数据中增量更新所有选项（**推荐使用**）。

**参数**：
- `requirement` (Object): 需求数据对象
  - `category` (string): 分类
  - `tags` (Array): 标签数组
  - `affectedProjects` (Array): 影响项目数组
- `currentOptions` (Object): 当前所有选项
  - `categoryOptions` (Array): 分类选项
  - `tagOptions` (Array): 标签选项
  - `projectOptions` (Array): 项目选项

**返回**：更新后的选项对象

**示例**：
```javascript
const currentOptions = {
  categoryOptions: [{ label: '功能', value: '功能' }],
  tagOptions: [],
  projectOptions: []
}

const requirement = {
  category: '性能',
  tags: ['优化', '性能'],
  affectedProjects: ['项目A']
}

const updated = updateOptionsFromRequirement(requirement, currentOptions)
// 返回: {
//   categoryOptions: [
//     { label: '功能', value: '功能' },
//     { label: '性能', value: '性能' }
//   ],
//   tagOptions: [
//     { label: '优化', value: '优化' },
//     { label: '性能', value: '性能' }
//   ],
//   projectOptions: [
//     { label: '项目A', value: '项目A' }
//   ]
// }
```

## 使用场景

### 场景 1：保存需求后更新选项

```javascript
const handleSubmit = async (values) => {
  const payload = formatSubmitData(values)
  
  // 保存需求
  await requirementsAPI.create(payload)
  
  // ✅ 使用通用函数增量更新选项
  const updatedOptions = updateOptionsFromRequirement(payload, {
    categoryOptions,
    tagOptions,
    projectOptions
  })
  setCategoryOptions(updatedOptions.categoryOptions)
  setTagOptions(updatedOptions.tagOptions)
  setProjectOptions(updatedOptions.projectOptions)
}
```

### 场景 2：只更新单个选项

```javascript
// 用户输入了新分类
const newCategory = '新分类'

// ✅ 只更新分类选项
setCategoryOptions(
  updateSingleOption(categoryOptions, newCategory)
)
```

### 场景 3：批量更新标签

```javascript
// 从某个需求中提取标签
const tags = ['标签1', '标签2', '标签3']

// ✅ 批量更新标签选项
setTagOptions(
  updateOptionsFromArray(tagOptions, tags)
)
```

## 特性

### ✅ 自动去重

已存在的选项不会重复添加：

```javascript
const options = [{ label: '功能', value: '功能' }]
const updated = updateSingleOption(options, '功能')
// 返回原数组，不重复添加
```

### ✅ 过滤空值

自动过滤空值、null、undefined：

```javascript
const options = []
const updated = updateOptionsFromArray(options, ['标签1', '', null, '标签2'])
// 只添加 '标签1' 和 '标签2'
```

### ✅ 性能优化

- 不进行网络请求
- 不遍历所有数据
- 时间复杂度：O(n)，n 是当前选项数量（通常很小）

## 注意事项

1. **首次加载**：组件初始化时仍需要使用 `getAll()` 加载所有选项
2. **增量更新**：保存后使用 `updateOptionsFromRequirement` 增量更新
3. **数据一致性**：如果其他用户添加了新选项，当前用户不会看到（需要刷新页面）

## 测试

运行测试：

```bash
npm run test:updateOptions
```

测试覆盖：
- ✅ 单个选项更新
- ✅ 批量选项更新
- ✅ 从需求数据更新
- ✅ 去重逻辑
- ✅ 空值处理
- ✅ 边界情况













