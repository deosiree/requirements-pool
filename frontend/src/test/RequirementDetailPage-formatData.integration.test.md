# RequirementDetailPage 数据格式化集成测试方案

> 测试第二步重构：验证 `formatRequirementData` 在 RequirementDetailPage 中的正确使用

## 测试目标

验证 `formatRequirementData` 函数在 RequirementDetailPage 的三个关键场景中正确工作：
1. **添加模式**：默认值正确加载
2. **编辑模式**：数据正确回填
3. **取消操作**：表单正确重置

## 测试环境准备

### 需要的测试工具

```bash
# 安装测试依赖（如果还没有）
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event vitest jsdom
```

### 测试文件结构

```
frontend/src/test/
├── formatRequirementData.test.js          # 单元测试（已创建）
├── RequirementDetailPage-formatData.integration.test.md  # 集成测试方案（本文档）
└── __mocks__/
    └── api.js                              # API mock
```

## 集成测试用例

### 测试用例 1：添加模式 - 默认值加载

**场景**：用户进入添加需求页面

**验证点**：
- `editData` 应包含正确的默认值
- 表单字段应正确填充
- category、tags、affectedProjects 应为数组格式

**测试步骤**：
```javascript
1. 渲染 RequirementDetailPage，id='add'
2. 等待 useEffect 执行完成
3. 验证 editData 状态：
   - category: ['功能']
   - priority: '中'
   - difficulty: '中'
   - status: '待评估'
   - tags: []
   - affectedProjects: []
4. 验证表单字段值：
   - Form.Item name="category" 的值应为 ['功能']
   - Form.Item name="priority" 的值应为 '中'
   - Form.Item name="difficulty" 的值应为 '中'
```

**预期结果**：
- ✅ 所有默认值正确加载
- ✅ 数组字段格式正确

---

### 测试用例 2：编辑模式 - 数据回填

**场景**：用户点击编辑按钮，进入编辑模式

**测试数据**：
```javascript
const mockRequirement = {
  id: '0001',
  title: '测试需求',
  category: '性能',  // 后端返回字符串
  tags: ['标签1', '标签2'],  // 后端返回数组
  affectedProjects: '项目A',  // 后端返回字符串
  priority: '高',
  status: '开发中',
  difficulty: '低',
  description: '测试描述'
}
```

**验证点**：
- `formatRequirementData` 应正确转换数据格式
- 表单字段应正确回填
- category、tags、affectedProjects 应转换为数组

**测试步骤**：
```javascript
1. Mock API 返回 mockRequirement
2. 渲染 RequirementDetailPage，id='0001'
3. 等待数据加载完成
4. 点击"编辑"按钮
5. 验证 editData 状态：
   - category: ['性能']  // 字符串转换为数组
   - tags: ['标签1', '标签2']  // 保持数组
   - affectedProjects: ['项目A']  // 字符串转换为数组
6. 验证表单字段值：
   - Form.Item name="category" 的值应为 ['性能']
   - Form.Item name="tags" 的值应为 ['标签1', '标签2']
   - Form.Item name="affectedProjects" 的值应为 ['项目A']
```

**预期结果**：
- ✅ 所有数据正确回填
- ✅ 数据格式正确转换（字符串→数组）

---

### 测试用例 3：编辑模式 - 兼容旧数据格式

**场景**：编辑一个使用旧数据格式的需求（tags 为逗号分隔字符串）

**测试数据**：
```javascript
const oldFormatRequirement = {
  id: '0002',
  title: '旧格式需求',
  category: '功能',
  tags: '标签1,标签2,标签3',  // 旧格式：逗号分隔字符串
  affectedProjects: '项目B',
  priority: '中',
  status: '待评估'
}
```

**验证点**：
- `formatRequirementData` 应正确解析逗号分隔的 tags
- 表单应正确显示所有标签

**测试步骤**：
```javascript
1. Mock API 返回 oldFormatRequirement
2. 渲染 RequirementDetailPage，id='0002'
3. 点击"编辑"按钮
4. 验证 tags 转换：
   - editData.tags 应为 ['标签1', '标签2', '标签3']
   - Form.Item name="tags" 的值应为 ['标签1', '标签2', '标签3']
```

**预期结果**：
- ✅ 逗号分隔字符串正确分割为数组
- ✅ 表单正确显示所有标签

---

### 测试用例 4：取消操作 - 表单重置

**场景**：用户在编辑模式下修改数据后点击取消

**测试步骤**：
```javascript
1. 进入编辑模式（使用测试用例2的数据）
2. 修改表单字段：
   - category: ['性能'] → ['新分类']
   - tags: ['标签1', '标签2'] → ['新标签']
3. 点击"取消"按钮
4. 验证表单重置：
   - Form.Item name="category" 的值应恢复为 ['性能']
   - Form.Item name="tags" 的值应恢复为 ['标签1', '标签2']
   - editData 应变为 null
```

**验证点**：
- `handleCancel` 应调用 `formatRequirementData(requirement)`
- 表单应重置为原始数据
- 数据格式应正确（数组格式）

**预期结果**：
- ✅ 表单正确重置为原始值
- ✅ 数据格式保持一致

---

### 测试用例 5：边界情况 - 空数据

**场景**：编辑一个字段为空的需求

**测试数据**：
```javascript
const emptyFieldsRequirement = {
  id: '0003',
  title: '空字段需求',
  category: null,
  tags: null,
  affectedProjects: null,
  priority: '中',
  status: '待评估'
}
```

**验证点**：
- 空字段应使用默认值
- 不应抛出错误

**测试步骤**：
```javascript
1. Mock API 返回 emptyFieldsRequirement
2. 渲染 RequirementDetailPage，id='0003'
3. 点击"编辑"按钮
4. 验证默认值应用：
   - category: ['功能']  // 使用默认值
   - tags: []  // 空数组
   - affectedProjects: []  // 空数组
```

**预期结果**：
- ✅ 空字段正确处理
- ✅ 使用合理的默认值

---

## 手动测试清单

如果自动化测试环境未准备好，可以使用以下手动测试清单：

### ✅ 添加模式测试

- [ ] 进入 `/requirements/add`
- [ ] 检查分类字段：应显示 `['功能']`
- [ ] 检查优先级字段：应显示 `中`
- [ ] 检查难易程度字段：应显示 `中`
- [ ] 检查标签字段：应为空数组 `[]`
- [ ] 检查影响项目字段：应为空数组 `[]`

### ✅ 编辑模式测试

- [ ] 进入任意需求详情页
- [ ] 点击"编辑"按钮
- [ ] 检查所有字段是否正确回填
- [ ] 检查分类、标签、影响项目是否为数组格式
- [ ] 修改部分字段
- [ ] 点击"取消"按钮
- [ ] 检查表单是否重置为原始值

### ✅ 兼容性测试

- [ ] 编辑一个 tags 为逗号分隔字符串的旧需求
- [ ] 检查标签是否正确分割为数组
- [ ] 保存后重新编辑
- [ ] 检查标签格式是否正确

---

## 测试执行

### 运行单元测试

```bash
cd frontend
node src/test/formatRequirementData.test.js
```

### 运行集成测试（需要配置测试框架）

```bash
# 如果使用 Vitest
npm run test

# 如果使用 Jest
npm test RequirementDetailPage-formatData
```

---

## 测试覆盖率目标

- **单元测试覆盖率**：`formatRequirementData` 函数 > 90%
- **集成测试覆盖率**：三个关键场景 100% 覆盖

---

## 注意事项

1. **Mock API 响应**：确保 API mock 返回的数据格式与后端一致
2. **异步操作**：注意 `useEffect` 的异步执行，使用 `waitFor` 等待
3. **表单状态**：验证 Form 实例的状态，而不仅仅是组件状态
4. **数据格式一致性**：确保所有测试数据格式与后端 API 返回格式一致

---

## 测试报告模板

```
测试执行时间: YYYY-MM-DD HH:mm:ss
测试环境: Node.js vXX.XX.XX

单元测试结果:
✅ formatRequirementData 测试: 25/25 通过

集成测试结果:
✅ 添加模式测试: 通过
✅ 编辑模式测试: 通过
✅ 取消操作测试: 通过
✅ 兼容性测试: 通过
✅ 边界情况测试: 通过

总体结果: ✅ 所有测试通过
```













