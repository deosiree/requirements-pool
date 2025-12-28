---
name: 需求详情页Tab布局和描述项管理优化（合并版）
overview: 合并两个计划：采用懒加载版的文件路径存储方案，结合非懒加载版的UI结构。实现Tab布局优化（Tabs不滚动，内容滚动）、Tab结构调整（需求详情、基本信息、分析报告）、需求描述项管理（对象数组结构、独立文件存储、懒加载机制）。从影响范围小的功能开始实现，每一步都包含测试验证。
todos:
  - id: extend-markdown-file-manager
    content: 扩展MarkdownFileManager：实现单个描述项文件的读写删除方法（readDescriptionItem、writeDescriptionItem、deleteDescriptionItem、getDescriptionItemPath）
    status: completed
  - id: test-markdown-file-manager
    content: 测试验证MarkdownFileManager扩展：创建测试文件，测试单个描述项文件的读写删除、文件路径生成、并发读写安全性
    status: completed
    dependencies:
      - extend-markdown-file-manager
  - id: extend-database-structure
    content: 修改数据库结构：在initialize()方法中添加descriptionItems字段（TEXT类型，允许NULL），使用ALTER TABLE语句，保持descriptionPath字段用于向后兼容
    status: completed
  - id: test-database-structure
    content: 测试验证数据库结构扩展：测试数据库迁移、向后兼容性（旧数据仍能正常读取）、新字段默认值处理
    status: completed
    dependencies:
      - extend-database-structure
  - id: update-storage-logic
    content: 更新存储逻辑：修改insert/update/queryById支持描述项元数据和文件管理，insert创建多个描述项文件，update支持描述项增删改，queryById只返回元数据不读取文件内容
    status: completed
    dependencies:
      - extend-markdown-file-manager
      - extend-database-structure
  - id: test-storage-logic
    content: 测试验证存储逻辑更新：测试insert创建多个描述项、update修改描述项、queryById返回元数据、向后兼容（旧数据自动转换）
    status: completed
    dependencies:
      - update-storage-logic
  - id: implement-lazy-api
    content: 实现懒加载API：GET/PUT/POST/DELETE /api/requirements/:id/descriptions/:descId，支持描述项内容的增删改查
    status: completed
    dependencies:
      - update-storage-logic
  - id: implement-metadata-api
    content: 实现描述项元数据API：GET /api/requirements/:id/descriptions/:descId/metadata，只返回元数据（id、title、filePath），不读取文件内容，用于同步元数据更新场景
    status: completed
    dependencies:
      - implement-lazy-api
  - id: test-lazy-api
    content: 测试验证懒加载API：测试GET/PUT/POST/DELETE接口、错误处理（不存在的需求ID、描述项ID）、边界情况（删除最后一个描述项）
    status: completed
    dependencies:
      - implement-lazy-api
  - id: test-metadata-api
    content: 测试验证元数据API：测试GET /api/requirements/:id/descriptions/:descId/metadata接口，验证只返回元数据不包含content，验证元数据更新后能正确获取
    status: completed
    dependencies:
      - implement-metadata-api
  - id: implement-update-metadata-api
    content: 实现更新描述项元数据API：PUT /api/requirements/:id/descriptions/:descId/metadata，只更新元数据（title等），不更新文件内容，用于标题编辑等场景
    status: completed
    dependencies:
      - implement-metadata-api
  - id: test-update-metadata-api
    content: 测试验证更新元数据API：测试PUT /api/requirements/:id/descriptions/:descId/metadata接口，验证只更新元数据不更新文件内容，验证updateDescriptionContent复用updateDescriptionMetadata
    status: completed
    dependencies:
      - implement-update-metadata-api
  - id: implement-frontend-api
    content: 实现前端API服务：getDescriptionContent、getDescriptionMetadata、updateDescriptionMetadata、updateDescriptionContent、createDescriptionItem、deleteDescriptionItem方法
    status: completed
    dependencies:
      - implement-lazy-api
      - implement-metadata-api
  - id: test-frontend-api
    content: 测试验证前端API服务：测试API方法调用、错误处理、网络请求失败处理
    status: completed
    dependencies:
      - implement-frontend-api
  - id: implement-cache-mechanism
    content: 实现前端缓存机制：使用useState创建contentCache（Map）和loadingItems（Set），实现loadDescriptionContent和clearContentCache方法
    status: completed
    dependencies:
      - implement-frontend-api
  - id: test-cache-mechanism
    content: 测试验证前端缓存机制：测试首次加载、缓存命中、缓存未命中、加载状态管理、组件卸载清除缓存
    status: completed
    dependencies:
      - implement-cache-mechanism
  - id: adjust-tab-layout
    content: 调整Tab布局：重构布局结构（按钮栏sticky → Tabs不滚动 → tab内容可滚动），使用flex布局实现
    status: completed
  - id: test-tab-layout
    content: 测试验证Tab布局调整：视觉测试（Tabs不滚动）、功能测试（内容可滚动）、响应式测试、交互测试
    status: completed
    dependencies:
      - adjust-tab-layout
  - id: restructure-tabs
    content: 重构Tab结构：将基本信息提取为独立tab，创建三个tab（需求详情、基本信息、分析报告），默认激活需求详情
    status: completed
    dependencies:
      - adjust-tab-layout
  - id: test-tab-structure
    content: 测试验证Tab结构调整：测试三个tab正常显示和切换、默认激活状态、编辑态和浏览态下的tab显示
    status: completed
    dependencies:
      - restructure-tabs
  - id: extract-description-component
    content: 提取描述项组件：创建DescriptionItem.jsx，支持加载状态、懒加载内容、标题编辑、折叠/展开、删除操作
    status: completed
    dependencies:
      - implement-cache-mechanism
  - id: test-description-component
    content: 测试验证描述项组件：测试组件渲染、标题编辑、折叠/展开、删除操作、加载状态显示
    status: completed
    dependencies:
      - extract-description-component
  - id: implement-description-management
    content: 实现描述项管理UI：添加状态管理、实现描述项列表渲染、实现新增/删除/编辑操作、实现表单集成
    status: completed
    dependencies:
      - extract-description-component
      - restructure-tabs
  - id: test-description-management
    content: 测试验证描述项管理UI：测试初始加载、展开懒加载、新增/删除描述项、标题/内容编辑、表单提交
    status: completed
    dependencies:
      - implement-description-management
  - id: update-format-data
    content: 更新数据格式化逻辑：修改formatRequirementData和formatSubmitData支持descriptionItems，保持向后兼容
    status: completed
    dependencies:
      - update-storage-logic
  - id: test-format-data
    content: 测试验证数据格式化更新：测试新数据格式、旧数据兼容、空数据处理、数据提交格式
    status: completed
    dependencies:
      - update-format-data
  - id: integration-test-backend
    content: 后端集成测试：测试完整流程（创建→查询→懒加载→更新→删除）、向后兼容、性能测试
    status: completed
    dependencies:
      - test-lazy-api
      - test-storage-logic
  - id: integration-test-frontend
    content: 前端集成测试：测试完整流程（加载→展开懒加载→编辑→保存→验证缓存）、用户体验、错误处理
    status: completed
    dependencies:
      - test-description-management
      - test-cache-mechanism
  - id: performance-optimization
    content: 性能优化和用户体验优化：使用React.memo/useCallback/useMemo优化组件，添加加载状态、空状态提示、优化动画效果
    status: completed
    dependencies:
      - integration-test-frontend
---

# 需求详情页Tab布局和描

述项管理优化（合并版）

## 核心方案

采用**文件路径存储 + 懒加载机制**，结合**Tab布局优化和描述项管理UI**：

- **存储方案**：每个描述项存储为独立文件（`{requirementId}-{descriptionId}.md`），数据库只存储元数据（`descriptionItems`字段）
- **懒加载机制**：初始只读取描述项元数据（id、title、filePath），展开时才请求文件内容
- **前端缓存**：已读取的内容缓存在前端，折叠后保留，离开页面清除
- **Tab布局**：Tabs组件不滚动，只有tab内容区域滚动
- **Tab结构**：三个独立tab（需求详情、基本信息、分析报告），默认"需求详情"
- **描述项管理**：支持多个描述项，每个可独立折叠（默认折叠）、编辑标题、新增/删除

## 数据结构设计

### 数据库结构

- **新增字段**：`descriptionItems`（TEXT类型，存储JSON数组）
- 格式：`[{"id":"desc_xxx","title":"描述项 1","filePath":"req_001-desc_001.md"}, ...]`
- 只存储元数据，不存储内容
- **保留字段**：`descriptionPath`（用于向后兼容旧数据）

### 文件系统结构

- **文件命名**：`{requirementId}-{descriptionId}.md`
- **文件内容**：纯Markdown文本（不包含JSON）
- **文件路径**：存储在`descriptions`目录下

### API设计

1. **GET /api/requirements/:id**：获取需求详情（只返回元数据）
2. **GET /api/requirements/:id/descriptions/:descId**：懒加载单个描述项内容（包含content）
3. **GET /api/requirements/:id/descriptions/:descId/metadata**：获取描述项元数据（不包含content，用于同步元数据更新）
4. **PUT /api/requirements/:id/descriptions/:descId**：更新单个描述项内容（包含content）
5. **PUT /api/requirements/:id/descriptions/:descId/metadata**：更新描述项元数据（只更新title等元数据，不更新文件内容）
6. **POST /api/requirements/:id/descriptions**：新增描述项
7. **DELETE /api/requirements/:id/descriptions/:descId**：删除描述项

## 实现步骤（从影响范围小到大）

### 阶段1：后端文件管理扩展（不影响现有功能）

#### 1.1 扩展MarkdownFileManager：单个描述项文件操作

**文件**：[backend/src/storage/MarkdownFileManager.js](backend/src/storage/MarkdownFileManager.js)**实现**：

- 新增`readDescriptionItem(requirementId, descriptionId)`：读取单个描述项文件
- 新增`writeDescriptionItem(requirementId, descriptionId, content)`：写入单个描述项文件
- 新增`deleteDescriptionItem(requirementId, descriptionId)`：删除单个描述项文件
- 新增`getDescriptionItemPath(requirementId, descriptionId)`：获取文件路径

**测试**：

- 创建测试文件`backend/src/test/MarkdownFileManager.test.js`
- 测试单个描述项文件的读写删除
- 测试文件路径生成
- 测试并发读写安全性

#### 1.2 测试验证MarkdownFileManager扩展

**文件**：`backend/src/test/MarkdownFileManager.test.js`**测试用例**：

- 读取不存在的描述项文件（应返回空字符串）
- 写入并读取描述项文件
- 删除描述项文件
- 并发写入同一文件的安全性
- 文件路径格式正确性

### 阶段2：数据库结构扩展（向后兼容）

#### 2.1 修改数据库结构：添加descriptionItems字段

**文件**：[backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)**实现**：

- 在`initialize()`方法中添加`descriptionItems`字段（TEXT类型，允许NULL）
- 使用`ALTER TABLE`语句添加字段（如果不存在）
- 保持`descriptionPath`字段用于向后兼容

**测试**：

- 更新`backend/src/test/DatabaseStorageAdapter.test.js`
- 测试数据库迁移：旧数据库添加新字段后仍能正常工作
- 测试向后兼容：旧数据（只有descriptionPath）仍能正常读取
- 测试新字段的默认值处理

#### 2.2 测试验证数据库结构扩展

**文件**：`backend/src/test/DatabaseStorageAdapter.test.js`**测试用例**：

- 初始化新数据库（应包含descriptionItems字段）
- 迁移旧数据库（添加descriptionItems字段，保留descriptionPath）
- 查询旧数据（只有descriptionPath）应正常工作
- 查询新数据（有descriptionItems）应正常工作

### 阶段3：后端存储逻辑更新（支持描述项元数据）

#### 3.1 更新存储逻辑：insert/update支持描述项元数据

**文件**：[backend/src/storage/DatabaseStorageAdapter.js](backend/src/storage/DatabaseStorageAdapter.js)**实现**：

- 修改`insert()`：支持descriptionItems数组，为每个描述项创建独立文件，存储元数据到数据库
- 修改`update()`：支持描述项的增删改，同步更新文件和数据库元数据
- 修改`queryById()`：返回descriptionItems元数据（不读取文件内容，实现懒加载）

**测试**：

- 更新`backend/src/test/DatabaseStorageAdapter.test.js`
- 测试insert：创建带多个描述项的需求
- 测试update：更新描述项（增删改）
- 测试queryById：返回元数据但不读取文件内容
- 测试向后兼容：旧数据（descriptionPath）自动转换为descriptionItems格式

#### 3.2 测试验证存储逻辑更新

**文件**：`backend/src/test/DatabaseStorageAdapter.test.js`**测试用例**：

- 插入需求时创建多个描述项文件和元数据
- 更新需求时修改描述项（增删改）
- 查询需求时只返回元数据，不读取文件内容
- 旧数据迁移：descriptionPath自动转换为descriptionItems
- 删除需求时删除所有描述项文件

### 阶段4：后端API扩展（新增懒加载接口）

#### 4.1 实现懒加载API：描述项内容操作

**文件**：[backend/src/api/requirements.js](backend/src/api/requirements.js)和[backend/src/requirementsManager.js](backend/src/requirementsManager.js)**实现**：

- `GET /api/requirements/:id/descriptions/:descId`：获取单个描述项内容（包含content）
- `GET /api/requirements/:id/descriptions/:descId/metadata`：获取描述项元数据（不包含content，用于同步元数据更新）
- `PUT /api/requirements/:id/descriptions/:descId`：更新单个描述项内容（包含content）
- `PUT /api/requirements/:id/descriptions/:descId/metadata`：更新描述项元数据（只更新title等元数据，不更新文件内容）
- `POST /api/requirements/:id/descriptions`：新增描述项
- `DELETE /api/requirements/:id/descriptions/:descId`：删除描述项

**实现细节**：

- `getDescriptionMetadata`：只返回元数据（id、title、filePath），不读取文件内容，性能更好
- `getDescriptionContent`：复用`getDescriptionMetadata`获取元数据，然后读取文件内容，避免代码重复
- `updateDescriptionMetadata`：只更新元数据（title等），不更新文件内容，性能更好
- `updateDescriptionContent`：复用`updateDescriptionMetadata`的验证逻辑，然后更新文件内容，避免代码重复
- 使用场景：
- GET /metadata：多用户协作时同步元数据更新、标题编辑后同步、定期同步检查
- PUT /metadata：用户只编辑了描述项标题、批量更新描述项标题、多用户协作时只同步元数据更新

**测试**：

- 创建测试文件`backend/src/test/requirements-api.test.js`
- 测试GET接口：懒加载描述项内容
- 测试PUT接口：更新描述项内容
- 测试POST接口：新增描述项（创建文件和元数据）
- 测试DELETE接口：删除描述项（删除文件和元数据）
- 测试错误处理：不存在的需求ID、不存在的描述项ID

#### 4.2 测试验证懒加载API

**文件**：`backend/src/test/requirements-api.test.js`**测试用例**：

- GET接口：获取存在的描述项内容
- GET接口：获取不存在的描述项（应返回404）
- GET /metadata接口：获取描述项元数据（不包含content）
- GET /metadata接口：验证元数据更新后能正确获取
- PUT接口：更新描述项内容
- PUT /metadata接口：更新描述项元数据（只更新title，不更新文件内容）
- PUT /metadata接口：验证updateDescriptionContent复用updateDescriptionMetadata
- POST接口：新增描述项（自动生成ID、创建文件、更新元数据）
- DELETE接口：删除描述项（删除文件、更新元数据）
- 边界情况：删除最后一个描述项（应至少保留一个）

### 阶段5：前端API服务扩展

#### 5.1 实现前端API服务：描述项操作方法

**文件**：[frontend/src/services/api.js](frontend/src/services/api.js)**实现**：

- `getDescriptionMetadata(id, descId)`：获取描述项元数据（不包含content，用于同步元数据更新）
- `getDescriptionContent(id, descId)`：获取描述项内容（包含content）
- `updateDescriptionMetadata(id, descId, title)`：更新描述项元数据（只更新title等元数据，不更新文件内容）
- `updateDescriptionContent(id, descId, content)`：更新描述项内容（包含content）
- `createDescriptionItem(id, title, content)`：新增描述项
- `deleteDescriptionItem(id, descId)`：删除描述项

**测试**：

- 创建测试文件`frontend/src/test/api.test.js`
- 测试API方法调用和错误处理
- 测试网络请求失败的处理

#### 5.2 测试验证前端API服务

**文件**：`frontend/src/test/api.test.js`**测试用例**：

- getDescriptionContent：成功获取内容
- getDescriptionContent：处理404错误
- updateDescriptionContent：成功更新内容
- createDescriptionItem：成功创建描述项
- deleteDescriptionItem：成功删除描述项

### 阶段6：前端缓存机制

#### 6.1 实现前端缓存机制：Map存储和懒加载逻辑

**文件**：[frontend/src/pages/RequirementDetailPage.jsx](frontend/src/pages/RequirementDetailPage.jsx)**实现**：

- 使用`useState`创建`contentCache`（Map结构）
- 使用`useState`创建`loadingItems`（Set结构，跟踪加载中的描述项）
- 实现`loadDescriptionContent(descId)`：检查缓存，没有则请求API
- 实现`clearContentCache()`：组件卸载时清除缓存

**测试**：

- 创建测试文件`frontend/src/test/RequirementDetailPage-cache.test.js`
- 测试缓存机制：首次加载、缓存命中、缓存未命中
- 测试加载状态管理
- 测试组件卸载时清除缓存

#### 6.2 测试验证前端缓存机制

**文件**：`frontend/src/test/RequirementDetailPage-cache.test.js`**测试用例**：

- 首次加载描述项内容（应请求API）
- 再次加载相同描述项（应从缓存读取，不请求API）
- 加载状态正确显示和隐藏
- 组件卸载时清除所有缓存

### 阶段7：Tab布局调整（UI优化）

#### 7.1 调整Tab布局：Tabs不滚动，内容滚动

**文件**：[frontend/src/pages/RequirementDetailPage.jsx](frontend/src/pages/RequirementDetailPage.jsx)**实现**：

- 重构布局结构：按钮栏（sticky）→ Tabs（不滚动）→ tab内容（可滚动）
- 使用flex布局：`display: flex, flexDirection: column, overflow: hidden`
- Tabs组件使用`flexShrink: 0`确保不滚动
- tab内容区域使用`flex: 1, overflowY: auto, minHeight: 0`

**测试**：

- 手动测试：验证Tabs不滚动，内容区域可滚动
- 测试不同屏幕尺寸下的布局表现
- 测试Tab切换时滚动位置保持

#### 7.2 测试验证Tab布局调整

**测试内容**：

- 视觉测试：Tabs固定在顶部，不随内容滚动
- 功能测试：tab内容区域可以正常滚动
- 响应式测试：不同屏幕尺寸下布局正常
- 交互测试：Tab切换流畅，无布局闪烁

### 阶段8：Tab结构调整

#### 8.1 重构Tab结构：三个独立tab

**文件**：[frontend/src/pages/RequirementDetailPage.jsx](frontend/src/pages/RequirementDetailPage.jsx)**实现**：

- 将"基本信息"从"需求详情"tab中提取出来
- 创建三个tab：
- `detail`：需求详情（包含描述项列表）
- `basic`：基本信息（Descriptions组件）
- `analysis`：分析报告（已有）
- 默认激活`detail` tab

**测试**：

- 手动测试：验证三个tab正常显示和切换
- 测试默认激活"需求详情"tab
- 测试浏览态和编辑态下的tab显示

#### 8.2 测试验证Tab结构调整

**测试内容**：

- 功能测试：三个tab正常显示和切换
- 默认状态：默认激活"需求详情"tab
- 编辑态：编辑时tab结构正常
- 浏览态：浏览时tab结构正常

### 阶段9：描述项组件提取

#### 9.1 提取描述项组件：支持加载状态和懒加载

**文件**：创建`frontend/src/components/DescriptionItem.jsx`**实现**：

- 提取描述项UI逻辑到独立组件
- 支持加载状态显示（Spin组件）
- 支持懒加载内容（展开时调用loadDescriptionContent）
- 支持标题编辑（双击编辑、回车保存、ESC取消）
- 支持折叠/展开切换
- 支持删除操作（至少保留一个）

**测试**：

- 创建测试文件`frontend/src/test/DescriptionItem.test.js`
- 测试组件渲染（折叠状态、展开状态）
- 测试标题编辑功能
- 测试折叠/展开切换
- 测试删除操作（边界情况：最后一个描述项不能删除）

#### 9.2 测试验证描述项组件

**文件**：`frontend/src/test/DescriptionItem.test.js`**测试用例**：

- 渲染折叠状态（只显示标题）
- 渲染展开状态（显示内容和编辑器）
- 标题编辑：双击进入编辑、回车保存、ESC取消
- 折叠/展开切换
- 删除操作：正常删除、最后一个描述项不能删除
- 加载状态显示

### 阶段10：描述项管理UI实现

#### 10.1 实现描述项管理：列表渲染和操作

**文件**：[frontend/src/pages/RequirementDetailPage.jsx](frontend/src/pages/RequirementDetailPage.jsx)**实现**：

- 添加状态管理：`descriptionItems`、`expandedKeys`、`editingTitleId`、`editingTitleValue`
- 实现描述项列表渲染（使用DescriptionItem组件）
- 实现"+新增"按钮（调用createDescriptionItem API）
- 实现描述项操作：新增、删除、标题编辑、内容编辑
- 实现表单集成：descriptionItems与表单值的同步

**测试**：

- 更新测试文件`frontend/src/test/RequirementDetailPage.test.js`
- 测试描述项列表渲染
- 测试新增描述项
- 测试删除描述项
- 测试标题编辑
- 测试内容编辑和保存
- 测试表单提交时包含完整的描述项数据

#### 10.2 测试验证描述项管理UI

**文件**：`frontend/src/test/RequirementDetailPage.test.js`**测试用例**：

- 初始加载：只显示描述项元数据（不加载内容）
- 展开描述项：触发懒加载，显示加载状态，显示内容
- 新增描述项：创建新描述项，自动展开
- 删除描述项：删除成功，至少保留一个
- 标题编辑：双击编辑、保存、取消
- 内容编辑：编辑内容、保存
- 表单提交：包含完整的描述项数据

### 阶段11：数据格式化更新

#### 11.1 更新数据格式化逻辑：支持descriptionItems

**文件**：[frontend/src/utils/formatData.js](frontend/src/utils/formatData.js)**实现**：

- 修改`formatRequirementData()`：将descriptionItems元数据转换为前端格式
- 修改`formatSubmitData()`：将前端格式转换为后端格式（元数据数组）
- 保持向后兼容：旧数据（descriptionPath）自动转换为descriptionItems格式

**测试**：

- 更新测试文件`frontend/src/test/formatData.test.js`
- 测试新数据格式：descriptionItems数组
- 测试旧数据兼容：descriptionPath自动转换
- 测试空数据：默认创建一个描述项
- 测试数据提交：元数据正确序列化

#### 11.2 测试验证数据格式化更新

**文件**：`frontend/src/test/formatData.test.js`**测试用例**：

- formatRequirementData：新数据格式（descriptionItems）正确解析
- formatRequirementData：旧数据格式（descriptionPath）自动转换
- formatRequirementData：空数据默认创建一个描述项
- formatSubmitData：前端格式正确转换为后端格式
- 边界情况：descriptionItems为空数组、包含无效数据

### 阶段12：集成测试和优化

#### 12.1 端到端集成测试

**文件**：创建`backend/src/test/integration-description-items.test.js`**测试内容**：

- 完整流程：创建需求（带多个描述项）→ 查询需求（只返回元数据）→ 懒加载描述项内容 → 更新描述项 → 删除描述项
- 向后兼容：旧数据（descriptionPath）正常读取和编辑
- 性能测试：大量描述项时的懒加载性能

#### 12.2 前端集成测试

**文件**：创建`frontend/src/test/RequirementDetailPage-integration.test.js`**测试内容**：

- 完整流程：加载需求详情页 → 展开描述项（懒加载）→ 编辑描述项 → 保存 → 验证缓存机制
- 用户体验：加载状态、错误处理、操作反馈

#### 12.3 性能优化和用户体验优化

**优化点**：

- 使用React.memo优化DescriptionItem组件
- 使用useCallback优化事件处理函数
- 使用useMemo优化计算值
- 添加加载状态（Skeleton或Spin）
- 添加空状态提示
- 优化动画效果

## 关键文件清单

### 后端文件

- `backend/src/storage/MarkdownFileManager.js`：文件管理器扩展
- `backend/src/storage/DatabaseStorageAdapter.js`：数据库存储适配器
- `backend/src/requirementsManager.js`：需求管理器（新增描述项操作方法，包括getDescriptionMetadata、getDescriptionContent、updateDescriptionMetadata、updateDescriptionContent）
- `backend/src/api/requirements.js`：API路由（新增元数据API端点：GET/PUT /metadata）
- `backend/src/test/MarkdownFileManager.test.js`：文件管理器测试（新建）
- `backend/src/test/DatabaseStorageAdapter.test.js`：存储适配器测试（更新）
- `backend/src/test/requirements-api.test.js`：API测试（新建，包含元数据API测试）
- `backend/src/test/integration-description-items.test.js`：集成测试（新建）

### 前端文件

- `frontend/src/pages/RequirementDetailPage.jsx`：需求详情页
- `frontend/src/components/DescriptionItem.jsx`：描述项组件（新建）
- `frontend/src/services/api.js`：API服务
- `frontend/src/utils/formatData.js`：数据格式化
- `frontend/src/test/api.test.js`：API服务测试（新建）
- `frontend/src/test/RequirementDetailPage-cache.test.js`：缓存机制测试（新建）
- `frontend/src/test/DescriptionItem.test.js`：描述项组件测试（新建）
- `frontend/src/test/RequirementDetailPage.test.js`：需求详情页测试（更新）
- `frontend/src/test/formatData.test.js`：数据格式化测试（更新）
- `frontend/src/test/RequirementDetailPage-integration.test.js`：前端集成测试（新建）

## 向后兼容策略

1. **数据库兼容**：保留`descriptionPath`字段，新字段`descriptionItems`允许NULL
2. **数据迁移**：旧数据（descriptionPath）在首次读取时自动转换为descriptionItems格式
3. **API兼容**：GET /api/requirements/:id 返回descriptionItems，如果没有则从descriptionPath生成
4. **前端兼容**：formatRequirementData自动处理旧数据格式

## 新增功能说明

### 描述项元数据API

**新增API**：`GET /api/requirements/:id/descriptions/:descId/metadata`**用途**：获取描述项元数据（id、title、filePath），不读取文件内容**使用场景**：

1. **多用户协作**：用户A修改了描述项标题，用户B已缓存内容，需要同步新标题但保持内容缓存
2. **标题编辑后同步**：编辑标题并保存后，需要刷新元数据但保留缓存内容
3. **定期同步检查**：定期检查元数据更新，避免重新加载所有内容

**实现细节**：

- `getDescriptionMetadata`：只返回元数据，不读取文件，性能更好
- `getDescriptionContent`：复用`getDescriptionMetadata`获取元数据，然后读取文件内容，避免代码重复
- 前端API服务：`getDescriptionMetadata(id, descId)`方法

**代码优化**：

- `getDescriptionContent`方法重构为复用`getDescriptionMetadata`，减少代码重复，提高可维护性

### 更新描述项元数据API

**新增API**：`PUT /api/requirements/:id/descriptions/:descId/metadata`**用途**：更新描述项元数据（title等），不更新文件内容**使用场景**：

1. **标题编辑**：用户只编辑了描述项标题，不需要更新文件内容
2. **批量更新标题**：批量修改多个描述项的标题
3. **多用户协作**：用户A修改了描述项标题，用户B需要同步元数据但保持内容缓存
4. **性能优化**：只更新元数据时，避免不必要的文件写入操作

**实现细节**：

- `updateDescriptionMetadata`：只更新元数据（title等），更新需求的descriptionItems数组，不更新文件内容，性能更好
- `updateDescriptionContent`：复用`updateDescriptionMetadata`的验证逻辑，然后更新文件内容，避免代码重复
- 前端API服务：`updateDescriptionMetadata(id, descId, title)`方法

**代码优化**：

- `updateDescriptionContent`方法重构为复用`updateDescriptionMetadata`的验证逻辑，减少代码重复，提高可维护性