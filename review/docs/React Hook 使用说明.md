# React Hook 使用说明

本文档详细说明 React Hook 的用法，特别是项目中常用的几个 Hook。

## 目录

1. [useState - 状态管理](#1-usestate---状态管理)
2. [useEffect - 副作用处理](#2-useeffect---副作用处理)
3. [useCallback - 函数记忆化](#3-usecallback---函数记忆化)
4. [useParams - 获取路由参数](#4-useparams---获取路由参数)
5. [useNavigate - 编程式导航](#5-usenavigate---编程式导航)
6. [useSearchParams - 处理 URL 查询参数](#6-usesearchparams---处理-url-查询参数)
7. [Hook 使用规则](#hook-使用规则)

---

## 1. useState - 状态管理

### 作用

在函数组件中添加状态（数据存储）。组件可以根据状态的变化自动重新渲染。

### 语法

```javascript
const [state, setState] = useState(initialValue)
```

- `state`：当前状态值
- `setState`：用于更新状态的函数
- `initialValue`：状态的初始值（只在组件首次渲染时使用）

### 基本示例

#### 数字状态

```javascript
function Counter() {
  const [count, setCount] = useState(0)
  
  return (
    <div>
      <p>当前计数：{count}</p>
      <button onClick={() => setCount(count + 1)}>增加</button>
      <button onClick={() => setCount(count - 1)}>减少</button>
      <button onClick={() => setCount(0)}>重置</button>
    </div>
  )
}
```

#### 字符串状态

```javascript
function Input() {
  const [text, setText] = useState('')
  
  return (
    <input 
      value={text}
      onChange={(e) => setText(e.target.value)}
      placeholder="请输入文本"
    />
  )
}
```

#### 对象状态

```javascript
function UserProfile() {
  const [user, setUser] = useState({ 
    name: '张三', 
    age: 20,
    email: 'zhangsan@example.com'
  })
  
  // 更新对象时，必须创建新对象（不可变性原则）
  const updateAge = () => {
    setUser({ ...user, age: user.age + 1 })
    // 错误写法：setUser(user.age = 21) ❌
  }
  
  return (
    <div>
      <p>姓名：{user.name}</p>
      <p>年龄：{user.age}</p>
      <button onClick={updateAge}>年龄+1</button>
    </div>
  )
}
```

#### 数组状态

```javascript
function TodoList() {
  const [todos, setTodos] = useState(['学习 React', '写代码'])
  
  const addTodo = (newTodo) => {
    setTodos([...todos, newTodo])  // 添加新项
  }
  
  const removeTodo = (index) => {
    setTodos(todos.filter((_, i) => i !== index))  // 删除指定项
  }
  
  return (
    <ul>
      {todos.map((todo, index) => (
        <li key={index}>
          {todo}
          <button onClick={() => removeTodo(index)}>删除</button>
        </li>
      ))}
    </ul>
  )
}
```

### 函数式更新

当新状态依赖于前一个状态时，使用函数式更新：

```javascript
function Counter() {
  const [count, setCount] = useState(0)
  
  // 方式1：直接使用值（可能有问题）
  const increment1 = () => {
    setCount(count + 1)  // 如果快速点击多次，可能丢失更新
  }
  
  // 方式2：使用函数式更新（推荐）
  const increment2 = () => {
    setCount(prevCount => prevCount + 1)  // 总是基于最新状态
  }
  
  // 函数式更新可以确保获取到最新的状态值
  const incrementByTwo = () => {
    setCount(prev => prev + 1)
    setCount(prev => prev + 1)  // 两次调用都会基于最新值
  }
  
  return <button onClick={increment2}>计数：{count}</button>
}
```

### 重要点

1. **状态更新是异步的**：调用 `setState` 后，状态不会立即更新，而是在下一次渲染时更新
2. **状态更新会触发重新渲染**：每次调用 `setState`，组件都会重新渲染
3. **不可变性**：更新数组或对象时，必须创建新的数组或对象，不能直接修改原值
4. **初始化函数**：如果初始值需要复杂计算，可以传入函数

```javascript
// 初始值计算复杂时，使用函数（只执行一次）
const [data, setData] = useState(() => {
  const expensiveValue = calculateExpensiveValue()
  return expensiveValue
})
```

---

## 2. useEffect - 副作用处理

### 作用

处理副作用操作，如：
- 数据获取（API 调用）
- 订阅事件
- 手动修改 DOM
- 定时器
- 日志记录

### 语法

```javascript
useEffect(() => {
  // 副作用代码
  return () => {
    // 清理函数（可选）
  }
}, [依赖项数组])
```

### 三种使用方式

#### 方式1：每次渲染都执行

```javascript
useEffect(() => {
  console.log('组件渲染了')
})  // 没有依赖项数组 = 每次渲染都执行
```

**注意**：这种方式可能导致性能问题，很少使用。

#### 方式2：只在组件挂载时执行一次

```javascript
useEffect(() => {
  // 组件加载后执行一次
  console.log('组件已挂载')
  fetchData()
}, [])  // 空数组 = 只在组件挂载时执行一次
```

**常见用途**：
- 获取初始数据
- 设置订阅
- 初始化第三方库

#### 方式3：依赖项变化时执行

```javascript
useEffect(() => {
  // 当 userId 变化时执行
  fetchUserData(userId)
  console.log('userId 变化了：', userId)
}, [userId])  // 依赖 userId
```

**依赖多个值**：
```javascript
useEffect(() => {
  // 当 pagination、searchFilters 或 sortConfig 任一变化时执行
  saveListState(pagination, searchFilters, sortConfig)
}, [pagination, searchFilters, sortConfig])
```

### 清理函数（Cleanup）

当组件卸载或依赖项变化前，执行清理操作（如取消订阅、清除定时器）。

#### 定时器示例

```javascript
function Timer() {
  const [seconds, setSeconds] = useState(0)
  
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(prev => prev + 1)
    }, 1000)
    
    // 清理函数：组件卸载或重新执行 effect 前调用
    return () => {
      clearInterval(timer)
      console.log('定时器已清除')
    }
  }, [])  // 空数组 = 只在挂载时执行，卸载时清理
  
  return <div>已运行：{seconds} 秒</div>
}
```

#### 订阅示例

```javascript
function ChatRoom({ roomId }) {
  useEffect(() => {
    const subscription = subscribeToMessages(roomId, (message) => {
      console.log('收到消息：', message)
    })
    
    // 清理函数：取消订阅
    return () => {
      unsubscribe(subscription)
    }
  }, [roomId])  // roomId 变化时，先取消旧订阅，再创建新订阅
  
  return <div>聊天室：{roomId}</div>
}
```

### 实际项目示例

#### 示例1：加载数据

```javascript
function RequirementDetailPage() {
  const { id } = useParams()
  const [requirement, setRequirement] = useState(null)
  const [loading, setLoading] = useState(false)
  
  useEffect(() => {
    const loadRequirement = async () => {
      setLoading(true)
      try {
        const { data } = await requirementsAPI.getById(id)
        setRequirement(data)
      } catch (error) {
        console.error('加载失败', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadRequirement()
  }, [id])  // id 变化时重新加载
  
  if (loading) return <div>加载中...</div>
  return <div>{requirement?.title}</div>
}
```

#### 示例2：自动保存状态（本项目中的用法）

```javascript
function RequirementsPage() {
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 })
  const [searchFilters, setSearchFilters] = useState({})
  const [sortConfig, setSortConfig] = useState(null)
  
  // 当分页、查询条件或排序配置变化时，自动保存到 sessionStorage
  useEffect(() => {
    saveListState(pagination, searchFilters, sortConfig)
  }, [pagination, searchFilters, sortConfig])
  
  // 组件首次挂载时也会执行，但这是安全的
  // 因为初始状态就是从 sessionStorage 加载的
}
```

### 重要注意事项

1. **依赖项数组必须包含所有使用的外部值**，否则可能得到过期的值（闭包陷阱）
2. **不要在 useEffect 中直接修改依赖项**，这会导致无限循环
3. **清理函数是可选的**，但定时器、订阅等必须清理
4. **避免在 useEffect 中定义 async 函数**，应该这样写：

```javascript
// ❌ 错误
useEffect(async () => {
  const data = await fetchData()
}, [])

// ✅ 正确
useEffect(() => {
  const fetchData = async () => {
    const data = await fetchData()
  }
  fetchData()
}, [])
```

### useEffect 的位置和顺序

#### 基本原则

1. **必须在组件顶层调用**：不能在条件语句、循环或嵌套函数中
2. **多个 useEffect 按声明顺序执行**：React 会按照它们在组件中出现的顺序依次执行
3. **位置不影响功能（通常）**：只要在顶层，放在组件的不同位置通常不会影响功能

#### 执行顺序

当组件渲染时，所有的 useEffect 会按照声明顺序依次执行：

```javascript
function MyComponent() {
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')
  
  // 第一个 useEffect：会先执行
  useEffect(() => {
    console.log('第一个 effect 执行')
  }, [count])
  
  // 第二个 useEffect：会在第一个之后执行
  useEffect(() => {
    console.log('第二个 effect 执行')
  }, [name])
  
  // 第三个 useEffect：会在第二个之后执行
  useEffect(() => {
    console.log('第三个 effect 执行')
  }, [])
}
```

**执行顺序**：
1. 第一个 useEffect（依赖 count）
2. 第二个 useEffect（依赖 name）
3. 第三个 useEffect（无依赖，只在挂载时执行）

#### 代码组织建议

虽然位置不影响功能，但良好的代码组织可以提高可读性和可维护性。推荐按功能分组：

```javascript
function RequirementsPage() {
  // 1. 状态定义
  const [requirements, setRequirements] = useState([])
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 })
  const [searchFilters, setSearchFilters] = useState({})
  
  // 2. 数据加载相关的 useEffect
  useEffect(() => {
    loadRequirements()
  }, [])
  
  // 3. 状态持久化相关的 useEffect（放在一起）
  useEffect(() => {
    // 保存列偏好到 localStorage
    localStorage.setItem('preferences', JSON.stringify(columnPreferences))
  }, [columnPreferences])
  
  useEffect(() => {
    // 保存列表状态到 sessionStorage
    saveListState(pagination, searchFilters, sortConfig)
  }, [pagination, searchFilters, sortConfig])
  
  // 4. 其他业务逻辑
  const handleDelete = () => { ... }
  
  // 5. 渲染
  return <div>...</div>
}
```

#### 为什么把相关的 useEffect 放在一起？

1. **逻辑清晰**：功能相似的代码放在一起，更容易理解
2. **易于维护**：修改相关功能时，代码都在附近
3. **代码可读性**：分组后，代码结构更清晰

**示例对比**：

❌ **不推荐**（分散在各处）：
```javascript
function Component() {
  const [a, setA] = useState(0)
  
  useEffect(() => {
    saveA(a)  // 保存状态 A
  }, [a])
  
  const [b, setB] = useState(0)
  
  const handleClick = () => { ... }
  
  useEffect(() => {
    saveB(b)  // 保存状态 B（离状态定义很远）
  }, [b])
}
```

✅ **推荐**（按功能分组）：
```javascript
function Component() {
  // 状态定义
  const [a, setA] = useState(0)
  const [b, setB] = useState(0)
  
  // 状态持久化（放在一起）
  useEffect(() => {
    saveA(a)
  }, [a])
  
  useEffect(() => {
    saveB(b)
  }, [b])
  
  // 业务逻辑
  const handleClick = () => { ... }
}
```

#### 注意事项

1. **不要依赖执行顺序来做逻辑**：虽然 useEffect 按顺序执行，但应该避免依赖这个顺序来实现业务逻辑
2. **相互独立的 useEffect 可以任意排序**：如果两个 useEffect 互不依赖，它们的顺序可以调整
3. **有依赖关系的要注意顺序**：如果一个 useEffect 的结果被另一个使用，需要考虑顺序

```javascript
// 示例：依赖关系
const [data, setData] = useState(null)

// 先加载数据
useEffect(() => {
  fetchData().then(setData)
}, [])

// 后处理数据（依赖于 data）
useEffect(() => {
  if (data) {
    processData(data)
  }
}, [data])
```

---

## 3. useCallback - 函数记忆化

### 作用

缓存函数，避免不必要的函数重新创建。主要用于性能优化，特别是当函数作为 props 传递给子组件时。

### 语法

```javascript
const memoizedCallback = useCallback(
  () => {
    // 函数体
  },
  [依赖项]  // 只有当依赖项变化时，函数才会重新创建
)
```

### 为什么需要 useCallback？

每次组件重新渲染时，函数会被重新创建：

```javascript
function Parent() {
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')
  
  // 每次 Parent 重新渲染，handleClick 都是新函数
  const handleClick = () => {
    console.log('点击了')
  }
  
  return (
    <div>
      <input value={name} onChange={e => setName(e.target.value)} />
      <Child onClick={handleClick} />  {/* Child 可能因此重新渲染 */}
    </div>
  )
}
```

### 使用 useCallback 优化

```javascript
function Parent() {
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')
  
  // 使用 useCallback 缓存函数
  const handleClick = useCallback(() => {
    console.log('点击了')
  }, [])  // 空数组 = 函数永远不会重新创建
  
  return (
    <div>
      <input value={name} onChange={e => setName(e.target.value)} />
      <Child onClick={handleClick} />  {/* Child 不会因为 handleClick 变化而重新渲染 */}
    </div>
  )
}
```

### 带依赖项的使用

```javascript
function UserProfile({ userId }) {
  const [count, setCount] = useState(0)
  
  // 当 userId 变化时，函数才会重新创建
  const loadUserData = useCallback(() => {
    fetchUserData(userId)
  }, [userId])
  
  return (
    <div>
      <button onClick={loadUserData}>加载用户数据</button>
      <button onClick={() => setCount(count + 1)}>计数：{count}</button>
    </div>
  )
}
```

### 与 React.memo 配合使用

```javascript
// 子组件使用 React.memo 避免不必要的重新渲染
const Child = React.memo(({ onClick }) => {
  console.log('Child 渲染了')
  return <button onClick={onClick}>点击</button>
})

function Parent() {
  const [count, setCount] = useState(0)
  
  // 使用 useCallback 确保函数引用稳定
  const handleClick = useCallback(() => {
    console.log('点击了')
  }, [])
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>计数：{count}</button>
      <Child onClick={handleClick} />  {/* 当 count 变化时，Child 不会重新渲染 */}
    </div>
  )
}
```

### 何时使用 useCallback

1. **函数作为 props 传递给用 React.memo 优化的子组件**
2. **函数作为其他 Hook 的依赖项**（如 useEffect）
3. **函数计算成本很高**（较少见）

### 何时不需要 useCallback

1. **函数不会作为 props 传递**：大多数情况下不需要
2. **子组件没有使用 React.memo**：useCallback 没有意义
3. **函数依赖项经常变化**：useCallback 没有优化效果

---

## 4. useParams - 获取路由参数

### 作用

从 URL 路径中提取动态参数（路由参数）。

### 语法

```javascript
const params = useParams()
```

### 路由配置示例

```javascript
// 路由配置
<Route path="/requirements/:id" element={<RequirementDetailPage />} />
<Route path="/user/:userId/posts/:postId" element={<PostPage />} />

// URL 示例
// /requirements/123
// /user/456/posts/789
```

### 基本使用

```javascript
function RequirementDetailPage() {
  // 从 URL 路径中提取 id 参数
  const { id } = useParams()
  // 如果 URL 是 /requirements/123，则 id = "123"
  
  return <div>需求 ID：{id}</div>
}
```

### 多个参数

```javascript
function PostPage() {
  const { userId, postId } = useParams()
  // URL: /user/456/posts/789
  // userId = "456"
  // postId = "789"
  
  return (
    <div>
      <p>用户 ID：{userId}</p>
      <p>文章 ID：{postId}</p>
    </div>
  )
}
```

### 项目中的实际应用

```javascript
function RequirementDetailPage() {
  const { id } = useParams()  // 从 URL 提取需求 ID
  const [requirement, setRequirement] = useState(null)
  
  useEffect(() => {
    if (id) {
      loadRequirement(id)  // 使用 id 加载数据
    }
  }, [id])  // id 变化时重新加载
  
  return <div>{requirement?.title}</div>
}
```

### 注意事项

1. **参数值总是字符串类型**，如果需要数字，需要转换：
   ```javascript
   const { id } = useParams()
   const numericId = parseInt(id, 10)
   ```

2. **URL 参数变化会触发组件重新渲染**

---

## 5. useNavigate - 编程式导航

### 作用

在代码中执行页面跳转（编程式导航），类似于传统网页中的 `<a>` 标签，但在代码中控制。

### 语法

```javascript
const navigate = useNavigate()
```

### 基本用法

```javascript
function MyComponent() {
  const navigate = useNavigate()
  
  const handleClick = () => {
    navigate('/requirements')  // 跳转到需求列表页
  }
  
  return <button onClick={handleClick}>跳转</button>
}
```

### 常见操作

#### 1. 跳转到指定路径

```javascript
navigate('/requirements')           // 跳转到需求列表
navigate('/requirements/123')       // 跳转到需求详情
navigate('/requirements/add')       // 跳转到添加需求页面
```

#### 2. 后退/前进

```javascript
navigate(-1)  // 后退一页（等同于浏览器的后退按钮）
navigate(1)   // 前进一页
navigate(-2)  // 后退两页
```

#### 3. 替换当前历史记录

```javascript
// 正常跳转（会在浏览器历史中留下记录）
navigate('/requirements')

// 替换当前记录（不会在历史中留下记录，用户点击后退会跳过这一页）
navigate('/requirements', { replace: true })
```

#### 4. 带状态传递

```javascript
navigate('/requirements', {
  state: { from: 'detail', message: '保存成功' }
})

// 在目标页面中获取状态
const location = useLocation()
const { from, message } = location.state || {}
```

### 项目中的实际应用

```javascript
function RequirementDetailPage() {
  const navigate = useNavigate()
  
  const handleSave = async () => {
    await saveRequirement()
    message.success('保存成功')
    navigate('/requirements')  // 保存后跳转回列表页
  }
  
  const handleCancel = () => {
    navigate('/requirements')  // 取消编辑，返回列表页
  }
  
  return (
    <div>
      <button onClick={handleSave}>保存</button>
      <button onClick={handleCancel}>取消</button>
      <button onClick={() => navigate(-1)}>返回</button>
    </div>
  )
}
```

### 注意事项

1. **navigate 是同步的**，但路由跳转本身是异步的
2. **使用 replace: true 时**，当前页面不会出现在浏览器历史中
3. **带状态的导航**，状态只在当前会话中有效，刷新页面会丢失

---

## 6. useSearchParams - 处理 URL 查询参数

### 作用

获取和修改 URL 中的查询字符串（query string），例如 `?edit=true&tab=details`。

### 语法

```javascript
const [searchParams, setSearchParams] = useSearchParams()
```

### URL 示例

```
/requirements/123?edit=true&tab=details&page=2
```

### 获取查询参数

```javascript
function RequirementDetailPage() {
  const [searchParams] = useSearchParams()
  
  // 获取单个参数
  const edit = searchParams.get('edit')        // "true"（字符串）
  const tab = searchParams.get('tab')          // "details"
  const page = searchParams.get('page')        // "2"
  
  // 获取所有参数
  const allParams = Object.fromEntries(searchParams.entries())
  // { edit: "true", tab: "details", page: "2" }
  
  // 检查参数是否存在
  const hasEdit = searchParams.has('edit')     // true
  
  return (
    <div>
      {edit === 'true' ? '编辑模式' : '浏览模式'}
    </div>
  )
}
```

### 修改查询参数

#### 方式1：完全替换

```javascript
function MyComponent() {
  const [searchParams, setSearchParams] = useSearchParams()
  
  const enableEdit = () => {
    // 完全替换所有参数
    setSearchParams({ edit: 'true', tab: 'details' })
  }
  
  return <button onClick={enableEdit}>进入编辑模式</button>
}
```

#### 方式2：保留现有参数，只修改部分

```javascript
function MyComponent() {
  const [searchParams, setSearchParams] = useSearchParams()
  
  const switchTab = (newTab) => {
    // 保留现有参数，只修改 tab
    setSearchParams(prev => {
      prev.set('tab', newTab)
      return prev
    })
  }
  
  // 或者创建一个新对象
  const switchTab2 = (newTab) => {
    const newParams = new URLSearchParams(searchParams)
    newParams.set('tab', newTab)
    setSearchParams(newParams)
  }
  
  return (
    <button onClick={() => switchTab('details')}>切换到详情</button>
  )
}
```

### 项目中的实际应用

```javascript
function RequirementDetailPage() {
  const { id } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  
  // 检查是否是编辑模式
  const isEdit = searchParams.get('edit') === 'true'
  
  const enterEditMode = () => {
    // 进入编辑模式，添加 edit=true 参数
    setSearchParams({ edit: 'true' })
  }
  
  const exitEditMode = () => {
    // 退出编辑模式，清除 edit 参数
    setSearchParams(prev => {
      prev.delete('edit')
      return prev
    })
    // 或者完全替换
    // navigate(`/requirements/${id}`, { replace: true })
  }
  
  return (
    <div>
      {isEdit ? (
        <div>
          <p>编辑模式</p>
          <button onClick={exitEditMode}>取消编辑</button>
        </div>
      ) : (
        <button onClick={enterEditMode}>编辑</button>
      )}
    </div>
  )
}
```

### 注意事项

1. **参数值总是字符串**，需要手动转换类型
2. **使用 setSearchParams 会触发组件重新渲染**
3. **修改参数会更新 URL 和浏览器历史**

---

## Hook 使用规则

React Hook 有两个重要规则，违反这些规则会导致程序出错：

### 规则1：只在函数组件的顶层调用 Hook

❌ **错误示例**：
```javascript
function MyComponent() {
  if (condition) {
    const [count, setCount] = useState(0)  // ❌ 错误！
  }
  
  for (let i = 0; i < 10; i++) {
    useEffect(() => {}, [])  // ❌ 错误！
  }
  
  function handleClick() {
    const [name, setName] = useState('')  // ❌ 错误！
  }
}
```

✅ **正确示例**：
```javascript
function MyComponent() {
  // ✅ 在组件顶层调用
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')
  
  useEffect(() => {
    // ✅ 在 useEffect 内部可以使用
  }, [])
  
  const handleClick = () => {
    // ✅ 可以使用 state 和 setter，但不能调用新的 Hook
    setCount(count + 1)
  }
  
  if (condition) {
    // ✅ 可以使用之前定义的 state
    return <div>{count}</div>
  }
}
```

### 规则2：只在 React 函数组件或自定义 Hook 中调用

❌ **错误示例**：
```javascript
// ❌ 不能在普通函数中调用
function regularFunction() {
  const [count, setCount] = useState(0)  // 错误！
}

// ❌ 不能在类组件中调用
class MyClass extends React.Component {
  render() {
    const [count, setCount] = useState(0)  // 错误！
    return <div>{count}</div>
  }
}
```

✅ **正确示例**：
```javascript
// ✅ 在函数组件中调用
function MyComponent() {
  const [count, setCount] = useState(0)
  return <div>{count}</div>
}

// ✅ 在自定义 Hook 中调用
function useCustomHook() {
  const [count, setCount] = useState(0)
  return { count, setCount }
}
```

### 为什么有这些规则？

React 通过调用顺序来追踪 Hook 的状态。如果 Hook 的调用顺序发生变化（如在条件语句中），React 就无法正确追踪状态，导致 bug。

### 如何遵循规则

1. **不要在条件语句中调用 Hook**
2. **不要在循环中调用 Hook**
3. **不要在嵌套函数中调用 Hook**
4. **总是在组件顶层调用 Hook**

### 多个 Hook 的顺序

虽然多个 Hook 之间的顺序通常不会影响功能（除了有依赖关系的情况），但保持良好的组织很重要：

#### 推荐的 Hook 组织顺序

```javascript
function MyComponent() {
  // 1. 路由相关的 Hook
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  
  // 2. 状态管理 Hook（useState）
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')
  const [data, setData] = useState(null)
  
  // 3. 计算值或派生状态（如果有）
  const doubleCount = count * 2
  
  // 4. 函数记忆化 Hook（useCallback, useMemo）
  const handleClick = useCallback(() => {
    console.log('点击')
  }, [])
  
  // 5. 副作用 Hook（useEffect）
  useEffect(() => {
    // 数据加载
    loadData()
  }, [])
  
  useEffect(() => {
    // 状态持久化
    saveState(count)
  }, [count])
  
  // 6. 自定义 Hook（如果有）
  const customData = useCustomHook()
  
  // 7. 事件处理函数
  const handleSubmit = () => { ... }
  
  // 8. 渲染逻辑
  return <div>...</div>
}
```

#### 实际项目示例

```javascript
function RequirementsPage() {
  // 路由 Hook
  const navigate = useNavigate()
  
  // 状态 Hook
  const [requirements, setRequirements] = useState([])
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 })
  const [searchFilters, setSearchFilters] = useState({})
  const [sortConfig, setSortConfig] = useState(null)
  
  // 回调函数
  const loadRequirements = useCallback(async () => {
    // ...
  }, [])
  
  // 副作用：数据加载
  useEffect(() => {
    loadRequirements()
  }, [loadRequirements])
  
  // 副作用：状态持久化（相关的放在一起）
  useEffect(() => {
    localStorage.setItem('preferences', JSON.stringify(columnPreferences))
  }, [columnPreferences])
  
  useEffect(() => {
    saveListState(pagination, searchFilters, sortConfig)
  }, [pagination, searchFilters, sortConfig])
  
  // 业务逻辑函数
  const handleDelete = () => { ... }
  const handleSort = () => { ... }
  
  return <div>...</div>
}
```

#### 为什么顺序重要？

1. **代码可读性**：按逻辑分组，更容易理解代码结构
2. **依赖关系清晰**：相关的 Hook 放在一起，依赖关系更明显
3. **便于维护**：修改相关功能时，代码都在附近
4. **React 依赖调用顺序**：虽然不影响功能，但保持一致的顺序有助于调试

---

## 总结

| Hook | 作用 | 主要用途 |
|------|------|---------|
| `useState` | 状态管理 | 存储和更新组件状态 |
| `useEffect` | 副作用处理 | 数据获取、订阅、DOM 操作、定时器 |
| `useCallback` | 函数记忆化 | 性能优化，避免不必要的函数重新创建 |
| `useParams` | 获取路由参数 | 从 URL 路径中提取参数 |
| `useNavigate` | 编程式导航 | 在代码中跳转页面 |
| `useSearchParams` | 处理查询参数 | 获取和修改 URL 查询字符串 |

记住：Hook 必须在函数组件的顶层调用，不能放在条件语句、循环或嵌套函数中！

