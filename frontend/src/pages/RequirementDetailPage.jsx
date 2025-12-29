import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Space,
  message,
  Tabs,
  Alert,
  Spin,
  Form,
  Input,
  Select,
  Modal,
} from 'antd'

import {
  ArrowLeftOutlined,
  EditOutlined,
  DeleteOutlined,
  BarChartOutlined,
} from '@ant-design/icons'
import { requirementsAPI } from '../services/api'
import AnalysisView from '../components/AnalysisView'
import MarkdownEditor from '../components/MarkdownEditor'
import DescriptionItem from '../components/DescriptionItem'
import dayjs from 'dayjs'
import { formatRequirementData, formatSubmitData } from '../utils/formatData'
import { updateOptionsFromRequirement } from '../utils/updateOptions'
import { useMarkdownTOC } from '../hooks/useMarkdownTOC'
import { Anchor } from 'antd' // 使用 Antd Anchor 组件来实现平滑滚动和高亮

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

// 状态选项
const statusOptions = [
  { label: '待评估', value: '待评估' },
  { label: '已评估', value: '已评估' },
  { label: '规划中', value: '规划中' },
  { label: '开发中', value: '开发中' },
  { label: '测试中', value: '测试中' },
  { label: '已完成', value: '已完成' },
  { label: '已取消', value: '已取消' },
]



function RequirementDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isEdit = searchParams.get('edit') === 'true'
  const isAddMode = id === 'add'

  const [requirement, setRequirement] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [editData, setEditData] = useState(null) // 控制编辑态的核心状态
  const [saving, setSaving] = useState(false)
  const [activeTabKey, setActiveTabKey] = useState('detail') // 当前激活的tab
  const editForm = Form.useForm()[0]
  const [tagOptions, setTagOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([{ label: '功能', value: '功能' }])
  const [projectOptions, setProjectOptions] = useState([])

  // 前端缓存机制：存储已加载的描述项内容
  const [contentCache, setContentCache] = useState(new Map())
  const [loadingItems, setLoadingItems] = useState(new Set())

  // 描述项管理状态
  const [expandedKeys, setExpandedKeys] = useState(new Set()) // 展开的描述项ID集合
  const [descriptionItems, setDescriptionItems] = useState([]) // 描述项列表
  const [newItemEditing, setNewItemEditing] = useState(null) // 跟踪新创建项，需要进入编辑态
  const [editingDescriptionItems, setEditingDescriptionItems] = useState(new Set()) // 跟踪正在编辑的描述项ID（只跟踪内容编辑态）

  const loadRequirement = useCallback(async () => {
    if (isAddMode) return // 添加模式不需要加载数据
    setLoading(true)
    try {
      const { data } = await requirementsAPI.getById(id)
      setRequirement(data)
    } catch (error) {
      message.error('加载需求失败')
    } finally {
      setLoading(false)
    }
  }, [id, isAddMode])

  useEffect(() => {
    loadRequirement()
  }, [loadRequirement])

  // 当需求加载完成时，初始化描述项列表
  useEffect(() => {
    if (requirement) {
      // 处理描述项：支持新格式（descriptionItems数组）和旧格式（description字符串）
      if (requirement.descriptionItems && Array.isArray(requirement.descriptionItems)) {
        setDescriptionItems(requirement.descriptionItems)
      } else if (requirement.description) {
        // 向后兼容：将旧格式转换为新格式
        setDescriptionItems([{
          id: 'desc_default',
          title: '需求描述',
          filePath: requirement.descriptionPath || 'default.md'
        }])
      } else {
        setDescriptionItems([])
      }
    }
  }, [requirement])

  // 加载描述项内容（懒加载，带缓存）
  const loadDescriptionContent = useCallback(async (descId) => {
    // 新增模式：从本地状态读取内容
    if (isAddMode) {
      const item = descriptionItems.find(i => i.id === descId)
      if (item) {
        const content = item.content || ''
        // 更新缓存
        setContentCache(prev => {
          const newCache = new Map(prev)
          newCache.set(descId, { content })
          return newCache
        })
        return { content }
      }
      return null
    }

    if (!id) return null

    // 检查缓存
    if (contentCache.has(descId)) {
      return contentCache.get(descId)
    }

    // 检查是否正在加载
    if (loadingItems.has(descId)) {
      // 等待加载完成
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

    // 开始加载
    setLoadingItems(prev => new Set(prev).add(descId))
    try {
      // API拦截器已经返回response.data，所以这里直接使用响应
      const response = await requirementsAPI.getDescriptionContent(id, descId)
      const data = response.data || response
      setContentCache(prev => {
        const newCache = new Map(prev)
        newCache.set(descId, data)
        return newCache
      })
      return data
    } catch (error) {
      // 只在descId有效时才显示错误消息，避免undefined导致的重复错误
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
  }, [id, isAddMode, contentCache, loadingItems, descriptionItems])

  // 清除内容缓存（组件卸载时）
  const clearContentCache = useCallback(() => {
    setContentCache(new Map())
    setLoadingItems(new Set())
  }, [])

  // 组件卸载时清除缓存
  useEffect(() => {
    return () => {
      clearContentCache()
    }
  }, [clearContentCache])

  // 描述项管理方法
  const handleToggleExpand = useCallback((descId) => {
    setExpandedKeys(prev => {
      const newSet = new Set(prev)
      if (newSet.has(descId)) {
        newSet.delete(descId)
      } else {
        newSet.add(descId)
      }
      return newSet
    })
  }, [])

  const handleUpdateTitle = useCallback(async (descId, newTitle) => {
    // 新增模式：只更新本地状态
    if (isAddMode) {
      setDescriptionItems(prev => prev.map(item =>
        item.id === descId ? { ...item, title: newTitle } : item
      ))
      if (editData && editData.descriptionItems) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: prev.descriptionItems.map(item =>
            item.id === descId ? { ...item, title: newTitle } : item
          )
        }))
      }
      return
    }

    // 编辑模式：调用API更新
    if (!id) return
    try {
      await requirementsAPI.updateDescriptionMetadata(id, descId, newTitle)
      // 更新本地状态
      setDescriptionItems(prev => prev.map(item =>
        item.id === descId ? { ...item, title: newTitle } : item
      ))
      // 如果处于编辑模式，也需要更新editData
      if (editData && editData.descriptionItems) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: prev.descriptionItems.map(item =>
            item.id === descId ? { ...item, title: newTitle } : item
          )
        }))
      }
    } catch (error) {
      throw error
    }
  }, [id, isAddMode, editData])

  const handleUpdateContent = useCallback(async (descId, newContent) => {
    // 新增模式：只更新本地状态和缓存
    if (isAddMode) {
      setDescriptionItems(prev => prev.map(item =>
        item.id === descId ? { ...item, content: newContent } : item
      ))
      setContentCache(prev => {
        const newCache = new Map(prev)
        newCache.set(descId, { content: newContent })
        return newCache
      })
      if (editData && editData.descriptionItems) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: prev.descriptionItems.map(item =>
            item.id === descId ? { ...item, content: newContent } : item
          )
        }))
      }
      return
    }

    // 编辑模式：调用API更新
    if (!id) return
    try {
      await requirementsAPI.updateDescriptionContent(id, descId, newContent)
      // 更新缓存
      setContentCache(prev => {
        const newCache = new Map(prev)
        const cached = newCache.get(descId) || {}
        newCache.set(descId, { ...cached, content: newContent })
        return newCache
      })
    } catch (error) {
      throw error
    }
  }, [id, isAddMode, editData])

  const handleDeleteDescriptionItem = useCallback(async (descId) => {
    // 至少保留一个描述项
    if (descriptionItems.length <= 1) {
      message.warning('至少需要保留一个描述项')
      return
    }

    // 新增模式：只更新本地状态
    if (isAddMode) {
      setDescriptionItems(prev => prev.filter(item => item.id !== descId))
      setContentCache(prev => {
        const newCache = new Map(prev)
        newCache.delete(descId)
        return newCache
      })
      setExpandedKeys(prev => {
        const newSet = new Set(prev)
        newSet.delete(descId)
        return newSet
      })
      if (editData && editData.descriptionItems) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: prev.descriptionItems.filter(item => item.id !== descId)
        }))
      }
      return
    }

    // 编辑模式：调用API删除
    if (!id) return
    try {
      await requirementsAPI.deleteDescriptionItem(id, descId)
      // 更新本地状态
      setDescriptionItems(prev => prev.filter(item => item.id !== descId))
      // 清除缓存
      setContentCache(prev => {
        const newCache = new Map(prev)
        newCache.delete(descId)
        return newCache
      })
      // 移除展开状态
      setExpandedKeys(prev => {
        const newSet = new Set(prev)
        newSet.delete(descId)
        return newSet
      })
      // 如果处于编辑模式，也需要更新editData
      if (editData && editData.descriptionItems) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: prev.descriptionItems.filter(item => item.id !== descId)
        }))
      }
    } catch (error) {
      throw error
    }
  }, [id, isAddMode, descriptionItems.length, editData])

  // 处理编辑态变化
  const handleEditingChange = useCallback((descId, isEditing) => {
    setEditingDescriptionItems(prev => {
      const newSet = new Set(prev)
      if (isEditing) {
        newSet.add(descId)
      } else {
        newSet.delete(descId)
      }
      return newSet
    })
    // 如果新项进入编辑态，清除标记
    if (newItemEditing === descId && isEditing) {
      setNewItemEditing(null)
    }
  }, [newItemEditing])

  const handleCreateDescriptionItem = useCallback(async () => {
    console.log('handleCreateDescriptionItem', editingDescriptionItems.size, isAddMode, editData)
    // 检查是否有编辑中的描述项（两种模式都需要）
    if (editingDescriptionItems.size > 0) {
      const editingNames = Array.from(editingDescriptionItems)
        .map(descId => {
          const item = descriptionItems.find(i => i.id === descId)
          return item?.title || '未知描述项'
        })
        .filter(Boolean)

      Modal.confirm({
        title: '有描述项正在编辑中',
        content: `请先保存以下描述项的编辑：${editingNames.join('、')}`,
        okText: '确定',
        onOk: () => { }
      })
      return
    }

    // 新增需求模式：本地管理描述项
    if (isAddMode) {
      const generateTempId = () => `temp_desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const newItem = {
        id: generateTempId(),
        title: '新描述项',
        filePath: '',
        content: ''
      }

      setDescriptionItems(prev => [...prev, newItem])
      setExpandedKeys(prev => new Set(prev).add(newItem.id))
      setNewItemEditing(newItem.id)

      if (editData) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: [...(prev.descriptionItems || []), newItem]
        }))
      }

      message.success('描述项已添加（将在提交需求时保存）')
      return
    }

    // 编辑已有需求模式：调用API立即创建
    try {
      const response = await requirementsAPI.createDescriptionItem(id, '新描述项', '')
      const newItem = response.data || response

      if (!newItem || !newItem.id) {
        console.error('创建描述项返回数据:', response)
        throw new Error('创建描述项失败：返回数据格式不正确')
      }

      setDescriptionItems(prev => [...prev, newItem])
      setExpandedKeys(prev => new Set(prev).add(newItem.id))
      setNewItemEditing(newItem.id)

      if (editData && editData.descriptionItems) {
        setEditData(prev => ({
          ...prev,
          descriptionItems: [...prev.descriptionItems, newItem]
        }))
      }
      message.success('描述项创建成功')
    } catch (error) {
      message.error('创建描述项失败：' + (error.message || '未知错误'))
    }
  }, [id, isAddMode, editData, editingDescriptionItems, descriptionItems])

  // 初始化 editData：添加模式
  useEffect(() => {
    if (isAddMode) {
      const defaultData = formatRequirementData({}, {
        category: ['功能'], // tags 模式需要数组
        priority: '中',
        difficulty: '中',
        status: '待评估',
        tags: [],
        affectedProjects: []
      })
      setEditData(defaultData)
      editForm.setFieldsValue(defaultData)
      
      // 同步初始化descriptionItems状态
      // 在添加模式下，自动创建一个处于编辑态的描述项
      if (defaultData.descriptionItems && Array.isArray(defaultData.descriptionItems) && defaultData.descriptionItems.length > 0) {
        setDescriptionItems(defaultData.descriptionItems)
        // 自动展开第一个描述项并设置为编辑态
        const firstItem = defaultData.descriptionItems[0]
        if (firstItem && firstItem.id) {
          setExpandedKeys(new Set([firstItem.id]))
          setNewItemEditing(firstItem.id)
        }
      } else {
        // 如果没有描述项，创建一个新的
        const generateTempId = () => `temp_desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        const newItem = {
          id: generateTempId(),
          title: '描述项 1',
          filePath: '',
          content: ''
        }
        setDescriptionItems([newItem])
        setExpandedKeys(new Set([newItem.id]))
        setNewItemEditing(newItem.id)
        // 同步更新 editData
        setEditData(prev => ({
          ...prev,
          descriptionItems: [newItem]
        }))
      }
    }
  }, [isAddMode, editForm])

  // 初始化 editData：编辑模式
  useEffect(() => {
    if (isEdit && requirement && !editData) {
      // 只有当 editData 为空时才设置，避免保存后重新进入编辑态
      const formData = formatRequirementData(requirement)
      setEditData(formData)
      editForm.setFieldsValue(formData)
    }
  }, [isEdit, requirement, editForm, editData])

  // ✅ 当 editData 变化时，同步更新表单值（替代 initialValues）
  useEffect(() => {
    if (editData) {
      editForm.setFieldsValue(editData)
    }
  }, [editData, editForm])

  // ✅ 合并加载：一次性获取所有需求，提取 tags、categories、projects
  // 注意：React.StrictMode 的双重渲染只在开发环境存在，生产环境会自动优化，无需特殊处理
  useEffect(() => {
    const loadAllOptions = async () => {
      try {
        const { data } = await requirementsAPI.getAll()
        const allTags = new Set()
        const allCategories = new Set(['功能']) // 默认包含"功能"
        const allProjects = new Set()

          ; (data || []).forEach((req) => {
            // 提取 tags
            ; (req.tags || []).forEach((t) => allTags.add(t))

            // 提取 categories
            if (req.category) {
              allCategories.add(req.category)
            }

            // 提取 projects
            if (Array.isArray(req.affectedProjects)) {
              req.affectedProjects.forEach((p) => {
                if (p) allProjects.add(p)
              })
            }
          })

        setTagOptions(Array.from(allTags).map((t) => ({ label: t, value: t })))
        setCategoryOptions(Array.from(allCategories).map((c) => ({ label: c, value: c })))
        setProjectOptions(Array.from(allProjects).map((p) => ({ label: p, value: p })))
      } catch {
        // 忽略错误，保持默认选项即可
      }
    }
    loadAllOptions()
  }, [])

  const handleAnalyze = async () => {
    if (isAddMode) return // 添加模式下不允许分析
    setAnalyzing(true)
    try {
      const result = await requirementsAPI.analyze(id)
      setAnalysis(result.data.analysis)
      message.success('分析完成')
    } catch (error) {
      message.error('分析失败')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSubmit = async (values) => {
    setSaving(true)
    try {
      // 合并表单值和状态中的descriptionItems
      const formValues = editForm.getFieldsValue()
      const payload = formatSubmitData({
        ...formValues,
        descriptionItems: descriptionItems // 使用状态中的最新数据，而不是表单值
      })

      if (isAddMode) {
        // 添加模式
        await requirementsAPI.create(payload)
        message.success('需求添加成功！')
        setEditData(null)
        navigate('/requirements')
      } else {
        // 编辑模式
        await requirementsAPI.update(id, payload)
        message.success('更新成功')
        setEditData(null)
        loadRequirement()
        // 清除 URL 中的 edit 参数，返回浏览态
        navigate(`/requirements/${id}`, { replace: true })
      }

      // 增量更新选项列表（不重新加载所有数据，性能优化）
      const updatedOptions = updateOptionsFromRequirement(payload, {
        categoryOptions,
        tagOptions,
        projectOptions
      })
      setCategoryOptions(updatedOptions.categoryOptions)
      setTagOptions(updatedOptions.tagOptions)
      setProjectOptions(updatedOptions.projectOptions)
    } catch (error) {
      message.error(isAddMode ? '添加需求失败：' + (error.response?.data?.error || error.message) : '更新失败')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditData(null)
    // 如果是编辑模式，重置表单为原始值
    if (!isAddMode && requirement) {
      editForm.setFieldsValue(formatRequirementData(requirement))
    } else if (isAddMode) {
      // 添加模式取消，返回列表页
      navigate('/requirements')
    }
  }

  const handleDelete = async () => {
    if (isAddMode) return // 添加模式下不允许删除
    try {
      await requirementsAPI.delete(id)
      message.success('删除成功')
      navigate('/requirements')
    } catch (error) {
      message.error('删除失败')
    }
  }

  const getPriorityColor = (priority) => {
    const colors = { '高': 'red', '中': 'orange', '低': 'green' }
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

  const getDifficultyColor = (difficulty) => {
    const colors = { '高': 'red', '中': 'orange', '低': 'green' }
    return colors[difficulty] || 'default'
  }

  if (loading && !isAddMode) {
    return <Spin size="large" style={{ display: 'block', textAlign: 'center', padding: '50px' }} />
  }

  if (!isAddMode && !requirement) {
    return <Alert message="需求不存在" type="error" />
  }

  const currentData = editData || requirement

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* 按钮栏：sticky定位，固定在顶部 */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        background: '#fff',
        padding: '16px 0',
        marginBottom: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        flexShrink: 0
      }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/requirements')}>
            返回列表
          </Button>
          {!isAddMode && (
            <Button
              type="primary"
              icon={<BarChartOutlined />}
              onClick={handleAnalyze}
              loading={analyzing}
            >
              分析需求
            </Button>
          )}
          {!editData && !isAddMode && activeTabKey === 'basic' && (
            <Button icon={<EditOutlined />} onClick={() => {
              const formData = formatRequirementData(requirement)
              setEditData(formData)
              editForm.setFieldsValue(formData)
            }}>
              编辑
            </Button>
          )}
          {editData && (
            <>
              <Button type="primary" onClick={() => editForm.submit()} loading={saving}>
                {isAddMode ? '提交' : '保存'}
              </Button>
              {!isAddMode && (
                <Button onClick={handleCancel}>
                  取消
                </Button>
              )}
            </>
          )}
          {!isAddMode && !editData && (
            <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>
              删除
            </Button>
          )}
        </Space>
      </div>

      {/* Tabs容器：不滚动，固定高度 */}
      <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <Tabs
          defaultActiveKey="detail"
          activeKey={activeTabKey}
          onChange={(key) => setActiveTabKey(key)}
          style={{ flexShrink: 0 }}
          items={[
            {
              key: 'detail',
              label: isAddMode ? '添加需求' : '需求详情',
              children: editData ? (
                <Card title={isAddMode ? '添加新需求' : '编辑需求'}>
                  <Form
                    form={editForm}
                    layout="vertical"
                    onFinish={handleSubmit}
                  // ✅ 移除 initialValues，避免 Form 内部比较时检测到循环引用
                  // 表单值通过 setFieldsValue 设置，见 useEffect
                  >
                    {!isAddMode && requirement && (
                      <>
                        <Form.Item label="ID">
                          <Input value={requirement.id} disabled style={{ color: 'rgba(0, 0, 0, 0.65)' }} />
                        </Form.Item>
                        <Form.Item label="创建时间">
                          <Input value={dayjs(requirement.createdAt).format('YYYY-MM-DD HH:mm:ss')} disabled style={{ color: 'rgba(0, 0, 0, 0.65)' }} />
                        </Form.Item>
                        <Form.Item label="更新时间">
                          <Input value={dayjs(requirement.updatedAt).format('YYYY-MM-DD HH:mm:ss')} disabled style={{ color: 'rgba(0, 0, 0, 0.65)' }} />
                        </Form.Item>
                      </>
                    )}

                    <Form.Item name="title" label={isAddMode ? '需求标题' : '标题'} rules={[{ required: true, message: '请输入需求标题' }]}>
                      <Input placeholder="请输入需求标题" />
                    </Form.Item>

                    <Form.Item
                      name="description"
                      label="需求描述"
                      getValueFromEvent={(value) => {
                        // ✅ 确保 value 是字符串，避免循环引用
                        return typeof value === 'string' ? value : String(value || '')
                      }}
                    >
                      <MarkdownEditor mode="edit" />
                    </Form.Item>

                    <Form.Item name="category" label={isAddMode ? '需求分类' : '分类'} rules={[{ required: true, message: '请选择或输入分类' }]}>
                      <Select
                        mode="tags"
                        style={{ width: '100%' }}
                        placeholder="输入后回车添加分类，可下拉选择历史分类"
                        options={categoryOptions}
                      />
                    </Form.Item>

                    <Form.Item name="priority" label={isAddMode ? '初始优先级' : '优先级'} rules={[{ required: true }]}>
                      <Select options={priorityOptions} />
                    </Form.Item>

                    {!isAddMode && (
                      <Form.Item name="status" label="状态" rules={[{ required: true }]}>
                        <Select options={statusOptions} />
                      </Form.Item>
                    )}

                    <Form.Item name="affectedProjects" label={isAddMode ? '影响的项目' : '影响项目'}>
                      <Select
                        mode="tags"
                        style={{ width: '100%' }}
                        placeholder="输入后回车添加项目，可下拉选择历史项目"
                        options={projectOptions}
                      />
                    </Form.Item>

                    <Form.Item name="difficulty" label="难易程度">
                      <Select options={difficultyOptions} />
                    </Form.Item>

                    <Form.Item name="tags" label="标签">
                      <Select
                        mode="tags"
                        style={{ width: '100%' }}
                        placeholder="输入后回车添加标签，可下拉选择历史标签"
                        options={tagOptions}
                      />
                    </Form.Item>

                    <Form.Item name="notes" label="备注">
                      <Input.TextArea rows={3} placeholder="其他需要记录的信息" />
                    </Form.Item>

                    {/* 描述项管理：新增模式和编辑模式都显示 */}
                    <Form.Item label="需求描述项">
                      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.65)' }}>描述项列表</span>
                        <Button type="primary" onClick={handleCreateDescriptionItem}>
                          + 新增描述项
                        </Button>
                      </div>
                      {descriptionItems.length > 0 ? (
                        <div>
                          {descriptionItems.map(item => (
                            <DescriptionItem
                              key={item.id}
                              item={item}
                              requirementId={isAddMode ? 'add' : id}
                              isExpanded={expandedKeys.has(item.id)}
                              onToggleExpand={() => handleToggleExpand(item.id)}
                              onDelete={handleDeleteDescriptionItem}
                              onUpdateTitle={handleUpdateTitle}
                              onUpdateContent={handleUpdateContent}
                              loadDescriptionContent={loadDescriptionContent}
                              isLoading={loadingItems.has(item.id)}
                              canDelete={descriptionItems.length > 1}
                              isEditMode={true}
                              defaultEditing={newItemEditing === item.id}
                              onEditingChange={handleEditingChange}
                            />
                          ))}
                        </div>
                      ) : (
                        <div style={{ textAlign: 'center', padding: '20px', color: '#999', border: '1px dashed #d9d9d9', borderRadius: '4px' }}>
                          暂无描述项，点击上方按钮添加
                        </div>
                      )}
                    </Form.Item>
                  </Form>
                </Card>
              ) : (
                // 浏览态：只在非添加模式且有 requirement 数据时显示
                !isAddMode && requirement ? (
                  <>
                    {/* 隐藏的 Form 用于连接 form 实例，避免警告 */}
                    <Form form={editForm} style={{ display: 'none' }}>
                      <Form.Item>
                        <input type="hidden" />
                      </Form.Item>
                    </Form>
                    <Card>
                      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>需求描述</h3>
                        <Button type="primary" onClick={handleCreateDescriptionItem}>
                          + 新增描述项
                        </Button>
                      </div>
                      {descriptionItems.length > 0 ? (
                        <div>
                          {descriptionItems.map(item => (
                            <DescriptionItem
                              key={item.id}
                              item={item}
                              requirementId={id}
                              isExpanded={expandedKeys.has(item.id)}
                              onToggleExpand={() => handleToggleExpand(item.id)}
                              onDelete={handleDeleteDescriptionItem}
                              onUpdateTitle={handleUpdateTitle}
                              onUpdateContent={handleUpdateContent}
                              loadDescriptionContent={loadDescriptionContent}
                              isLoading={loadingItems.has(item.id)}
                              canDelete={descriptionItems.length > 1}
                              isEditMode={true}
                              defaultEditing={newItemEditing === item.id}
                              onEditingChange={handleEditingChange}
                            />
                          ))}
                        </div>
                      ) : (
                        <div>
                          {requirement.description ? (
                            <MarkdownEditor
                              value={requirement.description || ''}
                              mode="view"
                            />
                          ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                              暂无描述内容
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  </>
                ) : (
                  // 添加模式下，如果 editData 为 null，显示隐藏表单避免警告
                  <Form form={editForm} style={{ display: 'none' }}>
                    <Form.Item>
                      <input type="hidden" />
                    </Form.Item>
                  </Form>
                )
              )
            },
            ...(isAddMode ? [] : [
              {
                key: 'basic',
                label: '基本信息',
                children: requirement ? (
                  editData && activeTabKey === 'basic' ? (
                    <Card title="编辑基本信息">
                      <Form
                        form={editForm}
                        layout="vertical"
                        onFinish={handleSubmit}
                      >
                        {!isAddMode && requirement && (
                          <>
                            <Form.Item label="ID">
                              <Input value={requirement.id} disabled style={{ color: 'rgba(0, 0, 0, 0.65)' }} />
                            </Form.Item>
                            <Form.Item label="创建时间">
                              <Input value={dayjs(requirement.createdAt).format('YYYY-MM-DD HH:mm:ss')} disabled style={{ color: 'rgba(0, 0, 0, 0.65)' }} />
                            </Form.Item>
                            <Form.Item label="更新时间">
                              <Input value={dayjs(requirement.updatedAt).format('YYYY-MM-DD HH:mm:ss')} disabled style={{ color: 'rgba(0, 0, 0, 0.65)' }} />
                            </Form.Item>
                          </>
                        )}

                        <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入需求标题' }]}>
                          <Input placeholder="请输入需求标题" />
                        </Form.Item>

                        <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择或输入分类' }]}>
                          <Select
                            mode="tags"
                            style={{ width: '100%' }}
                            placeholder="输入后回车添加分类，可下拉选择历史分类"
                            options={categoryOptions}
                          />
                        </Form.Item>

                        <Form.Item name="priority" label="优先级" rules={[{ required: true }]}>
                          <Select options={priorityOptions} />
                        </Form.Item>

                        {!isAddMode && (
                          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
                            <Select options={statusOptions} />
                          </Form.Item>
                        )}

                        <Form.Item name="affectedProjects" label="影响项目">
                          <Select
                            mode="tags"
                            style={{ width: '100%' }}
                            placeholder="输入后回车添加项目，可下拉选择历史项目"
                            options={projectOptions}
                          />
                        </Form.Item>

                        <Form.Item name="difficulty" label="难易程度">
                          <Select options={difficultyOptions} />
                        </Form.Item>

                        <Form.Item name="tags" label="标签">
                          <Select
                            mode="tags"
                            style={{ width: '100%' }}
                            placeholder="输入后回车添加标签，可下拉选择历史标签"
                            options={tagOptions}
                          />
                        </Form.Item>

                        <Form.Item name="notes" label="备注">
                          <Input.TextArea rows={3} placeholder="其他需要记录的信息" />
                        </Form.Item>
                      </Form>
                    </Card>
                  ) : (
                    <Card>
                      <Descriptions bordered column={1}>
                        <Descriptions.Item label="ID">{requirement.id}</Descriptions.Item>
                        <Descriptions.Item label="标题">{requirement.title}</Descriptions.Item>
                        <Descriptions.Item label="分类">
                          {Array.isArray(requirement.category)
                            ? requirement.category.map(cat => <Tag key={cat}>{cat}</Tag>)
                            : <Tag>{requirement.category}</Tag>}
                        </Descriptions.Item>
                        <Descriptions.Item label="优先级">
                          <Tag color={requirement.priority === '高' ? 'red' : requirement.priority === '中' ? 'orange' : 'default'}>
                            {requirement.priority}
                          </Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="状态">
                          <Tag color={requirement.status === '已完成' ? 'green' : requirement.status === '开发中' ? 'blue' : 'default'}>
                            {requirement.status}
                          </Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="难易程度">
                          <Tag>{requirement.difficulty}</Tag>
                        </Descriptions.Item>
                        {requirement.affectedProjects && requirement.affectedProjects.length > 0 && (
                          <Descriptions.Item label="影响项目">
                            {requirement.affectedProjects.map(project => (
                              <Tag key={project}>{project}</Tag>
                            ))}
                          </Descriptions.Item>
                        )}
                        {requirement.tags && requirement.tags.length > 0 && (
                          <Descriptions.Item label="标签">
                            {requirement.tags.map(tag => (
                              <Tag key={tag}>{tag}</Tag>
                            ))}
                          </Descriptions.Item>
                        )}
                        {requirement.notes && (
                          <Descriptions.Item label="备注">{requirement.notes}</Descriptions.Item>
                        )}
                        <Descriptions.Item label="创建时间">
                          {dayjs(requirement.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                        </Descriptions.Item>
                        <Descriptions.Item label="更新时间">
                          {dayjs(requirement.updatedAt).format('YYYY-MM-DD HH:mm:ss')}
                        </Descriptions.Item>
                      </Descriptions>
                    </Card>
                  )
                ) : (
                  <Card>
                    <Alert message="加载中..." type="info" />
                  </Card>
                )
              },
              {
                key: 'analysis',
                label: '分析报告',
                children: analysis ? (
                  <AnalysisView analysis={analysis} requirement={requirement} />
                ) : (
                  <Card>
                    <Alert
                      message="尚未进行分析"
                      description='点击上方的"分析需求"按钮开始分析'
                      type="info"
                      showIcon
                    />
                  </Card>
                )
              }
            ])
          ]}
        />
      </div>
    </div>
  )
}

export default RequirementDetailPage

