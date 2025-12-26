import { useState, useEffect, useCallback } from 'react'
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
} from 'antd'

const { Option } = Select
import {
  ArrowLeftOutlined,
  EditOutlined,
  DeleteOutlined,
  BarChartOutlined,
} from '@ant-design/icons'
import { requirementsAPI } from '../services/api'
import AnalysisView from '../components/AnalysisView'
import MarkdownEditor from '../components/MarkdownEditor'
import ReactMarkdown from 'react-markdown'
import dayjs from 'dayjs'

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
  const editForm = Form.useForm()[0]
  const [tagOptions, setTagOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([{ label: '功能', value: '功能' }])
  const [projectOptions, setProjectOptions] = useState([])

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

  // 初始化 editData：添加模式
  useEffect(() => {
    if (isAddMode) {
      const defaultData = {
        category: ['功能'], // tags 模式需要数组
        priority: '中',
        difficulty: '中',
        status: '待评估',
        tags: [],
        affectedProjects: []
      }
      setEditData(defaultData)
      editForm.setFieldsValue(defaultData)
    }
  }, [isAddMode, editForm])

  // 初始化 editData：编辑模式
  useEffect(() => {
    if (isEdit && requirement && !editData) {
      // 只有当 editData 为空时才设置，避免保存后重新进入编辑态
      const formData = {
        ...requirement,
        // category 在 tags 模式下需要是数组
        category: Array.isArray(requirement.category)
          ? requirement.category
          : requirement.category
            ? [requirement.category]
            : ['功能'],
        tags: Array.isArray(requirement.tags)
          ? requirement.tags
          : requirement.tags
            ? [requirement.tags]
            : [],
        affectedProjects: Array.isArray(requirement.affectedProjects)
          ? requirement.affectedProjects
          : requirement.affectedProjects
            ? [requirement.affectedProjects]
            : [],
      }
      setEditData(formData)
      editForm.setFieldsValue(formData)
    }
  }, [isEdit, requirement, editForm, editData])

  // 加载历史标签用于下拉选择
  useEffect(() => {
    const loadTagOptions = async () => {
      try {
        const { data } = await requirementsAPI.getAll()
        const allTags = new Set()
          ; (data || []).forEach((req) => {
            ; (req.tags || []).forEach((t) => allTags.add(t))
          })
        setTagOptions(Array.from(allTags).map((t) => ({ label: t, value: t })))
      } catch {
        // 忽略错误，保持下拉为空即可
      }
    }
    loadTagOptions()
  }, [])

  // 加载历史分类用于下拉选择
  useEffect(() => {
    const loadCategoryOptions = async () => {
      try {
        const { data } = await requirementsAPI.getAll()
        const allCategories = new Set(['功能']) // 默认包含"功能"
          ; (data || []).forEach((req) => {
            if (req.category) {
              allCategories.add(req.category)
            }
          })
        setCategoryOptions(Array.from(allCategories).map((c) => ({ label: c, value: c })))
      } catch {
        // 忽略错误，保持默认选项即可
      }
    }
    loadCategoryOptions()
  }, [])

  // 加载历史影响项目用于下拉选择
  useEffect(() => {
    const loadProjectOptions = async () => {
      try {
        const { data } = await requirementsAPI.getAll()
        const allProjects = new Set()
        ; (data || []).forEach((req) => {
          if (Array.isArray(req.affectedProjects)) {
            req.affectedProjects.forEach((p) => {
              if (p) allProjects.add(p)
            })
          }
        })
        setProjectOptions(Array.from(allProjects).map((p) => ({ label: p, value: p })))
      } catch {
        // 忽略错误，保持下拉为空即可
      }
    }
    loadProjectOptions()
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
      // 处理分类（tags 模式可能返回数组，取第一个）
      const category = Array.isArray(values.category)
        ? values.category[0] || values.category
        : values.category

      // 处理影响项目（已经是数组格式）
      const affectedProjects = Array.isArray(values.affectedProjects)
        ? values.affectedProjects.filter(p => p)
        : values.affectedProjects
          ? [values.affectedProjects]
          : []

      // 处理标签
      let tags = Array.isArray(values.tags)
        ? values.tags
        : values.tags
          ? [values.tags]
          : []

      // 自动将影响项目名称添加为标签（如果还没有的话）
      affectedProjects.forEach(project => {
        if (project && !tags.includes(project)) {
          tags.push(project)
        }
      })

      const payload = {
        ...values,
        category: category,
        tags: tags,
        affectedProjects: affectedProjects,
      }

      // 如果分类不在选项中，添加到选项列表
      if (payload.category && !categoryOptions.some(opt => opt.value === payload.category)) {
        setCategoryOptions([...categoryOptions, { label: payload.category, value: payload.category }])
      }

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

      // 重新加载分类选项，确保获取所有最新分类
      const { data } = await requirementsAPI.getAll()
      const allCategories = new Set(['功能'])
        ; (data || []).forEach((req) => {
          if (req.category) {
            allCategories.add(req.category)
          }
        })
      setCategoryOptions(Array.from(allCategories).map((c) => ({ label: c, value: c })))

      // 重新加载项目选项，确保获取所有最新项目
      const allProjects = new Set()
      ; (data || []).forEach((req) => {
        if (Array.isArray(req.affectedProjects)) {
          req.affectedProjects.forEach((p) => {
            if (p) allProjects.add(p)
          })
        }
      })
      setProjectOptions(Array.from(allProjects).map((p) => ({ label: p, value: p })))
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
      editForm.setFieldsValue({
        ...requirement,
        tags: Array.isArray(requirement.tags)
          ? requirement.tags
          : requirement.tags
            ? [requirement.tags]
            : [],
        affectedProjects: Array.isArray(requirement.affectedProjects)
          ? requirement.affectedProjects
          : requirement.affectedProjects
            ? [requirement.affectedProjects]
            : [],
      })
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
    <div>
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        background: '#fff',
        padding: '16px 0',
        marginBottom: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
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
          {!editData && !isAddMode && (
            <Button icon={<EditOutlined />} onClick={() => {
              const formData = {
                ...requirement,
                // category 在 tags 模式下需要是数组
                category: Array.isArray(requirement.category)
                  ? requirement.category
                  : requirement.category
                    ? [requirement.category]
                    : ['功能'],
                tags: Array.isArray(requirement.tags)
                  ? requirement.tags
                  : requirement.tags
                    ? [requirement.tags]
                    : [],
                affectedProjects: Array.isArray(requirement.affectedProjects)
                  ? requirement.affectedProjects
                  : requirement.affectedProjects
                    ? [requirement.affectedProjects]
                    : [],
              }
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

      <Tabs
        defaultActiveKey="detail"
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
                  initialValues={editData}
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

                  <Form.Item name="description" label="需求描述">
                    <Form.Item noStyle shouldUpdate={(prevValues, currentValues) => prevValues.description !== currentValues.description}>
                      {({ getFieldValue, setFieldValue }) => (
                        <MarkdownEditor
                          value={getFieldValue('description') || ''}
                          onChange={(value) => setFieldValue('description', value)}
                          mode="edit"
                        />
                      )}
                    </Form.Item>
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
                      <Select>
                        <Option value="待评估">待评估</Option>
                        <Option value="已评估">已评估</Option>
                        <Option value="规划中">规划中</Option>
                        <Option value="开发中">开发中</Option>
                        <Option value="测试中">测试中</Option>
                        <Option value="已完成">已完成</Option>
                        <Option value="已取消">已取消</Option>
                      </Select>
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
                    <Descriptions title="基本信息" bordered column={2}>
                      <Descriptions.Item label="ID">{requirement.id}</Descriptions.Item>
                      <Descriptions.Item label="标题">{requirement.title}</Descriptions.Item>
                      <Descriptions.Item label="分类">
                        <Tag>{requirement.category}</Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="优先级">
                        <Tag color={getPriorityColor(requirement.priority)}>
                          {requirement.priority}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="状态">
                        <Tag color={getStatusColor(requirement.status)}>
                          {requirement.status}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="创建时间">
                        {dayjs(requirement.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                      </Descriptions.Item>
                      <Descriptions.Item label="更新时间" span={2}>
                        {dayjs(requirement.updatedAt).format('YYYY-MM-DD HH:mm:ss')}
                      </Descriptions.Item>
                      <Descriptions.Item label="影响项目" span={2}>
                        {requirement.affectedProjects && requirement.affectedProjects.length > 0 ? (
                          requirement.affectedProjects.map(project => (
                            <Tag key={project} style={{ marginBottom: '4px' }}>{project}</Tag>
                          ))
                        ) : '-'}
                      </Descriptions.Item>
                      <Descriptions.Item label="难易程度">
                        <Tag color={getDifficultyColor(requirement.difficulty)}>
                          {requirement.difficulty || '-'}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="标签">
                        {requirement.tags && requirement.tags.length > 0 ? (
                          requirement.tags.map(tag => (
                            <Tag key={tag}>{tag}</Tag>
                          ))
                        ) : '-'}
                      </Descriptions.Item>
                      <Descriptions.Item label="需求描述" span={2}>
                        <div style={{ padding: '16px', border: '1px solid #f0f0f0', borderRadius: '4px', minHeight: '100px' }}>
                          {requirement.description ? (
                            <ReactMarkdown>{requirement.description}</ReactMarkdown>
                          ) : (
                            <span style={{ color: '#999' }}>-</span>
                          )}
                        </div>
                      </Descriptions.Item>
                      {requirement.notes && (
                        <Descriptions.Item label="备注" span={2}>
                          <div style={{ whiteSpace: 'pre-wrap' }}>{requirement.notes}</div>
                        </Descriptions.Item>
                      )}
                    </Descriptions>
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
          ...(isAddMode ? [] : [{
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
          }])
        ]}
      />
    </div>
  )
}

export default RequirementDetailPage

