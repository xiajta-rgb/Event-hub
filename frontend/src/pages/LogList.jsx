import { useEffect, useState } from 'react'
import { Table, Tag, Select, Typography, Card, Row, Col, Statistic } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { getLogs, getLogStats } from '../api'

const { Title } = Typography

export default function LogList() {
  const [logs, setLogs] = useState([])
  const [stats, setStats] = useState({ total: 0, success: 0, failed: 0 })
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [filters, setFilters] = useState({ status: undefined, level: undefined })

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const res = await getLogs({ page, page_size: 20, ...filters })
      setLogs(res.data.items)
      setTotal(res.data.total)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await getLogStats()
      setStats(res.data)
    } catch {}
  }

  useEffect(() => { fetchLogs() }, [page, filters])
  useEffect(() => { fetchStats() }, [])

  const columns = [
    { title: 'Bot', dataIndex: 'bot_name', width: 120, render: t => t || '-' },
    { title: '级别', dataIndex: 'level', width: 80, render: v => <Tag color={v === 'error' ? 'error' : v === 'warning' ? 'warning' : 'default'}>{v}</Tag> },
    { title: '状态', dataIndex: 'status', width: 80, render: v => <Tag color={v === 'success' ? 'success' : v === 'failed' ? 'error' : 'processing'}>{v}</Tag> },
    { title: '消息', dataIndex: 'message', ellipsis: true },
    { title: '耗时(ms)', dataIndex: 'duration_ms', width: 90, render: v => v ? v.toFixed(0) : '-' },
    { title: '时间', dataIndex: 'created_at', width: 170, render: v => v ? new Date(v).toLocaleString('zh-CN') : '-' },
  ]

  return (
    <div>
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>运行日志</Title>
        <div style={{ display: 'flex', gap: 12 }}>
          <Select
            placeholder="状态筛选"
            allowClear
            style={{ width: 120 }}
            onChange={v => setFilters(f => ({ ...f, status: v }))}
            options={[{ value: 'success', label: '成功' }, { value: 'failed', label: '失败' }]}
          />
          <Select
            placeholder="级别筛选"
            allowClear
            style={{ width: 120 }}
            onChange={v => setFilters(f => ({ ...f, level: v }))}
            options={[{ value: 'info', label: 'Info' }, { value: 'warning', label: 'Warning' }, { value: 'error', label: 'Error' }]}
          />
        </div>
      </div>
      <Row gutter={16} style={{ marginBottom: 20 }}>
        <Col span={8}>
          <Card className="stat-card" variant="borderless">
            <Statistic title="总记录" value={stats.total} />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="stat-card" variant="borderless">
            <Statistic title="成功" value={stats.success} valueStyle={{ color: '#34c759' }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="stat-card" variant="borderless">
            <Statistic title="失败" value={stats.failed} valueStyle={{ color: '#ff3b30' }} prefix={<CloseCircleOutlined />} />
          </Card>
        </Col>
      </Row>
      <div className="data-table">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={logs}
          loading={loading}
          pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 条` }}
        />
      </div>
    </div>
  )
}
