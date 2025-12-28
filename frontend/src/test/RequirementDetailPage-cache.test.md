# RequirementDetailPage 缓存机制测试

## 测试目标

验证前端缓存机制的正确性：
- 首次加载描述项内容（缓存未命中）
- 缓存命中（不重复请求API）
- 加载状态管理
- 组件卸载时清除缓存

## 测试环境

需要在浏览器环境中进行测试，因为涉及React hooks和状态管理。

## 测试用例

### 1. 首次加载描述项内容（缓存未命中）

**步骤**：
1. 打开需求详情页
2. 展开一个描述项（首次展开）
3. 观察网络请求

**预期结果**：
- 应该发起 `GET /api/requirements/:id/descriptions/:descId` 请求
- 描述项内容正确显示
- 内容被缓存到 `contentCache` Map中

### 2. 缓存命中（不重复请求API）

**步骤**：
1. 展开描述项A（首次展开，触发API请求）
2. 折叠描述项A
3. 再次展开描述项A

**预期结果**：
- 不应该发起新的API请求
- 描述项内容立即显示（从缓存读取）
- 加载状态不显示

### 3. 加载状态管理

**步骤**：
1. 展开一个描述项（首次展开）
2. 观察加载状态

**预期结果**：
- 在API请求期间，`loadingItems` Set包含该描述项ID
- 显示加载状态（Spin组件）
- API请求完成后，`loadingItems` Set移除该描述项ID
- 加载状态消失

### 4. 组件卸载清除缓存

**步骤**：
1. 打开需求详情页
2. 展开多个描述项（填充缓存）
3. 导航到其他页面（组件卸载）
4. 再次打开需求详情页
5. 展开之前展开过的描述项

**预期结果**：
- 组件卸载时，`contentCache` 和 `loadingItems` 被清除
- 再次打开页面时，展开描述项应该重新请求API（缓存已清除）

### 5. 并发加载（同一描述项多次展开）

**步骤**：
1. 快速连续点击展开同一个描述项多次
2. 观察网络请求

**预期结果**：
- 只发起一次API请求（`loadingItems` Set防止重复请求）
- 所有展开操作共享同一个Promise
- 内容加载完成后，所有展开操作都能获取到内容

### 6. 多个描述项独立缓存

**步骤**：
1. 展开描述项A
2. 展开描述项B
3. 折叠描述项A
4. 再次展开描述项A

**预期结果**：
- 描述项A和B的缓存相互独立
- 描述项A的缓存仍然有效（不重新请求）
- 描述项B的缓存仍然有效

## 实现细节

### 缓存数据结构

```javascript
// contentCache: Map<descId, contentData>
// loadingItems: Set<descId>
```

### 关键方法

1. **loadDescriptionContent(descId)**
   - 检查缓存，命中则直接返回
   - 检查加载状态，正在加载则等待
   - 未缓存则发起API请求
   - 请求成功后更新缓存

2. **clearContentCache()**
   - 清空 `contentCache` Map
   - 清空 `loadingItems` Set

### useEffect 清理

```javascript
useEffect(() => {
  return () => {
    clearContentCache()
  }
}, [clearContentCache])
```

## 注意事项

1. 缓存只在当前组件实例中有效
2. 页面刷新会清除所有缓存
3. 缓存不会持久化到localStorage或sessionStorage
4. 组件卸载时自动清除缓存，避免内存泄漏






