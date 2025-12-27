import { Card, Row, Col, Statistic, Typography } from 'antd'
import { FileTextOutlined, CheckCircleOutlined, ClockCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { requirementsAPI } from '../services/api'

const { Title } = Typography

function HomePage() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  })

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const { data } = await requirementsAPI.getAll()
      const requirements = data || []
      
      setStats({
        total: requirements.length,
        pending: requirements.filter(r => r.status === '待评估' || r.status === '已评估').length,
        inProgress: requirements.filter(r => ['规划中', '开发中', '测试中'].includes(r.status)).length,
        completed: requirements.filter(r => r.status === '已完成').length,
      })
    } catch (error) {
      console.error('加载统计失败:', error)
    }
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <Title level={2}>欢迎使用需求缓冲池管理系统</Title>
      <p style={{ fontSize: '16px', color: '#666', marginBottom: '24px' }}>
        一个智能的需求管理工具，帮助你管理需求缓冲池，分析需求对项目的影响和优先级，辅助成长为架构师。
      </p>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总需求数"
              value={stats.total}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="待处理"
              value={stats.pending}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="进行中"
              value={stats.inProgress}
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="已完成"
              value={stats.completed}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginTop: '24px' }}>
        <Title level={4}>功能特性</Title>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <h4>📝 需求管理</h4>
            <p>添加、查看、更新、删除需求，完整的需求生命周期管理</p>
          </Col>
          <Col xs={24} md={12}>
            <h4>🔍 智能分析</h4>
            <p>自动分析需求的技术影响、业务影响和风险</p>
          </Col>
          <Col xs={24} md={12}>
            <h4>⭐ 优先级评估</h4>
            <p>基于多维度因素智能建议优先级</p>
          </Col>
          <Col xs={24} md={12}>
            <h4>🔗 依赖分析</h4>
            <p>自动识别需求之间的依赖关系</p>
          </Col>
          <Col xs={24} md={12}>
            <h4>🏗️ 架构建议</h4>
            <p>提供架构设计相关的专业建议</p>
          </Col>
          <Col xs={24} md={12}>
            <h4>💡 成长辅助</h4>
            <p>通过分析报告学习架构思维</p>
          </Col>
        </Row>
      </Card>
    </div>
  )
}

export default HomePage

