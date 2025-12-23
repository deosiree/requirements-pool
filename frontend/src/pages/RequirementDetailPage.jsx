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
import {
  ArrowLeftOutlined,
  EditOutlined,
  DeleteOutlined,
  BarChartOutlined,
} from '@ant-design/icons'
import { requirementsAPI } from '../services/api'
import AnalysisView from '../components/AnalysisView'
import dayjs from 'dayjs'

const { Option } = Select

function RequirementDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isEdit = searchParams.get('edit') === 'true'

  const [requirement, setRequirement] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const editForm = Form.useForm()[0]
  const [tagOptions, setTagOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([{ label: '功能', value: '功能' }])
  const [projectOptions, setProjectOptions] = useState([])

  const loadRequirement = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await requirementsAPI.getById(id)
      setRequirement(data)
      editForm.setFieldsValue({
        ...data,
        tags: Array.isArray(data.tags)
          ? data.tags
          : data.tags
            ? [data.tags]
            : [],
        affectedProjects: Array.isArray(data.affectedProjects)
          ? data.affectedProjects
          : data.affectedProjects
            ? [data.affectedProjects]
            : [],
      })
    } catch (error) {
      message.error('加载需求失败')
    } finally {
      setLoading(false)
    }
  }, [id, editForm])

  useEffect(() => {
    loadRequirement()
    if (isEdit) {
      setEditing(true)
    }
  }, [loadRequirement, isEdit])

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

  const handleUpdate = async (values) => {
    setSaving(true)
    try {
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
        tags: tags,
        affectedProjects: affectedProjects,
      }

      // 如果分类不在选项中，添加到选项列表
      if (payload.category && !categoryOptions.some(opt => opt.value === payload.category)) {
        setCategoryOptions([...categoryOptions, { label: payload.category, value: payload.category }])
      }

      await requirementsAPI.update(id, payload)
      message.success('更新成功')
      setEditing(false)
      loadRequirement()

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
      message.error('更新失败')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditing(false)
    // 重置表单为原始值
    if (requirement) {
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
    }
  }

  const handleDelete = async () => {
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

  if (loading) {
    return <Spin size="large" style={{ display: 'block', textAlign: 'center', padding: '50px' }} />
  }

  if (!requirement) {
    return <Alert message="需求不存在" type="error" />
  }

  return (
    <div>
      <Space style={{ marginBottom: '16px' }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/requirements')}>
          返回列表
        </Button>
        <Button
          type="primary"
          icon={<BarChartOutlined />}
          onClick={handleAnalyze}
          loading={analyzing}
        >
          分析需求
        </Button>
        {!editing && (
          <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
            编辑
          </Button>
        )}
        {editing && (
          <>
            <Button type="primary" onClick={() => editForm.submit()} loading={saving}>
              保存
            </Button>
            <Button onClick={handleCancel}>
              取消
            </Button>
          </>
        )}
        <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>
          删除
        </Button>
      </Space>

      {/* 隐藏的 Form 用于连接 form 实例，避免警告 */}
      {requirement && !editing && (
        <Form form={editForm} style={{ display: 'none' }}>
          <Form.Item>
            <input type="hidden" />
          </Form.Item>
        </Form>
      )}

      <Tabs
        defaultActiveKey="detail"
        items={[
          {
            key: 'detail',
            label: '需求详情',
            children: requirement ? (
              editing ? (
                <Card>
                  <Form
                    form={editForm}
                    layout="vertical"
                    onFinish={handleUpdate}
                    initialValues={{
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
                    }}
                  >
                  <Form.Item label="ID">
                    <Input value={requirement.id} disabled />
                  </Form.Item>

                  <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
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
                    <Select>
                      <Option value="高">高</Option>
                      <Option value="中">中</Option>
                      <Option value="低">低</Option>
                    </Select>
                  </Form.Item>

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

                  <Form.Item name="affectedProjects" label="影响项目">
                    <Select
                      mode="tags"
                      style={{ width: '100%' }}
                      placeholder="输入后回车添加项目，可下拉选择历史项目"
                      options={projectOptions}
                    />
                  </Form.Item>

                  <Form.Item name="estimatedEffort" label="预估工作量">
                    <Input placeholder="如: 2周, 1个月" />
                  </Form.Item>

                  <Form.Item name="tags" label="标签">
                    <Select
                      mode="tags"
                      style={{ width: '100%' }}
                      placeholder="输入后回车添加标签，可下拉选择历史标签"
                      options={tagOptions}
                    />
                  </Form.Item>

                  <Form.Item name="description" label="需求描述" rules={[{ message: '请输入需求描述' }]}>
                    <Input.TextArea rows={6} placeholder="请详细描述需求的内容、背景和目标..." />
                  </Form.Item>

                  <Form.Item name="notes" label="备注">
                    <Input.TextArea rows={3} placeholder="其他需要记录的信息" />
                  </Form.Item>

                  <Form.Item label="创建时间">
                    <Input value={dayjs(requirement.createdAt).format('YYYY-MM-DD HH:mm:ss')} disabled />
                  </Form.Item>

                  <Form.Item label="更新时间">
                    <Input value={dayjs(requirement.updatedAt).format('YYYY-MM-DD HH:mm:ss')} disabled />
                  </Form.Item>
                </Form>
              </Card>
            ) : (
              <Card>
                <Descriptions title="基本信息" bordered column={2}>
                  <Descriptions.Item label="ID">{requirement.id}</Descriptions.Item>
                  <Descriptions.Item label="标题">{requirement.title}</Descriptions.Item>
                  <Descriptions.Item label="分类">{requirement.category}</Descriptions.Item>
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
                    {requirement.affectedProjects?.join(', ') || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="预估工作量">
                    {requirement.estimatedEffort || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="标签">
                    {requirement.tags?.map(tag => (
                      <Tag key={tag}>{tag}</Tag>
                    )) || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="需求描述" span={2}>
                    <div style={{ whiteSpace: 'pre-wrap' }}>
                      {requirement.description || '-'}
                    </div>
                  </Descriptions.Item>
                  {requirement.notes && (
                    <Descriptions.Item label="备注" span={2}>
                      <div style={{ whiteSpace: 'pre-wrap' }}>{requirement.notes}</div>
                    </Descriptions.Item>
                  )}
                </Descriptions>
              </Card>
            )
            ) : null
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
        ]}
      />
    </div>
  )
}

export default RequirementDetailPage

