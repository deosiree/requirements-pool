import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from 'antd'
import AppHeader from './components/AppHeader'
import AppSider from './components/AppSider'
import HomePage from './pages/HomePage'
import RequirementsPage from './pages/RequirementsPage'
import RequirementDetailPage from './pages/RequirementDetailPage'
import './styles/App.css'

const { Content } = Layout

function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <Layout style={{ height: '100vh', overflow: 'hidden' }}>
        <AppHeader />
        <Layout style={{ height: 'calc(100vh - 64px)', display: 'flex', overflow: 'hidden' }}>
          <AppSider />
          <Layout style={{ flex: 1, height: '100%', overflow: 'hidden', padding: '24px' }}>
            <Content
              style={{
                background: '#fff',
                padding: 24,
                margin: 0,
                height: '100%',
                overflow: 'hidden',
                borderRadius: '8px',
              }}
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/requirements" element={<RequirementsPage />} />
                <Route path="/requirements/:id" element={<RequirementDetailPage />} />
              </Routes>
            </Content>
          </Layout>
        </Layout>
      </Layout>
    </BrowserRouter>
  )
}

export default App

