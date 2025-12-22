import { useState } from 'react'
import { Form, Input, Select, Button, Card, message, Space } from 'antd'
import { useNavigate } from 'react-router-dom'
import { requirementsAPI } from '../services/api'

const { TextArea } = Input
const { Option } = Select

function AddRequirementPage() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [tagInputs, setTagInputs] = useState([''])

  const handleSubmit = async (values) => {
    setLoading(true)
    try {
      // 处理标签和项目数组
      const tags = tagInputs
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      const data = {
        ...values,
        tags,
        affectedProjects: values.affectedProjects 
          ? values.affectedProjects.split(',').map(p => p.trim()).filter(p => p)
          : [],
      }
      
      const result = await requirementsAPI.create(data)
      message.success('需求添加成功！')
      
      // 询问是否立即分析
      const shouldAnalyze = window.confirm('是否立即分析该需求？')
      if (shouldAnalyze) {
        navigate(`/requirements/${result.data.id}`)
      } else {
        navigate('/requirements')
      }
    } catch (error) {
      message.error('添加需求失败：' + (error.response?.data?.error || error.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card title="添加新需求">
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          category: '功能',
          priority: '中',
          status: '待评估',
        }}
      >
        <Form.Item
          name="title"
          label="需求标题"
          rules={[{ required: true, message: '请输入需求标题' }]}
        >
          <Input placeholder="请输入需求标题" />
        </Form.Item>

        <Form.Item
          name="description"
          label="需求描述"
          rules={[{ required: true, message: '请输入需求描述' }]}
        >
          <TextArea
            rows={6}
            placeholder="请详细描述需求的内容、背景和目标..."
          />
        </Form.Item>

        <Form.Item
          name="category"
          label="需求分类"
          rules={[{ required: true }]}
        >
          <Select>
            <Option value="功能">功能</Option>
            <Option value="性能">性能</Option>
            <Option value="安全">安全</Option>
            <Option value="架构">架构</Option>
            <Option value="优化">优化</Option>
            <Option value="修复">修复</Option>
            <Option value="其他">其他</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="priority"
          label="初始优先级"
          rules={[{ required: true }]}
        >
          <Select>
            <Option value="高">高</Option>
            <Option value="中">中</Option>
            <Option value="低">低</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="affectedProjects"
          label="影响的项目"
        >
          <Input placeholder="用逗号分隔，如: project1,project2" />
        </Form.Item>

        <Form.Item
          name="estimatedEffort"
          label="预估工作量"
        >
          <Input placeholder="如: 2周, 1个月" />
        </Form.Item>

        <Form.Item label="标签">
          <Space direction="vertical" style={{ width: '100%' }}>
            {tagInputs.map((tag, index) => (
              <Space key={index} style={{ display: 'flex' }}>
                <Input
                  value={tag}
                  placeholder="例如：项目:requirements-pool 或 工作量:1天"
                  onChange={(e) => {
                    const newTags = [...tagInputs]
                    newTags[index] = e.target.value
                    setTagInputs(newTags)
                  }}
                />
                {tagInputs.length > 1 && (
                  <Button
                    danger
                    onClick={() => {
                      const newTags = tagInputs.filter((_, i) => i !== index)
                      setTagInputs(newTags.length > 0 ? newTags : [''])
                    }}
                  >
                    删除
                  </Button>
                )}
              </Space>
            ))}
            <Button
              type="dashed"
              onClick={() => setTagInputs([...tagInputs, ''])}
            >
              + 新增标签
            </Button>
          </Space>
        </Form.Item>

        <Form.Item
          name="notes"
          label="备注"
        >
          <TextArea rows={3} placeholder="其他需要记录的信息" />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading}>
              提交
            </Button>
            <Button onClick={() => navigate('/requirements')}>
              取消
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default AddRequirementPage

