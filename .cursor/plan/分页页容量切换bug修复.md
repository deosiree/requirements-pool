---
name: 分页页容量切换bug修复
overview: 修复需求列表页面中，切换分页页容量（pageSize）后，当前页面显示词条未更新的问题。当用户修改每页显示条数时，应重置到第1页并刷新数据。
todos:
  - id: add_pagination_state
    content: 在 RequirementsPage.jsx 中添加分页状态管理（currentPage 和 pageSize），使用 useState 管理
    status: pending
  - id: implement_page_change_handler
    content: 实现 handlePageChange 函数，处理页码切换（onChange 回调）
    status: pending
    dependencies:
      - add_pagination_state
  - id: implement_size_change_handler
    content: 实现 handlePageSizeChange 函数，处理页容量切换（onShowSizeChange 回调），异步执行 currentPage=1 并刷新数据
    status: pending
    dependencies:
      - add_pagination_state
  - id: update_table_pagination
    content: 更新 Table 组件的 pagination 配置，绑定状态和处理函数
    status: pending
    dependencies:
      - implement_page_change_handler
      - implement_size_change_handler
---

# 分页页容量切换bug修复

## 问题描述

在需求列表页面（`RequirementsPage.jsx`）中，当用户通过分页器修改每页显示条数（例如从10条/页改为20条/页）时，存在以下问题：

1. **当前页面显示词条未更新**：修改页容量后，表格仍然显示原来的数据，没有按照新的页容量重新计算和显示数据
2. **分页状态未同步**：分页器的状态（当前页码、每页条数）没有与表格显示的数据同步

## 问题原因

当前代码中，`Table` 组件的 `pagination` 配置使用了固定值：

```javascript
pagination={{
  pageSize: 10,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条需求`,
}}
```

这种方式导致：
- `pageSize` 是固定值，无法响应式更新
- 缺少 `current` 状态管理，无法控制当前页码
- 缺少 `onChange` 和 `onShowSizeChange` 回调处理，无法在用户操作时更新状态

## 解决方案

### 1. 添加分页状态管理

在 `RequirementsPage` 组件中添加分页相关的状态：

```javascript
const [pagination, setPagination] = useState({
  current: 1,      // 当前页码
  pageSize: 10,    // 每页显示条数
})
```

### 2. 实现页码切换处理函数

实现 `handlePageChange` 函数，处理用户点击页码的操作：

```javascript
const handlePageChange = (page, size) => {
  setPagination({
    current: page,
    pageSize: size,
  })
}
```

### 3. 实现页容量切换处理函数（关键修复）

实现 `handlePageSizeChange` 函数，处理用户修改每页显示条数的操作。需要同时更新两个状态：
1. 将 `currentPage` 重置为 1（跳转至首页）
2. 更新 `pageSize` 为新值

**推荐方案（直接更新状态）**：

```javascript
const handlePageSizeChange = (current, size) => {
  setPagination({
    current: 1,        // 重置到第1页
    pageSize: size,   // 更新页容量
  })
}
```

**为什么直接更新即可？**

- React 的 `setState`（包括 `useState` 的 setter）本身就是异步的
- React 18 的自动批处理（Automatic Batching）会将多个状态更新合并，只触发一次渲染
- Ant Design Table 的 pagination 是受控组件，状态更新后会自动重新渲染
- 直接更新状态是最简洁、性能最优的方案

**备选方案（如果遇到问题再使用）**：

如果发现直接更新状态后，Table 没有正确刷新，可以尝试使用 `setTimeout`：

```javascript
const handlePageSizeChange = (current, size) => {
  setTimeout(() => {
    setPagination({
      current: 1,
      pageSize: size,
    })
  }, 0)
}
```

**注意**：`setTimeout` 主要用于解决特殊的时序问题，在大多数情况下不需要使用。详见 `plan/异步方法选择说明.md`。

### 4. 更新 Table 组件配置

将 `pagination` 配置改为受控模式：

```javascript
<Table
  columns={columns}
  dataSource={filteredRequirements}
  rowKey="id"
  loading={loading}
  scroll={{ x: 1200 }}
  pagination={{
    current: pagination.current,
    pageSize: pagination.pageSize,
    showSizeChanger: true,
    showTotal: (total) => `共 ${total} 条需求`,
    onChange: handlePageChange,
    onShowSizeChange: handlePageSizeChange,
  }}
/>
```

## 实现细节

### 文件位置

- **修改文件**: `frontend/src/pages/RequirementsPage.jsx`

### 代码修改位置

1. **添加状态**（约第30行，在现有状态声明后）：
   ```javascript
   const [pagination, setPagination] = useState({
     current: 1,
     pageSize: 10,
   })
   ```

2. **添加处理函数**（约第438行，在 `handleResetFilters` 函数后）：
   ```javascript
   const handlePageChange = (page, size) => {
     setPagination({
       current: page,
       pageSize: size,
     })
   }

   const handlePageSizeChange = (current, size) => {
     setPagination({
       current: 1,        // 重置到第1页
       pageSize: size,    // 更新页容量
     })
   }
   ```
   
   **注意**：如果直接更新状态后遇到问题，可以考虑使用 `setTimeout`，但通常不需要。详见 `plan/异步方法选择说明.md`。

3. **更新 Table 配置**（第463-467行）：
   ```javascript
   pagination={{
     current: pagination.current,
     pageSize: pagination.pageSize,
     showSizeChanger: true,
     showTotal: (total) => `共 ${total} 条需求`,
     onChange: handlePageChange,
     onShowSizeChange: handlePageSizeChange,
   }}
   ```

## 预期效果

修复后，当用户修改每页显示条数时：

1. ✅ 表格立即按照新的页容量重新计算和显示数据
2. ✅ 自动跳转到第1页
3. ✅ 分页器状态与表格显示同步
4. ✅ 总条数显示正确

## 测试要点

1. **页容量切换测试**：
   - 在第2页或更后面的页面，将页容量从10改为20
   - 验证表格是否立即显示20条数据
   - 验证是否自动跳转到第1页

2. **页码切换测试**：
   - 修改页容量后，点击不同的页码
   - 验证表格是否正确显示对应页的数据

3. **边界情况测试**：
   - 当数据总数少于新页容量时，验证显示是否正确
   - 当数据总数刚好等于新页容量时，验证显示是否正确

4. **筛选功能兼容性测试**：
   - 在应用筛选条件后，修改页容量
   - 验证筛选结果是否正确分页显示

## 技术说明

### Ant Design Table Pagination API

- `current`: 当前页码（受控）
- `pageSize`: 每页显示条数（受控）
- `onChange(page, pageSize)`: 页码或页容量改变时的回调
- `onShowSizeChange(current, size)`: 页容量改变时的回调（仅在页容量改变时触发）

### 关于异步执行的说明

**为什么不需要 setTimeout？**

- React 的 `setState` 本身就是异步的，React 会自动批处理多个状态更新
- Ant Design Table 的 pagination 是受控组件，状态更新后会自动重新渲染
- 直接更新状态是最简洁、性能最优的方案

**什么时候可能需要 setTimeout？**

- 只有在遇到特殊时序问题时才考虑使用
- 例如：需要在 DOM 更新后执行某些操作（滚动、聚焦等）
- 详见 `plan/异步方法选择说明.md` 了解各种异步方法的优劣和适用场景

## 相关文件

- `frontend/src/pages/RequirementsPage.jsx` - 需求列表页面组件

