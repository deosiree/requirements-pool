# 需求池改进实施计划

按照任务清单顺序执行以下变更。

## ⚠️ 预先准备 (Backend)
安装依赖 `multer` 以支持图片上传功能。
- `npm install multer`

---

## 第一步：Markdown 预览与渲染修复
**目标**：解决浏览态下表格、代码块等样式丢失的问题，保持与编辑态一致。

### 1. Frontend: 修改 `RequirementDetailPage.jsx`
- 引入 `@uiw/react-md-editor` 的预览组件。
- **变更点**: 
    - 将浏览态使用的 `react-markdown` 组件替换为 `<MDEditor.Markdown source={value} />`。
    - 这样可以直接复用编辑器的自带样式（包括表格边框、代码高亮等）。
- **验证**:
    - 在编辑态创建一个包含表格和代码块的需求。
    - 保存后在详情页确认样式正确显示。

### 测试方案
1. **表格测试**: 输入 `| title | content |
| --- | --- |
| test | value |`，保存后确认浏览态显示带边框的表格。
2. **代码块测试**: 输入 ```js
console.log(1)
```，保存后确认浏览态显示灰色背景和语法高亮。
3. **引用块测试**: 输入 `> 引用文本`，保存后确认浏览态显示左侧竖线样式。

---

## 第 1.5 步：代码质量优化与重构
**目标**：彻底移除 `react-markdown` 依赖，并消除 `RequirementDetailPage.jsx` 中的重复逻辑。

### 1. Frontend: 清理 MarkdownEditor
- [Modify] `MarkdownEditor.jsx`:
    - 移除 `import ReactMarkdown`.
    - 将 `<ReactMarkdown>` 替换为 `<MDEditor.Markdown source={value} />`.
    - 确保包裹 `<div data-color-mode="light">` 以保持样式一致。

### 2. Frontend: 重构 RequirementDetailPage
- [Refactor] 提取数据转换函数 `formatRequirementData(data)`：
    - 统一处理 `category`, `tags`, `affectedProjects` 的数组化逻辑。
    - 统一处理空值保护。
- [Apply] 在 `useEffect` (添加模式)、`useEffect` (编辑模式) 和 `handleCancel` 中复用此函数。

### 测试方案
1. **组件渲染验证**: 确认所有使用 `MarkdownEditor` 的地方（编辑页、详情页）均无报错，且样式正常。
2. **重构回归测试**:
    - **添加模式**: 进入添加页，确认默认值（功能、中、中等）加载正确。
    - **编辑模式**: 进入编辑页，确认原有数据（Tag、Project 等）回填正确。
    - **取消操作**: 修改部分数据后点击取消，确认表单重置为初始数据。

---

## 第二步：需求详情页左侧目录导航
**目标**：为长文档提供便捷的导航功能，支持层级折叠和悬浮。

### 1. Frontend: 目录提取逻辑
- **新建 Hook**: `useMarkdownTOC(markdownContent)`
    - 使用正则表达式 `/(#+) (.*)/g` 提取所有标题及其层级。
    - 将平铺的标题数组转换为树形结构 `[{ title, level, slug, children: [] }]`。
    - 为每个标题生成唯一 `slug`（作为锚点 ID）。

### 2. Frontend: 修改 `RequirementDetailPage.jsx`
- **布局调整**:
    - 将原有内容区域改为 `flex` 布局。
    - 左侧新增固定宽度的 `aside` 区域（如 250px），右侧为原有内容。
    - 左侧区域设置为 `position: sticky; top: 80px; height: calc(100vh - 100px); overflow-y: auto;` 以实现悬浮和独立滚动。
- **目录组件**:
    - 渲染提取出的 TOC 树。
    - 使用递归组件渲染层级。
    - 增加“折叠/展开”图标控制子级显示（默认折叠）。
    - 点击标题时，使用 `document.getElementById(slug).scrollIntoView()` 平滑滚动。
- **Markdown 渲染适配**:
    - 自定义 `MDEditor.Markdown` 的 `components` 属性。
    - 重写 `h1`~`h6` 渲染，为每个标题注入对应的 `id={slug}`，确保锚点跳转生效。

### 测试方案
1. **渲染测试**: 输入包含 H1, H2, H3 的 Markdown 文本，保存后确认左侧生成对应的目录树。
2. **折叠测试**: 默认情况下，确认只显示一级标题（或顶级层级），点击展开图标后显示子标题。
3. **跳转测试**: 点击左侧目录的“H2 标题”，确认右侧页面平滑滚动到对应位置。
4. **悬浮测试**: 向下滚动页面，确认左侧目录栏位置固定不动，且如果目录过长，鼠标在左侧可独立滚动目录。

---

## 第三步：支持多个 Markdown 描述
**目标**：允许用户添加多段描述（如“总结”、“详细实现”），并支持折叠。

### 1. Frontend: 数据结构改造
- **状态管理**: 修改 `RequirementDetailPage.jsx` 中的 `editData`。
    - 兼容性处理：加载时，如果 `description` 是普通字符串，转换为 `[{ id: 1, title: '描述 1', content: description, expanded: true }]`。如果是 JSON 字符串，则解析为对象数组。
- **提交逻辑**:
    - 在 `handleSubmit` 中，将描述数组序列化为 JSON 字符串后再提交给后端。
    - 这样后端 `MarkdownFileManager` 会将其作为文本写入 `.md` 文件，无需修改后端存储逻辑。

### 2. Frontend: UI 实现
- **编辑器区域**: 
    - 使用循环渲染多个 `Collapse` (折叠面板) 或自定义卡片。
    - 每一个面板内包含一个 `MarkdownEditor`。
    - 顶部添加“添加描述块”按钮。
    - 每个块提供“删除”和“修改标题”的功能。
- **浏览态**: 
    - 同样遍历数组，渲染多个折叠面板显示预览内容。

### 测试方案
1. **新增测试**: 点击“添加描述块”，输入标题和内容，确认界面正确增加了一个输入框。
2. **折叠测试**: 点击折叠按钮，确认内容区域隐藏/显示；刷新页面后检查折叠状态（默认折叠或展开）。
3. **持久化测试**: 提交保存后重新进入详情页，确认所有添加的描述块内容、标题顺序均正确。
4. **兼容性测试**: 打开一个旧的需求（description 为纯字符串），确认能正确显示为单个描述块，且以后保存时自动升级为新结构。

---

## 第三步：修复内容撤销 (Ctrl+Z) 问题
**目标**：修复 Markdown 编辑器内无法撤销文本修改的问题。

### 1. Frontend: 调查与修复
- **原因分析**: Antd Form 的受控模式可能在每次按键时重置了 Editor 的状态，或者 Editor 被重新挂载导致历史记录丢失。
- **方案**: 
    - 检查 `MarkdownEditor` 组件是否被不必要地重新渲染（key 变化）。
    - 尝试将 `MarkdownEditor` 封装为非受控组件（只在 onBlur 时回传值）或使用 `useMemo` 优化。
    - 尝试将 `MarkdownEditor` 封装为非受控组件（只在 onBlur 时回传值）或使用 `useMemo` 优化。
    - 验证 `@uiw/react-md-editor` 的 `history` 属性支持情况。

### 测试方案
1. **基本回退**:在编辑器输入 "ABC"，按 Backspace 删掉 "C"，按 Ctrl+Z，确认 "C" 恢复。
2. **中文输入**: 使用输入法输入中文 "测试"，按 Ctrl+Z，确认能正确回退到输入前的状态。
3. **多步回退**: 连续输入三行文字，连续按三次 Ctrl+Z，确认依次撤销。

---

## 第四步：图片粘贴上传
**目标**：支持 Ctrl+V 粘贴图片自动上传。

### 1. Backend: 新增上传接口
- **新建 `backend/src/routes/upload.js`**:
    - 配置 `multer` 存储到 `public/uploads`。
    - 提供 `POST /api/upload` 接口，返回文件 URL。
- **注册路由**: 在 `backend/src/api/index.js` 中注册。
- **静态资源**: 确保 `server.js` 开放 `public` 目录访问。

### 2. Frontend: 集成粘贴功能
- **修改 `MarkdownEditor.jsx`**:
    - 监听 `onPaste` 事件。
    - 检测 `clipboardData.items` 是否包含图片文件。
    - 如果有，调用上传接口。
    - 检测 `clipboardData.items` 是否包含图片文件。
    - 如果有，调用上传接口。
    - 上传成功后，在光标处插入 `![image](url)`。

### 测试方案
1. **粘贴上传**: 使用截图工具截图，在编辑器 Ctrl+V，观察是否出现 "Uploading..." 或类似提示，随后变为 Markdown 图片语法。
2. **预览确认**: 切换到预览模式/浏览态，确认图片能正常加载显示。
3. **异常处理**: 尝试粘贴非图片文件，确认不会触发上传逻辑或报错。

---

## 第五步：自定义快捷键与注释
**目标**：汉化提示信息，添加自定义快捷键。

### 1. Frontend: 配置 Editor
- **修改 `MarkdownEditor.jsx`**:
    - 使用 `commandsLayout` 和 `commands` 属性。
    - 自定义工具栏按钮的 `help` 文本为中文。
    - 使用 `keyCommand` 或 `extraCommands` 绑定快捷键：
        - `Ctrl+Shift+7`: 插入有序列表
    - 使用 `keyCommand` 或 `extraCommands` 绑定快捷键：
        - `Ctrl+Shift+7`: 插入有序列表
        - `Ctrl+Shift+8`: 插入无序列表

### 测试方案
1. **工具栏提示**: 鼠标悬停在加粗、斜体等按钮上，确认 tooltip 显示为中文（如“加粗”、“斜体”）。
2. **快捷键触发**: 光标聚焦编辑器，按下 `Ctrl+Shift+7`，确认当前行变为 `1. `；按下 `Ctrl+Shift+8`，确认变为 `- `。

---

## 第六步：需求复制功能
**目标**：一键复制需求，保留大部分信息但重置 ID 和标题。

### 1. Frontend: 实现复制逻辑
- **修改 `RequirementDetailPage.jsx`**:
    - 在详情页顶部添加“复制”按钮。
    - 点击事件：
        - 获取当前 `requirement` 数据。
        - 移除 `id`, `createdAt`, `updatedAt`。
        - 设置 `title` 为 `${originTitle}_1`。
        - 将处理后的数据存入 `editData` 并切换到“添加模式”（或者带参数跳转到添加页）。
        - 设置 `title` 为 `${originTitle}_1`。
        - 将处理后的数据存入 `editData` 并切换到“添加模式”（或者带参数跳转到添加页）。
- **验证**: 
    - 复制后无需手动重新填写入内容，直接点击提交即可生成新需求。

### 测试方案
1. **功能入口**: 进入任意需求详情页，确认顶部出现“复制”按钮。
2. **数据验证**: 点击复制，跳转到添加页，检查：
    - 标题是否自动追加 `_1`。
    - 描述、标签、优先级等内容是否与原需求一致。
    - ID 字段应当为空（或显示自动生成的新ID）。
3. **保存流程**: 修改部分内容后点击提交，确认生成了一条全新的需求记录，且原需求不受影响。

