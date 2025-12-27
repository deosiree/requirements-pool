---
name: 优化单条需求操作：避免全量读写
overview: 重构 RequirementsManager 和 DatabaseStorageAdapter，为数据库存储添加单条操作方法（insert/update/delete），避免每次操作都全量读写，大幅提升性能。同时优化 loadAll() 和查询方法，避免不必要的文件读取。
todos:
  - id: db-insert
    content: 在 DatabaseStorageAdapter 中实现 insert() 方法：插入单条需求到数据库，写入单个 Markdown 文件，使用事务确保一致性
    status: completed
  - id: db-update
    content: 在 DatabaseStorageAdapter 中实现 update() 方法：更新单条需求，如果 description 变化则更新文件
    status: completed
  - id: db-delete
    content: 在 DatabaseStorageAdapter 中实现 delete() 方法：删除单条需求和对应的 Markdown 文件
    status: completed
  - id: db-loadall-optimize
    content: 优化 DatabaseStorageAdapter.loadAll()：添加 includeDescription 参数，默认不读取文件
    status: completed
  - id: db-query-optimize
    content: 优化条件查询方法：提取通用查询方法 _queryRequirements，重构 queryByStatus/queryByPriority 等，默认不读取 description
    status: completed
  - id: rm-add-optimize
    content: 修改 RequirementsManager.addRequirement()：检测存储类型，数据库使用 insert()，文件保持全量操作
    status: completed
    dependencies:
      - db-insert
  - id: rm-update-optimize
    content: 修改 RequirementsManager.updateRequirement()：检测存储类型，数据库使用 update()，文件保持全量操作
    status: completed
    dependencies:
      - db-update
  - id: rm-delete-optimize
    content: 修改 RequirementsManager.deleteRequirement()：检测存储类型，数据库使用 delete()，文件保持全量操作
    status: completed
    dependencies:
      - db-delete
  - id: rm-getall-optimize
    content: 优化 RequirementsManager.getAllRequirements()：数据库存储调用 loadAll(false) 不读取 description
    status: completed
    dependencies:
      - db-loadall-optimize
  - id: migration-compat
    content: "更新迁移脚本：验证数据时显式传入 includeDescription: true"
    status: completed
    dependencies:
      - db-loadall-optimize
  - id: test-db-adapter
    content: 创建 DatabaseStorageAdapter 单元测试：测试 insert/update/delete/loadAll 方法
    status: completed
    dependencies:
      - db-insert
      - db-update
      - db-delete
      - db-loadall-optimize
  - id: test-rm
    content: 创建 RequirementsManager 单元测试：测试数据库和文件存储的不同行为
    status: completed
    dependencies:
      - rm-add-optimize
      - rm-update-optimize
      - rm-delete-optimize
  - id: test-integration
    content: 创建集成测试：测试完整的 CRUD 流程和 API 端点
    status: completed
    dependencies:
      - rm-add-optimize
      - rm-update-optimize
      - rm-delete-optimize
  - id: test-performance
    content: 创建性能测试：对比优化前后的性能差异
    status: completed
    dependencies:
      - rm-add-optimize
      - rm-update-optimize
      - rm-delete-optimize
---

# 优化单条需求操作：

避免全量读写

## 问题分析

当前实现存在严重的性能问题：

1. **添加/更新/删除需求**：每次都调用 `loadAll()` 读取所有需求（包括所有 Markdown 文件），然后 `saveAll()` 删除所有数据并重新插入
2. **列表查询**：`loadAll()` 和条件查询方法（`queryByStatus` 等）都会读取所有匹配需求的 Markdown 文件，即使列表不需要 description
3. **性能开销**：对于 N 条需求，单条操作需要读取 N 个文件 + 写入 N 个文件，性能随数据量线性下降

## 优化方案

### 核心改进

1. **为 `DatabaseStorageAdapter` 添加单条操作方法**：

- `insert(requirement)` - 插入单条需求
- `update(id, updates)` - 更新单条需求
- `delete(id)` - 删除单条需求

2. **优化 `RequirementsManager`**：

- 检测存储类型，数据库存储使用单条操作，文件存储保持全量操作
- 修复添加/更新逻辑，移除不必要的 `readDescription` 调用

3. **优化查询方法**：

- `loadAll(includeDescription = false)` - 默认不读取 description
- 条件查询方法（`queryByStatus` 等）不读取 description，只在需要时通过 `queryById` 加载

4. **消除重复代码**：

- 提取通用查询方法 `_queryRequirements(whereClause, params)`

## 实施步骤

### 阶段一：DatabaseStorageAdapter 单条操作

#### 1.1 添加 `insert()` 方法

文件: [backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)

- 使用数据库事务插入单条记录
- 先插入数据库，成功后再写入 Markdown 文件（确保一致性）
- 如果文件写入失败，回滚数据库操作

#### 1.2 添加 `update()` 方法

文件: [backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)

- 使用数据库事务更新单条记录
- 如果 `description` 有变化，更新对应的 Markdown 文件
- 先更新数据库，成功后再更新文件

#### 1.3 添加 `delete()` 方法

文件: [backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)

- 删除数据库记录
- 删除对应的 Markdown 文件
- 先删除数据库，成功后再删除文件（如果文件删除失败不影响数据库一致性）

#### 1.4 优化 `loadAll()` 方法

文件: [backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)

- 添加 `includeDescription = false` 参数
- 默认不读取 Markdown 文件，只查询数据库
- 列表查询时使用 `loadAll(false)`，详情查询时使用 `queryById()`

#### 1.5 优化条件查询方法

文件: [backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)

- 提取通用查询方法 `_queryRequirements(whereClause, params, includeDescription = false)`
- 重构 `queryByStatus()`, `queryByPriority()`, `queryByCategory()`, `queryByDifficulty()` 使用通用方法
- 默认不读取 description，只在需要时加载

### 阶段二：RequirementsManager 优化

#### 2.1 修改 `addRequirement()`

文件: [backend/src/requirementsManager.js](backend/src/requirementsManager.js)

- 检测存储类型：`this.storage.insert ? 'database' : 'file'`
- 数据库存储：调用 `storage.insert(newRequirement)`
- 文件存储：保持原有逻辑（`loadAll()` + `saveAll()`）
- 移除不必要的 `readDescription 逻辑

#### 2.2 修改 `updateRequirement()`

文件: [backend/src/requirementsManager.js](backend/src/requirementsManager.js)

- 检测存储类型
- 数据库存储：调用 `storage.update(id, updates)`
- 文件存储：保持原有逻辑

#### 2.3 修改 `deleteRequirement()`

文件: [backend/src/requirementsManager.js](backend/src/requirementsManager.js)

- 检测存储类型
- 数据库存储：调用 `storage.delete(id)`
- 文件存储：保持原有逻辑

#### 2.4 优化 `getAllRequirements()`

文件: [backend/src/requirementsManager.js](backend/src/requirementsManager.js)

- 数据库存储：调用 `storage.loadAll(false)` 不读取 description
- 文件存储：保持原有逻辑

### 阶段三：迁移脚本兼容性

#### 3.1 更新迁移脚本

文件: [backend/src/scripts/migrate-to-database.js](backend/src/scripts/migrate-to-database.js)

- 验证数据完整性时，显式传入 `includeDescription: true`
- 确保迁移脚本正常工作

### 阶段四：测试

#### 4.1 单元测试 - DatabaseStorageAdapter

文件: `backend/src/test/DatabaseStorageAdapter.test.js`（新建）测试用例：

- `insert()` 插入新需求并创建 Markdown 文件
- `insert()` 事务回滚测试（文件写入失败）
- `update()` 更新需求并更新 Markdown 文件
- `update()` description 未变化时不更新文件
- `delete()` 删除需求和文件
- `loadAll(false)` 不读取 description
- `loadAll(true)` 读取 description
- 条件查询方法不读取 description

#### 4.2 单元测试 - RequirementsManager

文件: `backend/src/test/RequirementsManager.test.js`（新建）测试用例：

- 数据库存储使用单条操作（`insert/update/delete`）
- 文件存储使用全量操作（`loadAll/saveAll`）
- `getAllRequirements()` 数据库存储不读取 description

#### 4.3 集成测试

文件: `backend/src/test/integration.test.js`（新建）测试用例：

- 完整的 CRUD 流程（创建 → 查询 → 更新 → 删除）
- API 端点测试（通过 HTTP 请求）
- 数据一致性验证（数据库和文件同步）

#### 4.4 性能测试

文件: `backend/src/test/performance.test.js`（新建）测试场景：

- 添加需求性能对比（优化前 vs 优化后）
- 更新需求性能对比
- 删除需求性能对比
- 列表查询性能对比（不读取 description vs 读取 description）

## 性能提升预期

- **添加需求**：从 O(N) 降低到 O(1)，约 N 倍性能提升
- **更新需求**：从 O(N) 降低到 O(1)，约 N 倍性能提升
- **删除需求**：从 O(N) 降低到 O(1)，约 N 倍性能提升
- **列表查询**：完全避免文件 I/O，性能提升显著

## 兼容性保证

- ✅ 文件存储模式不受影响，继续使用全量读写
- ✅ 数据库存储向后兼容，可以读取优化前的数据
- ✅ API 接口保持不变，前端无需修改

## 注意事项

1. **事务一致性**：先操作数据库，成功后再操作文件，确保数据一致性

2. **错误处理**：文件操作失败时，需要回滚数据库操作

## 代码理解：update() 函数的合并逻辑

### 问题：existing 和 updates 分别是什么？

在 `DatabaseStorageAdapter.update()` 方法中，有两个关键对象：

#### 1. `existing` - 数据库中的完整需求对象

````javascript
const existing = await this.queryById(id);
// existing 包含需求的所有字段：
{
  id: '123',
  title: '原始标题',
  description: '原始描述',
  category: '功能',
  priority: '高',
  status: '待评估',
  difficulty: '中',
  tags: ['标签1'],
  affectedProjects: ['项目A'],
  createdAt: '2024-01-01 12:00:00',
  updatedAt: '2024-01-01 12:00:00',
  // ... 所有其他字段
}
```

#### 2. `updates` - 用户要更新的部分字段

```javascript
// 调用示例：只更新标题和状态
await adapter.update('123', {
  title: '新标题',
  status: '进行中'
});

// updates 对象只有这两个字段：
{
  title: '新标题',
  status: '进行中'
}
```

### 为什么需要合并？

因为 `updates` 只包含要更新的字段，不包含所有字段。如果直接用 `updates` 更新数据库，其他字段会丢失。

### 如何保证使用更新后的值？

使用 JavaScript 对象展开运算符（Spread Operator）的覆盖机制：

```javascript
const updated = {
  ...existing,    // 第1步：先展开 existing 的所有属性
  ...updates,     // 第2步：再展开 updates，覆盖相同的属性
  updatedAt: ...  // 第3步：最后设置 updatedAt（优先级最高）
};
```

**覆盖规则：后面的对象会覆盖前面对象中相同的属性**

### 完整示例

```javascript
// 假设数据库中有这样一条需求：
const existing = {
  id: '123',
  title: '实现用户登录功能',
  description: '需要实现登录页面',
  category: '功能',
  priority: '高',
  status: '待评估',
  difficulty: '中',
  tags: ['前端', '后端'],
  createdAt: '2024-01-01 12:00:00',
  updatedAt: '2024-01-01 12:00:00'
};

// 用户只想更新标题和状态：
const updates = {
  title: '实现用户登录和注册功能',  // 更新标题
  status: '进行中'                  // 更新状态
};

// 合并过程：
const updated = {
  ...existing,  // 先展开所有原有字段
  ...updates,   // 再覆盖要更新的字段
  updatedAt: '2024-01-02 10:00:00'  // 最后更新时间
};

// 最终结果：
{
  id: '123',                                    // 来自 existing
  title: '实现用户登录和注册功能',              // 来自 updates（覆盖了）
  description: '需要实现登录页面',              // 来自 existing（未更新）
  category: '功能',                            // 来自 existing（未更新）
  priority: '高',                              // 来自 existing（未更新）
  status: '进行中',                            // 来自 updates（覆盖了）
  difficulty: '中',                            // 来自 existing（未更新）
  tags: ['前端', '后端'],                      // 来自 existing（未更新）
  createdAt: '2024-01-01 12:00:00',            // 来自 existing（未更新）
  updatedAt: '2024-01-02 10:00:00'            // 新生成的更新时间
}
```

### 可视化理解

```
existing (完整对象)          updates (部分字段)          updated (合并结果)
┌─────────────────┐         ┌──────────────┐          ┌─────────────────┐
│ id: '123'       │         │ title: '新'  │          │ id: '123'       │ ← existing
│ title: '原始'   │  +      │ status: '中' │   =      │ title: '新'     │ ← updates 覆盖
│ status: '待评估'│         └──────────────┘          │ status: '中'    │ ← updates 覆盖
│ priority: '高'  │                                  │ priority: '高'   │ ← existing
│ ...其他字段...  │                                  │ ...其他字段...  │ ← existing
└─────────────────┘                                  └─────────────────┘
```

### 关键点总结

1. **`existing`** = 数据库中的完整需求对象（所有字段）
2. **`updates`** = 用户要更新的部分字段（可能只有 1-2 个字段）
3. **合并逻辑** = `...existing` 先展开所有字段，`...updates` 再覆盖相同字段
4. **覆盖规则** = 后面的对象会覆盖前面对象中相同的属性
5. **未更新的字段** = 如果 `updates` 中没有某个字段，就保留 `existing` 中的原值

### 实际调用示例

```javascript
// 场景1：只更新标题
await adapter.update('123', { title: '新标题' });
// updates = { title: '新标题' }
// 其他字段（status, priority 等）都保留原值

// 场景2：更新多个字段
await adapter.update('123', { 
  title: '新标题', 
  status: '进行中',
  priority: '中'
});
// updates = { title: '新标题', status: '进行中', priority: '中' }
// 这三个字段被更新，其他字段保留原值

// 场景3：只更新状态
await adapter.update('123', { status: '已完成' });
// updates = { status: '已完成' }
// 只有 status 被更新，其他所有字段保留原值
```

### 设计优势

- ✅ **支持部分更新**：不需要传入所有字段
- ✅ **保留未更新字段**：不会丢失数据

````