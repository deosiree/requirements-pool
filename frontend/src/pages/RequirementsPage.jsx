import { useState, useEffect, useCallback } from 'react'
import { Table, Tag, Button, Space, Input, Select, message, Popconfirm, Modal, Checkbox, Divider } from 'antd'
import { useNavigate } from 'react-router-dom'
import { SearchOutlined, EyeOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons'
import { requirementsAPI } from '../services/api'
import dayjs from 'dayjs'

const { Search } = Input
const { Option } = Select

// localStorage key
const COLUMN_PREFERENCES_KEY = 'requirements_table_column_preferences'

// 所有列的配置
const ALL_COLUMNS_CONFIG = [
  { key: 'id', title: 'ID', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'title', title: '标题', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'category', title: '分类', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'priority', title: '优先级', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'status', title: '状态', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'affectedProjects', title: '影响项目', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'tags', title: '标签', searchable: true, searchType: 'select', defaultVisible: true },
  { key: 'createdAt', title: '创建时间', searchable: true, searchType: 'text', defaultVisible: true },
  { key: 'action', title: '操作', searchable: false, searchType: null, defaultVisible: true, fixed: true },
]

function RequirementsPage() {
  const navigate = useNavigate()
  const [requirements, setRequirements] = useState([])
  const [loading, setLoading] = useState(false)
  
  // 分页状态管理
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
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
  
  // 查询条件状态
  const [searchFilters, setSearchFilters] = useState({
    id: '',
    title: '',
    category: 'all',
    priority: 'all',
    status: 'all',
    affectedProjects: '',
    tags: [],
    createdAt: '',
  })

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

  // 保存列偏好到 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(COLUMN_PREFERENCES_KEY, JSON.stringify(columnPreferences))
    } catch (e) {
      console.error('保存列偏好失败:', e)
    }
  }, [columnPreferences])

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
    return true
  })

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

  const columns = [
    {
      title: '序号',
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
          <div>ID</div>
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
          <div>标题</div>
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
      ellipsis: true,
    },
    {
      title: (
        <div>
          <div>分类</div>
          {columnPreferences.category?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选分类"
              value={searchFilters.category}
              onChange={(value) => setSearchFilters({ ...searchFilters, category: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
            >
              <Option value="all">全部分类</Option>
              {categoryOptions.map(opt => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          )}
        </div>
      ),
      dataIndex: 'category',
      key: 'category',
      width: 150,
    },
    {
      title: (
        <div>
          <div>优先级</div>
          {columnPreferences.priority?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选优先级"
              value={searchFilters.priority}
              onChange={(value) => setSearchFilters({ ...searchFilters, priority: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
            >
              <Option value="all">全部优先级</Option>
              <Option value="高">高</Option>
              <Option value="中">中</Option>
              <Option value="低">低</Option>
            </Select>
          )}
        </div>
      ),
      dataIndex: 'priority',
      key: 'priority',
      width: 150,
      render: (priority) => (
        <Tag color={getPriorityColor(priority)}>{priority}</Tag>
      ),
    },
    {
      title: (
        <div>
          <div>状态</div>
          {columnPreferences.status?.visible !== false && (
            <Select
              size="small"
              placeholder="筛选状态"
              value={searchFilters.status}
              onChange={(value) => setSearchFilters({ ...searchFilters, status: value })}
              style={{ width: '100%', marginTop: 4 }}
              allowClear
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
          )}
        </div>
      ),
      dataIndex: 'status',
      key: 'status',
      width: 150,
      render: (status) => (
        <Tag color={getStatusColor(status)}>{status}</Tag>
      ),
    },
    {
      title: (
        <div>
          <div>影响项目</div>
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
      render: (projects) => projects?.join(', ') || '-',
    },
    {
      title: (
        <div>
          <div>标签</div>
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
      title: (
        <div>
          <div>创建时间</div>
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
      width: 200,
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
      priority: 'all',
      status: 'all',
      affectedProjects: '',
      tags: [],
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

  return (
    <div>
      <div style={{ marginBottom: '16px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <Button
          icon={<SettingOutlined />}
          onClick={() => setColumnSettingsVisible(true)}
        >
          展示列设置
        </Button>
        <Button onClick={handleResetFilters}>
          重置筛选
        </Button>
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
          current: pagination.current,
          pageSize: pagination.pageSize,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条需求`,
          onChange: handlePageChange,
        }}
      />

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

