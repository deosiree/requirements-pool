import { Layout, Typography } from 'antd'
import { FileTextOutlined } from '@ant-design/icons'

const { Header } = Layout
const { Title } = Typography

function AppHeader() {
  return (
    <Header
      style={{
        background: '#001529',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      <FileTextOutlined style={{ fontSize: '24px', color: '#fff' }} />
      <Title level={3} style={{ color: '#fff', margin: 0 }}>
        需求缓冲池管理系统
      </Title>
    </Header>
  )
}

export default AppHeader

