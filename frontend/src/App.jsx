import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from 'antd'
import AppHeader from './components/AppHeader'
import AppSider from './components/AppSider'
import HomePage from './pages/HomePage'
import RequirementsPage from './pages/RequirementsPage'
import RequirementDetailPage from './pages/RequirementDetailPage'
import AddRequirementPage from './pages/AddRequirementPage'
import './styles/App.css'

const { Content } = Layout

function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <Layout style={{ minHeight: '100vh' }}>
        <AppHeader />
        <Layout>
          <AppSider />
          <Layout style={{ padding: '24px' }}>
            <Content
              style={{
                background: '#fff',
                padding: 24,
                margin: 0,
                minHeight: 280,
                borderRadius: '8px',
              }}
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/requirements" element={<RequirementsPage />} />
                <Route path="/requirements/:id" element={<RequirementDetailPage />} />
                <Route path="/requirements/add" element={<AddRequirementPage />} />
              </Routes>
            </Content>
          </Layout>
        </Layout>
      </Layout>
    </BrowserRouter>
  )
}

export default App

