---
name: 统一处理添加和编辑模式的loadDescriptionContent逻辑
overview: 统一添加模式和编辑模式的 `loadDescriptionContent` 处理逻辑，先检查缓存，缓存未命中时才加载。使用 useRef 存储 descriptionItems 避免依赖项循环，减少 if-else 分支。包含详细的测试步骤。
todos:
  - id: add-description-items-ref
    content: 添加 useRef 存储 descriptionItems，并添加 useEffect 同步更新
    status: pending
  - id: refactor-loaddescription-unified
    content: 重构 loadDescriptionContent：统一处理逻辑，先检查缓存，移除 descriptionItems 依赖，使用 ref 读取
    status: pending
    dependencies:
      - add-description-items-ref
  - id: optimize-onchange
    content: 优化 DescriptionItem 的 onChange：使用 useCallback 包装，添加值比较
    status: pending
  - id: test-add-mode-markdown
    content: 测试用例1：添加模式下编辑 Markdown，验证无循环更新错误
    status: pending
    dependencies:
      - refactor-loaddescription-unified
      - optimize-onchange
  - id: test-add-mode-multiple-items
    content: 测试用例2：添加模式下创建多个描述项并编辑
    status: pending
    dependencies:
      - test-add-mode-markdown
  - id: test-edit-mode-regression
    content: 测试用例3：编辑模式下编辑 Markdown，确保无回归问题
    status: pending
    dependencies:
      - test-add-mode-markdown
  - id: test-fast-input
    content: 测试用例4：快速输入测试，验证性能
    status: pending
    dependencies:
      - test-add-mode-markdown
  - id: test-console-check
    content: 测试用例5：浏览器控制台检查，确认无其他错误
    status: pending
    dependencies:
      - test-add-mode-markdown
  - id: test-edge-cases
    content: 测试用例6：边界情况测试（空内容、特殊字符、长文本等）
    status: pending
    dependencies:
      - test-add-mode-markdown
---

# 统一处理添加和编辑模式的loadDescriptionContent逻辑

## 问题分析

当前代码的问题：

1. **添加模式**：每次都更新缓存，导致 `contentCache` 变化 → `loadDescriptionContent` 重新创建 → 循环更新
2. **编辑模式**：先检查缓存，逻辑合理
3. **代码重复**：两个模式的处理逻辑不一致，if-else 分支多

## 统一方案

### 核心思路

无论添加模式还是编辑模式，都采用**先检查缓存，缓存未命中时才加载**的统一流程：

```javascript
1. 检查缓存 → 命中则直接返回
2. 检查是否正在加载 → 是则等待
3. 缓存未命中且未在加载 → 加载数据并更新缓存
                                                                - 添加模式：从 descriptionItems 读取
                                                                - 编辑模式：从 API 加载
```



### 关键修复点

1. **统一缓存检查逻辑**：将缓存检查提前到最前面
2. **添加模式只在缓存未命中时更新缓存**：避免每次调用都更新
3. **使用 useRef 存储 descriptionItems**：避免依赖项变化导致函数重新创建

## 实施步骤

### 1. 添加 useRef 存储 descriptionItems

**文件**: [`frontend/src/pages/RequirementDetailPage.jsx`](frontend/src/pages/RequirementDetailPage.jsx)

- 在组件顶部添加：`const descriptionItemsRef = useRef([])`
- 在 `descriptionItems` 更新时同步更新 ref（使用 useEffect）

### 2. 重构 loadDescriptionContent：统一处理逻辑

**文件**: [`frontend/src/pages/RequirementDetailPage.jsx`](frontend/src/pages/RequirementDetailPage.jsx)**重构后的逻辑**：

```javascript
const loadDescriptionContent = useCallback(async (descId) => {
  // 1. 统一：先检查缓存（无论什么模式）
  if (contentCache.has(descId)) {
    return contentCache.get(descId)
  }

  // 2. 统一：检查是否正在加载
  if (loadingItems.has(descId)) {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (contentCache.has(descId)) {
          clearInterval(checkInterval)
          resolve(contentCache.get(descId))
        } else if (!loadingItems.has(descId)) {
          clearInterval(checkInterval)
          resolve(null)
        }
      }, 100)
    })
  }

  // 3. 缓存未命中：根据模式加载数据
  if (isAddMode) {
    // 添加模式：从 ref 读取（避免依赖 descriptionItems）
    const item = descriptionItemsRef.current.find(i => i.id === descId)
    if (item) {
      const result = { content: item.content || '' }
      // 只在缓存未命中时更新缓存（避免循环）
      setContentCache(prev => {
        if (prev.has(descId)) return prev // 双重检查
        const newCache = new Map(prev)
        newCache.set(descId, result)
        return newCache
      })
      return result
    }
    return null
  }

  // 编辑模式：从 API 加载
  if (!id) return null
  
  setLoadingItems(prev => new Set(prev).add(descId))
  try {
    const response = await requirementsAPI.getDescriptionContent(id, descId)
    const data = response.data || response
    setContentCache(prev => {
      const newCache = new Map(prev)
      newCache.set(descId, data)
      return newCache
    })
    return data
  } catch (error) {
    if (descId && descId !== 'undefined') {
      message.error('加载描述项内容失败')
    }
    return null
  } finally {
    setLoadingItems(prev => {
      const newSet = new Set(prev)
      newSet.delete(descId)
      return newSet
    })
  }
}, [id, isAddMode, contentCache, loadingItems]) // 移除 descriptionItems 依赖
```



### 3. 同步更新 descriptionItemsRef

**文件**: [`frontend/src/pages/RequirementDetailPage.jsx`](frontend/src/pages/RequirementDetailPage.jsx)添加 useEffect 同步 ref：

```javascript
useEffect(() => {
  descriptionItemsRef.current = descriptionItems
}, [descriptionItems])
```



### 4. 优化 DescriptionItem 的 onChange（可选）

**文件**: [`frontend/src/components/DescriptionItem.jsx`](frontend/src/components/DescriptionItem.jsx)使用 useCallback 包装 onChange，添加值比较。

## 测试步骤

### 测试环境准备

1. 启动前端开发服务器：`cd frontend && npm run dev`
2. 启动后端开发服务器：`cd backend && npm start`
3. 打开浏览器开发者工具（F12），切换到 Console 标签页

### 测试用例 1：添加模式下编辑 Markdown（核心测试）

**目标**：验证添加模式下编辑 Markdown 不再出现循环更新错误**步骤**：

1. 访问添加需求页面：`http://localhost:5173/requirements/add`
2. 确认页面正常加载，没有错误
3. 切换到"需求描述"标签页
4. 点击描述项的"编辑"按钮，或确认描述项已自动进入编辑态
5. 在 Markdown 编辑器中输入内容，例如：
   ```javascript
            # 测试标题
            这是一段测试内容
                                                                                                                                                                                            - 列表项 1
                                                                                                                                                                                            - 列表项 2
   ```




6. **关键验证点**：

- ✅ 输入过程中控制台没有 "Maximum update depth exceeded" 错误
- ✅ 输入内容可以正常显示
- ✅ 没有明显的卡顿或延迟
- ✅ 可以正常继续输入和编辑

7. 点击"保存"按钮
8. 验证内容已保存，可以正常查看

**预期结果**：

- 无错误信息
- 内容可以正常编辑和保存

### 测试用例 2：添加模式下创建新描述项并编辑

**目标**：验证添加多个描述项时编辑功能正常**步骤**：

1. 在添加需求页面，切换到"需求描述"标签页
2. 点击"新增描述项"按钮
3. 确认新描述项已创建并展开
4. 在新描述项中编辑 Markdown 内容
5. **关键验证点**：

- ✅ 编辑过程中无错误
- ✅ 可以正常输入内容
- ✅ 多个描述项之间切换编辑正常

6. 保存新描述项的内容
7. 验证内容已保存

**预期结果**：

- 多个描述项可以正常编辑
- 无循环更新错误

### 测试用例 3：编辑模式下编辑 Markdown（回归测试）

**目标**：确保修复不影响现有功能**步骤**：

1. 访问一个已存在的需求详情页：`http://localhost:5173/requirements/{id}`
2. 点击"编辑"按钮进入编辑模式
3. 切换到"需求描述"标签页
4. 展开一个描述项，点击"编辑"按钮
5. 在 Markdown 编辑器中修改内容
6. **关键验证点**：

- ✅ 内容可以正常加载
- ✅ 编辑过程中无错误
- ✅ 可以正常保存

7. 点击"保存"按钮
8. 验证内容已更新

**预期结果**：

- 编辑模式功能正常
- 无回归问题

### 测试用例 4：添加模式下快速输入测试

**目标**：验证快速输入时不会触发循环更新**步骤**：

1. 在添加需求页面，进入描述项编辑态
2. 快速连续输入大量文本（例如复制粘贴一段长文本）
3. **关键验证点**：

- ✅ 输入过程中无错误
- ✅ 界面响应流畅
- ✅ 没有明显的性能问题

4. 停止输入，等待 1-2 秒
5. 验证内容已正确保存到状态中

**预期结果**：

- 快速输入时无错误
- 性能表现良好

### 测试用例 5：浏览器控制台检查

**目标**：确认没有其他潜在问题**步骤**：

1. 打开浏览器开发者工具
2. 切换到 Console 标签页
3. 执行上述所有测试用例
4. **关键验证点**：

- ✅ 没有 "Maximum update depth exceeded" 错误
- ✅ 没有其他 React 警告或错误
- ✅ 没有网络请求错误（编辑模式下）

5. 切换到 Network 标签页
6. 在编辑模式下编辑内容并保存
7. 验证 API 请求正常发送和响应

**预期结果**：

- 控制台无错误
- 网络请求正常

### 测试用例 6：边界情况测试

**目标**：验证边界情况下的行为**步骤**：

1. **空内容测试**：

- 在添加模式下，清空描述项内容
- 验证可以正常保存空内容

2. **特殊字符测试**：

- 输入包含特殊字符的内容：`<script>alert('test')</script>`
- 验证内容可以正常保存和显示

3. **长文本测试**：

- 输入非常长的文本（1000+ 字符）
- 验证可以正常编辑和保存

4. **多次切换编辑态**：

- 多次点击"编辑"和"取消"按钮
- 验证状态切换正常，无错误

**预期结果**：

- 边界情况处理正常
- 无异常错误

## 优势

1. **统一逻辑**：两种模式都先检查缓存，代码更清晰
2. **减少 if-else**：将模式判断后移，主要逻辑统一
3. **避免循环**：添加模式下只在缓存未命中时更新缓存
4. **性能优化**：使用 ref 避免不必要的函数重新创建

## 预期效果

- 添加模式下编辑 Markdown 不再报错