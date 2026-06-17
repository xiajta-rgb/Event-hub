import { useState, useEffect, useRef } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Input, AutoComplete, Space, Typography, Tag, Button, Tooltip, Dropdown, App } from 'antd'
import {
  DashboardOutlined,
  RobotOutlined,
  DatabaseOutlined,
  SafetyOutlined,
  FileTextOutlined,
  BarChartOutlined,
  SettingOutlined,
  TableOutlined,
  SearchOutlined,
  HistoryOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
} from '@ant-design/icons'
import { getBots, getDataSources, getLogs } from '../api'
import { useRole, ROLES, ROLE_LABELS, RESTRICTED_ROUTES } from '../context/RoleContext'

const { Sider, Content, Header } = Layout
const { Text } = Typography

// 全量菜单项（确保无重复key）
const allMenuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '控制台',
  },
  {
    key: 'bots-group',
    icon: <RobotOutlined />,
    label: 'Bot管理',
    children: [
      { key: '/bots', label: 'Bot列表' },
    ],
  },
  {
    key: 'config-group',
    icon: <SettingOutlined />,
    label: '配置库',
    children: [
      { key: '/datasources', label: '数据源', icon: <DatabaseOutlined /> },
      { key: '/bitable', label: '后台数据', icon: <TableOutlined /> },
      { key: '/templates', label: '消息模板', icon: <FileTextOutlined /> },
      { key: '/mask-policies', label: '脱敏策略库', icon: <SafetyOutlined /> },
    ],
  },
  {
    key: 'ops-group',
    icon: <BarChartOutlined />,
    label: '运维中心',
    children: [
      { key: '/logs', label: '运行日志' },
    ],
  },
]

// 根据角色过滤菜单
function filterMenuByRole(items, canAccess) {
  return items
    .map((item) => {
      // 分组项：递归过滤子项
      if (item.children) {
        const children = item.children.filter((c) => canAccess(c.key))
        if (children.length === 0) return null
        return { ...item, children }
      }
      // 叶子项：直接判断
      return canAccess(item.key) ? item : null
    })
    .filter(Boolean)
}

export default function MainLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { message } = App.useApp()
  const { role, isAdmin, toggleRole, canAccess } = useRole()
  const [collapsed, setCollapsed] = useState(false)
  const [searchOptions, setSearchOptions] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const searchTimer = useRef(null)

  // 按角色过滤菜单
  const menuItems = filterMenuByRole(allMenuItems, canAccess)

  // 获取当前选中key
  const pathParts = location.pathname.split('/').filter(Boolean)
  const selectedKey = pathParts.length > 0 ? '/' + pathParts[0] : '/dashboard'

  const handleClick = ({ key }) => {
    if (key.startsWith('/')) {
      navigate(key)
    }
  }

  // 切换角色
  const handleToggleRole = () => {
    const newRole = role === ROLES.ADMIN ? ROLES.USER : ROLES.ADMIN
    toggleRole()
    message.success(`已切换为${ROLE_LABELS[newRole]}`)
    // 若当前在敏感页面且切换为普通用户，则跳转回控制台
    if (newRole === ROLES.USER && !canAccess(location.pathname)) {
      navigate('/dashboard')
    }
  }

  // 全局搜索：聚合 Bot / 数据源 / 日志（普通用户仅搜索 Bot）
  const handleSearch = (keyword) => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    if (!keyword || keyword.length < 1) {
      setSearchOptions([])
      return
    }
    searchTimer.current = setTimeout(async () => {
      setSearchLoading(true)
      try {
        // 普通用户仅搜索 Bot，管理员搜索全部
        const tasks = [getBots({ keyword })]
        if (isAdmin) {
          tasks.push(getDataSources())
          tasks.push(getLogs({ keyword, page: 1, page_size: 5 }))
        }
        const results = await Promise.all(tasks)
        const botsRes = results[0]
        const dsRes = isAdmin ? results[1] : null
        const logsRes = isAdmin ? results[2] : null

        const options = []
        // Bot 结果
        const bots = botsRes.data || []
        if (bots.length > 0) {
          options.push({
            label: <Space><RobotOutlined style={{ color: '#5E6AD2' }} /> <Text strong>Bot</Text> <Tag>{bots.length}</Tag></Space>,
            options: bots.slice(0, 5).map(b => ({
              value: `bot:${b.id}`,
              label: (
                <Space>
                  <RobotOutlined style={{ color: '#5E6AD2' }} />
                  <span>{b.name}</span>
                  <Text type="secondary" style={{ fontSize: 11 }}>{b.platform_module}</Text>
                </Space>
              ),
            })),
          })
        }
        // 数据源结果（仅管理员）
        if (isAdmin) {
          const ds = (dsRes.data || []).filter(d => !keyword || d.name?.includes(keyword))
          if (ds.length > 0) {
            options.push({
              label: <Space><DatabaseOutlined style={{ color: '#F5A623' }} /> <Text strong>数据源</Text> <Tag>{ds.length}</Tag></Space>,
              options: ds.slice(0, 5).map(d => ({
                value: `ds:${d.id}`,
                label: (
                  <Space>
                    <DatabaseOutlined style={{ color: '#F5A623' }} />
                    <span>{d.name}</span>
                    <Text type="secondary" style={{ fontSize: 11 }}>{d.source_type}</Text>
                  </Space>
                ),
              })),
            })
          }
        }
        // 日志结果（仅管理员）
        if (isAdmin) {
          const logs = logsRes.data?.items || []
          if (logs.length > 0) {
            options.push({
              label: <Space><HistoryOutlined style={{ color: '#10B981' }} /> <Text strong>执行日志</Text> <Tag>{logsRes.data?.total || 0}</Tag></Space>,
              options: logs.slice(0, 5).map(l => ({
                value: `log:${l.id}`,
                label: (
                  <Space>
                    <HistoryOutlined style={{ color: l.status === 'success' ? '#10B981' : '#EF4444' }} />
                    <span style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {l.message || `日志 #${l.id}`}
                    </span>
                    <Tag color={l.status === 'success' ? 'green' : 'red'} style={{ fontSize: 11 }}>{l.status}</Tag>
                  </Space>
                ),
              })),
            })
          }
        }
        setSearchOptions(options.length > 0 ? options : [{ value: 'empty', label: <Text type="secondary">无匹配结果</Text>, disabled: true }])
      } catch (e) {
        console.error('搜索失败', e)
      } finally {
        setSearchLoading(false)
      }
    }, 300)
  }

  const handleSelect = (value) => {
    if (value === 'empty') return
    const [type, id] = value.split(':')
    if (type === 'bot') navigate(`/bots/${id}`)
    else if (type === 'ds') navigate('/datasources')
    else if (type === 'log') navigate('/logs')
  }

  // 角色切换按钮的菜单项
  const roleMenuItems = [
    {
      key: ROLES.ADMIN,
      label: <Space><SafetyCertificateOutlined style={{ color: '#5E6AD2' }} /> 管理员</Space>,
    },
    {
      key: ROLES.USER,
      label: <Space><UserOutlined style={{ color: '#86909C' }} /> 普通用户</Space>,
    },
  ]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        className="app-sider"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
        theme="light"
        style={{ position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 100, background: '#fff' }}
      >
        <div className="app-logo">
          <div className="logo-icon">E</div>
          {!collapsed && <span className="logo-text">事件分发中台</span>}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          defaultOpenKeys={['bots-group', 'config-group', 'ops-group']}
          items={menuItems}
          onClick={handleClick}
          style={{ borderRight: 0, marginTop: 8 }}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 220, transition: 'margin-left 0.2s' }}>
        <Header className="app-header" style={{ display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, overflow: 'hidden' }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#1D2129', flexShrink: 0, whiteSpace: 'nowrap' }}>
            事件分发中台
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 400, marginLeft: 8 }}>
              Event Distribution Hub
            </Text>
          </span>
          {/* 全局搜索 */}
          <AutoComplete
            style={{ flex: 1, maxWidth: 420 }}
            options={searchOptions}
            onSearch={handleSearch}
            onSelect={handleSelect}
            loading={searchLoading}
            placeholder={isAdmin ? "搜索 Bot / 数据源 / 日志..." : "搜索 Bot..."}
            allowClear
          >
            <Input
              prefix={<SearchOutlined style={{ color: '#86909C' }} />}
              style={{ borderRadius: 20, background: '#f7f8fa', borderColor: 'transparent' }}
            />
          </AutoComplete>
          {/* 右侧操作区：角色切换 + 版本号 合并为一组 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <Dropdown
              menu={{
                items: roleMenuItems,
                selectedKeys: [role],
                onClick: ({ key }) => {
                  if (key !== role) handleToggleRole()
                },
              }}
              placement="bottomRight"
            >
              <Button
                type="text"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 12px',
                  borderRadius: 20,
                  background: isAdmin ? 'rgba(94,106,210,0.08)' : 'rgba(134,144,156,0.08)',
                }}
              >
                {isAdmin ? (
                  <SafetyCertificateOutlined style={{ color: '#5E6AD2' }} />
                ) : (
                  <UserOutlined style={{ color: '#86909C' }} />
                )}
                <span style={{ fontSize: 12, color: isAdmin ? '#5E6AD2' : '#86909C', fontWeight: 500 }}>
                  {ROLE_LABELS[role]}
                </span>
                <SwapOutlined style={{ fontSize: 10, color: '#86909C' }} />
              </Button>
            </Dropdown>
            <div style={{ width: 1, height: 16, background: 'rgba(0,0,0,0.08)' }} />
            <span style={{ fontSize: 11, color: '#86909C', fontFamily: "'JetBrains Mono', monospace" }}>
              v2.0
            </span>
          </div>
        </Header>
        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
