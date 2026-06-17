import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Button, Space, App, Typography, Input, Switch, Popconfirm, Tag, Tooltip, Dropdown, Badge, Empty, Card, Select } from 'antd'
import {
  PlusOutlined, PlayCircleOutlined, PauseCircleOutlined, DeleteOutlined, ReloadOutlined,
  SearchOutlined, BarChartOutlined, RiseOutlined, FundOutlined, SkinOutlined, FileTextOutlined,
  ScissorOutlined, RocketOutlined, InboxOutlined, CopyOutlined,
  MoreOutlined, HistoryOutlined, BellOutlined, SafetyCertificateOutlined,
  RobotOutlined, ThunderboltOutlined,
} from '@ant-design/icons'
import { getBots, deleteBot, toggleBot, runBotNow, duplicateBot, batchToggleBots, batchDeleteBots } from '../api'
import api from '../api'
import BotFormModal from '../components/BotFormModal'
import BotWizardModal from '../components/BotWizardModal'
import LogDetailDrawer from '../components/LogDetailDrawer'
import NotificationTestDrawer from '../components/NotificationTestDrawer'
import MaskTestDrawer from '../components/MaskTestDrawer'
import { formatDateTime, getBotStatusInfo, getModuleInfo } from '../utils'
import { useRole } from '../context/RoleContext'

const { Title, Text } = Typography

const ICON_MAP = {
  'bar-chart': <BarChartOutlined />,
  'rise': <RiseOutlined />,
  'fund': <FundOutlined />,
  'skin': <SkinOutlined />,
  'file-text': <FileTextOutlined />,
  'scissor': <ScissorOutlined />,
  'rocket': <RocketOutlined />,
  'inbox': <InboxOutlined />,
}

const PRIORITY_COLOR = {
  urgent: 'red',
  high: 'orange',
  normal: 'blue',
  low: 'default',
}

export default function BotList() {
  const navigate = useNavigate()
  const { isAdmin } = useRole()
  const { message, modal } = App.useApp()
  const [bots, setBots] = useState([])
  const [loading, setLoading] = useState(false)
  const [formVisible, setFormVisible] = useState(false)
  const [wizardVisible, setWizardVisible] = useState(false)
  const [editBot, setEditBot] = useState(null)
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState(null)
  const [modules, setModules] = useState([])
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [logDrawer, setLogDrawer] = useState({ open: false, logId: null, botId: null })
  const [notifDrawer, setNotifDrawer] = useState({ open: false, webhook: null, chatId: null })
  const [maskDrawer, setMaskDrawer] = useState({ open: false, module: null })

  const fetchBots = async () => {
    setLoading(true)
    try {
      const res = await getBots()
      setBots(res.data)
    } finally {
      setLoading(false)
    }
  }

  const fetchModules = async () => {
    try {
      const res = await api.get('/platform/modules')
      setModules(res.data)
    } catch (e) {}
  }

  useEffect(() => {
    fetchBots()
    fetchModules()
  }, [])

  const handleToggle = async (id) => {
    const res = await toggleBot(id)
    if (res.data.success) message.success(res.data.message)
    fetchBots()
  }

  const handleRun = async (id) => {
    const hide = message.loading('执行中...', 0)
    try {
      const res = await runBotNow(id)
      hide()
      if (res.data.success) message.success(res.data.message)
      else message.error(res.data.message)
    } catch (e) {
      hide()
    }
    fetchBots()
  }

  const handleDelete = async (id) => {
    await deleteBot(id)
    message.success('删除成功')
    fetchBots()
  }

  const handleDuplicate = async (id) => {
    const res = await duplicateBot(id)
    message.success('复制成功，新Bot默认为暂停状态')
    fetchBots()
  }

  const handleBatchToggle = async (active) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择Bot')
      return
    }
    const res = await batchToggleBots(selectedRowKeys, active)
    message.success(res.data.message)
    setSelectedRowKeys([])
    fetchBots()
  }

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) return
    const res = await batchDeleteBots(selectedRowKeys)
    message.success(res.data.message)
    setSelectedRowKeys([])
    fetchBots()
  }

  const handleEdit = (bot) => {
    setEditBot(bot)
    setFormVisible(true)
  }

  const handleCreate = () => {
    setEditBot(null)
    setWizardVisible(true)
  }

  const handleQuickCreate = () => {
    setEditBot(null)
    setFormVisible(true)
  }

  const filtered = bots.filter(b => {
    if (search && !b.name.includes(search)) return false
    if (tagFilter && !(b.tags || []).includes(tagFilter)) return false
    return true
  })

  // 收集所有标签
  const allTags = Array.from(new Set(bots.flatMap(b => b.tags || [])))

  // 标签管理：快速添加/移除标签
  const handleAddTag = async (bot, tag) => {
    if (!tag) return
    const newTags = Array.from(new Set([...(bot.tags || []), tag]))
    try {
      await api.put(`/bots/${bot.id}`, { tags: newTags })
      message.success(`已添加标签: ${tag}`)
      fetchBots()
    } catch (e) {
      console.error(e)
    }
  }

  const handleRemoveTag = async (bot, tag) => {
    const newTags = (bot.tags || []).filter(t => t !== tag)
    try {
      await api.put(`/bots/${bot.id}`, { tags: newTags })
      fetchBots()
    } catch (e) {
      console.error(e)
    }
  }

  const columns = [
    {
      title: 'Bot名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <a onClick={() => navigate(`/bots/${record.id}`)} style={{ fontWeight: 500 }}>{text}</a>
      ),
    },
    {
      title: '标签',
      dataIndex: 'tags',
      key: 'tags',
      width: 180,
      render: (tags, record) => (
        <Space size={4} wrap>
          {(tags || []).map(t => (
            <Tag
              key={t}
              color="blue"
              closable
              onClose={(e) => { e.preventDefault(); handleRemoveTag(record, t) }}
              style={{ fontSize: 11 }}
            >
              {t}
            </Tag>
          ))}
          <Dropdown menu={{
            items: allTags
              .filter(t => !(tags || []).includes(t))
              .map(t => ({ key: t, label: t, onClick: () => handleAddTag(record, t) }))
              .concat(allTags.length === 0 ? [] : [{ type: 'divider' }])
              .concat([{ key: '__new', label: '+ 新标签', onClick: () => {
                modal.confirm({
                  title: '添加新标签',
                  content: <Input id="new-tag-input" placeholder="标签名" />,
                  onOk: () => {
                    const input = document.getElementById('new-tag-input')
                    if (input?.value) handleAddTag(record, input.value.trim())
                  },
                })
              }}]),
          }}>
            <Tag style={{ cursor: 'pointer', borderStyle: 'dashed', fontSize: 11 }}>+</Tag>
          </Dropdown>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s, r) => {
        const info = getBotStatusInfo(s, r.is_active)
        return <Tag color={info.color}>{info.label}</Tag>
      },
    },
    {
      title: '所属模块',
      dataIndex: 'platform_module',
      key: 'platform_module',
      width: 140,
      render: (code) => {
        const info = getModuleInfo(code)
        if (!info) return <span style={{ color: '#86909C', fontSize: 12 }}>未分类</span>
        return (
          <Space size={6}>
            <span style={{ fontSize: 14, color: info.color }}>{ICON_MAP[info.icon] || <InboxOutlined />}</span>
            <span style={{ fontSize: 13 }}>{info.name}</span>
          </Space>
        )
      },
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (v) => v ? <Tag color={PRIORITY_COLOR[v] || 'default'}>{v}</Tag> : <Text type="secondary">-</Text>,
    },
    {
      title: '调度',
      key: 'schedule',
      width: 140,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 12 }}>
            {r.schedule_type === 'cron' ? 'Cron' : r.schedule_type === 'interval' ? '间隔' : '单次'}
          </Text>
          <Text type="secondary" style={{ fontSize: 11 }}>
            {r.schedule_type === 'cron' ? r.cron_expression : `${r.interval_seconds}s`}
          </Text>
        </Space>
      ),
    },
    {
      title: '执行统计',
      key: 'stats',
      width: 120,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 12 }}>共 {r.run_count || 0} 次</Text>
          {r.error_count > 0 && (
            <Text type="danger" style={{ fontSize: 11 }}>失败 {r.error_count} 次</Text>
          )}
        </Space>
      ),
    },
    {
      title: '上次执行',
      dataIndex: 'last_run_at',
      key: 'last_run_at',
      width: 170,
      render: (v, r) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 12 }}>{v ? formatDateTime(v) : '-'}</Text>
          {r.last_run_status && (
            <Tag
              color={r.last_run_status === 'success' ? 'green' : r.last_run_status === 'failed' ? 'red' : 'orange'}
              style={{ fontSize: 11 }}
            >
              {r.last_run_status}
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title={record.is_active ? '暂停' : '启动'}>
            <Switch
              size="small"
              checked={record.is_active}
              onChange={() => handleToggle(record.id)}
            />
          </Tooltip>
          <Tooltip title="立即执行">
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleRun(record.id)} />
          </Tooltip>
          <Tooltip title="编辑">
            <Button type="link" size="small" onClick={() => handleEdit(record)}>编辑</Button>
          </Tooltip>
          <Dropdown menu={{
            items: [
              { key: 'duplicate', label: '复制Bot', icon: <CopyOutlined />, onClick: () => handleDuplicate(record.id) },
              ...(isAdmin ? [
                { key: 'logs', label: '执行历史', icon: <HistoryOutlined />, onClick: () => setLogDrawer({ open: true, logId: null, botId: record.id }) },
                { key: 'notif', label: '通知测试', icon: <BellOutlined />, onClick: () => setNotifDrawer({ open: true, webhook: record.feishu_webhook_url, chatId: record.feishu_chat_id }) },
                { key: 'mask', label: '脱敏测试', icon: <SafetyCertificateOutlined />, onClick: () => setMaskDrawer({ open: true, module: record.platform_module }) },
              ] : []),
              { type: 'divider' },
              { key: 'delete', label: '删除', icon: <DeleteOutlined />, danger: true, onClick: () => modal.confirm({
                title: '确定删除该Bot？',
                content: '删除后不可恢复',
                onOk: () => handleDelete(record.id),
              })},
            ]
          }}>
            <Button type="link" size="small" icon={<MoreOutlined />} />
          </Dropdown>
        </Space>
      ),
    },
  ]

  const rowSelection = {
    selectedRowKeys,
    onChange: setSelectedRowKeys,
  }

  const hasSelected = selectedRowKeys.length > 0

  return (
    <div>
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>Bot管理</Title>
        <Space>
          <Button icon={<ThunderboltOutlined />} onClick={handleQuickCreate}>快速创建</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新建Bot</Button>
        </Space>
      </div>

      <div className="search-bar">
        <Input
          placeholder="搜索Bot名称"
          prefix={<SearchOutlined />}
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: 260 }}
          allowClear
        />
        <Select
          placeholder="按标签筛选"
          value={tagFilter}
          onChange={setTagFilter}
          allowClear
          style={{ width: 180 }}
          options={allTags.map(t => ({ value: t, label: t }))}
        />
        <Button icon={<ReloadOutlined />} onClick={fetchBots}>刷新</Button>
      </div>

      {hasSelected && (
        <div
          className="batch-toolbar"
          style={{
            marginBottom: 16,
            padding: '10px 16px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, rgba(94, 106, 210, 0.06) 0%, rgba(139, 92, 246, 0.06) 100%)',
            border: '1px solid rgba(94, 106, 210, 0.15)',
          }}
        >
          <Text>
            已选择 <Badge count={selectedRowKeys.length} style={{ backgroundColor: '#5E6AD2' }} /> 个Bot
          </Text>
          <Space>
            <Button
              size="small"
              type="text"
              icon={<PlayCircleOutlined style={{ color: '#10B981' }} />}
              onClick={() => handleBatchToggle(true)}
              style={{ color: '#10B981', fontWeight: 500 }}
            >
              批量启动
            </Button>
            <Button
              size="small"
              type="text"
              icon={<PauseCircleOutlined style={{ color: '#F5A623' }} />}
              onClick={() => handleBatchToggle(false)}
              style={{ color: '#F5A623', fontWeight: 500 }}
            >
              批量暂停
            </Button>
            <Popconfirm title={`确定删除选中的 ${selectedRowKeys.length} 个Bot？`} onConfirm={handleBatchDelete}>
              <Button
                size="small"
                type="text"
                icon={<DeleteOutlined />}
                style={{ color: '#E5484D', fontWeight: 500 }}
              >
                批量删除
              </Button>
            </Popconfirm>
          </Space>
        </div>
      )}

      {/* 空状态引导 */}
      {bots.length === 0 && !loading ? (
        <Card variant="borderless" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Empty
            image={<RobotOutlined style={{ fontSize: 64, color: '#86909C' }} />}
            description={
              <div style={{ marginTop: 16 }}>
                <Title level={5} style={{ marginBottom: 4 }}>还没有创建任何Bot</Title>
                <Text type="secondary">通过向导快速创建你的第一个通知Bot，几分钟即可完成配置</Text>
              </div>
            }
          >
            <Space>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>使用向导创建</Button>
              <Button icon={<ThunderboltOutlined />} onClick={handleQuickCreate}>快速创建</Button>
            </Space>
          </Empty>
        </Card>
      ) : (
        <div className="data-table">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filtered}
            loading={loading}
            rowSelection={rowSelection}
            pagination={{ pageSize: 15, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }}
            scroll={{ x: 1200 }}
          />
        </div>
      )}

      <BotFormModal
        visible={formVisible}
        bot={editBot}
        onClose={() => { setFormVisible(false); setEditBot(null) }}
        onSuccess={fetchBots}
      />

      <BotWizardModal
        visible={wizardVisible}
        onClose={() => setWizardVisible(false)}
        onSuccess={fetchBots}
      />

      <LogDetailDrawer
        open={logDrawer.open}
        logId={logDrawer.logId}
        botId={logDrawer.botId}
        onClose={() => setLogDrawer({ open: false })}
      />

      <NotificationTestDrawer
        open={notifDrawer.open}
        defaultWebhook={notifDrawer.webhook}
        defaultChatId={notifDrawer.chatId}
        onClose={() => setNotifDrawer({ open: false })}
      />

      <MaskTestDrawer
        open={maskDrawer.open}
        defaultModule={maskDrawer.module}
        onClose={() => setMaskDrawer({ open: false })}
      />
    </div>
  )
}
