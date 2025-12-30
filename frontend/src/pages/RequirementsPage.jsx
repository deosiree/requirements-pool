import { useState, useEffect, useCallback } from 'react'
import { Table, Tag, Button, Space, Input, Select, message, Popconfirm, Modal, Checkbox, Divider, Tooltip } from 'antd'
import { useNavigate } from 'react-router-dom'
import { SearchOutlined, EyeOutlined, DeleteOutlined, SettingOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons'
import { requirementsAPI } from '../services/api'
import dayjs from 'dayjs'

const { Search } = Input

// 优先级选项
const priorityOptions = [
  { label: '高', value: '高' },
  { label: '中', value: '中' },
  { label: '低', value: '低' },
]

// 难易程度选项
const difficultyOptions = [
  { label: '高', value: '高' },
  { label: '中', value: '中' },
  { label: '低', value: '低' },
]

// localStorage key
const COLUMN_PREFERENCES_KEY = 'requirements_table_column_preferences'
// sessionStorage key for list state
const LIST_STATE_KEY = 'requirements_list_state'

// 保存列表状态到 sessionStorage
const saveListState = (pagination, searchFilters, sortConfig) => {
  try {
    const state = {
      pagination,
      searchFilters,
      sortConfig,
    }
    sessionStorage.setItem(LIST_STATE_KEY, JSON.stringify(state))
  } catch (e) {
    console.error('保存列表状态失败:', e)
  }
}

// 从 sessionStorage 加载列表状态
const loadListState = () => {
  try {
    const saved = sessionStorage.getItem(LIST_STATE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (e) {
    console.error('读取列表状态失败:', e)
  }
  return null
}

// 所有列的配置
const ALL_COLUMNS_CONFIG = [
  { key: 'id', title: 'ID', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'title', title: '标题', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'category', title: '分类', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'difficulty', title: '难易程度', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'priority', title: '优先级', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'status', title: '状态', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'affectedProjects', title: '影响项目', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'tags', title: '标签', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'updatedAt', title: '修改时间', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'createdAt', title: '创建时间', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'action', title: '操作', searchable: false, searchType: null, defaultVisible: true, fixed: true },
]

function RequirementsPage() {
  const navigate = useNavigate()
  const [requirements, setRequirements] = useState([])
  const [loading, setLoading] = useState(false)
  
  // 分页状态管理
  const [pagination, setPagination] = useState(() => {
    const state = loadListState()
    return state?.pagination || {
      current: 1,
      pageSize: 10,
    }
  })
  
  // 列显示状态和查询条件
  const [columnPreferences, setColumnPreferences] = useState(() => {
    // 从 localStorage 读取用户偏好
    try {
      const saved = localStorage.getItem(COLUMN_PREFERENCES_KEY)
      if (saved) {
        return JSON.parse(saved)
      }
    } catch (e) {
      console.error('读取列偏好失败:', e)
    }
    // 默认全部显示
    return ALL_COLUMNS_CONFIG.reduce((acc, col) => {
      acc[col.key] = { visible: col.defaultVisible, searchValue: '' }
      return acc
    }, {})
  })
  
  const [columnSettingsVisible, setColumnSettingsVisible] = useState(false)
  
  // 编辑状态
  const [editingCell, setEditingCell] = useState(null) // { rowId, columnKey } 或 null
  const [editingValue, setEditingValue] = useState(null)
  
  // 排序状态
  const [sortConfig, setSortConfig] = useState(() => {
    const state = loadListState()
    return state?.sortConfig || null
  }) // { columnKey, order: 'ascend' | 'descend' } 或 null
  
  // 查询条件状态
  const [searchFilters, setSearchFilters] = useState(() => {
    const state = loadListState()
    return state?.searchFilters || {
      id: '',
      title: '',
      category: 'all',
      difficulty: 'all',
      priority: 'all',
      status: 'all',
      affectedProjects: '',
      tags: [],
      updatedAt: '',
      createdAt: '',
    }
  })

  // 选中状态管理（使用 Set 存储所有选中的需求ID，跨分页保持）
  const [selectedRowKeys, setSelectedRowKeys] = useState(() => {
    return new Set()
  })

  const loadRequirements = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await requirementsAPI.getAll()
      const now = dayjs().format('YYYY-MM-DD HH:mm:ss')
      
      // 检查并更新缺失的 updatedAt
      const requirementsToUpdate = (data || []).filter(req => {
        // 检查 updatedAt 是否存在且有效
        return !req.updatedAt || req.updatedAt === '' || !dayjs(req.updatedAt).isValid()
      })
      
      if (requirementsToUpdate.length > 0) {
        // 批量更新缺失的 updatedAt
        const updatePromises = requirementsToUpdate.map(req => 
          requirementsAPI.update(req.id, { updatedAt: now })
        )
        
        try {
          await Promise.all(updatePromises)
          // 重新加载数据以确保显示最新状态
          const { data: updatedData } = await requirementsAPI.getAll()
          setRequirements(updatedData || [])
        } catch (updateError) {
          console.error('更新缺失的 updatedAt 失败:', updateError)
          // 即使更新失败，也显示原始数据
          setRequirements(data || [])
        }
      } else {
        setRequirements(data || [])
      }
    } catch (error) {
      message.error('加载需求列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  // 数据加载相关
  useEffect(() => {
    loadRequirements()
  }, [loadRequirements])

  // 状态持久化相关
  // 保存列偏好到 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(COLUMN_PREFERENCES_KEY, JSON.stringify(columnPreferences))
    } catch (e) {
      console.error('保存列偏好失败:', e)
    }
  }, [columnPreferences])

  // 自动保存列表状态到 sessionStorage
  useEffect(() => {
    saveListState(pagination, searchFilters, sortConfig)
  }, [pagination, searchFilters, sortConfig])

  const handleDelete = async (id) => {
    try {
      await requirementsAPI.delete(id)
      message.success('删除成功')
      loadRequirements()
    } catch (error) {
      message.error('删除失败')
    }
  }

  // 批量删除处理函数
  const handleBatchDelete = async () => {
    if (selectedRowKeys.size === 0) {
      message.warning('请先选择要删除的需求')
      return
    }

    try {
      const ids = Array.from(selectedRowKeys)
      const result = await requirementsAPI.deleteBatch(ids)
      
      if (result.data) {
        const { deletedCount, failedIds } = result.data
        if (failedIds && failedIds.length > 0) {
          message.warning(`成功删除 ${deletedCount} 条需求，${failedIds.length} 条删除失败`)
        } else {
          message.success(`成功删除 ${deletedCount} 条需求`)
        }
      } else {
        message.success('批量删除成功')
      }
      
      // 清空选中状态
      setSelectedRowKeys(new Set())
      // 重新加载数据
      loadRequirements()
    } catch (error) {
      message.error('批量删除失败')
    }
  }

  // 双击编辑处理函数
  const handleCellDoubleClick = useCallback((rowId, columnKey) => {
    // 不可编辑的列：ID、序号、操作列、创建时间、修改时间
    if (['id', 'index', 'action', 'createdAt', 'updatedAt'].includes(columnKey)) {
      return
    }
    const requirement = requirements.find(req => req.id === rowId)
    if (!requirement) return
    
    let initialValue = requirement[columnKey]
    // 处理数组类型
    if (columnKey === 'affectedProjects' || columnKey === 'tags') {
      initialValue = Array.isArray(initialValue) ? initialValue : []
    }
    
    setEditingCell({ rowId, columnKey })
    setEditingValue(initialValue)
  }, [requirements])

  // 保存编辑
  const handleCellSave = useCallback(async (rowId, columnKey, value) => {
    try {
      await requirementsAPI.update(rowId, { [columnKey]: value })
      message.success('保存成功')
      // 获取更新后的需求数据（包含后端自动更新的 updatedAt）
      try {
        const { data: updatedReq } = await requirementsAPI.getById(rowId)
        // 更新本地状态，包括 updatedAt
        setRequirements(prev => prev.map(req => 
          req.id === rowId ? updatedReq : req
        ))
      } catch (getError) {
        // 如果获取失败，只更新编辑的字段（updatedAt 会在下次加载时更新）
        console.warn('获取更新后的需求失败，仅更新编辑字段:', getError)
        setRequirements(prev => prev.map(req => 
          req.id === rowId ? { ...req, [columnKey]: value } : req
        ))
      }
      setEditingCell(null)
      setEditingValue(null)
    } catch (error) {
      message.error('保存失败')
    }
  }, [])

  // 取消编辑
  const handleCellCancel = useCallback(() => {
    setEditingCell(null)
    setEditingValue(null)
  }, [])

  // 排序处理函数
  const handleSort = useCallback((columnKey) => {
    // 不可排序的列：序号、操作列
    if (['index', 'action'].includes(columnKey)) {
      return
    }
    
    setSortConfig(prev => {
      const isSameColumn = prev && prev.columnKey === columnKey
      const currentOrder = isSameColumn ? prev.order : null
      
      switch (columnKey) {
        case 'createdAt':
        case 'updatedAt': {
          // 时间列排序逻辑：降序（最新） -> 升序（最早） -> 取消排序
          if (!currentOrder) {
            // 首次点击或切换列：默认降序（最新时间）
            return { columnKey, order: 'descend' }
          } else if (currentOrder === 'descend') {
            // 降序 -> 升序（最早时间）
            return { columnKey, order: 'ascend' }
          } else if (currentOrder === 'ascend') {
            // 升序 -> 取消排序
            return null
          }
          break
        }
        default: {
          // 其他列的排序逻辑：升序 -> 降序 -> 取消排序
          if (!currentOrder) {
            // 首次点击或切换列：默认升序
            return { columnKey, order: 'ascend' }
          } else if (currentOrder === 'ascend') {
            // 升序 -> 降序
            return { columnKey, order: 'descend' }
          } else if (currentOrder === 'descend') {
            // 降序 -> 取消排序
            return null
          }
          break
        }
      }
      // 默认返回 null（防御性编程）
      return null
    })
  }, [])

  const getPriorityColor = (priority) => {
    const colors = {
      '高': 'red',
      '中': 'orange',
      '低': 'green',
    }
    return colors[priority] || 'default'
  }

  const getStatusColor = (status) => {
    const colors = {
      '待评估': 'default',
      '已评估': 'processing',
      '规划中': 'warning',
      '开发中': 'processing',
      '测试中': 'processing',
      '已完成': 'success',
      '已取消': 'error',
    }
    return colors[status] || 'default'
  }

  // 基于当前条件过滤需求列表
  const filteredRequirements = requirements.filter((req) => {
    // ID 查询
    if (searchFilters.id && !req.id?.toString().includes(searchFilters.id)) {
      return false
    }
    // 标题查询
    if (searchFilters.title && !req.title?.toLowerCase().includes(searchFilters.title.toLowerCase())) {
      return false
    }
    // 分类查询
    if (searchFilters.category !== 'all' && req.category !== searchFilters.category) {
      return false
    }
    // 优先级查询
    if (searchFilters.priority !== 'all' && req.priority !== searchFilters.priority) {
      return false
    }
    // 难易程度查询
    if (searchFilters.difficulty !== 'all' && req.difficulty !== searchFilters.difficulty) {
      return false
    }
    // 状态查询
    if (searchFilters.status !== 'all' && req.status !== searchFilters.status) {
      return false
    }
    // 影响项目查询
    if (searchFilters.affectedProjects && 
        !req.affectedProjects?.some(p => p.toLowerCase().includes(searchFilters.affectedProjects.toLowerCase()))) {
      return false
    }
    // 标签查询
    if (searchFilters.tags.length > 0 && 
        !req.tags?.some(tag => searchFilters.tags.includes(tag))) {
      return false
    }
    // 创建时间查询
    if (searchFilters.createdAt && 
        !dayjs(req.createdAt).format('YYYY-MM-DD HH:mm').includes(searchFilters.createdAt)) {
      return false
    }
    // 修改时间查询
    if (searchFilters.updatedAt && 
        req.updatedAt && 
        !dayjs(req.updatedAt).format('YYYY-MM-DD HH:mm').includes(searchFilters.updatedAt)) {
      return false
    }
    return true
  })

  // 应用排序
  const sortedAndFilteredRequirements = (() => {
    if (!sortConfig) {
      return filteredRequirements
    }

    const { columnKey, order } = sortConfig
    const sorted = [...filteredRequirements].sort((a, b) => {
      let aVal = a[columnKey]
      let bVal = b[columnKey]

      // 处理数组类型（影响项目、标签）
      if (columnKey === 'affectedProjects' || columnKey === 'tags') {
        aVal = Array.isArray(aVal) ? aVal.length : 0
        bVal = Array.isArray(bVal) ? bVal.length : 0
        return order === 'ascend' ? aVal - bVal : bVal - aVal
      }

      // 处理优先级和难易程度（使用相同的排序映射）
      if (columnKey === 'priority' || columnKey === 'difficulty') {
        const orderMap = { '高': 3, '中': 2, '低': 1 }
        aVal = orderMap[aVal] || 0
        bVal = orderMap[bVal] || 0
        return order === 'ascend' ? aVal - bVal : bVal - aVal
      }

      // 处理日期
      if (columnKey === 'createdAt' || columnKey === 'updatedAt') {
        // 处理 null/undefined（理论上 updatedAt 不应该为空，但需要防御性编程）
        if (aVal == null) aVal = 0
        if (bVal == null) bVal = 0
        aVal = dayjs(aVal).valueOf() || 0
        bVal = dayjs(bVal).valueOf() || 0
        return order === 'ascend' ? aVal - bVal : bVal - aVal
      }

      // 处理字符串
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return order === 'ascend' 
          ? aVal.localeCompare(bVal, 'zh-CN')
          : bVal.localeCompare(aVal, 'zh-CN')
      }

      // 处理数字
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return order === 'ascend' ? aVal - bVal : bVal - aVal
      }

      // 处理 null/undefined
      if (aVal == null && bVal == null) return 0
      if (aVal == null) return order === 'ascend' ? -1 : 1
      if (bVal == null) return order === 'ascend' ? 1 : -1

      return 0
    })

    return sorted
  })()

  // 计算当前页显示的数据
  const currentPageData = (() => {
    const start = (pagination.current - 1) * pagination.pageSize
    const end = start + pagination.pageSize
    return sortedAndFilteredRequirements.slice(start, end)
  })()

  // 选中所有过滤后的数据（selections 下拉菜单使用）
  const selectAllEntry = useCallback(() => {
    const allIds = sortedAndFilteredRequirements.map(req => req.id)
    setSelectedRowKeys(new Set(allIds))
  }, [sortedAndFilteredRequirements])

  // 清空所有选中项（selections 下拉菜单使用）
  const clearAllEntry = useCallback(() => {
    setSelectedRowKeys(new Set())
  }, [])

  // 根据当前需求列表生成选项
  const tagOptions = Array.from(
    new Set(
      requirements.flatMap((req) => Array.isArray(req.tags) ? req.tags : [])
    )
  ).map((tag) => ({ label: tag, value: tag }))

  const categoryOptions = Array.from(
    new Set(requirements.map((req) => req.category).filter(Boolean))
  ).map((cat) => ({ label: cat, value: cat }))

  const projectOptions = Array.from(
    new Set(
      requirements.flatMap((req) => Array.isArray(req.affectedProjects) ? req.affectedProjects : []).filter(Boolean)
    )
  ).map((proj) => ({ label: proj, value: proj }))

  // 根据用户偏好生成显示的列
  const visibleColumns = ALL_COLUMNS_CONFIG.filter(col => columnPreferences[col.key]?.visible !== false)

  // 渲染排序图标
  const renderSortIcon = (columnKey) => {
    if (sortConfig && sortConfig.columnKey === columnKey) {
      return sortConfig.order === 'ascend' 
        ? <ArrowUpOutlined style={{ marginLeft: 4, color: '#1890ff' }} />
        : <ArrowDownOutlined style={{ marginLeft: 4, color: '#1890ff' }} />
    }
    return <ArrowUpOutlined style={{ marginLeft: 4, color: '#d9d9d9', opacity: 0.3 }} />
  }

  // 创建可排序的表头
  const createSortableTitle = (columnKey, titleText) => {
    // 不可排序的列：序号、操作列
    if (['index', 'action'].includes(columnKey)) {
      return titleText
    }
    return (
      <div 
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={() => handleSort(columnKey)}
      >
        {titleText}
        {renderSortIcon(columnKey)}
      </div>
    )
  }

  const columns = [
    {
      title: "序号",
      key: 'index',
      width: 80,
      fixed: 'left',
      render: (_, __, index) => {
        // 根据当前页码和页容量计算序号
        const serialNumber = (pagination.current - 1) * pagination.pageSize + index + 1
        return serialNumber
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('id', 'ID')}
          {columnPreferences.id?.visible !== false && (
            <Input
              size="small"
              placeholder="搜索ID"
              value={searchFilters.id}
              onChange={(e) => setSearchFilters({ ...searchFilters, id: e.target.value })}
              style={{ marginTop: 4 }}
              allowClear
            />
          )}
        </div>
      ),
      dataIndex: 'id',
      key: 'id',
      width: 120,
    },
    {
      title: (
        <div>
          {createSortableTitle('title', '标题')}
          {columnPreferences.title?.visible !== false && (
            <Input
              size="small"
              placeholder="搜索标题"
              value={searchFilters.title}
              onChange={(e) => setSearchFilters({ ...searchFilters, title: e.target.value })}
              style={{ marginTop: 4 }}
              allowClear
            />
          )}
        </div>
      ),
      dataIndex: 'title',
      key: 'title',
      width: 250,
      ellipsis: true,
      render: (text, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'title'
        if (isEditing) {
          return (
            <Input
              value={editingValue}
              onChange={(e) => setEditingValue(e.target.value)}
              onPressEnter={() => handleCellSave(record.id, 'title', editingValue)}
              onBlur={() => handleCellSave(record.id, 'title', editingValue)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
              autoFocus
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'title')}>
            {text || '-'}
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('category', '分类')}
          {columnPreferences.category?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选分类"
              value={searchFilters.category}
              onChange={(value) => setSearchFilters({ ...searchFilters, category: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
              options={[{ label: '全部分类', value: 'all' }, ...categoryOptions]}
            />
          )}
        </div>
      ),
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (text, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'category'
        if (isEditing) {
          return (
            <Select
              value={editingValue}
              onChange={(value) => handleCellSave(record.id, 'category', value)}
              style={{ width: '100%' }}
              autoFocus
              options={categoryOptions}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'category')}>
            {text || '-'}
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('priority', '优先级')}
          {columnPreferences.priority?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选优先级"
              value={searchFilters.priority}
              onChange={(value) => setSearchFilters({ ...searchFilters, priority: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
              options={[{ label: '全部优先级', value: 'all' }, ...priorityOptions]}
            />
          )}
        </div>
      ),
      dataIndex: 'priority',
      key: 'priority',
      width: 120,
      render: (priority, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'priority'
        if (isEditing) {
          return (
            <Select
              value={editingValue}
              onChange={(value) => handleCellSave(record.id, 'priority', value)}
              style={{ width: '100%' }}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
              options={priorityOptions}
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'priority')}>
            <Tag color={getPriorityColor(priority)}>{priority}</Tag>
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('difficulty', '难易程度')}
          {columnPreferences.difficulty?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选难易程度"
              value={searchFilters.difficulty}
              onChange={(value) => setSearchFilters({ ...searchFilters, difficulty: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
              options={[{ label: '全部难易程度', value: 'all' }, ...difficultyOptions]}
            />
          )}
        </div>
      ),
      dataIndex: 'difficulty',
      key: 'difficulty',
      width: 120,
      render: (difficulty, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'difficulty'
        if (isEditing) {
          return (
            <Select
              value={editingValue}
              onChange={(value) => handleCellSave(record.id, 'difficulty', value)}
              style={{ width: '100%' }}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
              options={difficultyOptions}
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'difficulty')}>
            <Tag color={getPriorityColor(difficulty)}>{difficulty || '-'}</Tag>
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('status', '状态')}
          {columnPreferences.status?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选状态"
              value={searchFilters.status}
              onChange={(value) => setSearchFilters({ ...searchFilters, status: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
              options={[
                { label: '全部状态', value: 'all' },
                { label: '待评估', value: '待评估' },
                { label: '已评估', value: '已评估' },
                { label: '规划中', value: '规划中' },
                { label: '开发中', value: '开发中' },
                { label: '测试中', value: '测试中' },
                { label: '已完成', value: '已完成' },
                { label: '已取消', value: '已取消' },
              ]}
            />
          )}
        </div>
      ),
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'status'
        if (isEditing) {
          return (
            <Select
              value={editingValue}
              onChange={(value) => handleCellSave(record.id, 'status', value)}
              style={{ width: '100%' }}
              autoFocus
              options={[
                { label: '待评估', value: '待评估' },
                { label: '已评估', value: '已评估' },
                { label: '规划中', value: '规划中' },
                { label: '开发中', value: '开发中' },
                { label: '测试中', value: '测试中' },
                { label: '已完成', value: '已完成' },
                { label: '已取消', value: '已取消' },
              ]}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'status')}>
            <Tag color={getStatusColor(status)}>{status}</Tag>
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('affectedProjects', '影响项目')}
          {columnPreferences.affectedProjects?.visible !== false && (
            <Input
              size="small"
              placeholder="搜索项目"
              value={searchFilters.affectedProjects}
              onChange={(e) => setSearchFilters({ ...searchFilters, affectedProjects: e.target.value })}
              style={{ marginTop: 4 }}
              allowClear
            />
          )}
        </div>
      ),
      dataIndex: 'affectedProjects',
      key: 'affectedProjects',
      width: 180,
      render: (projects, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'affectedProjects'
        if (isEditing) {
          return (
            <Select
              mode="tags"
              value={editingValue || []}
              onChange={(value) => handleCellSave(record.id, 'affectedProjects', value)}
              style={{ width: '100%' }}
              autoFocus
              options={projectOptions}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'affectedProjects')}>
            {projects?.join(', ') || '-'}
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('tags', '标签')}
          {columnPreferences.tags?.visible !== false && (
            <Select
              size="small"
              mode="multiple"
              placeholder="筛选标签"
              value={searchFilters.tags}
              onChange={(value) => setSearchFilters({ ...searchFilters, tags: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
              options={tagOptions}
            />
          )}
        </div>
      ),
      dataIndex: 'tags',
      key: 'tags',
      width: 250,
      render: (tags, record) => {
        const isEditing = editingCell?.rowId === record.id && editingCell?.columnKey === 'tags'
        if (isEditing) {
          return (
            <Select
              mode="tags"
              value={editingValue || []}
              onChange={(value) => handleCellSave(record.id, 'tags', value)}
              style={{ width: '100%' }}
              autoFocus
              options={tagOptions}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleCellCancel()
                }
              }}
            />
          )
        }
        return (
          <div onDoubleClick={() => handleCellDoubleClick(record.id, 'tags')}>
            {Array.isArray(tags) && tags.length > 0
              ? tags.map((tag) => (
                  <Tag key={tag} style={{ marginBottom: 4 }}>
                    {tag}
                  </Tag>
                ))
              : '-'}
          </div>
        )
      },
    },
    {
      title: (
        <div>
          {createSortableTitle('updatedAt', '修改时间')}
          {columnPreferences.updatedAt?.visible !== false && (
            <Input
              size="small"
              placeholder="搜索时间"
              value={searchFilters.updatedAt}
              onChange={(e) => setSearchFilters({ ...searchFilters, updatedAt: e.target.value })}
              style={{ marginTop: 4 }}
              allowClear
            />
          )}
        </div>
      ),
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 150,
      render: (time) => time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: (
        <div>
          {createSortableTitle('createdAt', '创建时间')}
          {columnPreferences.createdAt?.visible !== false && (
            <Input
              size="small"
              placeholder="搜索时间"
              value={searchFilters.createdAt}
              onChange={(e) => setSearchFilters({ ...searchFilters, createdAt: e.target.value })}
              style={{ marginTop: 4 }}
              allowClear
            />
          )}
        </div>
      ),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <div>
          <Tooltip title="查看">
            <Button
              type="link"
              icon={<EyeOutlined />}
              onClick={() => handleViewDetail(record.id)}
              size='small'
            >
            </Button>
          </Tooltip>
          <Popconfirm
            title="确定要删除这个需求吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Tooltip title="删除">
              <Button
                type="link"
                danger
                icon={<DeleteOutlined />}
                size='small'
              >
              </Button>
            </Tooltip>
          </Popconfirm>
        </div>
      ),
    },
  ].filter(col => {
    // 序号列和操作列始终显示
    if (col.key === 'index' || col.key === 'action') return true
    // 根据用户偏好过滤列
    return visibleColumns.some(vc => vc.key === col.key)
  })

  const handleColumnSettingsChange = (key, checked) => {
    setColumnPreferences({
      ...columnPreferences,
      [key]: {
        ...columnPreferences[key],
        visible: checked,
      },
    })
  }

  const handleResetFilters = () => {
    setSearchFilters({
      id: '',
      title: '',
      category: 'all',
      difficulty: 'all',
      priority: 'all',
      status: 'all',
      affectedProjects: '',
      tags: [],
      updatedAt: '',
      createdAt: '',
    })
  }

  // 处理页码和页容量切换
  const handlePageChange = (page, size) => {
    setPagination(prev => {
      // 如果页容量改变了，重置到第1页
      if (prev.pageSize !== size) {
        return {
          current: 1,
          pageSize: size,
        }
      }
      // 否则只是页码切换
      return {
        current: page,
        pageSize: size,
      }
    })
  }

  // 处理查看详情，保存状态后跳转
  const handleViewDetail = (id) => {
    saveListState(pagination, searchFilters, sortConfig)
    navigate(`/requirements/${id}`)
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* 按钮区域 - 固定，不滚动 */}
      <div style={{
        flexShrink: 0,
        padding: '16px 0',
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        gap: '16px',
        flexWrap: 'wrap',
        alignItems: 'center',
        background: '#fff',
      }}>
        <Button
          icon={<SettingOutlined />}
          onClick={() => setColumnSettingsVisible(true)}
        >
          展示列设置
        </Button>
        <Button onClick={handleResetFilters}>
          重置筛选
        </Button>
        {selectedRowKeys.size > 0 && (
          <Popconfirm
            title={`确定要删除选中的 ${selectedRowKeys.size} 条需求吗？`}
            onConfirm={handleBatchDelete}
            okText="确定"
            cancelText="取消"
          >
            <Button type="primary" danger>
              批量删除 ({selectedRowKeys.size})
            </Button>
          </Popconfirm>
        )}
        <Button type="primary" onClick={() => navigate('/requirements/add')}>
          添加需求
        </Button>
      </div>

      {/* Table 容器 - 占据剩余空间 */}
      <div className="requirements-table-container" style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
        {/* Table - 表头使用 sticky，Table 自己处理滚动 */}
        <Table
          className="requirements-table-sticky-header"
          columns={columns}
          dataSource={sortedAndFilteredRequirements}
          rowKey="id"
          loading={loading}
          rowSelection={{
            selectedRowKeys: currentPageData.map(req => req.id).filter(id => selectedRowKeys.has(id)),
            onSelect: (record, selected) => {
              const newSet = new Set(selectedRowKeys)
              if (selected) {
                newSet.add(record.id)
              } else {
                newSet.delete(record.id)
              }
              setSelectedRowKeys(newSet)
            },
            onSelectAll: (selected, selectedRows, changeRows) => {
              const newSet = new Set(selectedRowKeys)
              if (selected) {
                // 全选当前页：将当前页所有ID添加到集合
                currentPageData.forEach(req => newSet.add(req.id))
              } else {
                // 取消全选当前页：从集合中移除当前页所有ID
                currentPageData.forEach(req => newSet.delete(req.id))
              }
              setSelectedRowKeys(newSet)
            },
            onChange: (selectedKeys, selectedRows) => {
              // 这个回调主要用于处理 selections 下拉菜单
              // 但我们已经通过 onSelect 和 onSelectAll 处理了
            },
            selections: [
              {
                key: 'selectAll',
                text: '全部选择',
                onSelect: selectAllEntry,
              },
              {
                key: 'clearAll',
                text: '取消选择',
                onSelect: clearAllEntry,
              },
            ],
          }}
          scroll={{
            x: 1200,
            y: 'calc(100vh - 64px - 48px - 65px - 64px - 32px - 100px)' 
            // Header(64) + Content padding(48) + 按钮(65) + 分页器(64) + 间距(32)
          }}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条需求`,
            onChange: handlePageChange,
          }}
        />
      </div>

      <Modal
        title="展示列设置"
        open={columnSettingsVisible}
        onOk={() => setColumnSettingsVisible(false)}
        onCancel={() => setColumnSettingsVisible(false)}
        width={600}
      >
        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          <Divider orientation="left">选择要显示的列</Divider>
          <Space direction="vertical" style={{ width: '100%' }}>
            {ALL_COLUMNS_CONFIG.filter(col => col.key !== 'action').map(col => (
              <div key={col.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Checkbox
                  checked={columnPreferences[col.key]?.visible !== false}
                  onChange={(e) => handleColumnSettingsChange(col.key, e.target.checked)}
                >
                  {col.title}
                </Checkbox>
                {col.searchable && (
                  <span style={{ color: '#999', fontSize: '12px' }}>
                    {columnPreferences[col.key]?.visible !== false ? '✓ 可查询' : ''}
                  </span>
                )}
              </div>
            ))}
          </Space>
          <Divider />
          <div style={{ color: '#999', fontSize: '12px' }}>
            <p>提示：</p>
            <ul>
              <li>勾选的列将在表格中显示</li>
              <li>显示的列会在表头提供对应的查询功能</li>
              <li>操作列始终显示</li>
              <li>设置会自动保存到浏览器缓存</li>
            </ul>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default RequirementsPage

