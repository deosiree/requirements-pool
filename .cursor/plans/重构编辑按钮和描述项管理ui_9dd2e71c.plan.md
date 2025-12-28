---
name: 重构编辑按钮和描述项管理UI
overview: 重构需求详情页的编辑按钮布局：移除需求详情tab的全局编辑态，改为每个描述项独立编辑；在描述项标题栏添加编辑/删除按钮；在"需求描述"标题右侧添加新增按钮；顶部编辑按钮仅在基本信息tab显示；限制描述项内容区域高度为70vh。
todos:
  - id: remove-global-edit-mode
    content: 移除需求详情tab的全局编辑态依赖：移除isEditMode={!!editData}，改为始终允许编辑
    status: completed
  - id: add-active-tab-state
    content: 添加activeTabKey状态跟踪当前激活的tab，用于控制顶部编辑按钮显示
    status: completed
  - id: update-top-edit-button
    content: 调整顶部编辑按钮：只在基本信息tab激活时显示
    status: completed
    dependencies:
      - add-active-tab-state
  - id: add-item-edit-delete-buttons
    content: 在描述项标题栏添加编辑/删除按钮：重构DescriptionItem的title结构，在折叠/展开按钮右侧添加编辑和删除按钮
    status: completed
  - id: always-show-add-button
    content: 使新增描述项按钮始终显示：移除editData条件判断
    status: completed
  - id: limit-content-height
    content: 限制描述项内容区域高度为70vh：添加maxHeight和overflowY样式
    status: completed
  - id: update-basic-info-edit
    content: 调整基本信息tab编辑逻辑：编辑按钮只编辑基本信息字段，不影响描述项
    status: completed
    dependencies:
      - add-active-tab-state
---

# 重构编辑按钮和描述项管理UI

## 目标

重构需求详情页的编辑交互方式，使每个描述项可以独立编辑，避免全局编辑态导致的所有描述项内容加载问题。

## 主要改动

### 1. 移除需求详情tab的全局编辑态

**文件**: `frontend/src/pages/RequirementDetailPage.jsx`

- 移除需求详情tab对`editData`状态的依赖
- 描述项组件不再通过`isEditMode={!!editData}`控制编辑模式
- 每个描述项独立管理自己的编辑状态

**改动位置**:

- 第648行：移除`isEditMode={!!editData}`，改为`isEditMode={true}`（始终允许编辑）
- 第627-631行：移除`{editData && ...}`条件，使"新增描述项"按钮始终显示

### 2. 调整顶部编辑按钮显示逻辑

**文件**: `frontend/src/pages/RequirementDetailPage.jsx`

- 顶部编辑按钮只在基本信息tab激活时显示
- 添加`activeTabKey`状态跟踪当前激活的tab

**改动位置**:

- 第72行附近：添加`const [activeTabKey, setActiveTabKey] = useState('detail')`
- 第523行：添加`onChange={(key) => setActiveTabKey(key)}`到Tabs组件
- 第492-500行：修改编辑按钮显示条件为`{!editData && !isAddMode && activeTabKey === 'basic' && ...}`

### 3. 在描述项标题栏添加编辑/删除按钮

**文件**: `frontend/src/components/DescriptionItem.jsx`

- 在折叠/展开按钮右侧添加"编辑"和"删除"按钮
- 移除Card的`extra`属性中的折叠/展开按钮，改为在标题栏内显示

**改动位置**:

- 第110-170行：重构Card的title结构
- 左侧：标题（可双击编辑）
- 中间：折叠/展开按钮
- 右侧：编辑、删除按钮
- 移除第162-170行的`extra`属性

**新的标题栏结构**:

```jsx
title={
  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    {/* 左侧：标题 */}
    <div style={{ flex: 1 }}>...</div>
    {/* 中间：折叠/展开 */}
    <Button onClick={onToggleExpand}>...</Button>
    {/* 右侧：编辑、删除 */}
    <Button icon={<EditOutlined />} onClick={handleContentEdit}>编辑</Button>
    <Popconfirm onConfirm={handleDelete}>
      <Button danger icon={<DeleteOutlined />}>删除</Button>
    </Popconfirm>
  </div>
}
```



### 4. 在"需求描述"标题右侧添加新增按钮

**文件**: `frontend/src/pages/RequirementDetailPage.jsx`

- 将"新增描述项"按钮从条件渲染改为始终显示
- 位置保持在"需求描述"标题右侧

**改动位置**:

- 第625-631行：移除`{editData && ...}`条件，使按钮始终显示

### 5. 限制描述项内容区域高度

**文件**: `frontend/src/components/DescriptionItem.jsx`

- 为描述项内容区域设置最大高度70vh
- 超出高度时显示垂直滚动条

**改动位置**:

- 第172-214行：在内容区域div添加样式
```jsx
<div style={{ 
  maxHeight: '70vh', 
  overflowY: 'auto',
  padding: '8px 0'
}}>
  {/* 内容 */}
</div>
```




### 6. 调整基本信息tab的编辑逻辑

**文件**: `frontend/src/pages/RequirementDetailPage.jsx`

- 基本信息tab的编辑按钮点击后，只编辑基本信息tab中显示的字段
- 编辑态下，基本信息tab显示表单，其他tab保持浏览态

**改动位置**:

- 第678-730行：基本信息tab的children根据`editData && activeTabKey === 'basic'`显示表单或Descriptions

## 数据流变更

### 当前流程

```javascript
顶部编辑按钮 → 设置editData → 所有描述项进入编辑态 → 加载所有内容
```



### 新流程

```javascript
描述项编辑按钮 → 该描述项进入编辑态 → 仅加载该描述项内容
基本信息tab编辑按钮 → 设置editData → 仅基本信息tab显示表单
```



## 测试要点

1. 需求详情tab：

- 验证"新增描述项"按钮始终显示
- 验证每个描述项可以独立编辑
- 验证编辑/删除按钮正确显示
- 验证内容区域高度限制和滚动

2. 基本信息tab：

- 验证顶部编辑按钮只在基本信息tab显示
- 验证编辑后只更新基本信息字段

3. 交互流程：

- 验证描述项编辑不影响其他描述项
- 验证基本信息编辑不影响描述项