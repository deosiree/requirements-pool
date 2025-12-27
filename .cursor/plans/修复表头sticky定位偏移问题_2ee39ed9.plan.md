---
name: 修复表头sticky定位偏移问题
overview: "修复表头内容偏移问题：将Table设置为自带滚动条（垂直和水平），表头相对于Table滚动容器固定（top: 0），按钮区域固定在Table外部。移除ContentBox的滚动，让Table自己处理滚动。"
todos:
  - id: modify-contentbox-layout
    content: "修改 ContentBox 区布局：从 overflowY: auto 改为 overflow: hidden，使用 flex 布局"
    status: pending
  - id: fix-button-area
    content: "调整按钮区域：设置为 flexShrink: 0，确保固定不滚动"
    status: pending
    dependencies:
      - modify-contentbox-layout
  - id: create-table-container
    content: "创建 Table 容器：设置 flex: 1, overflow: hidden, minHeight: 0，包裹 Table 组件"
    status: pending
    dependencies:
      - modify-contentbox-layout
  - id: update-table-scroll
    content: "修改 Table 的 scroll 配置：设置 x: 1200 和 y: calc(...)，让 Table 自己处理滚动"
    status: pending
    dependencies:
      - create-table-container
  - id: fix-header-sticky-top
    content: "修改表头 CSS：将 top: 65px 改为 top: 0，确保表头相对于 Table 滚动容器定位"
    status: pending
    dependencies:
      - update-table-scroll
  - id: test-header-no-offset
    content: 测试验证：表头内容不再偏移，表头固定在 Table 顶部
    status: pending
    dependencies:
      - fix-header-sticky-top
  - id: test-table-scrolling
    content: 测试验证：Table 有垂直和水平滚动条，按钮区域固定不滚动
    status: pending
    dependencies:
      - update-table-scroll
      - fix-button-area
---

# 修复表头sticky定位偏移问题

## 问题分析

### 当前问题

1. **表头内容偏移**：

- 表头设置了 `top: 65px`，导致表头内容向下偏移了 65px
- 这是因为 sticky 定位的 `top` 值是相对于滚动容器的偏移量
- 表头本身已经在正常位置，加上 `top: 65px` 就产生了额外的偏移

2. **滚动容器层级问题**：

- 当前：ContentBox 是滚动容器，Table 表头相对于 ContentBox 固定
- 问题：表头的 `top: 65px` 是相对于 ContentBox 的，导致偏移

3. **滚动条位置**：

- 当前：ContentBox 有垂直滚动条，Table 只有水平滚动条
- 期望：Table 应该有垂直和水平滚动条，ContentBox 不滚动

## 解决方案

### 核心思路

1. **改变滚动容器**：

- ContentBox 区不滚动（`overflow: hidden`）
- Table 自己处理滚动（设置 `scroll={{ x: 1200, y: 'calc(...)' }}`）

2. **表头定位调整**：

- 表头相对于 Table 的滚动容器固定
- 表头的 `top` 值应该是按钮区域的高度（65px），但这是相对于 Table 滚动容器的
- 或者，将按钮区域也放在 Table 滚动容器内，表头 `top: 0`

3. **布局结构重新设计**：

**方案 A（推荐）**：按钮区域在 Table 外部，Table 内部滚动

```javascript
ContentBox (flex: 1, overflow: hidden)
├── 按钮区域 (固定，不滚动)
└── Table 容器 (flex: 1, overflow: hidden)
    └── Table (scroll={{ x: 1200, y: 'calc(100% - 按钮高度)' }})
        ├── 表头 (sticky, top: 0)  ← 相对于 Table 滚动容器
        └── 数据行
```

**方案 B**：按钮区域和表头都在 Table 滚动容器内

```javascript
ContentBox (flex: 1, overflow: hidden)
└── Table 容器 (flex: 1, overflow: hidden)
    └── Table (scroll={{ x: 1200, y: 'calc(100% - 按钮高度)' }})
        ├── 按钮区域 (sticky, top: 0)
        ├── 表头 (sticky, top: 按钮高度)
        └── 数据行
```



### 推荐方案：方案 A

**实现步骤**：

1. **修改 ContentBox 区**：

- 从 `overflowY: 'auto'` 改为 `overflow: 'hidden'`
- 使用 `display: 'flex', flexDirection: 'column'`

2. **按钮区域**：

- 保持固定，不滚动（`flexShrink: 0`）

3. **Table 容器**：

- 创建新的容器包裹 Table
- 设置 `flex: 1, overflow: 'hidden', minHeight: 0`

4. **Table 组件**：

- 设置 `scroll={{ x: 1200, y: 'calc(100vh - ...)' }}`
- 计算垂直滚动高度：视口高度 - Header - Sider区域 - Content padding - 按钮区域高度
- 表头 sticky 定位：`top: 0`（相对于 Table 滚动容器）

5. **表头 CSS**：

- 修改 `top: 65px` 为 `top: 0`
- 或者，如果按钮区域在 Table 内，使用 `top: 65px`

## 技术实现细节

### 布局结构（方案 A）

```jsx
<div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
  {/* 按钮区域 - 固定 */}
  <div style={{ flexShrink: 0, padding: '16px 0', borderBottom: '1px solid #f0f0f0' }}>
    {/* 按钮内容 */}
  </div>
  
  {/* Table 容器 - 占据剩余空间 */}
  <div style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
    <Table
      scroll={{
        x: 1200,
        y: 'calc(100vh - 64px - 24px - 24px - 65px - 48px)' // Header + padding + 按钮 + 其他
      }}
      // ...
    />
  </div>
</div>
```



### 表头 CSS 修改

```css
.requirements-table-sticky-header .ant-table-thead > tr > th {
  position: sticky;
  top: 0; /* 相对于 Table 滚动容器，不是 ContentBox */
  z-index: 9;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
```



### 垂直滚动高度计算

需要计算 Table 的垂直滚动高度：

- 视口高度：`100vh`
- 减去 Header：`- 64px`
- 减去 Content padding（上下）：`- 24px * 2 = -48px`
- 减去按钮区域高度：`- 65px`
- 减去可能的其他间距：`- 约 48px`（分页器等）

简化计算：`calc(100vh - 64px - 48px - 65px - 48px)` = `calc(100vh - 225px)`或者使用更精确的方式：使用 ref 动态计算 Table 容器的高度。

## 实现步骤

1. 修改 RequirementsPage 布局结构

- ContentBox 改为 `overflow: 'hidden'`，使用 flex 布局
- 按钮区域设置为 `flexShrink: 0`
- 创建 Table 容器，设置 `flex: 1, overflow: 'hidden'`

2. 修改 Table 的 scroll 配置

- 设置 `scroll={{ x: 1200, y: 'calc(...)' }}`
- 计算合适的垂直滚动高度

3. 修改表头 CSS

- 将 `top: 65px` 改为 `top: 0`
- 确保表头相对于 Table 滚动容器定位

4. 测试验证

- 验证表头不再偏移
- 验证 Table 有垂直和水平滚动条
- 验证按钮区域固定不滚动
- 验证表头固定在 Table 顶部

## 注意事项

1. **垂直滚动高度计算**：

- 需要精确计算，避免 Table 高度超出容器
- 可以使用动态计算（ref）或固定计算值

2. **表头定位**：

- 表头的 sticky 定位是相对于 Table 的滚动容器（`.ant-table-body`）
- 不是相对于外层的 ContentBox

3. **水平滚动**：

- Table 的水平滚动会自动同步表头和数据行
- 不需要额外处理

4. **分页器位置**：