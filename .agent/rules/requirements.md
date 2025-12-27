---
trigger: always_on
---

边实现需求边写生成任务文档和相关技术文档，提供给我学习，辅助我成长为架构师。

## 项目结构

```
requirements-pool/
├── backend/                    # 后端项目（独立）
│   ├── src/
│   │   ├── config.js          # 配置文件
│   │   ├── routes             # 路由
│   │   ├── storage/           # 存储层抽象
│   │   ├── middleware/        # 中间件
│   │   ├── requirementsManager.js
│   │   ├── analyzer.js
│   │   ├── cli.js
│   │   ├── requirements/      # 数据目录
│   │   └── test/              # 后端测试脚本
│   ├── server.js              # Web API 服务器
│   ├── package.json
│   └── README.md
├── frontend/                   # 前端项目（独立）
│   ├── src/
│   │   ├── components/        # 公共组件
│   │   ├── pages/             # 页面组件
│   │   ├── services/          # API 服务
│   │   ├── styles/            # 样式文件
│   │   └── test/              # 前端测试脚本
│   ├── package.json
│   └── vite.config.js
├── test/                       # 前后端联动测试
│   └── test-integration.js
├── package.json                # 统一启动脚本
└── README.md
```


每个任务完成后，使用git commit命令提交当前修改，commit描述为你完成任务的摘要，要求符合 Git 提交规范
### Git 提交规范

Git 提交信息（Commit Message）的规范核心是**清晰、简洁、结构化**，目的是提升团队协作效率、便于追溯历史、自动化生成日志（如 CHANGELOG）。目前行业通用标准是 **[Conventional Commits](https://www.conventionalcommits.org/)**（约定式提交），以下是详细规范和实操指南：

#### **一、核心规范：结构化提交信息**

提交信息需包含 **「类型」「描述」**，可选 **「作用域」「正文」「脚注」**，格式如下：

```
<类型>[可选作用域]: <描述>

[可选正文]

[可选脚注]
```

#### **二、各部分详解**

1. **类型（Type）：必填，说明提交性质**

用**小写英文**，代表本次提交的核心变更类型，常用类型如下（按优先级排序）：

| 类型       | 含义                                                    | 示例场景                               |
| ---------- | ------------------------------------------------------- | -------------------------------------- |
| `feat`     | 新增功能（feature）                                     | 添加用户登录模块、新增API接口          |
| `fix`      | 修复 bug（bug fix）                                     | 修复订单支付超时问题、修正表单验证逻辑 |
| `docs`     | 文档更新（documentation）                               | 更新 README、补充 API 注释             |
| `style`    | 代码格式调整（不影响逻辑，如空格、缩进、分号）          | 统一代码缩进为 2 空格、移除多余空行    |
| `refactor` | 重构（既不新增功能也不修复 bug，如代码优化、结构调整）  | 拆分复杂函数、优化循环逻辑             |
| `test`     | 测试相关（添加/修改测试用例）                           | 新增单元测试、修复测试脚本             |
| `chore`    | 构建/工具链相关（不影响业务代码，如依赖更新、配置修改） | 升级 Webpack 版本、修改 ESLint 规则    |
| `perf`     | 性能优化（performance）                                 | 优化图片加载速度、减少数据库查询次数   |
| `ci`       | CI/CD 配置变更（如 GitHub Actions、Jenkins）            | 新增自动部署脚本、修改构建流程         |
| `build`    | 构建系统变更（如 Webpack、Rollup 配置）                 | 调整打包输出目录、新增代码压缩插件     |

2. **作用域（Scope）：可选，说明影响范围**

用**小写英文**，指定变更涉及的模块/组件/功能，增强可读性。例如：

- 前端项目：`auth`（认证模块）、`cart`（购物车）、`ui`（UI组件）
- 后端项目：`user`（用户服务）、`order`（订单服务）、`db`（数据库）

示例：`feat(auth): add social login`（新增社交登录功能，作用于 auth 模块）

3. **描述（Description）：必填，简洁说明变更**

- **用祈使句**（动词原形开头，如“add”“fix”“update”），首字母**小写**，结尾**不加句号**。
- 长度控制在 **50 字符以内**（便于快速浏览）。
- 避免模糊表述（如“update code”“fix bug”），需具体说明做了什么。

✅ 正确示例：`add user profile editing feature`

❌ 错误示例：`updated some code`（模糊）、`Fixed a problem`（不具体）

4. **正文（Body）：可选，详细说明变更**

- 解释**为什么改**（背景）、**改了什么**（细节）、**与之前的区别**（如有）。
- 用空行分隔，每行不超过 72 字符（避免换行混乱）。

示例：

```
feat(order): add order cancellation feature

- Allow users to cancel unpaid orders within 30 minutes
- Add cancellation reason dropdown (5 optional reasons)
- Send notification to admin when order is cancelled
```

5. **脚注（Footer）：可选，关联 Issue/破坏性变更**

- **关联 Issue**：用 `Fixes #123`（修复 Issue #123）、`Closes #456`（关闭 Issue #456）。
- **破坏性变更**：用 `BREAKING CHANGE:`开头，说明变更影响和迁移方案（需大写，后跟冒号）。

示例：

```
fix(api): correct timestamp format in response

BREAKING CHANGE: The `createdAt` field now returns ISO 8601 format (e.g., "2024-05-20T12:34:56Z") instead of Unix timestamp. Update client parsing logic accordingly.

Fixes #789
```