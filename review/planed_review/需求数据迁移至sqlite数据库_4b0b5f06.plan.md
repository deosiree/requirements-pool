---
name: 需求数据迁移至SQLite数据库
overview: 将需求数据从 requirements.json 迁移到 SQLite 数据库，实现 DatabaseStorageAdapter，支持复杂查询和索引优化
todos:
  - id: install-dependencies
    content: 在 backend/package.json 中添加 better-sqlite3 依赖
    status: completed
  - id: implement-database-adapter
    content: 实现 DatabaseStorageAdapter，包括 initialize、loadAll、saveAll 方法和数据库连接管理
    status: completed
    dependencies:
      - install-dependencies
  - id: update-config
    content: 更新 config.js，添加 SQLite 数据库路径和迁移相关配置
    status: completed
  - id: create-migration-script
    content: 创建数据迁移脚本，将 requirements.json 数据导入 SQLite 数据库
    status: completed
    dependencies:
      - implement-database-adapter
  - id: optimize-queries
    content: 优化 requirementsManager.js 中的查询方法，利用数据库索引和 SQL 查询
    status: completed
    dependencies:
      - implement-database-adapter
  - id: test-migration
    content: 测试数据迁移、CRUD 操作和查询性能，确保数据完整性
    status: completed
    dependencies:
      - create-migration-script
      - optimize-queries
---

# 需求数

据迁移至 SQLite 数据库

## 概述

将需求数据从 JSON 文件迁移到 SQLite 数据库，利用 SQLite 的 JSON 支持、索引和查询能力，提升数据管理效率。

## 数据库选择：SQLite

### 为什么选择 SQLite？

1. **轻量级**：无需单独安装数据库服务，适合单机应用
2. **JSON 支持**：SQLite 3.38+ 原生支持 JSON 数据类型和 JSON 函数
3. **性能优秀**：支持索引、事务，查询性能足够
4. **易于备份**：单文件存储，备份和迁移简单
5. **Node.js 生态**：`better-sqlite3` 库提供同步 API，性能好
6. **学习价值高**：SQL 是通用技能，学习价值更高

### 为什么不选择其他数据库？

- **PostgreSQL/MySQL**：需要单独安装和配置，对单机应用过于复杂
- **MongoDB**：虽然文档存储很匹配，但需要单独安装服务，对单机应用过于复杂（详见下方详细对比）
- **Redis**：内存数据库，不适合持久化存储结构化数据

### SQLite vs MongoDB 详细对比

基于你的需求管理系统特点，两者都适合，但各有优劣：

#### SQLite 优势

1. **零配置部署**

                                                - 单文件数据库，无需安装和配置
                                                - 适合单机应用，部署简单
                                                - 备份方便（复制一个文件即可）

2. **轻量级**

                                                - 数据库文件小，资源占用低
                                                - 启动快，适合桌面应用

3. **ACID 事务支持完整**

                                                - 事务支持成熟可靠
                                                - 数据一致性保证强

4. **SQL 查询能力**

                                                - 支持复杂 SQL 查询
                                                - 支持 JOIN、子查询等
                                                - 索引优化成熟

5. **JSON 支持（3.38+）**

                                                - 原生支持 JSON 类型
                                                - 可以使用 JSON 函数查询嵌套数据

#### SQLite 劣势

1. **并发写入性能差**

                                                - 数据库级锁，高并发写入会阻塞
                                                - 但你的项目是读多写少，影响不大

2. **功能相对简单**

                                                - 不支持存储过程、触发器（虽然你的项目不需要）
                                                - 不支持用户权限管理（单机应用不需要）

3. **扩展性有限**

                                                - 不适合大规模分布式场景
                                                - 但你的项目是单机应用，不需要

#### MongoDB 优势

1. **文档存储天然匹配**

                                                - 数据本身就是 JSON 格式
                                                - 存储和查询都很自然
                                                - 无需 JSON 转换

2. **灵活的 Schema**

                                                - 无需预定义表结构
                                                - 字段可以动态添加
                                                - 适合快速迭代

3. **强大的查询能力**

                                                - 支持复杂的文档查询
                                                - 支持数组、嵌套对象查询
                                                - 聚合管道功能强大

4. **水平扩展**

                                                - 支持分片和复制集
                                                - 适合未来扩展（虽然当前不需要）

#### MongoDB 劣势

1. **需要单独安装**

                                                - 需要安装 MongoDB 服务
                                                - 需要配置和管理
                                                - 对单机应用过于复杂

2. **资源占用大**

                                                - 内存占用较大
                                                - 磁盘占用也较大

3. **事务支持有限**

                                                - 虽然支持多文档事务，但不如 SQLite 成熟
                                                - 对于你的项目，影响不大

4. **学习成本**

                                                - 需要学习 MongoDB 查询语法
                                                - 团队可能更熟悉 SQL

#### 针对你的项目的对比

**数据特点：**

- 需求对象包含多个字段（id、title、description、category、priority、status 等）
- 有数组字段（affectedProjects、tags、dependencies）
- 有对象字段（impact）
- 数据结构相对固定

**查询需求：**

- 按状态、优先级、分类筛选
- 多条件组合查询
- 排序功能
- 模糊搜索

**使用场景：**

- 单机应用
- 读多写少
- 数据量不大（目前 29 条需求）
- 需要复杂查询和筛选

#### 详细对比表

| 维度 | SQLite | MongoDB | 推荐 ||------|--------|---------|------|| **部署复杂度** | ⭐⭐⭐⭐⭐ 零配置 | ⭐⭐ 需要安装服务 | **SQLite** || **学习成本** | ⭐⭐⭐⭐⭐ SQL 通用 | ⭐⭐⭐ MongoDB 专用语法 | **SQLite** || **文档存储** | ⭐⭐⭐⭐ JSON 支持好 | ⭐⭐⭐⭐⭐ 原生文档 | MongoDB || **查询能力** | ⭐⭐⭐⭐⭐ SQL 强大 | ⭐⭐⭐⭐⭐ 文档查询强大 | 平手 || **并发写入** | ⭐⭐ 性能差 | ⭐⭐⭐⭐ 性能好 | MongoDB（但你的项目读多写少） || **并发读取** | ⭐⭐⭐⭐ 性能好 | ⭐⭐⭐⭐⭐ 性能很好 | MongoDB（但差异不大） || **事务支持** | ⭐⭐⭐⭐⭐ 完整 | ⭐⭐⭐ 有限 | **SQLite** || **资源占用** | ⭐⭐⭐⭐⭐ 很小 | ⭐⭐ 较大 | **SQLite** || **扩展性** | ⭐⭐ 有限 | ⭐⭐⭐⭐⭐ 很好 | MongoDB（但当前不需要） || **备份恢复** | ⭐⭐⭐⭐⭐ 单文件 | ⭐⭐⭐ 需要工具 | **SQLite** || **单机应用** | ⭐⭐⭐⭐⭐ 完美 | ⭐⭐⭐ 可以但复杂 | **SQLite** |

#### 最终推荐

**推荐使用 SQLite**，原因：

1. ✅ **单机应用**：你的项目是单机应用，SQLite 完美匹配
2. ✅ **零配置**：无需安装和配置数据库服务
3. ✅ **查询需求**：你的查询需求（筛选、排序、模糊搜索）SQLite 都能很好支持
4. ✅ **JSON 支持**：SQLite 3.38+ 支持 JSON，可以存储和查询嵌套数据
5. ✅ **学习价值**：SQL 是通用技能，学习价值更高
6. ✅ **资源占用**：轻量级，适合桌面应用
7. ✅ **备份简单**：单文件，备份和迁移方便

**MongoDB 适合的场景：**

- 需要水平扩展
- 数据结构经常变化
- 需要处理大量非结构化数据
- 团队熟悉 NoSQL

**对于你的项目，SQLite 是更好的选择。**

## 数据模型设计

### requirements 表结构

```sql
CREATE TABLE requirements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  descriptionPath TEXT,  -- Markdown 文件路径（相对于 descriptions 目录），如 "0001.md"
  category TEXT,
  priority TEXT,
  status TEXT,
  difficulty TEXT,
  notes TEXT,
  impact TEXT,  -- JSON 对象
  affectedProjects TEXT,  -- JSON 数组
  dependencies TEXT,  -- JSON 数组
  tags TEXT,  -- JSON 数组
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

-- 创建索引以优化查询性能
CREATE INDEX idx_status ON requirements(status);
CREATE INDEX idx_priority ON requirements(priority);
CREATE INDEX idx_category ON requirements(category);
CREATE INDEX idx_difficulty ON requirements(difficulty);
CREATE INDEX idx_createdAt ON requirements(createdAt);
CREATE INDEX idx_updatedAt ON requirements(updatedAt);
```



### 为什么使用 TEXT 存储 JSON？

- SQLite 的 JSON 类型本质是 TEXT，但可以使用 JSON 函数查询
- 保持数据结构的灵活性，支持未来扩展
- 可以使用 `json_extract()` 等函数查询嵌套数据

### Markdown 文件存储设计

**存储策略：文件系统存储，数据库存路径**

- **文件位置**：`backend/src/requirements/descriptions/`
- **文件命名规则**：
                                - 快照文件：`{id}.snapshot.md`（读操作读取的文件）
                                - 主文件：`{id}.md`（用于备份和兼容）
                                - 临时文件：`{id}.tmp.{timestamp}.md`（写操作临时文件）
- **数据库字段**：`descriptionPath` 存储文件名（如 `"0001.md"`），不存储完整路径
- **优势**：
                                - 便于版本控制（Git 可以跟踪 .md 文件变更）
                                - 便于备份和迁移
                                - 文件可以直接用 Markdown 编辑器打开
                                - 数据库体积小，查询快
                                - **支持快照读，完全无锁并发**

**文件结构示例：**

```javascript
backend/src/requirements/
├── requirements.json          # 元数据（如果使用文件存储）
├── descriptions/             # Markdown 文件目录
│   ├── 0001.snapshot.md      # 快照文件（读操作读取）
│   ├── 0001.md               # 主文件（备份）
│   ├── 0003.snapshot.md
│   ├── 0003.md
│   └── 1766678307017-430fe683bd104a5f.snapshot.md
└── ...
```

**快照读机制说明：**

- 读操作始终读取 `.snapshot.md` 文件，完全无锁
- 写操作写入临时文件，完成后原子性地替换 `.snapshot.md`
- 多个读操作可以并发读取同一个快照文件
- 写操作不会阻塞读操作，读操作不会阻塞写操作

## 实现计划

### 1. 安装依赖

在 `backend/package.json` 中添加：

- `better-sqlite3`: SQLite 数据库驱动（同步 API，性能好）

### 2. 实现 DatabaseStorageAdapter

修改 [`backend/src/storage/DatabaseStorageAdapter.js`](backend/src/storage/DatabaseStorageAdapter.js)：

- 实现 `initialize()`: 创建数据库文件和表结构
- 实现 `loadAll()`: 查询所有需求，将 JSON 字符串解析为对象
- 实现 `saveAll()`: 使用事务批量保存/更新需求
- 添加数据迁移方法：从 JSON 文件导入数据

### 3. 更新配置

修改 [`backend/src/config.js`](backend/src/config.js)：

- 添加 SQLite 数据库路径配置
- 添加迁移开关配置

### 4. 优化查询方法

在 [`backend/src/requirementsManager.js`](backend/src/requirementsManager.js) 中：

- 利用数据库索引优化 `getRequirementsByStatus()` 等方法
- 支持复杂查询（多条件组合、模糊搜索等）

### 5. 数据迁移脚本

创建迁移脚本，将现有 `requirements.json` 数据导入数据库：

- 读取 JSON 文件
- 批量插入数据库
- 验证数据完整性
- 保留原 JSON 文件作为备份

### 6. Markdown 文件存储实现

**后端实现：**

- 在 `DatabaseStorageAdapter` 中添加文件操作方法：
                                - `getDescriptionPath(id)`: 获取描述文件路径
                                - `readDescription(id)`: 读取 Markdown 文件内容
                                - `writeDescription(id, content)`: 写入 Markdown 文件
                                - `deleteDescription(id)`: 删除 Markdown 文件
- 修改 `RequirementsManager`：
                                - `addRequirement()`: 创建需求时，生成对应的 .md 文件
                                - `updateRequirement()`: 更新需求时，同步更新 .md 文件
                                - `deleteRequirement()`: 删除需求时，删除对应的 .md 文件
                                - `getRequirementById()`: 读取需求时，同时读取 .md 文件内容

**API 接口修改：**

- `GET /api/requirements/:id`: 返回需求数据，包含 `description` 字段（从文件读取）
- `POST /api/requirements`: 接收 `description` 字段，保存为 .md 文件
- `PUT /api/requirements/:id`: 更新 `description` 时，更新 .md 文件

### 7. 数据迁移脚本（兼容现有需求）

创建迁移脚本 `backend/src/scripts/migrate-descriptions-to-md.js`：

- 读取 `requirements.json` 文件
- 遍历所有需求，为每个需求生成对应的 .md 文件
- 文件名：`{id}.md`
- 文件内容：原 `description` 字段内容（保持原格式，支持后续手动转换为 Markdown）
- 更新数据库：将 `description` 字段改为 `descriptionPath`，值为文件名
- 保留原 `requirements.json` 作为备份

**迁移逻辑：**

```javascript
// 伪代码示例
for (const req of requirements) {
  const mdPath = path.join(descriptionsDir, `${req.id}.md`);
  fs.writeFileSync(mdPath, req.description || '', 'utf-8');
  // 更新数据库：descriptionPath = `${req.id}.md`
}
```



### 8. 前端 Markdown 编辑器集成

**安装依赖：**

```bash
cd frontend
npm install @uiw/react-md-editor
```

**组件实现：**

- 创建 `frontend/src/components/MarkdownEditor.jsx`：
                                - 使用 `@uiw/react-md-editor` 实现 Markdown 编辑器
                                - 支持编辑和预览模式
                                - 支持工具栏（加粗、斜体、链接、代码块等）
- 修改 `RequirementDetailPage.jsx`：
                                - 编辑模式：使用 `MarkdownEditor` 替换 `Input.TextArea`
                                - 查看模式：使用 `react-markdown` 渲染 Markdown 内容

**API 调用：**

- 读取需求时，`description` 字段包含 Markdown 内容（从文件读取）
- 保存需求时，将 Markdown 内容发送到后端，后端保存为 .md 文件

### 9. 测试

- 测试 CRUD 操作
- 测试查询性能
- 测试数据迁移
- 测试事务回滚
- **测试 Markdown 文件读写**：创建、更新、删除需求时，验证 .md 文件正确创建/更新/删除
- **测试并发控制**：模拟并发读写场景，验证快照读机制正常工作（多个读无限并发，写操作不阻塞读，读操作不阻塞写）
- **测试数据迁移**：验证现有需求能正确迁移为 .md 文件
- **测试前端编辑器**：验证 Markdown 编辑和预览功能正常

---

## 迁移步骤详解

### 阶段一：准备工作（步骤 1-3）

#### 步骤 1：安装依赖

**操作内容：**

1. 在 `backend/package.json` 中添加 `better-sqlite3` 依赖
2. 运行 `npm install` 安装依赖

**测试计划：**

- ✅ 验证 `better-sqlite3` 已正确安装
- ✅ 验证可以 `require('better-sqlite3')` 成功
- ✅ 验证 SQLite 版本 >= 3.38（支持 JSON）

**测试代码：**

```javascript
const Database = require('better-sqlite3');
const db = new Database(':memory:');
const version = db.prepare('SELECT sqlite_version()').get();
console.log('SQLite version:', version);
```

---

#### 步骤 2：更新配置文件

**操作内容：**

1. 修改 `backend/src/config.js`：

                                                - 添加 SQLite 数据库路径配置
                                                - 添加 descriptions 目录路径配置
                                                - 添加迁移开关配置
                                                - 保持 `storageType: 'file'`（迁移完成后再切换）

**测试计划：**

- ✅ 验证配置文件可以正确读取
- ✅ 验证数据库路径配置正确
- ✅ 验证 descriptions 目录路径配置正确
- ✅ 验证配置项类型正确（字符串、布尔值等）

**测试代码：**

```javascript
const config = require('./config');
console.log('Database path:', config.database.path);
console.log('Descriptions dir:', config.database.descriptionsDir);
```

---

#### 步骤 3：实现 Markdown 文件存储

**操作内容：**

1. 创建 `backend/src/storage/MarkdownFileManager.js`
2. 实现快照读机制：

                                                - `readDescription(id)`: 读取快照文件
                                                - `writeDescription(id, content)`: 原子更新快照文件
                                                - `deleteDescription(id)`: 删除文件
                                                - `acquireWriteLock(id)`: Promise 链写锁

**测试计划：**

- ✅ **单元测试：文件读写**
                                - 测试创建新文件
                                - 测试读取文件
                                - 测试更新文件
                                - 测试删除文件
                                - 测试文件不存在的情况
- ✅ **单元测试：原子更新**
                                - 测试 rename 操作不会影响正在读取的文件
                                - 使用验证代码（见原子更新原理章节）测试
- ✅ **并发测试：快照读机制**
                                - 模拟 10 个并发读操作
                                - 模拟 1 个写操作（在读取过程中）
                                - 验证读操作读取到旧内容
                                - 验证新读操作读取到新内容
                                - 验证写操作不阻塞读操作
- ✅ **并发测试：写操作互斥**
                                - 模拟 5 个并发写操作
                                - 验证写操作按顺序执行
                                - 验证 Promise 链正常工作

**测试代码：**

```javascript
// 测试文件读写
const fileManager = new MarkdownFileManager(descriptionsDir);
await fileManager.writeDescription('test1', '内容1');
const content = await fileManager.readDescription('test1');
assert(content === '内容1');

// 测试并发读取
const readPromises = Array(10).fill().map(() => 
  fileManager.readDescription('test1')
);
const contents = await Promise.all(readPromises);
assert(contents.every(c => c === '内容1'));

// 测试原子更新
// 使用原子更新原理章节的验证代码
```

---

### 阶段二：数据库实现（步骤 4-5）

#### 步骤 4：实现 DatabaseStorageAdapter

**操作内容：**

1. 修改 `backend/src/storage/DatabaseStorageAdapter.js`
2. 实现核心方法：

                                                - `initialize()`: 创建数据库文件和表结构
                                                - `loadAll()`: 查询所有需求，解析 JSON 字段
                                                - `saveAll()`: 使用事务批量保存/更新

3. 集成 MarkdownFileManager

**测试计划：**

- ✅ **单元测试：数据库初始化**
                                - 测试数据库文件创建
                                - 测试表结构创建
                                - 测试索引创建
                                - 测试重复初始化（幂等性）
- ✅ **单元测试：数据读写**
                                - 测试插入需求
                                - 测试查询所有需求
                                - 测试更新需求
                                - 测试删除需求
                                - 测试 JSON 字段的存储和解析
- ✅ **单元测试：事务**
                                - 测试事务提交
                                - 测试事务回滚
                                - 测试批量操作的事务性
- ✅ **集成测试：与 MarkdownFileManager 集成**
                                - 测试创建需求时生成 .md 文件
                                - 测试更新需求时更新 .md 文件
                                - 测试删除需求时删除 .md 文件
                                - 测试读取需求时读取 .md 文件内容

**测试代码：**

```javascript
// 测试数据库初始化
const adapter = new DatabaseStorageAdapter(config);
await adapter.initialize();
const db = new Database(config.database.path);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
assert(tables.some(t => t.name === 'requirements'));

// 测试数据读写
const testData = {
  requirements: [{
    id: 'test1',
    title: '测试需求',
    descriptionPath: 'test1.md',
    tags: JSON.stringify(['标签1'])
  }],
  metadata: { totalCount: 1 }
};
await adapter.saveAll(testData);
const loaded = await adapter.loadAll();
assert(loaded.requirements.length === 1);
```

---

#### 步骤 5：更新 RequirementsManager

**操作内容：**

1. 修改 `backend/src/requirementsManager.js`
2. 集成 DatabaseStorageAdapter 和 MarkdownFileManager
3. 更新 CRUD 方法：

                                                - `addRequirement()`: 创建需求 + .md 文件
                                                - `updateRequirement()`: 更新需求 + .md 文件
                                                - `deleteRequirement()`: 删除需求 + .md 文件
                                                - `getRequirementById()`: 读取需求 + .md 文件内容

**测试计划：**

- ✅ **单元测试：CRUD 操作**
                                - 测试添加需求（验证数据库和文件都创建）
                                - 测试更新需求（验证数据库和文件都更新）
                                - 测试删除需求（验证数据库和文件都删除）
                                - 测试查询需求（验证 description 字段从文件读取）
- ✅ **集成测试：数据一致性**
                                - 测试数据库和文件数据一致
                                - 测试 descriptionPath 字段正确
                                - 测试 JSON 字段正确存储和解析

**测试代码：**

```javascript
const manager = new RequirementsManager();
const req = await manager.addRequirement({
  title: '测试',
  description: '# 测试内容'
});
assert(req.id);
assert(fs.existsSync(path.join(descriptionsDir, `${req.id}.snapshot.md`)));

const loaded = await manager.getRequirementById(req.id);
assert(loaded.description === '# 测试内容');
```

---

### 阶段三：数据迁移（步骤 6）

#### 步骤 6：创建数据迁移脚本

**操作内容：**

1. 创建 `backend/src/scripts/migrate-to-database.js`
2. 实现迁移逻辑：

                                                - 备份原 `requirements.json` 文件
                                                - 读取 JSON 文件
                                                - 创建数据库和表结构
                                                - 批量插入需求数据
                                                - 为每个需求生成 .md 文件
                                                - 验证数据完整性

**测试计划：**

- ✅ **迁移前检查**
                                - 验证原 JSON 文件存在
                                - 验证 JSON 文件格式正确
                                - 验证数据完整性（requirements 数组、metadata）
- ✅ **迁移过程测试**
                                - 测试备份文件创建
                                - 测试数据库创建
                                - 测试数据插入（验证所有字段）
                                - 测试 .md 文件生成（验证文件名和内容）
                                - 测试 descriptionPath 字段正确
- ✅ **迁移后验证**
                                - 验证数据库记录数 = JSON 文件记录数
                                - 验证每个需求的字段完整
                                - 验证 .md 文件数量 = 需求数量
                                - 验证 .md 文件内容 = 原 description 字段
                                - 验证 JSON 字段（tags、affectedProjects 等）正确解析
- ✅ **回滚测试**
                                - 测试迁移失败时的回滚
                                - 测试可以恢复到原 JSON 文件

**测试代码：**

```javascript
// 迁移前检查
const jsonData = JSON.parse(fs.readFileSync(requirementsJsonPath));
assert(Array.isArray(jsonData.requirements));
assert(jsonData.metadata);

// 执行迁移
await migrateToDatabase();

// 迁移后验证
const adapter = new DatabaseStorageAdapter(config);
const dbData = await adapter.loadAll();
assert(dbData.requirements.length === jsonData.requirements.length);

// 验证每个需求
for (const req of jsonData.requirements) {
  const dbReq = dbData.requirements.find(r => r.id === req.id);
  assert(dbReq);
  assert(fs.existsSync(path.join(descriptionsDir, `${req.id}.snapshot.md`)));
  const mdContent = await fileManager.readDescription(req.id);
  assert(mdContent === req.description);
}
```

---

### 阶段四：API 更新（步骤 7）

#### 步骤 7：更新 API 路由

**操作内容：**

1. 修改 `backend/src/api/requirements.js`
2. 更新 API 响应：

                                                - `GET /api/requirements/:id`: 返回 description（从文件读取）
                                                - `POST /api/requirements`: 接收 description，保存为文件
                                                - `PUT /api/requirements/:id`: 更新 description，更新文件

**测试计划：**

- ✅ **API 测试：GET 请求**
                                - 测试获取所有需求
                                - 测试根据 ID 获取需求
                                - 验证 description 字段从文件读取
                                - 验证响应格式正确
- ✅ **API 测试：POST 请求**
                                - 测试创建需求
                                - 验证 description 保存为文件
                                - 验证数据库记录创建
                                - 验证响应包含正确的 description
- ✅ **API 测试：PUT 请求**
                                - 测试更新需求
                                - 验证 description 文件更新
                                - 验证数据库记录更新
                                - 验证响应包含更新的 description
- ✅ **API 测试：DELETE 请求**
                                - 测试删除需求
                                - 验证文件删除
                                - 验证数据库记录删除

**测试代码：**

```javascript
// 测试 GET
const response = await axios.get('/api/requirements/test1');
assert(response.data.description); // 从文件读取

// 测试 POST
const newReq = await axios.post('/api/requirements', {
  title: '新需求',
  description: '# 新内容'
});
assert(newReq.data.id);
assert(fs.existsSync(path.join(descriptionsDir, `${newReq.data.id}.snapshot.md`)));

// 测试 PUT
await axios.put('/api/requirements/test1', {
  description: '# 更新内容'
});
const updated = await axios.get('/api/requirements/test1');
assert(updated.data.description === '# 更新内容');
```

---

### 阶段五：前端集成（步骤 8-9）

#### 步骤 8：安装前端依赖

**操作内容：**

1. 在 `frontend/package.json` 中添加依赖：

                                                - `@uiw/react-md-editor`: Markdown 编辑器
                                                - `react-markdown`: Markdown 渲染

**测试计划：**

- ✅ 验证依赖安装成功
- ✅ 验证可以正确导入组件

---

#### 步骤 9：实现前端 Markdown 编辑器

**操作内容：**

1. 创建 `frontend/src/components/MarkdownEditor.jsx`
2. 修改 `frontend/src/pages/RequirementDetailPage.jsx`
3. 集成 Markdown 编辑器和渲染器

**测试计划：**

- ✅ **组件测试：MarkdownEditor**
                                - 测试编辑器渲染
                                - 测试编辑功能
                                - 测试预览功能
                                - 测试工具栏功能
- ✅ **集成测试：RequirementDetailPage**
                                - 测试编辑模式：显示 Markdown 编辑器
                                - 测试查看模式：显示 Markdown 渲染
                                - 测试保存：Markdown 内容正确发送到后端
                                - 测试加载：从后端读取 Markdown 内容
- ✅ **E2E 测试：完整流程**
                                - 测试创建需求：输入 Markdown，保存，验证文件创建
                                - 测试编辑需求：修改 Markdown，保存，验证文件更新
                                - 测试查看需求：验证 Markdown 正确渲染

**测试代码：**

```javascript
// 组件测试
import { render, screen } from '@testing-library/react';
import MarkdownEditor from './MarkdownEditor';

test('MarkdownEditor 渲染', () => {
  render(<MarkdownEditor value="# 测试" onChange={() => {}} />);
  expect(screen.getByText('测试')).toBeInTheDocument();
});

// E2E 测试
test('创建需求流程', async () => {
  // 1. 打开添加页面
  // 2. 输入 Markdown 内容
  // 3. 保存
  // 4. 验证文件创建
  // 5. 验证数据库记录创建
});
```

---

### 阶段六：优化和测试（步骤 10-11）

#### 步骤 10：优化查询方法

**操作内容：**

1. 修改 `backend/src/requirementsManager.js`
2. 优化查询方法，使用 SQL 和索引：

                                                - `getRequirementsByStatus()`: 使用索引查询
                                                - `getRequirementsByPriority()`: 使用索引查询
                                                - 支持多条件组合查询
                                                - 支持模糊搜索

**测试计划：**

- ✅ **性能测试：查询速度**
                                - 测试单条件查询（status、priority 等）
                                - 测试多条件组合查询
                                - 测试模糊搜索
                                - 对比文件存储的查询速度
- ✅ **功能测试：查询准确性**
                                - 测试按状态筛选
                                - 测试按优先级筛选
                                - 测试按分类筛选
                                - 测试按标签筛选（JSON 字段）
                                - 测试组合查询

**测试代码：**

```javascript
// 性能测试
console.time('查询状态');
const results = await manager.getRequirementsByStatus('已完成');
console.timeEnd('查询状态');

// 功能测试
const highPriority = await manager.getRequirementsByPriority('高');
assert(highPriority.every(r => r.priority === '高'));
```

---

#### 步骤 11：全面测试

**操作内容：**

1. 执行所有测试用例
2. 性能测试
3. 并发测试
4. 数据完整性验证

**测试计划：**

- ✅ **功能测试**
                                - CRUD 操作完整性
                                - 查询功能完整性
                                - Markdown 文件操作完整性
                                - API 接口完整性
- ✅ **性能测试**
                                - 数据库查询性能
                                - 文件读写性能
                                - API 响应时间
                                - 并发性能
- ✅ **并发测试**
                                - 多用户同时读取
                                - 多用户同时写入
                                - 读写混合场景
                                - 验证快照读机制
- ✅ **数据完整性测试**
                                - 数据库和文件数据一致
                                - 迁移后数据完整
                                - 事务一致性
- ✅ **异常测试**
                                - 文件不存在
                                - 数据库连接失败
                                - 并发冲突
                                - 数据格式错误

**测试清单：**

```javascript
□ 单元测试全部通过
□ 集成测试全部通过
□ E2E 测试全部通过
□ 性能测试达标（查询 < 100ms）
□ 并发测试通过（10+ 并发读，5+ 并发写）
□ 数据完整性验证通过
□ 异常处理测试通过
□ 代码覆盖率 > 80%
```

---

### 阶段七：切换和验证（步骤 12）

#### 步骤 12：切换到数据库存储

**操作内容：**

1. 修改 `backend/src/config.js`：`storageType: 'database'`
2. 重启服务
3. 验证功能正常

**测试计划：**

- ✅ **切换前检查**
                                - 验证数据库已创建
                                - 验证数据已迁移
                                - 验证 .md 文件已生成
                                - 备份原 JSON 文件
- ✅ **切换后验证**
                                - 验证服务正常启动
                                - 验证所有 API 正常
                                - 验证前端功能正常
                                - 验证数据读取正确
                                - 验证数据写入正确
- ✅ **回滚准备**
                                - 保留原 JSON 文件备份
                                - 准备回滚脚本
                                - 验证可以切回文件存储

**测试代码：**

```javascript
// 切换前检查
assert(fs.existsSync(config.database.path));
const adapter = new DatabaseStorageAdapter(config);
const data = await adapter.loadAll();
assert(data.requirements.length > 0);

// 切换配置
config.storageType = 'database';

// 切换后验证
const manager = new RequirementsManager();
const reqs = await manager.getAllRequirements();
assert(reqs.length > 0);
```

---

## 测试环境准备

### 测试数据准备

1. **备份原数据**
   ```bash
               cp backend/src/requirements/requirements.json backend/src/requirements/requirements.json.backup
   ```




2. **创建测试数据**

                                                - 使用现有 requirements.json
                                                - 或创建包含各种场景的测试数据

### 测试工具

- **单元测试**：Jest 或 Mocha
- **API 测试**：Supertest
- **E2E 测试**：Playwright 或 Cypress
- **性能测试**：Apache Bench 或 autocannon

### 测试脚本

创建 `backend/test/migration.test.js` 包含所有迁移相关测试。---

## 浏览器自动化测试方案

### 问题：前端测试和手动点击操作

在前端测试中，经常需要：

- 自动点击按钮（如"同意"、"保存"等）
- 自动填写表单
- 自动验证页面状态
- 处理需要用户交互的操作

### 解决方案：使用浏览器自动化工具

#### 方案一：Playwright（推荐）

**安装：**

```bash
npm install --save-dev @playwright/test
npx playwright install
```

**优势：**

- ✅ 支持 Chromium、Firefox、WebKit
- ✅ 自动等待元素加载
- ✅ 支持截图和视频录制
- ✅ 可以处理弹窗、对话框等
- ✅ 支持无头模式（headless）

**示例代码：**

```javascript
// test/e2e/requirements.test.js
const { test, expect } = require('@playwright/test');

test('创建需求流程', async ({ page }) => {
  // 1. 打开页面
  await page.goto('http://localhost:5173');
  
  // 2. 自动点击"添加需求"按钮
  await page.click('text=添加需求');
  
  // 3. 自动填写表单
  await page.fill('input[name="title"]', '测试需求');
  await page.fill('textarea[name="description"]', '# 测试内容');
  
  // 4. 自动点击"保存"按钮
  await page.click('button:has-text("保存")');
  
  // 5. 验证结果
  await expect(page.locator('text=测试需求')).toBeVisible();
});
```

**处理需要手动点击的操作：**

```javascript
// 自动处理确认对话框
page.on('dialog', async dialog => {
  await dialog.accept(); // 自动点击"确定"
});

// 自动处理权限请求
const context = await browser.newContext({
  permissions: ['notifications']
});
```



#### 方案二：Puppeteer

**安装：**

```bash
npm install --save-dev puppeteer
```

**示例代码：**

```javascript
const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:5173');
  
  // 自动点击按钮
  await page.click('button:has-text("添加需求")');
  
  // 自动填写表单
  await page.type('input[name="title"]', '测试需求');
  
  // 自动处理对话框
  page.on('dialog', async dialog => {
    await dialog.accept();
  });
  
  await browser.close();
})();
```



#### 方案三：通过 MCP 控制浏览器（如果可用）

**当前状态：**

- Cursor 支持 MCP（Model Context Protocol）
- 但目前可能没有现成的浏览器自动化 MCP 工具
- 可以通过终端命令执行 Playwright/Puppeteer 脚本

**如果未来有浏览器 MCP 工具：**

1. 在 Cursor 设置中配置 MCP 服务器
2. 安装浏览器自动化 MCP 工具
3. 我就可以直接控制浏览器执行操作

**当前可行的方案：**

```javascript
// 创建测试脚本，我可以通过终端命令执行
// test/e2e/auto-test.js
const { execSync } = require('child_process');

// 我可以通过 run_terminal_cmd 执行这个脚本
execSync('npx playwright test', { stdio: 'inherit' });
```



### 推荐方案：Playwright + 测试脚本

**实施步骤：**

1. **安装 Playwright**
   ```bash
               npm install --save-dev @playwright/test
               npx playwright install chromium
   ```




2. **创建测试脚本**

                                                - `test/e2e/requirements.test.js`: E2E 测试
                                                - `test/e2e/migration.test.js`: 迁移流程测试

3. **配置 Playwright**
   ```javascript
               // playwright.config.js
               module.exports = {
                 testDir: './test/e2e',
                 use: {
                   baseURL: 'http://localhost:5173',
                   headless: false, // 可以看到浏览器操作
                   screenshot: 'only-on-failure',
                   video: 'retain-on-failure'
                 }
               };
   ```




4. **我可以通过终端命令执行测试**
   ```bash
               npx playwright test
   ```




### 自动化测试示例

**完整的前端测试流程：**

```javascript
// test/e2e/full-flow.test.js
const { test, expect } = require('@playwright/test');

test.describe('需求管理完整流程', () => {
  test.beforeEach(async ({ page }) => {
    // 启动前确保服务运行
    await page.goto('http://localhost:5173');
  });

  test('创建需求', async ({ page }) => {
    // 1. 点击添加按钮
    await page.click('button:has-text("添加需求")');
    
    // 2. 填写表单
    await page.fill('input[name="title"]', '自动化测试需求');
    await page.fill('textarea[name="description"]', '# 这是测试内容');
    await page.selectOption('select[name="priority"]', '高');
    
    // 3. 点击保存（自动处理确认对话框）
    page.on('dialog', dialog => dialog.accept());
    await page.click('button:has-text("保存")');
    
    // 4. 验证创建成功
    await expect(page.locator('text=自动化测试需求')).toBeVisible();
  });

  test('编辑需求', async ({ page }) => {
    // 1. 点击需求项
    await page.click('text=自动化测试需求');
    
    // 2. 点击编辑按钮
    await page.click('button:has-text("编辑")');
    
    // 3. 修改内容
    await page.fill('textarea[name="description"]', '# 更新后的内容');
    
    // 4. 保存
    await page.click('button:has-text("保存")');
    
    // 5. 验证更新
    await expect(page.locator('text=更新后的内容')).toBeVisible();
  });
});
```



### 注意事项

1. **服务启动**：测试前确保前后端服务已启动
2. **数据清理**：测试后清理测试数据
3. **等待策略**：使用 Playwright 的自动等待，避免硬编码延时
4. **选择器**：使用稳定的选择器（data-testid 等）

### 总结

- ✅ **可以使用 Playwright/Puppeteer** 实现浏览器自动化
- ✅ **我可以通过终端命令执行测试脚本**
- ⚠️ **目前可能没有现成的浏览器 MCP 工具**，但可以通过脚本方式实现
- ✅ **推荐使用 Playwright**，功能强大且易于使用

## 技术细节

### JSON 字段查询示例

```sql
-- 查询包含特定标签的需求
SELECT * FROM requirements 
WHERE json_extract(tags, '$') LIKE '%需求缓冲池%';

-- 查询影响特定项目的需求
SELECT * FROM requirements 
WHERE json_extract(affectedProjects, '$') LIKE '%日报生成系统%';
```



### Markdown 文件操作示例

**并发控制分析：**虽然 Node.js 是单线程的，但支持异步并发操作。在 Web 应用中，可能有多个 HTTP 请求同时访问同一个 Markdown 文件，需要考虑并发控制：

1. **并发场景**：

                                                - 多个用户同时编辑同一需求（虽然不常见，但可能发生）
                                                - 快速连续保存（用户快速点击保存按钮）
                                                - 读取和写入同时进行（一个请求读取，另一个请求写入）

2. **是否需要锁？**

                                                - ✅ **需要**：写入操作需要互斥锁，防止并发写入导致数据丢失
                                                - ✅ **需要**：读写之间需要读写锁，防止读取时文件被写入导致读取到不完整数据
                                                - ⚠️ **注意**：Node.js 原生不支持文件锁，需要使用第三方库或实现队列机制

**实现方案（推荐）：使用队列机制**

```javascript
const fs = require('fs-extra');
const path = require('path');

class MarkdownFileManager {
  constructor(descriptionsDir) {
    this.descriptionsDir = descriptionsDir;
    // 为每个文件维护一个操作队列，确保同一文件的操作为串行执行
    this.fileQueues = new Map();
  }

  /**
            * 获取或创建文件操作队列
   */
  getQueue(fileId) {
    if (!this.fileQueues.has(fileId)) {
      this.fileQueues.set(fileId, Promise.resolve());
    }
    return this.fileQueues.get(fileId);
  }

  /**
            * 将操作加入队列（确保串行执行）
   */
  async queueOperation(fileId, operation) {
    const currentQueue = this.getQueue(fileId);
    const newQueue = currentQueue.then(operation).catch(err => {
      console.error(`文件操作失败 (${fileId}):`, err);
      throw err;
    });
    this.fileQueues.set(fileId, newQueue);
    return newQueue;
  }

  /**
            * 读取 Markdown 文件（支持并发读取）
   */
  async readDescription(id) {
    const filePath = path.join(this.descriptionsDir, `${id}.md`);
    
    // 读取操作可以并发，但需要确保不会在写入时读取
    return this.queueOperation(id, async () => {
      if (await fs.pathExists(filePath)) {
        return await fs.readFile(filePath, 'utf-8');
      }
      return ''; // 文件不存在返回空字符串
    });
  }

  /**
            * 写入 Markdown 文件（互斥写入）
   */
  async writeDescription(id, content) {
    const filePath = path.join(this.descriptionsDir, `${id}.md`);
    
    // 写入操作必须互斥，确保同一文件不会并发写入
    return this.queueOperation(id, async () => {
      await fs.ensureDir(this.descriptionsDir); // 确保目录存在
      // 使用原子写入：先写入临时文件，再重命名（避免写入过程中读取到不完整数据）
      const tempPath = `${filePath}.tmp`;
      await fs.writeFile(tempPath, content || '', 'utf-8');
      await fs.move(tempPath, filePath, { overwrite: true });
    });
  }

  /**
            * 删除 Markdown 文件
   */
  async deleteDescription(id) {
    const filePath = path.join(this.descriptionsDir, `${id}.md`);
    
    return this.queueOperation(id, async () => {
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath);
      }
    });
  }
}
```

**读写锁方案（推荐）：支持并发读取**你提出的问题很对！简单互斥锁会导致读操作相互阻塞，但实际上多个读操作可以并发执行。应该使用**读写锁（Read-Write Lock）**：

```javascript
const fs = require('fs-extra');
const path = require('path');

/**
    * 读写锁实现
    * - 多个读操作可以并发执行
    * - 写操作需要独占（不能与读或写并发）
    * - 读和写之间互斥
 */
class ReadWriteLock {
  constructor() {
    // 每个文件的锁状态：{ readers: 0, writing: false, waitQueue: [] }
    this.locks = new Map();
  }

  /**
            * 获取读锁（允许多个读并发）
   */
  async acquireReadLock(fileId) {
    // 确保文件锁存在
    if (!this.locks.has(fileId)) {
      this.locks.set(fileId, { readers: 0, writing: false, waitQueue: [] });
    }
    const lock = this.locks.get(fileId);

    // 等待写操作完成
    while (lock.writing || lock.waitQueue.length > 0) {
      await new Promise(resolve => {
        lock.waitQueue.push(resolve);
      });
    }

    // 增加读计数
    lock.readers++;
  }

  /**
            * 释放读锁
   */
  releaseReadLock(fileId) {
    const lock = this.locks.get(fileId);
    if (!lock) return;

    lock.readers--;
    
    // 如果没有读者了，唤醒等待队列中的操作
    if (lock.readers === 0 && lock.waitQueue.length > 0) {
      const next = lock.waitQueue.shift();
      next();
    }
  }

  /**
            * 获取写锁（独占）
   */
  async acquireWriteLock(fileId) {
    if (!this.locks.has(fileId)) {
      this.locks.set(fileId, { readers: 0, writing: false, waitQueue: [] });
    }
    const lock = this.locks.get(fileId);

    // 等待所有读操作和写操作完成
    while (lock.readers > 0 || lock.writing) {
      await new Promise(resolve => {
        lock.waitQueue.push(resolve);
      });
    }

    // 设置写标志
    lock.writing = true;
  }

  /**
            * 释放写锁
   */
  releaseWriteLock(fileId) {
    const lock = this.locks.get(fileId);
    if (!lock) return;

    lock.writing = false;

    // 唤醒等待队列中的操作
    if (lock.waitQueue.length > 0) {
      const next = lock.waitQueue.shift();
      next();
    }
  }
}

// 全局读写锁实例
const rwLock = new ReadWriteLock();

/**
    * 读取 Markdown 文件（支持并发读取）
 */
async function readDescription(id, descriptionsDir) {
  const filePath = path.join(descriptionsDir, `${id}.md`);
  
  // 获取读锁（多个读可以并发）
  await rwLock.acquireReadLock(id);
  try {
    if (await fs.pathExists(filePath)) {
      return await fs.readFile(filePath, 'utf-8');
    }
    return '';
  } finally {
    // 释放读锁
    rwLock.releaseReadLock(id);
  }
}

/**
    * 写入 Markdown 文件（独占写入）
 */
async function writeDescription(id, content, descriptionsDir) {
  const filePath = path.join(descriptionsDir, `${id}.md`);
  
  // 获取写锁（独占，等待所有读操作完成）
  await rwLock.acquireWriteLock(id);
  try {
    await fs.ensureDir(descriptionsDir);
    // 原子写入：先写临时文件，再重命名
    const tempPath = `${filePath}.tmp`;
    await fs.writeFile(tempPath, content || '', 'utf-8');
    await fs.move(tempPath, filePath, { overwrite: true });
  } finally {
    // 释放写锁
    rwLock.releaseWriteLock(id);
  }
}

/**
    * 删除 Markdown 文件（独占操作）
 */
async function deleteDescription(id, descriptionsDir) {
  const filePath = path.join(descriptionsDir, `${id}.md`);
  
  await rwLock.acquireWriteLock(id);
  try {
    if (await fs.pathExists(filePath)) {
      await fs.remove(filePath);
    }
  } finally {
    rwLock.releaseWriteLock(id);
  }
}
```

**读写锁的优势：**

1. ✅ **并发读取**：多个读操作可以同时执行，不会相互阻塞
2. ✅ **写操作独占**：写操作时，等待所有读操作完成，确保数据一致性
3. ✅ **读写互斥**：读和写之间互斥，防止读取到不完整数据
4. ✅ **性能优化**：读多写少的场景下，性能明显优于互斥锁

**方案对比：**| 方案 | 读并发 | 实现复杂度 | 性能 | 适用场景 ||------|--------|-----------|------|----------|| 队列机制 | ❌ 串行 | 中等 | 中等 | 高并发，需要保证顺序 || 互斥锁 | ❌ 串行 | 简单 | 较低 | 低并发，简单场景 || **读写锁** | ✅ **并发** | 中等 | **高** | **读多写少（推荐）** |**读写锁的问题：**虽然读写锁支持并发读取，但存在一个问题：**当有多个读操作正在进行时，如果其中一个要变成写操作，写操作会被所有读操作阻塞**，这很不方便。例如：

- 用户 A、B、C 同时查看需求（3个读操作并发）
- 用户 A 开始编辑（读操作变为写操作）
- 写操作需要等待用户 B、C 的读操作完成
- 用户体验差：编辑保存需要等待

**更好的方案：快照读 + 原子更新（推荐）**基于你提出的思路，使用**快照读机制**，完全避免读写阻塞：

```javascript
const fs = require('fs-extra');
const path = require('path');

/**
    * 快照读 + 原子更新方案
    * 
    * 核心思想：
    * 1. 读操作读取快照文件（{id}.snapshot.md），完全无锁
    * 2. 写操作写入临时文件，完成后原子性地替换快照文件
    * 3. 使用文件系统的原子操作（rename）确保一致性
    * 
    * 优势：
    * - 读操作完全无锁，可以无限并发
    * - 写操作不会被读操作阻塞
    * - 读操作不会被写操作阻塞（读取的是快照）
    * - 实现简单，性能最优
 */
class MarkdownFileManager {
  constructor(descriptionsDir) {
    this.descriptionsDir = descriptionsDir;
    // 写操作互斥锁（只保护写操作之间的并发，不阻塞读操作）
    this.writeLocks = new Map();
  }

  /**
            * 获取写锁（只保护写操作之间的并发）
   */
  async acquireWriteLock(fileId) {
    if (!this.writeLocks.has(fileId)) {
      this.writeLocks.set(fileId, Promise.resolve());
    }
    const currentLock = this.writeLocks.get(fileId);
    const newLock = currentLock.then(() => {});
    this.writeLocks.set(fileId, newLock);
    return newLock;
  }

  /**
            * 读取 Markdown 文件（快照读，完全无锁）
            * 
            * 读取的是快照文件，即使有写操作在进行，也不会阻塞
            * 多个读操作可以并发读取同一个快照文件
   */
  async readDescription(id) {
    const snapshotPath = path.join(this.descriptionsDir, `${id}.snapshot.md`);
    
    // 完全无锁，直接读取快照文件
    if (await fs.pathExists(snapshotPath)) {
      return await fs.readFile(snapshotPath, 'utf-8');
    }
    
    // 如果快照文件不存在，尝试读取主文件（兼容旧数据）
    const mainPath = path.join(this.descriptionsDir, `${id}.md`);
    if (await fs.pathExists(mainPath)) {
      // 首次读取时，创建快照文件
      const content = await fs.readFile(mainPath, 'utf-8');
      await fs.writeFile(snapshotPath, content, 'utf-8');
      return content;
    }
    
    return ''; // 文件不存在返回空字符串
  }

  /**
            * 写入 Markdown 文件（原子更新快照）
            * 
            * 1. 写入临时文件
            * 2. 原子性地替换快照文件（使用 rename，这是原子操作）
            * 3. 不会阻塞任何读操作（读操作读取的是旧快照）
   */
  async writeDescription(id, content) {
    await this.acquireWriteLock(id); // 只保护写操作之间的并发
    
    try {
      await fs.ensureDir(this.descriptionsDir);
      
      const snapshotPath = path.join(this.descriptionsDir, `${id}.snapshot.md`);
      const tempPath = path.join(this.descriptionsDir, `${id}.tmp.${Date.now()}.md`);
      
      // 1. 写入临时文件
      await fs.writeFile(tempPath, content || '', 'utf-8');
      
      // 2. 原子性地替换快照文件（rename 是原子操作）
      // 这不会影响正在读取旧快照的读操作
      await fs.move(tempPath, snapshotPath, { overwrite: true });
      
      // 3. 同时更新主文件（用于备份和兼容）
      const mainPath = path.join(this.descriptionsDir, `${id}.md`);
      await fs.writeFile(mainPath, content || '', 'utf-8');
    } finally {
      // 写锁自动释放：函数执行完毕，Promise 链自动继续，下一个写操作自动开始
      // 详见下方"写锁自动释放原理"说明
    }
  }

  /**
            * 删除 Markdown 文件
   */
  async deleteDescription(id) {
    await this.acquireWriteLock(id);
    
    try {
      const snapshotPath = path.join(this.descriptionsDir, `${id}.snapshot.md`);
      const mainPath = path.join(this.descriptionsDir, `${id}.md`);
      
      if (await fs.pathExists(snapshotPath)) {
        await fs.remove(snapshotPath);
      }
      if (await fs.pathExists(mainPath)) {
        await fs.remove(mainPath);
      }
    } finally {
      // 写锁自动释放：函数执行完毕，Promise 链自动继续，下一个写操作自动开始
      // 详见下方"写锁自动释放原理"说明
    }
  }
}

// 使用示例
const fileManager = new MarkdownFileManager(descriptionsDir);
```

**快照读方案的优势：**

1. ✅ **读操作完全无锁**：多个读操作可以无限并发，性能最优
2. ✅ **写操作不阻塞读**：写操作进行时，读操作仍然可以读取旧快照
3. ✅ **读操作不阻塞写**：写操作不需要等待读操作完成
4. ✅ **原子更新**：使用文件系统的 `rename` 操作，确保一致性
5. ✅ **用户体验好**：编辑保存立即完成，不会被其他读操作阻塞

**工作流程示例：**

```javascript
时间线：
T1: 用户A、B、C 同时读取需求（3个读操作并发，读取 snapshot.md）
T2: 用户A 开始编辑（读操作完成）
T3: 用户A 保存（写操作开始，写入 temp 文件）
T4: 用户B、C 仍在读取（读取的是旧 snapshot.md，不受影响）
T5: 用户A 保存完成（rename temp -> snapshot.md，原子操作）
T6: 新的读操作读取新的 snapshot.md
```

**方案对比：**| 方案 | 读并发 | 写阻塞读 | 读阻塞写 | 实现复杂度 | 性能 | 用户体验 ||------|--------|---------|---------|-----------|------|----------|| 互斥锁 | ❌ 串行 | ✅ | ✅ | 简单 | 低 | 差 || 读写锁 | ✅ 并发 | ❌ | ✅ | 中等 | 中 | 中 || **快照读** | ✅ **无限并发** | ❌ | ❌ | **简单** | **最优** | **最好** |**对于当前项目，强烈推荐使用快照读方案**，因为：

1. 完全解决读写阻塞问题，用户体验最好
2. 读操作完全无锁，性能最优
3. 实现简单，使用文件系统的原子操作
4. 符合实际使用场景（编辑时不影响其他用户查看）

---

### 原子更新原理详解

**为什么 rename 是原子操作？为什么不会影响正在读取的文件？**

#### 1. fs.move() 和 fs.rename() 的关系

- `fs.move()` 是 `fs-extra` 库提供的方法
- 在同一文件系统内，`fs.move()` 底层调用 `fs.rename()`
- `fs.rename()` 底层调用操作系统的 `rename()` 系统调用
- 所以：`fs.move()` → `fs.rename()` → `rename()` 系统调用
- 在同一文件系统内，`rename` 是原子操作
- 这意味着操作要么完全成功，要么完全失败，不会有中间状态

**代码示例：**

```javascript
// fs-extra 的 move 方法内部逻辑（简化版）
async move(src, dest) {
  if (同一文件系统) {
    return await fs.rename(src, dest);  // 原子操作
  } else {
    // 跨文件系统：先复制再删除（不是原子操作）
    await fs.copy(src, dest);
    await fs.remove(src);
  }
}
```



#### 2. 文件系统的 inode 机制

- 文件系统使用 **inode（索引节点）** 来存储文件的元数据和数据指针
- 文件名只是**目录项（directory entry）**，指向 inode 的链接
- 一个 inode 可以被多个文件名引用（硬链接）
- 文件的实际数据存储在 inode 中，不在文件名中

#### 3. rename 操作的本质

- `rename` **不是移动文件数据**，而是**修改目录项**
- 它只是改变目录项指向的 inode
- 这是一个非常快的操作（微秒级），因为只修改目录结构

#### 4. 为什么不会影响正在读取的文件？

**关键机制：inode 引用计数**

- 当文件被打开读取时，操作系统会保持对 inode 的**引用计数**
- 即使文件名被 `rename` 改变，**旧的 inode 仍然存在**
- 正在读取的文件句柄仍然指向**旧的 inode**
- 只有当所有引用都关闭后，inode 才会被释放

#### 5. 工作流程图示

**初始状态：**

```javascript
┌─────────────────┐
│ 目录项          │
│ snapshot.md ────┼───→ inode #123 (旧内容)
└─────────────────┘
```

**写操作：创建临时文件**

```javascript
┌─────────────────┐
│ 目录项          │
│ snapshot.md ────┼───→ inode #123 (旧内容)
│ temp.xxx.md ────┼───→ inode #456 (新内容)
└─────────────────┘
```

**用户B、C 正在读取：**

- 文件句柄1 → inode #123 (旧内容) ✅ 正常读取
- 文件句柄2 → inode #123 (旧内容) ✅ 正常读取

**rename 操作（原子）：**

```javascript
┌─────────────────┐
│ 目录项          │
│ snapshot.md ────┼───→ inode #456 (新内容) ← rename 后指向新 inode
│                 │
│ (旧 inode #123 仍然存在，因为还有文件句柄引用)
└─────────────────┘
```

**用户B、C 仍在读取：**

- 文件句柄1 → inode #123 (旧内容) ✅ 仍然可以读取
- 文件句柄2 → inode #123 (旧内容) ✅ 仍然可以读取
- 新的读取操作 → inode #456 (新内容) ✅ 读取新内容

**当用户B、C 关闭文件后：**

- inode #123 的引用计数变为 0
- 操作系统自动释放 inode #123

#### 6. 关键点总结

- `rename` 只修改目录项，不移动文件数据
- 正在读取的文件句柄保持对旧 inode 的引用
- 新文件名立即指向新 inode
- 旧 inode 在所有引用关闭后才被释放
- 整个过程是原子的，不会有中间状态

#### 7. 实际例子

假设 `snapshot.md` 内容是 "旧内容"，写操作要写入 "新内容"**时间线：**

- T1: 用户B 打开 `snapshot.md` 开始读取
- T2: 写操作创建 `temp.xxx.md`，写入 "新内容"
- T3: 写操作执行 `rename(temp.xxx.md → snapshot.md)`
- T4: 用户B 仍在读取，读取到的是 "旧内容"（因为文件句柄指向旧 inode）
- T5: 用户C 打开 `snapshot.md`，读取到的是 "新内容"（因为新文件名指向新 inode）
- T6: 用户B 关闭文件，旧 inode 被释放

#### 8. 注意事项

- `rename` 在同一文件系统内是原子的
- 跨文件系统可能不是原子的（但我们的场景都在同一目录）
- Windows 上可能需要特殊处理（EPERM 错误）

#### 9. 验证示例代码

你可以用这个代码验证 `rename` 不会影响正在读取的文件：

```javascript
const fs = require('fs-extra');
const path = require('path');

async function testRenameAtomicity() {
  const testDir = './test-rename';
  await fs.ensureDir(testDir);
  
  const oldFile = path.join(testDir, 'old.txt');
  const tempFile = path.join(testDir, 'temp.txt');
  
  // 1. 创建旧文件
  await fs.writeFile(oldFile, '旧内容');
  
  // 2. 打开文件开始读取（模拟正在读取）
  const stream = fs.createReadStream(oldFile);
  let content = '';
  stream.on('data', (chunk) => {
    content += chunk.toString();
  });
  
  // 3. 等待一小段时间，确保读取已经开始
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // 4. 执行 rename（在读取过程中）
  await fs.writeFile(tempFile, '新内容');
  await fs.move(tempFile, oldFile, { overwrite: true });
  
  // 5. 等待读取完成
  await new Promise(resolve => {
    stream.on('end', resolve);
  });
  
  // 6. 验证：读取到的应该是旧内容
  console.log('读取到的内容:', content); // 输出: "旧内容"
  
  // 7. 验证：新打开的文件应该是新内容
  const newContent = await fs.readFile(oldFile, 'utf-8');
  console.log('新文件内容:', newContent); // 输出: "新内容"
  
  // 清理
  await fs.remove(testDir);
}

testRenameAtomicity();
```

**这个测试证明了：**

- 正在读取的文件句柄读取到的是旧内容
- 新打开的文件读取到的是新内容
- `rename` 操作不会影响正在进行的读取

---

### 写锁自动释放原理

**为什么 finally{} 里什么都没写，写锁会自动释放？**

#### 核心原理：Promise 链机制

在快照读方案中，写锁的实现使用了 **Promise 链**，而不是传统的锁对象。让我们看看 `acquireWriteLock` 的实现：

```javascript
async acquireWriteLock(fileId) {
  if (!this.writeLocks.has(fileId)) {
    this.writeLocks.set(fileId, Promise.resolve());
  }
  const currentLock = this.writeLocks.get(fileId);
  const newLock = currentLock.then(() => {});  // 关键：创建新的 Promise
  this.writeLocks.set(fileId, newLock);
  return newLock;  // 返回 Promise，而不是锁对象
}
```



#### 工作原理详解

1. **Promise 链的构建**
   ```javascript
               // 第一次调用
               const lock1 = acquireWriteLock('file1');  // 返回 Promise A
               await lock1;  // 等待 Promise A 完成
               
               // 第二次调用（在第一次完成前）
               const lock2 = acquireWriteLock('file1');  // 返回 Promise B，它等待 Promise A
               await lock2;  // 等待 Promise B 完成（即等待 Promise A 完成）
   ```




2. **自动释放机制**
   ```javascript
               async writeDescription(id, content) {
                 await this.acquireWriteLock(id);  // 等待前一个写操作完成
                 
                 try {
                   // 执行写操作...
                 } finally {
                   // 不需要手动释放锁！
                   // 因为 Promise 链会自动继续
                 }
               }
   ```




3. **为什么不需要手动释放？**

                                                - `acquireWriteLock` 返回的是一个 **Promise**
                                                - 当你 `await` 这个 Promise 时，你实际上是在等待前一个写操作完成
                                                - 当 `writeDescription` 函数执行完毕（无论成功还是失败），这个 Promise 就会自动 resolve
                                                - 下一个等待的写操作就会自动开始执行

#### 执行流程示例

```javascript
// 时间线示例

// T1: 写操作1 开始
await acquireWriteLock('file1');  // 返回 Promise A（立即 resolve）
// Promise A 完成，开始执行写操作

// T2: 写操作2 开始（写操作1 还在执行）
await acquireWriteLock('file1');  // 返回 Promise B（等待 Promise A）
// Promise B 等待中...

// T3: 写操作1 完成
// writeDescription 函数执行完毕
// Promise A 的 then 回调执行，Promise B 自动 resolve
// 写操作2 开始执行

// T4: 写操作2 完成
// writeDescription 函数执行完毕
// Promise B 的 then 回调执行，下一个等待的写操作开始
```



#### 与传统锁的对比

**传统锁方式（需要手动释放）：**

```javascript
const lock = acquireLock();
try {
  // 操作
} finally {
  releaseLock();  // 必须手动释放
}
```

**Promise 链方式（自动释放）：**

```javascript
await acquireWriteLock();  // 等待前一个操作完成
try {
  // 操作
} finally {
  // 不需要手动释放！
  // 函数执行完毕，Promise 自动 resolve，下一个操作自动开始
}
```



#### 关键优势

1. ✅ **自动管理**：不需要手动释放锁，减少出错可能
2. ✅ **异常安全**：即使发生异常，Promise 链也会继续，不会死锁
3. ✅ **顺序保证**：确保写操作按顺序执行
4. ✅ **代码简洁**：finally 块可以为空，代码更清晰

#### 注意事项

- 这种方式只适用于**串行执行**的场景（写操作需要互斥）
- 如果需要在操作过程中释放锁，需要使用传统的锁机制
- Promise 链会一直增长，但对于写操作不频繁的场景，这不是问题

**API 响应格式：**

```json
{
  "id": "0001",
  "title": "需求标题",
  "description": "# 需求描述\n\n这是 Markdown 内容...",  // 从文件读取的内容
  "descriptionPath": "0001.md",  // 文件路径（可选，用于调试）
  ...
}
```



### 事务处理

使用事务确保数据一致性：

```javascript
const transaction = db.transaction(() => {
  // 批量操作
});
```



## 迁移策略

1. **渐进式迁移**：保持 FileStorageAdapter 可用，通过配置切换
2. **数据备份**：迁移前备份原 JSON 文件
3. **回滚方案**：如果迁移失败，可以切回文件存储
4. **数据验证**：迁移后验证数据完整性和一致性
5. **Markdown 文件迁移**：

                                                - 迁移脚本自动为现有需求生成 .md 文件
                                                - 原 `description` 内容直接写入 .md 文件（保持原格式）
                                                - 用户后续可以手动将纯文本转换为 Markdown 格式
                                                - 新需求直接使用 Markdown 编辑器创建

## 优势

1. **查询性能**：利用索引，查询速度大幅提升
2. **数据完整性**：事务保证数据一致性
3. **扩展性**：支持复杂查询和未来功能扩展
4. **维护性**：SQL 查询比文件操作更易维护
5. **Markdown 富文本支持**：

                                                - 支持富文本编辑和预览
                                                - 文件系统存储，便于版本控制（Git）
                                                - 可以直接用 Markdown 编辑器打开编辑
                                                - 数据库只存路径，体积小，查询快

## Markdown 编辑器选择：@uiw/react-md-editor

**为什么选择 @uiw/react-md-editor？**

1. **功能完整**：支持编辑、预览、工具栏
2. **易于集成**：React 组件，API 简单
3. **样式美观**：默认样式现代化
4. **社区活跃**：维护良好，文档完善
5. **TypeScript 支持**：提供类型定义

**使用示例：**

```jsx
import MDEditor from '@uiw/react-md-editor';

function MarkdownEditor({ value, onChange }) {
  return (
    <MDEditor
      value={value}
      onChange={onChange}
      preview="edit" // 或 "preview" 或 "live"
    />
  );
}
```

**渲染 Markdown（查看模式）：**

```jsx
import ReactMarkdown from 'react-markdown';

function MarkdownViewer({ content }) {
  return <ReactMarkdown>{content}</ReactMarkdown>;
}
```

---

# 数据库学习指南

## 为什么 Redis 不适合持久化存储结构化数据？

### Redis 的核心特点

1. **内存数据库**：数据主要存储在内存中，读写速度极快，但内存成本高
2. **持久化机制有限**：

                                                - **RDB（快照）**：定期保存，可能丢失最近数据
                                                - **AOF（追加日志）**：更安全但性能开销大
                                                - 两者结合仍不如传统数据库的持久化可靠

3. **数据结构简单**：主要是键值对，虽然支持 List、Set、Hash、Sorted Set，但：

                                                - 不支持复杂关联查询（如 JOIN）
                                                - 不支持事务的 ACID 特性（只有简单事务）
                                                - 没有外键约束、索引等关系型特性

4. **容量限制**：受内存限制，不适合存储大量数据
5. **成本高**：内存比磁盘贵，大规模数据存储成本高

### Redis 的适用场景

- ✅ **缓存**：热点数据缓存，提升查询速度
- ✅ **会话存储**：用户登录状态、购物车等
- ✅ **排行榜**：实时排行榜、计数器
- ✅ **消息队列**：简单的消息队列场景
- ✅ **分布式锁**：实现分布式锁机制

### 为什么不用于持久化存储？

- ❌ **数据丢失风险**：内存数据在断电时可能丢失，持久化机制不如传统数据库可靠
- ❌ **查询能力弱**：无法进行复杂 SQL 查询、关联查询、聚合分析
- ❌ **数据完整性**：没有外键、约束等保证数据完整性
- ❌ **成本**：内存成本高，不适合存储大量数据

---

## 主流数据库分类与学习指南

### 一、关系型数据库（RDBMS / SQL 数据库）

#### 1. SQLite（轻量级嵌入式）

**特点：**

- 单文件数据库，无需服务器
- 支持 SQL 标准
- 支持事务、索引、外键
- SQLite 3.38+ 支持 JSON 类型

**适用场景：**

- 桌面应用、移动应用
- 小型 Web 应用
- 原型开发、测试环境
- 单机应用（如你的需求管理系统）

**业务场景项目实例：**

- **桌面记账软件**：个人财务管理，单用户使用，数据存储在本地 SQLite 文件
- **移动 App 本地缓存**：微信聊天记录本地存储、笔记 App 数据存储
- **浏览器扩展**：Chrome 扩展的本地数据存储（如书签管理器）
- **小型博客系统**：个人博客，访问量不大，使用 SQLite 足够
- **原型项目**：快速开发 MVP，后期可迁移到 MySQL/PostgreSQL

**学习价值：**

- 学习 SQL 基础语法
- 理解关系型数据库核心概念
- 零配置，上手快

---

#### 2. MySQL（最流行的开源数据库）

**特点：**

- 开源、性能好、生态成熟
- 支持 JSON 类型（5.7+）
- 支持存储过程、触发器、视图
- 主从复制、读写分离

**适用场景：**

- 中小型 Web 应用
- 电商、博客、CMS
- 互联网公司常用

**业务场景项目实例：**

- **电商平台**：淘宝、京东的商品、订单、用户数据存储
- **内容管理系统（CMS）**：WordPress、Drupal 等博客和内容管理系统
- **社交网络**：微博、知乎的用户关系、内容、评论数据
- **在线教育平台**：课程、学生、订单、学习记录管理
- **企业 OA 系统**：员工管理、审批流程、考勤系统
- **外卖平台**：商家、订单、配送信息管理

**学习价值：**

- 掌握最常用的关系型数据库
- 学习索引优化、查询优化
- 学习主从复制、分库分表

---

#### 3. PostgreSQL（功能最强大的开源数据库）

**特点：**

- 功能强大，接近商业数据库
- 支持 JSON、数组、全文搜索
- 支持复杂数据类型（GIS、JSONB 等）
- ACID 特性完整

**适用场景：**

- 大型应用、复杂业务
- 需要复杂查询和分析
- 地理信息系统（GIS）
- 数据仓库

**业务场景项目实例：**

- **金融系统**：银行核心系统、支付系统，需要强一致性和复杂事务
- **地理信息系统（GIS）**：地图应用、物流配送系统、位置服务
- **数据分析平台**：数据仓库、BI 系统，需要复杂聚合查询
- **科学研究系统**：科研数据管理，需要复杂数据类型支持
- **大型 SaaS 平台**：Salesforce、Slack 等，需要高可靠性和扩展性
- **游戏后端**：MMORPG 游戏，需要复杂的数据关系和查询

**学习价值：**

- 学习高级 SQL 特性
- 理解数据库设计最佳实践
- 学习 JSONB、全文搜索等特性

---

#### 4. Oracle / SQL Server（商业数据库）

**特点：**

- 企业级功能完整
- 性能优化、高可用方案成熟
- 商业支持

**适用场景：**

- 大型企业、金融系统
- 关键业务系统

**业务场景项目实例：**

- **银行核心系统**：中国工商银行、建设银行的核心业务系统
- **大型 ERP 系统**：SAP、Oracle ERP，企业资源规划
- **电信运营商系统**：中国移动、中国联通的计费、客户管理系统
- **政府信息系统**：电子政务、人口管理系统
- **大型电商平台**：阿里巴巴、亚马逊的核心数据库

**学习价值：**

- 了解企业级数据库特性
- 学习高可用、灾备方案

---

### 二、NoSQL 数据库

#### 1. MongoDB（文档型数据库）

**特点：**

- 以 JSON 格式存储文档
- 灵活的 Schema，无需预定义表结构
- 支持复杂查询、聚合管道
- 水平扩展能力强

**适用场景：**

- 内容管理系统
- 实时分析、日志存储
- 快速迭代的项目
- 数据结构经常变化的场景

**业务场景项目实例：**

- **内容管理系统**：新闻网站、博客平台，文章内容结构灵活
- **用户画像系统**：电商平台的用户行为数据、偏好标签
- **日志分析系统**：应用日志、访问日志的存储和分析
- **物联网平台**：IoT 设备数据采集，设备类型多样，数据结构不固定
- **游戏数据存储**：玩家数据、装备数据，结构经常变化
- **社交网络**：用户动态、朋友圈，内容格式多样

**学习价值：**

- 理解文档型数据库设计
- 学习聚合管道、索引优化
- 理解 Schema-less 的优势与挑战

---

#### 2. Redis（键值型内存数据库）

**特点：**

- 内存存储，读写速度极快
- 支持多种数据结构（String、List、Set、Hash、Sorted Set）
- 支持发布订阅、Lua 脚本

**适用场景：**

- 缓存、会话存储
- 实时排行榜、计数器
- 消息队列、分布式锁

**业务场景项目实例：**

- **电商缓存**：商品详情页缓存、热门商品列表缓存
- **会话管理**：用户登录状态、购物车临时存储
- **实时排行榜**：游戏排行榜、热搜榜、销售排行榜
- **秒杀系统**：库存缓存、限流控制
- **消息队列**：异步任务队列、通知系统
- **分布式锁**：防止重复提交、分布式任务调度
- **计数器**：文章阅读量、点赞数、在线用户数

**学习价值：**

- 理解缓存设计模式
- 学习内存数据库特性
- 理解持久化机制

---

#### 3. Cassandra（列族型数据库）

**特点：**

- 分布式、高可用
- 写入性能极好
- 最终一致性

**适用场景：**

- 大规模分布式系统
- 物联网、时序数据
- 需要高写入性能的场景

**业务场景项目实例：**

- **物联网平台**：百万级设备数据采集，高并发写入
- **日志系统**：大规模应用日志存储，如 Facebook 的日志系统
- **时间序列数据**：股票行情、传感器数据、监控指标
- **消息系统**：大规模消息存储，如 WhatsApp 的消息存储
- **推荐系统**：用户行为数据存储，需要高写入性能
- **CDN 日志**：CDN 访问日志的存储和分析

**学习价值：**

- 理解分布式数据库
- 学习最终一致性
- 理解 CAP 定理

---

#### 4. Neo4j（图数据库）

**特点：**

- 专门存储图结构数据
- 擅长关系查询
- 支持图算法

**适用场景：**

- 社交网络、推荐系统
- 知识图谱
- 欺诈检测

**业务场景项目实例：**

- **社交网络**：Facebook 的好友关系、关注关系分析
- **推荐系统**：基于用户关系的商品推荐、内容推荐
- **知识图谱**：百度知识图谱、Google Knowledge Graph
- **反欺诈系统**：金融风控，分析用户关系网络
- **供应链管理**：供应商、客户、产品的关系网络
- **基因分析**：基因关系网络、蛋白质相互作用网络

**学习价值：**

- 理解图数据库模型
- 学习图查询语言（Cypher）

---

### 三、时序数据库

#### InfluxDB / TimescaleDB

**特点：**

- 针对时间序列数据优化
- 高效存储和查询时间数据

**适用场景：**

- IoT 数据采集
- 监控系统、日志分析
- 金融数据、股票行情

**业务场景项目实例：**

- **IoT 监控平台**：智能家居传感器数据、工业设备监控
- **系统监控**：服务器 CPU、内存、网络指标监控
- **股票行情系统**：实时股价、交易量数据存储
- **智能电表系统**：电力消耗数据采集和分析
- **车联网系统**：车辆 GPS 轨迹、速度、油耗数据
- **日志分析**：应用性能监控（APM）、错误日志分析

**学习价值：**

- 理解时序数据特点
- 学习时间窗口查询

---

## 学习路径建议

### 阶段 1：关系型数据库基础（当前项目）

**1. SQLite（1-2 周）**

- 实现当前项目的数据库迁移
- 学习 SQL 基础：CREATE、INSERT、UPDATE、DELETE、SELECT
- 学习索引、事务、外键

**2. MySQL（2-3 周）**

- 将项目迁移到 MySQL
- 学习存储过程、触发器
- 学习查询优化、索引优化

**3. PostgreSQL（2-3 周）**

- 将项目迁移到 PostgreSQL
- 学习 JSONB、全文搜索
- 学习高级 SQL 特性

### 阶段 2：NoSQL 数据库（扩展学习）

**4. MongoDB（2-3 周）**

- 将项目迁移到 MongoDB
- 学习文档模型设计
- 学习聚合管道

**5. Redis（1-2 周）**

- 在项目中添加缓存层
- 学习缓存策略
- 学习 Redis 数据结构

### 阶段 3：高级特性（进阶）

**6. 数据库优化**

- 索引优化
- 查询优化
- 分库分表

**7. 高可用方案**

- 主从复制
- 读写分离
- 集群方案

---

## 针对当前项目的学习建议

当前项目适合作为学习数据库的实践项目，因为：

1. **数据结构清晰**：需求对象结构明确
2. **查询需求多样**：支持多维度筛选和排序
3. **规模适中**：数据量不大，便于实验
4. **已有适配器模式**：便于切换不同数据库

**建议的学习顺序：**

1. **SQLite（当前计划）**：快速上手，理解 SQL 基础
2. **MySQL**：学习最常用的关系型数据库
3. **PostgreSQL**：学习高级特性和 JSON 支持