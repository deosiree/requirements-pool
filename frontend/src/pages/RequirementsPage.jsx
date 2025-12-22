import { useState, useEffect, useCallback } from 'react'
import { Table, Tag, Button, Space, Input, Select, message, Popconfirm } from 'antd'
import { useNavigate } from 'react-router-dom'
import { SearchOutlined, EyeOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { requirementsAPI } from '../services/api'
import dayjs from 'dayjs'

const { Search } = Input
const { Option } = Select

function RequirementsPage() {
  const navigate = useNavigate()
  const [requirements, setRequirements] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState([])

  const loadRequirements = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await requirementsAPI.getAll()
      setRequirements(data || [])
    } catch (error) {
      message.error('加载需求列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRequirements()
  }, [loadRequirements])

  const handleDelete = async (id) => {
    try {
      await requirementsAPI.delete(id)
      message.success('删除成功')
      loadRequirements()
    } catch (error) {
      message.error('删除失败')
    }
  }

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
    const matchSearch = !searchText || 
      req.title.toLowerCase().includes(searchText.toLowerCase()) ||
      req.description?.toLowerCase().includes(searchText.toLowerCase())
    const matchStatus = statusFilter === 'all' || req.status === statusFilter
    const matchPriority = priorityFilter === 'all' || req.priority === priorityFilter
    const matchTags =
      !tagFilter.length ||
      (Array.isArray(req.tags) &&
        req.tags.some(tag => tagFilter.includes(tag)))
    return matchSearch && matchStatus && matchPriority && matchTags
  })

  // 根据当前需求列表生成标签选项
  const tagOptions = Array.from(
    new Set(
      requirements.flatMap((req) => Array.isArray(req.tags) ? req.tags : [])
    )
  ).map((tag) => ({ label: tag, value: tag }))

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 100,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority) => (
        <Tag color={getPriorityColor(priority)}>{priority}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getStatusColor(status)}>{status}</Tag>
      ),
    },
    {
      title: '影响项目',
      dataIndex: 'affectedProjects',
      key: 'affectedProjects',
      width: 150,
      render: (projects) => projects?.join(', ') || '-',
    },
    {
      title: '标签',
      dataIndex: 'tags',
      key: 'tags',
      width: 200,
      render: (tags) =>
        Array.isArray(tags) && tags.length > 0
          ? tags.map((tag) => (
              <Tag key={tag} style={{ marginBottom: 4 }}>
                {tag}
              </Tag>
            ))
          : '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/requirements/${record.id}`)}
          >
            查看
          </Button>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => navigate(`/requirements/${record.id}?edit=true`)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个需求吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: '16px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <Search
          placeholder="搜索需求标题或描述"
          allowClear
          style={{ width: 300 }}
          onSearch={setSearchText}
          onChange={(e) => !e.target.value && setSearchText('')}
        />
        <Select
          placeholder="筛选状态"
          style={{ width: 150 }}
          value={statusFilter}
          onChange={setStatusFilter}
        >
          <Option value="all">全部状态</Option>
          <Option value="待评估">待评估</Option>
          <Option value="已评估">已评估</Option>
          <Option value="规划中">规划中</Option>
          <Option value="开发中">开发中</Option>
          <Option value="测试中">测试中</Option>
          <Option value="已完成">已完成</Option>
          <Option value="已取消">已取消</Option>
        </Select>
        <Select
          placeholder="筛选优先级"
          style={{ width: 150 }}
          value={priorityFilter}
          onChange={setPriorityFilter}
        >
          <Option value="all">全部优先级</Option>
          <Option value="高">高</Option>
          <Option value="中">中</Option>
          <Option value="低">低</Option>
        </Select>
        <Select
          mode="multiple"
          allowClear
          placeholder="按标签筛选"
          style={{ width: 240 }}
          value={tagFilter}
          onChange={setTagFilter}
          options={tagOptions}
        />
        <Button type="primary" onClick={() => navigate('/requirements/add')}>
          添加需求
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={filteredRequirements}
        rowKey="id"
        loading={loading}
        scroll={{ x: 1200 }}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条需求`,
        }}
      />
    </div>
  )
}

export default RequirementsPage

