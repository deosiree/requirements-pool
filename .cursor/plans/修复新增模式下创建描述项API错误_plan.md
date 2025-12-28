---
name: 修复新增模式下创建描述项API错误
overview: 修复在新增需求模式下创建描述项时出现的400错误，实现在新增模式下本地创建描述项，提交时一起保存
todos: []
---

# 修复新增模式下创建描述项API错误

## 问题分析

### 错误信息

```
POST http://localhost:5173/api/requirements/1766871734271-958ff930be0a46ea/descriptions 400 (Bad Request)
API Error: AxiosError {message: 'Request failed with status code 400', name: 'AxiosError', code: 'ERR_BAD_REQUEST', ...}
```

### 错误原因

1. **新增模式下的ID问题**：
   - 在新增模式下（`isAddMode = true`），URL参数`id === 'add'`，这不是一个真实的需求ID
   - 需求还没有保存到后端，因此没有真实的需求ID

2. **当前代码逻辑**：
   - `handleCreateDescriptionItem`函数在第296行有检查：`if (!id || isAddMode) return`
   - 理论上应该阻止在新增模式下调用API
   - 但可能存在以下情况导致检查失效：
     - 检查逻辑有漏洞，或者`id`在某些情况下不是`'add'`而是其他无效值
     - 或者在某些边界情况下检查没有生效

3. **根本原因**：
   - 在新增模式下，需求还没有保存到后端，因此没有真实的需求ID
   - 此时不应该调用后端API创建描述项
   - 应该：
     - 在本地状态中创建描述项（使用临时ID）
     - 等需求提交时，将描述项一起提交到后端

## 修复方案

### 文件位置

**文件**: [`frontend/src/pages/RequirementDetailPage.jsx`](frontend/src/pages/RequirementDetailPage.jsx)

**修改位置**：第295-345行的`handleCreateDescriptionItem`函数

### 当前代码

```javascript
const handleCreateDescriptionItem = useCallback(async () => {
  if (!id || isAddMode) return  // 这里应该阻止新增模式下的API调用
  
  // 检查是否有编辑中的描述项
  if (editingDescriptionItems.size > 0) {
    // ... 显示冲突提示 ...
    return
  }
  
  try {
    const response = await requirementsAPI.createDescriptionItem(id, '新描述项', '')
    // ... 处理响应 ...
  } catch (error) {
    message.error('创建描述项失败：' + (error.message || '未知错误'))
  }
}, [id, isAddMode, editData, editingDescriptionItems, descriptionItems])
```

### 修复后的代码

```javascript
const handleCreateDescriptionItem = useCallback(async () => {
  // 增强检查：确保不是新增模式，且id是有效的需求ID
  if (isAddMode || !id || id === 'add') {
    // 新增模式：在本地状态中创建描述项
    if (isAddMode) {
      // 检查是否有编辑中的描述项
      if (editingDescriptionItems.size > 0) {
        const editingNames = Array.from(editingDescriptionItems)
          .map(descId => {
            const item = descriptionItems.find(i => i.id === descId)
            return item?.title || '未知描述项'
          })
          .filter(Boolean)
        
        Modal.confirm({
          title: '有描述项正在编辑中',
          content: `请先保存以下描述项的编辑：${editingNames.join('、')}`,
          okText: '确定',
          onOk: () => {} // 不执行任何操作，只是关闭对话框
        })
        return
      }
      
      // 生成临时ID
      const generateTempId = () => `temp_desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const newItem = {
        id: generateTempId(),
        title: '新描述项',
        filePath: '', // 新增模式下没有filePath
        content: '' // 内容为空，用户编辑后保存
      }
      
      // 更新本地状态
      setDescriptionItems(prev => [...prev, newItem])
      setExpandedKeys(prev => new Set(prev).add(newItem.id))
      setNewItemEditing(newItem.id)
      
      // 更新editData（如果存在）
      if (editData) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: [...(prev.descriptionItems || []), newItem]
        }))
      }
      
      message.success('描述项已添加（将在提交需求时保存）')
      return
    }
    // 其他无效情况直接返回
    return
  }
  
  // 编辑模式：检查是否有编辑中的描述项
  if (editingDescriptionItems.size > 0) {
    const editingNames = Array.from(editingDescriptionItems)
      .map(descId => {
        const item = descriptionItems.find(i => i.id === descId)
        return item?.title || '未知描述项'
      })
      .filter(Boolean)
    
    Modal.confirm({
      title: '有描述项正在编辑中',
      content: `请先保存以下描述项的编辑：${editingNames.join('、')}`,
      okText: '确定',
      onOk: () => {} // 不执行任何操作，只是关闭对话框
    })
    return
  }
  
  // 编辑模式：调用API创建描述项
  try {
    const response = await requirementsAPI.createDescriptionItem(id, '新描述项', '')
    const newItem = response.data || response
    
    if (!newItem || !newItem.id) {
      console.error('创建描述项返回数据:', response)
      throw new Error('创建描述项失败：返回数据格式不正确')
    }
    
    setDescriptionItems(prev => [...prev, newItem])
    setExpandedKeys(prev => new Set(prev).add(newItem.id))
    setNewItemEditing(newItem.id)
    
    if (editData && editData.descriptionItems) {
      setEditData(prev => ({
        ...prev,
        descriptionItems: [...prev.descriptionItems, newItem]
      }))
    }
    message.success('描述项创建成功')
  } catch (error) {
    message.error('创建描述项失败：' + (error.message || '未知错误'))
  }
}, [id, isAddMode, editData, editingDescriptionItems, descriptionItems])
```

### 关键改进点

1. **增强检查逻辑**：
   - 明确检查`isAddMode`和`id === 'add'`
   - 确保新增模式下不会调用API

2. **新增模式处理**：
   - 在新增模式下，直接在本地状态中创建描述项
   - 使用临时ID（格式：`temp_desc_${timestamp}_${random}`）
   - 不调用后端API

3. **状态同步**：
   - 同时更新`descriptionItems`、`expandedKeys`、`newItemEditing`和`editData`
   - 确保UI正确显示新创建的描述项

4. **编辑冲突检测**：
   - 新增模式下也支持编辑冲突检测
   - 如果有描述项正在编辑中，阻止创建新描述项

5. **用户提示**：
   - 提示用户描述项将在提交需求时保存

### 修复方案补充：提交时数据合并

**文件**: [`frontend/src/pages/RequirementDetailPage.jsx`](frontend/src/pages/RequirementDetailPage.jsx)

**修改位置**：第431行的`handleSubmit`函数

在`handleSubmit`函数中，需要确保`descriptionItems`状态被正确传递到提交数据中：

```javascript
const handleSubmit = async (values) => {
  setSaving(true)
  try {
    // 合并表单值和状态中的descriptionItems
    const formValues = editForm.getFieldsValue()
    const payload = formatSubmitData({
      ...formValues,
      descriptionItems: descriptionItems // 使用状态中的最新数据，而不是表单值
    })

    if (isAddMode) {
      // 添加模式
      await requirementsAPI.create(payload)
      message.success('需求添加成功！')
      setEditData(null)
      navigate('/requirements')
    } else {
      // 编辑模式
      await requirementsAPI.update(id, payload)
      message.success('更新成功')
      setEditData(null)
      loadRequirement()
      navigate(`/requirements/${id}`, { replace: true })
    }
    // ... 其他代码 ...
  } catch (error) {
    message.error(isAddMode ? '添加需求失败：' + (error.response?.data?.error || error.message) : '更新失败')
  } finally {
    setSaving(false)
  }
}
```

**关键点**：
- 使用`descriptionItems`状态而不是表单值，因为描述项的内容可能还没有保存到表单中
- 确保`formatSubmitData`函数能够正确处理`descriptionItems`数组（已支持，见`frontend/src/utils/formatData.js`第138-147行）

## 相关文件

1. **`frontend/src/pages/RequirementDetailPage.jsx`**：
   - 第295-345行：`handleCreateDescriptionItem`函数
   - 第431行：`handleSubmit`函数

2. **`frontend/src/utils/formatData.js`**：
   - 第138-147行：`formatSubmitData`函数处理`descriptionItems`数组
   - 已支持处理描述项数组，但需要确保临时ID被正确处理

## 注意事项

1. **临时ID处理**：
   - 新增模式下创建的描述项使用临时ID（`temp_desc_xxx`）
   - 后端可能不接受这种ID，需要在创建新记录时忽略ID或过滤掉临时ID
   - 或者后端需要能够处理临时ID（创建新记录时忽略ID）

2. **内容字段**：
   - 新增模式下，描述项的内容需要从`descriptionItems`状态中获取
   - 因为内容可能还没有保存到后端
   - 需要确保在提交时，`descriptionItems`中的`content`字段包含用户编辑的内容

3. **向后兼容**：
   - 确保编辑模式下的功能不受影响
   - 编辑模式下仍然调用API创建描述项

## 测试用例

### 1. 新增模式下创建描述项测试

**步骤**：
1. 进入新增需求页面（`/requirements/add`）
2. 点击"+ 新增描述项"按钮

**预期**：
- 不调用后端API
- 在本地状态中创建描述项（使用临时ID）
- 描述项自动展开并进入编辑态
- 显示提示："描述项已添加（将在提交需求时保存）"

### 2. 新增模式下提交需求测试

**步骤**：
1. 在新增模式下创建描述项
2. 编辑描述项内容
3. 填写需求基本信息
4. 点击"提交"按钮

**预期**：
- 需求创建成功
- 描述项一起提交到后端
- 描述项内容正确保存

### 3. 编辑模式下创建描述项测试（确保原有功能不受影响）

**步骤**：
1. 打开已存在的需求详情页
2. 进入编辑模式
3. 点击"+ 新增描述项"按钮

**预期**：
- 调用后端API创建描述项
- 描述项创建成功并显示
- 描述项自动展开并进入编辑态

### 4. 新增模式下编辑冲突检测测试

**步骤**：
1. 在新增模式下创建描述项A
2. 点击描述项A的"编辑"按钮，进入编辑态
3. 不保存，直接点击"+ 新增描述项"按钮

**预期**：
- 显示Modal对话框，提示："有描述项正在编辑中，请先保存以下描述项的编辑：[描述项A的标题]"
- 不创建新描述项
- 点击"确定"后关闭对话框

### 5. 新增模式下多个描述项测试

**步骤**：
1. 在新增模式下创建多个描述项（3个以上）
2. 分别编辑不同描述项的内容
3. 填写需求基本信息
4. 点击"提交"按钮

**预期**：
- 需求创建成功
- 所有描述项一起提交到后端
- 所有描述项内容正确保存

## 实施步骤

1. **修复`handleCreateDescriptionItem`函数**（优先级：高）
   - 增强检查逻辑
   - 添加新增模式处理逻辑
   - 实现临时ID生成
   - 更新相关状态

2. **修复`handleSubmit`函数**（优先级：高）
   - 确保`descriptionItems`状态被正确传递到提交数据中
   - 验证数据格式正确

3. **功能测试**（优先级：中）
   - 按照测试用例逐一验证功能
   - 记录测试结果

4. **边界情况测试**（优先级：低）
   - 测试快速连续创建多个描述项
   - 测试提交时网络错误的情况
   - 测试临时ID的处理

