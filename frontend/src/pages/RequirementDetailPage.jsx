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
  const [editForm] = Form.useForm()
  const [editModalVisible, setEditModalVisible] = useState(isEdit)
  const [editTags, setEditTags] = useState([])

  const loadRequirement = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await requirementsAPI.getById(id)
      setRequirement(data)
      editForm.setFieldsValue(data)
      setEditTags(
        Array.isArray(data.tags)
          ? data.tags
          : data.tags
          ? [data.tags]
          : ['']
      )
    } catch (error) {
      message.error('加载需求失败')
    } finally {
      setLoading(false)
    }
  }, [id, editForm])

  useEffect(() => {
    loadRequirement()
    if (isEdit) {
      setEditModalVisible(true)
    }
  }, [loadRequirement, isEdit])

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
    try {
      const payload = {
        ...values,
        tags: editTags
          .map((t) => t.trim())
          .filter((t) => t.length > 0),
      }

      await requirementsAPI.update(id, payload)
      message.success('更新成功')
      setEditModalVisible(false)
      loadRequirement()
    } catch (error) {
      message.error('更新失败')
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
        <Button icon={<EditOutlined />} onClick={() => setEditModalVisible(true)}>
          编辑
        </Button>
        <Button danger icon={<DeleteOutlined />} onClick={handleDelete}>
          删除
        </Button>
      </Space>

      <Tabs 
        defaultActiveKey="detail"
        items={[
          {
            key: 'detail',
            label: '需求详情',
            children: (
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
                  <Descriptions.Item label="更新时间">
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

      <Modal
        title="编辑需求"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
        width={800}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleUpdate}
          initialValues={requirement}
        >
          <Form.Item name="title" label="标题" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="priority" label="优先级" rules={[{ required: true }]}>
            <Select>
              <Option value="高">高</Option>
              <Option value="中">中</Option>
              <Option value="低">低</Option>
            </Select>
          </Form.Item>
          <Form.Item label="标签">
            <Space direction="vertical" style={{ width: '100%' }}>
              {editTags.map((tag, index) => (
                <Space key={index} style={{ display: 'flex' }}>
                  <Input
                    value={tag}
                    placeholder="例如：项目:requirements-pool 或 工作量:1天"
                    onChange={(e) => {
                      const newTags = [...editTags]
                      newTags[index] = e.target.value
                      setEditTags(newTags)
                    }}
                  />
                  {editTags.length > 1 && (
                    <Button
                      danger
                      onClick={() => {
                        const newTags = editTags.filter((_, i) => i !== index)
                        setEditTags(newTags.length > 0 ? newTags : [''])
                      }}
                    >
                      删除
                    </Button>
                  )}
                </Space>
              ))}
              <Button
                type="dashed"
                onClick={() => setEditTags([...editTags, ''])}
              >
                + 新增标签
              </Button>
            </Space>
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
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
              <Button onClick={() => setEditModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default RequirementDetailPage

