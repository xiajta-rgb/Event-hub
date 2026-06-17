import React, { useState, useEffect } from 'react'
import { Drawer, Descriptions, Tag, Timeline, Empty, Spin, Tabs, Typography, Space, Button, Steps, Card } from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  MinusCircleOutlined,
  ApiOutlined,
  FilterOutlined,
  SafetyOutlined,
  BellOutlined,
  FieldTimeOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import { getLogDetail, getBotTimeline } from '../api'
import { formatDateTime, getStatusColor } from '../utils'

const { Text } = Typography

const statusIcons = {
  success: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
  failed: <CloseCircleOutlined style={{ color: '#ff4d4f' }} />,
  partial: <ExclamationCircleOutlined style={{ color: '#faad14' }} />,
  running: <ClockCircleOutlined style={{ color: '#1890ff' }} />,
}

// 步骤图标映射
const stepIcons = {
  '加载配置': <ApiOutlined />,
  '拉取数据': <ApiOutlined />,
  '数据过滤': <FilterOutlined />,
  '触发条件评估': <FilterOutlined />,
  '数据脱敏': <SafetyOutlined />,
  '静默期检查': <FieldTimeOutlined />,
  '模板渲染': <FileTextOutlined />,
  '推送飞书': <BellOutlined />,
  '执行异常': <CloseCircleOutlined />,
}

const stepStatusMap = {
  success: { color: '#52c41a', tagColor: 'success', label: '成功' },
  failed: { color: '#ff4d4f', tagColor: 'error', label: '失败' },
  warning: { color: '#faad14', tagColor: 'warning', label: '警告' },
  skipped: { color: '#86909C', tagColor: 'default', label: '跳过' },
}

export default function LogDetailDrawer({ open, logId, botId, onClose }) {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState(null)
  const [timeline, setTimeline] = useState(null)
  const [activeTab, setActiveTab] = useState('detail')

  const fetchDetail = async () => {
    if (!logId) return
    setLoading(true)
    try {
      const res = await getLogDetail(logId)
      setDetail(res.data)
    } finally {
      setLoading(false)
    }
  }

  const fetchTimeline = async () => {
    if (!botId) return
    try {
      const res = await getBotTimeline(botId)
      setTimeline(res.data)
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    if (open) {
      fetchDetail()
      if (botId) fetchTimeline()
    }
  }, [open, logId, botId])

  const renderDataPreview = (data, title) => {
    if (!data) return <Empty description="无数据" />
    return (
      <div>
        <Text strong>{title}</Text>
        <pre
          style={{
            background: '#f5f5f5',
            padding: 12,
            borderRadius: 6,
            maxHeight: 400,
            overflow: 'auto',
            fontSize: 12,
            marginTop: 8,
          }}
        >
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    )
  }

  const renderTimeline = () => {
    if (!timeline) return <Spin />
    const items = []
    timeline.timeline.forEach((day) => {
      day.logs.forEach((log) => {
        items.push({
          color: log.status === 'success' ? 'green' : log.status === 'failed' ? 'red' : 'orange',
          children: (
            <div>
              <div>
                <Tag color={getStatusColor(log.status)}>{log.status}</Tag>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {formatDateTime(log.created_at)}
                </Text>
                {log.duration_ms && (
                  <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>
                    耗时 {log.duration_ms.toFixed(0)}ms
                  </Text>
                )}
              </div>
              <div style={{ marginTop: 4 }}>{log.message}</div>
            </div>
          ),
        })
      })
    })
    if (items.length === 0) return <Empty description="暂无执行记录" />
    return <Timeline items={items.slice(0, 50)} />
  }

  // 渲染执行链路（pipeline_steps）
  const renderPipeline = () => {
    if (!detail?.pipeline_steps || detail.pipeline_steps.length === 0) {
      return <Empty description="暂无执行链路数据（旧日志可能未记录）" style={{ padding: 40 }} />
    }
    const items = detail.pipeline_steps.map((step, idx) => {
      const statusInfo = stepStatusMap[step.status] || stepStatusMap.success
      const icon = stepIcons[step.step] || <ClockCircleOutlined />
      return {
        title: (
          <Space>
            <span style={{ fontWeight: 500 }}>{step.step}</span>
            <Tag color={statusInfo.tagColor} style={{ fontSize: 11 }}>{statusInfo.label}</Tag>
            {step.duration_ms > 0 && (
              <Text type="secondary" style={{ fontSize: 11 }}>{step.duration_ms}ms</Text>
            )}
            <Text type="secondary" style={{ fontSize: 11 }}>{step.timestamp}</Text>
          </Space>
        ),
        description: step.detail ? <Text type="secondary" style={{ fontSize: 12 }}>{step.detail}</Text> : null,
        icon: <span style={{ color: statusInfo.color }}>{icon}</span>,
        status: step.status === 'success' ? 'finish' : step.status === 'failed' ? 'error' : step.status === 'skipped' ? 'wait' : 'process',
      }
    })
    return (
      <div>
        <Card size="small" variant="borderless" style={{ marginBottom: 16 }}>
          <Space>
            <Text strong>总耗时:</Text>
            <Text>{detail.duration_ms?.toFixed(1) || 0} ms</Text>
            <Text strong style={{ marginLeft: 16 }}>重试次数:</Text>
            <Tag color={detail.retry_count > 0 ? 'orange' : 'default'}>{detail.retry_count || 0}</Tag>
          </Space>
        </Card>
        <Steps direction="vertical" size="small" items={items} />
      </div>
    )
  }

  return (
    <Drawer
      title="执行日志详情"
      placement="right"
      width={720}
      open={open}
      onClose={onClose}
      extra={
        <Button icon={<ReloadOutlined />} onClick={fetchDetail} loading={loading}>
          刷新
        </Button>
      }
    >
      <Spin spinning={loading}>
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
          {
            key: 'detail',
            label: '日志详情',
            children: detail && (
              <>
                <Descriptions bordered column={2} size="small" style={{ marginBottom: 16 }}>
                  <Descriptions.Item label="日志ID" span={1}>{detail.id}</Descriptions.Item>
                  <Descriptions.Item label="Bot" span={1}>{detail.bot_name || `#${detail.bot_id}`}</Descriptions.Item>
                  <Descriptions.Item label="状态" span={1}>
                    <Tag color={getStatusColor(detail.status)}>{detail.status}</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="级别" span={1}>
                    <Tag color={detail.level === 'error' ? 'red' : detail.level === 'warning' ? 'orange' : 'blue'}>
                      {detail.level}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="耗时" span={1}>
                    {detail.duration_ms ? `${detail.duration_ms.toFixed(0)} ms` : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="重试次数" span={1}>
                    <Tag color={detail.retry_count > 0 ? 'orange' : 'default'}>{detail.retry_count || 0}</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="执行时间" span={1}>
                    {formatDateTime(detail.created_at)}
                  </Descriptions.Item>
                  <Descriptions.Item label="消息" span={2}>{detail.message}</Descriptions.Item>
                  {detail.error_detail && (
                    <Descriptions.Item label="错误详情" span={2}>
                      <Text type="danger" style={{ whiteSpace: 'pre-wrap' }}>{detail.error_detail}</Text>
                    </Descriptions.Item>
                  )}
                </Descriptions>

                <Tabs
                  defaultActiveKey="processed"
                  items={[
                    {
                      key: 'processed',
                      label: '处理后数据',
                      children: renderDataPreview(detail.processed_data, '脱敏后数据'),
                    },
                    {
                      key: 'raw',
                      label: '原始数据',
                      children: renderDataPreview(detail.raw_data, '原始数据快照'),
                    },
                  ]}
                />
              </>
            ),
          },
          {
            key: 'timeline',
            label: '执行历史',
            children: renderTimeline(),
          },
          {
            key: 'pipeline',
            label: '执行链路',
            children: renderPipeline(),
          },
        ]} />
      </Spin>
    </Drawer>
  )
}
