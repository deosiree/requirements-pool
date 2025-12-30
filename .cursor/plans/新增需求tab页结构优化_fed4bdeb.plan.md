---
name: 新增需求tab页结构优化
overview: ""
todos: []
---

# 新增需求tab页

结构优化

## 目标

在新增需求模式下，实现与编辑态一致的tab页结构：

- 默认打开基础信息页，所有信息可编辑
- 需求详情页只展示需求项列表，不显示基本信息
- 保持与编辑态的结构一致性

## 当前问题

在 `RequirementDetailPage.jsx` 中，新增模式（`isAddMode = id === 'add'`）下：

- 只有 `detail` tab，缺少 `basic` tab
- 默认激活 `detail` tab
- 与编辑态的结构不一致

## 实现方案

### 1. 修改tab页配置

**文件**: `frontend/src/pages/RequirementDetailPage.jsx`

- 在新增模式下也显示 `basic` tab（当前只在非新增模式下显示）