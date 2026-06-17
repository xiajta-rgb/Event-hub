import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'
import BotList from './pages/BotList'
import BotDetail from './pages/BotDetail'
import DataSourceList from './pages/DataSourceList'
import TemplateList from './pages/TemplateList'
import LogList from './pages/LogList'
import MaskPolicyList from './pages/MaskPolicyList'
import BitableManager from './pages/BitableManager'
import MessageBridge from './components/MessageBridge'
import { RoleProvider, useRole } from './context/RoleContext'

// 路由守卫：普通用户访问敏感路由时重定向到控制台
function ProtectedRoute({ children }) {
  const location = useLocation()
  const { canAccess } = useRole()
  if (!canAccess(location.pathname)) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export default function App() {
  return (
    <RoleProvider>
      <MessageBridge />
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="bots" element={<BotList />} />
          <Route path="bots/:id" element={<BotDetail />} />
          <Route path="datasources" element={<ProtectedRoute><DataSourceList /></ProtectedRoute>} />
          <Route path="templates" element={<TemplateList />} />
          <Route path="mask-policies" element={<ProtectedRoute><MaskPolicyList /></ProtectedRoute>} />
          <Route path="bitable" element={<ProtectedRoute><BitableManager /></ProtectedRoute>} />
          <Route path="logs" element={<ProtectedRoute><LogList /></ProtectedRoute>} />
        </Route>
      </Routes>
    </RoleProvider>
  )
}
