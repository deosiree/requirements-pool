import { Layout, Menu } from 'antd'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  HomeOutlined,
  FileTextOutlined,
  PlusOutlined,
  BarChartOutlined,
} from '@ant-design/icons'

const { Sider } = Layout

const menuItems = [
  {
    key: '/',
    icon: <HomeOutlined />,
    label: '首页',
  },
  {
    key: '/requirements',
    icon: <FileTextOutlined />,
    label: '需求列表',
  },
  {
    key: '/requirements/add',
    icon: <PlusOutlined />,
    label: '添加需求',
  },
]

function AppSider() {
  const navigate = useNavigate()
  const location = useLocation()

  const handleMenuClick = ({ key }) => {
    navigate(key)
  }

  return (
    <Sider
      width={200}
      style={{
        background: '#fff',
        height: '100%',
        overflowY: 'auto',
      }}
    >
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={handleMenuClick}
        style={{
          height: '100%',
          borderRight: 0,
        }}
      />
    </Sider>
  )
}

export default AppSider

